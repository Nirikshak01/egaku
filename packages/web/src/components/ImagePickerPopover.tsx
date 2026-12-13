import React, { useRef, useState } from 'react';
import { searchOpenImages, type OpenImageResult } from '../utils/openAssets';

interface ImagePickerPopoverProps {
  open: boolean;
  onClose: () => void;
  onUploadFile: (file: File) => void;
  onInsertUrl: (url: string, label?: string) => void;
}

type TabMode = 'upload' | 'url' | 'search';

export const ImagePickerPopover: React.FC<ImagePickerPopoverProps> = ({
  open,
  onClose,
  onUploadFile,
  onInsertUrl,
}) => {
  const [tab, setTab] = useState<TabMode>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<OpenImageResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setSearchError(null);
    const items = await searchOpenImages(q);
    setSearching(false);
    setResults(items);
    if (items.length === 0) {
      setSearchError('No images found. Try broader keywords or paste a direct URL.');
    }
  };

  const handleInsertUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    onInsertUrl(trimmed, 'Web Image');
    setUrlInput('');
    onClose();
  };

  return (
    <div
      className="absolute top-12 left-3 z-40 w-[340px] border rounded-sm shadow-xl p-3 text-xs font-mono"
      style={{
        backgroundColor: 'var(--panel)',
        borderColor: 'var(--border)',
        boxShadow: 'var(--dock-shadow)',
        color: 'var(--ink)',
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between pb-2 mb-2.5 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-1">
          {(['upload', 'url', 'search'] as TabMode[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="px-2 py-1 rounded-sm cursor-pointer transition-colors"
              style={{
                backgroundColor: tab === t ? 'var(--accent)' : 'var(--bg)',
                color: tab === t ? '#ffffff' : 'var(--muted)',
              }}
            >
              {t === 'upload' ? 'Upload PNG/SVG' : t === 'url' ? 'Paste URL' : 'Open Images'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-1.5 py-0.5 border rounded-sm cursor-pointer"
          style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
        >
          ✕
        </button>
      </div>

      {tab === 'upload' && (
        <div className="space-y-2.5">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadFile(file);
                onClose();
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full py-6 border-2 border-dashed rounded-sm cursor-pointer hover:opacity-80 flex flex-col items-center gap-1"
            style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
          >
            <span className="font-semibold" style={{ color: 'var(--accent)' }}>
              Choose Transparent PNG / JPG / SVG
            </span>
            <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
              Or drag &amp; drop anywhere on canvas
            </span>
          </button>
        </div>
      )}

      {tab === 'url' && (
        <form onSubmit={handleInsertUrl} className="space-y-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/cutout.png"
            className="w-full px-2.5 py-2 border rounded-sm bg-transparent outline-none text-xs"
            style={{ borderColor: 'var(--border)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
          />
          <button
            type="submit"
            disabled={!urlInput.trim()}
            className="w-full py-1.5 font-medium text-white rounded-sm cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            Insert Image URL →
          </button>
        </form>
      )}

      {tab === 'search' && (
        <div className="space-y-2.5">
          <form onSubmit={(e) => void handleSearch(e)} className="flex gap-1.5">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Openverse / Wikimedia..."
              className="flex-1 px-2 py-1.5 border rounded-sm bg-transparent outline-none text-xs"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
            />
            <button
              type="submit"
              disabled={searching || !query.trim()}
              className="px-3 py-1.5 text-white rounded-sm cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              {searching ? '…' : 'Go'}
            </button>
          </form>

          {searchError && (
            <div className="text-[11px]" style={{ color: 'var(--muted)' }}>
              {searchError}
            </div>
          )}

          {results.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onInsertUrl(item.url, item.title.slice(0, 24));
                    onClose();
                  }}
                  className="aspect-square border rounded-sm overflow-hidden relative group cursor-pointer"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                  title={`${item.title} (${item.source})`}
                >
                  <img
                    src={item.thumb}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
