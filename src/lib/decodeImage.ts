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
 * Extracts EXIF metadata, converts HEIC files to JPEG when needed, and reads image dimensions.
 */
export async function decodeSourcePhoto(file: File): Promise<SourcePhoto> {
  // Parse EXIF from the original File first so HEIC metadata is preserved.
  const { exif, hasExtractedExif } = await extractExifFromFile(file);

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
  try {
    const { width, height } = await loadImageDimensions(previewUrl);
    return {
      id: createPhotoId(),
      file,
      fileName: file.name,
      baseName: stripExtension(file.name),
      mimeType: file.type || (fileIsHeic ? 'image/heic' : renderBlob.type),
      width,
      height,
      previewUrl,
      isHeic: fileIsHeic,
      exif,
      hasExtractedExif,
      overrides: {},
    };
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    throw error;
  }
}

/**
 * Releases the object URL allocated for a decoded Source Photo.
 */
export function revokeSourcePhoto(photo: SourcePhoto): void {
  URL.revokeObjectURL(photo.previewUrl);
}
