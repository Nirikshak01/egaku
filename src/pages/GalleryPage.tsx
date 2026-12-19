import React, { useMemo, useState } from 'react';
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

export const GalleryPage: React.FC<GalleryPageProps> = ({
  onNavigate,
  onOpenPresetInStudio,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | PresetCategory>('all');
  const [formatFilter, setFormatFilter] = useState<FormatRatioFilter>('all');
  const [query, setQuery] = useState('');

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

  return (
    <div className="min-h-screen bg-[var(--wall)] text-[var(--ink)] flex flex-col">
      {/* Soft top backdrop veil so scrolling card text never clashes with the floating navbar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 inset-x-0 h-20 z-30 bg-gradient-to-b from-[var(--wall)] via-[var(--wall)]/90 to-transparent"
      />
      <EditorialNavbar currentRoute="/gallery" onNavigate={onNavigate} />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 pt-24 pb-12 sm:pt-28 sm:pb-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-[640px]">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              A gallery you can open and edit.
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              {EGAKU_PRESETS.length} live OpenUI Lang compositions across {PRESET_CATEGORIES.length}{' '}
              categories and 7 formats.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/studio')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer self-start md:self-auto shrink-0"
          >
            <span>Open blank studio</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Format Filter + 10 Category Pills */}
        <div className="space-y-2.5 mb-6">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${EGAKU_PRESETS.length} presets by title, style, or format…`}
                aria-label="Search preset gallery"
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-[var(--surface)] border border-[var(--line)] rounded-lg text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as FormatRatioFilter)}
              aria-label="Filter gallery by format ratio"
              className="px-3 py-2 text-xs sm:text-sm bg-[var(--surface)] border border-[var(--line)] rounded-lg text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer shrink-0"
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
            className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible"
          >
            <button
              type="button"
              data-testid="gallery-filter-all"
              aria-pressed={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`px-2.5 py-1 text-xs font-medium border rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                  : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)] hover:border-[var(--muted)]'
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
                  className={`px-2.5 py-1 text-xs font-medium border rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                      : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)] hover:border-[var(--muted)]'
                  }`}
                >
                  {CATEGORY_SHORT_LABELS[category]}
                </button>
              );
            })}
          </div>
        </div>

        {visibleGallery.length === 0 ? (
          <div className="py-14 text-center bg-[var(--surface)] border border-[var(--line)] rounded-lg space-y-2">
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
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {visibleGallery.map(({ preset, spec }) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`gallery-card-${preset.id}`}
                onClick={() => onOpenPresetInStudio(preset.id)}
                className="group text-left bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--ink)]/50 transition-colors rounded-lg overflow-hidden flex flex-col cursor-pointer min-w-0"
              >
                <div className="relative aspect-[4/5] p-1.5 sm:p-2 overflow-hidden bg-[var(--wall)] border-b border-[var(--line)] flex items-center justify-center">
                  <PresetThumbnail preset={preset} fitMode="contain" />
                </div>
                <div className="p-2.5 sm:p-3 flex flex-col gap-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <h2 className="text-xs sm:text-[13px] font-semibold leading-tight text-[var(--ink)] truncate">
                      {preset.title}
                    </h2>
                    <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-medium tabular-nums rounded bg-[var(--wall)] border border-[var(--line)] text-[var(--muted)]">
                      {compactFormatRatio(preset.format, spec.label)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--muted)] min-w-0">
                    <span className="truncate">{CATEGORY_SHORT_LABELS[preset.category]}</span>
                    <span className="shrink-0 font-medium text-[var(--ink)] group-hover:text-[var(--accent)] inline-flex items-center gap-0.5">
                      Open
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
