import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as decodeImage from './lib/decodeImage';
import type { SourcePhoto } from './types/domain';
import { App } from './App';

function makeMockPhoto(index: number): SourcePhoto {
  const fileName = `photo-${index}.jpg`;
  return {
    id: `photo-id-${index}`,
    file: new File([''], fileName, { type: 'image/jpeg' }),
    fileName,
    baseName: `photo-${index}`,
    mimeType: 'image/jpeg',
    width: 4000,
    height: 3000,
    previewUrl: `blob:preview-${index}`,
    thumbnailUrl: `blob:thumb-${index}`,
    isHeic: false,
    exif: {
      cameraMake: 'FUJIFILM',
      cameraModel: 'X-T5',
      lensModel: 'XF 23mm f/1.4',
      focalLength: '23mm',
      aperture: 'f/2.8',
      shutterSpeed: '1/250s',
      iso: 'ISO 160',
      captureDateIso: '2026-07-01T12:00:00',
      captureDateText: '',
      titleLocation: '',
      handleCredit: '',
    },
    hasExtractedExif: true,
    overrides: {},
  };
}

describe('App studio shell', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    if (typeof window.ResizeObserver === 'undefined') {
      class MockResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
      vi.stubGlobal('ResizeObserver', MockResizeObserver);
    }
  });

  it('renders the empty drop zone and workspace mode switcher', () => {
    render(<App />);

    expect(screen.getByText('Photo Gen')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Single \/ Batch/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Panorama Split/i })).toBeInTheDocument();
    expect(screen.getByText(/Drop your edited photos here/i)).toBeInTheDocument();
    expect(screen.getAllByText(/100% local in your browser/i).length).toBeGreaterThan(0);
  });

  it('toggles Panorama Split controls when switching workspace modes', () => {
    render(<App />);

    expect(screen.queryByText(/Slide Count/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Panorama Split/i }));
    expect(screen.getByText(/Slide Count/i)).toBeInTheDocument();
    expect(screen.getByText(/Metadata Placement/i)).toBeInTheDocument();
  });

  it('toggles between light and dark mode, updates favicon colors, and persists preference', () => {
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe('light');
    const lightHref = document
      .querySelector('link[rel~="icon"]')
      ?.getAttribute('href');
    expect(lightHref).toBeTruthy();
    const lightSvg = decodeURIComponent(lightHref ?? '');
    expect(lightSvg).toContain('#f6f5f1');
    expect(lightSvg).toContain('#181917');
    expect(lightSvg).toContain('#2a6b66');

    const toggleBtn = screen.getByRole('button', { name: /Switch to dark mode/i });
    fireEvent.click(toggleBtn);

    expect(document.documentElement.dataset.theme).toBe('dark');
    const darkHref = document
      .querySelector('link[rel~="icon"]')
      ?.getAttribute('href');
    const darkSvg = decodeURIComponent(darkHref ?? '');
    expect(darkSvg).toContain('#22221e');
    expect(darkSvg).toContain('#f2f0ea');
    expect(darkSvg).toContain('#2b736d');

    expect(screen.getByRole('button', { name: /Switch to light mode/i })).toBeInTheDocument();
    expect(window.localStorage.getItem('photo-gen.theme.v1')).toBe('"dark"');
  });

  it('navigates between loaded photos with ArrowLeft and ArrowRight while respecting inputs', async () => {
    const mockPhotos = [makeMockPhoto(1), makeMockPhoto(2), makeMockPhoto(3)];
    vi.spyOn(decodeImage, 'decodeSourcePhoto').mockImplementation(async (file) => {
      const found = mockPhotos.find((p) => p.fileName === file.name);
      if (!found) throw new Error('Unexpected file');
      return found;
    });
    vi.spyOn(decodeImage, 'revokeSourcePhoto').mockImplementation(() => {});

    render(<App />);

    const input = screen.getByLabelText('Select source photos');
    fireEvent.change(input, {
      target: { files: mockPhotos.map((p) => p.file) },
    });

    await waitFor(() => {
      expect(screen.getByText('Batch · 3 Source Photos')).toBeInTheDocument();
    });

    expect(screen.getByText('photo-1.jpg')).toBeInTheDocument();
    expect(screen.getByText(/1 \/ 3/)).toBeInTheDocument();

    // Move forward through photos with ArrowRight
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('photo-2.jpg')).toBeInTheDocument();
    expect(screen.getByText(/2 \/ 3/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('photo-3.jpg')).toBeInTheDocument();
    expect(screen.getByText(/3 \/ 3/)).toBeInTheDocument();

    // Clamp at last photo
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText('photo-3.jpg')).toBeInTheDocument();

    // Do not hijack arrow keys when focused inside text input or range slider
    const titleInput = screen.getByLabelText('Title / Location');
    titleInput.focus();
    fireEvent.keyDown(titleInput, { key: 'ArrowLeft' });
    expect(screen.getByText('photo-3.jpg')).toBeInTheDocument();

    const borderSlider = screen.getByLabelText('Border Thickness');
    borderSlider.focus();
    fireEvent.keyDown(borderSlider, { key: 'ArrowLeft' });
    expect(screen.getByText('photo-3.jpg')).toBeInTheDocument();

    // Still navigate when focus is on a checkbox or button
    const checkbox = screen.getByLabelText('Rounded Inner Corners');
    checkbox.focus();
    fireEvent.keyDown(checkbox, { key: 'ArrowLeft' });
    expect(screen.getByText('photo-2.jpg')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText('photo-1.jpg')).toBeInTheDocument();

    // Clamp at first photo
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getByText('photo-1.jpg')).toBeInTheDocument();
  });

  it('selects multiple Source Photos and applies metadata edits only to the selection', async () => {
    const p1 = makeMockPhoto(1);
    const p2 = makeMockPhoto(2);
    const p3 = makeMockPhoto(3);
    p2.exif.shutterSpeed = '1/500s';
    const mockPhotos = [p1, p2, p3];

    vi.spyOn(decodeImage, 'decodeSourcePhoto').mockImplementation(async (file) => {
      const found = mockPhotos.find((p) => p.fileName === file.name);
      if (!found) throw new Error('Unexpected file');
      return found;
    });
    vi.spyOn(decodeImage, 'revokeSourcePhoto').mockImplementation(() => {});

    render(<App />);

    const input = screen.getByLabelText('Select source photos');
    fireEvent.change(input, {
      target: { files: mockPhotos.map((p) => p.file) },
    });

    await waitFor(() => {
      expect(screen.getByText('Batch · 3 Source Photos')).toBeInTheDocument();
    });

    // Check photo-1 and photo-2 via their selection checkboxes
    fireEvent.click(screen.getByRole('checkbox', { name: 'Add photo-1.jpg to selection' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Add photo-2.jpg to selection' }));

    expect(screen.getByText('2 selected')).toBeInTheDocument();
    expect(screen.getByText(/Editing 2 selected Source Photos/i)).toBeInTheDocument();

    // Mixed shutter speeds should show "Mixed" and keep an empty input without overwriting
    const shutterInput = screen.getByLabelText('Shutter') as HTMLInputElement;
    expect(shutterInput.value).toBe('');
    expect(shutterInput.placeholder).toMatch(/Mixed values/i);

    // Apply Title / Location to only the 2 selected photos
    const titleInput = screen.getByLabelText('Title / Location');
    fireEvent.change(titleInput, { target: { value: 'Kyoto Dusk' } });

    // Clear selection and verify each photo individually
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(screen.queryByText('2 selected')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Select photo-1.jpg' }));
    expect((screen.getByLabelText('Title / Location') as HTMLInputElement).value).toBe('Kyoto Dusk');
    expect((screen.getByLabelText('Shutter') as HTMLInputElement).value).toBe('1/250s');

    fireEvent.click(screen.getByRole('button', { name: 'Select photo-2.jpg' }));
    expect((screen.getByLabelText('Title / Location') as HTMLInputElement).value).toBe('Kyoto Dusk');
    expect((screen.getByLabelText('Shutter') as HTMLInputElement).value).toBe('1/500s');

    fireEvent.click(screen.getByRole('button', { name: 'Select photo-3.jpg' }));
    expect((screen.getByLabelText('Title / Location') as HTMLInputElement).value).toBe('');
  });

  it('supports Select mode and Shift+click range selection in BatchStrip', async () => {
    const mockPhotos = [makeMockPhoto(1), makeMockPhoto(2), makeMockPhoto(3)];
    vi.spyOn(decodeImage, 'decodeSourcePhoto').mockImplementation(async (file) => {
      const found = mockPhotos.find((p) => p.fileName === file.name);
      if (!found) throw new Error('Unexpected file');
      return found;
    });
    vi.spyOn(decodeImage, 'revokeSourcePhoto').mockImplementation(() => {});

    render(<App />);

    const input = screen.getByLabelText('Select source photos');
    fireEvent.change(input, {
      target: { files: mockPhotos.map((p) => p.file) },
    });

    await waitFor(() => {
      expect(screen.getByText('Batch · 3 Source Photos')).toBeInTheDocument();
    });

    // Enter Select mode via header button
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    expect(screen.getByText('Click thumbnails to select')).toBeInTheDocument();

    // Click photo-1 and Shift+click photo-3 to select range 1..3
    fireEvent.click(screen.getByRole('button', { name: 'Select photo-1.jpg' }));
    fireEvent.click(screen.getByRole('button', { name: 'Select photo-3.jpg' }), {
      shiftKey: true,
    });
    expect(screen.getByText('3 selected')).toBeInTheDocument();

    // Pressing Escape clears selection
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('3 selected')).not.toBeInTheDocument();
  });
});
