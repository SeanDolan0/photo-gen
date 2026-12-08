import type {
  DateFormatId,
  ExifMetadata,
  FrameStyleSettings,
  SourcePhoto,
} from '../types/domain';

const BRAND_NORMALIZATION: Array<[RegExp, string]> = [
  [/^NIKON(\s+CORPORATION)?$/i, 'Nikon'],
  [/^FUJIFILM$/i, 'Fujifilm'],
  [/^SONY(\s+CORPORATION)?$/i, 'Sony'],
  [/^CANON(\s+INC\.?)?$/i, 'Canon'],
  [/^LEICA(\s+CAMERA\s+AG)?$/i, 'Leica'],
  [/^RICOH(\s+IMAGING.*)?$/i, 'Ricoh'],
  [/^OLYMPUS(\s+CORPORATION|\s+IMAGING\s+CORP\.?)?$/i, 'Olympus'],
  [/^OM\s+DIGITAL\s+SOLUTIONS$/i, 'OM System'],
  [/^PANASONIC$/i, 'Panasonic'],
  [/^HASSELBLAD$/i, 'Hasselblad'],
  [/^SIGMA$/i, 'Sigma'],
  [/^PENTAX$/i, 'Pentax'],
  [/^APPLE$/i, 'Apple'],
  [/^GOOGLE$/i, 'Google'],
  [/^SAMSUNG$/i, 'Samsung'],
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function normalizeBrandName(make: string): string {
  const trimmed = make.trim();
  if (!trimmed) return '';
  for (const [pattern, replacement] of BRAND_NORMALIZATION) {
    if (pattern.test(trimmed)) {
      return replacement;
    }
  }
  return trimmed
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatCameraDisplay(
  make: string,
  model: string,
  normalizeBrands: boolean
): string {
  const rawModel = model.trim();
  const rawMake = make.trim();

  if (!rawModel && !rawMake) return '';
  if (!normalizeBrands) {
    if (!rawModel) return rawMake;
    if (!rawMake) return rawModel;
    if (rawModel.toLowerCase().startsWith(rawMake.toLowerCase())) {
      return rawModel;
    }
    return `${rawMake} ${rawModel}`;
  }

  const cleanMake = normalizeBrandName(rawMake);
  if (!rawModel) return cleanMake;

  let cleanModel = rawModel;
  // Strip verbose brand prefixes inside model string (e.g. "NIKON Z 6", "FUJIFILM X-T5", "Canon EOS R5")
  const brandPrefixes = [
    /^NIKON\s+CORPORATION\s+/i,
    /^NIKON\s+/i,
    /^FUJIFILM\s+/i,
    /^SONY\s+/i,
    /^CANON\s+/i,
    /^LEICA\s+CAMERA\s+AG\s+/i,
    /^LEICA\s+/i,
    /^OLYMPUS\s+/i,
    /^PANASONIC\s+/i,
    /^PENTAX\s+/i,
    /^HASSELBLAD\s+/i,
  ];
  for (const prefix of brandPrefixes) {
    if (prefix.test(cleanModel)) {
      cleanModel = cleanModel.replace(prefix, '').trim();
      break;
    }
  }

  if (!cleanMake) return cleanModel;
  if (cleanModel.toLowerCase().startsWith(cleanMake.toLowerCase())) {
    return cleanModel;
  }
  return `${cleanMake} ${cleanModel}`;
}

export function formatCaptureDate(
  isoDate: string | null,
  customText: string,
  format: DateFormatId
): string {
  const trimmedCustom = customText.trim();
  if (trimmedCustom) return trimmedCustom;
  if (!isoDate) return '';

  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const monthIndex = date.getMonth();
  const day = date.getDate();
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  switch (format) {
    case 'iso':
      return `${year}-${mm}-${dd}`;
    case 'us-short':
      return `${mm}/${dd}/${String(year).slice(-2)}`;
    case 'mmm-d-yyyy':
    default:
      return `${MONTHS_SHORT[monthIndex]} ${day}, ${year}`;
  }
}

export type EditableMetadataFieldKey = Exclude<keyof ExifMetadata, 'captureDateIso'>;

export interface SelectionFieldState {
  sharedValue: string;
  isMixed: boolean;
  isOverridden: boolean;
  hasExifSource: boolean;
}

export function resolveEffectiveMetadata(photo: SourcePhoto): ExifMetadata {
  return {
    ...photo.exif,
    ...photo.overrides,
  };
}

export function resolveSelectionFieldState(
  photos: SourcePhoto[],
  key: EditableMetadataFieldKey
): SelectionFieldState {
  if (photos.length === 0) {
    return {
      sharedValue: '',
      isMixed: false,
      isOverridden: false,
      hasExifSource: false,
    };
  }

  const firstValue = resolveEffectiveMetadata(photos[0])[key];
  let isMixed = false;
  let isOverridden = false;
  let hasExifSource = false;

  for (let i = 0; i < photos.length; i += 1) {
    const photo = photos[i];
    if (i > 0 && resolveEffectiveMetadata(photo)[key] !== firstValue) {
      isMixed = true;
    }
    if (photo.overrides[key] !== undefined) {
      isOverridden = true;
    }
    const sourceVal =
      key === 'captureDateText' ? photo.exif.captureDateIso : photo.exif[key];
    if (sourceVal) {
      hasExifSource = true;
    }
  }

  return {
    sharedValue: isMixed ? '' : firstValue,
    isMixed,
    isOverridden,
    hasExifSource,
  };
}

export interface MetadataDisplay {
  titleLine: string;
  gearLine: string;
  specsLine: string;
  leftPrimary: string;
  leftSecondary: string;
  rightPrimary: string;
  rightSecondary: string;
  hasAnyText: boolean;
}

export function buildMetadataDisplay(
  exif: ExifMetadata,
  settings: FrameStyleSettings
): MetadataDisplay {
  const { visibility } = settings;

  const camera = visibility.cameraModel
    ? formatCameraDisplay(exif.cameraMake, exif.cameraModel, settings.normalizeBrands)
    : '';
  const lens = visibility.lensModel ? exif.lensModel.trim() : '';

  const specParts = [
    visibility.focalLength ? exif.focalLength.trim() : '',
    visibility.aperture ? exif.aperture.trim() : '',
    visibility.shutterSpeed ? exif.shutterSpeed.trim() : '',
    visibility.iso ? exif.iso.trim() : '',
  ].filter(Boolean);

  const dateStr = visibility.captureDate
    ? formatCaptureDate(exif.captureDateIso, exif.captureDateText, settings.dateFormat)
    : '';

  const titleLocation = visibility.titleLocation ? exif.titleLocation.trim() : '';
  const handleCredit = visibility.handleCredit ? exif.handleCredit.trim() : '';

  const gearLine = [camera, lens].filter(Boolean).join(' · ');
  const specsLine = [...specParts, dateStr, handleCredit].filter(Boolean).join(' · ');

  const leftPrimary = titleLocation || camera || lens;
  const leftSecondary = titleLocation ? gearLine : lens && camera ? lens : '';

  const rightPrimary = specParts.join(' · ');
  const rightSecondary = [dateStr, handleCredit].filter(Boolean).join(' · ');

  const hasAnyText = Boolean(
    titleLocation || gearLine || specsLine || leftPrimary || rightPrimary || rightSecondary
  );

  return {
    titleLine: titleLocation,
    gearLine,
    specsLine,
    leftPrimary,
    leftSecondary,
    rightPrimary,
    rightSecondary,
    hasAnyText,
  };
}
