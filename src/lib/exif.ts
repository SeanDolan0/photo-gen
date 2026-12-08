import exifr from 'exifr';
import type { ExifMetadata } from '../types/domain';

function toPositiveFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

function readCleanString(...candidates: unknown[]): string {
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      const cleaned = candidate.replace(/\0/g, '').trim();
      if (cleaned) return cleaned;
    }
  }
  return '';
}

function parseExifDate(...candidates: unknown[]): string | null {
  for (const candidate of candidates) {
    if (candidate instanceof Date) {
      if (!Number.isNaN(candidate.getTime())) {
        return candidate.toISOString();
      }
      continue;
    }
    if (typeof candidate === 'string') {
      const trimmed = candidate.replace(/\0/g, '').trim();
      if (!trimmed) continue;
      // Handle EXIF "YYYY:MM:DD HH:MM:SS" strings alongside standard ISO dates.
      const normalized = trimmed.replace(
        /^(\d{4}):(\d{2}):(\d{2})(?:\s+|$)/,
        '$1-$2-$3T'
      );
      const parsed = new Date(normalized);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString();
      }
    }
  }
  return null;
}

/**
 * Formats an EXIF exposure time (in seconds) into a human-readable shutter speed.
 */
export function formatShutterSpeed(exposureTime: unknown): string {
  const value = toPositiveFiniteNumber(exposureTime);
  if (value === null) return '';
  if (value >= 0.4) {
    return `${Number(value.toFixed(2))}s`;
  }
  const denominator = Math.round(1 / value);
  if (denominator <= 1) {
    return `${Number(value.toFixed(2))}s`;
  }
  return `1/${denominator}s`;
}

/**
 * Formats an EXIF f-number into a standard aperture label (e.g. "f/2.8").
 */
export function formatAperture(fNumber: unknown): string {
  const value = toPositiveFiniteNumber(fNumber);
  if (value === null) return '';
  return `f/${Number(value.toFixed(2))}`;
}

/**
 * Formats focal length in millimeters, falling back to 35mm-equivalent if needed.
 */
export function formatFocalLength(
  focalLength: unknown,
  focalLength35mm?: unknown
): string {
  const primary = toPositiveFiniteNumber(focalLength);
  const value = primary ?? toPositiveFiniteNumber(focalLength35mm);
  if (value === null) return '';
  return `${Number(value.toFixed(1))}mm`;
}

/**
 * Formats an EXIF ISO sensitivity value (or single-element array) into "ISO N".
 */
export function formatIso(iso: unknown): string {
  const raw = Array.isArray(iso) ? iso[0] : iso;
  const value = toPositiveFiniteNumber(raw);
  if (value === null) return '';
  return `ISO ${Math.round(value)}`;
}

/**
 * Parses EXIF and XMP metadata from a Source Photo without reading GPS tags.
 */
export async function extractExifFromFile(
  file: File
): Promise<{ exif: ExifMetadata; hasExtractedExif: boolean }> {
  let raw: Record<string, unknown> | undefined;

  try {
    raw = (await exifr.parse(file, {
      tiff: true,
      exif: true,
      xmp: true,
      gps: false,
    })) as Record<string, unknown> | undefined;
  } catch {
    raw = undefined;
  }

  const cameraMake = readCleanString(raw?.Make);
  const cameraModel = readCleanString(raw?.Model);
  const lensModel = readCleanString(raw?.LensModel, raw?.Lens, raw?.LensID);
  const focalLength = formatFocalLength(
    raw?.FocalLength,
    raw?.FocalLengthIn35mmFormat
  );
  const aperture = formatAperture(raw?.FNumber ?? raw?.ApertureValue);
  const shutterSpeed = formatShutterSpeed(raw?.ExposureTime);
  const iso = formatIso(raw?.ISO ?? raw?.PhotographicSensitivity);
  const captureDateIso = parseExifDate(
    raw?.DateTimeOriginal,
    raw?.CreateDate,
    raw?.ModifyDate
  );

  const hasExtractedExif = Boolean(
    cameraMake ||
      cameraModel ||
      lensModel ||
      focalLength ||
      aperture ||
      shutterSpeed ||
      iso ||
      captureDateIso
  );

  return {
    exif: {
      cameraMake,
      cameraModel,
      lensModel,
      focalLength,
      aperture,
      shutterSpeed,
      iso,
      captureDateIso,
      captureDateText: '',
      titleLocation: '',
      handleCredit: '',
    },
    hasExtractedExif,
  };
}
