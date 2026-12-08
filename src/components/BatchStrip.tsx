import { X } from 'lucide-react';
import type { SourcePhoto } from '../types/domain';

export interface BatchStripProps {
  photos: SourcePhoto[];
  activePhotoId: string | null;
  onSelectPhoto: (id: string) => void;
  onRemovePhoto: (id: string) => void;
  onClearAll: () => void;
}

/** Bottom horizontal Source Photo strip for navigating and managing a Batch. */
export function BatchStrip({
  photos,
  activePhotoId,
  onSelectPhoto,
  onRemovePhoto,
  onClearAll,
}: BatchStripProps) {
  if (photos.length === 0) return null;

  return (
    <section className="batch-strip" aria-label="Batch photos">
      <div className="batch-strip-header">
        <span className="batch-strip-count">
          {photos.length === 1
            ? '1 Source Photo'
            : `Batch · ${photos.length} Source Photos`}
        </span>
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

      <div className="batch-strip-scroll" role="list">
        {photos.map((photo) => {
          const isActive = photo.id === activePhotoId;
          return (
            <div
              key={photo.id}
              role="listitem"
              className={`batch-thumb-item ${isActive ? 'is-active' : ''}`}
              title={photo.fileName}
            >
              <button
                type="button"
                className="batch-thumb-select"
                onClick={() => onSelectPhoto(photo.id)}
                aria-label={`Select ${photo.fileName}`}
                aria-pressed={isActive}
              >
                <img
                  src={photo.previewUrl}
                  alt={photo.fileName}
                  className="batch-thumb-img"
                  loading="lazy"
                />
                {!photo.hasExtractedExif && (
                  <span className="batch-no-exif-badge">No EXIF</span>
                )}
              </button>

              <button
                type="button"
                className="batch-thumb-remove"
                onClick={(event) => {
                  event.stopPropagation();
                  onRemovePhoto(photo.id);
                }}
                aria-label={`Remove ${photo.fileName}`}
                title={`Remove ${photo.fileName}`}
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
