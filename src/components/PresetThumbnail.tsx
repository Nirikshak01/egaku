import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { ElementNode } from '@openuidev/lang-core';
import { EgakuCanvas } from '../engine/EgakuCanvas';
import { parseEgakuProgram } from '../engine/parser';
import { FORMAT_SPECS, type EgakuPreset } from '../engine/types';

const parsedRootCache = new Map<string, ElementNode | null>();

function getCachedPresetRoot(preset: EgakuPreset): ElementNode | null {
  if (parsedRootCache.has(preset.id)) {
    return parsedRootCache.get(preset.id) ?? null;
  }
  const root = parseEgakuProgram(preset.program).root ?? null;
  parsedRootCache.set(preset.id, root);
  return root;
}

export interface PresetThumbnailProps {
  preset: EgakuPreset;
  /** Mount immediately (e.g. above-the-fold hero posters) instead of waiting for IntersectionObserver. */
  eager?: boolean;
  /** Fit mode inside the container: 'contain' fills uniform cards cleanly without cropping; 'width' matches native aspect ratio. */
  fitMode?: 'contain' | 'width';
  className?: string;
}

const PresetThumbnailInner: React.FC<PresetThumbnailProps> = ({
  preset,
  eager = false,
  fitMode = 'contain',
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [shouldRender, setShouldRender] = useState(
    () => eager || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (shouldRender || eager) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldRender(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: '260px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [eager, shouldRender]);

  const spec = FORMAT_SPECS[preset.format] ?? FORMAT_SPECS['poster-2x3'];
  const root = useMemo(
    () => (shouldRender ? getCachedPresetRoot(preset) : null),
    [preset, shouldRender]
  );

  return (
    <div
      ref={hostRef}
      style={fitMode === 'width' ? { aspectRatio: spec.aspectRatioCss } : undefined}
      className={`relative overflow-hidden select-none pointer-events-none ${
        fitMode === 'contain' ? 'w-full h-full flex items-center justify-center' : 'block w-full'
      } ${className}`}
    >
      {shouldRender && root ? (
        <EgakuCanvas
          root={root}
          fitMode={fitMode}
          className={fitMode === 'contain' ? 'w-full h-full' : 'block w-full'}
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[var(--wall)]/80 text-[var(--muted)]"
        >
          <span className="w-7 h-0.5 bg-[var(--line)] rounded-full" />
          <span className="text-[10px] font-mono tracking-wider opacity-70">
            {spec.label}
          </span>
        </div>
      )}
    </div>
  );
};

export const PresetThumbnail = memo(PresetThumbnailInner);
