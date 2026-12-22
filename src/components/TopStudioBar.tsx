import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ChevronDown,
  Download,
  FileCode2,
  FolderOpen,
  Grid,
  Hand,
  KeyRound,
  LayoutGrid,
  Minus,
  MousePointer2,
  PanelLeft,
  PanelRight,
  Plus,
} from 'lucide-react';
import { FORMAT_SPECS, type CanvasFormat } from '../engine/types';
import {
  computeTargetExportDimensions,
  type ExportRequest,
  type ExportScale,
  type ImageExportFormat,
} from '../services/exporter';
import { EgakuLogo } from './EgakuLogo';
import { ThemeToggle } from './ThemeToggle';

const TOP_BAR_FORMAT_LABELS: Record<CanvasFormat, string> = {
  'poster-2x3': 'Poster 2:3',
  'poster-4x5': 'Poster 4:5',
  'thumb-16x9': 'Thumbnail 16:9',
  'banner-3x1': 'Banner 3:1',
  'square-1x1': 'Social 1:1',
  'story-9x16': 'Story 9:16',
  'logo-1x1': 'Logo 1:1',
};

const IMAGE_FORMATS: Array<{ id: ImageExportFormat; label: string; ext: string }> = [
  { id: 'png', label: 'PNG', ext: 'png' },
  { id: 'jpg', label: 'JPG', ext: 'jpg' },
  { id: 'webp', label: 'WebP', ext: 'webp' },
  { id: 'pdf', label: 'PDF', ext: 'pdf' },
];

const EXPORT_SCALES: ExportScale[] = [1, 2, 4];

export interface TopStudioBarProps {
  activeFormat: CanvasFormat;
  onSelectFormat: (format: CanvasFormat) => void;
  zoomMode: 'fit' | 'manual';
  zoomPercent: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomFit: () => void;
  onZoom100: () => void;
  showSafeGuides: boolean;
  onToggleSafeGuides: () => void;
  canvasTool: 'select' | 'pan';
  onChangeCanvasTool: (tool: 'select' | 'pan') => void;
  onOpenPresets: () => void;
  onOpenMyDesigns: () => void;
  monidActive: boolean;
  onOpenMonidSettings: () => void;
  hasApiKey: boolean;
  onOpenApiKeys: () => void;
  isExporting: boolean;
  onExport: (request: ExportRequest) => void;
  leftOpen: boolean;
  onToggleLeft: () => void;
  rightOpen: boolean;
  onToggleRight: () => void;
  onBrandClick?: () => void;
}

export const TopStudioBar: React.FC<TopStudioBarProps> = ({
  activeFormat,
  onSelectFormat,
  zoomMode,
  zoomPercent,
  onZoomIn,
  onZoomOut,
  onZoomFit,
  onZoom100,
  showSafeGuides,
  onToggleSafeGuides,
  canvasTool,
  onChangeCanvasTool,
  onOpenPresets,
  onOpenMyDesigns,
  monidActive,
  onOpenMonidSettings,
  hasApiKey,
  onOpenApiKeys,
  isExporting,
  onExport,
  leftOpen,
  onToggleLeft,
  rightOpen,
  onToggleRight,
  onBrandClick,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ImageExportFormat>('png');
  const [exportScale, setExportScale] = useState<ExportScale>(2);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number }>({ top: 60, right: 12 });
  const exportRef = useRef<HTMLDivElement | null>(null);
  const exportButtonRef = useRef<HTMLButtonElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  const updateMenuPosition = useCallback(() => {
    const btn = exportButtonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    setMenuPos({
      top: Math.round(rect.bottom + 8),
      right: Math.max(8, Math.round(window.innerWidth - rect.right)),
    });
  }, []);

  useLayoutEffect(() => {
    if (!exportOpen) return;
    updateMenuPosition();
  }, [exportOpen, updateMenuPosition]);

  useEffect(() => {
    if (!exportOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        exportRef.current?.contains(target) ||
        exportMenuRef.current?.contains(target)
      ) {
        return;
      }
      setExportOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', updateMenuPosition);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', updateMenuPosition);
    };
  }, [exportOpen, updateMenuPosition]);

  const dims = computeTargetExportDimensions(activeFormat, exportScale);
  const formatLabel = IMAGE_FORMATS.find((f) => f.id === exportFormat)?.label ?? 'PNG';

  const runExport = (request: ExportRequest) => {
    setExportOpen(false);
    onExport(request);
  };

  return (
    <header className="relative z-40 h-14 px-2 sm:px-3 bg-[var(--surface)] border-b border-[var(--line)] flex items-center justify-between gap-1 sm:gap-2 shrink-0 select-none">
      {/* Left: back icon, mascot logo, sidebar toggle, format picker */}
      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 flex-1 xl:flex-initial">
        <button
          type="button"
          onClick={onBrandClick}
          title="Back to home"
          aria-label="Back to egaku home"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--wall)] transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onBrandClick}
          title="egaku studio"
          aria-label="egaku home"
          className="inline-flex items-center justify-center text-[var(--ink)] whitespace-nowrap shrink-0 p-1 rounded-lg cursor-pointer hover:opacity-80"
        >
          <EgakuLogo size={28} variant={1} showWordmark={false} />
        </button>

        <button
          type="button"
          onClick={onToggleLeft}
          aria-label={leftOpen ? 'Collapse left panel' : 'Expand left panel'}
          aria-pressed={leftOpen}
          title={leftOpen ? 'Hide sidebar' : 'Show sidebar'}
          className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--wall)] transition-colors cursor-pointer shrink-0"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1 sm:gap-1.5 pl-1.5 sm:pl-2 ml-0.5 border-l border-[var(--line)] min-w-0">
          <label
            htmlFor="studio-format-select"
            className="text-[11px] sm:text-xs font-medium text-[var(--muted)] whitespace-nowrap"
          >
            Format
          </label>
          <select
            id="studio-format-select"
            aria-label="Canvas format"
            data-testid="format-select"
            value={activeFormat}
            onChange={(e) => onSelectFormat(e.target.value as CanvasFormat)}
            className="w-[94px] sm:w-[132px] px-1.5 sm:px-2 py-1.5 text-[11px] sm:text-xs font-medium bg-[var(--wall)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--muted)] focus:border-[var(--accent)] focus:outline-none cursor-pointer truncate"
          >
            {(Object.keys(FORMAT_SPECS) as CanvasFormat[]).map((fmt) => (
              <option key={fmt} value={fmt}>
                {TOP_BAR_FORMAT_LABELS[fmt]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Center: zoom + guides (desktop) */}
      <div className="hidden lg:flex items-center gap-2 shrink-0">
        <div
          role="group"
          aria-label="Canvas zoom controls"
          className="inline-flex items-center border border-[var(--line)] bg-[var(--wall)] rounded-lg overflow-hidden"
        >
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Zoom out"
            className="px-2 py-1.5 text-[var(--ink)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onZoomFit}
            aria-pressed={zoomMode === 'fit'}
            className={`px-2 py-1.5 text-[11px] font-medium border-l border-[var(--line)] transition-colors cursor-pointer whitespace-nowrap ${
              zoomMode === 'fit'
                ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            Fit
          </button>
          <button
            type="button"
            onClick={onZoom100}
            aria-pressed={zoomMode === 'manual' && zoomPercent === 100}
            className={`px-2 py-1.5 text-[11px] font-medium border-l border-[var(--line)] transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              zoomMode === 'manual' && zoomPercent === 100
                ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {zoomMode === 'manual' ? `${zoomPercent}%` : '100%'}
          </button>
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="Zoom in"
            className="px-2 py-1.5 text-[var(--ink)] border-l border-[var(--line)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div
          role="group"
          aria-label="Canvas interaction tool"
          className="inline-flex items-center border border-[var(--line)] bg-[var(--wall)] rounded-lg overflow-hidden p-0.5 gap-0.5"
        >
          <button
            type="button"
            onClick={() => onChangeCanvasTool('select')}
            aria-pressed={canvasTool === 'select'}
            aria-label="Select tool (V)"
            title="Select & edit elements (V)"
            data-testid="desktop-tool-select"
            className={`inline-flex items-center justify-center w-7 h-7 rounded-md transition-colors cursor-pointer ${
              canvasTool === 'select'
                ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)]'
            }`}
          >
            <MousePointer2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeCanvasTool('pan')}
            aria-pressed={canvasTool === 'pan'}
            aria-label="Hand pan tool (H)"
            title="Pan canvas (H)"
            data-testid="desktop-tool-pan"
            className={`inline-flex items-center justify-center w-7 h-7 rounded-md transition-colors cursor-pointer ${
              canvasTool === 'pan'
                ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)]'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleSafeGuides}
          aria-pressed={showSafeGuides}
          aria-label="Toggle guides"
          title="Toggle guides and bleed"
          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors shrink-0 cursor-pointer ${
            showSafeGuides
              ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/40'
              : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:border-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right: presets, monid, keys, designs, theme, export, inspector */}
      <div className="flex items-center gap-0.5 sm:gap-1 lg:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenPresets}
          aria-label="Presets"
          title="Presets"
          className="inline-flex items-center gap-1.5 p-2 xl:px-2.5 xl:py-1.5 text-xs font-medium bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LayoutGrid className="w-4 h-4 xl:w-3.5 xl:h-3.5" />
          <span className="hidden xl:inline">Presets</span>
        </button>

        <button
          type="button"
          onClick={onOpenMonidSettings}
          className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            monidActive
              ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]'
              : 'bg-[var(--wall)] text-[var(--muted)] border-[var(--line)] hover:border-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <span>{monidActive ? 'Monid active' : 'Zero-key mode'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenApiKeys}
          aria-label="API keys (BYOK)"
          title="API keys (BYOK)"
          className="inline-flex items-center gap-1.5 p-2 lg:px-2.5 lg:py-1.5 text-xs font-medium bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span
            aria-hidden="true"
            className={`hidden lg:inline-block w-1.5 h-1.5 rounded-full ${
              hasApiKey ? 'bg-[var(--success)]' : 'bg-[var(--muted)]'
            }`}
          />
          <KeyRound className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          <span className="hidden lg:inline">API keys</span>
        </button>

        <button
          type="button"
          onClick={onOpenMyDesigns}
          aria-label="My designs"
          title="My designs (autosaved)"
          data-testid="open-my-designs"
          className="hidden sm:inline-flex items-center gap-1.5 p-2 lg:px-2.5 lg:py-1.5 text-xs font-medium bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--muted)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderOpen className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          <span className="hidden lg:inline">My designs</span>
        </button>

        <span className="hidden sm:inline-flex"><ThemeToggle className="p-2" /></span>

        <div ref={exportRef} className="relative">
          <button
            ref={exportButtonRef}
            type="button"
            onClick={() => setExportOpen((v) => !v)}
            disabled={isExporting}
            aria-expanded={exportOpen}
            aria-haspopup="menu"
            aria-label="Export"
            data-testid="export-trigger"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span className="hidden sm:inline">{isExporting ? 'Exporting…' : 'Export'}</span>
            <ChevronDown className="w-3 h-3 opacity-80" />
          </button>

          {exportOpen && typeof document !== 'undefined'
            ? createPortal(
                <div
                  ref={exportMenuRef}
                  role="menu"
                  aria-label="Export options"
                  data-testid="export-menu"
                  style={{
                    position: 'fixed',
                    top: `${menuPos.top}px`,
                    right: `${menuPos.right}px`,
                    zIndex: 9999,
                  }}
                  className="w-[304px] max-w-[calc(100vw-16px)] bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] shadow-lg rounded-lg p-4 space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-sm font-semibold">Export image</span>
                      <span
                        data-testid="export-dimensions"
                        className="text-xs tabular-nums text-[var(--muted)]"
                      >
                        {dims.widthPx}×{dims.heightPx}px
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1" role="group" aria-label="Image format">
                      {IMAGE_FORMATS.map((fmt) => {
                        const active = exportFormat === fmt.id;
                        return (
                          <button
                            key={fmt.id}
                            type="button"
                            data-testid={`export-format-${fmt.id}`}
                            aria-pressed={active}
                            onClick={() => setExportFormat(fmt.id)}
                            className={`px-2 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                                : 'bg-[var(--wall)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--muted)]'
                            }`}
                          >
                            {fmt.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-3 gap-1 mt-2" role="group" aria-label="Export scale">
                      {EXPORT_SCALES.map((scale) => {
                        const active = exportScale === scale;
                        return (
                          <button
                            key={scale}
                            type="button"
                            data-testid={`export-scale-${scale}`}
                            aria-pressed={active}
                            onClick={() => setExportScale(scale)}
                            className={`px-2 py-2 text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                              active
                                ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                                : 'bg-[var(--wall)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--muted)]'
                            }`}
                          >
                            {scale}×
                          </button>
                        );
                      })}
                    </div>
                    {dims.reducedForDeviceLimit ? (
                      <p
                        data-testid="export-limit-note"
                        className="mt-2 text-[11px] leading-relaxed text-[var(--warning-ink)] bg-[var(--warning-bg)] border border-[var(--warning-ink)]/30 px-2 py-1.5"
                      >
                        Canvas too large for {exportScale}× on this device — exporting largest safe
                        size ({dims.widthPx}×{dims.heightPx}px).
                      </p>
                    ) : null}
                    <button
                      type="button"
                      data-testid="export-submit"
                      disabled={isExporting}
                      onClick={() =>
                        runExport({ kind: 'image', format: exportFormat, scale: exportScale })
                      }
                      className="mt-2 w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>
                        Export {formatLabel} · {exportScale}×
                      </span>
                    </button>
                  </div>

                  <div className="border-t border-[var(--line)] pt-2 space-y-1">
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="export-oui"
                      onClick={() => runExport({ kind: 'oui' })}
                      className="w-full px-2 py-2 text-left flex items-center gap-3 hover:bg-[var(--wall)] transition-colors cursor-pointer"
                    >
                      <FileCode2 className="w-4 h-4 text-[var(--ink)] shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[var(--ink)]">
                          Source code (.oui)
                        </span>
                        <span className="block text-xs text-[var(--muted)]">
                          Raw OpenUI Lang program
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="export-bundle"
                      onClick={() => runExport({ kind: 'bundle' })}
                      className="w-full px-2 py-2 text-left flex items-center gap-3 hover:bg-[var(--wall)] transition-colors cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[var(--ink)]">
                          Design bundle (.egaku.json)
                        </span>
                        <span className="block text-xs text-[var(--muted)]">
                          Code and embedded uploaded images
                        </span>
                      </span>
                    </button>
                  </div>
                </div>,
                document.body
              )
            : null}
        </div>

        <button
          type="button"
          onClick={onToggleRight}
          aria-label={rightOpen ? 'Collapse inspector panel' : 'Expand inspector panel'}
          aria-pressed={rightOpen}
          className="hidden md:inline-flex p-2 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--wall)] transition-colors cursor-pointer shrink-0"
        >
          <PanelRight className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
