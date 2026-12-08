import { describe, expect, it, beforeEach } from 'vitest';
import {
  DEFAULT_EXPORT_SETTINGS,
  DEFAULT_FRAME_SETTINGS,
  DEFAULT_PANORAMA_SETTINGS,
} from '../presets';
import {
  loadCustomPresets,
  loadExportSettings,
  loadFrameSettings,
  loadPanoramaSettings,
  saveCustomPresets,
  saveExportSettings,
  saveFrameSettings,
  savePanoramaSettings,
} from '../storage';

describe('localStorage settings persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns defaults when localStorage is empty or corrupted', () => {
    expect(loadFrameSettings()).toEqual(DEFAULT_FRAME_SETTINGS);
    expect(loadPanoramaSettings()).toEqual(DEFAULT_PANORAMA_SETTINGS);
    expect(loadExportSettings()).toEqual(DEFAULT_EXPORT_SETTINGS);
    expect(loadCustomPresets()).toEqual([]);

    window.localStorage.setItem('photo-gen:frame-settings:v1', '{bad json');
    expect(loadFrameSettings()).toEqual(DEFAULT_FRAME_SETTINGS);
  });

  it('persists and restores modified frame, panorama, and export settings', () => {
    const nextFrame = {
      ...DEFAULT_FRAME_SETTINGS,
      matteColor: '#1B1B1D',
      borderThickness: 12,
      visibility: {
        ...DEFAULT_FRAME_SETTINGS.visibility,
        handleCredit: true,
      },
    };
    saveFrameSettings(nextFrame);
    expect(loadFrameSettings()).toEqual(nextFrame);

    const nextPanorama = {
      ...DEFAULT_PANORAMA_SETTINGS,
      slideCount: 4,
      fitMode: 'fit' as const,
    };
    savePanoramaSettings(nextPanorama);
    expect(loadPanoramaSettings()).toEqual(nextPanorama);

    const nextExport = {
      ...DEFAULT_EXPORT_SETTINGS,
      format: 'png' as const,
      resolution: '1080' as const,
    };
    saveExportSettings(nextExport);
    expect(loadExportSettings()).toEqual(nextExport);
  });

  it('persists and restores named custom presets', () => {
    const presets = [
      {
        id: 'p1',
        name: 'Film Border',
        settings: { ...DEFAULT_FRAME_SETTINGS, borderThickness: 10 },
        createdAt: 123456,
      },
    ];
    saveCustomPresets(presets);
    expect(loadCustomPresets()).toEqual(presets);
  });
});
