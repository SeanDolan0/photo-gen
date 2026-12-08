import { describe, expect, it } from 'vitest';
import type { ExifMetadata, FrameStyleSettings, SourcePhoto } from '../../types/domain';
import {
  formatAperture,
  formatFocalLength,
  formatIso,
  formatShutterSpeed,
} from '../exif';
import {
  buildMetadataDisplay,
  formatCameraDisplay,
  formatCaptureDate,
  normalizeBrandName,
  resolveEffectiveMetadata,
} from '../metadataFormat';
import { DEFAULT_FRAME_SETTINGS } from '../presets';

function makeSettings(overrides: Partial<FrameStyleSettings> = {}): FrameStyleSettings {
  return {
    ...DEFAULT_FRAME_SETTINGS,
    ...overrides,
    visibility: {
      ...DEFAULT_FRAME_SETTINGS.visibility,
      ...overrides.visibility,
    },
  };
}

function makeExif(overrides: Partial<ExifMetadata> = {}): ExifMetadata {
  return {
    cameraMake: '',
    cameraModel: '',
    lensModel: '',
    focalLength: '',
    aperture: '',
    shutterSpeed: '',
    iso: '',
    captureDateIso: null,
    captureDateText: '',
    titleLocation: '',
    handleCredit: '',
    ...overrides,
  };
}

describe('formatShutterSpeed', () => {
  it('formats fast exposure times as fractions', () => {
    expect(formatShutterSpeed(0.004)).toBe('1/250s');
    expect(formatShutterSpeed(0.008)).toBe('1/125s');
    expect(formatShutterSpeed(0.3333)).toBe('1/3s');
    expect(formatShutterSpeed(0.00025)).toBe('1/4000s');
  });

  it('formats slow exposure times in seconds', () => {
    expect(formatShutterSpeed(0.5)).toBe('0.5s');
    expect(formatShutterSpeed(2)).toBe('2s');
    expect(formatShutterSpeed(1.5)).toBe('1.5s');
  });

  it('returns empty string for null or invalid inputs', () => {
    expect(formatShutterSpeed(null)).toBe('');
    expect(formatShutterSpeed(undefined)).toBe('');
    expect(formatShutterSpeed(0)).toBe('');
    expect(formatShutterSpeed(-0.5)).toBe('');
    expect(formatShutterSpeed(Number.NaN)).toBe('');
    expect(formatShutterSpeed('invalid')).toBe('');
  });
});

describe('formatAperture', () => {
  it('formats valid f-numbers cleanly', () => {
    expect(formatAperture(2.8)).toBe('f/2.8');
    expect(formatAperture(4)).toBe('f/4');
    expect(formatAperture(1.4)).toBe('f/1.4');
    expect(formatAperture(0.95)).toBe('f/0.95');
  });

  it('returns empty string for null or invalid inputs', () => {
    expect(formatAperture(null)).toBe('');
    expect(formatAperture(undefined)).toBe('');
    expect(formatAperture(0)).toBe('');
    expect(formatAperture(-2.8)).toBe('');
    expect(formatAperture('bad')).toBe('');
  });
});

describe('formatFocalLength', () => {
  it('formats focal length and falls back to 35mm equivalent when missing', () => {
    expect(formatFocalLength(35)).toBe('35mm');
    expect(formatFocalLength(24.5)).toBe('24.5mm');
    expect(formatFocalLength(undefined, 28)).toBe('28mm');
    expect(formatFocalLength(null, 50)).toBe('50mm');
  });

  it('prefers primary focal length over 35mm equivalent', () => {
    expect(formatFocalLength(23, 35)).toBe('23mm');
  });

  it('returns empty string when both values are missing or invalid', () => {
    expect(formatFocalLength(null, null)).toBe('');
    expect(formatFocalLength(0, -10)).toBe('');
  });
});

describe('formatIso', () => {
  it('formats scalar and array ISO values', () => {
    expect(formatIso(400)).toBe('ISO 400');
    expect(formatIso([400])).toBe('ISO 400');
    expect(formatIso([100, 200])).toBe('ISO 100');
  });

  it('returns empty string for missing or invalid ISO values', () => {
    expect(formatIso(null)).toBe('');
    expect(formatIso([])).toBe('');
    expect(formatIso(0)).toBe('');
    expect(formatIso('abc')).toBe('');
  });
});

describe('normalizeBrandName', () => {
  it('normalizes known manufacturer strings', () => {
    expect(normalizeBrandName('NIKON CORPORATION')).toBe('Nikon');
    expect(normalizeBrandName('FUJIFILM')).toBe('Fujifilm');
    expect(normalizeBrandName('SONY CORPORATION')).toBe('Sony');
    expect(normalizeBrandName('LEICA CAMERA AG')).toBe('Leica');
    expect(normalizeBrandName('OM DIGITAL SOLUTIONS')).toBe('OM System');
  });

  it('title-cases unknown brands and trims whitespace', () => {
    expect(normalizeBrandName('  kodak  ')).toBe('Kodak');
    expect(normalizeBrandName('')).toBe('');
  });
});

describe('formatCameraDisplay', () => {
  it('normalizes brand names and strips duplicate brand prefixes', () => {
    expect(formatCameraDisplay('NIKON CORPORATION', 'NIKON Z 6', true)).toBe('Nikon Z 6');
    expect(formatCameraDisplay('FUJIFILM', 'X-T5', true)).toBe('Fujifilm X-T5');
    expect(formatCameraDisplay('Canon Inc.', 'Canon EOS R5', true)).toBe('Canon EOS R5');
  });

  it('preserves raw strings when normalizeBrands is false without duplicating make', () => {
    expect(formatCameraDisplay('NIKON CORPORATION', 'Z 6', false)).toBe(
      'NIKON CORPORATION Z 6'
    );
    expect(formatCameraDisplay('FUJIFILM', 'FUJIFILM X-T5', false)).toBe('FUJIFILM X-T5');
    expect(formatCameraDisplay('', '', true)).toBe('');
  });
});

describe('formatCaptureDate', () => {
  const iso = '2025-07-04T12:00:00';

  it('formats dates across all supported date format presets', () => {
    expect(formatCaptureDate(iso, '', 'mmm-d-yyyy')).toBe('Jul 4, 2025');
    expect(formatCaptureDate(iso, '', 'iso')).toBe('2025-07-04');
    expect(formatCaptureDate(iso, '', 'us-short')).toBe('07/04/25');
  });

  it('prefers custom date text when provided and handles invalid dates', () => {
    expect(formatCaptureDate(iso, 'Summer 2025', 'iso')).toBe('Summer 2025');
    expect(formatCaptureDate(null, '', 'iso')).toBe('');
    expect(formatCaptureDate('not-a-date', '', 'iso')).toBe('');
  });
});

describe('buildMetadataDisplay', () => {
  it('formats complete metadata and omits empty fields automatically', () => {
    const exif = makeExif({
      cameraMake: 'FUJIFILM',
      cameraModel: 'X-T5',
      lensModel: 'XF 23mm f/1.4',
      focalLength: '23mm',
      aperture: 'f/2.8',
      shutterSpeed: '',
      iso: 'ISO 400',
      captureDateIso: '2025-03-15T10:30:00',
      titleLocation: 'Kyoto, Japan',
    });

    const display = buildMetadataDisplay(exif, makeSettings());

    expect(display.titleLine).toBe('Kyoto, Japan');
    expect(display.gearLine).toBe('Fujifilm X-T5 · XF 23mm f/1.4');
    expect(display.specsLine).toBe('23mm · f/2.8 · ISO 400 · Mar 15, 2025');
    expect(display.leftPrimary).toBe('Kyoto, Japan');
    expect(display.leftSecondary).toBe('Fujifilm X-T5 · XF 23mm f/1.4');
    expect(display.rightPrimary).toBe('23mm · f/2.8 · ISO 400');
    expect(display.rightSecondary).toBe('Mar 15, 2025');
    expect(display.hasAnyText).toBe(true);
  });

  it('respects visibility toggles and reports hasAnyText=false when all fields are empty', () => {
    const emptyDisplay = buildMetadataDisplay(makeExif(), makeSettings());
    expect(emptyDisplay.hasAnyText).toBe(false);
    expect(emptyDisplay.gearLine).toBe('');
    expect(emptyDisplay.specsLine).toBe('');

    const exif = makeExif({
      cameraMake: 'Sony',
      cameraModel: 'A7 IV',
      iso: 'ISO 800',
      handleCredit: '@shooter',
    });
    const hiddenDisplay = buildMetadataDisplay(
      exif,
      makeSettings({
        visibility: {
          ...DEFAULT_FRAME_SETTINGS.visibility,
          cameraModel: false,
          iso: false,
          handleCredit: true,
        },
      })
    );
    expect(hiddenDisplay.gearLine).toBe('');
    expect(hiddenDisplay.specsLine).toBe('@shooter');
    expect(hiddenDisplay.rightSecondary).toBe('@shooter');
  });

  it('applies per-photo overrides when resolved through resolveEffectiveMetadata', () => {
    const photo: SourcePhoto = {
      id: 'photo-1',
      file: new File([''], 'shot.jpg', { type: 'image/jpeg' }),
      fileName: 'shot.jpg',
      baseName: 'shot',
      mimeType: 'image/jpeg',
      width: 4000,
      height: 3000,
      previewUrl: 'blob:mock',
      isHeic: false,
      exif: makeExif({
        cameraMake: 'NIKON CORPORATION',
        cameraModel: 'Z 6',
        focalLength: '50mm',
        aperture: 'f/1.8',
      }),
      hasExtractedExif: true,
      overrides: {
        aperture: 'f/2',
        titleLocation: 'Tokyo',
        handleCredit: '@alice',
      },
    };

    const effective = resolveEffectiveMetadata(photo);
    const display = buildMetadataDisplay(
      effective,
      makeSettings({
        visibility: {
          ...DEFAULT_FRAME_SETTINGS.visibility,
          handleCredit: true,
        },
      })
    );

    expect(display.titleLine).toBe('Tokyo');
    expect(display.gearLine).toBe('Nikon Z 6');
    expect(display.rightPrimary).toBe('50mm · f/2');
    expect(display.rightSecondary).toBe('@alice');
  });
});
