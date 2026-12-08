import type {
  ExifMetadata,
  FontFamilyId,
  FrameStyleSettings,
  PanoramaSettings,
} from '../types/domain';
import {
  resolveCanvasSize,
  resolvePanoramaStripLayout,
  resolveSingleFrameLayout,
  type PanoramaStripLayout,
  type Rect,
  type SingleFrameLayout,
} from './layoutMath';
import { buildMetadataDisplay, type MetadataDisplay } from './metadataFormat';

interface StyledLine {
  text: string;
  weight: number;
  baseSize: number;
  alpha: number;
}

const FONT_FAMILY_MAP: Record<FontFamilyId, string> = {
  inter: '"Inter", sans-serif',
  'instrument-serif': '"Instrument Serif", serif',
  'jetbrains-mono': '"JetBrains Mono", monospace',
};

export function getFontCssFamily(fontId: FontFamilyId): string {
  return FONT_FAMILY_MAP[fontId] ?? FONT_FAMILY_MAP.inter;
}

export async function ensureFontsLoaded(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!/^(blob:|data:)/i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function buildRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, rect.width / 2, rect.height / 2));
  ctx.beginPath();
  if (r === 0) {
    ctx.rect(rect.x, rect.y, rect.width, rect.height);
    return;
  }
  ctx.moveTo(rect.x + r, rect.y);
  ctx.lineTo(rect.x + rect.width - r, rect.y);
  ctx.quadraticCurveTo(rect.x + rect.width, rect.y, rect.x + rect.width, rect.y + r);
  ctx.lineTo(rect.x + rect.width, rect.y + rect.height - r);
  ctx.quadraticCurveTo(
    rect.x + rect.width,
    rect.y + rect.height,
    rect.x + rect.width - r,
    rect.y + rect.height
  );
  ctx.lineTo(rect.x + r, rect.y + rect.height);
  ctx.quadraticCurveTo(rect.x, rect.y + rect.height, rect.x, rect.y + rect.height - r);
  ctx.lineTo(rect.x, rect.y + r);
  ctx.quadraticCurveTo(rect.x, rect.y, rect.x + r, rect.y);
  ctx.closePath();
}

function getImageSourceDimensions(
  img: CanvasImageSource,
  fallbackWidth: number,
  fallbackHeight: number
): { width: number; height: number } {
  if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) {
    return {
      width: img.naturalWidth || img.width || fallbackWidth,
      height: img.naturalHeight || img.height || fallbackHeight,
    };
  }
  if (
    'width' in img &&
    'height' in img &&
    typeof img.width === 'number' &&
    typeof img.height === 'number'
  ) {
    return {
      width: img.width || fallbackWidth,
      height: img.height || fallbackHeight,
    };
  }
  return { width: fallbackWidth, height: fallbackHeight };
}

function drawMatteAndPhoto(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  img: CanvasImageSource,
  photoWidth: number,
  photoHeight: number,
  photoDrawRect: Rect,
  sourceCrop: Rect | null,
  settings: FrameStyleSettings,
  refDim: number
): void {
  ctx.save();
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = settings.matteColor;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.restore();

  const scaledRadius = settings.roundedCorners
    ? Math.min(
        settings.cornerRadius * (refDim / 1080),
        photoDrawRect.width / 2,
        photoDrawRect.height / 2
      )
    : 0;

  if (settings.dropShadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
    ctx.shadowBlur = Math.max(4, Math.round(refDim * 0.025));
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(2, Math.round(refDim * 0.01));
    ctx.fillStyle = settings.matteColor;
    buildRoundedRectPath(ctx, photoDrawRect, scaledRadius);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (scaledRadius > 0) {
    buildRoundedRectPath(ctx, photoDrawRect, scaledRadius);
    ctx.clip();
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (sourceCrop) {
    const srcDims = getImageSourceDimensions(img, photoWidth, photoHeight);
    const scaleX = srcDims.width / Math.max(1, photoWidth);
    const scaleY = srcDims.height / Math.max(1, photoHeight);
    ctx.drawImage(
      img,
      sourceCrop.x * scaleX,
      sourceCrop.y * scaleY,
      sourceCrop.width * scaleX,
      sourceCrop.height * scaleY,
      photoDrawRect.x,
      photoDrawRect.y,
      photoDrawRect.width,
      photoDrawRect.height
    );
  } else {
    ctx.drawImage(
      img,
      photoDrawRect.x,
      photoDrawRect.y,
      photoDrawRect.width,
      photoDrawRect.height
    );
  }
  ctx.restore();
}

function makeFontString(weight: number, sizePx: number, fontCss: string): string {
  return `${weight} ${Math.max(8, sizePx).toFixed(2)}px ${fontCss}`;
}

function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (maxWidth <= 0 || !text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;

  const ellipsis = '…';
  if (ctx.measureText(ellipsis).width > maxWidth) return '';

  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = text.slice(0, mid).trimEnd() + ellipsis;
    if (ctx.measureText(candidate).width <= maxWidth) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return low > 0 ? text.slice(0, low).trimEnd() + ellipsis : ellipsis;
}

function computeUniformScale(
  ctx: CanvasRenderingContext2D,
  lines: StyledLine[],
  maxWidth: number,
  maxHeight: number,
  fontCss: string,
  minScale = 0.65
): number {
  if (lines.length === 0) return 1;

  let widthScale = 1;
  for (const line of lines) {
    ctx.font = makeFontString(line.weight, line.baseSize, fontCss);
    const measured = ctx.measureText(line.text).width;
    if (measured > maxWidth && measured > 0) {
      widthScale = Math.min(widthScale, maxWidth / measured);
    }
  }

  const lineGapRatio = 1.32;
  const totalBaseHeight = lines.reduce(
    (sum, line, index) => sum + line.baseSize * (index === lines.length - 1 ? 1.1 : lineGapRatio),
    0
  );
  const heightScale = totalBaseHeight > maxHeight ? maxHeight / totalBaseHeight : 1;

  return Math.max(minScale, Math.min(1, widthScale, heightScale));
}

function drawCenteredStack(
  ctx: CanvasRenderingContext2D,
  lines: StyledLine[],
  rect: Rect,
  textColor: string,
  fontCss: string
): void {
  if (lines.length === 0) return;

  const maxWidth = Math.max(1, rect.width * 0.94);
  const maxHeight = Math.max(1, rect.height * 0.84);
  const scale = computeUniformScale(ctx, lines, maxWidth, maxHeight, fontCss);

  const lineHeights = lines.map((line) => line.baseSize * scale * 1.32);
  const totalHeight = lineHeights.reduce((sum, h) => sum + h, 0);
  let cursorY = rect.y + (rect.height - totalHeight) / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;

  const centerX = rect.x + rect.width / 2;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fontSize = line.baseSize * scale;
    const rowHeight = lineHeights[i];
    ctx.globalAlpha = line.alpha;
    ctx.font = makeFontString(line.weight, fontSize, fontCss);
    const fitted = truncateTextToWidth(ctx, line.text, maxWidth);
    ctx.fillText(fitted, centerX, cursorY + rowHeight / 2);
    cursorY += rowHeight;
  }
}

function drawSideStack(
  ctx: CanvasRenderingContext2D,
  lines: StyledLine[],
  x: number,
  rect: Rect,
  maxWidth: number,
  align: 'left' | 'right',
  scale: number,
  textColor: string,
  fontCss: string
): void {
  if (lines.length === 0 || maxWidth <= 0) return;

  const lineHeights = lines.map((line) => line.baseSize * scale * 1.3);
  const totalHeight = lineHeights.reduce((sum, h) => sum + h, 0);
  let cursorY = rect.y + (rect.height - totalHeight) / 2;

  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fontSize = line.baseSize * scale;
    const rowHeight = lineHeights[i];
    ctx.globalAlpha = line.alpha;
    ctx.font = makeFontString(line.weight, fontSize, fontCss);
    const fitted = truncateTextToWidth(ctx, line.text, maxWidth);
    ctx.fillText(fitted, x, cursorY + rowHeight / 2);
    cursorY += rowHeight;
  }
}

function drawSplitFooter(
  ctx: CanvasRenderingContext2D,
  display: MetadataDisplay,
  rect: Rect,
  textColor: string,
  fontCss: string,
  primarySize: number,
  secondarySize: number,
  refDim: number
): void {
  const leftLines: StyledLine[] = [];
  if (display.leftPrimary) {
    leftLines.push({ text: display.leftPrimary, weight: 600, baseSize: primarySize, alpha: 1 });
  }
  if (display.leftSecondary) {
    leftLines.push({
      text: display.leftSecondary,
      weight: 400,
      baseSize: secondarySize,
      alpha: 0.72,
    });
  }

  const rightLines: StyledLine[] = [];
  if (display.rightPrimary) {
    rightLines.push({ text: display.rightPrimary, weight: 500, baseSize: primarySize, alpha: 1 });
  }
  if (display.rightSecondary) {
    rightLines.push({
      text: display.rightSecondary,
      weight: 400,
      baseSize: secondarySize,
      alpha: 0.72,
    });
  }

  if (leftLines.length === 0 && rightLines.length === 0) return;

  const maxHeight = Math.max(1, rect.height * 0.84);
  const minGap = Math.max(8, Math.round(refDim * 0.03));

  const measureSide = (lines: StyledLine[]): number => {
    let maxW = 0;
    for (const line of lines) {
      ctx.font = makeFontString(line.weight, line.baseSize, fontCss);
      maxW = Math.max(maxW, ctx.measureText(line.text).width);
    }
    return maxW;
  };

  const leftRawW = measureSide(leftLines);
  const rightRawW = measureSide(rightLines);
  const bothSides = leftLines.length > 0 && rightLines.length > 0;
  const availableTotal = bothSides ? Math.max(1, rect.width - minGap) : rect.width;

  const heightScale = Math.min(
    computeUniformScale(ctx, leftLines, availableTotal, maxHeight, fontCss),
    computeUniformScale(ctx, rightLines, availableTotal, maxHeight, fontCss)
  );

  const combinedWidth = (leftRawW + rightRawW) * heightScale;
  const widthScale =
    combinedWidth > availableTotal && combinedWidth > 0 ? availableTotal / combinedWidth : 1;
  const finalScale = Math.max(0.68, Math.min(heightScale, heightScale * widthScale));

  let maxLeftW = rect.width;
  let maxRightW = rect.width;
  if (bothSides) {
    const scaledLeft = leftRawW * finalScale;
    const scaledRight = rightRawW * finalScale;
    if (scaledLeft + scaledRight <= availableTotal) {
      maxLeftW = scaledLeft + 2;
      maxRightW = scaledRight + 2;
    } else {
      const share = scaledLeft / Math.max(1, scaledLeft + scaledRight);
      const clampedShare = Math.max(0.35, Math.min(0.65, share));
      maxLeftW = Math.floor(availableTotal * clampedShare);
      maxRightW = Math.max(1, availableTotal - maxLeftW);
    }
  }

  if (leftLines.length > 0) {
    drawSideStack(
      ctx,
      leftLines,
      rect.x,
      rect,
      maxLeftW,
      'left',
      finalScale,
      textColor,
      fontCss
    );
  }
  if (rightLines.length > 0) {
    drawSideStack(
      ctx,
      rightLines,
      rect.x + rect.width,
      rect,
      maxRightW,
      'right',
      finalScale,
      textColor,
      fontCss
    );
  }
}

function drawMetadataBlock(
  ctx: CanvasRenderingContext2D,
  display: MetadataDisplay,
  rect: Rect,
  textColor: string,
  settings: FrameStyleSettings,
  refDim: number
): void {
  if (!display.hasAnyText || rect.width <= 0 || rect.height <= 0) return;

  ctx.save();
  const fontCss = getFontCssFamily(settings.fontFamily);
  const primarySize = refDim * 0.02 * settings.fontScale;
  const secondarySize = refDim * 0.0165 * settings.fontScale;

  if (settings.presetId === 'split-footer') {
    drawSplitFooter(
      ctx,
      display,
      rect,
      textColor,
      fontCss,
      primarySize,
      secondarySize,
      refDim
    );
    ctx.restore();
    return;
  }

  const lines: StyledLine[] = [];
  if (settings.presetId === 'classic-frame') {
    if (display.titleLine) {
      lines.push({
        text: display.titleLine,
        weight: 600,
        baseSize: primarySize * 1.15,
        alpha: 1,
      });
    }
    if (display.gearLine) {
      lines.push({
        text: display.gearLine,
        weight: display.titleLine ? 500 : 600,
        baseSize: display.titleLine ? secondarySize * 1.05 : primarySize * 1.08,
        alpha: display.titleLine ? 0.88 : 1,
      });
    }
    if (display.specsLine) {
      lines.push({
        text: display.specsLine,
        weight: 400,
        baseSize: secondarySize,
        alpha: 0.72,
      });
    }
  } else {
    if (display.titleLine) {
      lines.push({ text: display.titleLine, weight: 600, baseSize: primarySize, alpha: 1 });
    }
    if (display.gearLine) {
      lines.push({
        text: display.gearLine,
        weight: display.titleLine ? 500 : 600,
        baseSize: display.titleLine ? secondarySize : primarySize,
        alpha: display.titleLine ? 0.9 : 1,
      });
    }
    if (display.specsLine) {
      lines.push({
        text: display.specsLine,
        weight: 400,
        baseSize: secondarySize,
        alpha: 0.72,
      });
    }
  }

  drawCenteredStack(ctx, lines, rect, textColor, fontCss);
  ctx.restore();
}

/**
 * Renders a single framed Source Photo with its Matte and Metadata Block onto a Canvas.
 */
export function renderSingleFrameToCanvas(
  canvas: HTMLCanvasElement,
  img: CanvasImageSource,
  photoWidth: number,
  photoHeight: number,
  metadata: ExifMetadata,
  settings: FrameStyleSettings,
  targetWidth: number
): SingleFrameLayout {
  const display = buildMetadataDisplay(metadata, settings);
  const { width, height } = resolveCanvasSize(
    settings.aspectMode,
    photoWidth,
    photoHeight,
    targetWidth,
    settings.borderThickness,
    settings.presetId,
    display.hasAnyText
  );
  const layout = resolveSingleFrameLayout(
    width,
    height,
    photoWidth,
    photoHeight,
    settings,
    display.hasAnyText
  );

  if (canvas.width !== layout.canvasWidth) {
    canvas.width = layout.canvasWidth;
  }
  if (canvas.height !== layout.canvasHeight) {
    canvas.height = layout.canvasHeight;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  const refDim = Math.min(layout.canvasWidth, layout.canvasHeight);
  drawMatteAndPhoto(
    ctx,
    layout.canvasWidth,
    layout.canvasHeight,
    img,
    photoWidth,
    photoHeight,
    layout.photoRect,
    null,
    settings,
    refDim
  );
  drawMetadataBlock(ctx, display, layout.metadataRect, layout.textColor, settings, refDim);

  return layout;
}

/**
 * Renders a continuous Panorama Strip with borderless internal Slide seams onto a Canvas.
 */
export function renderPanoramaStripToCanvas(
  canvas: HTMLCanvasElement,
  img: CanvasImageSource,
  photoWidth: number,
  photoHeight: number,
  metadata: ExifMetadata,
  settings: FrameStyleSettings,
  panorama: PanoramaSettings,
  targetSlideWidth: number
): PanoramaStripLayout {
  const display = buildMetadataDisplay(metadata, settings);
  const layout = resolvePanoramaStripLayout(
    photoWidth,
    photoHeight,
    targetSlideWidth,
    settings,
    panorama,
    display.hasAnyText
  );

  if (canvas.width !== layout.stripWidth) {
    canvas.width = layout.stripWidth;
  }
  if (canvas.height !== layout.stripHeight) {
    canvas.height = layout.stripHeight;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  const refDim = Math.min(layout.slideWidth, layout.slideHeight);
  drawMatteAndPhoto(
    ctx,
    layout.stripWidth,
    layout.stripHeight,
    img,
    photoWidth,
    photoHeight,
    layout.photoDrawRect,
    layout.photoSourceCrop,
    settings,
    refDim
  );
  drawMetadataBlock(ctx, display, layout.metadataRect, layout.textColor, settings, refDim);

  return layout;
}
