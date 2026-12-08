import type {
  ExportFormat,
  ExportResolution,
  ExportSettings,
  FrameStyleSettings,
  PanoramaSettings,
  SourcePhoto,
} from '../types/domain';
import { resolveEffectiveMetadata } from './metadataFormat';
import {
  ensureFontsLoaded,
  loadImageElement,
  renderPanoramaStripToCanvas,
  renderSingleFrameToCanvas,
} from './renderer';

export interface ExportProgress {
  current: number;
  total: number;
  label: string;
}

/**
 * Resolves the target export width in pixels (per frame for single photos,
 * or per Slide when exporting a Panorama Split).
 */
export function getTargetWidthForResolution(
  resolution: ExportResolution,
  sourceWidth: number,
  isPanorama = false,
  slideCount = 2
): number {
  if (resolution === '1080') {
    return 1080;
  }
  if (resolution === '2160') {
    return 2160;
  }

  const safeSourceWidth = Math.max(1, Math.round(sourceWidth));
  if (!isPanorama) {
    return safeSourceWidth;
  }

  const clampedSlides = Math.max(2, Math.min(5, Math.round(slideCount)));
  return Math.max(1, Math.round(safeSourceWidth / clampedSlides));
}

function getFileExtension(format: ExportFormat): string {
  return format === 'png' ? 'png' : 'jpg';
}

function getMimeType(format: ExportFormat): string {
  return format === 'png' ? 'image/png' : 'image/jpeg';
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  jpegQuality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const mimeType = getMimeType(format);
    const quality = format === 'jpeg' ? jpegQuality : undefined;
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode canvas image'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function makeUniqueFramedFileName(
  baseName: string,
  ext: string,
  usedNames: Set<string>
): string {
  const initial = `${baseName}-framed.${ext}`;
  if (!usedNames.has(initial)) {
    usedNames.add(initial);
    return initial;
  }

  let suffix = 2;
  while (usedNames.has(`${baseName}-framed-${suffix}.${ext}`)) {
    suffix += 1;
  }
  const unique = `${baseName}-framed-${suffix}.${ext}`;
  usedNames.add(unique);
  return unique;
}

function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Renders a single framed Source Photo to an offscreen canvas and downloads it.
 */
export async function exportSinglePhoto(
  photo: SourcePhoto,
  settings: FrameStyleSettings,
  exportSettings: ExportSettings
): Promise<void> {
  await ensureFontsLoaded();
  const img = await loadImageElement(photo.previewUrl);
  const metadata = resolveEffectiveMetadata(photo);
  const targetWidth = getTargetWidthForResolution(
    exportSettings.resolution,
    photo.width,
    false
  );

  const canvas = document.createElement('canvas');
  try {
    renderSingleFrameToCanvas(
      canvas,
      img,
      photo.width,
      photo.height,
      metadata,
      settings,
      targetWidth
    );
    const blob = await canvasToBlob(
      canvas,
      exportSettings.format,
      exportSettings.jpegQuality
    );
    const ext = getFileExtension(exportSettings.format);
    triggerBrowserDownload(blob, `${photo.baseName}-framed.${ext}`);
  } finally {
    releaseCanvas(canvas);
  }
}

/**
 * Sequentially renders every Source Photo in a Batch into a ZIP archive and downloads it.
 */
export async function exportBatchPhotos(
  photos: SourcePhoto[],
  settings: FrameStyleSettings,
  exportSettings: ExportSettings,
  onProgress?: (p: ExportProgress) => void
): Promise<void> {
  if (photos.length === 0) return;

  await ensureFontsLoaded();
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const ext = getFileExtension(exportSettings.format);
  const usedNames = new Set<string>();
  const canvas = document.createElement('canvas');

  try {
    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      onProgress?.({
        current: i + 1,
        total: photos.length,
        label: `Rendering ${photo.fileName}...`,
      });

      const img = await loadImageElement(photo.previewUrl);
      const metadata = resolveEffectiveMetadata(photo);
      const targetWidth = getTargetWidthForResolution(
        exportSettings.resolution,
        photo.width,
        false
      );

      renderSingleFrameToCanvas(
        canvas,
        img,
        photo.width,
        photo.height,
        metadata,
        settings,
        targetWidth
      );
      const blob = await canvasToBlob(
        canvas,
        exportSettings.format,
        exportSettings.jpegQuality
      );
      const fileName = makeUniqueFramedFileName(photo.baseName, ext, usedNames);
      zip.file(fileName, blob);
    }

    onProgress?.({
      current: photos.length,
      total: photos.length,
      label: 'Packing framed-photos.zip...',
    });

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerBrowserDownload(zipBlob, 'framed-photos.zip');
  } finally {
    releaseCanvas(canvas);
  }
}

/**
 * Renders the full Panorama Strip once, slices each Slide cleanly without seam gaps,
 * and downloads a ZIP archive of sequential Slides.
 */
export async function exportPanoramaSlides(
  photo: SourcePhoto,
  settings: FrameStyleSettings,
  panorama: PanoramaSettings,
  exportSettings: ExportSettings,
  onProgress?: (p: ExportProgress) => void
): Promise<void> {
  await ensureFontsLoaded();
  const img = await loadImageElement(photo.previewUrl);
  const metadata = resolveEffectiveMetadata(photo);
  const slideCount = Math.max(2, Math.min(5, Math.round(panorama.slideCount)));
  const targetSlideWidth = getTargetWidthForResolution(
    exportSettings.resolution,
    photo.width,
    true,
    slideCount
  );

  onProgress?.({
    current: 0,
    total: slideCount,
    label: 'Rendering panorama strip...',
  });

  const stripCanvas = document.createElement('canvas');
  const slideCanvas = document.createElement('canvas');

  try {
    const layout = renderPanoramaStripToCanvas(
      stripCanvas,
      img,
      photo.width,
      photo.height,
      metadata,
      settings,
      panorama,
      targetSlideWidth
    );

    slideCanvas.width = layout.slideWidth;
    slideCanvas.height = layout.slideHeight;
    const slideCtx = slideCanvas.getContext('2d');
    if (!slideCtx) {
      throw new Error('Could not acquire 2D canvas context for slide slicing');
    }

    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    const ext = getFileExtension(exportSettings.format);

    for (let i = 0; i < layout.slideCount; i++) {
      onProgress?.({
        current: i + 1,
        total: layout.slideCount,
        label: `Slicing slide ${i + 1} of ${layout.slideCount}...`,
      });

      slideCtx.clearRect(0, 0, layout.slideWidth, layout.slideHeight);
      slideCtx.drawImage(
        stripCanvas,
        i * layout.slideWidth,
        0,
        layout.slideWidth,
        layout.slideHeight,
        0,
        0,
        layout.slideWidth,
        layout.slideHeight
      );

      const blob = await canvasToBlob(
        slideCanvas,
        exportSettings.format,
        exportSettings.jpegQuality
      );
      const slideFileName = `${photo.baseName}-slide-${String(i + 1).padStart(2, '0')}.${ext}`;
      zip.file(slideFileName, blob);
    }

    onProgress?.({
      current: layout.slideCount,
      total: layout.slideCount,
      label: 'Packing panorama-slides.zip...',
    });

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerBrowserDownload(zipBlob, 'panorama-slides.zip');
  } finally {
    releaseCanvas(stripCanvas);
    releaseCanvas(slideCanvas);
  }
}
