import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

describe('App studio shell', () => {
  beforeEach(() => {
    window.localStorage.clear();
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
});
