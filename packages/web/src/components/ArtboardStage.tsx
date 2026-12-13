import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { updateLineTokens, type SceneNode } from '@egaku/core';
import { ImagePickerPopover } from './ImagePickerPopover';
import { PropertiesBar } from './PropertiesBar';

export type InsertBlockKind = 'text' | 'rect' | 'circle' | 'line' | 'icon' | 'pill' | 'star' | 'barcode' | 'frame';

interface ArtboardStageProps {
  interactiveSvgString: string;
  exportSvgString: string;
  ouiString: string;
  canvasWidth: number;
  canvasHeight: number;
  selectedLine: number | null;
  selectedNode: SceneNode | null;
  lockedLines: Set<number>;
  canUndo: boolean;
  canRedo: boolean;
  onSelectLine: (line: number | null) => void;
  onCommitOui: (nextOui: string, pushHistory?: boolean) => void;
  onLiveOui: (nextOui: string) => void;
  onInsertBlock: (kind: InsertBlockKind) => void;
  onUploadImage: (file: File) => void;
  onInsertImageUrl: (url: string, label?: string) => void;
  onReplaceImage: (file: File) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

type GridMode = 'dots' | 'checker' | 'clean';
type HandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface BBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type DragState =
  | { mode: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
  | {
      mode: 'move';
      lineIndex: number;
      node: SceneNode;
      startClientX: number;
      startClientY: number;
      origBBox: BBox;
      baseOui: string;
      origTranslate: [number, number];
    }
  | {
      mode: 'resize';
      dir: HandleDir;
      lineIndex: number;
      node: SceneNode;
      startClientX: number;
      startClientY: number;
      origBBox: BBox;
      baseOui: string;
    }
  | {
      mode: 'rotate';
      lineIndex: number;
      centerX: number;
      centerY: number;
      baseOui: string;
    };

function parseTranslate(tf?: string): [number, number] {
  if (!tf) return [0, 0];
  const m = tf.match(/translate\(\s*([-\d.]+)(?:[\s,]+([-\d.]+))?\s*\)/i);
  if (!m) return [0, 0];
  return [Number(m[1]) || 0, Number(m[2]) || 0];
}

function setTranslateInTransform(tf: string | undefined, tx: number, ty: number): string {
  const clean = (tf ?? '').replace(/translate\([^)]*\)\s*/gi, '').trim();
  const tr = `translate(${Math.round(tx)}, ${Math.round(ty)})`;
  return clean ? `${tr} ${clean}` : tr;
}

export const ArtboardStage: React.FC<ArtboardStageProps> = ({
  interactiveSvgString,
  exportSvgString,
  ouiString,
  canvasWidth,
  canvasHeight,
  selectedLine,
  selectedNode,
  lockedLines,
  canUndo,
  canRedo,
  onSelectLine,
  onCommitOui,
  onLiveOui,
  onInsertBlock,
  onUploadImage,
  onInsertImageUrl,
  onReplaceImage,
  onDuplicateSelected,
  onDeleteSelected,
  onUndo,
  onRedo,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgHostRef = useRef<HTMLDivElement>(null);
  const [imagePopoverOpen, setImagePopoverOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const [viewport, setViewport] = useState({ width: 800, height: 640 });
  const [userZoom, setUserZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [gridMode, setGridMode] = useState<GridMode>('dots');
  const [copied, setCopied] = useState(false);
  const [pngScale, setPngScale] = useState<1 | 2>(2);

  const [selBox, setSelBox] = useState<BBox | null>(null);
  const [snapGuides, setSnapGuides] = useState<{ vx?: number; hy?: number }>({});
  const [editingText, setEditingText] = useState<{ lineIndex: number; value: string; box: BBox } | null>(null);

  const dragRef = useRef<DragState | null>(null);
  const latestOuiRef = useRef(ouiString);
  latestOuiRef.current = ouiString;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setViewport({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitScale = useMemo(() => {
    const availW = Math.max(200, viewport.width * 0.78);
    const availH = Math.max(200, (viewport.height - 90) * 0.78);
    return Math.min(availW / Math.max(1, canvasWidth), availH / Math.max(1, canvasHeight), 1.5);
  }, [viewport.width, viewport.height, canvasWidth, canvasHeight]);

  useEffect(() => {
    setUserZoom(1);
    setPan({ x: 0, y: 0 });
  }, [canvasWidth, canvasHeight]);

  const effectiveScale = fitScale * userZoom;

  const measureSelectedBox = useCallback(() => {
    if (selectedLine === null || !svgHostRef.current) {
      setSelBox(null);
      return;
    }
    const svgEl = svgHostRef.current.querySelector('svg');
    const targetEl = svgHostRef.current.querySelector(`[data-oui-line="${selectedLine}"]`);
    if (!svgEl || !targetEl) {
      setSelBox(null);
      return;
    }
    const svgRect = svgEl.getBoundingClientRect();
    const elRect = targetEl.getBoundingClientRect();
    if (svgRect.width <= 0) return;

    const scale = svgRect.width / Math.max(1, canvasWidth);
    setSelBox({
      x: (elRect.left - svgRect.left) / scale,
      y: (elRect.top - svgRect.top) / scale,
      w: Math.max(6, elRect.width / scale),
      h: Math.max(6, elRect.height / scale),
    });
  }, [selectedLine, canvasWidth]);

  useEffect(() => {
    const raf = requestAnimationFrame(measureSelectedBox);
    return () => cancelAnimationFrame(raf);
  }, [measureSelectedBox, interactiveSvgString, effectiveScale, pan]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setUserZoom((z) => Math.max(0.2, Math.min(5, Number((z + delta).toFixed(2)))));
  };

  const clientToCanvas = (clientX: number, clientY: number): { x: number; y: number } => {
    const svgEl = svgHostRef.current?.querySelector('svg');
    if (!svgEl) return { x: 0, y: 0 };
    const rect = svgEl.getBoundingClientRect();
    const scale = rect.width / Math.max(1, canvasWidth);
    return {
      x: (clientX - rect.left) / scale,
      y: (clientY - rect.top) / scale,
    };
  };

  const startMoveOrPan = (e: React.PointerEvent) => {
    if (e.button !== 0 || editingText) return;
    const target = e.target as HTMLElement | null;
    const hitEl = target?.closest?.('[data-oui-line]') as HTMLElement | null;

    if (hitEl) {
      const lineIdx = Number(hitEl.getAttribute('data-oui-line'));
      if (Number.isInteger(lineIdx) && !lockedLines.has(lineIdx)) {
        e.stopPropagation();
        onSelectLine(lineIdx);

        // Compute current box immediately for smooth drag
        const svgEl = svgHostRef.current?.querySelector('svg');
        let origBox: BBox = selBox ?? { x: 0, y: 0, w: 40, h: 40 };
        if (svgEl) {
          const sr = svgEl.getBoundingClientRect();
          const er = hitEl.getBoundingClientRect();
          const sc = sr.width / Math.max(1, canvasWidth);
          origBox = {
            x: (er.left - sr.left) / sc,
            y: (er.top - sr.top) / sc,
            w: Math.max(6, er.width / sc),
            h: Math.max(6, er.height / sc),
          };
        }

        // If already selected node matches, start drag immediately
        if (selectedNode && selectedNode.lineIndex === lineIdx) {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          dragRef.current = {
            mode: 'move',
            lineIndex: lineIdx,
            node: selectedNode,
            startClientX: e.clientX,
            startClientY: e.clientY,
            origBBox: origBox,
            baseOui: ouiString,
            origTranslate: parseTranslate(selectedNode.transform),
          };
        }
        return;
      }
    }

    // Clicked empty canvas -> deselect and allow pan
    if (selectedLine !== null) {
      onSelectLine(null);
    }
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const startResize = (dir: HandleDir, e: React.PointerEvent) => {
    e.stopPropagation();
    if (!selectedNode || selectedNode.lineIndex === undefined || !selBox) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode: 'resize',
      dir,
      lineIndex: selectedNode.lineIndex,
      node: selectedNode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origBBox: selBox,
      baseOui: ouiString,
    };
  };

  const startRotate = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!selectedNode || selectedNode.lineIndex === undefined || !selBox) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode: 'rotate',
      lineIndex: selectedNode.lineIndex,
      centerX: selBox.x + selBox.w / 2,
      centerY: selBox.y + selBox.h / 2,
      baseOui: ouiString,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;

    if (drag.mode === 'pan') {
      setPan({
        x: drag.origPanX + (e.clientX - drag.startX),
        y: drag.origPanY + (e.clientY - drag.startY),
      });
      return;
    }

    if (drag.mode === 'move') {
      let dx = (e.clientX - drag.startClientX) / effectiveScale;
      let dy = (e.clientY - drag.startClientY) / effectiveScale;

      // Smart alignment snap guides to canvas center & edges
      const SNAP = 6;
      const nextCenterX = drag.origBBox.x + dx + drag.origBBox.w / 2;
      const nextCenterY = drag.origBBox.y + dy + drag.origBBox.h / 2;
      let vx: number | undefined;
      let hy: number | undefined;

      if (Math.abs(nextCenterX - canvasWidth / 2) < SNAP) {
        dx += canvasWidth / 2 - nextCenterX;
        vx = canvasWidth / 2;
      } else if (Math.abs(drag.origBBox.x + dx) < SNAP) {
        dx -= drag.origBBox.x + dx;
        vx = 0;
      } else if (Math.abs(drag.origBBox.x + dx + drag.origBBox.w - canvasWidth) < SNAP) {
        dx += canvasWidth - (drag.origBBox.x + dx + drag.origBBox.w);
        vx = canvasWidth;
      }

      if (Math.abs(nextCenterY - canvasHeight / 2) < SNAP) {
        dy += canvasHeight / 2 - nextCenterY;
        hy = canvasHeight / 2;
      } else if (Math.abs(drag.origBBox.y + dy) < SNAP) {
        dy -= drag.origBBox.y + dy;
        hy = 0;
      } else if (Math.abs(drag.origBBox.y + dy + drag.origBBox.h - canvasHeight) < SNAP) {
        dy += canvasHeight - (drag.origBBox.y + dy + drag.origBBox.h);
        hy = canvasHeight;
      }

      setSnapGuides({ vx, hy });

      const n = drag.node;
      let nextOui = drag.baseOui;
      if (
        n.kind === 'rect' ||
        n.kind === 'image' ||
        n.kind === 'text' ||
        n.kind === 'pill' ||
        n.kind === 'button' ||
        n.kind === 'barcode' ||
        n.kind === 'frame' ||
        n.kind === 'card' ||
        n.kind === 'divider'
      ) {
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: {
            1: Math.round(n.x + dx),
            2: Math.round(n.y + dy),
          },
        });
      } else if (n.kind === 'icon') {
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: {
            2: Math.round(n.x + dx),
            3: Math.round(n.y + dy),
          },
        });
      } else if (n.kind === 'circle' || n.kind === 'ellipse' || n.kind === 'text_arc' || n.kind === 'star') {
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: {
            1: Math.round(n.cx + dx),
            2: Math.round(n.cy + dy),
          },
        });
      } else if (n.kind === 'line') {
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: {
            1: Math.round(n.x1 + dx),
            2: Math.round(n.y1 + dy),
            3: Math.round(n.x2 + dx),
            4: Math.round(n.y2 + dy),
          },
        });
      } else {
        const tf = setTranslateInTransform(n.transform, drag.origTranslate[0] + dx, drag.origTranslate[1] + dy);
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          attrs: { transform: tf },
        });
      }
      onLiveOui(nextOui);
      return;
    }

    if (drag.mode === 'resize') {
      const dx = (e.clientX - drag.startClientX) / effectiveScale;
      const dy = (e.clientY - drag.startClientY) / effectiveScale;
      const n = drag.node;
      const dir = drag.dir;

      let nextOui = drag.baseOui;
      if (n.kind === 'rect' || n.kind === 'image' || n.kind === 'barcode' || n.kind === 'frame' || n.kind === 'card') {
        let nx = n.x;
        let ny = n.y;
        let nw = n.w;
        let nh = n.h;
        if (dir.includes('e')) nw = Math.max(12, n.w + dx);
        if (dir.includes('s')) nh = Math.max(12, n.h + dy);
        if (dir.includes('w')) {
          const w = Math.max(12, n.w - dx);
          nx = n.x + (n.w - w);
          nw = w;
        }
        if (dir.includes('n')) {
          const h = Math.max(12, n.h - dy);
          ny = n.y + (n.h - h);
          nh = h;
        }
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: {
            1: Math.round(nx),
            2: Math.round(ny),
            3: Math.round(nw),
            4: Math.round(nh),
          },
        });
      } else if (n.kind === 'icon') {
        const delta = Math.abs(dx) > Math.abs(dy) ? (dir.includes('w') ? -dx : dx) : dir.includes('n') ? -dy : dy;
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: { 4: Math.max(12, Math.round(n.size + delta)) },
        });
      } else if (n.kind === 'star') {
        const delta = Math.abs(dx) > Math.abs(dy) ? (dir.includes('w') ? -dx : dx) : dir.includes('n') ? -dy : dy;
        const nOuter = Math.max(10, Math.round(n.rOuter + delta / 2));
        const ratio = n.rInner / Math.max(1, n.rOuter);
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: { 3: nOuter, 4: Math.max(4, Math.round(nOuter * ratio)) },
        });
      } else if (n.kind === 'circle') {
        const delta = Math.abs(dx) > Math.abs(dy) ? (dir.includes('w') ? -dx : dx) : dir.includes('n') ? -dy : dy;
        const nr = Math.max(6, Math.round(n.r + delta / 2));
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: { 3: nr },
        });
      } else if (n.kind === 'ellipse') {
        const sgnX = dir.includes('w') ? -1 : dir.includes('e') ? 1 : 0;
        const sgnY = dir.includes('n') ? -1 : dir.includes('s') ? 1 : 0;
        const nrx = Math.max(6, Math.round(n.rx + (sgnX * dx) / 2));
        const nry = Math.max(6, Math.round(n.ry + (sgnY * dy) / 2));
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: { 3: nrx, 4: nry },
        });
      } else if (n.kind === 'text') {
        const baseSize = n.size ?? 24;
        const scaleDelta = (dir.includes('e') || dir.includes('s') ? dx + dy : -(dx + dy)) / 4;
        const nextSize = Math.max(8, Math.round(baseSize + scaleDelta));
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          attrs: { size: nextSize },
        });
      } else if (n.kind === 'text_arc') {
        const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        const nr = Math.max(16, Math.round(n.r + delta / 2));
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: { 3: nr },
        });
      } else if (n.kind === 'line') {
        let { x1, y1, x2, y2 } = n;
        if (dir.includes('w') || dir.includes('n')) {
          x1 += dx;
          y1 += dy;
        } else {
          x2 += dx;
          y2 += dy;
        }
        nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
          positional: {
            1: Math.round(x1),
            2: Math.round(y1),
            3: Math.round(x2),
            4: Math.round(y2),
          },
        });
      }
      onLiveOui(nextOui);
      return;
    }

    if (drag.mode === 'rotate') {
      const pt = clientToCanvas(e.clientX, e.clientY);
      let angle = (Math.atan2(pt.y - drag.centerY, pt.x - drag.centerX) * 180) / Math.PI + 90;
      if (e.shiftKey) {
        angle = Math.round(angle / 15) * 15;
      } else {
        angle = Math.round(angle);
      }
      const nextOui = updateLineTokens(drag.baseOui, drag.lineIndex, {
        attrs: { rot: angle === 0 ? undefined : angle },
      });
      onLiveOui(nextOui);
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    setSnapGuides({});
    if (drag.mode === 'move' || drag.mode === 'resize' || drag.mode === 'rotate') {
      if (latestOuiRef.current !== drag.baseOui) {
        onCommitOui(latestOuiRef.current, true);
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement | null;
    const hitEl = target?.closest?.('[data-oui-line]') as HTMLElement | null;
    if (!hitEl) return;
    const lineIdx = Number(hitEl.getAttribute('data-oui-line'));
    if (!Number.isInteger(lineIdx) || lockedLines.has(lineIdx)) return;

    if (selectedNode && selectedNode.lineIndex === lineIdx && (selectedNode.kind === 'text' || selectedNode.kind === 'text_arc')) {
      if (selBox) {
        setEditingText({
          lineIndex: lineIdx,
          value: selectedNode.content,
          box: selBox,
        });
      }
    }
  };

  const commitInlineText = () => {
    if (!editingText) return;
    const tokenIdx = selectedNode?.kind === 'text_arc' ? 4 : 3;
    const nextOui = updateLineTokens(ouiString, editingText.lineIndex, {
      quotedContent: { tokenIdx, value: editingText.value },
    });
    onCommitOui(nextOui, true);
    setEditingText(null);
  };

  const resetFit = () => {
    setUserZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const exportSvg = () => {
    const blob = new Blob([exportSvgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'egaku-vector.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPng = () => {
    const img = new Image();
    const svgBlob = new Blob([exportSvgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth * pngScale;
      canvas.height = canvasHeight * pngScale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((pngBlob) => {
          if (pngBlob) {
            const pngUrl = URL.createObjectURL(pngBlob);
            const a = document.createElement('a');
            a.href = pngUrl;
            a.download = `egaku-vector@${pngScale}x.png`;
            a.click();
            URL.revokeObjectURL(pngUrl);
          }
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const copyOpenUI = async () => {
    await navigator.clipboard.writeText(ouiString);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const gridClass =
    gridMode === 'dots' ? 'bg-dot-matrix' : gridMode === 'checker' ? 'bg-checkerboard' : '';

  const handleSize = 8 / effectiveScale;
  const rotOffset = 26 / effectiveScale;

  const HANDLES: { dir: HandleDir; cx: number; cy: number; cursor: string }[] = selBox
    ? [
        { dir: 'nw', cx: selBox.x, cy: selBox.y, cursor: 'nwse-resize' },
        { dir: 'n', cx: selBox.x + selBox.w / 2, cy: selBox.y, cursor: 'ns-resize' },
        { dir: 'ne', cx: selBox.x + selBox.w, cy: selBox.y, cursor: 'nesw-resize' },
        { dir: 'e', cx: selBox.x + selBox.w, cy: selBox.y + selBox.h / 2, cursor: 'ew-resize' },
        { dir: 'se', cx: selBox.x + selBox.w, cy: selBox.y + selBox.h, cursor: 'nwse-resize' },
        { dir: 's', cx: selBox.x + selBox.w / 2, cy: selBox.y + selBox.h, cursor: 'ns-resize' },
        { dir: 'sw', cx: selBox.x, cy: selBox.y + selBox.h, cursor: 'nesw-resize' },
        { dir: 'w', cx: selBox.x, cy: selBox.y + selBox.h / 2, cursor: 'ew-resize' },
      ]
    : [];

  return (
    <main
      ref={containerRef}
      className="flex-1 relative overflow-hidden flex flex-col h-full select-none"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      {/* Top-Left Block Creation & Image Upload Strip */}
      <div className="absolute top-3 left-3 z-30 pointer-events-none">
        <div
          className="pointer-events-auto px-2 py-1 border rounded-sm flex items-center gap-1 text-[11px] font-mono"
          style={{
            backgroundColor: 'var(--panel)',
            borderColor: 'var(--border)',
            boxShadow: 'var(--dock-shadow)',
            color: 'var(--ink)',
          }}
        >
          <button
            type="button"
            onClick={() => onInsertBlock('text')}
            className="px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)' }}
          >
            + Text
          </button>
          <button
            type="button"
            onClick={() => onInsertBlock('rect')}
            className="px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)' }}
          >
            + Rect
          </button>
          <button
            type="button"
            onClick={() => onInsertBlock('circle')}
            className="px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)' }}
          >
            + Circle
          </button>
          <button
            type="button"
            onClick={() => onInsertBlock('line')}
            className="px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)' }}
          >
            + Line
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setMoreMenuOpen((o) => !o);
                setImagePopoverOpen(false);
              }}
              className="px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80"
              style={{ borderColor: 'var(--border)', color: moreMenuOpen ? 'var(--accent)' : 'var(--ink)' }}
            >
              + Pro ▾
            </button>
            {moreMenuOpen && (
              <div
                className="absolute top-9 left-0 z-40 w-36 border rounded-sm shadow-lg p-1 flex flex-col gap-0.5"
                style={{
                  backgroundColor: 'var(--panel)',
                  borderColor: 'var(--border)',
                  boxShadow: 'var(--dock-shadow)',
                }}
              >
                {(
                  [
                    ['icon', '+ Icon'],
                    ['pill', '+ Pill'],
                    ['star', '+ Star'],
                    ['barcode', '+ Barcode'],
                    ['frame', '+ Frame'],
                  ] as Array<[InsertBlockKind, string]>
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      onInsertBlock(k);
                      setMoreMenuOpen(false);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-sm cursor-pointer hover:opacity-80"
                    style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setImagePopoverOpen((o) => !o);
              setMoreMenuOpen(false);
            }}
            className="px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80 font-medium"
            style={{ borderColor: 'var(--accent)', color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }}
            title="Upload PNG/SVG, paste URL, or search Open Images"
          >
            + Image
          </button>
        </div>
      </div>

      <ImagePickerPopover
        open={imagePopoverOpen}
        onClose={() => setImagePopoverOpen(false)}
        onUploadFile={onUploadImage}
        onInsertUrl={onInsertImageUrl}
      />

      {/* Contextual Floating Properties Bar */}
      <PropertiesBar
        node={selectedNode}
        canUndo={canUndo}
        canRedo={canRedo}
        onUpdateAttr={(attrs) => {
          if (selectedNode?.lineIndex === undefined) return;
          const next = updateLineTokens(ouiString, selectedNode.lineIndex, { attrs });
          onCommitOui(next, true);
        }}
        onUpdateText={(content) => {
          if (selectedNode?.lineIndex === undefined) return;
          const tokenIdx = selectedNode.kind === 'text_arc' ? 4 : 3;
          const next = updateLineTokens(ouiString, selectedNode.lineIndex, {
            quotedContent: { tokenIdx, value: content },
          });
          onCommitOui(next, false);
        }}
        onReplaceImage={onReplaceImage}
        onDuplicate={onDuplicateSelected}
        onDelete={onDeleteSelected}
        onUndo={onUndo}
        onRedo={onRedo}
      />

      {/* Interactive Vector Stage */}
      <div
        className={`flex-1 w-full h-full flex items-center justify-center cursor-default ${gridClass}`}
        onWheel={handleWheel}
        onPointerDown={startMoveOrPan}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
      >
        <div
          style={{
            width: `${canvasWidth}px`,
            height: `${canvasHeight}px`,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${effectiveScale})`,
            transformOrigin: 'center center',
            transition: dragRef.current ? 'none' : 'transform 90ms cubic-bezier(0.22, 1, 0.36, 1)',
            boxShadow: 'var(--shadow)',
            borderColor: 'var(--border)',
          }}
          className="border shrink-0 relative"
        >
          <div
            ref={svgHostRef}
            className="w-full h-full overflow-hidden [&_svg]:block [&_[data-oui-line]]:cursor-move"
            dangerouslySetInnerHTML={{ __html: interactiveSvgString }}
          />

          {/* Selection Bounding Box, 8 Resize Handles, Rotation Handle & Snap Guides */}
          {(selBox || snapGuides.vx !== undefined || snapGuides.hy !== undefined) && (
            <svg
              viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
              className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            >
              {snapGuides.vx !== undefined && (
                <line
                  x1={snapGuides.vx}
                  y1={0}
                  x2={snapGuides.vx}
                  y2={canvasHeight}
                  stroke="#ec4899"
                  strokeWidth={1 / effectiveScale}
                  strokeDasharray={`${4 / effectiveScale},${3 / effectiveScale}`}
                />
              )}
              {snapGuides.hy !== undefined && (
                <line
                  x1={0}
                  y1={snapGuides.hy}
                  x2={canvasWidth}
                  y2={snapGuides.hy}
                  stroke="#ec4899"
                  strokeWidth={1 / effectiveScale}
                  strokeDasharray={`${4 / effectiveScale},${3 / effectiveScale}`}
                />
              )}

              {selBox && !editingText && (
                <g>
                  <rect
                    x={selBox.x}
                    y={selBox.y}
                    width={selBox.w}
                    height={selBox.h}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={1.5 / effectiveScale}
                  />
                  {/* Rotation stem & handle */}
                  <line
                    x1={selBox.x + selBox.w / 2}
                    y1={selBox.y}
                    x2={selBox.x + selBox.w / 2}
                    y2={selBox.y - rotOffset}
                    stroke="var(--accent)"
                    strokeWidth={1.25 / effectiveScale}
                  />
                  <circle
                    cx={selBox.x + selBox.w / 2}
                    cy={selBox.y - rotOffset}
                    r={5 / effectiveScale}
                    fill="#ffffff"
                    stroke="var(--accent)"
                    strokeWidth={1.5 / effectiveScale}
                    className="pointer-events-auto cursor-grab"
                    onPointerDown={startRotate}
                  />
                  {/* 8 Resize Handles */}
                  {HANDLES.map((h) => (
                    <rect
                      key={h.dir}
                      x={h.cx - handleSize / 2}
                      y={h.cy - handleSize / 2}
                      width={handleSize}
                      height={handleSize}
                      fill="#ffffff"
                      stroke="var(--accent)"
                      strokeWidth={1.5 / effectiveScale}
                      style={{ cursor: h.cursor }}
                      className="pointer-events-auto"
                      onPointerDown={(e) => startResize(h.dir, e)}
                    />
                  ))}
                </g>
              )}
            </svg>
          )}

          {/* Inline Double-Click Text Editor */}
          {editingText && (
            <div
              style={{
                left: `${editingText.box.x}px`,
                top: `${Math.max(0, editingText.box.y - 4)}px`,
                minWidth: `${Math.max(120, editingText.box.w + 24)}px`,
              }}
              className="absolute z-40"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <input
                autoFocus
                type="text"
                value={editingText.value}
                onChange={(e) => setEditingText({ ...editingText, value: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitInlineText();
                  if (e.key === 'Escape') setEditingText(null);
                }}
                onBlur={commitInlineText}
                className="w-full px-2 py-1 text-sm font-mono border-2 outline-none shadow-lg"
                style={{
                  backgroundColor: 'var(--panel)',
                  color: 'var(--ink)',
                  borderColor: 'var(--accent)',
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Floating Bottom Control Dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[95%]">
        <div
          className="pointer-events-auto px-2.5 py-1.5 border rounded-sm flex flex-wrap items-center gap-1.5 text-xs font-mono"
          style={{
            backgroundColor: 'var(--panel)',
            borderColor: 'var(--border)',
            boxShadow: 'var(--dock-shadow)',
          }}
        >
          <button
            type="button"
            onClick={resetFit}
            className="px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
            title="Fit artboard to viewport"
          >
            Fit
          </button>
          <button
            type="button"
            onClick={() => setUserZoom((z) => Math.max(0.2, Number((z - 0.15).toFixed(2))))}
            className="px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            −
          </button>
          <span className="px-1.5 min-w-[46px] text-center" style={{ color: 'var(--muted)' }}>
            {Math.round(userZoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setUserZoom((z) => Math.min(5, Number((z + 0.15).toFixed(2))))}
            className="px-2 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            +
          </button>

          <span className="w-[1px] h-4 mx-0.5" style={{ backgroundColor: 'var(--border)' }} />

          <button
            type="button"
            onClick={() => setGridMode((m) => (m === 'dots' ? 'checker' : m === 'checker' ? 'clean' : 'dots'))}
            className="px-2.5 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
          >
            Grid: {gridMode}
          </button>

          <span className="w-[1px] h-4 mx-0.5" style={{ backgroundColor: 'var(--border)' }} />

          <button
            type="button"
            onClick={() => void copyOpenUI()}
            className="px-2.5 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            {copied ? 'Copied ✓' : 'Copy .oui'}
          </button>
          <button
            type="button"
            onClick={exportSvg}
            className="px-2.5 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            Export .svg
          </button>
          <div className="flex items-center border rounded-sm overflow-hidden" style={{ borderColor: 'var(--accent)' }}>
            <button
              type="button"
              onClick={exportPng}
              className="px-2.5 py-1 text-white font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Export .png
            </button>
            <button
              type="button"
              onClick={() => setPngScale((s) => (s === 2 ? 1 : 2))}
              className="px-2 py-1 cursor-pointer"
              style={{ color: 'var(--accent)', backgroundColor: 'var(--bg)' }}
              title="Toggle PNG DPI scale (1x / 2x)"
            >
              {pngScale}x
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
