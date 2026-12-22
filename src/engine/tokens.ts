import type { CanvasFormat, EgakuFont } from './types';

export interface FontMetricToken {
  fontFamily: string;
  lineHeight: number;
  letterSpacing: string;
  weight: number;
  uppercaseDefault: boolean;
}

/**
 * Font metrics are deliberately conservative: line-height is always >= 1.12
 * and letter-spacing is never negative, so trailing punctuation is never
 * clipped and ascenders/descenders from different fallback fonts cannot
 * collide between lines.
 */
export const FONT_METRICS: Record<EgakuFont, FontMetricToken> = {
  anton: {
    fontFamily: '"Anton", "Arial Narrow", Impact, sans-serif',
    lineHeight: 1.16,
    letterSpacing: '0em',
    weight: 400,
    uppercaseDefault: true,
  },
  syne: {
    fontFamily: '"Syne", "Trebuchet MS", sans-serif',
    lineHeight: 1.14,
    letterSpacing: '0em',
    weight: 800,
    uppercaseDefault: true,
  },
  serif: {
    fontFamily: '"Instrument Serif", "Noto Sans Devanagari", Georgia, "Times New Roman", serif',
    lineHeight: 1.16,
    letterSpacing: '0em',
    weight: 400,
    uppercaseDefault: false,
  },
  grotesk: {
    fontFamily: '"Space Grotesk", "Noto Sans Devanagari", "Helvetica Neue", Arial, sans-serif',
    lineHeight: 1.16,
    letterSpacing: '0em',
    weight: 700,
    uppercaseDefault: false,
  },
  mono: {
    fontFamily: '"JetBrains Mono", ui-monospace, "SFMono-Regular", monospace',
    lineHeight: 1.22,
    letterSpacing: '0em',
    weight: 600,
    uppercaseDefault: false,
  },
  jp: {
    fontFamily: '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif',
    lineHeight: 1.34,
    letterSpacing: '0.02em',
    weight: 900,
    uppercaseDefault: false,
  },
  bebas: {
    fontFamily: '"Bebas Neue", "Anton", "Arial Narrow", Impact, sans-serif',
    lineHeight: 1.06,
    letterSpacing: '0.03em',
    weight: 400,
    uppercaseDefault: true,
  },
  playfair: {
    fontFamily: '"Playfair Display", "Instrument Serif", "Noto Sans Devanagari", Georgia, serif',
    lineHeight: 1.14,
    letterSpacing: '0em',
    weight: 700,
    uppercaseDefault: false,
  },
  script: {
    fontFamily: '"Caveat", "Brush Script MT", "Segoe Script", cursive',
    lineHeight: 1.08,
    letterSpacing: '0.01em',
    weight: 700,
    uppercaseDefault: false,
  },
  unbounded: {
    fontFamily: '"Unbounded", "Syne", "Trebuchet MS", sans-serif',
    lineHeight: 1.12,
    letterSpacing: '-0.01em',
    weight: 700,
    uppercaseDefault: true,
  },
  dela: {
    fontFamily: '"Dela Gothic One", "Noto Sans JP", "Anton", sans-serif',
    lineHeight: 1.08,
    letterSpacing: '0.01em',
    weight: 400,
    uppercaseDefault: true,
  },
  oswald: {
    fontFamily: '"Oswald", "Bebas Neue", "Arial Narrow", sans-serif',
    lineHeight: 1.08,
    letterSpacing: '0.02em',
    weight: 700,
    uppercaseDefault: true,
  },
  dmserif: {
    fontFamily: '"DM Serif Display", "Playfair Display", "Noto Sans Devanagari", Georgia, serif',
    lineHeight: 1.1,
    letterSpacing: '0em',
    weight: 400,
    uppercaseDefault: false,
  },
  bricolage: {
    fontFamily: '"Bricolage Grotesque", "Space Grotesk", "Noto Sans Devanagari", sans-serif',
    lineHeight: 1.12,
    letterSpacing: '-0.01em',
    weight: 800,
    uppercaseDefault: false,
  },
};

export function fontFamilyFor(font?: EgakuFont): string {
  return FONT_METRICS[font ?? 'grotesk'].fontFamily;
}

export interface FormatTokenSet {
  padding: {
    none: number;
    tight: number;
    editorial: number;
  };
  canvasGap: number;
  gap: {
    none: number;
    tight: number;
    normal: number;
    wide: number;
  };
  displayPx: {
    md: number;
    lg: number;
    xl: number;
    giant: number;
  };
  displayMinPx: number;
  bodyPx: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
  };
  metaPx: number;
  metaPadY: number;
  verticalPx: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  unitBase: number;
  isLandscape: boolean;
  isBanner: boolean;
  /** Column fractions used when a landscape canvas is composed side-by-side. */
  landscapeColumns: {
    copy: number;
    visual: number;
  };
}

export const FORMAT_TOKENS: Record<CanvasFormat, FormatTokenSet> = {
  'poster-2x3': {
    padding: { none: 0, tight: 34, editorial: 54 },
    canvasGap: 24,
    gap: { none: 0, tight: 16, normal: 28, wide: 44 },
    displayPx: { md: 58, lg: 92, xl: 132, giant: 172 },
    displayMinPx: 24,
    bodyPx: { xs: 18, sm: 23, md: 29, lg: 38 },
    metaPx: 18,
    metaPadY: 12,
    verticalPx: { sm: 22, md: 32, lg: 44, xl: 60 },
    unitBase: 10.8,
    isLandscape: false,
    isBanner: false,
    landscapeColumns: { copy: 1, visual: 1 },
  },
  'poster-4x5': {
    padding: { none: 0, tight: 32, editorial: 52 },
    canvasGap: 22,
    gap: { none: 0, tight: 16, normal: 26, wide: 42 },
    displayPx: { md: 54, lg: 86, xl: 122, giant: 158 },
    displayMinPx: 22,
    bodyPx: { xs: 17, sm: 22, md: 28, lg: 36 },
    metaPx: 17,
    metaPadY: 11,
    verticalPx: { sm: 21, md: 30, lg: 42, xl: 56 },
    unitBase: 10.8,
    isLandscape: false,
    isBanner: false,
    landscapeColumns: { copy: 1, visual: 1 },
  },
  'thumb-16x9': {
    padding: { none: 0, tight: 26, editorial: 44 },
    canvasGap: 18,
    gap: { none: 0, tight: 14, normal: 22, wide: 34 },
    displayPx: { md: 46, lg: 72, xl: 96, giant: 118 },
    displayMinPx: 20,
    bodyPx: { xs: 15, sm: 19, md: 24, lg: 30 },
    metaPx: 14,
    metaPadY: 8,
    verticalPx: { sm: 18, md: 24, lg: 32, xl: 42 },
    unitBase: 7.4,
    isLandscape: true,
    isBanner: false,
    landscapeColumns: { copy: 1, visual: 1.08 },
  },
  'banner-3x1': {
    padding: { none: 0, tight: 20, editorial: 34 },
    canvasGap: 14,
    gap: { none: 0, tight: 12, normal: 20, wide: 30 },
    displayPx: { md: 38, lg: 58, xl: 78, giant: 96 },
    displayMinPx: 16,
    bodyPx: { xs: 14, sm: 17, md: 21, lg: 26 },
    metaPx: 13,
    metaPadY: 6,
    verticalPx: { sm: 15, md: 20, lg: 26, xl: 34 },
    unitBase: 5.8,
    isLandscape: true,
    isBanner: true,
    landscapeColumns: { copy: 1.1, visual: 1 },
  },
  'square-1x1': {
    padding: { none: 0, tight: 30, editorial: 48 },
    canvasGap: 20,
    gap: { none: 0, tight: 14, normal: 24, wide: 36 },
    displayPx: { md: 52, lg: 82, xl: 116, giant: 148 },
    displayMinPx: 22,
    bodyPx: { xs: 16, sm: 20, md: 26, lg: 33 },
    metaPx: 16,
    metaPadY: 10,
    verticalPx: { sm: 19, md: 27, lg: 36, xl: 48 },
    unitBase: 10.2,
    isLandscape: false,
    isBanner: false,
    landscapeColumns: { copy: 1, visual: 1 },
  },
  'story-9x16': {
    padding: { none: 0, tight: 34, editorial: 54 },
    canvasGap: 26,
    gap: { none: 0, tight: 16, normal: 28, wide: 44 },
    displayPx: { md: 60, lg: 96, xl: 136, giant: 176 },
    displayMinPx: 24,
    bodyPx: { xs: 18, sm: 24, md: 30, lg: 40 },
    metaPx: 18,
    metaPadY: 12,
    verticalPx: { sm: 22, md: 32, lg: 46, xl: 64 },
    unitBase: 10.8,
    isLandscape: false,
    isBanner: false,
    landscapeColumns: { copy: 1, visual: 1 },
  },
  'logo-1x1': {
    padding: { none: 0, tight: 30, editorial: 48 },
    canvasGap: 20,
    gap: { none: 0, tight: 14, normal: 24, wide: 36 },
    displayPx: { md: 48, lg: 76, xl: 108, giant: 136 },
    displayMinPx: 22,
    bodyPx: { xs: 16, sm: 20, md: 25, lg: 32 },
    metaPx: 16,
    metaPadY: 10,
    verticalPx: { sm: 19, md: 27, lg: 36, xl: 48 },
    unitBase: 10.0,
    isLandscape: false,
    isBanner: false,
    landscapeColumns: { copy: 1, visual: 1 },
  },
};
