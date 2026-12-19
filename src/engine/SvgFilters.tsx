import React from 'react';
import type { DuotoneFilter } from './types';

export interface DuotoneStops {
  id: Exclude<DuotoneFilter, 'none' | 'dither-mono' | 'chromatic' | 'matte-frame'>;
  shadow: [number, number, number];
  mid: [number, number, number];
  highlight: [number, number, number];
}

function hexToNormRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [Number(r.toFixed(4)), Number(g.toFixed(4)), Number(b.toFixed(4))];
}

export const DUOTONE_CONFIGS: DuotoneStops[] = [
  {
    id: 'crimson-noir',
    shadow: hexToNormRgb('#0B0608'),
    mid: hexToNormRgb('#D91E36'),
    highlight: hexToNormRgb('#FCE8EB'),
  },
  {
    id: 'cobalt-cream',
    shadow: hexToNormRgb('#0B153D'),
    mid: hexToNormRgb('#2354D8'),
    highlight: hexToNormRgb('#F5F1E6'),
  },
  {
    id: 'acid-obsidian',
    shadow: hexToNormRgb('#0A0C0B'),
    mid: hexToNormRgb('#6DA114'),
    highlight: hexToNormRgb('#D9FF2E'),
  },
  {
    id: 'sepia-print',
    shadow: hexToNormRgb('#1E130D'),
    mid: hexToNormRgb('#9E6D43'),
    highlight: hexToNormRgb('#F5EAD6'),
  },
  {
    id: 'mono-contrast',
    shadow: hexToNormRgb('#060606'),
    mid: hexToNormRgb('#6E6E6E'),
    highlight: hexToNormRgb('#FAFAFA'),
  },
  {
    id: 'rose-noir',
    shadow: hexToNormRgb('#120710'),
    mid: hexToNormRgb('#DB2777'),
    highlight: hexToNormRgb('#FDECF4'),
  },
];

export function getDuotoneFilterId(
  duotone?: DuotoneFilter,
  idPrefix = 'egaku'
): string | undefined {
  if (!duotone || duotone === 'none' || duotone === 'matte-frame') return undefined;
  return `${idPrefix}-duotone-${duotone}`;
}

export function getDuotoneFilterCss(
  duotone?: DuotoneFilter,
  idPrefix = 'egaku'
): string | undefined {
  const id = getDuotoneFilterId(duotone, idPrefix);
  return id ? `url(#${id})` : undefined;
}

export function getPaperGrainFilterId(idPrefix = 'egaku'): string {
  return `${idPrefix}-paper-grain`;
}

/**
 * Per-artboard SVG <defs> block providing real <feColorMatrix> + <feComponentTransfer>
 * duotone print filters and <feTurbulence> film/paper grain filter.
 */
export const SvgFilters: React.FC<{ idPrefix?: string }> = ({ idPrefix = 'egaku' }) => {
  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{
        position: 'absolute',
        width: 0,
        height: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <defs>
        <filter id={getPaperGrainFilterId(idPrefix)} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves={3}
            seed={17}
            stitchTiles="stitch"
            result="noise"
          />
          <feColorMatrix type="saturate" values="0" in="noise" result="monoNoise" />
          <feComponentTransfer in="monoNoise" result="contrastNoise">
            <feFuncA type="linear" slope="0.45" />
          </feComponentTransfer>
        </filter>

        {DUOTONE_CONFIGS.map((cfg) => (
          <filter
            key={cfg.id}
            id={`${idPrefix}-duotone-${cfg.id}`}
            colorInterpolationFilters="sRGB"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
          >
            <feColorMatrix
              type="matrix"
              values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"
              result="luma"
            />
            <feComponentTransfer in="luma">
              <feFuncR
                type="table"
                tableValues={`${cfg.shadow[0]} ${cfg.mid[0]} ${cfg.highlight[0]}`}
              />
              <feFuncG
                type="table"
                tableValues={`${cfg.shadow[1]} ${cfg.mid[1]} ${cfg.highlight[1]}`}
              />
              <feFuncB
                type="table"
                tableValues={`${cfg.shadow[2]} ${cfg.mid[2]} ${cfg.highlight[2]}`}
              />
            </feComponentTransfer>
          </filter>
        ))}

        {/* High-contrast bitmap / threshold print texture */}
        <filter
          id={`${idPrefix}-duotone-dither-mono`}
          colorInterpolationFilters="sRGB"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
        >
          <feColorMatrix type="saturate" values="0" result="gray" />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.95"
            numOctaves={1}
            seed={7}
            result="grain"
          />
          <feColorMatrix type="saturate" values="0" in="grain" result="monoGrain" />
          <feBlend in="gray" in2="monoGrain" mode="hard-light" result="dithered" />
          <feComponentTransfer in="dithered">
            <feFuncR type="discrete" tableValues="0.06 0.14 0.52 0.92 0.98" />
            <feFuncG type="discrete" tableValues="0.06 0.14 0.52 0.92 0.98" />
            <feFuncB type="discrete" tableValues="0.06 0.14 0.52 0.92 0.98" />
          </feComponentTransfer>
        </filter>

        {/* Subtle RGB chromatic aberration split */}
        <filter
          id={`${idPrefix}-duotone-chromatic`}
          colorInterpolationFilters="sRGB"
          x="-2%"
          y="-2%"
          width="104%"
          height="104%"
        >
          <feColorMatrix
            type="matrix"
            in="SourceGraphic"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="redChan"
          />
          <feOffset in="redChan" dx="5" dy="0" result="redShift" />
          <feColorMatrix
            type="matrix"
            in="SourceGraphic"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="greenChan"
          />
          <feColorMatrix
            type="matrix"
            in="SourceGraphic"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="blueChan"
          />
          <feOffset in="blueChan" dx="-5" dy="0" result="blueShift" />
          <feBlend in="redShift" in2="greenChan" mode="screen" result="rg" />
          <feBlend in="rg" in2="blueShift" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
};
