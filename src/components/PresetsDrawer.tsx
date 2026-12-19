import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { PresetThumbnail } from './PresetThumbnail';
import {
  EGAKU_PRESETS,
  PRESET_CATEGORIES,
} from '../engine/presets';
import { FORMAT_SPECS, type CanvasFormat, type PresetCategory } from '../engine/types';

export const CATEGORY_SHORT_LABELS: Record<PresetCategory, string> = {
  cinema: 'Cinema',
  anime: 'Anime',
  streetwear: 'Streetwear',
  kinetic: 'Kinetic',
  editorial: 'Editorial',
  vinyl: 'Vinyl',
  glass: 'Glass',
  product: 'Product',
  banner: 'Banners',
  brand: 'Brand',
};

export type FormatRatioFilter = 'all' | '2:3' | '4:5' | '16:9' | '3:1' | '1:1' | '9:16';

export const FORMAT_RATIO_OPTIONS: Array<{ value: FormatRatioFilter; label: string }> = [
  { value: 'all', label: 'All formats' },
  { value: '2:3', label: '2:3 poster' },
  { value: '4:5', label: '4:5 portrait' },
  { value: '16:9', label: '16:9 thumbnail' },
  { value: '3:1', label: '3:1 banner' },
  { value: '1:1', label: '1:1 square & logo' },
  { value: '9:16', label: '9:16 story' },
];

export function compactFormatRatio(format: CanvasFormat, fallbackLabel?: string): string {
  switch (format) {
    case 'poster-2x3':
      return '2:3';
    case 'poster-4x5':
      return '4:5';
    case 'thumb-16x9':
      return '16:9';
    case 'banner-3x1':
      return '3:1';
    case 'square-1x1':
    case 'logo-1x1':
      return '1:1';
    case 'story-9x16':
      return '9:16';
    default:
      return fallbackLabel ?? format;
  }
}

export function matchesFormatRatio(format: CanvasFormat, ratio: FormatRatioFilter): boolean {
  if (ratio === 'all') return true;
  if (ratio === '1:1') return format === 'square-1x1' || format === 'logo-1x1';
  if (ratio === '2:3') return format === 'poster-2x3';
  if (ratio === '4:5') return format === 'poster-4x5';
  if (ratio === '16:9') return format === 'thumb-16x9';
  if (ratio === '3:1') return format === 'banner-3x1';
  if (ratio === '9:16') return format === 'story-9x16';
  return true;
}

interface PresetsDrawerProps {
  isOpen: boolean;
  activePresetId: string;
  onSelectPreset: (presetId: string) => void;
  onClose: () => void;
}

export const PresetsDrawer: React.FC<PresetsDrawerProps> = ({
  isOpen,
  activePresetId,
  onSelectPreset,
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | PresetCategory>('all');
  const [formatFilter, setFormatFilter] = useState<FormatRatioFilter>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: EGAKU_PRESETS.length };
    for (const preset of EGAKU_PRESETS) {
      counts[preset.category] = (counts[preset.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EGAKU_PRESETS.filter((preset) => {
      if (activeCategory !== 'all' && preset.category !== activeCategory) return false;
      if (!matchesFormatRatio(preset.format, formatFilter)) return false;
      if (!q) return true;
      const spec = FORMAT_SPECS[preset.format];
      return (
        preset.title.toLowerCase().includes(q) ||
        preset.description.toLowerCase().includes(q) ||
        preset.category.toLowerCase().includes(q) ||
        (preset.styleTag ?? '').toLowerCase().includes(q) ||
        spec.label.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, formatFilter, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="presets-modal-title"
        className="w-full max-w-6xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-lg shadow-lg flex flex-col max-h-[88vh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--line)] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="presets-modal-title"
              className="font-studio-heading text-base font-bold tracking-tight"
            >
              Studio presets ({EGAKU_PRESETS.length})
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Filter by category, ratio, or keyword to load into the artboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close presets"
            className="p-1.5 text-[var(--muted)] hover:text-[var(--ink)] rounded-md border border-transparent hover:border-[var(--line)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Format Dropdown + Category Pills */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-[var(--line)] bg-[var(--surface)] space-y-2 shrink-0">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search presets, styles, or formats…"
                aria-label="Search studio presets"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[var(--wall)] border border-[var(--line)] rounded-lg text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value as FormatRatioFilter)}
              aria-label="Filter presets by format ratio"
              className="px-3 py-1.5 text-xs bg-[var(--wall)] border border-[var(--line)] rounded-lg text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] cursor-pointer shrink-0"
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
            aria-label="Filter presets by category"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 -mx-1 px-1"
          >
            <button
              type="button"
              aria-pressed={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                  : 'bg-[var(--wall)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)] hover:border-[var(--muted)]'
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
                  aria-pressed={active}
                  onClick={() => setActiveCategory(category)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                      : 'bg-[var(--wall)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)] hover:border-[var(--muted)]'
                  }`}
                >
                  {CATEGORY_SHORT_LABELS[category]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dense Lazy-mounted Grid */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 min-h-0 bg-[var(--wall)]">
          {filteredPresets.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-[var(--ink)]">
                No presets match your filters.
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
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
              {filteredPresets.map((preset) => {
                const spec = FORMAT_SPECS[preset.format];
                const isActive = preset.id === activePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset.id);
                      onClose();
                    }}
                    aria-pressed={isActive}
                    className={`group text-left border rounded-lg overflow-hidden transition-colors cursor-pointer flex flex-col bg-[var(--surface)] min-w-0 ${
                      isActive
                        ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                        : 'border-[var(--line)] hover:border-[var(--ink)]/50'
                    }`}
                  >
                    <div className="relative aspect-[4/5] p-1.5 sm:p-2 bg-[var(--wall)] border-b border-[var(--line)] flex items-center justify-center overflow-hidden">
                      <PresetThumbnail preset={preset} fitMode="contain" />
                    </div>
                    <div className="p-2.5 sm:p-3 flex flex-col gap-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="text-xs sm:text-[13px] font-semibold text-[var(--ink)] leading-tight truncate">
                          {preset.title}
                        </div>
                        <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-medium tabular-nums rounded bg-[var(--wall)] border border-[var(--line)] text-[var(--muted)]">
                          {compactFormatRatio(preset.format, spec.label)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--muted)] min-w-0">
                        <span className="truncate">{CATEGORY_SHORT_LABELS[preset.category]}</span>
                        <span className="shrink-0 font-medium text-[var(--ink)] group-hover:text-[var(--accent)] inline-flex items-center gap-0.5">
                          {isActive ? 'Loaded' : 'Open'}
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
