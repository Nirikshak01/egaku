import React, { useMemo, useState } from 'react';
import { ChevronDown, RotateCcw, Scan, X } from 'lucide-react';
import type { ElementNode, ParseResult } from '@openuidev/lang-core';
import {
  extractStatementLineMap,
  stripOpenUIFences,
} from '../engine/parser';
import { inspectProgramStats } from '../engine/programTransforms';
import {
  ADJUST_FIELDS,
  COMPONENT_LABELS,
  getComponentFields,
  type SchemaField,
} from '../engine/schemaIntrospect';
import {
  findNodeById,
  getEffectiveAdjust,
  type AdjustPatch,
} from '../engine/treeOps';
import type { CanvasFormat, DuotoneFilter, ParseDiagnostic } from '../engine/types';
import { FORMAT_SPECS } from '../engine/types';
import type { MonidResearchBundle } from '../services/monid';
import { CodeEditor } from './CodeEditor';
import { AssetSearchPanel, MonidTracePanel } from './ResearchPanels';

export type InspectorTab = 'inspect' | 'code' | 'monid' | 'assets';

const DUOTONE_OPTIONS: Array<{ id: DuotoneFilter; label: string }> = [
  { id: 'none', label: 'Natural' },
  { id: 'crimson-noir', label: 'Crimson Noir' },
  { id: 'cobalt-cream', label: 'Cobalt Cream' },
  { id: 'acid-obsidian', label: 'Acid Obsidian' },
  { id: 'sepia-print', label: 'Sepia Print' },
  { id: 'mono-contrast', label: 'Mono Contrast' },
  { id: 'rose-noir', label: 'Rose Noir' },
];

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function normalizeHexForPicker(value: string): string {
  const clean = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean;
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  if (/^#[0-9a-fA-F]{8}$/.test(clean)) return clean.slice(0, 7);
  return '#111111';
}

function fieldValueForDisplay(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value);
}

const FieldControl: React.FC<{
  field: SchemaField;
  value: unknown;
  disabled?: boolean;
  onChange: (value: unknown) => void;
}> = ({ field, value, disabled, onChange }) => {
  const label = (
    <span className="text-[11px] font-medium text-[var(--ink)] flex items-center justify-between gap-2">
      <span>{field.label}</span>
      {!field.required ? (
        <span className="text-[9px] text-[var(--muted)]">optional</span>
      ) : null}
    </span>
  );

  if (field.kind === 'boolean') {
    const checked = value === true;
    return (
      <label className="flex items-center justify-between gap-2 py-0.5 cursor-pointer">
        <span className="text-[11px] font-medium text-[var(--ink)]">{field.label}</span>
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="accent-[var(--ink)] cursor-pointer"
        />
      </label>
    );
  }

  if (field.kind === 'enum') {
    return (
      <label className="block space-y-1">
        {label}
        <div className="relative">
          <select
            value={value === null || value === undefined ? '' : String(value)}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}
            className="w-full appearance-none pl-2.5 pr-8 py-1.5 text-xs rounded-lg bg-[var(--wall)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--muted)]/50 focus:bg-[var(--surface)] focus:border-[var(--accent)] focus:outline-none cursor-pointer transition-colors disabled:opacity-50"
          >
            {!field.required ? <option value="">Default</option> : null}
            {(field.options ?? []).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>
      </label>
    );
  }

  if (field.kind === 'union') {
    const isNumber = typeof value === 'number';
    if (isNumber || (field.allowNumber && value === null)) {
      return (
        <label className="block space-y-1">
          {label}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={typeof value === 'number' ? value : ''}
              min={field.min}
              max={field.max}
              step={field.step ?? 0.5}
              disabled={disabled}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (e.target.value === '') onChange(null);
                else if (Number.isFinite(n)) onChange(n);
              }}
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs tabular-nums rounded-lg bg-[var(--wall)] border border-[var(--line)] hover:border-[var(--muted)]/50 focus:bg-[var(--surface)] focus:border-[var(--accent)] focus:outline-none transition-colors disabled:opacity-50"
            />
            <div className="relative shrink-0">
              <select
                value=""
                disabled={disabled}
                onChange={(e) => {
                  if (e.target.value) onChange(e.target.value);
                }}
                className="appearance-none pl-2 pr-6 py-1.5 text-xs rounded-lg bg-[var(--wall)] border border-[var(--line)] hover:border-[var(--muted)]/50 focus:border-[var(--accent)] focus:outline-none cursor-pointer transition-colors"
                title="Switch to preset value"
              >
                <option value="">Preset</option>
                {(field.options ?? []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 text-[var(--muted)] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </label>
      );
    }
    return (
      <label className="block space-y-1">
        {label}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <select
              value={value === null || value === undefined ? '' : String(value)}
              disabled={disabled}
              onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}
              className="w-full appearance-none pl-2.5 pr-8 py-1.5 text-xs rounded-lg bg-[var(--wall)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--muted)]/50 focus:bg-[var(--surface)] focus:border-[var(--accent)] focus:outline-none cursor-pointer transition-colors disabled:opacity-50"
            >
              {!field.required ? <option value="">Default</option> : null}
              {(field.options ?? []).map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--muted)] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
          {field.allowNumber ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(field.min ?? 0)}
              className="px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-[var(--surface)] text-[var(--muted)] border border-[var(--line)] hover:border-[var(--muted)] hover:text-[var(--ink)] cursor-pointer transition-colors disabled:opacity-50"
              title="Use a numeric value"
            >
              #
            </button>
          ) : null}
        </div>
      </label>
    );
  }

  if (field.kind === 'number') {
    const numVal = typeof value === 'number' ? value : null;
    const hasRange =
      typeof field.min === 'number' &&
      typeof field.max === 'number' &&
      field.max - field.min <= 400;
    return (
      <label className="block space-y-1">
        {label}
        <div className="flex items-center gap-2.5">
          {hasRange ? (
            <input
              type="range"
              min={field.min}
              max={field.max}
              step={field.step ?? 0.01}
              value={numVal ?? field.min ?? 0}
              disabled={disabled}
              onChange={(e) => onChange(Number(e.target.value))}
              className="egaku-range flex-1 min-w-0 cursor-pointer disabled:opacity-50"
            />
          ) : null}
          <input
            type="number"
            min={field.min}
            max={field.max}
            step={field.step ?? 0.1}
            value={numVal ?? ''}
            placeholder={field.required ? '' : 'auto'}
            disabled={disabled}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') {
                onChange(null);
                return;
              }
              const n = Number(raw);
              if (Number.isFinite(n)) onChange(n);
            }}
            className={`${hasRange ? 'w-[64px]' : 'w-full'} px-2 py-1.5 text-xs tabular-nums rounded-lg bg-[var(--wall)] border border-[var(--line)] hover:border-[var(--muted)]/50 focus:bg-[var(--surface)] focus:border-[var(--accent)] focus:outline-none transition-colors disabled:opacity-50`}
          />
        </div>
      </label>
    );
  }

  if (field.kind === 'color') {
    const textVal = fieldValueForDisplay(value);
    const previewHex = normalizeHexForPicker(textVal || '#111111');
    return (
      <label className="block space-y-1">
        {label}
        <div className="flex items-center gap-2 rounded-lg bg-[var(--wall)] border border-[var(--line)] hover:border-[var(--muted)]/50 focus-within:bg-[var(--surface)] focus-within:border-[var(--accent)] px-1.5 py-1 transition-colors">
          <div className="relative w-6 h-6 rounded-md overflow-hidden border border-black/15 shrink-0 cursor-pointer">
            <input
              type="color"
              value={previewHex}
              disabled={disabled}
              onChange={(e) => onChange(e.target.value)}
              className="egaku-color-input w-full h-full cursor-pointer disabled:opacity-50 block"
              aria-label={`${field.label} color picker`}
            />
          </div>
          <input
            type="text"
            value={textVal}
            placeholder="auto"
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 min-w-0 py-0.5 text-xs font-mono bg-transparent text-[var(--ink)] focus:outline-none disabled:opacity-50"
          />
        </div>
        {textVal && !HEX_COLOR_RE.test(textVal.trim()) && textVal !== 'transparent' && textVal !== 'currentColor' ? (
          <span className="block text-[9px] text-[var(--muted)]">
            CSS color value (hex picker snaps to #RRGGBB)
          </span>
        ) : null}
      </label>
    );
  }

  if (field.kind === 'text') {
    return (
      <label className="block space-y-1">
        {label}
        <textarea
          value={fieldValueForDisplay(value)}
          rows={3}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-2.5 py-1.5 text-xs leading-relaxed rounded-lg bg-[var(--wall)] border border-[var(--line)] hover:border-[var(--muted)]/50 focus:bg-[var(--surface)] focus:border-[var(--accent)] focus:outline-none resize-y transition-colors disabled:opacity-50"
        />
      </label>
    );
  }

  // string
  return (
    <label className="block space-y-1">
      {label}
      <input
        type="text"
        value={fieldValueForDisplay(value)}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--wall)] border border-[var(--line)] hover:border-[var(--muted)]/50 focus:bg-[var(--surface)] focus:border-[var(--accent)] focus:outline-none transition-colors disabled:opacity-50"
      />
    </label>
  );
};

export interface InspectorPanelProps {
  sourceCode: string;
  root: ElementNode | null;
  parseResult: ParseResult;
  diagnostics?: ParseDiagnostic[];
  selectedNodeId: string | null;
  hasErrors?: boolean;
  cropMode?: boolean;
  onCodeChange: (nextCode: string) => void;
  onPasteCode?: (nextCode: string) => void;
  onResetPreset: () => void;
  onUpdateProp: (nodeId: string, key: string, value: unknown) => void;
  onAdjust: (nodeId: string, patch: AdjustPatch) => void;
  onResetAdjust: (nodeId: string) => void;
  onOpenImageDrawer: () => void;
  onToggleCropMode: () => void;
  onRemoveBackground?: (nodeId: string, src: string) => void;
  backgroundRemovalBusy?: boolean;
  onTweakDuotone: (duotone: DuotoneFilter) => void;
  onNotify?: (message: string) => void;
  onCloseMobile?: () => void;
  activeTab?: InspectorTab;
  onTabChange?: (tab: InspectorTab) => void;
  // Monid trace & Asset search props
  brandUrl: string;
  onChangeBrandUrl: (next: string) => void;
  monidEnabled: boolean;
  isResearching: boolean;
  onRunResearch: () => void;
  researchBundle: MonidResearchBundle | null;
  pinnedImageUrls: string[];
  onTogglePinImage: (url: string) => void;
  defaultAssetQuery?: string;
  onInjectAsset: (value: string, kind: 'photo' | 'icon', label?: string) => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  sourceCode,
  root,
  parseResult,
  diagnostics,
  selectedNodeId,
  hasErrors,
  cropMode,
  onCodeChange,
  onPasteCode,
  onResetPreset,
  onUpdateProp,
  onAdjust,
  onResetAdjust,
  onOpenImageDrawer,
  onToggleCropMode,
  onRemoveBackground,
  backgroundRemovalBusy,
  onTweakDuotone,
  onNotify,
  onCloseMobile,
  activeTab: controlledTab,
  onTabChange,
  brandUrl,
  onChangeBrandUrl,
  monidEnabled,
  isResearching,
  onRunResearch,
  researchBundle,
  pinnedImageUrls,
  onTogglePinImage,
  defaultAssetQuery,
  onInjectAsset,
}) => {
  const [localTab, setLocalTab] = useState<InspectorTab>('inspect');
  const activeTab = controlledTab ?? localTab;
  const setActiveTab = (next: InspectorTab) => {
    if (onTabChange) onTabChange(next);
    else setLocalTab(next);
  };

  const stats = useMemo(
    () => inspectProgramStats(sourceCode, parseResult),
    [sourceCode, parseResult]
  );

  const effectiveDiagnostics: ParseDiagnostic[] = useMemo(() => {
    if (diagnostics && diagnostics.length > 0) return diagnostics;
    const out: ParseDiagnostic[] = [];
    for (const err of parseResult.meta.errors) {
      if (err.severity === 'warning') continue;
      out.push({
        source: 'parser',
        code: err.code,
        message: err.message,
        line: null,
        statementId: err.statementId,
        component: err.component,
      });
    }
    for (const name of parseResult.meta.unresolved) {
      out.push({
        source: 'unresolved',
        code: 'unresolved-ref',
        message: `Unresolved reference "${name}" is not defined.`,
        line: null,
        statementId: name,
      });
    }
    return out;
  }, [diagnostics, parseResult]);

  const { order, lineByStatementId } = useMemo(
    () => extractStatementLineMap(stripOpenUIFences(sourceCode)),
    [sourceCode]
  );

  const selectedNode = useMemo(() => {
    if (!root) return null;
    const id = selectedNodeId ?? 'root';
    return findNodeById(root, id) ?? root;
  }, [root, selectedNodeId]);

  const selectedId = selectedNode ? selectedNode.statementId ?? selectedNode.componentId ?? 'root' : 'root';
  const canvasNode = root?.typeName === 'Canvas' ? root : findNodeById(root, 'root');
  const isCanvasSelected = !selectedNode || selectedNode.typeName === 'Canvas';
  const selectedFields = useMemo(
    () => (selectedNode ? getComponentFields(selectedNode.typeName) : []),
    [selectedNode]
  );
  const canvasFields = useMemo(() => getComponentFields('Canvas'), []);
  const adjust = useMemo(
    () => (root && selectedNode && selectedNode.typeName !== 'Canvas' ? getEffectiveAdjust(root, selectedId) : null),
    [root, selectedNode, selectedId]
  );

  const selectedLine = useMemo(() => {
    if (!selectedNodeId || selectedNodeId === 'root') return null;
    return lineByStatementId.get(selectedNodeId) ?? null;
  }, [selectedNodeId, lineByStatementId]);

  const nodeHasPhoto =
    selectedNode && (selectedNode.typeName === 'PhotoFrame' || selectedNode.typeName === 'SplitPanels');

  const renderFields = (
    node: ElementNode,
    fields: SchemaField[],
    keyPrefix: string
  ) => {
    const nodeId = node.statementId ?? node.componentId ?? 'root';
    return fields.map((field) => {
      const value = node.props?.[field.name];
      return (
        <div key={`${keyPrefix}-${field.name}`}>
          <FieldControl
            field={field}
            value={value}
            disabled={hasErrors}
            onChange={(next) => onUpdateProp(nodeId, field.name, next)}
          />
          {node.typeName === 'PhotoFrame' && field.name === 'src' ? (
            <button
              type="button"
              disabled={hasErrors}
              onClick={onOpenImageDrawer}
              className="mt-1.5 w-full px-2 py-1.5 text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
            >
              Replace image…
            </button>
          ) : null}
        </div>
      );
    });
  };

  return (
    <aside
      aria-label="Studio Inspector"
      className="w-full h-full bg-[var(--surface)] border-l border-[var(--line)] flex flex-col shrink-0 overflow-hidden"
    >
      {/* Tab Header */}
      <div className="px-2.5 py-2 border-b border-[var(--line)] flex items-center justify-between gap-1.5 bg-[var(--surface)] shrink-0">
        <div className="flex items-center gap-0.5 min-w-0 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'inspect', label: 'Inspect' },
              { id: 'code', label: 'Code' },
              { id: 'monid', label: 'Monid trace' },
              { id: 'assets', label: 'Asset search' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              aria-pressed={activeTab === t.id}
              data-testid={`right-tab-${t.id}`}
              className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'bg-transparent text-[var(--muted)] hover:bg-[var(--wall)] hover:text-[var(--ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {activeTab === 'inspect' || activeTab === 'code' ? (
            <button
              type="button"
              onClick={onResetPreset}
              aria-label="Reset preset code"
              className="p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              title="Reset to preset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          ) : null}
          {onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close Inspector panel"
              className="lg:hidden p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </div>

      {activeTab === 'code' ? (
        <CodeEditor
          sourceCode={sourceCode}
          onChange={onCodeChange}
          onPasteCode={onPasteCode}
          diagnostics={effectiveDiagnostics}
          selectedLine={selectedLine}
          lineCount={stats.lineCount}
          nodeCount={stats.componentCount}
          onNotify={onNotify}
        />
      ) : activeTab === 'monid' ? (
        <MonidTracePanel
          brandUrl={brandUrl}
          onChangeBrandUrl={onChangeBrandUrl}
          monidEnabled={monidEnabled}
          isResearching={isResearching}
          onRunResearch={onRunResearch}
          researchBundle={researchBundle}
          pinnedImageUrls={pinnedImageUrls}
          onTogglePinImage={onTogglePinImage}
          onInjectAsset={onInjectAsset}
        />
      ) : activeTab === 'assets' ? (
        <AssetSearchPanel
          defaultQuery={defaultAssetQuery}
          onInjectAsset={onInjectAsset}
        />
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto">
          {hasErrors ? (
            <div className="px-4 py-2.5 text-[11px] text-[var(--danger-ink)] bg-[var(--danger-bg)] border-b border-[var(--danger)]/25">
              Code has parse errors. The last good render is shown; fix errors in the Code tab to
              resume visual editing.
            </div>
          ) : null}

          {selectedNode && !isCanvasSelected ? (
            <div className="p-3.5 space-y-3.5 border-b border-[var(--line)]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--ink)]">
                    {COMPONENT_LABELS[selectedNode.typeName] ?? selectedNode.typeName}
                  </div>
                  <div className="text-[10px] text-[var(--muted)] truncate">
                    {selectedId} · {selectedNode.typeName}
                  </div>
                </div>
                {nodeHasPhoto ? (
                  <button
                    type="button"
                    disabled={hasErrors}
                    onClick={onOpenImageDrawer}
                    className="px-2 py-1 text-[10px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    Replace image
                  </button>
                ) : null}
              </div>

              {selectedNode.typeName === 'PhotoFrame' ? (
                <div className="p-2.5 bg-[var(--wall)] border border-[var(--line)] space-y-2">
                  <div className="text-[11px] font-semibold text-[var(--ink)]">Image crop</div>
                  <p className="text-[10px] text-[var(--muted)] leading-relaxed">
                    Enable crop mode, then drag inside the photo on canvas to move the focal point
                    and scroll over it to zoom. Both values are saved in the code.
                  </p>
                  <button
                    type="button"
                    disabled={hasErrors}
                    onClick={onToggleCropMode}
                    aria-pressed={cropMode}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold border cursor-pointer disabled:opacity-50 ${
                      cropMode
                        ? 'bg-[var(--accent)] text-[var(--surface)] border-[var(--accent)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                    }`}
                  >
                    <Scan className="w-3.5 h-3.5" />
                    {cropMode ? 'Crop mode on — click to finish' : 'Crop mode (drag / scroll)'}
                  </button>
                  {onRemoveBackground ? (
                    <button
                      type="button"
                      disabled={hasErrors || backgroundRemovalBusy || !selectedNode.props?.src}
                      onClick={() =>
                        onRemoveBackground(selectedId, String(selectedNode.props?.src ?? ''))
                      }
                      data-testid="remove-background-button"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] hover:border-[var(--ink)] cursor-pointer disabled:opacity-50"
                    >
                      {backgroundRemovalBusy ? (
                        <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Scan className="w-3.5 h-3.5" />
                      )}
                      {backgroundRemovalBusy
                        ? 'Removing background…'
                        : selectedNode.props?.cutout === true
                        ? 'Remove background again'
                        : 'Remove background (in-browser)'}
                    </button>
                  ) : null}
                  <p className="text-[10px] text-[var(--muted)] leading-relaxed">
                    Background removal runs locally with Transformers.js (Xenova/modnet, Apache-2.0)
                    and saves a transparent cutout asset with <code>cutout = true</code>.
                  </p>
                </div>
              ) : null}

              {selectedNode.typeName === 'SplitPanels' ? (
                <button
                  type="button"
                  disabled={hasErrors}
                  onClick={onOpenImageDrawer}
                  className="w-full px-2 py-1.5 text-[11px] font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
                >
                  Replace sliced image…
                </button>
              ) : null}

              {/* Transform (Adjust wrapper) */}
              {adjust && adjust.hasWrapper ? (
                <div className="space-y-2 pt-3 border-t border-[var(--line)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[var(--ink)]">
                      Transform (Adjust)
                    </span>
                    <button
                      type="button"
                      disabled={hasErrors}
                      onClick={() => onResetAdjust(selectedId)}
                      className="text-[10px] font-medium text-[var(--muted)] hover:text-[var(--ink)] underline cursor-pointer disabled:opacity-40"
                    >
                      Reset transform
                    </button>
                  </div>
                  {ADJUST_FIELDS.map((field) => {
                    const value =
                      field.name === 'hidden'
                        ? adjust.hidden
                        : field.name === 'z'
                        ? adjust.z ?? 1
                        : adjust[field.name as keyof typeof adjust];
                    return (
                      <FieldControl
                        key={field.name}
                        field={field}
                        value={value}
                        disabled={hasErrors}
                        onChange={(next) =>
                          onAdjust(selectedId, { [field.name]: next } as AdjustPatch)
                        }
                      />
                    );
                  })}
                </div>
              ) : null}

              {/* Schema-generated controls */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-semibold text-[var(--ink)]">Properties</div>
                {selectedFields.length === 0 ? (
                  <p className="text-[11px] text-[var(--muted)]">
                    This component has only structural props. Reorder or add children in the
                    Layers panel.
                  </p>
                ) : (
                  renderFields(selectedNode, selectedFields, 'sel')
                )}
              </div>
            </div>
          ) : null}

          {/* Canvas section (always accessible) */}
          <div className="p-3.5 space-y-2.5 border-b border-[var(--line)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--ink)]">Canvas</span>
              <span className="text-[10px] text-[var(--muted)] tabular-nums">
                {FORMAT_SPECS[(canvasNode?.props?.format as CanvasFormat) ?? 'poster-2x3']?.width}×
                {FORMAT_SPECS[(canvasNode?.props?.format as CanvasFormat) ?? 'poster-2x3']?.height}
              </span>
            </div>
            {canvasNode ? (
              <div className="space-y-2.5">
                {canvasFields.map((field) => (
                  <FieldControl
                    key={`canvas-${field.name}`}
                    field={field}
                    value={canvasNode.props?.[field.name]}
                    disabled={hasErrors}
                    onChange={(next) => onUpdateProp('root', field.name, next)}
                  />
                ))}
              </div>
            ) : null}

            <div className="pt-3 border-t border-[var(--line)] space-y-2">
              <div className="text-[11px] font-semibold text-[var(--ink)]">
                Apply duotone to all photos
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DUOTONE_OPTIONS.map((opt) => {
                  const active = stats.duotone === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={hasErrors}
                      onClick={() => onTweakDuotone(opt.id)}
                      aria-pressed={active}
                      className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                          : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:bg-[var(--wall)] hover:border-[var(--muted)]/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Program footprint + breakdown */}
          <div className="p-3.5 space-y-3">
            <div className="p-3 rounded-lg bg-[var(--wall)] border border-[var(--line)] space-y-1">
              <div className="text-[10px] font-medium text-[var(--muted)]">
                Program footprint
              </div>
              <div className="text-xs font-semibold text-[var(--ink)] tabular-nums">
                {stats.lineCount} lines · {stats.componentCount} nodes · {order.length} statements
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--ink)]">Parsed component tree</div>
              <div className="rounded-lg overflow-hidden divide-y divide-[var(--line)] border border-[var(--line)]">
                {stats.componentBreakdown.map((item) => (
                  <div
                    key={item.name}
                    className="px-3 py-1.5 flex items-center justify-between text-[11px] bg-[var(--surface)] hover:bg-[var(--wall)]/60 transition-colors"
                  >
                    <span className="text-[var(--ink)] font-medium">{item.name}</span>
                    <span className="text-[var(--muted)] font-mono text-[10px] tabular-nums">×{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
