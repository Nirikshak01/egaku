import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type { CanvasFormat } from '../engine/types';
import {
  buildSearchQueryCandidates,
  compactImageSearchQuery,
  inferWallhavenCategories,
  isSafeImageUrl,
  searchOpenverseImages,
  searchUnsplashImages,
  searchWallhavenImages,
  searchWikimediaImages,
  type PublicAssetItem,
} from '../services/publicAssets';
import { saveAssetBlob } from '../services/storage';

type ImageTab = 'wallhaven' | 'unsplash' | 'openverse' | 'wikimedia' | 'upload' | 'url';

const TABS: Array<{ id: ImageTab; label: string }> = [
  { id: 'wallhaven', label: 'Wallhaven' },
  { id: 'unsplash', label: 'Unsplash' },
  { id: 'openverse', label: 'Openverse' },
  { id: 'wikimedia', label: 'Wikimedia' },
  { id: 'upload', label: 'Upload' },
  { id: 'url', label: 'URL' },
];

export interface ImageDrawerProps {
  open: boolean;
  onClose: () => void;
  targetLabel?: string;
  format: CanvasFormat;
  initialQuery?: string;
  onApplyImage: (value: string, sourceLabel: string) => void;
  onOpenSettings?: () => void;
}

export const ImageDrawer: React.FC<ImageDrawerProps> = ({
  open,
  onClose,
  targetLabel,
  format,
  initialQuery = '',
  onApplyImage,
  onOpenSettings,
}) => {
  const [tab, setTab] = useState<ImageTab>('wallhaven');
  const [query, setQuery] = useState(() => compactImageSearchQuery(initialQuery));
  const [items, setItems] = useState<PublicAssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState('');
  const [broadenedFrom, setBroadenedFrom] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [urlValue, setUrlValue] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const requestSeqRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const orientation: 'portrait' | 'landscape' | 'square' =
    format === 'thumb-16x9' || format === 'banner-3x1'
      ? 'landscape'
      : format === 'square-1x1' || format === 'logo-1x1'
      ? 'square'
      : 'portrait';

  const runSearch = useCallback(
    async (activeTab: ImageTab, rawQuery: string) => {
      if (activeTab === 'upload' || activeTab === 'url') return;
      const seq = ++requestSeqRef.current;
      setLoading(true);
      setError(null);
      setBroadenedFrom(null);
      try {
        const trimmed = rawQuery.trim();
        const fallback = activeTab === 'wallhaven' ? 'anime illustration' : 'architecture';
        const candidates = trimmed ? buildSearchQueryCandidates(trimmed) : [fallback];
        const execute = async (term: string): Promise<PublicAssetItem[]> => {
          if (activeTab === 'wallhaven') {
            return searchWallhavenImages(term, {
              orientation,
              categories: inferWallhavenCategories(term, 'wallhaven'),
            });
          }
          if (activeTab === 'unsplash') {
            return searchUnsplashImages(term, { orientation, perPage: 12 });
          }
          if (activeTab === 'openverse') {
            return searchOpenverseImages(term, 12);
          }
          return searchWikimediaImages(term, 12);
        };

        const primaryTerm = candidates[0] || trimmed || fallback;
        let usedTerm = primaryTerm;
        let result = await execute(primaryTerm);
        if (result.length === 0 && candidates.length > 1) {
          const nextTerm = candidates[1];
          const retryResult = await execute(nextTerm);
          if (retryResult.length > 0) {
            result = retryResult;
            usedTerm = nextTerm;
          }
        }
        if (seq !== requestSeqRef.current) return;
        setItems(result);
        setSearchedQuery(usedTerm);
        if (trimmed && usedTerm.toLowerCase() !== trimmed.toLowerCase()) {
          setBroadenedFrom(trimmed);
        }
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setItems([]);
        setError(err instanceof Error ? err.message : 'Image search failed.');
      } finally {
        if (seq === requestSeqRef.current) setLoading(false);
      }
    },
    [orientation]
  );

  // Debounced search whenever tab/query changes (and on open)
  useEffect(() => {
    if (!open) return;
    if (tab === 'upload' || tab === 'url') {
      setLoading(false);
      setError(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void runSearch(tab, query);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [open, tab, query, runSearch]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleUploadFile = async (file: File | null | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Only image files can be uploaded.');
      return;
    }
    if (file.size > 18 * 1024 * 1024) {
      setUploadError('Image is larger than the 18 MB upload limit.');
      return;
    }
    setUploading(true);
    try {
      const saved = await saveAssetBlob(file, file.name || 'upload');
      onApplyImage(saved.ref, file.name || 'Uploaded image');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleApplyUrl = () => {
    const clean = urlValue.trim();
    if (!isSafeImageUrl(clean)) {
      setUrlError('Enter a valid https:// image URL.');
      return;
    }
    setUrlError(null);
    onApplyImage(clean, 'Direct URL');
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Replace image"
      data-testid="image-drawer"
    >
      <button
        type="button"
        aria-label="Close image drawer"
        onClick={onClose}
        className="absolute inset-0 bg-[var(--overlay)] cursor-default"
      />
      <aside className="relative z-10 w-full sm:w-[420px] max-w-full h-full bg-[var(--surface)] border-l border-[var(--line)] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--line)] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[var(--ink)]">Replace image</h2>
            <p className="text-[11px] text-[var(--muted)] truncate">
              {targetLabel ? `Target: ${targetLabel}` : 'Choose an image source'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-2 py-1.5 border-b border-[var(--line)] flex items-center gap-0.5 overflow-x-auto shrink-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setError(null);
              }}
              className={`px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-[var(--accent)] text-[var(--ink)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search / Upload / URL controls */}
        {tab !== 'upload' && tab !== 'url' ? (
          <div className="px-3 py-2.5 border-b border-[var(--line)] shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runSearch(tab, query);
              }}
              className="flex items-center gap-1.5"
            >
              <div className="flex-1 min-w-0 relative">
                <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    tab === 'wallhaven'
                      ? 'anime illustration, cyberpunk city...'
                      : 'architecture, portrait, still life...'
                  }
                  className="w-full pl-7 pr-2 py-1.5 text-xs bg-[var(--wall)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                Search
              </button>
            </form>
            <p className="mt-1.5 text-[10px] text-[var(--muted)] leading-relaxed">
              {tab === 'wallhaven'
                ? 'SFW results only (purity 100). Tip: use 1–2 short keywords like “silhouette portrait” or “tokyo street”. Searches run from your IP via r.jina.ai (20/min).'
                : tab === 'unsplash'
                ? 'Unsplash photography. Uses your free Access Key from API keys → Image sources; skipped when no key is set.'
                : tab === 'openverse'
                ? 'Openly licensed images from Openverse. Credit links are shown on each result.'
                : 'Public-domain and freely licensed media from Wikimedia Commons.'}
            </p>
            {broadenedFrom && items.length > 0 ? (
              <p className="mt-1 text-[10px] text-[var(--accent)]">
                Showing results for short keyword “{searchedQuery}”.
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          {tab === 'upload' ? (
            <div className="p-4 space-y-3">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleUploadFile(e.dataTransfer.files?.[0]);
                }}
                className="border-2 border-dashed border-[var(--wall-strong)] hover:border-[var(--ink)] p-6 text-center transition-colors"
              >
                <Upload className="w-6 h-6 mx-auto text-[var(--muted)] mb-2" />
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Drop an image here or choose a file
                </p>
                <p className="text-[11px] text-[var(--muted)] mt-1">
                  Stored locally in your browser as <code>asset:&lt;id&gt;</code>. Max 18 MB.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    void handleUploadFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 px-3 py-1.5 text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
                >
                  {uploading ? 'Saving image...' : 'Choose image'}
                </button>
              </div>
              {uploadError ? (
                <p className="text-xs text-[var(--danger-ink)] bg-[var(--danger-bg)] border border-[var(--danger)]/30 px-3 py-2">
                  {uploadError}
                </p>
              ) : null}
              <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                To move uploaded images to another device, export the design as{' '}
                <code>.egaku.json</code> from the Export menu. Uploaded assets are embedded in that
                file.
              </p>
            </div>
          ) : null}

          {tab === 'url' ? (
            <div className="p-4 space-y-3">
              <label className="block text-[11px] font-semibold text-[var(--ink)]">
                Image URL
                <input
                  type="url"
                  value={urlValue}
                  onChange={(e) => setUrlValue(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  className="mt-1 w-full px-2.5 py-1.5 text-xs bg-[var(--wall)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
              {urlError ? (
                <p className="text-xs text-[var(--danger-ink)] bg-[var(--danger-bg)] border border-[var(--danger)]/30 px-3 py-2">
                  {urlError}
                </p>
              ) : null}
              <button
                type="button"
                onClick={handleApplyUrl}
                className="px-3 py-1.5 text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                Use image URL
              </button>
              <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                The URL is written directly into your OpenUI Lang code. Only https:// URLs are
                accepted.
              </p>
            </div>
          ) : null}

          {tab !== 'upload' && tab !== 'url' ? (
            <div className="p-3">
              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Searching {TABS.find((t) => t.id === tab)?.label}...</span>
                </div>
              ) : error ? (
                <div className="p-3 text-xs text-[var(--danger-ink)] bg-[var(--danger-bg)] border border-[var(--danger)]/30 space-y-2">
                  <p>{error}</p>
                  {tab === 'unsplash' && error.toLowerCase().includes('access key') && onOpenSettings ? (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="px-2.5 py-1.5 text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] cursor-pointer"
                    >
                      Open image source settings
                    </button>
                  ) : null}
                </div>
              ) : items.length === 0 ? (
                <div className="py-10 text-center text-xs text-[var(--muted)]">
                  <ImageIcon className="w-5 h-5 mx-auto mb-2 opacity-60" />
                  No images found{searchedQuery ? ` for “${searchedQuery}”` : ''}.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="group border border-[var(--line)] hover:border-[var(--ink)] bg-[var(--wall)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => onApplyImage(item.url, item.attribution ?? item.source)}
                        className="block w-full aspect-square overflow-hidden cursor-pointer"
                        title={`Use image: ${item.title}`}
                      >
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                        />
                      </button>
                      <div className="px-1.5 py-1 bg-[var(--surface)]">
                        <div className="text-[10px] font-medium text-[var(--ink)] truncate">
                          {item.title}
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9px] text-[var(--muted)]">
                            {item.source}
                          </span>
                          {item.sourceUrl ? (
                            <a
                              href={item.sourceUrl}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="text-[var(--accent)] hover:underline inline-flex items-center gap-0.5 text-[9px]"
                              title="Open source page"
                            >
                              credit <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
};
