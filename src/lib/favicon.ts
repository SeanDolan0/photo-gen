import type { ThemeMode } from '../types/domain';

interface FaviconPalette {
  surface: string;
  border: string;
  frame: string;
  accent: string;
}

const FAVICON_PALETTES: Record<ThemeMode, FaviconPalette> = {
  light: {
    surface: '#f6f5f1',
    border: '#c6c2b5',
    frame: '#181917',
    accent: '#2a6b66',
  },
  dark: {
    surface: '#22221e',
    border: '#494740',
    frame: '#f2f0ea',
    accent: '#2b736d',
  },
};

/** Builds the SVG markup for the Photo Gen favicon in the given theme. */
export function buildFaviconSvg(theme: ThemeMode): string {
  const palette = FAVICON_PALETTES[theme];
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">',
    `<rect x="2" y="2" width="28" height="28" rx="6" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.5" />`,
    `<rect x="7" y="8" width="18" height="14" rx="2" fill="${palette.frame}" />`,
    `<circle cx="25" cy="25.5" r="2.75" fill="${palette.accent}" />`,
    '</svg>',
  ].join('');
}

/** Returns a data URL representing the theme-matched SVG favicon. */
export function getFaviconDataUrl(theme: ThemeMode): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildFaviconSvg(theme))}`;
}

/** Updates (or creates) the document's SVG favicon link to match the active theme. */
export function updateDocumentFavicon(theme: ThemeMode): void {
  if (typeof document === 'undefined' || !document.head) return;

  let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }

  link.type = 'image/svg+xml';
  link.href = getFaviconDataUrl(theme);
}
