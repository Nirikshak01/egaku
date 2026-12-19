import React, { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import {
  Check,
  Compass,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Square,
  Wand2,
  X,
} from 'lucide-react';
import type {
  DesignControlsSet,
  LayoutOption,
  PaletteOption,
} from '../services/designControls';
import type { MonidResearchBundle } from '../services/monid';
import {
  searchIconifyIcons,
  searchPublicVisualAssets,
  type IconSearchItem,
  type PublicAssetItem,
} from '../services/publicAssets';

export interface StyleModifier {
  id: string;
  label: string;
  snippet: string;
}

export const QUICK_STYLE_MODIFIERS: StyleModifier[] = [
  {
    id: 'swiss-editorial',
    label: 'Swiss Editorial',
    snippet: 'Swiss Bauhaus grid, Anton condensed headline, hairline dividers, CMYK crop marks',
  },
  {
    id: 'manga-cinema',
    label: 'Manga Cinema',
    snippet: 'Tokyo noir crimson duotone, split cinema panels, vertical Japanese spine type',
  },
  {
    id: 'text-behind-subject',
    label: 'Text Behind Subject',
    snippet: 'LayeredStage text-behind-subject depth, bold stretched display type behind focal photo',
  },
  {
    id: 'grid-car-editorial',
    label: 'Automotive Grid',
    snippet: '4-column SplitPanels automotive poster, mono-contrast grade, technical chassis spec strip',
  },
  {
    id: 'food-promo-poster',
    label: 'Food Promo',
    snippet: 'Warm culinary editorial, KineticRepeat backdrop, arch-clipped dish photography, starburst promo sticker',
  },
  {
    id: 'hardware-mixed-media',
    label: 'Hardware Ad',
    snippet: 'Industrial product monograph, JetBrains Mono technical telemetry, high-contrast studio lighting',
  },
  {
    id: 'youtube-thumbnail',
    label: 'YouTube Thumbnail',
    snippet: 'High-contrast 16:9 YouTube thumbnail with bold display type, focal subject frame, and mono info strip',
  },
  {
    id: 'minimalist-logo-sheet',
    label: 'Minimalist Logo',
    snippet: 'BentoPoster brand identity sheet with LogoLockup variations, IconMark glyphs, blueprint grid',
  },
  {
    id: 'anime-neon-split',
    label: 'Anime Neon Split',
    snippet: 'Anime neon split poster, crimson-noir Wallhaven key art, vertical Japanese spine type, midnight screening metadata',
  },
  {
    id: 'anime-arch-cover',
    label: 'Anime Arch Cover',
    snippet: 'Anime art magazine cover with arch-clipped Wallhaven illustration, echo typography backdrop, ruby sticker callout',
  },
  {
    id: 'anime-bento-zine',
    label: 'Anime Bento Zine',
    snippet: 'Anime editorial zine with modular BentoPoster grid, real Wallhaven illustration, barcode colophon',
  },
  {
    id: 'manifesto-story-type',
    label: 'Manifesto Story',
    snippet: 'Vertical 9:16 kinetic typography manifesto story with repeated display bands and swiss grid counterweight',
  },
];

export interface DirectorSidebarProps {
  prompt: string;
  onChangePrompt: (next: string) => void;
  brandUrl: string;
  onChangeBrandUrl: (next: string) => void;
  mode: 'generate' | 'refine';
  onChangeMode: (next: 'generate' | 'refine') => void;
  isGenerating: boolean;
  isResearching: boolean;
  streamedChars: number;
  onGenerate: (e?: React.FormEvent) => void;
  onCancelStream: () => void;
  onRunResearch: () => void;
  monidEnabled: boolean;
  researchBundle: MonidResearchBundle | null;
  pinnedImageUrls: string[];
  onTogglePinImage: (url: string) => void;
  onInjectAsset: (value: string, kind: 'photo' | 'icon', label?: string) => void;
  designControls: DesignControlsSet | null;
  controlsBusy?: boolean;
  onApplyHeadline: (headline: string) => void;
  onApplyPalette: (palette: PaletteOption) => void;
  onApplyLayout: (layout: LayoutOption) => void;
  onCloseMobile?: () => void;
}

export const DirectorSidebar: React.FC<DirectorSidebarProps> = ({
  prompt,
  onChangePrompt,
  brandUrl,
  onChangeBrandUrl,
  mode,
  onChangeMode,
  isGenerating,
  isResearching,
  streamedChars,
  onGenerate,
  onCancelStream,
  onRunResearch,
  monidEnabled,
  researchBundle,
  pinnedImageUrls,
  onTogglePinImage,
  onInjectAsset,
  designControls,
  controlsBusy,
  onApplyHeadline,
  onApplyPalette,
  onApplyLayout,
  onCloseMobile,
}) => {
  const [drawerTab, setDrawerTab] = useState<'trace' | 'search'>('trace');
  const [selectedHeadline, setSelectedHeadline] = useState<string | null>(null);
  const [selectedPalette, setSelectedPalette] = useState<string | null>(null);
  const [selectedLayout, setSelectedLayout] = useState<string | null>(null);

  useEffect(() => {
    setSelectedHeadline(null);
    setSelectedPalette(null);
    setSelectedLayout(null);
  }, [designControls]);
  const [searchMode, setSearchMode] = useState<'photos' | 'icons'>('photos');
  const [assetQuery, setAssetQuery] = useState('');
  const [searchingAssets, setSearchingAssets] = useState(false);
  const [photoResults, setPhotoResults] = useState<PublicAssetItem[]>([]);
  const [iconResults, setIconResults] = useState<IconSearchItem[]>([]);
  const [searchNote, setSearchNote] = useState<string | null>(null);

  const handleApplyModifier = (mod: StyleModifier) => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      onChangePrompt(mod.snippet);
      return;
    }
    if (trimmed.toLowerCase().includes(mod.label.toLowerCase()) || trimmed.includes(mod.snippet)) {
      return;
    }
    onChangePrompt(`${trimmed}. Style: ${mod.snippet}`);
  };

  const handleAssetSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = assetQuery.trim() || prompt.trim() || 'editorial architecture';
    setSearchingAssets(true);
    setSearchNote(null);
    try {
      if (searchMode === 'photos') {
        const { items, toolsUsed } = await searchPublicVisualAssets(q);
        setPhotoResults(items);
        setSearchNote(
          items.length > 0
            ? `${items.length} photos via ${toolsUsed.join(', ')}`
            : 'No matching photos found.'
        );
      } else {
        const icons = await searchIconifyIcons(q, 24);
        setIconResults(icons);
        setSearchNote(
          icons.length > 0
            ? `${icons.length} icons via Iconify`
            : 'No matching icons found.'
        );
      }
    } catch {
      setSearchNote('Asset search unavailable right now.');
    } finally {
      setSearchingAssets(false);
    }
  };

  return (
    <aside
      aria-label="Creative director sidebar"
      className="w-full h-full bg-[var(--surface)] flex flex-col shrink-0 overflow-hidden"
    >
      {/* Sidebar Header */}
      <div className="px-4 py-2.5 border-b border-[var(--line)] flex items-center justify-between gap-2 shrink-0">
        <span className="font-studio-heading text-xs font-bold tracking-tight text-[var(--ink)]">
          Creative director
        </span>
        <div className="flex items-center gap-1">
          <div className="inline-flex border border-[var(--line)] bg-[var(--wall)]">
            <button
              type="button"
              onClick={() => onChangeMode('generate')}
              className={`px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                mode === 'generate'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              New
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('refine')}
              className={`px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                mode === 'refine'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Iterate
            </button>
          </div>
          {onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close creative director sidebar"
              className="lg:hidden p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Scrollable Director Content */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col divide-y divide-[var(--line)]">
        {/* Prompt Composer */}
        <form onSubmit={onGenerate} className="p-4 space-y-3">
          <div>
            <label
              htmlFor="studio-prompt-input"
              className="text-xs font-semibold text-[var(--ink)] block mb-1.5"
            >
              {mode === 'refine' ? 'Iteration instruction' : 'Art direction prompt'}
            </label>
            <textarea
              id="studio-prompt-input"
              rows={3}
              value={prompt}
              onChange={(e) => onChangePrompt(e.target.value)}
              placeholder={
                mode === 'refine'
                  ? 'e.g. Switch to crimson-noir duotone and emphasize the headline...'
                  : 'Describe a poster, thumbnail, banner, or brand sheet...'
              }
              className="w-full px-3 py-2 text-xs leading-relaxed bg-[var(--wall)] text-[var(--ink)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none resize-y"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="studio-brand-url"
                className="text-xs font-semibold text-[var(--ink)]"
              >
                Brand / reference URL
              </label>
              <span className="text-[11px] text-[var(--muted)]">
                {monidEnabled ? 'Monid ready' : 'Optional'}
              </span>
            </div>
            <input
              id="studio-brand-url"
              type="url"
              value={brandUrl}
              onChange={(e) => onChangeBrandUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full px-3 py-1.5 text-xs bg-[var(--wall)] text-[var(--ink)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {/* Quick style modifiers */}
          <div>
            <div className="text-[11px] font-semibold text-[var(--muted)] mb-1.5">
              Quick style modifiers
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_STYLE_MODIFIERS.map((mod) => {
                const isSelected = prompt.includes(mod.snippet);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleApplyModifier(mod)}
                    className={`px-2 py-1 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[var(--accent)]/12 text-[var(--ink)] border-[var(--accent)]'
                        : 'bg-[var(--wall)] text-[var(--ink)]/80 border-[var(--line)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {mod.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Generative Controls returned by the model after streaming */}
          {controlsBusy ? (
            <div
              data-testid="design-controls-loading"
              className="flex items-center gap-1.5 text-[11px] text-[var(--muted)]"
            >
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Generating OpenUI design controls…</span>
            </div>
          ) : null}
          {designControls ? (
            <div
              data-testid="design-controls-panel"
              className="border border-[var(--line)] bg-[var(--wall)] p-2.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--ink)]">
                  OpenUI controls
                </span>
                <span className="text-[10px] text-[var(--muted)]">tap to edit code</span>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-[var(--muted)] mb-1">
                  Headlines
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {designControls.headlines.map((headline, idx) => (
                    <button
                      key={`${headline}-${idx}`}
                      type="button"
                      data-testid={`control-headline-${idx}`}
                      onClick={() => {
                        setSelectedHeadline(headline);
                        onApplyHeadline(headline);
                      }}
                      className={`px-2 py-1 text-[11px] font-medium border cursor-pointer text-left transition-colors ${
                        selectedHeadline === headline
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--ink)]'
                          : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                      }`}
                    >
                      {headline}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-[var(--muted)] mb-1">
                  Palettes
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {designControls.palettes.map((palette, idx) => (
                    <button
                      key={`${palette.raw}-${idx}`}
                      type="button"
                      data-testid={`control-palette-${idx}`}
                      title={`${palette.bg} / ${palette.ink} / ${palette.accent}`}
                      aria-label={`Apply palette ${palette.bg}, ${palette.ink}, ${palette.accent}`}
                      onClick={() => {
                        setSelectedPalette(palette.raw);
                        onApplyPalette(palette);
                      }}
                      className={`inline-flex items-center gap-1 p-1 border cursor-pointer transition-colors ${
                        selectedPalette === palette.raw
                          ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]'
                          : 'border-[var(--line)] hover:border-[var(--ink)]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 inline-block border border-black/10"
                        style={{ backgroundColor: palette.bg }}
                      />
                      <span
                        className="w-4 h-4 inline-block border border-black/10 -ml-2"
                        style={{ backgroundColor: palette.accent }}
                      />
                      <span className="text-[9px] text-[var(--muted)]">
                        {palette.bg}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-[var(--muted)] mb-1">
                  Layout variants
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {designControls.layouts.map((layout, idx) => (
                    <button
                      key={`${layout.raw}-${idx}`}
                      type="button"
                      data-testid={`control-layout-${idx}`}
                      onClick={() => {
                        setSelectedLayout(layout.raw);
                        onApplyLayout(layout);
                      }}
                      className={`px-2 py-1 text-[11px] font-medium border cursor-pointer transition-colors ${
                        selectedLayout === layout.raw
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--ink)]'
                          : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                      }`}
                    >
                      {layout.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {/* Generate / Iterate + Cancel Stream */}
          <div className="pt-1 flex items-center gap-2">
            <button
              type="submit"
              disabled={isGenerating}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] border border-[var(--ink)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="tabular-nums">
                    Streaming ({streamedChars} chars)
                  </span>
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>{mode === 'refine' ? 'Iterate Design' : 'Generate Design'}</span>
                </>
              )}
            </button>

            {isGenerating ? (
              <button
                type="button"
                onClick={onCancelStream}
                aria-label="Cancel Stream"
                className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold bg-[var(--danger)] text-[var(--surface)] border border-[var(--danger)] hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Cancel</span>
              </button>
            ) : null}
          </div>
        </form>

        {/* Monid & Asset Drawer */}
        <div className="flex-1 flex flex-col min-h-[260px]">
          <div className="px-4 pt-2 border-b border-[var(--line)] flex items-center justify-between gap-2 bg-[var(--wall)]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerTab('trace')}
                className={`pb-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  drawerTab === 'trace'
                    ? 'border-[var(--ink)] text-[var(--ink)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                Monid trace
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('search')}
                className={`pb-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  drawerTab === 'search'
                    ? 'border-[var(--ink)] text-[var(--ink)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                Asset search
              </button>
            </div>

            {drawerTab === 'trace' ? (
              <button
                type="button"
                onClick={onRunResearch}
                disabled={isResearching}
                className="mb-1.5 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--ink)] cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {isResearching ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Compass className="w-3 h-3" />
                )}
                <span>Research</span>
              </button>
            ) : null}
          </div>

          {drawerTab === 'trace' ? (
            <div className="p-4 space-y-3 flex-1 overflow-y-auto">
              {!researchBundle ? (
                <div className="text-xs text-[var(--muted)] leading-relaxed border border-dashed border-[var(--line)] p-3 bg-[var(--wall)]">
                  Run <span className="font-semibold text-[var(--ink)]">research</span> or enter a brand
                  URL to inspect live Monid brand extraction and visual references.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--muted)] tabular-nums">
                    <span className="font-semibold text-[var(--ink)]">
                      {researchBundle.source === 'monid' ? 'Monid trace' : 'Public fallback'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{researchBundle.toolsUsed.join(', ') || 'none'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{researchBundle.durationMs} ms</span>
                    {typeof researchBundle.totalSpendUsd === 'number' ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          ${researchBundle.totalSpendUsd.toFixed(2)} / $
                          {(researchBundle.spendCapUsd ?? 0).toFixed(2)} cap
                        </span>
                      </>
                    ) : null}
                  </div>

                  {researchBundle.statusNote ? (
                    <p className="text-[11px] text-[var(--muted)]">{researchBundle.statusNote}</p>
                  ) : null}

                  {researchBundle.trace && researchBundle.trace.length > 0 ? (
                    <div
                      data-testid="monid-trace-steps"
                      className="border border-[var(--line)] divide-y divide-[var(--line)] bg-[var(--surface)]"
                    >
                      {researchBundle.trace.map((step) => (
                        <div key={step.id} className="p-2 space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-[10px] tabular-nums">
                            <span className="tracking-wide font-semibold text-[var(--ink)]">
                              {step.phase}
                              {step.status !== 'ok' ? ` · ${step.status}` : ''}
                            </span>
                            <span className="flex items-center gap-1.5 text-[var(--muted)] shrink-0">
                              <span>
                                {step.priceUsd > 0
                                  ? `$${step.priceUsd.toFixed(2)}${step.priceEstimated ? ' est.' : ''}`
                                  : '$0.00'}
                              </span>
                              <span>·</span>
                              <span>{step.durationMs} ms</span>
                            </span>
                          </div>
                          <div
                            className="text-[10px] text-[var(--muted)] truncate"
                            title={step.tool}
                          >
                            {step.tool}
                          </div>
                          <div
                            className={`text-[11px] leading-snug ${
                              step.status === 'error'
                                ? 'text-[var(--danger-ink)]'
                                : step.status === 'skipped'
                                ? 'text-[var(--warning-ink)]'
                                : 'text-[var(--ink)]'
                            }`}
                          >
                            {step.result}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {researchBundle.brandInfo.name || researchBundle.brandInfo.tagline ? (
                    <div className="p-2.5 bg-[var(--wall)] border border-[var(--line)] space-y-1">
                      {researchBundle.brandInfo.name ? (
                        <div className="text-xs font-semibold text-[var(--ink)]">
                          {researchBundle.brandInfo.name}
                        </div>
                      ) : null}
                      {researchBundle.brandInfo.tagline ? (
                        <div className="text-[11px] text-[var(--muted)] leading-snug">
                          {researchBundle.brandInfo.tagline}
                        </div>
                      ) : null}
                      {researchBundle.paletteHints.length > 0 ? (
                        <div className="flex items-center gap-1.5 pt-1">
                          {researchBundle.paletteHints.slice(0, 6).map((hex) => (
                            <span
                              key={hex}
                              title={hex}
                              className="w-4 h-4 border border-[var(--ink)]/20 inline-block"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {researchBundle.assets.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2">
                      {researchBundle.assets.map((asset) => {
                        const pinned = pinnedImageUrls.includes(asset.url);
                        return (
                          <div
                            key={asset.id}
                            className={`relative border overflow-hidden bg-[var(--wall)] ${
                              pinned ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]' : 'border-[var(--line)]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onTogglePinImage(asset.url)}
                              aria-pressed={pinned}
                              aria-label={
                                pinned
                                  ? `Unpin reference: ${asset.title}`
                                  : `Pin reference: ${asset.title}`
                              }
                              className="w-full aspect-4/3 block cursor-pointer"
                            >
                              <img
                                src={asset.thumbnailUrl}
                                alt={asset.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </button>
                            <div className="p-1 flex items-center justify-between gap-1 bg-[var(--surface)] border-t border-[var(--line)]">
                              <button
                                type="button"
                                onClick={() => onInjectAsset(asset.url, 'photo', asset.title)}
                                className="text-[10px] font-semibold text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer truncate"
                              >
                                + Use
                              </button>
                              {pinned ? (
                                <Check className="w-3 h-3 text-[var(--ink)] shrink-0" />
                              ) : null}
                            </div>
                            {asset.sourceUrl ? (
                              <a
                                href={asset.sourceUrl}
                                target="_blank"
                                rel="noreferrer noopener"
                                title={`Credit: ${asset.attribution ?? asset.source} — ${asset.sourceUrl}`}
                                className="block px-1 pb-1 text-[9px] text-[var(--muted)] hover:text-[var(--ink)] truncate bg-[var(--surface)]"
                              >
                                {asset.attribution ?? asset.source} <ExternalLink className="w-2.5 h-2.5 inline" />
                              </a>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          ) : (
            <div className="p-4 space-y-3 flex-1 overflow-y-auto">
              <form onSubmit={handleAssetSearch} className="space-y-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSearchMode('photos')}
                    className={`flex-1 py-1 text-[11px] font-medium border cursor-pointer ${
                      searchMode === 'photos'
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--ink)]'
                        : 'bg-[var(--wall)] text-[var(--muted)] border-[var(--line)]'
                    }`}
                  >
                    Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchMode('icons')}
                    className={`flex-1 py-1 text-[11px] font-medium border cursor-pointer ${
                      searchMode === 'icons'
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--ink)]'
                        : 'bg-[var(--wall)] text-[var(--muted)] border-[var(--line)]'
                    }`}
                  >
                    Icons (Iconify)
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="search"
                    aria-label="Search public assets"
                    value={assetQuery}
                    onChange={(e) => setAssetQuery(e.target.value)}
                    placeholder={
                      searchMode === 'photos'
                        ? 'Search Wallhaven / Unsplash / Openverse / Wikimedia...'
                        : 'Search Iconify glyphs...'
                    }
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-[var(--wall)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={searchingAssets}
                    aria-label="Run asset search"
                    className="px-2.5 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-contrast)] border border-[var(--ink)] hover:bg-[var(--accent-hover)] cursor-pointer disabled:opacity-50"
                  >
                    {searchingAssets ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </form>

              {searchNote ? (
                <div className="text-[11px] text-[var(--muted)]">{searchNote}</div>
              ) : null}

              {searchMode === 'photos' ? (
                <div className="grid grid-cols-2 gap-2">
                  {photoResults.map((item) => (
                    <div
                      key={item.id}
                      className="group border border-[var(--line)] hover:border-[var(--ink)] bg-[var(--surface)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => onInjectAsset(item.url, 'photo', item.title)}
                        title={`Insert & copy: ${item.title}`}
                        className="block w-full text-left cursor-pointer"
                      >
                        <div className="aspect-4/3 bg-[var(--wall)] overflow-hidden relative">
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1 right-1 bg-[var(--ink)]/85 text-[var(--surface)] px-1.5 py-0.5 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-0.5">
                            <Plus className="w-2.5 h-2.5" />
                            Use
                          </span>
                        </div>
                        <div className="px-1.5 py-1 text-[10px] text-[var(--muted)] truncate">
                          {item.title}
                        </div>
                      </button>
                      {item.sourceUrl ? (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          title={`Credit: ${item.attribution ?? item.source} — ${item.sourceUrl}`}
                          className="flex items-center gap-1 px-1.5 pb-1 text-[9px] text-[var(--muted)] hover:text-[var(--ink)] truncate"
                        >
                          <span className="truncate">{item.attribution ?? item.source}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      ) : (
                        <div className="px-1.5 pb-1 text-[9px] text-[var(--muted)] truncate">
                          {item.source}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1.5">
                  {iconResults.map((ico) => (
                    <button
                      key={ico.id}
                      type="button"
                      onClick={() => onInjectAsset(ico.id, 'icon', ico.id)}
                      title={`Insert & copy ${ico.id}`}
                      className="p-2 border border-[var(--line)] hover:border-[var(--ink)] bg-[var(--surface)] flex flex-col items-center justify-center gap-1 cursor-pointer"
                    >
                      <Icon icon={ico.id} className="w-5 h-5 text-[var(--ink)]" />
                      <span className="text-[9px] text-[var(--muted)] truncate w-full text-center">
                        {ico.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
