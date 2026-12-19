import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FileUp,
  FolderOpen,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteSavedDesign,
  listSavedDesigns,
  type SavedDesign,
} from '../services/storage';

export interface MyDesignsModalProps {
  open: boolean;
  onClose: () => void;
  currentDesignId: string;
  currentTitle: string;
  onRenameCurrent: (title: string) => void;
  onOpenDesign: (design: SavedDesign) => void;
  onNewDesign: () => void;
  onImportBundleText: (jsonText: string) => Promise<void>;
  onNotify?: (message: string) => void;
}

function formatTimestamp(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString();
  }
}

export const MyDesignsModal: React.FC<MyDesignsModalProps> = ({
  open,
  onClose,
  currentDesignId,
  currentTitle,
  onRenameCurrent,
  onOpenDesign,
  onNewDesign,
  onImportBundleText,
  onNotify,
}) => {
  const [designs, setDesigns] = useState<SavedDesign[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listSavedDesigns();
      setDesigns(list);
    } catch {
      setError('Could not read saved designs from this browser.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setError(null);
    void refresh();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, refresh, onClose]);

  if (!open) return null;

  const handleDelete = async (id: string) => {
    await deleteSavedDesign(id);
    await refresh();
  };

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setImporting(true);
    setError(null);
    try {
      const text = await file.text();
      await onImportBundleText(text);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="My designs"
      data-testid="my-designs-modal"
    >
      <button
        type="button"
        aria-label="Close My designs"
        onClick={onClose}
        className="absolute inset-0 bg-[var(--overlay)] cursor-default"
      />
      <div className="relative z-10 w-full max-w-[640px] max-h-full bg-[var(--surface)] border border-[var(--line)] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-sm font-bold text-[var(--ink)]">My designs</h2>
            <p className="text-[11px] text-[var(--muted)]">
              Autosaved in this browser (IndexedDB). Export <code>.egaku.json</code> to move a
              design with uploaded images to another device.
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

        {/* Current design + actions */}
        <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--wall)] flex flex-col gap-2 shrink-0">
          <label className="block text-[11px] font-semibold text-[var(--ink)]">
            Current design title
            <input
              type="text"
              value={currentTitle}
              onChange={(e) => onRenameCurrent(e.target.value)}
              className="mt-1 w-full px-2.5 py-1.5 text-xs font-medium bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onNewDesign();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New design from preset
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,.egaku.json,application/json"
              className="sr-only"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={importing}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--ink)] disabled:opacity-50 cursor-pointer"
            >
              {importing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileUp className="w-3.5 h-3.5" />
              )}
              Import .egaku.json
            </button>
          </div>
        </div>

        {error ? (
          <div className="px-4 py-2 text-xs text-[var(--danger-ink)] bg-[var(--danger-bg)] border-b border-[var(--danger)]/25 shrink-0">
            {error}
          </div>
        ) : null}

        {/* Saved list */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading saved designs...
            </div>
          ) : designs.length === 0 ? (
            <div className="py-10 px-6 text-center text-xs text-[var(--muted)]">
              No saved designs yet. Any edit you make autosaves here.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {designs.map((design) => {
                const isCurrent = design.id === currentDesignId;
                return (
                  <li
                    key={design.id}
                    className={`px-4 py-2.5 flex items-center gap-3 ${
                      isCurrent ? 'bg-[var(--accent-soft)]' : 'bg-[var(--surface)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--ink)] truncate">
                          {design.title || 'Untitled design'}
                        </span>
                        {isCurrent ? (
                          <span className="text-[9px] px-1 py-px bg-[var(--accent)] text-[var(--surface)] shrink-0">
                            Current
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[10px] text-[var(--muted)] tabular-nums">
                        {formatTimestamp(design.updatedAt)} · {design.code.split('\n').length} lines
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenDesign(design);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--ink)] text-[var(--ink)] cursor-pointer shrink-0"
                    >
                      <FolderOpen className="w-3 h-3" />
                      Open
                    </button>
                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => void handleDelete(design.id)}
                      aria-label={`Delete ${design.title || 'design'}`}
                      title={isCurrent ? 'Cannot delete the open design' : 'Delete saved design'}
                      className="p-1.5 text-[var(--muted)] hover:text-[var(--danger)] disabled:opacity-30 cursor-pointer disabled:cursor-default shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--line)] text-[10px] text-[var(--muted)] shrink-0">
          Saved designs stay on this device. Use Export → Design bundle (.egaku.json) to share
          with embedded uploads.
        </div>
      </div>
    </div>
  );
};
