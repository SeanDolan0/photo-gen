import type {
  ExportSettings,
  FrameStyleSettings,
  LayoutPresetId,
  MetadataVisibility,
  PanoramaSettings,
} from '../types/domain';

export const DEFAULT_METADATA_VISIBILITY: MetadataVisibility = {
  cameraModel: true,
  lensModel: true,
  focalLength: true,
  aperture: true,
  shutterSpeed: true,
  iso: true,
  captureDate: true,
  titleLocation: true,
  handleCredit: false,
};

export interface BuiltinPresetDefinition {
  id: LayoutPresetId;
  name: string;
  description: string;
  defaults: Partial<FrameStyleSettings>;
}

export const BUILTIN_PRESETS: BuiltinPresetDefinition[] = [
  {
    id: 'gallery-matte',
    name: 'Gallery Matte',
    description: 'Even matte padding with centered camera details below the photo.',
    defaults: {
      presetId: 'gallery-matte',
      borderThickness: 7,
      fontFamily: 'inter',
      fontScale: 1,
    },
  },
  {
    id: 'split-footer',
    name: 'Split Footer',
    description: 'Clean top and side margins with camera left and settings right.',
    defaults: {
      presetId: 'split-footer',
      borderThickness: 5,
      fontFamily: 'jetbrains-mono',
      fontScale: 0.95,
    },
  },
  {
    id: 'classic-frame',
    name: 'Classic Frame',
    description: 'Heavier bottom margin inspired by instant prints and gallery cards.',
    defaults: {
      presetId: 'classic-frame',
      borderThickness: 8,
      fontFamily: 'instrument-serif',
      fontScale: 1.1,
    },
  },
];

export const MATTE_SWATCHES = [
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Warm Paper', hex: '#F6F4EF' },
  { label: 'Soft Gray', hex: '#EAEAEA' },
  { label: 'Charcoal', hex: '#1B1B1D' },
  { label: 'Obsidian', hex: '#0D0D0F' },
] as const;

export const DEFAULT_FRAME_SETTINGS: FrameStyleSettings = {
  presetId: 'gallery-matte',
  aspectMode: '4:5',
  matteColor: '#FFFFFF',
  textColorMode: 'auto',
  customTextColor: '#1A1A1A',
  borderThickness: 7,
  fontFamily: 'inter',
  fontScale: 1,
  dateFormat: 'mmm-d-yyyy',
  normalizeBrands: true,
  roundedCorners: false,
  cornerRadius: 24,
  dropShadow: false,
  visibility: { ...DEFAULT_METADATA_VISIBILITY },
};

export const DEFAULT_PANORAMA_SETTINGS: PanoramaSettings = {
  slideAspect: '4:5',
  slideCount: 2,
  fitMode: 'fill',
  horizontalOffset: 0.5,
  textPlacement: 'slide-1',
};

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  resolution: '2160',
  format: 'jpeg',
  jpegQuality: 0.95,
};
