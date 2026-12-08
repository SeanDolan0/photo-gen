import type { SourcePhoto } from '../types/domain';
import { extractExifFromFile } from './exif';

const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
]);

const SUPPORTED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.heic',
  '.heif',
]);

const HEIC_MIME_TYPES = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
]);

const HEIC_EXTENSIONS = new Set(['.heic', '.heif']);

function getLowerExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot < 0) return '';
  return fileName.slice(lastDot).toLowerCase();
}

function stripExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot <= 0) return fileName;
  return fileName.slice(0, lastDot);
}

function hasHeicExtensionOrMime(file: File): boolean {
  const mime = file.type.toLowerCase();
  if (HEIC_MIME_TYPES.has(mime)) return true;
  return HEIC_EXTENSIONS.has(getLowerExtension(file.name));
}

function createPhotoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const THUMBNAIL_MAX_DIM = 160;

function loadImageDimensions(
  url: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      });
    };
    img.onerror = () => {
      reject(new Error('Unable to load decoded image in browser.'));
    };
    img.src = url;
  });
}

function fitDimensions(
  width: number,
  height: number,
  maxDim: number
): { width: number; height: number } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  if (safeW <= maxDim && safeH <= maxDim) {
    return { width: safeW, height: safeH };
  }
  const scale = maxDim / Math.max(safeW, safeH);
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

async function canvasToThumbnailBlob(
  source: ImageBitmap,
  targetW: number,
  targetH: number
): Promise<Blob | null> {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(targetW, targetH);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.drawImage(source, 0, 0, targetW, targetH);
    return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.82 });
  }

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.drawImage(source, 0, 0, targetW, targetH);
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.82);
    });
  }

  return null;
}

/**
 * Generates a small (~160px) JPEG object URL for fast, low-memory BatchStrip thumbnails.
 */
async function createThumbnailUrl(
  blob: Blob,
  width: number,
  height: number
): Promise<string | null> {
  if (typeof createImageBitmap !== 'function') {
    return null;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    const needsResize = width > THUMBNAIL_MAX_DIM || height > THUMBNAIL_MAX_DIM;
    if (needsResize) {
      const resizeOpts: ImageBitmapOptions =
        width >= height
          ? { resizeWidth: THUMBNAIL_MAX_DIM, resizeQuality: 'medium' }
          : { resizeHeight: THUMBNAIL_MAX_DIM, resizeQuality: 'medium' };
      try {
        bitmap = await createImageBitmap(blob, resizeOpts);
      } catch {
        bitmap = await createImageBitmap(blob);
      }
    } else {
      bitmap = await createImageBitmap(blob);
    }

    const fitted = fitDimensions(bitmap.width, bitmap.height, THUMBNAIL_MAX_DIM);
    const thumbBlob = await canvasToThumbnailBlob(bitmap, fitted.width, fitted.height);
    if (!thumbBlob) return null;
    return URL.createObjectURL(thumbBlob);
  } catch {
    return null;
  } finally {
    bitmap?.close();
  }
}

/**
 * Checks whether a file is a supported Source Photo format (JPEG, PNG, WebP, or HEIC/HEIF).
 */
export function isSupportedImageFile(file: File): boolean {
  const mime = file.type.toLowerCase();
  if (mime && SUPPORTED_MIME_TYPES.has(mime)) {
    return true;
  }
  return SUPPORTED_EXTENSIONS.has(getLowerExtension(file.name));
}

/**
 * Extracts EXIF metadata, converts HEIC files to JPEG when needed, generates a lightweight
 * thumbnail, and reads image dimensions.
 */
export async function decodeSourcePhoto(file: File): Promise<SourcePhoto> {
  let fileIsHeic = hasHeicExtensionOrMime(file);
  const ext = getLowerExtension(file.name);
  const isKnownNonHeic =
    ext === '.jpg' ||
    ext === '.jpeg' ||
    ext === '.png' ||
    ext === '.webp' ||
    file.type === 'image/jpeg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp';

  // Parse EXIF from the original File first so HEIC metadata is preserved;
  // for non-HEIC files we can extract EXIF alongside image probing.
  const exifPromise = extractExifFromFile(file);

  let renderBlob: Blob = file;
  if (fileIsHeic || !isKnownNonHeic) {
    const { heicTo, isHeic } = await import('heic-to');
    if (!fileIsHeic) {
      try {
        fileIsHeic = await isHeic(file);
      } catch {
        fileIsHeic = false;
      }
    }
    if (fileIsHeic) {
      renderBlob = await heicTo({
        blob: file,
        type: 'image/jpeg',
        quality: 0.96,
      });
    }
  }

  const previewUrl = URL.createObjectURL(renderBlob);
  let thumbnailUrl: string | null = null;
  try {
    const [{ exif, hasExtractedExif }, { width, height }] = await Promise.all([
      exifPromise,
      loadImageDimensions(previewUrl),
    ]);
    thumbnailUrl = await createThumbnailUrl(renderBlob, width, height);

    return {
      id: createPhotoId(),
      file,
      fileName: file.name,
      baseName: stripExtension(file.name),
      mimeType: file.type || (fileIsHeic ? 'image/heic' : renderBlob.type),
      width,
      height,
      previewUrl,
      thumbnailUrl,
      renderBlob,
      isHeic: fileIsHeic,
      exif,
      hasExtractedExif,
      overrides: {},
    };
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    if (thumbnailUrl) {
      URL.revokeObjectURL(thumbnailUrl);
    }
    throw error;
  }
}

/**
 * Releases the object URLs allocated for a decoded Source Photo.
 */
export function revokeSourcePhoto(photo: SourcePhoto): void {
  URL.revokeObjectURL(photo.previewUrl);
  if (photo.thumbnailUrl) {
    URL.revokeObjectURL(photo.thumbnailUrl);
  }
}
