import { useRef, useState } from 'react';
import { ImagePlus, Loader2, ShieldCheck, Upload } from 'lucide-react';

const ACCEPTED_TYPES = '.jpg,.jpeg,.png,.webp,.heic,.heif,image/*';

export interface DropZoneProps {
  variant: 'hero' | 'compact';
  isDecoding: boolean;
  decodingStatus: string | null;
  onFilesSelected: (files: FileList | File[]) => void;
}

/** Drag-and-drop and file picker for loading Source Photos (hero or header button). */
export function DropZone({
  variant,
  isDecoding,
  decodingStatus,
  onFilesSelected,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const openPicker = () => {
    if (isDecoding) return;
    inputRef.current?.click();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      onFilesSelected(files);
    }
    // Reset input so re-selecting the same file triggers onChange.
    event.target.value = '';
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsDragOver(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
    if (isDecoding) return;
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      onFilesSelected(event.dataTransfer.files);
    }
  };

  if (variant === 'compact') {
    return (
      <div className="dropzone-compact">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          multiple
          className="sr-only"
          onChange={handleInputChange}
          aria-label="Add source photos"
        />
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={openPicker}
          disabled={isDecoding}
        >
          {isDecoding ? (
            <>
              <Loader2 size={15} className="spin" />
              <span>{decodingStatus ?? 'Decoding...'}</span>
            </>
          ) : (
            <>
              <ImagePlus size={15} />
              <span>+ Add Photos</span>
            </>
          )}
        </button>
      </div>
    );
  }

  return (
    <div
      className={`dropzone-hero ${isDragOver ? 'is-drag-over' : ''} ${
        isDecoding ? 'is-decoding' : ''
      }`}
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        multiple
        className="sr-only"
        onChange={handleInputChange}
        aria-label="Select source photos"
      />

      <div className="dropzone-corner is-tl" aria-hidden="true" />
      <div className="dropzone-corner is-tr" aria-hidden="true" />
      <div className="dropzone-corner is-bl" aria-hidden="true" />
      <div className="dropzone-corner is-br" aria-hidden="true" />

      <div className="dropzone-hero-icon" aria-hidden="true">
        {isDecoding ? <Loader2 size={28} className="spin" /> : <Upload size={28} />}
      </div>

      {isDecoding ? (
        <div className="dropzone-hero-copy">
          <h2>Decoding Source Photos</h2>
          <p className="dropzone-status-text">
            {decodingStatus ?? 'Preparing image preview and reading EXIF metadata...'}
          </p>
        </div>
      ) : (
        <>
          <div className="dropzone-hero-copy">
            <h2>Drop your edited photos here</h2>
            <p>
              Add a single shot, a Batch of photos, or a wide panorama for a swipeable
              carousel.
            </p>
          </div>

          <button type="button" className="btn btn-primary" onClick={openPicker}>
            <ImagePlus size={16} />
            <span>Select Photos</span>
          </button>

          <div className="dropzone-hero-meta">
            <span className="dropzone-formats">JPEG · PNG · WebP · HEIC / HEIF</span>
            <span className="dropzone-privacy-pill">
              <ShieldCheck size={13} />
              100% local in your browser
            </span>
          </div>
        </>
      )}
    </div>
  );
}
