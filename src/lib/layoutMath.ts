import type {
  AspectMode,
  FrameStyleSettings,
  LayoutPresetId,
  PanoramaAspectMode,
  PanoramaSettings,
} from '../types/domain';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SingleFrameLayout {
  canvasWidth: number;
  canvasHeight: number;
  photoRect: Rect;
  metadataRect: Rect;
  textColor: string;
  paddingPx: number;
  bottomReservePx: number;
}

export interface PanoramaStripLayout {
  stripWidth: number;
  stripHeight: number;
  slideWidth: number;
  slideHeight: number;
  slideCount: number;
  outerPaddingPx: number;
  bottomReservePx: number;
  innerStripRect: Rect;
  photoDrawRect: Rect;
  photoSourceCrop: Rect;
  metadataRect: Rect;
  textColor: string;
}

const DARK_TEXT_COLOR = '#18181B';
const LIGHT_TEXT_COLOR = '#F4F4F5';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned[0] + cleaned[0], 16),
      g: parseInt(cleaned[1] + cleaned[1], 16),
      b: parseInt(cleaned[2] + cleaned[2], 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned) || /^[0-9a-fA-F]{8}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned.slice(0, 2), 16),
      g: parseInt(cleaned.slice(2, 4), 16),
      b: parseInt(cleaned.slice(4, 6), 16),
    };
  }
  return null;
}

function linearizeSrgbChannel(channel8Bit: number): number {
  const srgb = channel8Bit / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

/**
 * Resolves accessible text color against a Matte color using WCAG relative luminance,
 * or returns the user-chosen custom text color.
 */
export function resolveTextColor(
  matteColor: string,
  mode: 'auto' | 'custom',
  customColor: string
): string {
  if (mode === 'custom') {
    const trimmed = customColor.trim();
    return trimmed || DARK_TEXT_COLOR;
  }

  const rgb = parseHexRgb(matteColor);
  if (!rgb) {
    return DARK_TEXT_COLOR;
  }

  const luminance =
    0.2126 * linearizeSrgbChannel(rgb.r) +
    0.7152 * linearizeSrgbChannel(rgb.g) +
    0.0722 * linearizeSrgbChannel(rgb.b);

  return luminance > 0.179 ? DARK_TEXT_COLOR : LIGHT_TEXT_COLOR;
}

function computePaddingPx(minDim: number, borderThicknessPct: number): number {
  const safeThickness = clamp(borderThicknessPct, 0, 40);
  return Math.round(minDim * (safeThickness / 100));
}

function computeBottomReservePx(
  minDim: number,
  paddingPx: number,
  presetId: LayoutPresetId,
  hasText: boolean
): number {
  switch (presetId) {
    case 'classic-frame':
      return hasText
        ? Math.max(Math.round(paddingPx * 2.25), Math.round(minDim * 0.19))
        : Math.max(paddingPx * 2, Math.round(minDim * 0.16));
    case 'split-footer':
      return hasText
        ? Math.max(paddingPx + Math.round(minDim * 0.045), Math.round(minDim * 0.095))
        : paddingPx;
    case 'gallery-matte':
    default:
      return hasText
        ? Math.max(paddingPx + Math.round(minDim * 0.055), Math.round(minDim * 0.115))
        : paddingPx;
  }
}

function fitRectUncropped(
  containerX: number,
  containerY: number,
  containerWidth: number,
  containerHeight: number,
  sourceWidth: number,
  sourceHeight: number
): Rect {
  const safeBoxW = Math.max(1, containerWidth);
  const safeBoxH = Math.max(1, containerHeight);
  const safeSrcW = Math.max(1, sourceWidth);
  const safeSrcH = Math.max(1, sourceHeight);

  const scale = Math.min(safeBoxW / safeSrcW, safeBoxH / safeSrcH);
  const drawW = Math.min(safeBoxW, Math.max(1, Math.round(safeSrcW * scale)));
  const drawH = Math.min(safeBoxH, Math.max(1, Math.round(safeSrcH * scale)));
  const drawX = Math.round(containerX + (safeBoxW - drawW) / 2);
  const drawY = Math.round(containerY + (safeBoxH - drawH) / 2);

  return {
    x: drawX,
    y: drawY,
    width: drawW,
    height: drawH,
  };
}

/**
 * Computes output canvas dimensions for the active Aspect Mode.
 * For `'native'`, solves iteratively so outer Matte padding + bottom reserve wrap
 * the uncropped photo proportionally without letterboxing gaps.
 */
export function resolveCanvasSize(
  aspectMode: AspectMode,
  photoWidth: number,
  photoHeight: number,
  targetWidth: number,
  borderThicknessPct: number,
  presetId: LayoutPresetId,
  hasText: boolean
): { width: number; height: number } {
  const width = Math.max(1, Math.round(targetWidth));

  switch (aspectMode) {
    case '4:5':
      return { width, height: Math.round((width * 5) / 4) };
    case '1:1':
      return { width, height: width };
    case '9:16':
      return { width, height: Math.round((width * 16) / 9) };
    case 'native': {
      const safePhotoW = Math.max(1, photoWidth);
      const safePhotoH = Math.max(1, photoHeight);
      const photoAspectInverse = safePhotoH / safePhotoW;

      let height = Math.max(1, Math.round(width * photoAspectInverse));
      for (let i = 0; i < 6; i++) {
        const minDim = Math.min(width, height);
        const paddingPx = computePaddingPx(minDim, borderThicknessPct);
        const bottomReservePx = computeBottomReservePx(minDim, paddingPx, presetId, hasText);
        const innerW = Math.max(1, width - 2 * paddingPx);
        const innerH = Math.max(1, Math.round(innerW * photoAspectInverse));
        const nextHeight = paddingPx + innerH + Math.max(paddingPx, bottomReservePx);
        if (nextHeight === height) {
          break;
        }
        height = nextHeight;
      }

      return { width, height };
    }
  }
}

/**
 * Computes exact photo and Metadata Block rectangles for a single framed photo.
 */
export function resolveSingleFrameLayout(
  canvasWidth: number,
  canvasHeight: number,
  photoWidth: number,
  photoHeight: number,
  settings: FrameStyleSettings,
  hasText: boolean
): SingleFrameLayout {
  const safeCanvasW = Math.max(1, Math.round(canvasWidth));
  const safeCanvasH = Math.max(1, Math.round(canvasHeight));
  const minDim = Math.min(safeCanvasW, safeCanvasH);

  const paddingPx = computePaddingPx(minDim, settings.borderThickness);
  const rawBottomReserve = computeBottomReservePx(
    minDim,
    paddingPx,
    settings.presetId,
    hasText
  );
  const bottomReservePx = Math.max(paddingPx, rawBottomReserve);

  const availW = Math.max(1, safeCanvasW - 2 * paddingPx);
  const availH = Math.max(1, safeCanvasH - paddingPx - bottomReservePx);

  const photoRect = fitRectUncropped(
    paddingPx,
    paddingPx,
    availW,
    availH,
    photoWidth,
    photoHeight
  );

  const metadataRect: Rect = {
    x: paddingPx,
    y: safeCanvasH - bottomReservePx,
    width: availW,
    height: bottomReservePx,
  };

  return {
    canvasWidth: safeCanvasW,
    canvasHeight: safeCanvasH,
    photoRect,
    metadataRect,
    textColor: resolveTextColor(
      settings.matteColor,
      settings.textColorMode,
      settings.customTextColor
    ),
    paddingPx,
    bottomReservePx,
  };
}

/**
 * Suggests an initial Panorama Split slide count (2..5) that closely matches
 * the Source Photo's aspect ratio against the chosen Slide aspect.
 */
export function suggestPanoramaSlideCount(
  photoWidth: number,
  photoHeight: number,
  slideAspect: PanoramaAspectMode
): number {
  const safeW = Math.max(1, photoWidth);
  const safeH = Math.max(1, photoHeight);
  const photoRatio = safeW / safeH;
  const slideRatio = slideAspect === '4:5' ? 4 / 5 : 1;
  return clamp(Math.round(photoRatio / slideRatio), 2, 5);
}

/**
 * Computes the continuous Panorama Strip layout with outer Matte margins on top,
 * bottom, far-left, and far-right edges and zero gaps across internal Slide seams.
 */
export function resolvePanoramaStripLayout(
  photoWidth: number,
  photoHeight: number,
  targetSlideWidth: number,
  settings: FrameStyleSettings,
  panorama: PanoramaSettings,
  hasText: boolean
): PanoramaStripLayout {
  const slideCount = clamp(Math.round(panorama.slideCount), 2, 5);
  const slideWidth = Math.max(1, Math.round(targetSlideWidth));
  const slideHeight =
    panorama.slideAspect === '4:5' ? Math.round((slideWidth * 5) / 4) : slideWidth;
  const stripWidth = slideWidth * slideCount;
  const stripHeight = slideHeight;

  const minSlideDim = Math.min(slideWidth, slideHeight);
  const outerPaddingPx = computePaddingPx(minSlideDim, settings.borderThickness);
  const bottomReservePx = Math.max(
    outerPaddingPx,
    computeBottomReservePx(minSlideDim, outerPaddingPx, settings.presetId, hasText)
  );

  const innerStripRect: Rect = {
    x: outerPaddingPx,
    y: outerPaddingPx,
    width: Math.max(1, stripWidth - 2 * outerPaddingPx),
    height: Math.max(1, stripHeight - outerPaddingPx - bottomReservePx),
  };

  const safePhotoW = Math.max(1, photoWidth);
  const safePhotoH = Math.max(1, photoHeight);

  let photoDrawRect: Rect;
  let photoSourceCrop: Rect;

  if (panorama.fitMode === 'fill') {
    photoDrawRect = { ...innerStripRect };
    const sourceAspect = safePhotoW / safePhotoH;
    const targetAspect = innerStripRect.width / innerStripRect.height;
    const offset = clamp(panorama.horizontalOffset, 0, 1);

    if (sourceAspect > targetAspect) {
      const cropW = Math.min(safePhotoW, safePhotoH * targetAspect);
      const maxCropX = Math.max(0, safePhotoW - cropW);
      photoSourceCrop = {
        x: maxCropX * offset,
        y: 0,
        width: cropW,
        height: safePhotoH,
      };
    } else {
      const cropH = Math.min(safePhotoH, safePhotoW / targetAspect);
      const cropY = Math.max(0, (safePhotoH - cropH) / 2);
      photoSourceCrop = {
        x: 0,
        y: cropY,
        width: safePhotoW,
        height: cropH,
      };
    }
  } else {
    photoSourceCrop = {
      x: 0,
      y: 0,
      width: safePhotoW,
      height: safePhotoH,
    };
    photoDrawRect = fitRectUncropped(
      innerStripRect.x,
      innerStripRect.y,
      innerStripRect.width,
      innerStripRect.height,
      safePhotoW,
      safePhotoH
    );
  }

  const metadataRect: Rect =
    panorama.textPlacement === 'slide-1'
      ? {
          x: outerPaddingPx,
          y: stripHeight - bottomReservePx,
          width: Math.max(1, slideWidth - outerPaddingPx * 1.5),
          height: bottomReservePx,
        }
      : {
          x: outerPaddingPx,
          y: stripHeight - bottomReservePx,
          width: Math.max(1, stripWidth - 2 * outerPaddingPx),
          height: bottomReservePx,
        };

  return {
    stripWidth,
    stripHeight,
    slideWidth,
    slideHeight,
    slideCount,
    outerPaddingPx,
    bottomReservePx,
    innerStripRect,
    photoDrawRect,
    photoSourceCrop,
    metadataRect,
    textColor: resolveTextColor(
      settings.matteColor,
      settings.textColorMode,
      settings.customTextColor
    ),
  };
}
