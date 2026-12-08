import { memo, useCallback, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { SourcePhoto } from '../types/domain';

export interface BatchStripProps {
  photos: SourcePhoto[];
  activePhotoId: string | null;
  onSelectPhoto: (id: string) => void;
  onRemovePhoto: (id: string) => void;
  onClearAll: () => void;
}

interface BatchThumbItemProps {
  id: string;
  fileName: string;
  thumbSrc: string | null;
  hasExtractedExif: boolean;
  isActive: boolean;
  onSelectPhoto: (id: string) => void;
  onRemovePhoto: (id: string) => void;
  registerItemRef: (id: string, el: HTMLDivElement | null) => void;
}

const BatchThumbItem = memo(function BatchThumbItem({
  id,
  fileName,
  thumbSrc,
  hasExtractedExif,
  isActive,
  onSelectPhoto,
  onRemovePhoto,
  registerItemRef,
}: BatchThumbItemProps) {
  return (
    <div
      ref={(el) => registerItemRef(id, el)}
      role="listitem"
      className={`batch-thumb-item ${isActive ? 'is-active' : ''}`}
      title={fileName}
    >
      <button
        type="button"
        className="batch-thumb-select"
        onClick={() => onSelectPhoto(id)}
        aria-label={`Select ${fileName}`}
        aria-pressed={isActive}
      >
        {thumbSrc ? (
          <img
            src={thumbSrc}
            alt={fileName}
            className="batch-thumb-img"
            decoding="async"
          />
        ) : (
          <div className="batch-thumb-placeholder" aria-hidden="true" />
        )}
        {!hasExtractedExif && (
          <span className="batch-no-exif-badge">No EXIF</span>
        )}
      </button>

      <button
        type="button"
        className="batch-thumb-remove"
        onClick={(event) => {
          event.stopPropagation();
          onRemovePhoto(id);
        }}
        aria-label={`Remove ${fileName}`}
        title={`Remove ${fileName}`}
      >
        <X size={12} />
      </button>
    </div>
  );
});

/** Bottom horizontal Source Photo strip for navigating and managing a Batch. */
export function BatchStrip({
  photos,
  activePhotoId,
  onSelectPhoto,
  onRemovePhoto,
  onClearAll,
}: BatchStripProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const registerItemRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      itemRefs.current.set(id, el);
    } else {
      itemRefs.current.delete(id);
    }
  }, []);

  useEffect(() => {
    if (!activePhotoId) return;
    const itemEl = itemRefs.current.get(activePhotoId);
    if (!itemEl) return;

    if (typeof itemEl.scrollIntoView === 'function') {
      itemEl.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: 'auto',
      });
    }

    const container = scrollContainerRef.current;
    if (
      container &&
      document.activeElement instanceof HTMLElement &&
      container.contains(document.activeElement)
    ) {
      const selectBtn = itemEl.querySelector<HTMLButtonElement>('.batch-thumb-select');
      if (selectBtn && document.activeElement !== selectBtn) {
        selectBtn.focus({ preventScroll: true });
      }
    }
  }, [activePhotoId]);

  if (photos.length === 0) return null;

  const activeIndex = activePhotoId
    ? Math.max(0, photos.findIndex((photo) => photo.id === activePhotoId))
    : 0;

  return (
    <section
      className="batch-strip"
      aria-label="Batch photos"
      aria-keyshortcuts={photos.length > 1 ? 'ArrowLeft ArrowRight' : undefined}
    >
      <div className="batch-strip-header">
        <div className="batch-strip-title-group">
          <span className="batch-strip-count">
            {photos.length === 1
              ? '1 Source Photo'
              : `Batch · ${photos.length} Source Photos`}
          </span>
          {photos.length > 1 && (
            <span className="batch-strip-position" title="Use Left and Right arrow keys to move between photos">
              {activeIndex + 1} / {photos.length} · ← →
            </span>
          )}
        </div>
        {photos.length > 1 && (
          <button
            type="button"
            className="batch-clear-btn"
            onClick={onClearAll}
          >
            Clear all
          </button>
        )}
      </div>

      <div ref={scrollContainerRef} className="batch-strip-scroll" role="list">
        {photos.map((photo) => {
          const thumbSrc =
            photo.thumbnailUrl !== undefined ? photo.thumbnailUrl : photo.previewUrl;
          return (
            <BatchThumbItem
              key={photo.id}
              id={photo.id}
              fileName={photo.fileName}
              thumbSrc={thumbSrc}
              hasExtractedExif={photo.hasExtractedExif}
              isActive={photo.id === activePhotoId}
              onSelectPhoto={onSelectPhoto}
              onRemovePhoto={onRemovePhoto}
              registerItemRef={registerItemRef}
            />
          );
        })}
      </div>
    </section>
  );
}
