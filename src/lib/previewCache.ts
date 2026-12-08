import type { SourcePhoto } from '../types/domain';
import { loadImageElement } from './renderer';

export interface CachedPreview {
  source: CanvasImageSource;
  isBitmap: boolean;
}

const PREVIEW_MAX_DIM = 1600;
const MAX_CACHED_PREVIEWS = 24;
const NEIGHBOR_OFFSETS = [1, -1, 2, -2, 3, -3, 4, -4];

const cache = new Map<string, CachedPreview>();
const inFlight = new Map<string, Promise<CachedPreview>>();
const cancelledInFlight = new Set<string>();
let cacheEpoch = 0;
let prefetchGeneration = 0;
let prefetchTimer: number | null = null;

function touchEntry(photoId: string, entry: CachedPreview): void {
  cache.delete(photoId);
  cache.set(photoId, entry);
}

function releaseEntry(entry: CachedPreview): void {
  if (entry.isBitmap && typeof ImageBitmap !== 'undefined' && entry.source instanceof ImageBitmap) {
    entry.source.close();
  }
}

function setCachedEntry(photoId: string, entry: CachedPreview): void {
  const existing = cache.get(photoId);
  if (existing && existing.source !== entry.source) {
    releaseEntry(existing);
  }
  cache.delete(photoId);
  cache.set(photoId, entry);

  while (cache.size > MAX_CACHED_PREVIEWS) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldest = cache.get(oldestKey);
    cache.delete(oldestKey);
    if (oldest) {
      releaseEntry(oldest);
    }
  }
}

async function decodePreviewBitmap(photo: SourcePhoto): Promise<CachedPreview> {
  if (typeof createImageBitmap === 'function') {
    const blob = photo.renderBlob ?? photo.file;
    try {
      const needsResize =
        photo.width > PREVIEW_MAX_DIM || photo.height > PREVIEW_MAX_DIM;
      let bitmap: ImageBitmap;
      if (needsResize) {
        const opts: ImageBitmapOptions =
          photo.width >= photo.height
            ? { resizeWidth: PREVIEW_MAX_DIM, resizeQuality: 'high' }
            : { resizeHeight: PREVIEW_MAX_DIM, resizeQuality: 'high' };
        try {
          bitmap = await createImageBitmap(blob, opts);
        } catch {
          bitmap = await createImageBitmap(blob);
        }
      } else {
        bitmap = await createImageBitmap(blob);
      }
      return { source: bitmap, isBitmap: true };
    } catch {
      // Fall back to HTMLImageElement below if createImageBitmap fails.
    }
  }

  const img = await loadImageElement(photo.previewUrl);
  return { source: img, isBitmap: false };
}

/**
 * Returns a decoded preview source synchronously if already in the LRU cache.
 */
export function getCachedPreview(photoId: string): CachedPreview | null {
  const entry = cache.get(photoId);
  if (!entry) return null;
  touchEntry(photoId, entry);
  return entry;
}

/**
 * Decodes (or returns cached) a preview-sized ImageBitmap for fast Canvas rendering.
 */
export function loadPreviewSource(photo: SourcePhoto): Promise<CachedPreview> {
  const cached = getCachedPreview(photo.id);
  if (cached) {
    return Promise.resolve(cached);
  }

  const pending = inFlight.get(photo.id);
  if (pending) {
    return pending;
  }

  const epoch = cacheEpoch;
  cancelledInFlight.delete(photo.id);

  const promise = decodePreviewBitmap(photo)
    .then((entry) => {
      if (epoch !== cacheEpoch || cancelledInFlight.has(photo.id)) {
        cancelledInFlight.delete(photo.id);
        releaseEntry(entry);
        throw new Error('Preview decode cancelled');
      }
      setCachedEntry(photo.id, entry);
      return entry;
    })
    .finally(() => {
      inFlight.delete(photo.id);
    });

  inFlight.set(photo.id, promise);
  return promise;
}

/**
 * Pre-warms nearby photos in the background so arrow-key navigation is instantaneous.
 */
export function scheduleNeighborPrefetch(
  photos: SourcePhoto[],
  activeIndex: number
): void {
  prefetchGeneration += 1;
  const generation = prefetchGeneration;

  if (prefetchTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(prefetchTimer);
    prefetchTimer = null;
  }

  if (photos.length <= 1 || activeIndex < 0) return;

  const targets: SourcePhoto[] = [];
  for (const offset of NEIGHBOR_OFFSETS) {
    const idx = activeIndex + offset;
    if (idx >= 0 && idx < photos.length) {
      const candidate = photos[idx];
      if (!cache.has(candidate.id) && !inFlight.has(candidate.id)) {
        targets.push(candidate);
      }
    }
  }

  if (targets.length === 0 || typeof window === 'undefined') return;

  prefetchTimer = window.setTimeout(() => {
    prefetchTimer = null;
    void (async () => {
      for (const target of targets) {
        if (generation !== prefetchGeneration) return;
        if (cache.has(target.id)) continue;
        try {
          await loadPreviewSource(target);
        } catch {
          // Ignore prefetch errors; active selection will handle retries if needed.
        }
      }
    })();
  }, 60);
}

/**
 * Releases a single photo's cached preview bitmap from memory.
 */
export function evictPreviewCache(photoId: string): void {
  if (inFlight.has(photoId)) {
    cancelledInFlight.add(photoId);
  }
  const existing = cache.get(photoId);
  if (existing) {
    cache.delete(photoId);
    releaseEntry(existing);
  }
}

/**
 * Releases all cached preview bitmaps (used when clearing the Batch).
 */
export function clearPreviewCache(): void {
  cacheEpoch += 1;
  prefetchGeneration += 1;
  cancelledInFlight.clear();
  if (prefetchTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(prefetchTimer);
    prefetchTimer = null;
  }
  for (const entry of cache.values()) {
    releaseEntry(entry);
  }
  cache.clear();
}
