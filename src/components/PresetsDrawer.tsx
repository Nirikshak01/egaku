import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { EGAKU_PRESETS } from '../engine/presets';
import { FORMAT_SPECS } from '../engine/types';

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
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="presets-modal-title"
        className="w-full max-w-3xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] shadow-lg flex flex-col max-h-[85vh]"
      >
        <div className="px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between gap-4">
          <div>
            <h2
              id="presets-modal-title"
              className="font-studio-heading text-base font-bold tracking-tight"
            >
              Studio presets
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Select a curated OpenUI Lang composition to load into the artboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close presets"
            className="p-1.5 text-[var(--muted)] hover:text-[var(--ink)] border border-transparent hover:border-[var(--line)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[var(--wall)]">
          {EGAKU_PRESETS.map((preset) => {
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
                className={`text-left p-4 border transition-colors cursor-pointer flex flex-col justify-between gap-2 bg-[var(--surface)] ${
                  isActive
                    ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                    : 'border-[var(--line)] hover:border-[var(--ink)]/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--muted)] tabular-nums">
                    <span>{preset.category}</span>
                    <span>
                      {spec.label} · {spec.width}×{spec.height}
                    </span>
                  </div>
                  <div className="font-studio-heading text-sm font-bold text-[var(--ink)] mt-1">
                    {preset.title}
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-1 leading-relaxed">
                    {preset.description}
                  </p>
                </div>
                <div className="text-[11px] text-[var(--ink)] pt-1">
                  {isActive ? 'Currently loaded' : 'Load preset →'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
