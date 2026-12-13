import React, { useRef } from 'react';
import type { SceneNode } from '@egaku/core';

interface PropertiesBarProps {
  node: SceneNode | null;
  canUndo: boolean;
  canRedo: boolean;
  onUpdateAttr: (attrs: Record<string, string | number | undefined>) => void;
  onUpdateText: (content: string) => void;
  onReplaceImage: (file: File) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

const FONT_OPTIONS = [
  { value: 'display', label: 'Display (Syne)' },
  { value: 'condensed', label: 'Condensed (Oswald)' },
  { value: 'serif', label: 'Serif (Playfair)' },
  { value: 'script', label: 'Script (Great Vibes)' },
  { value: 'sans', label: 'Sans (Inter)' },
  { value: 'mono', label: 'Mono (JetBrains)' },
];

export const PropertiesBar: React.FC<PropertiesBarProps> = ({
  node,
  canUndo,
  canRedo,
  onUpdateAttr,
  onUpdateText,
  onReplaceImage,
  onDuplicate,
  onDelete,
  onUndo,
  onRedo,
}) => {
  const replaceInputRef = useRef<HTMLInputElement>(null);

  if (!node) return null;

  const isText = node.kind === 'text' || node.kind === 'text_arc';
  const isImage = node.kind === 'image';
  const isPillOrBtn = node.kind === 'pill' || node.kind === 'button';
  const isColorAccent =
    node.kind === 'icon' || node.kind === 'barcode' || node.kind === 'frame' || node.kind === 'divider';
  const isCard = node.kind === 'card';
  const isShape =
    !isText &&
    !isImage &&
    !isPillOrBtn &&
    !isColorAccent &&
    !isCard &&
    node.kind !== 'mesh_bg' &&
    node.kind !== 'group' &&
    node.kind !== 'mirror_x' &&
    node.kind !== 'use';

  const currentFill = 'fill' in node ? node.fill : undefined;
  const currentStroke = 'stroke' in node ? node.stroke : undefined;
  const currentSw = 'sw' in node ? node.sw ?? 2 : 2;
  const currentOp = 'op' in node ? node.op ?? 1 : node.kind === 'group' || node.kind === 'mirror_x' ? node.opacity ?? 1 : 1;

  const normalizeColorInput = (c?: string): string => {
    if (!c || !c.startsWith('#')) return '#111111';
    if (c.length === 4) {
      return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`;
    }
    return c.slice(0, 7);
  };

  return (
    <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[94%]">
      <div
        className="pointer-events-auto px-2.5 py-1.5 border rounded-sm flex flex-wrap items-center gap-2 text-xs font-mono"
        style={{
          backgroundColor: 'var(--panel)',
          borderColor: 'var(--border)',
          boxShadow: 'var(--dock-shadow)',
          color: 'var(--ink)',
        }}
      >
        <span
          className="px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded-sm"
          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
        >
          {node.kind}
        </span>

        {/* Text & TextArc Properties */}
        {isText && (
          <>
            <input
              type="text"
              value={node.content.replace(/\n/g, '\\n')}
              onChange={(e) => onUpdateText(e.target.value.replace(/\\n/g, '\n'))}
              placeholder="Edit text (use \n for newline)..."
              className="w-44 px-2 py-1 border rounded-sm bg-transparent text-[11.5px] font-sans outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
              title="Edit text content (use \n for line break)"
            />

            <select
              value={node.font ?? 'sans'}
              onChange={(e) => onUpdateAttr({ font: e.target.value })}
              className="px-1.5 py-1 border rounded-sm bg-transparent text-[11px] outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value} style={{ backgroundColor: 'var(--panel)', color: 'var(--ink)' }}>
                  {f.label}
                </option>
              ))}
            </select>

            <div className="flex items-center border rounded-sm" style={{ borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={() => onUpdateAttr({ size: Math.max(8, (node.size ?? 24) - 2) })}
                className="px-1.5 py-0.5 cursor-pointer hover:opacity-75"
              >
                −
              </button>
              <input
                type="number"
                value={node.size ?? 24}
                onChange={(e) => onUpdateAttr({ size: Math.max(6, Number(e.target.value) || 16) })}
                className="w-11 text-center bg-transparent outline-none text-[11px]"
              />
              <button
                type="button"
                onClick={() => onUpdateAttr({ size: (node.size ?? 24) + 2 })}
                className="px-1.5 py-0.5 cursor-pointer hover:opacity-75"
              >
                +
              </button>
            </div>

            <select
              value={String(node.weight ?? 600)}
              onChange={(e) => onUpdateAttr({ weight: e.target.value })}
              className="px-1.5 py-1 border rounded-sm bg-transparent text-[11px] outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              title="Font weight"
            >
              {[400, 500, 600, 700, 800].map((w) => (
                <option key={w} value={w} style={{ backgroundColor: 'var(--panel)', color: 'var(--ink)' }}>
                  W{w}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1 cursor-pointer" title="Text color">
              <input
                type="color"
                value={normalizeColorInput(currentFill)}
                onChange={(e) => onUpdateAttr({ fill: e.target.value.toUpperCase() })}
                className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
              />
            </label>

            <label className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--muted)' }} title="Letter spacing">
              <span>Trk</span>
              <input
                type="number"
                value={node.tracking ?? 0}
                onChange={(e) => onUpdateAttr({ tracking: Number(e.target.value) || 0 })}
                className="w-10 px-1 py-0.5 border rounded-sm bg-transparent outline-none text-[11px]"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
            </label>
          </>
        )}

        {/* Pill & Button Properties */}
        {isPillOrBtn && (
          <>
            <input
              type="text"
              value={node.label}
              onChange={(e) => onUpdateText(e.target.value)}
              placeholder="Label..."
              className="w-36 px-2 py-1 border rounded-sm bg-transparent text-[11.5px] font-sans outline-none focus:border-[var(--accent)]"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
            />
            <label className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--muted)' }}>
              <span>BG</span>
              <input
                type="color"
                value={normalizeColorInput(node.bg ?? (node.kind === 'button' ? '#FF3B30' : '#1E293B'))}
                onChange={(e) => onUpdateAttr({ bg: e.target.value.toUpperCase() })}
                className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--muted)' }}>
              <span>Txt</span>
              <input
                type="color"
                value={normalizeColorInput(node.color ?? '#FFFFFF')}
                onChange={(e) => onUpdateAttr({ color: e.target.value.toUpperCase() })}
                className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
              />
            </label>
          </>
        )}

        {/* Icon / Barcode / Frame / Divider Color */}
        {isColorAccent && (
          <label className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--muted)' }}>
            <span>Color</span>
            <input
              type="color"
              value={normalizeColorInput(node.color ?? '#FFFFFF')}
              onChange={(e) => onUpdateAttr({ color: e.target.value.toUpperCase() })}
              className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
            />
          </label>
        )}

        {/* Card Properties */}
        {isCard && (
          <>
            <label className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--muted)' }}>
              <span>BG</span>
              <input
                type="color"
                value={normalizeColorInput(node.bg ?? '#161B22')}
                onChange={(e) => onUpdateAttr({ bg: e.target.value.toUpperCase() })}
                className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--muted)' }}>
              <span>Rx</span>
              <input
                type="number"
                min={0}
                value={node.rx ?? 16}
                onChange={(e) => onUpdateAttr({ rx: Math.max(0, Number(e.target.value) || 0) })}
                className="w-10 px-1 py-0.5 border rounded-sm bg-transparent outline-none text-[11px]"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
            </label>
          </>
        )}

        {/* Shape Properties */}
        {isShape && (
          <>
            {node.kind !== 'line' && (
              <div className="flex items-center gap-1">
                <span className="text-[10px]" style={{ color: 'var(--muted)' }}>Fill</span>
                <input
                  type="color"
                  value={normalizeColorInput(currentFill)}
                  onChange={(e) => onUpdateAttr({ fill: e.target.value.toUpperCase() })}
                  className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
                  title="Fill color"
                />
                <button
                  type="button"
                  onClick={() => onUpdateAttr({ fill: currentFill === 'none' ? '#D97757' : 'none' })}
                  className="px-1.5 py-0.5 text-[10px] border rounded-sm cursor-pointer"
                  style={{
                    borderColor: 'var(--border)',
                    color: currentFill === 'none' ? 'var(--accent)' : 'var(--muted)',
                  }}
                >
                  {currentFill === 'none' ? 'None ✓' : 'None'}
                </button>
              </div>
            )}

            <div className="flex items-center gap-1">
              <span className="text-[10px]" style={{ color: 'var(--muted)' }}>Strk</span>
              <input
                type="color"
                value={normalizeColorInput(currentStroke)}
                onChange={(e) => onUpdateAttr({ stroke: e.target.value.toUpperCase(), sw: currentSw || 2 })}
                className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
                title="Stroke color"
              />
              <input
                type="number"
                min={0}
                step={0.5}
                value={currentStroke && currentStroke !== 'none' ? currentSw : 0}
                onChange={(e) => {
                  const v = Math.max(0, Number(e.target.value) || 0);
                  onUpdateAttr({ sw: v, stroke: v === 0 ? undefined : currentStroke || '#111111' });
                }}
                className="w-10 px-1 py-0.5 border rounded-sm bg-transparent outline-none text-[11px]"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                title="Stroke width"
              />
            </div>

            {node.kind === 'rect' && (
              <label className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--muted)' }} title="Corner radius">
                <span>Rx</span>
                <input
                  type="number"
                  min={0}
                  value={node.rx ?? 0}
                  onChange={(e) => onUpdateAttr({ rx: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-10 px-1 py-0.5 border rounded-sm bg-transparent outline-none text-[11px]"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                />
              </label>
            )}
          </>
        )}

        {/* Image Properties */}
        {isImage && (
          <>
            <select
              value={node.fit ?? 'contain'}
              onChange={(e) => onUpdateAttr({ fit: e.target.value })}
              className="px-1.5 py-1 border rounded-sm bg-transparent text-[11px] outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              <option value="contain" style={{ backgroundColor: 'var(--panel)', color: 'var(--ink)' }}>Contain</option>
              <option value="cover" style={{ backgroundColor: 'var(--panel)', color: 'var(--ink)' }}>Cover</option>
              <option value="fill" style={{ backgroundColor: 'var(--panel)', color: 'var(--ink)' }}>Stretch</option>
            </select>

            <label className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--muted)' }} title="Corner radius">
              <span>Rx</span>
              <input
                type="number"
                min={0}
                value={node.rx ?? 0}
                onChange={(e) => onUpdateAttr({ rx: Math.max(0, Number(e.target.value) || 0) })}
                className="w-10 px-1 py-0.5 border rounded-sm bg-transparent outline-none text-[11px]"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
            </label>

            <input
              ref={replaceInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onReplaceImage(file);
              }}
            />
            <button
              type="button"
              onClick={() => replaceInputRef.current?.click()}
              className="px-2 py-0.5 border rounded-sm cursor-pointer hover:opacity-80 text-[11px]"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              Replace Image
            </button>
          </>
        )}

        {/* Opacity (All nodes) */}
        <label className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--muted)' }} title="Opacity">
          <span>Op</span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={currentOp}
            onChange={(e) => onUpdateAttr({ op: Number(e.target.value) })}
            className="w-14 accent-[var(--accent)] cursor-pointer"
          />
        </label>

        <span className="w-[1px] h-4" style={{ backgroundColor: 'var(--border)' }} />

        {/* History & Block Actions */}
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          className="px-1.5 py-0.5 border rounded-sm cursor-pointer disabled:opacity-35"
          style={{ borderColor: 'var(--border)' }}
          title="Undo (Ctrl+Z)"
        >
          ↶
        </button>
        <button
          type="button"
          disabled={!canRedo}
          onClick={onRedo}
          className="px-1.5 py-0.5 border rounded-sm cursor-pointer disabled:opacity-35"
          style={{ borderColor: 'var(--border)' }}
          title="Redo (Ctrl+Shift+Z)"
        >
          ↷
        </button>
        <button
          type="button"
          onClick={onDuplicate}
          className="px-2 py-0.5 border rounded-sm cursor-pointer hover:opacity-80 text-[11px]"
          style={{ borderColor: 'var(--border)' }}
          title="Duplicate (Ctrl+D)"
        >
          Dup
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="px-2 py-0.5 border rounded-sm cursor-pointer hover:opacity-80 text-[11px]"
          style={{ borderColor: '#ef4444', color: '#ef4444' }}
          title="Delete (Del)"
        >
          Del
        </button>
      </div>
    </div>
  );
};
