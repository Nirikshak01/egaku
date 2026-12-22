export type CanvasFormat =
  | 'poster-2x3'
  | 'poster-4x5'
  | 'thumb-16x9'
  | 'banner-3x1'
  | 'square-1x1'
  | 'story-9x16'
  | 'logo-1x1';

export type DuotoneFilter =
  | 'none'
  | 'crimson-noir'
  | 'cobalt-cream'
  | 'acid-obsidian'
  | 'sepia-print'
  | 'mono-contrast'
  | 'rose-noir'
  | 'dither-mono'
  | 'chromatic'
  | 'matte-frame';

export type EgakuFont =
  | 'anton'
  | 'syne'
  | 'serif'
  | 'grotesk'
  | 'mono'
  | 'jp'
  | 'bebas'
  | 'playfair'
  | 'script'
  | 'unbounded'
  | 'dela'
  | 'oswald'
  | 'dmserif'
  | 'bricolage';

export type PresetCategory =
  | 'cinema'
  | 'anime'
  | 'streetwear'
  | 'kinetic'
  | 'editorial'
  | 'vinyl'
  | 'glass'
  | 'product'
  | 'banner'
  | 'brand';

export interface FormatSpec {
  id: CanvasFormat;
  label: string;
  ratio: string;
  width: number;
  height: number;
  aspectRatioCss: string;
}

/**
 * Exact fixed logical stage sizes for Phase 1 engine.
 * Every design renders at these exact pixel coordinates and scales cleanly
 * via CSS `transform: scale(...)` for thumbnails, studio, and export.
 */
export const FORMAT_SPECS: Record<CanvasFormat, FormatSpec> = {
  'poster-2x3': {
    id: 'poster-2x3',
    label: 'Poster 2:3',
    ratio: '2:3',
    width: 1080,
    height: 1620,
    aspectRatioCss: '2 / 3',
  },
  'poster-4x5': {
    id: 'poster-4x5',
    label: 'Poster 4:5',
    ratio: '4:5',
    width: 1080,
    height: 1350,
    aspectRatioCss: '4 / 5',
  },
  'thumb-16x9': {
    id: 'thumb-16x9',
    label: 'Thumbnail 16:9',
    ratio: '16:9',
    width: 1280,
    height: 720,
    aspectRatioCss: '16 / 9',
  },
  'banner-3x1': {
    id: 'banner-3x1',
    label: 'Banner 3:1',
    ratio: '3:1',
    width: 1500,
    height: 500,
    aspectRatioCss: '3 / 1',
  },
  'square-1x1': {
    id: 'square-1x1',
    label: 'Square 1:1',
    ratio: '1:1',
    width: 1080,
    height: 1080,
    aspectRatioCss: '1 / 1',
  },
  'story-9x16': {
    id: 'story-9x16',
    label: 'Story 9:16',
    ratio: '9:16',
    width: 1080,
    height: 1920,
    aspectRatioCss: '9 / 16',
  },
  'logo-1x1': {
    id: 'logo-1x1',
    label: 'Logo Sheet 1:1',
    ratio: '1:1',
    width: 1080,
    height: 1080,
    aspectRatioCss: '1 / 1',
  },
};

export interface EgakuPreset {
  id: string;
  title: string;
  category: PresetCategory;
  styleTag?: string;
  format: CanvasFormat;
  description: string;
  program: string;
}

export interface ParseDiagnostic {
  source: 'syntax' | 'parser' | 'unresolved';
  code: string;
  message: string;
  line: number | null;
  statementId?: string;
  component?: string;
}
