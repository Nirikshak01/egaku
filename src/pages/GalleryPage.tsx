import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { EditorialNavbar, type AppRoute } from '../components/EditorialNavbar';
import { PresetThumbnail } from '../components/PresetThumbnail';
import {
  CATEGORY_SHORT_LABELS,
  FORMAT_RATIO_OPTIONS,
  compactFormatRatio,
  matchesFormatRatio,
  type FormatRatioFilter,
} from '../components/PresetsDrawer';
import {
  EGAKU_PRESETS,
  PRESET_CATEGORIES,
} from '../engine/presets';
import { FORMAT_SPECS, type PresetCategory } from '../engine/types';

export interface GalleryPageProps {
  onNavigate: (route: AppRoute, anchorId?: string) => void;
  onOpenPresetInStudio: (presetId: string) => void;
}

function getColumnCountForWidth(width: number): number {
  if (width >= 1800) return 7;
  if (width >= 1500) return 6;
  if (width >= 1200) return 5;
  if (width >= 900) return 4;
  if (width >= 640) return 3;
  return 2;
}

export const GalleryPage: React.FC<GalleryPageProps> = ({
  onNavigate,
  onOpenPresetInStudio,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | PresetCategory>('all');
  const [formatFilter, setFormatFilter] = useState<FormatRatioFilter>('all');
  const [query, setQuery] = useState('');
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [columnCount, setColumnCount] = useState<number>(() =>
    typeof window !== 'undefined' ? getColumnCountForWidth(window.innerWidth) : 5
  );

  useEffect(() => {
    const el = gridRef.current;
    const updateFromWidth = (w: number) => {
      if (w > 0) {
        const next = getColumnCountForWidth(w);
        setColumnCount((prev) => (prev === next ? prev : next));
      }
    };

    if (typeof window !== 'undefined') {
      updateFromWidth(el?.clientWidth || window.innerWidth);
    }

    if (!el || typeof ResizeObserver === 'undefined') {
      const onResize = () => updateFromWidth(window.innerWidth);
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }

    let rafId = 0;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (!width) return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateFromWidth(width);
      });
    });
    observer.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: EGAKU_PRESETS.length };
    for (const preset of EGAKU_PRESETS) {
      counts[preset.category] = (counts[preset.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  const visibleGallery = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EGAKU_PRESETS.filter((preset) => {
      if (activeCategory !== 'all' && preset.category !== activeCategory) return false;
      if (!matchesFormatRatio(preset.format, formatFilter)) return false;
      if (!q) return true;
      const spec = FORMAT_SPECS[preset.format] ?? FORMAT_SPECS['poster-2x3'];
      return (
        preset.title.toLowerCase().includes(q) ||
        preset.description.toLowerCase().includes(q) ||
        preset.category.toLowerCase().includes(q) ||
        (preset.styleTag ?? '').toLowerCase().includes(q) ||
        spec.label.toLowerCase().includes(q)
      );
    }).map((preset) => ({
      preset,
      spec: FORMAT_SPECS[preset.format] ?? FORMAT_SPECS['poster-2x3'],
    }));
  }, [activeCategory, formatFilter, query]);

  // Balanced shortest-column masonry so hero posters spread left-to-right across the top row
  // and bottom edges remain even just like Pinterest.
  const masonryColumns = useMemo(() => {
    const cols: Array<typeof visibleGallery> = Array.from({ length: columnCount }, () => []);
    const heights = new Array<number>(columnCount).fill(0);
    const captionWeight = columnCount === 2 ? 0.16 : 0.08;

    for (const item of visibleGallery) {
      let shortestIdx = 0;
      for (let i = 1; i < columnCount; i++) {
        if (heights[i] < heights[shortestIdx]) {
          shortestIdx = i;
        }
      }
      cols[shortestIdx].push(item);
      heights[shortestIdx] += item.spec.height / item.spec.width + captionWeight;
    }
    return cols;
  }, [visibleGallery, columnCount]);

  return (
    <div className="min-h-screen bg-[var(--wall)] text-[var(--ink)] flex flex-col">
      {/* Soft top backdrop veil so scrolling posters glide cleanly beneath the floating navbar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 inset-x-0 h-20 z-30 bg-gradient-to-b from-[var(--wall)] via-[var(--wall)]/92 to-transparent"
      />
      <EditorialNavbar currentRoute="/gallery" onNavigate={onNavigate} />

      <main className="flex-1 w-full px-2 sm:px-3 pt-20 pb-12 sm:pt-[76px] sm:pb-16">
        {/* Compact edge-to-edge header */}
        <div className="px-1 flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
              A gallery you can open and edit.
            </h1>
            <p className="text-xs text-[var(--muted)] tabular-nums">
              {EGAKU_PRESETS.length} compositions · {PRESET_CATEGORIES.length} categories · 7 formats
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/studio')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer self-start sm:self-auto shrink-0"
          >
            <span>Open blank studio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Pinterest-style edge-to-edge search + format + category strip */}
        <div className="space-y-2 mb-3 px-0.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${EGAKU_PRESETS.length} posters by title, style, or format…`}
                aria-label="Search preset gallery"
                className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-[var(--surface)] border border-[var(--line)] rounded-full text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as FormatRatioFilter)}
              aria-label="Filter gallery by format ratio"
              className="px-4 py-2 text-xs sm:text-sm bg-[var(--surface)] border border-[var(--line)] rounded-full text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer shrink-0"
            >
              {FORMAT_RATIO_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label="Filter gallery by category"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
          >
            <button
              type="button"
              data-testid="gallery-filter-all"
              aria-pressed={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-[var(--ink)] text-[var(--wall)]'
                  : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] hover:bg-[var(--line)]/40'
              }`}
            >
              All ({categoryCounts.all})
            </button>
            {PRESET_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  data-testid={`gallery-filter-${category}`}
                  aria-pressed={active}
                  onClick={() => setActiveCategory(category)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--ink)] text-[var(--wall)]'
                      : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] hover:bg-[var(--line)]/40'
                  }`}
                >
                  {CATEGORY_SHORT_LABELS[category]} ({categoryCounts[category] ?? 0})
                </button>
              );
            })}
          </div>
        </div>

        <div ref={gridRef} className="w-full">
          {visibleGallery.length === 0 ? (
            <div className="py-16 text-center bg-[var(--surface)] border border-[var(--line)] rounded-2xl space-y-2">
              <p className="text-sm font-medium text-[var(--ink)]">
                No presets matched your search or filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all');
                  setFormatFilter('all');
                  setQuery('');
                }}
                className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 sm:gap-3 w-full">
              {masonryColumns.map((col, colIndex) => (
                <div
                  key={colIndex}
                  className="flex-1 min-w-0 flex flex-col gap-2.5 sm:gap-3"
                >
                  {col.map(({ preset, spec }) => {
                    const ratioLabel = compactFormatRatio(preset.format, spec.label);
                    const categoryLabel = CATEGORY_SHORT_LABELS[preset.category];
                    const isWideBanner = preset.format === 'banner-3x1';
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`gallery-card-${preset.id}`}
                        aria-label={`${preset.title} — ${categoryLabel} (${ratioLabel}) — Open in studio`}
                        onClick={() => onOpenPresetInStudio(preset.id)}
                        className="group block w-full text-left rounded-2xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--wall)]"
                      >
                        <div className="relative rounded-2xl overflow-hidden bg-[var(--surface)] transition-transform duration-200">
                          <PresetThumbnail
                            preset={preset}
                            fitMode="width"
                            className="transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                          />
                          {/* Crisp subtle hairline so ultra-light posters separate cleanly from the wall */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-[var(--ink)]/10"
                          />
                          {/* Pinterest-style hover scrim + Open pill */}
                          <div
                            className={`pointer-events-none hidden sm:flex absolute inset-0 flex-col justify-between bg-black/0 transition-colors duration-200 group-hover:bg-black/20 group-focus-visible:bg-black/20 ${
                              isWideBanner ? 'p-1.5' : 'p-2.5'
                            }`}
                          >
                            <div className="flex justify-end opacity-0 -translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0">
                              <span className={`inline-flex items-center gap-1 rounded-full bg-white text-[#111111] font-semibold shadow-md whitespace-nowrap ${
                                isWideBanner ? 'px-2.5 py-0.5 text-[10px]' : 'px-3 py-1 text-[11px]'
                              }`}>
                                Open
                                <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>

                            <div className={`bg-gradient-to-t from-black/85 via-black/45 to-transparent opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 ${
                              isWideBanner
                                ? '-mx-1.5 -mb-1.5 px-2 pb-1.5 pt-4'
                                : '-mx-2.5 -mb-2.5 px-2.5 pb-2.5 pt-8'
                            }`}>
                              <h2 className="text-[12px] font-semibold leading-tight text-white truncate">
                                {preset.title}
                              </h2>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-white/85 min-w-0">
                                <span className="truncate">{categoryLabel}</span>
                                <span className="shrink-0 px-1.5 py-px text-[9px] font-medium tabular-nums rounded-full bg-white/20 backdrop-blur-sm text-white">
                                  {ratioLabel}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        {/* Subtle mobile-only caption beneath artwork for clean touch scanning */}
                        <div className="sm:hidden px-1 pt-1 flex items-center justify-between gap-1.5 min-w-0">
                          <span className="text-[11px] font-medium leading-tight text-[var(--ink)] truncate">
                            {preset.title}
                          </span>
                          <span className="shrink-0 text-[10px] font-medium tabular-nums text-[var(--muted)]">
                            {ratioLabel}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
