import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Maximize2, MoveHorizontal, ZoomIn } from 'lucide-react';
import type { PanoramaStripLayout } from '../lib/layoutMath';
import { resolveEffectiveMetadata } from '../lib/metadataFormat';
import { getCachedPreview, loadPreviewSource } from '../lib/previewCache';
import {
  ensureFontsLoaded,
  loadImageElement,
  renderPanoramaStripToCanvas,
  renderSingleFrameToCanvas,
} from '../lib/renderer';
import type {
  ExportSettings,
  FrameStyleSettings,
  PanoramaSettings,
  SourcePhoto,
  WorkspaceMode,
} from '../types/domain';

export interface PreviewCanvasProps {
  photo: SourcePhoto;
  workspaceMode: WorkspaceMode;
  frameSettings: FrameStyleSettings;
  panoramaSettings: PanoramaSettings;
  exportSettings: ExportSettings;
  onPanoramaOffsetChange: (nextOffset: number) => void;
  isDecoding: boolean;
  decodingStatus: string | null;
}

const SINGLE_PREVIEW_WIDTH = 1080;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Live Canvas preview of the active Source Photo with Panorama seam overlays and drag-to-pan. */
export function PreviewCanvas({
  photo,
  workspaceMode,
  frameSettings,
  panoramaSettings,
  exportSettings,
  onPanoramaOffsetChange,
  isDecoding,
  decodingStatus,
}: PreviewCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fontsReadyRef = useRef(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startOffset: number;
  } | null>(null);

  const [fontsReadyTick, setFontsReadyTick] = useState(0);
  const [previewLoadTick, setPreviewLoadTick] = useState(0);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 600,
  });
  const [renderMeta, setRenderMeta] = useState<{
    width: number;
    height: number;
    panoramaLayout: PanoramaStripLayout | null;
  }>({
    width: 1080,
    height: 1350,
    panoramaLayout: null,
  });
  const [zoomMode, setZoomMode] = useState<'fit' | 'actual'>('fit');
  const [isDraggingPan, setIsDraggingPan] = useState(false);

  // Measure the preview stage so the Canvas wrapper scales crisply without distortion.
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const updateSize = () => {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(stageEl);
    return () => observer.disconnect();
  }, []);

  // Ensure self-hosted fonts are loaded before final typography pass.
  useEffect(() => {
    if (fontsReadyRef.current) return;
    let cancelled = false;
    ensureFontsLoaded()
      .then(() => {
        if (!cancelled) {
          fontsReadyRef.current = true;
          setFontsReadyTick((tick) => tick + 1);
        }
      })
      .catch(() => {
        // Fallback system fonts remain usable if font loading fails.
      });
    return () => {
      cancelled = true;
    };
  }, [frameSettings.fontFamily]);

  const drawSourceToCanvas = useCallback(
    (source: CanvasImageSource) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const metadata = resolveEffectiveMetadata(photo);

      let nextLayout: PanoramaStripLayout | null = null;
      if (workspaceMode === 'panorama') {
        const previewSlideWidth = panoramaSettings.slideCount >= 4 ? 720 : 900;
        nextLayout = renderPanoramaStripToCanvas(
          canvas,
          source,
          photo.width,
          photo.height,
          metadata,
          frameSettings,
          panoramaSettings,
          previewSlideWidth
        );
      } else {
        renderSingleFrameToCanvas(
          canvas,
          source,
          photo.width,
          photo.height,
          metadata,
          frameSettings,
          SINGLE_PREVIEW_WIDTH
        );
      }

      setRenderMeta((prev) => {
        if (
          prev.width === canvas.width &&
          prev.height === canvas.height &&
          prev.panoramaLayout?.slideCount === nextLayout?.slideCount
        ) {
          return prev;
        }
        return {
          width: canvas.width,
          height: canvas.height,
          panoramaLayout: nextLayout,
        };
      });
    },
    [photo, workspaceMode, frameSettings, panoramaSettings]
  );

  // Render preview onto Canvas via requestAnimationFrame using LRU-cached preview bitmaps.
  useEffect(() => {
    let cancelled = false;
    let frameId = 0;

    const cached = getCachedPreview(photo.id);
    if (cached) {
      frameId = window.requestAnimationFrame(() => {
        if (!cancelled) {
          drawSourceToCanvas(cached.source);
        }
      });
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(frameId);
      };
    }

    // Cold cache miss: paint tiny thumbnail immediately if available, while decoding 1920px preview.
    if (photo.thumbnailUrl) {
      loadImageElement(photo.thumbnailUrl)
        .then((thumbImg) => {
          if (cancelled || getCachedPreview(photo.id)) return;
          frameId = window.requestAnimationFrame(() => {
            if (!cancelled && !getCachedPreview(photo.id)) {
              drawSourceToCanvas(thumbImg);
            }
          });
        })
        .catch(() => {
          // Ignore transient thumbnail errors; full preview load follows below.
        });
    }

    loadPreviewSource(photo)
      .then(() => {
        if (!cancelled) {
          setPreviewLoadTick((tick) => tick + 1);
        }
      })
      .catch(() => {
        // Ignore decode cancellation/errors if user switched away.
      });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [photo, drawSourceToCanvas, fontsReadyTick, previewLoadTick]);

  const displayDimensions = useMemo(() => {
    const padX = 48;
    const padY = 48;
    const availW = Math.max(200, stageSize.width - padX);
    const availH = Math.max(200, stageSize.height - padY);
    const aspect = renderMeta.width > 0 && renderMeta.height > 0
      ? renderMeta.width / renderMeta.height
      : 1;

    if (zoomMode === 'actual') {
      return {
        width: renderMeta.width,
        height: renderMeta.height,
        zoomPercent: 100,
      };
    }

    let width = availW;
    let height = width / aspect;
    if (height > availH) {
      height = availH;
      width = height * aspect;
    }

    const zoomPercent =
      renderMeta.width > 0 ? Math.round((width / renderMeta.width) * 100) : 100;

    return {
      width: Math.max(120, Math.round(width)),
      height: Math.max(120, Math.round(height)),
      zoomPercent,
    };
  }, [stageSize, renderMeta.width, renderMeta.height, zoomMode]);

  const summaryText = useMemo(() => {
    if (workspaceMode === 'panorama') {
      const slideCount =
        renderMeta.panoramaLayout?.slideCount ?? panoramaSettings.slideCount;
      if (exportSettings.resolution === 'original') {
        return `${slideCount} Slides · ${panoramaSettings.slideAspect} each · Original`;
      }
      const slideOutW = Number(exportSettings.resolution);
      const slideOutH =
        panoramaSettings.slideAspect === '4:5'
          ? Math.round(slideOutW * 1.25)
          : slideOutW;
      return `${slideCount} Slides · ${panoramaSettings.slideAspect} each · ${slideOutW} × ${slideOutH} px`;
    }

    const aspectLabel =
      frameSettings.aspectMode === 'native' ? 'Native' : frameSettings.aspectMode;
    if (exportSettings.resolution === 'original') {
      return `Original (${photo.width} × ${photo.height} src) · ${aspectLabel}`;
    }
    const outW = Number(exportSettings.resolution);
    const outH =
      renderMeta.width > 0
        ? Math.round(outW * (renderMeta.height / renderMeta.width))
        : outW;
    return `${outW} × ${outH} px · ${aspectLabel}`;
  }, [
    workspaceMode,
    renderMeta,
    panoramaSettings.slideCount,
    panoramaSettings.slideAspect,
    exportSettings.resolution,
    frameSettings.aspectMode,
    photo.width,
    photo.height,
  ]);

  const canDragPan =
    workspaceMode === 'panorama' && panoramaSettings.fitMode === 'fill';

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!canDragPan) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startOffset: panoramaSettings.horizontalOffset,
    };
    setIsDraggingPan(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.startX;
    const sensitivity = Math.max(180, displayDimensions.width * 0.65);
    const nextOffset = clamp(drag.startOffset - deltaX / sensitivity, 0, 1);
    onPanoramaOffsetChange(Number(nextOffset.toFixed(3)));
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragStateRef.current = null;
    setIsDraggingPan(false);
  };

  const slideCount =
    workspaceMode === 'panorama'
      ? renderMeta.panoramaLayout?.slideCount ?? panoramaSettings.slideCount
      : 1;

  return (
    <section className="preview-shell" aria-label="Matte preview">
      <div className="preview-toolbar">
        <div className="preview-summary-pill">
          <span className="preview-filename" title={photo.fileName}>
            {photo.fileName}
          </span>
          <span className="preview-dot" aria-hidden="true">
            ·
          </span>
          <span className="preview-spec-text">{summaryText}</span>
        </div>

        <div className="preview-toolbar-actions">
          {canDragPan && (
            <span className="preview-hint-pill">
              <MoveHorizontal size={13} />
              <span>Drag to pan</span>
            </span>
          )}
          <button
            type="button"
            className="btn-ghost preview-zoom-btn"
            onClick={() => setZoomMode((m) => (m === 'fit' ? 'actual' : 'fit'))}
            title={zoomMode === 'fit' ? 'Switch to 100% preview scale' : 'Fit to stage'}
          >
            {zoomMode === 'fit' ? <ZoomIn size={14} /> : <Maximize2 size={14} />}
            <span>{zoomMode === 'fit' ? `Fit (${displayDimensions.zoomPercent}%)` : '100%'}</span>
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        className={`preview-stage ${zoomMode === 'actual' ? 'is-scrollable' : ''}`}
      >
        <div
          className={`preview-canvas-frame ${canDragPan ? 'is-pannable' : ''} ${
            isDraggingPan ? 'is-panning' : ''
          }`}
          style={{
            width: `${displayDimensions.width}px`,
            height: `${displayDimensions.height}px`,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <canvas ref={canvasRef} className="preview-canvas" />

          {workspaceMode === 'panorama' && slideCount > 1 && (
            <div className="panorama-seam-overlay" aria-hidden="true">
              {Array.from({ length: slideCount - 1 }, (_, index) => {
                const leftPercent = ((index + 1) / slideCount) * 100;
                return (
                  <div
                    key={index}
                    className="panorama-seam-line"
                    style={{ left: `${leftPercent}%` }}
                  />
                );
              })}

              {Array.from({ length: slideCount }, (_, index) => {
                const leftPercent = (index / slideCount) * 100;
                const widthPercent = 100 / slideCount;
                return (
                  <div
                    key={index}
                    className="panorama-slide-slot"
                    style={{
                      left: `${leftPercent}%`,
                      width: `${widthPercent}%`,
                    }}
                  >
                    <span className="panorama-slide-badge">Slide {index + 1}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {isDecoding && (
          <div className="preview-decoding-toast" role="status">
            <Loader2 size={15} className="spin" />
            <span>{decodingStatus ?? 'Decoding Source Photos...'}</span>
          </div>
        )}
      </div>
    </section>
  );
}
