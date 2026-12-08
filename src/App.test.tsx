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

  it('toggles between light and dark mode and persists preference', () => {
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe('light');
    const toggleBtn = screen.getByRole('button', { name: /Switch to dark mode/i });
    fireEvent.click(toggleBtn);

    expect(document.documentElement.dataset.theme).toBe('dark');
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
});
