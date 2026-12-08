import { memo, useCallback, useEffect, useRef } from 'react';
import { Check, CheckSquare, X } from 'lucide-react';
import type { SourcePhoto } from '../types/domain';

export interface ThumbClickModifiers {
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}

export interface BatchStripProps {
  photos: SourcePhoto[];
  activePhotoId: string | null;
  selectedPhotoIds: string[];
  isSelectMode: boolean;
  onSelectPhoto: (id: string, modifiers?: ThumbClickModifiers) => void;
  onToggleSelectPhoto: (id: string, shiftKey: boolean) => void;
  onToggleSelectMode: () => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onRemovePhoto: (id: string) => void;
  onClearAll: () => void;
}

interface BatchThumbItemProps {
  id: string;
  fileName: string;
  thumbSrc: string | null;
  hasExtractedExif: boolean;
  isActive: boolean;
  isSelected: boolean;
  showMultiSelectControls: boolean;
  onSelectPhoto: (id: string, modifiers?: ThumbClickModifiers) => void;
  onToggleSelectPhoto: (id: string, shiftKey: boolean) => void;
  onRemovePhoto: (id: string) => void;
  registerItemRef: (id: string, el: HTMLDivElement | null) => void;
}

const BatchThumbItem = memo(function BatchThumbItem({
  id,
  fileName,
  thumbSrc,
  hasExtractedExif,
  isActive,
  isSelected,
  showMultiSelectControls,
  onSelectPhoto,
  onToggleSelectPhoto,
  onRemovePhoto,
  registerItemRef,
}: BatchThumbItemProps) {
  return (
    <div
      ref={(el) => registerItemRef(id, el)}
      role="listitem"
      className={`batch-thumb-item ${isActive ? 'is-active' : ''} ${
        isSelected ? 'is-selected' : ''
      }`}
      title={fileName}
    >
      <button
        type="button"
        className="batch-thumb-select"
        onClick={(event) =>
          onSelectPhoto(id, {
            shiftKey: event.shiftKey,
            ctrlKey: event.ctrlKey,
            metaKey: event.metaKey,
          })
        }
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

      {showMultiSelectControls && (
        <button
          type="button"
          role="checkbox"
          aria-checked={isSelected}
          className={`batch-thumb-check ${isSelected ? 'is-checked' : ''}`}
          onClick={(event) => {
            event.stopPropagation();
            onToggleSelectPhoto(id, event.shiftKey);
          }}
          aria-label={
            isSelected
              ? `Remove ${fileName} from selection`
              : `Add ${fileName} to selection`
          }
          title={
            isSelected
              ? `Remove ${fileName} from selection`
              : `Add ${fileName} to selection (Shift+click for range)`
          }
        >
          {isSelected && <Check size={11} strokeWidth={2.75} />}
        </button>
      )}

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
  selectedPhotoIds,
  isSelectMode,
  onSelectPhoto,
  onToggleSelectPhoto,
  onToggleSelectMode,
  onSelectAll,
  onClearSelection,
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
  const selectedIdSet = new Set(selectedPhotoIds);
  const selectedCount = selectedPhotoIds.length;
  const showMultiSelectControls = photos.length > 1;
  const showSelectionTray = isSelectMode || selectedCount > 0;

  return (
    <section
      className={`batch-strip ${showSelectionTray ? 'is-selecting' : ''}`}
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
          {selectedCount > 0 ? (
            <span className="batch-selection-pill">
              {selectedCount} selected
            </span>
          ) : (
            isSelectMode && (
              <span className="batch-selection-hint">
                Click thumbnails to select
              </span>
            )
          )}
        </div>
        {photos.length > 1 && (
          <div className="batch-strip-actions">
            {showSelectionTray ? (
              <>
                {selectedCount < photos.length && (
                  <button
                    type="button"
                    className="batch-action-btn"
                    onClick={onSelectAll}
                  >
                    Select all
                  </button>
                )}
                <button
                  type="button"
                  className="batch-action-btn"
                  onClick={onClearSelection}
                >
                  {selectedCount > 0 ? 'Clear selection' : 'Cancel'}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="batch-action-btn"
                onClick={onToggleSelectMode}
                title="Select multiple Source Photos to edit Metadata together"
              >
                <CheckSquare size={12} />
                <span>Select</span>
              </button>
            )}
            <button
              type="button"
              className="batch-clear-btn"
              onClick={onClearAll}
            >
              Clear all
            </button>
          </div>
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
              isSelected={selectedIdSet.has(photo.id)}
              showMultiSelectControls={showMultiSelectControls}
              onSelectPhoto={onSelectPhoto}
              onToggleSelectPhoto={onToggleSelectPhoto}
              onRemovePhoto={onRemovePhoto}
              registerItemRef={registerItemRef}
            />
          );
        })}
      </div>
    </section>
  );
}
