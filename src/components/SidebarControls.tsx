import { useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  Check,
  CheckSquare,
  Columns3,
  CopyCheck,
  Download,
  Frame,
  LayoutTemplate,
  Loader2,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Type,
} from 'lucide-react';
import type { ExportProgress } from '../lib/exportEngine';
import { suggestPanoramaSlideCount } from '../lib/layoutMath';
import {
  formatCaptureDate,
  resolveSelectionFieldState,
  type EditableMetadataFieldKey,
} from '../lib/metadataFormat';
import { BUILTIN_PRESETS, MATTE_SWATCHES } from '../lib/presets';
import type {
  AspectMode,
  CustomPreset,
  DateFormatId,
  ExifMetadata,
  ExportFormat,
  ExportResolution,
  ExportSettings,
  FontFamilyId,
  FrameStyleSettings,
  MetadataVisibility,
  PanoramaAspectMode,
  PanoramaSettings,
  PanoramaTextPlacement,
  SourcePhoto,
  WorkspaceMode,
} from '../types/domain';

export interface SidebarControlsProps {
  workspaceMode: WorkspaceMode;
  photosCount: number;
  activePhoto: SourcePhoto | null;
  selectedPhotos: SourcePhoto[];
  frameSettings: FrameStyleSettings;
  panoramaSettings: PanoramaSettings;
  exportSettings: ExportSettings;
  customPresets: CustomPreset[];
  exportProgress: ExportProgress | null;
  isDecoding: boolean;
  onUpdateFrameSettings: (patch: Partial<FrameStyleSettings>) => void;
  onUpdateVisibility: (key: keyof MetadataVisibility, visible: boolean) => void;
  onUpdatePanoramaSettings: (patch: Partial<PanoramaSettings>) => void;
  onUpdateExportSettings: (patch: Partial<ExportSettings>) => void;
  onApplyCustomPreset: (preset: CustomPreset) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onUpdatePhotosOverride: (
    photoIds: string[],
    key: keyof ExifMetadata,
    value: string
  ) => void;
  onResetPhotosOverride: (photoIds: string[], key?: keyof ExifMetadata) => void;
  onApplyFieldToAllPhotos: (key: 'titleLocation' | 'handleCredit', value: string) => void;
  onClearSelection: () => void;
  onExport: () => void;
}

const ASPECT_OPTIONS: Array<{ value: AspectMode; label: string }> = [
  { value: '4:5', label: '4:5' },
  { value: '1:1', label: '1:1' },
  { value: '9:16', label: '9:16' },
  { value: 'native', label: 'Native' },
];

const FONT_OPTIONS: Array<{ value: FontFamilyId; label: string }> = [
  { value: 'inter', label: 'Inter' },
  { value: 'instrument-serif', label: 'Instrument Serif' },
  { value: 'jetbrains-mono', label: 'JetBrains Mono' },
];

const DATE_FORMAT_OPTIONS: Array<{ value: DateFormatId; label: string }> = [
  { value: 'mmm-d-yyyy', label: 'Dec 7, 2026' },
  { value: 'iso', label: '2026-12-07' },
  { value: 'us-short', label: '12/07/26' },
];

const PANORAMA_SLIDE_COUNTS = [2, 3, 4, 5] as const;

const RESOLUTION_OPTIONS: Array<{ value: ExportResolution; label: string }> = [
  { value: '1080', label: '1080px' },
  { value: '2160', label: '2160px' },
  { value: 'original', label: 'Original' },
];

const FORMAT_OPTIONS: Array<{ value: ExportFormat; label: string }> = [
  { value: 'jpeg', label: 'JPEG 95%' },
  { value: 'png', label: 'PNG' },
];

interface ToggleFieldConfig {
  visKey: keyof MetadataVisibility;
  label: string;
}

const METADATA_TOGGLES: ToggleFieldConfig[] = [
  { visKey: 'cameraModel', label: 'Camera' },
  { visKey: 'lensModel', label: 'Lens' },
  { visKey: 'focalLength', label: 'Focal' },
  { visKey: 'aperture', label: 'Aperture' },
  { visKey: 'shutterSpeed', label: 'Shutter' },
  { visKey: 'iso', label: 'ISO' },
  { visKey: 'captureDate', label: 'Date' },
  { visKey: 'titleLocation', label: 'Title / Location' },
  { visKey: 'handleCredit', label: 'Handle / Credit' },
];

interface EditableMetadataFieldProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  isMixed?: boolean;
  isOverridden: boolean;
  hasExifSource: boolean;
  onChange: (value: string) => void;
  onReset: () => void;
  extraAction?: React.ReactNode;
}

function EditableMetadataField({
  id,
  label,
  value,
  placeholder,
  isMixed = false,
  isOverridden,
  hasExifSource,
  onChange,
  onReset,
  extraAction,
}: EditableMetadataFieldProps) {
  return (
    <div className="meta-field">
      <div className="meta-field-head">
        <label htmlFor={id} className="meta-field-label">
          {label}
        </label>
        <div className="meta-field-badges">
          {isMixed && <span className="source-badge is-mixed">Mixed</span>}
          {isOverridden ? (
            <span className="source-badge is-override">Edited</span>
          ) : !isMixed && hasExifSource ? (
            <span className="source-badge is-exif">EXIF</span>
          ) : null}
          {isOverridden && (
            <button
              type="button"
              className="meta-reset-btn"
              onClick={onReset}
              title="Reset to EXIF value"
              aria-label={`Reset ${label} to EXIF`}
            >
              <RotateCcw size={11} />
            </button>
          )}
          {extraAction}
        </div>
      </div>
      <input
        id={id}
        type="text"
        className="studio-input"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

interface MetadataFieldSpec {
  id: string;
  key: EditableMetadataFieldKey;
  label: string;
  placeholder: string;
}

const METADATA_FIELD_SPECS: Record<EditableMetadataFieldKey, MetadataFieldSpec> = {
  cameraMake: {
    id: 'meta-camera-make',
    key: 'cameraMake',
    label: 'Make',
    placeholder: 'e.g. Fujifilm',
  },
  cameraModel: {
    id: 'meta-camera-model',
    key: 'cameraModel',
    label: 'Camera',
    placeholder: 'e.g. X-T5',
  },
  lensModel: {
    id: 'meta-lens',
    key: 'lensModel',
    label: 'Lens',
    placeholder: 'e.g. XF 35mm f/1.4 R',
  },
  focalLength: {
    id: 'meta-focal',
    key: 'focalLength',
    label: 'Focal Length',
    placeholder: '35mm',
  },
  aperture: {
    id: 'meta-aperture',
    key: 'aperture',
    label: 'Aperture',
    placeholder: 'f/2.0',
  },
  shutterSpeed: {
    id: 'meta-shutter',
    key: 'shutterSpeed',
    label: 'Shutter',
    placeholder: '1/500s',
  },
  iso: {
    id: 'meta-iso',
    key: 'iso',
    label: 'ISO',
    placeholder: 'ISO 160',
  },
  captureDateText: {
    id: 'meta-date',
    key: 'captureDateText',
    label: 'Capture Date',
    placeholder: 'e.g. Dec 7, 2026',
  },
  titleLocation: {
    id: 'meta-title',
    key: 'titleLocation',
    label: 'Title / Location',
    placeholder: 'e.g. Kyoto Dusk',
  },
  handleCredit: {
    id: 'meta-handle',
    key: 'handleCredit',
    label: 'Handle / Credit',
    placeholder: 'e.g. @yourhandle',
  },
};

/** Right studio control panel for Presets, Matte, Panorama Split, Typography, Metadata, and Export. */
export function SidebarControls({
  workspaceMode,
  photosCount,
  activePhoto,
  selectedPhotos,
  frameSettings,
  panoramaSettings,
  exportSettings,
  customPresets,
  exportProgress,
  isDecoding,
  onUpdateFrameSettings,
  onUpdateVisibility,
  onUpdatePanoramaSettings,
  onUpdateExportSettings,
  onApplyCustomPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onUpdatePhotosOverride,
  onResetPhotosOverride,
  onApplyFieldToAllPhotos,
  onClearSelection,
  onExport,
}: SidebarControlsProps) {
  const [presetNameInput, setPresetNameInput] = useState('');
  const [appliedAllField, setAppliedAllField] = useState<
    'titleLocation' | 'handleCredit' | null
  >(null);

  const handleSavePresetSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = presetNameInput.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setPresetNameInput('');
  };

  const handleAutoSlideCount = () => {
    if (!activePhoto) return;
    const suggested = suggestPanoramaSlideCount(
      activePhoto.width,
      activePhoto.height,
      panoramaSettings.slideAspect
    );
    onUpdatePanoramaSettings({ slideCount: suggested });
  };

  const isMultiEdit = workspaceMode === 'batch' && selectedPhotos.length >= 2;
  const targetPhotos = isMultiEdit
    ? selectedPhotos
    : activePhoto
      ? [activePhoto]
      : [];
  const targetIds = targetPhotos.map((photo) => photo.id);
  const hasAnyOverrides = targetPhotos.some(
    (photo) => Object.keys(photo.overrides).length > 0
  );

  const formattedExifDate =
    !isMultiEdit && activePhoto && activePhoto.exif.captureDateIso
      ? formatCaptureDate(
          activePhoto.exif.captureDateIso,
          '',
          frameSettings.dateFormat
        )
      : '';

  const isExporting = exportProgress !== null;

  const getExportButtonLabel = (): string => {
    if (exportProgress) {
      return exportProgress.label || `Exporting ${exportProgress.current}/${exportProgress.total}...`;
    }
    if (workspaceMode === 'panorama') {
      return `Export ${panoramaSettings.slideCount} Panorama Slides (ZIP)`;
    }
    if (photosCount > 1) {
      return `Export Batch ZIP (${photosCount})`;
    }
    return 'Export Photo';
  };

  const handleApplyToAll = (
    key: 'titleLocation' | 'handleCredit',
    value: string
  ) => {
    onApplyFieldToAllPhotos(key, value);
    setAppliedAllField(key);
    window.setTimeout(() => {
      setAppliedAllField((prev) => (prev === key ? null : prev));
    }, 1500);
  };

  const renderField = (key: EditableMetadataFieldKey) => {
    const spec = METADATA_FIELD_SPECS[key];
    const state = resolveSelectionFieldState(targetPhotos, key);

    let placeholder = spec.placeholder;
    if (key === 'captureDateText' && formattedExifDate) {
      placeholder = formattedExifDate;
    }
    if (state.isMixed) {
      placeholder = 'Mixed values — type to apply to selected';
    }

    const showApplyAll =
      !isMultiEdit &&
      photosCount > 1 &&
      workspaceMode === 'batch' &&
      (key === 'titleLocation' || key === 'handleCredit');

    const extraAction = showApplyAll ? (
      <button
        type="button"
        className="btn-apply-all"
        onClick={() => handleApplyToAll(key, state.sharedValue)}
        title={`Apply ${spec.label} to all photos in Batch`}
      >
        <CopyCheck size={11} />
        <span>{appliedAllField === key ? 'Applied' : 'Apply all'}</span>
      </button>
    ) : undefined;

    return (
      <EditableMetadataField
        key={spec.key}
        id={spec.id}
        label={spec.label}
        value={state.sharedValue}
        placeholder={placeholder}
        isMixed={state.isMixed}
        isOverridden={state.isOverridden}
        hasExifSource={state.hasExifSource}
        onChange={(value) => onUpdatePhotosOverride(targetIds, spec.key, value)}
        onReset={() => onResetPhotosOverride(targetIds, spec.key)}
        extraAction={extraAction}
      />
    );
  };

  return (
    <aside className="studio-sidebar" aria-label="Studio controls">
      <div className="sidebar-scroll">
        {/* 1. Layout Presets & Custom Presets */}
        <section className="inspector-section">
          <div className="control-card-header">
            <LayoutTemplate size={15} />
            <h2>Layout Presets</h2>
          </div>

          <div className="preset-grid">
            {BUILTIN_PRESETS.map((preset) => {
              const isSelected = frameSettings.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-card ${isSelected ? 'is-active' : ''}`}
                  onClick={() => onUpdateFrameSettings(preset.defaults)}
                  aria-pressed={isSelected}
                >
                  <div className="preset-card-top">
                    <span className="preset-card-title">{preset.name}</span>
                    {isSelected && <Check size={13} className="preset-check" />}
                  </div>
                  <p className="preset-card-desc">{preset.description}</p>
                </button>
              );
            })}
          </div>

          <form className="custom-preset-form" onSubmit={handleSavePresetSubmit}>
            <input
              type="text"
              className="studio-input"
              placeholder="New custom preset name..."
              value={presetNameInput}
              onChange={(event) => setPresetNameInput(event.target.value)}
              maxLength={40}
              aria-label="Custom preset name"
            />
            <button
              type="submit"
              className="btn btn-secondary btn-sm"
              disabled={!presetNameInput.trim()}
            >
              <BookmarkPlus size={14} />
              <span>Save</span>
            </button>
          </form>

          {customPresets.length > 0 && (
            <ul className="custom-preset-list" aria-label="Saved custom presets">
              {customPresets.map((preset) => (
                <li key={preset.id} className="custom-preset-item">
                  <button
                    type="button"
                    className="custom-preset-apply"
                    onClick={() => onApplyCustomPreset(preset)}
                  >
                    <span>{preset.name}</span>
                    <span className="custom-preset-meta">
                      {preset.settings.aspectMode} · {preset.settings.borderThickness}%
                    </span>
                  </button>
                  <button
                    type="button"
                    className="custom-preset-delete"
                    onClick={() => onDeleteCustomPreset(preset.id)}
                    aria-label={`Delete custom preset ${preset.name}`}
                    title="Delete custom preset"
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 2. Matte & Framing */}
        <section className="inspector-section">
          <div className="control-card-header">
            <Frame size={15} />
            <h2>Matte &amp; Framing</h2>
          </div>

          {workspaceMode === 'batch' && (
            <div className="control-row">
              <span className="control-label">Aspect Mode</span>
              <div className="pill-group" role="group" aria-label="Aspect Mode">
                {ASPECT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`pill-btn ${
                      frameSettings.aspectMode === opt.value ? 'is-active' : ''
                    }`}
                    onClick={() => onUpdateFrameSettings({ aspectMode: opt.value })}
                    aria-pressed={frameSettings.aspectMode === opt.value}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="control-row">
            <div className="control-label-row">
              <span className="control-label">Matte Color</span>
              <span className="control-value-mono">
                {frameSettings.matteColor.toUpperCase()}
              </span>
            </div>
            <div className="swatch-row">
              {MATTE_SWATCHES.map((swatch) => {
                const isActive =
                  frameSettings.matteColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    className={`swatch-btn ${isActive ? 'is-active' : ''}`}
                    style={{ backgroundColor: swatch.hex }}
                    onClick={() => onUpdateFrameSettings({ matteColor: swatch.hex })}
                    title={`${swatch.label} (${swatch.hex})`}
                    aria-label={`Matte color ${swatch.label}`}
                    aria-pressed={isActive}
                  />
                );
              })}

              <label
                className="swatch-picker-label"
                title="Custom Matte color"
                aria-label="Custom Matte color"
              >
                <input
                  type="color"
                  className="swatch-color-input"
                  value={frameSettings.matteColor}
                  onChange={(event) =>
                    onUpdateFrameSettings({ matteColor: event.target.value })
                  }
                />
                <span className="swatch-picker-badge">Custom</span>
              </label>
            </div>
          </div>

          <div className="control-row">
            <div className="control-label-row">
              <label htmlFor="border-thickness-slider" className="control-label">
                Border Thickness
              </label>
              <span className="control-value-mono">
                {frameSettings.borderThickness}%
              </span>
            </div>
            <input
              id="border-thickness-slider"
              type="range"
              className="studio-range"
              min={0}
              max={20}
              step={0.5}
              value={frameSettings.borderThickness}
              onChange={(event) =>
                onUpdateFrameSettings({
                  borderThickness: Number(event.target.value),
                })
              }
            />
          </div>

          <div className="control-row">
            <div className="control-label-row">
              <span className="control-label">Text Color</span>
              <div className="pill-group pill-group-compact">
                <button
                  type="button"
                  className={`pill-btn ${
                    frameSettings.textColorMode === 'auto' ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateFrameSettings({ textColorMode: 'auto' })}
                >
                  Auto
                </button>
                <button
                  type="button"
                  className={`pill-btn ${
                    frameSettings.textColorMode === 'custom' ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateFrameSettings({ textColorMode: 'custom' })}
                >
                  Custom
                </button>
              </div>
            </div>

            {frameSettings.textColorMode === 'custom' && (
              <div className="inline-color-row">
                <input
                  type="color"
                  className="inline-color-input"
                  value={frameSettings.customTextColor}
                  onChange={(event) =>
                    onUpdateFrameSettings({ customTextColor: event.target.value })
                  }
                  aria-label="Custom metadata text color"
                />
                <span className="control-value-mono">
                  {frameSettings.customTextColor.toUpperCase()}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* 3. Panorama Split (Panorama mode only) */}
        {workspaceMode === 'panorama' && (
          <section className="inspector-section">
            <div className="control-card-header">
              <Columns3 size={15} />
              <h2>Panorama Split</h2>
            </div>

            <div className="control-row">
              <span className="control-label">Slide Aspect</span>
              <div className="pill-group">
                {(['4:5', '1:1'] as PanoramaAspectMode[]).map((aspect) => (
                  <button
                    key={aspect}
                    type="button"
                    className={`pill-btn ${
                      panoramaSettings.slideAspect === aspect ? 'is-active' : ''
                    }`}
                    onClick={() =>
                      onUpdatePanoramaSettings({ slideAspect: aspect })
                    }
                  >
                    {aspect}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-row">
              <div className="control-label-row">
                <span className="control-label">Slide Count</span>
                <button
                  type="button"
                  className="btn-inline-accent"
                  onClick={handleAutoSlideCount}
                  disabled={!activePhoto}
                  title="Suggest Slide count from Source Photo ratio"
                >
                  <Sparkles size={12} />
                  <span>
                    Auto
                    {activePhoto
                      ? ` (${suggestPanoramaSlideCount(
                          activePhoto.width,
                          activePhoto.height,
                          panoramaSettings.slideAspect
                        )})`
                      : ''}
                  </span>
                </button>
              </div>
              <div className="pill-group">
                {PANORAMA_SLIDE_COUNTS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    className={`pill-btn ${
                      panoramaSettings.slideCount === count ? 'is-active' : ''
                    }`}
                    onClick={() => onUpdatePanoramaSettings({ slideCount: count })}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-row">
              <span className="control-label">Fit Mode</span>
              <div className="pill-group">
                <button
                  type="button"
                  className={`pill-btn ${
                    panoramaSettings.fitMode === 'fill' ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdatePanoramaSettings({ fitMode: 'fill' })}
                >
                  Fill Strip
                </button>
                <button
                  type="button"
                  className={`pill-btn ${
                    panoramaSettings.fitMode === 'fit' ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdatePanoramaSettings({ fitMode: 'fit' })}
                >
                  Fit Entire Photo
                </button>
              </div>
            </div>

            {panoramaSettings.fitMode === 'fill' && (
              <div className="control-row">
                <div className="control-label-row">
                  <label htmlFor="pano-offset-slider" className="control-label">
                    Horizontal Position
                  </label>
                  <span className="control-value-mono">
                    {Math.round(panoramaSettings.horizontalOffset * 100)}%
                  </span>
                </div>
                <input
                  id="pano-offset-slider"
                  type="range"
                  className="studio-range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={panoramaSettings.horizontalOffset}
                  onChange={(event) =>
                    onUpdatePanoramaSettings({
                      horizontalOffset: Number(event.target.value),
                    })
                  }
                />
              </div>
            )}

            <div className="control-row">
              <span className="control-label">Metadata Placement</span>
              <div className="pill-group">
                {(
                  [
                    { value: 'slide-1', label: 'Slide 1' },
                    { value: 'centered', label: 'Centered Strip' },
                  ] as Array<{ value: PanoramaTextPlacement; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`pill-btn ${
                      panoramaSettings.textPlacement === opt.value ? 'is-active' : ''
                    }`}
                    onClick={() =>
                      onUpdatePanoramaSettings({ textPlacement: opt.value })
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 4. Typography & Polish */}
        <section className="inspector-section">
          <div className="control-card-header">
            <Type size={15} />
            <h2>Typography &amp; Polish</h2>
          </div>

          <div className="control-row">
            <label htmlFor="font-family-select" className="control-label">
              Font Family
            </label>
            <select
              id="font-family-select"
              className="studio-select"
              value={frameSettings.fontFamily}
              onChange={(event) =>
                onUpdateFrameSettings({
                  fontFamily: event.target.value as FontFamilyId,
                })
              }
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="control-row">
            <div className="control-label-row">
              <label htmlFor="font-scale-slider" className="control-label">
                Font Size Scale
              </label>
              <span className="control-value-mono">
                {Math.round(frameSettings.fontScale * 100)}%
              </span>
            </div>
            <input
              id="font-scale-slider"
              type="range"
              className="studio-range"
              min={0.75}
              max={1.4}
              step={0.05}
              value={frameSettings.fontScale}
              onChange={(event) =>
                onUpdateFrameSettings({ fontScale: Number(event.target.value) })
              }
            />
          </div>

          <div className="control-row">
            <label htmlFor="date-format-select" className="control-label">
              Date Format
            </label>
            <select
              id="date-format-select"
              className="studio-select"
              value={frameSettings.dateFormat}
              onChange={(event) =>
                onUpdateFrameSettings({
                  dateFormat: event.target.value as DateFormatId,
                })
              }
            >
              {DATE_FORMAT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="toggle-list">
            <label className="toggle-row">
              <span>Normalize Camera Brands</span>
              <input
                type="checkbox"
                checked={frameSettings.normalizeBrands}
                onChange={(event) =>
                  onUpdateFrameSettings({ normalizeBrands: event.target.checked })
                }
              />
            </label>

            <label className="toggle-row">
              <span>Rounded Inner Corners</span>
              <input
                type="checkbox"
                checked={frameSettings.roundedCorners}
                onChange={(event) =>
                  onUpdateFrameSettings({ roundedCorners: event.target.checked })
                }
              />
            </label>

            <label className="toggle-row">
              <span>Subtle Drop Shadow</span>
              <input
                type="checkbox"
                checked={frameSettings.dropShadow}
                onChange={(event) =>
                  onUpdateFrameSettings({ dropShadow: event.target.checked })
                }
              />
            </label>
          </div>
        </section>

        {/* 5. Metadata & Per-Photo Overrides */}
        <section className="inspector-section">
          <div className="control-card-header control-card-header-split">
            <div className="control-card-title-group">
              <Camera size={15} />
              <h2>Metadata Block</h2>
            </div>
            {targetIds.length > 0 && hasAnyOverrides && (
              <button
                type="button"
                className="btn-inline-muted"
                onClick={() => onResetPhotosOverride(targetIds)}
              >
                <RotateCcw size={12} />
                <span>Reset to EXIF</span>
              </button>
            )}
          </div>

          <div className="meta-toggle-chips" role="group" aria-label="Visible metadata fields">
            {METADATA_TOGGLES.map((item) => {
              const isOn = frameSettings.visibility[item.visKey];
              return (
                <button
                  key={item.visKey}
                  type="button"
                  className={`meta-chip ${isOn ? 'is-on' : ''}`}
                  onClick={() => onUpdateVisibility(item.visKey, !isOn)}
                  aria-pressed={isOn}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {workspaceMode === 'batch' && selectedPhotos.length > 0 && (
            <div className="meta-selection-banner" role="status">
              <div className="meta-selection-summary">
                <CheckSquare size={14} />
                <span>
                  {isMultiEdit
                    ? `Editing ${selectedPhotos.length} selected Source Photos`
                    : '1 selected · select another to edit together'}
                </span>
              </div>
              <button
                type="button"
                className="btn-inline-accent"
                onClick={onClearSelection}
              >
                Clear
              </button>
            </div>
          )}

          {targetPhotos.length > 0 ? (
            <div className="meta-fields-stack">
              {isMultiEdit ? (
                <>
                  {renderField('titleLocation')}
                  {renderField('handleCredit')}
                  {renderField('captureDateText')}
                  <div className="meta-fields-grid">
                    {renderField('cameraMake')}
                    {renderField('cameraModel')}
                  </div>
                  {renderField('lensModel')}
                  <div className="meta-fields-grid">
                    {renderField('focalLength')}
                    {renderField('aperture')}
                    {renderField('shutterSpeed')}
                    {renderField('iso')}
                  </div>
                </>
              ) : (
                <>
                  <div className="meta-fields-grid">
                    {renderField('cameraMake')}
                    {renderField('cameraModel')}
                  </div>
                  {renderField('lensModel')}
                  <div className="meta-fields-grid">
                    {renderField('focalLength')}
                    {renderField('aperture')}
                    {renderField('shutterSpeed')}
                    {renderField('iso')}
                  </div>
                  {renderField('captureDateText')}
                  {renderField('titleLocation')}
                  {renderField('handleCredit')}
                </>
              )}
            </div>
          ) : (
            <p className="empty-sidebar-note">
              Load a Source Photo to inspect and override its EXIF Metadata.
            </p>
          )}
        </section>
      </div>

      {/* 6. Export */}
      <section className="inspector-section inspector-section-export">
          <div className="control-card-header">
            <Download size={15} />
            <h2>Export</h2>
          </div>

          <div className="control-row">
            <span className="control-label">Resolution</span>
            <div className="pill-group">
              {RESOLUTION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`pill-btn ${
                    exportSettings.resolution === opt.value ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateExportSettings({ resolution: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-row">
            <span className="control-label">Format</span>
            <div className="pill-group">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`pill-btn ${
                    exportSettings.format === opt.value ? 'is-active' : ''
                  }`}
                  onClick={() => onUpdateExportSettings({ format: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {exportProgress && (
            <div className="export-progress-wrap" role="status">
              <div className="export-progress-bar">
                <div
                  className="export-progress-fill"
                  style={{
                    width: `${
                      exportProgress.total > 0
                        ? Math.round(
                            (exportProgress.current / exportProgress.total) * 100
                          )
                        : 100
                    }%`,
                  }}
                />
              </div>
              <span className="export-progress-text">
                {exportProgress.current} / {exportProgress.total}
              </span>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-export"
            onClick={onExport}
            disabled={!activePhoto || isExporting || isDecoding}
          >
            {isExporting ? (
              <Loader2 size={16} className="spin" />
            ) : (
              <Download size={16} />
            )}
            <span>{getExportButtonLabel()}</span>
          </button>

          <p className="export-privacy-note">
            <Shield size={12} />
            <span>Embedded EXIF &amp; GPS tags are stripped on export.</span>
          </p>
        </section>
    </aside>
  );
}
