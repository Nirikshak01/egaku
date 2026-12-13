import React, { useMemo, useRef, useState } from 'react';
import {
  deleteLayerBlock,
  duplicateLayerBlock,
  extractLayerBlocks,
  reorderLayerBlock,
  toggleLineHidden,
  type OpenUIAst,
} from '@egaku/core';

interface XRayDrawerProps {
  open: boolean;
  ouiString: string;
  svgString: string;
  ast: OpenUIAst;
  selectedLine: number | null;
  lockedLines: Set<number>;
  onSelectLine: (line: number | null) => void;
  onToggleLock: (line: number) => void;
  onCommitOui: (next: string, pushHistory?: boolean) => void;
}

type InspectorTab = 'layers' | 'oui' | 'svg';

function renderHighlightedLine(line: string): React.ReactNode {
  if (!line.trim()) return '\n';
  const parts = line.split(/("[^"]*"|#[0-9a-fA-F]{3,8}\b)/g);
  let isFirstWord = true;

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('"') && part.endsWith('"')) {
      return (
        <span key={idx} style={{ color: 'var(--syn-str)' }}>
          {part}
        </span>
      );
    }
    if (/^#[0-9a-fA-F]{3,8}$/.test(part)) {
      return (
        <span key={idx} className="inline-flex items-center">
          <span
            className="inline-block w-2 h-2 mr-0.5 border align-middle"
            style={{ backgroundColor: part, borderColor: 'var(--border)' }}
          />
          <span style={{ color: 'var(--syn-num)' }}>{part}</span>
        </span>
      );
    }

    const subTokens = part.split(/(\s+)/);
    return subTokens.map((tok, sIdx) => {
      if (!tok || /^\s+$/.test(tok)) return tok;
      if (isFirstWord) {
        isFirstWord = false;
        return (
          <span key={`${idx}-${sIdx}`} style={{ color: 'var(--syn-cmd)', fontWeight: 600 }}>
            {tok}
          </span>
        );
      }
      const eqIdx = tok.indexOf('=');
      if (eqIdx > 0) {
        return (
          <span key={`${idx}-${sIdx}`}>
            <span style={{ color: 'var(--syn-attr)' }}>{tok.slice(0, eqIdx + 1)}</span>
            <span style={{ color: 'var(--ink)' }}>{tok.slice(eqIdx + 1)}</span>
          </span>
        );
      }
      if (/^-?\d+(\.\d+)?(,-?\d+(\.\d+)?)*$/.test(tok)) {
        return (
          <span key={`${idx}-${sIdx}`} style={{ color: 'var(--syn-num)' }}>
            {tok}
          </span>
        );
      }
      return tok;
    });
  });
}

export const XRayDrawer: React.FC<XRayDrawerProps> = ({
  open,
  ouiString,
  svgString,
  ast,
  selectedLine,
  lockedLines,
  onSelectLine,
  onToggleLock,
  onCommitOui,
}) => {
  const [tab, setTab] = useState<InspectorTab>('layers');
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [dragBlockIdx, setDragBlockIdx] = useState<number | null>(null);
  const overlayRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const blocks = useMemo(() => extractLayerBlocks(ouiString), [ouiString]);
  // Display top-to-bottom = frontmost layer on top, backmost layer on bottom
  const displayBlocks = useMemo(
    () => blocks.map((b, origIdx) => ({ block: b, origIdx })).reverse(),
    [blocks],
  );

  if (!open) return null;

  const lines = ouiString.split('\n');

  const selectedBlockOrigIdx =
    selectedLine !== null
      ? blocks.findIndex((b) => selectedLine >= b.lineStart && selectedLine <= b.lineEnd)
      : -1;

  const syncScroll = (target: HTMLTextAreaElement) => {
    if (overlayRef.current) {
      overlayRef.current.scrollTop = target.scrollTop;
      overlayRef.current.scrollLeft = target.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = target.scrollTop;
    }
  };

  const handleCopySvg = async () => {
    await navigator.clipboard.writeText(svgString);
    setCopiedSvg(true);
    setTimeout(() => setCopiedSvg(false), 1500);
  };

  const handleReorder = (target: 'forward' | 'backward' | 'front' | 'back') => {
    if (selectedBlockOrigIdx < 0) return;
    const next = reorderLayerBlock(ouiString, selectedBlockOrigIdx, target);
    if (next !== ouiString) {
      onCommitOui(next, true);
      // Recompute new lineStart after reorder so selection follows the layer
      const nextBlocks = extractLayerBlocks(next);
      const targetIdx =
        target === 'front'
          ? nextBlocks.length - 1
          : target === 'back'
            ? 0
            : target === 'forward'
              ? Math.min(nextBlocks.length - 1, selectedBlockOrigIdx + 1)
              : Math.max(0, selectedBlockOrigIdx - 1);
      if (nextBlocks[targetIdx]) {
        onSelectLine(nextBlocks[targetIdx].lineStart);
      }
    }
  };

  return (
    <aside
      className="w-[380px] shrink-0 border-l flex flex-col h-full"
      style={{ backgroundColor: 'var(--panel)', borderColor: 'var(--border)' }}
    >
      {/* Tabs Header */}
      <div
        className="px-3 py-2 border-b flex items-center justify-between gap-2"
        style={{ borderColor: 'var(--border)' }}
      >
        <div
          className="flex items-center border rounded-sm overflow-hidden text-xs font-mono"
          style={{ borderColor: 'var(--border)' }}
        >
          {(['layers', 'oui', 'svg'] as InspectorTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="px-2.5 py-1 cursor-pointer transition-colors"
              style={{
                backgroundColor: tab === t ? 'var(--accent)' : 'var(--bg)',
                color: tab === t ? '#ffffff' : 'var(--muted)',
              }}
            >
              {t === 'layers' ? `Layers (${blocks.length})` : t === 'oui' ? 'OpenUI Lang' : 'Raw SVG'}
            </button>
          ))}
        </div>

        {tab === 'oui' && (
          <span className="text-[11px] font-mono" style={{ color: 'var(--muted)' }}>
            {lines.length}L • Live
          </span>
        )}
        {tab === 'svg' && (
          <button
            type="button"
            onClick={() => void handleCopySvg()}
            className="text-[11px] font-mono px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            {copiedSvg ? 'Copied ✓' : 'Copy SVG'}
          </button>
        )}
      </div>

      {/* Layers Tab */}
      {tab === 'layers' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Quick Z-Index Stacking Controls */}
          <div
            className="px-3 py-2 border-b flex items-center justify-between text-[11px] font-mono"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
          >
            <span style={{ color: 'var(--muted)' }}>
              {selectedBlockOrigIdx >= 0 ? 'Layer Order' : 'Select layer to reorder'}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={selectedBlockOrigIdx < 0 || selectedBlockOrigIdx === blocks.length - 1}
                onClick={() => handleReorder('front')}
                className="px-1.5 py-0.5 border rounded-sm cursor-pointer disabled:opacity-35"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                title="Bring to Front"
              >
                ⤒ Front
              </button>
              <button
                type="button"
                disabled={selectedBlockOrigIdx < 0 || selectedBlockOrigIdx === blocks.length - 1}
                onClick={() => handleReorder('forward')}
                className="px-1.5 py-0.5 border rounded-sm cursor-pointer disabled:opacity-35"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                title="Bring Forward"
              >
                ↑
              </button>
              <button
                type="button"
                disabled={selectedBlockOrigIdx <= 0}
                onClick={() => handleReorder('backward')}
                className="px-1.5 py-0.5 border rounded-sm cursor-pointer disabled:opacity-35"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                title="Send Backward"
              >
                ↓
              </button>
              <button
                type="button"
                disabled={selectedBlockOrigIdx <= 0}
                onClick={() => handleReorder('back')}
                className="px-1.5 py-0.5 border rounded-sm cursor-pointer disabled:opacity-35"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                title="Send to Back"
              >
                ⤓ Back
              </button>
            </div>
          </div>

          {/* Stacking List (Front -> Back) */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {displayBlocks.length === 0 ? (
              <div className="text-xs font-mono text-center py-8" style={{ color: 'var(--muted)' }}>
                No visual layers yet. Use + Text, + Rect, + Image, or generate via prompt.
              </div>
            ) : (
              displayBlocks.map(({ block, origIdx }) => {
                const isSelected =
                  selectedLine !== null &&
                  selectedLine >= block.lineStart &&
                  selectedLine <= block.lineEnd;
                const isLocked = lockedLines.has(block.lineStart);

                return (
                  <div
                    key={`${block.lineStart}-${origIdx}`}
                    draggable
                    onDragStart={() => setDragBlockIdx(origIdx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragBlockIdx !== null && dragBlockIdx !== origIdx) {
                        const next = reorderLayerBlock(ouiString, dragBlockIdx, origIdx);
                        onCommitOui(next, true);
                      }
                      setDragBlockIdx(null);
                    }}
                    onClick={() => onSelectLine(block.lineStart)}
                    className="group px-2.5 py-2 border rounded-sm flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    style={{
                      borderColor: isSelected ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg)',
                      opacity: block.hidden ? 0.55 : 1,
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="px-1.5 py-0.5 text-[10px] font-mono font-semibold border rounded-sm shrink-0"
                        style={{
                          borderColor: 'var(--border)',
                          color: isSelected ? 'var(--accent)' : 'var(--muted)',
                          backgroundColor: 'var(--panel)',
                        }}
                      >
                        {block.badge}
                      </span>
                      <span
                        className="text-xs font-mono truncate"
                        style={{ color: 'var(--ink)' }}
                      >
                        {block.label}
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0 text-[11px] font-mono"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const next = toggleLineHidden(ouiString, block.lineStart);
                          onCommitOui(next, true);
                        }}
                        className="px-1 py-0.5 rounded-sm cursor-pointer hover:opacity-75"
                        style={{ color: block.hidden ? 'var(--accent)' : 'var(--muted)' }}
                        title={block.hidden ? 'Show layer' : 'Hide layer'}
                      >
                        {block.hidden ? '○' : '◉'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleLock(block.lineStart)}
                        className="px-1 py-0.5 rounded-sm cursor-pointer hover:opacity-75"
                        style={{ color: isLocked ? 'var(--accent)' : 'var(--muted)' }}
                        title={isLocked ? 'Unlock layer' : 'Lock layer'}
                      >
                        {isLocked ? '🔒' : '🔓'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const { nextOui, newLineIndex } = duplicateLayerBlock(
                            ouiString,
                            block.lineStart,
                            block.lineEnd,
                          );
                          onCommitOui(nextOui, true);
                          onSelectLine(newLineIndex);
                        }}
                        className="px-1 py-0.5 rounded-sm cursor-pointer opacity-0 group-hover:opacity-100 hover:opacity-75"
                        style={{ color: 'var(--ink)' }}
                        title="Duplicate layer"
                      >
                        ⧉
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = deleteLayerBlock(ouiString, block.lineStart, block.lineEnd);
                          onCommitOui(next, true);
                          if (isSelected) onSelectLine(null);
                        }}
                        className="px-1 py-0.5 rounded-sm cursor-pointer opacity-0 group-hover:opacity-100 hover:opacity-75"
                        style={{ color: '#ef4444' }}
                        title="Delete layer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div
            className="px-3 py-2 border-t text-[11px] font-mono flex items-center justify-between"
            style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
          >
            <span>Top = Frontmost • Drag to reorder</span>
            <span>
              {ast.canvas.width}×{ast.canvas.height}
            </span>
          </div>
        </div>
      )}

      {/* OpenUI Lang Editor Tab */}
      {tab === 'oui' && (
        <div className="flex-1 flex min-h-0 relative overflow-hidden">
          <div
            ref={gutterRef}
            className="w-10 shrink-0 py-3 pr-2 text-right font-mono text-[12px] leading-[1.6] select-none overflow-hidden border-r"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--bg)',
              color: 'var(--muted)',
            }}
          >
            {lines.map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>

          <div className="flex-1 relative min-w-0 h-full overflow-hidden">
            <pre
              ref={overlayRef}
              aria-hidden="true"
              className="absolute inset-0 m-0 p-3 font-mono text-[12.5px] leading-[1.6] whitespace-pre overflow-hidden pointer-events-none"
              style={{ color: 'var(--ink)' }}
            >
              {lines.map((line, i) => (
                <div key={i}>{renderHighlightedLine(line)}</div>
              ))}
            </pre>
            <textarea
              value={ouiString}
              onChange={(e) => onCommitOui(e.target.value, false)}
              onScroll={(e) => syncScroll(e.currentTarget)}
              spellCheck={false}
              wrap="off"
              className="absolute inset-0 w-full h-full p-3 font-mono text-[12.5px] leading-[1.6] bg-transparent text-transparent caret-current outline-none resize-none overflow-auto whitespace-pre"
              style={{ caretColor: 'var(--accent)' }}
              placeholder="canvas 512 512 #FAFAFA"
            />
          </div>
        </div>
      )}

      {/* Raw SVG Tab */}
      {tab === 'svg' && (
        <pre
          className="flex-1 p-3.5 m-0 font-mono text-[12px] leading-[1.6] overflow-auto whitespace-pre"
          style={{ color: 'var(--ink-secondary)', backgroundColor: 'var(--bg)' }}
        >
          {svgString}
        </pre>
      )}
    </aside>
  );
};
