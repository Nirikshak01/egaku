import React, { useState } from 'react';
import { Icon } from '@iconify/react';
import { Check, Compass, ExternalLink, Loader2, Plus, Search } from 'lucide-react';
import type { MonidResearchBundle } from '../services/monid';
import {
  searchIconifyIcons,
  searchPublicVisualAssets,
  type IconSearchItem,
  type PublicAssetItem,
} from '../services/publicAssets';

export interface MonidTracePanelProps {
  brandUrl: string;
  onChangeBrandUrl: (next: string) => void;
  monidEnabled: boolean;
  isResearching: boolean;
  onRunResearch: () => void;
  researchBundle: MonidResearchBundle | null;
  pinnedImageUrls: string[];
  onTogglePinImage: (url: string) => void;
  onInjectAsset: (value: string, kind: 'photo' | 'icon', label?: string) => void;
}

export const MonidTracePanel: React.FC<MonidTracePanelProps> = ({
  brandUrl,
  onChangeBrandUrl,
  monidEnabled,
  isResearching,
  onRunResearch,
  researchBundle,
  pinnedImageUrls,
  onTogglePinImage,
  onInjectAsset,
}) => {
  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <div className="p-3.5 border-b border-[var(--line)] bg-[var(--wall)] space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="studio-brand-url"
            className="text-[11px] font-semibold text-[var(--ink)]"
          >
            Brand / reference URL
          </label>
          <span className="text-[10px] text-[var(--muted)]">
            {monidEnabled ? 'Monid ready' : 'Optional'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            id="studio-brand-url"
            type="url"
            value={brandUrl}
            onChange={(e) => onChangeBrandUrl(e.target.value)}
            placeholder="https://example.com"
            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onRunResearch}
            disabled={isResearching}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] border border-[var(--ink)] hover:bg-[var(--accent-hover)] cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isResearching ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Compass className="w-3 h-3" />
            )}
            <span>Research</span>
          </button>
        </div>
      </div>

      <div className="p-3.5 space-y-3 flex-1 min-h-0 overflow-y-auto">
        {!researchBundle ? (
          <div className="text-xs text-[var(--muted)] leading-relaxed border border-dashed border-[var(--line)] p-3 bg-[var(--wall)]">
            Run <span className="font-semibold text-[var(--ink)]">Research</span> or enter a brand
            URL above to inspect live Monid brand extraction and visual references.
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
                        pinned
                          ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]'
                          : 'border-[var(--line)]'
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
                          {asset.attribution ?? asset.source}{' '}
                          <ExternalLink className="w-2.5 h-2.5 inline" />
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
    </div>
  );
};

export interface AssetSearchPanelProps {
  defaultQuery?: string;
  onInjectAsset: (value: string, kind: 'photo' | 'icon', label?: string) => void;
}

export const AssetSearchPanel: React.FC<AssetSearchPanelProps> = ({
  defaultQuery = '',
  onInjectAsset,
}) => {
  const [searchMode, setSearchMode] = useState<'photos' | 'icons'>('photos');
  const [assetQuery, setAssetQuery] = useState('');
  const [searchingAssets, setSearchingAssets] = useState(false);
  const [photoResults, setPhotoResults] = useState<PublicAssetItem[]>([]);
  const [iconResults, setIconResults] = useState<IconSearchItem[]>([]);
  const [searchNote, setSearchNote] = useState<string | null>(null);

  const handleAssetSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = assetQuery.trim() || defaultQuery.trim() || 'editorial architecture';
    setSearchingAssets(true);
    setSearchNote(null);
    try {
      if (searchMode === 'photos') {
        const { items, toolsUsed, resolvedQuery } = await searchPublicVisualAssets(q);
        setPhotoResults(items);
        setSearchNote(
          items.length > 0
            ? `${items.length} photos via ${toolsUsed.join(', ')}${
                resolvedQuery && resolvedQuery.toLowerCase() !== q.toLowerCase()
                  ? ` (“${resolvedQuery}”)`
                  : ''
              }`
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
    <div className="p-3.5 space-y-3 flex-1 min-h-0 overflow-y-auto">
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

      {searchNote ? <div className="text-[11px] text-[var(--muted)]">{searchNote}</div> : null}

      {searchMode === 'photos' ? (
        photoResults.length > 0 ? (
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
          <div className="text-xs text-[var(--muted)] leading-relaxed border border-dashed border-[var(--line)] p-3 bg-[var(--wall)]">
            Search photos or switch to <span className="font-semibold text-[var(--ink)]">Icons</span>{' '}
            to insert visuals straight onto your canvas.
          </div>
        )
      ) : iconResults.length > 0 ? (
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
      ) : (
        <div className="text-xs text-[var(--muted)] leading-relaxed border border-dashed border-[var(--line)] p-3 bg-[var(--wall)]">
          Enter a keyword above to browse crisp Iconify icons.
        </div>
      )}
    </div>
  );
};
