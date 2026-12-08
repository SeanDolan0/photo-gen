export type WorkspaceMode = 'batch' | 'panorama';

export type ThemeMode = 'light' | 'dark';

export type AspectMode = '4:5' | '1:1' | '9:16' | 'native';

export type PanoramaAspectMode = '4:5' | '1:1';

export type LayoutPresetId = 'gallery-matte' | 'split-footer' | 'classic-frame';

export type FontFamilyId = 'inter' | 'instrument-serif' | 'jetbrains-mono';

export type DateFormatId = 'mmm-d-yyyy' | 'iso' | 'us-short';

export type ExportResolution = '1080' | '2160' | 'original';

export type ExportFormat = 'jpeg' | 'png';

export type PanoramaTextPlacement = 'slide-1' | 'centered';

export interface ExifMetadata {
  cameraMake: string;
  cameraModel: string;
  lensModel: string;
  focalLength: string;
  aperture: string;
  shutterSpeed: string;
  iso: string;
  captureDateIso: string | null;
  captureDateText: string;
  titleLocation: string;
  handleCredit: string;
}

export interface SourcePhoto {
  id: string;
  file: File;
  fileName: string;
  baseName: string;
  mimeType: string;
  width: number;
  height: number;
  previewUrl: string;
  thumbnailUrl?: string | null;
  renderBlob?: Blob;
  isHeic: boolean;
  exif: ExifMetadata;
  hasExtractedExif: boolean;
  overrides: Partial<ExifMetadata>;
}

export interface MetadataVisibility {
  cameraModel: boolean;
  lensModel: boolean;
  focalLength: boolean;
  aperture: boolean;
  shutterSpeed: boolean;
  iso: boolean;
  captureDate: boolean;
  titleLocation: boolean;
  handleCredit: boolean;
}

export interface FrameStyleSettings {
  presetId: LayoutPresetId;
  aspectMode: AspectMode;
  matteColor: string;
  textColorMode: 'auto' | 'custom';
  customTextColor: string;
  borderThickness: number;
  fontFamily: FontFamilyId;
  fontScale: number;
  dateFormat: DateFormatId;
  normalizeBrands: boolean;
  roundedCorners: boolean;
  cornerRadius: number;
  dropShadow: boolean;
  visibility: MetadataVisibility;
}

export interface PanoramaSettings {
  slideAspect: PanoramaAspectMode;
  slideCount: number;
  fitMode: 'fill' | 'fit';
  horizontalOffset: number;
  textPlacement: PanoramaTextPlacement;
}

export interface ExportSettings {
  resolution: ExportResolution;
  format: ExportFormat;
  jpegQuality: number;
}

export interface CustomPreset {
  id: string;
  name: string;
  settings: FrameStyleSettings;
  createdAt: number;
}
