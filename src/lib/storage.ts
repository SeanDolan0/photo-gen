import {
  DEFAULT_EXPORT_SETTINGS,
  DEFAULT_FRAME_SETTINGS,
  DEFAULT_METADATA_VISIBILITY,
  DEFAULT_PANORAMA_SETTINGS,
} from './presets';
import type {
  AspectMode,
  CustomPreset,
  DateFormatId,
  ExportFormat,
  ExportResolution,
  ExportSettings,
  FontFamilyId,
  FrameStyleSettings,
  LayoutPresetId,
  PanoramaAspectMode,
  PanoramaSettings,
  PanoramaTextPlacement,
  ThemeMode,
} from '../types/domain';

const STORAGE_KEYS = {
  frameSettings: 'photo-gen.frame-settings.v1',
  panoramaSettings: 'photo-gen.panorama-settings.v1',
  exportSettings: 'photo-gen.export-settings.v1',
  customPresets: 'photo-gen.custom-presets.v1',
  themeMode: 'photo-gen.theme.v1',
} as const;

const VALID_PRESET_IDS: ReadonlySet<LayoutPresetId> = new Set([
  'gallery-matte',
  'split-footer',
  'classic-frame',
]);
const VALID_ASPECT_MODES: ReadonlySet<AspectMode> = new Set([
  '4:5',
  '1:1',
  '9:16',
  'native',
]);
const VALID_FONT_FAMILIES: ReadonlySet<FontFamilyId> = new Set([
  'inter',
  'instrument-serif',
  'jetbrains-mono',
]);
const VALID_DATE_FORMATS: ReadonlySet<DateFormatId> = new Set([
  'mmm-d-yyyy',
  'iso',
  'us-short',
]);
const VALID_PANORAMA_ASPECTS: ReadonlySet<PanoramaAspectMode> = new Set(['4:5', '1:1']);
const VALID_PANORAMA_PLACEMENTS: ReadonlySet<PanoramaTextPlacement> = new Set([
  'slide-1',
  'centered',
]);
const VALID_EXPORT_RESOLUTIONS: ReadonlySet<ExportResolution> = new Set([
  '1080',
  '2160',
  'original',
]);
const VALID_EXPORT_FORMATS: ReadonlySet<ExportFormat> = new Set(['jpeg', 'png']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pickFromSet<T extends string>(
  value: unknown,
  valid: ReadonlySet<T>,
  fallback: T
): T {
  return typeof value === 'string' && valid.has(value as T) ? (value as T) : fallback;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function pickColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed) ? trimmed : fallback;
}

function readStorageJson(key: string): unknown | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function writeStorageJson(key: string, value: unknown): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-browsing write errors.
  }
}

function mergeFrameSettings(raw: unknown): FrameStyleSettings {
  if (!isRecord(raw)) {
    return {
      ...DEFAULT_FRAME_SETTINGS,
      visibility: { ...DEFAULT_METADATA_VISIBILITY },
    };
  }

  const rawVis = isRecord(raw.visibility) ? raw.visibility : {};

  return {
    presetId: pickFromSet(raw.presetId, VALID_PRESET_IDS, DEFAULT_FRAME_SETTINGS.presetId),
    aspectMode: pickFromSet(
      raw.aspectMode,
      VALID_ASPECT_MODES,
      DEFAULT_FRAME_SETTINGS.aspectMode
    ),
    matteColor: pickColor(raw.matteColor, DEFAULT_FRAME_SETTINGS.matteColor),
    textColorMode:
      raw.textColorMode === 'custom' || raw.textColorMode === 'auto'
        ? raw.textColorMode
        : DEFAULT_FRAME_SETTINGS.textColorMode,
    customTextColor: pickColor(
      raw.customTextColor,
      DEFAULT_FRAME_SETTINGS.customTextColor
    ),
    borderThickness: clampNumber(
      raw.borderThickness,
      0,
      20,
      DEFAULT_FRAME_SETTINGS.borderThickness
    ),
    fontFamily: pickFromSet(
      raw.fontFamily,
      VALID_FONT_FAMILIES,
      DEFAULT_FRAME_SETTINGS.fontFamily
    ),
    fontScale: clampNumber(raw.fontScale, 0.65, 1.6, DEFAULT_FRAME_SETTINGS.fontScale),
    dateFormat: pickFromSet(
      raw.dateFormat,
      VALID_DATE_FORMATS,
      DEFAULT_FRAME_SETTINGS.dateFormat
    ),
    normalizeBrands: pickBoolean(
      raw.normalizeBrands,
      DEFAULT_FRAME_SETTINGS.normalizeBrands
    ),
    roundedCorners: pickBoolean(
      raw.roundedCorners,
      DEFAULT_FRAME_SETTINGS.roundedCorners
    ),
    cornerRadius: clampNumber(
      raw.cornerRadius,
      0,
      64,
      DEFAULT_FRAME_SETTINGS.cornerRadius
    ),
    dropShadow: pickBoolean(raw.dropShadow, DEFAULT_FRAME_SETTINGS.dropShadow),
    visibility: {
      cameraModel: pickBoolean(
        rawVis.cameraModel,
        DEFAULT_METADATA_VISIBILITY.cameraModel
      ),
      lensModel: pickBoolean(rawVis.lensModel, DEFAULT_METADATA_VISIBILITY.lensModel),
      focalLength: pickBoolean(
        rawVis.focalLength,
        DEFAULT_METADATA_VISIBILITY.focalLength
      ),
      aperture: pickBoolean(rawVis.aperture, DEFAULT_METADATA_VISIBILITY.aperture),
      shutterSpeed: pickBoolean(
        rawVis.shutterSpeed,
        DEFAULT_METADATA_VISIBILITY.shutterSpeed
      ),
      iso: pickBoolean(rawVis.iso, DEFAULT_METADATA_VISIBILITY.iso),
      captureDate: pickBoolean(
        rawVis.captureDate,
        DEFAULT_METADATA_VISIBILITY.captureDate
      ),
      titleLocation: pickBoolean(
        rawVis.titleLocation,
        DEFAULT_METADATA_VISIBILITY.titleLocation
      ),
      handleCredit: pickBoolean(
        rawVis.handleCredit,
        DEFAULT_METADATA_VISIBILITY.handleCredit
      ),
    },
  };
}

/** Loads persisted FrameStyleSettings merged safely with defaults. */
export function loadFrameSettings(): FrameStyleSettings {
  return mergeFrameSettings(readStorageJson(STORAGE_KEYS.frameSettings));
}

/** Persists active FrameStyleSettings to localStorage. */
export function saveFrameSettings(settings: FrameStyleSettings): void {
  writeStorageJson(STORAGE_KEYS.frameSettings, settings);
}

/** Loads persisted PanoramaSettings merged safely with defaults. */
export function loadPanoramaSettings(): PanoramaSettings {
  const raw = readStorageJson(STORAGE_KEYS.panoramaSettings);
  if (!isRecord(raw)) {
    return { ...DEFAULT_PANORAMA_SETTINGS };
  }

  return {
    slideAspect: pickFromSet(
      raw.slideAspect,
      VALID_PANORAMA_ASPECTS,
      DEFAULT_PANORAMA_SETTINGS.slideAspect
    ),
    slideCount: Math.round(
      clampNumber(raw.slideCount, 2, 5, DEFAULT_PANORAMA_SETTINGS.slideCount)
    ),
    fitMode:
      raw.fitMode === 'fit' || raw.fitMode === 'fill'
        ? raw.fitMode
        : DEFAULT_PANORAMA_SETTINGS.fitMode,
    horizontalOffset: clampNumber(
      raw.horizontalOffset,
      0,
      1,
      DEFAULT_PANORAMA_SETTINGS.horizontalOffset
    ),
    textPlacement: pickFromSet(
      raw.textPlacement,
      VALID_PANORAMA_PLACEMENTS,
      DEFAULT_PANORAMA_SETTINGS.textPlacement
    ),
  };
}

/** Persists active PanoramaSettings to localStorage. */
export function savePanoramaSettings(settings: PanoramaSettings): void {
  writeStorageJson(STORAGE_KEYS.panoramaSettings, settings);
}

/** Loads persisted ExportSettings merged safely with defaults. */
export function loadExportSettings(): ExportSettings {
  const raw = readStorageJson(STORAGE_KEYS.exportSettings);
  if (!isRecord(raw)) {
    return { ...DEFAULT_EXPORT_SETTINGS };
  }

  return {
    resolution: pickFromSet(
      raw.resolution,
      VALID_EXPORT_RESOLUTIONS,
      DEFAULT_EXPORT_SETTINGS.resolution
    ),
    format: pickFromSet(
      raw.format,
      VALID_EXPORT_FORMATS,
      DEFAULT_EXPORT_SETTINGS.format
    ),
    jpegQuality: clampNumber(
      raw.jpegQuality,
      0.5,
      1,
      DEFAULT_EXPORT_SETTINGS.jpegQuality
    ),
  };
}

/** Persists active ExportSettings to localStorage. */
export function saveExportSettings(settings: ExportSettings): void {
  writeStorageJson(STORAGE_KEYS.exportSettings, settings);
}

/** Loads user-saved Custom Presets with schema-safe merging. */
export function loadCustomPresets(): CustomPreset[] {
  const raw = readStorageJson(STORAGE_KEYS.customPresets);
  if (!Array.isArray(raw)) return [];

  const presets: CustomPreset[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    if (typeof item.id !== 'string' || typeof item.name !== 'string') continue;
    const trimmedName = item.name.trim();
    if (!item.id.trim() || !trimmedName) continue;

    presets.push({
      id: item.id,
      name: trimmedName,
      settings: mergeFrameSettings(item.settings),
      createdAt:
        typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
          ? item.createdAt
          : Date.now(),
    });
  }
  return presets;
}

/** Persists Custom Presets to localStorage. */
export function saveCustomPresets(presets: CustomPreset[]): void {
  writeStorageJson(STORAGE_KEYS.customPresets, presets);
}

/** Loads persisted studio color ThemeMode ('light' by default). */
export function loadThemeMode(): ThemeMode {
  const raw = readStorageJson(STORAGE_KEYS.themeMode);
  return raw === 'dark' || raw === 'light' ? raw : 'light';
}

/** Persists studio color ThemeMode to localStorage. */
export function saveThemeMode(theme: ThemeMode): void {
  writeStorageJson(STORAGE_KEYS.themeMode, theme);
}
