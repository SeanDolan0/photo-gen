import { describe, expect, it } from 'vitest';
import {
  resolveCanvasSize,
  resolvePanoramaStripLayout,
  resolveSingleFrameLayout,
  resolveTextColor,
  suggestPanoramaSlideCount,
} from '../layoutMath';
import { DEFAULT_FRAME_SETTINGS, DEFAULT_PANORAMA_SETTINGS } from '../presets';
import type { FrameStyleSettings, PanoramaSettings } from '../../types/domain';

describe('resolveTextColor', () => {
  it('returns dark text for white and cream Mattes in auto mode', () => {
    expect(resolveTextColor('#FFFFFF', 'auto', '#FF0000')).toBe('#18181B');
    expect(resolveTextColor('#F6F4EF', 'auto', '#FF0000')).toBe('#18181B');
  });

  it('returns light text for charcoal and black Mattes in auto mode', () => {
    expect(resolveTextColor('#1B1B1D', 'auto', '#000000')).toBe('#F4F4F5');
    expect(resolveTextColor('#000000', 'auto', '#000000')).toBe('#F4F4F5');
  });

  it('returns custom color when mode is custom', () => {
    expect(resolveTextColor('#FFFFFF', 'custom', '#D97706')).toBe('#D97706');
    expect(resolveTextColor('#000000', 'custom', '#2563EB')).toBe('#2563EB');
  });
});

describe('resolveCanvasSize', () => {
  it('computes exact social aspect ratios for 4:5, 1:1, and 9:16', () => {
    expect(resolveCanvasSize('4:5', 4000, 3000, 1080, 7, 'gallery-matte', true)).toEqual({
      width: 1080,
      height: 1350,
    });
    expect(resolveCanvasSize('1:1', 4000, 3000, 1080, 7, 'gallery-matte', true)).toEqual({
      width: 1080,
      height: 1080,
    });
    expect(resolveCanvasSize('9:16', 4000, 3000, 1080, 7, 'gallery-matte', true)).toEqual({
      width: 1080,
      height: 1920,
    });
  });

  it('preserves native photo aspect ratio inside inner photo box with uniform outer Matte', () => {
    const landscapeSettings: FrameStyleSettings = {
      ...DEFAULT_FRAME_SETTINGS,
      aspectMode: 'native',
      borderThickness: 7,
      presetId: 'gallery-matte',
    };

    const landscapeSize = resolveCanvasSize(
      'native',
      4000,
      3000,
      1080,
      landscapeSettings.borderThickness,
      landscapeSettings.presetId,
      true
    );
    const landscapeLayout = resolveSingleFrameLayout(
      landscapeSize.width,
      landscapeSize.height,
      4000,
      3000,
      landscapeSettings,
      true
    );

    expect(landscapeLayout.photoRect.x).toBe(landscapeLayout.paddingPx);
    expect(landscapeLayout.photoRect.y).toBe(landscapeLayout.paddingPx);
    expect(landscapeLayout.photoRect.width).toBe(
      landscapeSize.width - 2 * landscapeLayout.paddingPx
    );
    expect(
      Math.abs(landscapeLayout.photoRect.width / landscapeLayout.photoRect.height - 4 / 3)
    ).toBeLessThan(0.01);

    const portraitSize = resolveCanvasSize(
      'native',
      3000,
      4500,
      1080,
      landscapeSettings.borderThickness,
      landscapeSettings.presetId,
      false
    );
    const portraitLayout = resolveSingleFrameLayout(
      portraitSize.width,
      portraitSize.height,
      3000,
      4500,
      landscapeSettings,
      false
    );

    expect(portraitLayout.photoRect.x).toBe(portraitLayout.paddingPx);
    expect(portraitLayout.photoRect.y).toBe(portraitLayout.paddingPx);
    expect(portraitLayout.photoRect.width).toBe(
      portraitSize.width - 2 * portraitLayout.paddingPx
    );
    expect(
      Math.abs(portraitLayout.photoRect.width / portraitLayout.photoRect.height - 3000 / 4500)
    ).toBeLessThan(0.01);
  });
});

describe('resolveSingleFrameLayout', () => {
  it('fits landscape and portrait photos uncropped inside 4:5 padded bounds without distortion', () => {
    const settings: FrameStyleSettings = {
      ...DEFAULT_FRAME_SETTINGS,
      aspectMode: '4:5',
      borderThickness: 7,
      presetId: 'gallery-matte',
    };

    // Landscape 3:2 inside 4:5 (1080x1350)
    const landscape = resolveSingleFrameLayout(1080, 1350, 6000, 4000, settings, true);
    expect(landscape.photoRect.x).toBeGreaterThanOrEqual(landscape.paddingPx);
    expect(landscape.photoRect.y).toBeGreaterThanOrEqual(landscape.paddingPx);
    expect(landscape.photoRect.x + landscape.photoRect.width).toBeLessThanOrEqual(
      1080 - landscape.paddingPx
    );
    expect(landscape.photoRect.y + landscape.photoRect.height).toBeLessThanOrEqual(
      1350 - landscape.bottomReservePx
    );
    expect(
      Math.abs(landscape.photoRect.width / landscape.photoRect.height - 1.5)
    ).toBeLessThan(0.01);

    // Portrait 2:3 inside 4:5 (1080x1350)
    const portrait = resolveSingleFrameLayout(1080, 1350, 4000, 6000, settings, true);
    expect(portrait.photoRect.x).toBeGreaterThanOrEqual(portrait.paddingPx);
    expect(portrait.photoRect.y).toBeGreaterThanOrEqual(portrait.paddingPx);
    expect(portrait.photoRect.x + portrait.photoRect.width).toBeLessThanOrEqual(
      1080 - portrait.paddingPx
    );
    expect(portrait.photoRect.y + portrait.photoRect.height).toBeLessThanOrEqual(
      1350 - portrait.bottomReservePx
    );
    expect(
      Math.abs(portrait.photoRect.width / portrait.photoRect.height - 2 / 3)
    ).toBeLessThan(0.01);
  });

  it('gives classic-frame a heavier bottom margin even when text is empty', () => {
    const classicSettings: FrameStyleSettings = {
      ...DEFAULT_FRAME_SETTINGS,
      presetId: 'classic-frame',
      borderThickness: 8,
    };

    const noText = resolveSingleFrameLayout(1080, 1350, 4000, 3000, classicSettings, false);
    const withText = resolveSingleFrameLayout(1080, 1350, 4000, 3000, classicSettings, true);

    expect(noText.bottomReservePx).toBeGreaterThan(noText.paddingPx * 1.5);
    expect(withText.bottomReservePx).toBeGreaterThan(noText.bottomReservePx);
  });
});

describe('suggestPanoramaSlideCount', () => {
  it('clamps suggested slide counts between 2 and 5', () => {
    expect(suggestPanoramaSlideCount(1200, 1000, '4:5')).toBe(2);
    expect(suggestPanoramaSlideCount(6000, 2000, '4:5')).toBe(4);
    expect(suggestPanoramaSlideCount(12000, 1500, '4:5')).toBe(5);
    expect(suggestPanoramaSlideCount(6000, 2000, '1:1')).toBe(3);
  });
});

describe('resolvePanoramaStripLayout', () => {
  it('maintains exact strip width and borderless internal seams for 2..5 slides', () => {
    for (const slideCount of [2, 3, 4, 5]) {
      const panorama: PanoramaSettings = {
        ...DEFAULT_PANORAMA_SETTINGS,
        slideAspect: '4:5',
        slideCount,
        fitMode: 'fill',
      };
      const layout = resolvePanoramaStripLayout(
        6000,
        2000,
        1080,
        DEFAULT_FRAME_SETTINGS,
        panorama,
        true
      );

      expect(layout.slideWidth).toBe(1080);
      expect(layout.slideHeight).toBe(1350);
      expect(layout.stripWidth).toBe(1080 * slideCount);
      expect(layout.innerStripRect.x).toBe(layout.outerPaddingPx);
      expect(layout.innerStripRect.width).toBe(
        layout.stripWidth - 2 * layout.outerPaddingPx
      );
      expect(layout.photoDrawRect).toEqual(layout.innerStripRect);
    }
  });

  it('pans horizontalOffset cleanly across 0, 0.5, and 1 in fill mode', () => {
    const basePanorama: PanoramaSettings = {
      ...DEFAULT_PANORAMA_SETTINGS,
      slideAspect: '1:1',
      slideCount: 2,
      fitMode: 'fill',
    };

    // Very wide 5:1 source (10000x2000) into ~2:1 strip (2 slides of 1:1)
    const left = resolvePanoramaStripLayout(
      10000,
      2000,
      1080,
      DEFAULT_FRAME_SETTINGS,
      { ...basePanorama, horizontalOffset: 0 },
      false
    );
    const center = resolvePanoramaStripLayout(
      10000,
      2000,
      1080,
      DEFAULT_FRAME_SETTINGS,
      { ...basePanorama, horizontalOffset: 0.5 },
      false
    );
    const right = resolvePanoramaStripLayout(
      10000,
      2000,
      1080,
      DEFAULT_FRAME_SETTINGS,
      { ...basePanorama, horizontalOffset: 1 },
      false
    );

    expect(left.photoSourceCrop.x).toBe(0);
    expect(center.photoSourceCrop.x).toBeGreaterThan(left.photoSourceCrop.x);
    expect(right.photoSourceCrop.x).toBeGreaterThan(center.photoSourceCrop.x);
    expect(right.photoSourceCrop.x + right.photoSourceCrop.width).toBeCloseTo(10000, 3);
    expect(center.photoSourceCrop.x).toBeCloseTo(
      (10000 - center.photoSourceCrop.width) / 2,
      3
    );
  });

  it('keeps full photo uncropped in fit mode', () => {
    const panorama: PanoramaSettings = {
      ...DEFAULT_PANORAMA_SETTINGS,
      slideAspect: '4:5',
      slideCount: 3,
      fitMode: 'fit',
    };

    const layout = resolvePanoramaStripLayout(
      6000,
      1500,
      1080,
      DEFAULT_FRAME_SETTINGS,
      panorama,
      true
    );

    expect(layout.photoSourceCrop).toEqual({
      x: 0,
      y: 0,
      width: 6000,
      height: 1500,
    });
    expect(layout.photoDrawRect.x).toBeGreaterThanOrEqual(layout.innerStripRect.x);
    expect(layout.photoDrawRect.y).toBeGreaterThanOrEqual(layout.innerStripRect.y);
    expect(layout.photoDrawRect.x + layout.photoDrawRect.width).toBeLessThanOrEqual(
      layout.innerStripRect.x + layout.innerStripRect.width
    );
    expect(layout.photoDrawRect.y + layout.photoDrawRect.height).toBeLessThanOrEqual(
      layout.innerStripRect.y + layout.innerStripRect.height
    );
    expect(
      Math.abs(layout.photoDrawRect.width / layout.photoDrawRect.height - 4)
    ).toBeLessThan(0.02);
  });

  it('positions metadataRect for slide-1 vs centered textPlacement', () => {
    const slide1 = resolvePanoramaStripLayout(
      6000,
      2000,
      1080,
      DEFAULT_FRAME_SETTINGS,
      { ...DEFAULT_PANORAMA_SETTINGS, slideCount: 3, textPlacement: 'slide-1' },
      true
    );
    const centered = resolvePanoramaStripLayout(
      6000,
      2000,
      1080,
      DEFAULT_FRAME_SETTINGS,
      { ...DEFAULT_PANORAMA_SETTINGS, slideCount: 3, textPlacement: 'centered' },
      true
    );

    expect(slide1.metadataRect.x).toBe(slide1.outerPaddingPx);
    expect(slide1.metadataRect.x + slide1.metadataRect.width).toBeLessThanOrEqual(
      slide1.slideWidth
    );

    expect(centered.metadataRect.x).toBe(centered.outerPaddingPx);
    expect(centered.metadataRect.width).toBe(
      centered.stripWidth - 2 * centered.outerPaddingPx
    );
  });
});
