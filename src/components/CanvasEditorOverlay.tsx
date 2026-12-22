import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ElementNode } from '@openuidev/lang-core';
import {
  findNodeById,
  getEffectiveAdjust,
  type AdjustPatch,
  type EffectiveAdjust,
} from '../engine/treeOps';
import { COMPONENT_LABELS } from '../engine/schemaIntrospect';
import type { FormatSpec } from '../engine/types';

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface SiblingRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  cx: number;
  cy: number;
}

interface StyleSnapshot {
  transform: string;
  translate: string;
  rotate: string;
  scale: string;
  transformOrigin: string;
}

interface DragState {
  mode: 'move' | 'resize' | 'rotate' | 'crop';
  nodeId: string;
  pointerId: number;
  startX: number;
  startY: number;
  base: EffectiveAdjust;
  rectLogical: Rect;
  targetEl: HTMLElement;
  previewEl: HTMLElement;
  isWrapper: boolean;
  origStyle: StyleSnapshot;
  moved: boolean;
  handle?: string;
  centerClient?: { x: number; y: number };
  startAngle?: number;
  siblings: SiblingRect[];
  current: {
    dx: number;
    dy: number;
    scaleX: number;
    scaleY: number;
    rotate: number;
    focalX?: number;
    focalY?: number;
  };
}

interface EditingTextState {
  nodeId: string;
  propKey: string;
  value: string;
  original: string;
  rect: Rect;
  fontSize: number;
}

export interface CanvasEditorOverlayProps {
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  artboardCaptureRef: React.RefObject<HTMLDivElement | null>;
  root: ElementNode | null;
  sourceCode: string;
  selectedNodeId: string | null;
  zoom: number;
  formatSpec: FormatSpec;
  cropMode: boolean;
  panMode?: boolean;
  disabled?: boolean;
  onSelect: (nodeId: string | null) => void;
  onAdjust: (nodeId: string, patch: AdjustPatch) => void;
  onUpdateProp: (nodeId: string, key: string, value: unknown) => void;
  onUpdateProps: (nodeId: string, patch: Record<string, unknown>) => void;
}

const HANDLE_DEFS: Array<{
  dir: string;
  x: number;
  y: number;
  cursor: string;
}> = [
  { dir: 'nw', x: 0, y: 0, cursor: 'nwse-resize' },
  { dir: 'n', x: 0.5, y: 0, cursor: 'ns-resize' },
  { dir: 'ne', x: 1, y: 0, cursor: 'nesw-resize' },
  { dir: 'e', x: 1, y: 0.5, cursor: 'ew-resize' },
  { dir: 'se', x: 1, y: 1, cursor: 'nwse-resize' },
  { dir: 's', x: 0.5, y: 1, cursor: 'ns-resize' },
  { dir: 'sw', x: 0, y: 1, cursor: 'nesw-resize' },
  { dir: 'w', x: 0, y: 0.5, cursor: 'ew-resize' },
];

function cssEscapeId(id: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(id);
  }
  return id.replace(/["\\]/g, '\\$&');
}

function clamp(min: number, max: number, val: number): number {
  return Math.max(min, Math.min(max, val));
}

function round(val: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(val * factor) / factor;
}

function snapshotStyle(el: HTMLElement): StyleSnapshot {
  return {
    transform: el.style.transform,
    translate: el.style.translate,
    rotate: el.style.rotate,
    scale: el.style.scale,
    transformOrigin: el.style.transformOrigin,
  };
}

function restoreStyle(el: HTMLElement, snap: StyleSnapshot): void {
  el.style.transform = snap.transform;
  el.style.translate = snap.translate;
  el.style.rotate = snap.rotate;
  el.style.scale = snap.scale;
  el.style.transformOrigin = snap.transformOrigin;
}

function editableTextProp(node: ElementNode): string | null {
  const type = node.typeName;
  if (type === 'MetaStrip') return 'left';
  if (type === 'LogoLockup') return 'wordmark';
  if (type === 'BarcodeTag') return 'label';
  if (type === 'PhotoFrame') return 'overlayText';
  if (
    typeof node.props?.text === 'string' ||
    ['DisplayType', 'VerticalType', 'EditorialCopy', 'KineticRepeat', 'StickerBadge', 'ArcText'].includes(type)
  ) {
    return 'text';
  }
  return null;
}

const CONTAINER_NODE_TYPES = new Set([
  'Canvas',
  'Adjust',
  'EditorialGrid',
  'BentoPoster',
  'SplitPanels',
  'LayeredStage',
  'GlassCard',
  'AuraMesh',
]);

// Full-bleed non-interactive overlays sit above content at high z-index (17–20)
// and span 100% of the artboard. Skipping them in direct canvas hit-testing stops
// them from hijacking clicks meant for headlines, photos, badges, and logos;
// users can still select/edit them anytime from the Layers panel.
const DECOR_OVERLAY_NODE_TYPES = new Set([
  'CropMarks',
  'TextureOverlay',
  'CrosshairHUD',
]);

interface HitCandidate {
  id: string;
  el: HTMLElement;
  typeName: string;
  isContainer: boolean;
  slotRank: number;
  zIndex: number;
  area: number;
  domOrder: number;
}

function getEffectiveZIndex(el: HTMLElement): number {
  let curr: HTMLElement | null = el;
  let best = 0;
  let depth = 0;
  while (curr && depth < 6) {
    if (curr.getAttribute('data-testid') === 'egaku-canvas-artboard') break;
    const rawZ = curr.style.zIndex;
    if (rawZ && rawZ !== 'auto') {
      const n = Number(rawZ);
      if (Number.isFinite(n)) best = Math.max(best, n);
    }
    curr = curr.parentElement;
    depth++;
  }
  return best;
}

function getLayerSlotRank(el: HTMLElement): number {
  const slotEl = el.closest('[data-layer-slot]') as HTMLElement | null;
  if (!slotEl) return 0;
  const slot = slotEl.getAttribute('data-layer-slot');
  if (slot === 'front') return 3;
  if (slot === 'subject') return 2;
  if (slot === 'back') return 1;
  return 0;
}

/**
 * Geometric hit-tester across all rendered artboard layers.
 * Works regardless of CSS pointer-events: none or mix-blend-mode so every
 * overlapping text, Japanese spine, badge, and photo inside LayeredStage is selectable.
 */
function hitTestNodesAtPoint(
  artboard: HTMLElement,
  clientX: number,
  clientY: number
): HitCandidate[] {
  const elements = artboard.querySelectorAll<HTMLElement>('[data-node-id]');
  const hits: HitCandidate[] = [];
  const seenIds = new Set<string>();
  const pad = 2;

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const id = el.getAttribute('data-node-id') ?? '';
    const typeName = el.getAttribute('data-node-type') ?? '';
    if (
      !id ||
      id === 'root' ||
      typeName === 'Canvas' ||
      typeName === 'Adjust' ||
      DECOR_OVERLAY_NODE_TYPES.has(typeName)
    ) {
      continue;
    }
    if (seenIds.has(id)) continue;

    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (
      clientX < r.left - pad ||
      clientX > r.right + pad ||
      clientY < r.top - pad ||
      clientY > r.bottom + pad
    ) {
      continue;
    }

    seenIds.add(id);
    hits.push({
      id,
      el,
      typeName,
      isContainer: CONTAINER_NODE_TYPES.has(typeName),
      slotRank: getLayerSlotRank(el),
      zIndex: getEffectiveZIndex(el),
      area: r.width * r.height,
      domOrder: i,
    });
  }

  hits.sort((a, b) => {
    // 1. Prefer real content/leaf nodes over full-stage containers
    if (a.isContainer !== b.isContainer) return a.isContainer ? 1 : -1;
    // 2. Respect LayeredStage depth: front (3) > subject (2) > back (1) > default (0)
    if (a.slotRank !== b.slotRank) return b.slotRank - a.slotRank;
    // 3. Respect explicit Adjust / CSS z-index
    if (a.zIndex !== b.zIndex) return b.zIndex - a.zIndex;
    // 4. Smaller overlapping element (e.g. badge/spine/headline over photo) wins
    const maxArea = Math.max(a.area, b.area, 1);
    if (Math.min(a.area, b.area) / maxArea < 0.78) {
      return a.area - b.area;
    }
    // 5. Later DOM paint order sits visually on top
    return b.domOrder - a.domOrder;
  });

  return hits;
}

export const CanvasEditorOverlay: React.FC<CanvasEditorOverlayProps> = (props) => {
  const {
    wrapperRef,
    artboardCaptureRef,
    root,
    sourceCode,
    selectedNodeId,
    zoom,
    formatSpec,
    cropMode,
    disabled,
  } = props;

  const propsRef = useRef(props);
  propsRef.current = props;

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [selRect, setSelRect] = useState<Rect | null>(null);
  const [guides, setGuides] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const [draggingMode, setDraggingMode] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<EditingTextState | null>(null);
  const editingTextRef = useRef<EditingTextState | null>(null);
  const [liveFocal, setLiveFocal] = useState<{ x: number; y: number } | null>(null);
  const lastClickRef = useRef<{ x: number; y: number; index: number; idsKey: string } | null>(null);
  const cycleOnReleaseRef = useRef<{ nextId: string; pointerId: number } | null>(null);

  const getArtboard = useCallback((): HTMLElement | null => {
    return (
      (artboardCaptureRef.current?.querySelector(
        '[data-testid="egaku-canvas-artboard"]'
      ) as HTMLElement | null) ?? null
    );
  }, [artboardCaptureRef]);

  const getNodeEl = useCallback(
    (id: string): HTMLElement | null => {
      const artboard = getArtboard();
      if (!artboard) return null;
      return artboard.querySelector(
        `[data-node-id="${cssEscapeId(id)}"]`
      ) as HTMLElement | null;
    },
    [getArtboard]
  );

  const getWrapperEl = useCallback(
    (wrapperId: string | null): HTMLElement | null => {
      if (!wrapperId) return null;
      const artboard = getArtboard();
      if (!artboard) return null;
      return artboard.querySelector(
        `[data-node-id="${cssEscapeId(wrapperId)}"]`
      ) as HTMLElement | null;
    },
    [getArtboard]
  );

  const measureElement = useCallback((el: HTMLElement) => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const overlayRect = overlay.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const next: Rect = {
      left: r.left - overlayRect.left,
      top: r.top - overlayRect.top,
      width: r.width,
      height: r.height,
    };
    setSelRect((prev) => {
      if (
        prev &&
        Math.abs(prev.left - next.left) < 0.25 &&
        Math.abs(prev.top - next.top) < 0.25 &&
        Math.abs(prev.width - next.width) < 0.25 &&
        Math.abs(prev.height - next.height) < 0.25
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const measureSelection = useCallback(() => {
    const { selectedNodeId: selectedId } = propsRef.current;
    if (!selectedId || selectedId === 'root') {
      setSelRect(null);
      return;
    }
    const el = getNodeEl(selectedId);
    if (!el) {
      setSelRect(null);
      return;
    }
    measureElement(el);
  }, [getNodeEl, measureElement]);

  // Re-measure whenever selection, tree, zoom, or format changes
  useLayoutEffect(() => {
    if (editingTextRef.current) return;
    let raf1 = 0;
    let raf2 = 0;
    const schedule = () => {
      raf1 = window.requestAnimationFrame(() => {
        measureSelection();
        raf2 = window.requestAnimationFrame(() => measureSelection());
      });
    };
    schedule();
    let ro: ResizeObserver | null = null;
    let roRaf = 0;
    const artboard = getArtboard();
    const selectedEl = selectedNodeId && selectedNodeId !== 'root' ? getNodeEl(selectedNodeId) : null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (roRaf) window.cancelAnimationFrame(roRaf);
        roRaf = window.requestAnimationFrame(() => {
          roRaf = 0;
          measureSelection();
        });
      });
      if (artboard) ro.observe(artboard);
      if (selectedEl) ro.observe(selectedEl);
    }
    const onFonts = () => measureSelection();
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(onFonts).catch(() => {});
      document.fonts.addEventListener?.('loadingdone', onFonts);
    }
    window.addEventListener('resize', onFonts);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      if (roRaf) window.cancelAnimationFrame(roRaf);
      ro?.disconnect();
      if (typeof document !== 'undefined' && 'fonts' in document) {
        document.fonts.removeEventListener?.('loadingdone', onFonts);
      }
      window.removeEventListener('resize', onFonts);
    };
  }, [root, sourceCode, selectedNodeId, zoom, formatSpec, getArtboard, getNodeEl, measureSelection]);

  // Clear stale overlay while dragging previews use manual measurement
  const collectSiblings = useCallback(
    (selectedEl: HTMLElement): SiblingRect[] => {
      const artboard = getArtboard();
      if (!artboard) return [];
      const { zoom: z } = propsRef.current;
      const rootRect = artboard.getBoundingClientRect();
      const out: SiblingRect[] = [];
      const nodes = artboard.querySelectorAll<HTMLElement>('[data-node-id]');
      let count = 0;
      for (const el of Array.from(nodes)) {
        if (el === artboard || el === selectedEl) continue;
        if (el.contains(selectedEl) || selectedEl.contains(el)) continue;
        if (el.getAttribute('data-node-type') === 'Canvas') continue;
        if (el.getAttribute('data-node-type') === 'Adjust') continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const left = (r.left - rootRect.left) / z;
        const top = (r.top - rootRect.top) / z;
        const width = r.width / z;
        const height = r.height / z;
        out.push({
          left,
          top,
          right: left + width,
          bottom: top + height,
          cx: left + width / 2,
          cy: top + height / 2,
        });
        count++;
        if (count >= 80) break;
      }
      return out;
    },
    [getArtboard]
  );

  const applyPreview = useCallback(
    (
      drag: DragState,
      values: { dx: number; dy: number; scaleX: number; scaleY: number; rotate: number }
    ) => {
      const { formatSpec: spec } = propsRef.current;
      const tx = (values.dx / 100) * spec.width;
      const ty = (values.dy / 100) * spec.height;
      const parts: string[] = [];
      if (Math.abs(tx) > 0.001 || Math.abs(ty) > 0.001) {
        parts.push(`translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px)`);
      }
      if (Math.abs(values.scaleX - 1) > 0.0001 || Math.abs(values.scaleY - 1) > 0.0001) {
        parts.push(`scale(${values.scaleX.toFixed(4)}, ${values.scaleY.toFixed(4)})`);
      }
      if (Math.abs(values.rotate) > 0.001) {
        parts.push(`rotate(${values.rotate.toFixed(2)}deg)`);
      }
      const transform = parts.length > 0 ? parts.join(' ') : 'none';
      if (drag.isWrapper) {
        drag.previewEl.style.transform = transform;
        drag.previewEl.style.transformOrigin = 'center center';
      } else {
        drag.previewEl.style.translate = `${tx.toFixed(2)}px ${ty.toFixed(2)}px`;
        drag.previewEl.style.rotate = `${values.rotate.toFixed(2)}deg`;
        drag.previewEl.style.scale = `${values.scaleX.toFixed(4)} ${values.scaleY.toFixed(4)}`;
        drag.previewEl.style.transformOrigin = 'center center';
      }
    },
    []
  );

  const beginDrag = useCallback(
    (
      mode: DragState['mode'],
      nodeId: string,
      e: PointerEvent | React.PointerEvent,
      extra?: {
        handle?: string;
        centerClient?: { x: number; y: number };
        startAngle?: number;
      }
    ) => {
      const { root: tree, zoom: z } = propsRef.current;
      const artboard = getArtboard();
      if (!tree || !artboard) return;
      const el = getNodeEl(nodeId);
      if (!el) return;
      const base = getEffectiveAdjust(tree, nodeId);
      const rootRect = artboard.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const rectLogical: Rect = {
        left: (elRect.left - rootRect.left) / z,
        top: (elRect.top - rootRect.top) / z,
        width: elRect.width / z,
        height: elRect.height / z,
      };
      const wrapperEl = getWrapperEl(base.wrapperId);
      const previewEl = wrapperEl ?? el;
      dragRef.current = {
        mode,
        nodeId,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        base,
        rectLogical,
        targetEl: el,
        previewEl,
        isWrapper: Boolean(wrapperEl),
        origStyle: snapshotStyle(previewEl),
        moved: false,
        handle: extra?.handle,
        centerClient: extra?.centerClient,
        startAngle: extra?.startAngle,
        siblings: mode === 'move' ? collectSiblings(el) : [],
        current: {
          dx: base.dx,
          dy: base.dy,
          scaleX: base.scaleX,
          scaleY: base.scaleY,
          rotate: base.rotate,
        },
      };
      document.body.style.userSelect = 'none';
      setDraggingMode(mode);
    },
    [collectSiblings, getArtboard, getNodeEl, getWrapperEl]
  );

  const finishDrag = useCallback(
    (commit: boolean) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      restoreStyle(drag.previewEl, drag.origStyle);
      document.body.style.userSelect = '';
      setDraggingMode(null);
      setGuides({ v: [], h: [] });
      const { onAdjust, onUpdateProps } = propsRef.current;
      if (commit && drag.moved) {
        const cur = drag.current;
        if (drag.mode === 'move') {
          onAdjust(drag.nodeId, { dx: round(cur.dx, 3), dy: round(cur.dy, 3) });
        } else if (drag.mode === 'resize') {
          onAdjust(drag.nodeId, {
            dx: round(cur.dx, 3),
            dy: round(cur.dy, 3),
            scaleX: round(cur.scaleX, 4),
            scaleY: round(cur.scaleY, 4),
          });
        } else if (drag.mode === 'rotate') {
          onAdjust(drag.nodeId, { rotate: round(cur.rotate, 2) });
        } else if (drag.mode === 'crop') {
          onUpdateProps(drag.nodeId, {
            focalX: round(cur.focalX ?? 50, 1),
            focalY: round(cur.focalY ?? 50, 1),
          });
          window.requestAnimationFrame(() => setLiveFocal(null));
        }
      }
      window.requestAnimationFrame(() => measureSelection());
    },
    [measureSelection]
  );

  // Native pointer/wheel/dblclick handlers on the scaled wrapper
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const isEditorUi = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      Boolean(target.closest('[data-editor-ui="true"], input, textarea, select, [contenteditable="true"]'));

    const beginCropAt = (id: string, e: PointerEvent) => {
      beginDrag('crop', id, e);
      const drag = dragRef.current;
      if (!drag) return;
      const rect = drag.targetEl.getBoundingClientRect();
      const fx = clamp(0, 100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100);
      const fy = clamp(0, 100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100);
      const img = drag.targetEl.querySelector('img');
      if (img) img.style.objectPosition = `${fx}% ${fy}%`;
      drag.current.focalX = fx;
      drag.current.focalY = fy;
      drag.moved = true;
      setLiveFocal({ x: fx, y: fy });
    };

    const onPointerDown = (e: PointerEvent) => {
      const p = propsRef.current;
      if (p.disabled || p.panMode) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const target = e.target as HTMLElement;
      // Crop mode hit layer sits above all sibling layers so the selected
      // PhotoFrame can receive focal drags even when text/overlays sit on top.
      if (p.cropMode && target.closest('[data-crop-hit="true"]')) {
        const id = p.selectedNodeId;
        if (!id) return;
        const node = p.root ? findNodeById(p.root, id) : null;
        if (!node || node.typeName !== 'PhotoFrame') return;
        e.preventDefault();
        e.stopPropagation();
        beginCropAt(id, e);
        return;
      }
      if (isEditorUi(target)) return;
      const artboard = getArtboard();
      if (!artboard || !artboard.contains(target)) return;

      const hits = hitTestNodesAtPoint(artboard, e.clientX, e.clientY);
      if (hits.length === 0) {
        lastClickRef.current = null;
        cycleOnReleaseRef.current = null;
        p.onSelect(null);
        return;
      }

      const idsKey = hits.map((h) => h.id).join('|');
      const prevClick = lastClickRef.current;
      const sameSpot =
        Boolean(prevClick) &&
        prevClick!.idsKey === idsKey &&
        Math.hypot(e.clientX - prevClick!.x, e.clientY - prevClick!.y) <= 6;

      let chosen = hits[0];
      cycleOnReleaseRef.current = null;

      if (e.altKey && hits.length > 1) {
        // Alt+Click jumps straight to the next overlapping layer underneath.
        const currentIdx = p.selectedNodeId
          ? hits.findIndex((h) => h.id === p.selectedNodeId)
          : 0;
        const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % hits.length : 1;
        chosen = hits[nextIdx];
        lastClickRef.current = { x: e.clientX, y: e.clientY, index: nextIdx, idsKey };
      } else if (
        sameSpot &&
        hits.length > 1 &&
        p.selectedNodeId &&
        hits.some((h) => h.id === p.selectedNodeId)
      ) {
        // Repeated click on the same overlapping spot cycles down on release (only if not dragged).
        const currentIdx = hits.findIndex((h) => h.id === p.selectedNodeId);
        const nextIdx = (currentIdx + 1) % hits.length;
        chosen = hits[currentIdx];
        cycleOnReleaseRef.current = { nextId: hits[nextIdx].id, pointerId: e.pointerId };
        lastClickRef.current = { x: e.clientX, y: e.clientY, index: currentIdx, idsKey };
      } else if (
        p.selectedNodeId &&
        p.cropMode &&
        hits.some((h) => h.id === p.selectedNodeId && h.typeName === 'PhotoFrame')
      ) {
        chosen = hits.find((h) => h.id === p.selectedNodeId)!;
        lastClickRef.current = {
          x: e.clientX,
          y: e.clientY,
          index: hits.indexOf(chosen),
          idsKey,
        };
      } else {
        lastClickRef.current = { x: e.clientX, y: e.clientY, index: 0, idsKey };
      }

      const id = chosen.id;
      e.preventDefault();
      e.stopPropagation();
      p.onSelect(id);

      const node = p.root ? findNodeById(p.root, id) : null;
      if (!node) return;

      if (p.cropMode && node.typeName === 'PhotoFrame' && id === p.selectedNodeId) {
        beginCropAt(id, e);
        return;
      }

      beginDrag('move', id, e);
    };

    const onDblClick = (e: MouseEvent) => {
      const p = propsRef.current;
      if (p.disabled || p.panMode) return;
      const target = e.target as HTMLElement;
      if (isEditorUi(target)) return;
      const artboard = getArtboard();
      if (!artboard || !p.root || !artboard.contains(target)) return;
      const hits = hitTestNodesAtPoint(artboard, e.clientX, e.clientY);
      const editableHit = hits.find((h) => {
        const n = findNodeById(p.root!, h.id);
        return n ? Boolean(editableTextProp(n)) : false;
      });
      if (!editableHit) return;
      const id = editableHit.id;
      const nodeEl = editableHit.el;
      const node = findNodeById(p.root, id);
      if (!node) return;
      const propKey = editableTextProp(node);
      if (!propKey) return;
      const overlay = overlayRef.current;
      if (!overlay) return;
      e.preventDefault();
      e.stopPropagation();
      const overlayRect = overlay.getBoundingClientRect();
      const r = nodeEl.getBoundingClientRect();
      const rect: Rect = {
        left: r.left - overlayRect.left,
        top: r.top - overlayRect.top,
        width: r.width,
        height: r.height,
      };
      const currentValue =
        typeof node.props?.[propKey] === 'string' ? String(node.props[propKey]) : '';
      const next: EditingTextState = {
        nodeId: id,
        propKey,
        value: currentValue,
        original: currentValue,
        rect,
        fontSize: clamp(12, 40, Math.min(26, rect.height * 0.42)),
      };
      editingTextRef.current = next;
      setEditingText(next);
      p.onSelect(id);
    };

    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      const p = propsRef.current;
      const { zoom: z, formatSpec: spec } = p;
      const dxC = e.clientX - drag.startX;
      const dyC = e.clientY - drag.startY;
      if (Math.abs(dxC) > 1.5 || Math.abs(dyC) > 1.5) drag.moved = true;

      if (drag.mode === 'move') {
        const dxL = dxC / z;
        const dyL = dyC / z;
        let newLeft = drag.rectLogical.left + dxL;
        let newTop = drag.rectLogical.top + dyL;
        const w = drag.rectLogical.width;
        const h = drag.rectLogical.height;
        const W = spec.width;
        const H = spec.height;
        const threshold = 6 / Math.max(0.2, z);

        const vTargets = new Set<number>([0, W / 2, W]);
        const hTargets = new Set<number>([0, H / 2, H]);
        for (const s of drag.siblings) {
          vTargets.add(s.left);
          vTargets.add(s.cx);
          vTargets.add(s.right);
          hTargets.add(s.top);
          hTargets.add(s.cy);
          hTargets.add(s.bottom);
        }

        let bestV: { delta: number; line: number } | null = null;
        for (const t of vTargets) {
          for (const edge of [newLeft, newLeft + w / 2, newLeft + w]) {
            const diff = t - edge;
            if (Math.abs(diff) <= threshold && (!bestV || Math.abs(diff) < Math.abs(bestV.delta))) {
              bestV = { delta: diff, line: t };
            }
          }
        }
        let bestH: { delta: number; line: number } | null = null;
        for (const t of hTargets) {
          for (const edge of [newTop, newTop + h / 2, newTop + h]) {
            const diff = t - edge;
            if (Math.abs(diff) <= threshold && (!bestH || Math.abs(diff) < Math.abs(bestH.delta))) {
              bestH = { delta: diff, line: t };
            }
          }
        }
        if (bestV) newLeft += bestV.delta;
        if (bestH) newTop += bestH.delta;
        setGuides({
          v: bestV ? [bestV.line] : [],
          h: bestH ? [bestH.line] : [],
        });

        const cur = {
          ...drag.current,
          dx: drag.base.dx + ((newLeft - drag.rectLogical.left) / W) * 100,
          dy: drag.base.dy + ((newTop - drag.rectLogical.top) / H) * 100,
        };
        drag.current = cur;
        applyPreview(drag, cur);
        measureElement(drag.targetEl);
        return;
      }

      if (drag.mode === 'resize') {
        const dxL = dxC / z;
        const dyL = dyC / z;
        const dir = drag.handle ?? '';
        const sx = dir.includes('e') ? 1 : dir.includes('w') ? -1 : 0;
        const sy = dir.includes('s') ? 1 : dir.includes('n') ? -1 : 0;
        const W = spec.width;
        const H = spec.height;
        let scaleX = drag.base.scaleX;
        let scaleY = drag.base.scaleY;
        let dx = drag.base.dx;
        let dy = drag.base.dy;

        if (sx !== 0 && drag.rectLogical.width > 1) {
          const k = Math.max(0.05, 1 + (sx * dxL) / drag.rectLogical.width);
          scaleX = clamp(0.1, 10, drag.base.scaleX * k);
          dx = drag.base.dx + (dxL / 2 / W) * 100;
        }
        if (sy !== 0 && drag.rectLogical.height > 1) {
          const k = Math.max(0.05, 1 + (sy * dyL) / drag.rectLogical.height);
          scaleY = clamp(0.1, 10, drag.base.scaleY * k);
          dy = drag.base.dy + (dyL / 2 / H) * 100;
        }
        if (e.shiftKey && sx !== 0 && sy !== 0) {
          const kx = scaleX / drag.base.scaleX;
          const ky = scaleY / drag.base.scaleY;
          const k = Math.abs(kx - 1) > Math.abs(ky - 1) ? kx : ky;
          scaleX = clamp(0.1, 10, drag.base.scaleX * k);
          scaleY = clamp(0.1, 10, drag.base.scaleY * k);
        }
        const cur = { ...drag.current, dx, dy, scaleX, scaleY };
        drag.current = cur;
        applyPreview(drag, cur);
        measureElement(drag.targetEl);
        return;
      }

      if (drag.mode === 'rotate') {
        const center = drag.centerClient;
        if (!center) return;
        const angle = (Math.atan2(e.clientY - center.y, e.clientX - center.x) * 180) / Math.PI;
        let delta = angle - (drag.startAngle ?? 0);
        while (delta > 180) delta -= 360;
        while (delta < -180) delta += 360;
        let rot = drag.base.rotate + delta;
        const nearest15 = Math.round(rot / 15) * 15;
        if (Math.abs(rot - nearest15) <= 2.5) rot = nearest15;
        rot = round(rot, 2);
        const cur = { ...drag.current, rotate: rot };
        drag.current = cur;
        applyPreview(drag, cur);
        measureElement(drag.targetEl);
        return;
      }

      if (drag.mode === 'crop') {
        const rect = drag.targetEl.getBoundingClientRect();
        const fx = clamp(0, 100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100);
        const fy = clamp(0, 100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100);
        const img = drag.targetEl.querySelector('img');
        if (img) img.style.objectPosition = `${fx}% ${fy}%`;
        drag.current.focalX = fx;
        drag.current.focalY = fy;
        setLiveFocal({ x: fx, y: fy });
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      const cycle = cycleOnReleaseRef.current;
      cycleOnReleaseRef.current = null;
      const wasMoved = drag.moved;
      finishDrag(true);
      if (!wasMoved && cycle && cycle.pointerId === e.pointerId) {
        propsRef.current.onSelect(cycle.nextId);
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      finishDrag(false);
    };

    const onWheel = (e: WheelEvent) => {
      const p = propsRef.current;
      if (!p.cropMode || p.disabled || p.panMode) return;
      const selectedId = p.selectedNodeId;
      if (!selectedId || selectedId === 'root' || !p.root) return;
      const node = findNodeById(p.root, selectedId);
      if (!node || node.typeName !== 'PhotoFrame') return;
      const nodeEl = getNodeEl(selectedId);
      if (!nodeEl) return;
      const target = e.target as Node;
      const cropHit =
        target instanceof HTMLElement && Boolean(target.closest('[data-crop-hit="true"]'));
      if (!nodeEl.contains(target) && !cropHit) return;
      e.preventDefault();
      const currentZoom = Number(node.props?.zoom ?? 1);
      const nextZoom = round(
        clamp(1, 4, currentZoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12)),
        2
      );
      if (nextZoom === currentZoom) return;
      p.onUpdateProp(selectedId, 'zoom', nextZoom);
    };

    wrapper.addEventListener('pointerdown', onPointerDown);
    wrapper.addEventListener('dblclick', onDblClick);
    wrapper.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    return () => {
      wrapper.removeEventListener('pointerdown', onPointerDown);
      wrapper.removeEventListener('dblclick', onDblClick);
      wrapper.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [
    wrapperRef,
    getArtboard,
    getNodeEl,
    beginDrag,
    finishDrag,
    applyPreview,
    measureElement,
  ]);

  // Reset inline text editor when selection changes away
  useEffect(() => {
    if (editingTextRef.current && editingTextRef.current.nodeId !== selectedNodeId) {
      commitTextEdit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNodeId]);

  const commitTextEdit = () => {
    const ed = editingTextRef.current;
    if (!ed) return;
    editingTextRef.current = null;
    setEditingText(null);
    if (ed.value !== ed.original) {
      propsRef.current.onUpdateProp(ed.nodeId, ed.propKey, ed.value);
    }
  };

  const cancelTextEdit = () => {
    editingTextRef.current = null;
    setEditingText(null);
  };

  const startHandleDrag = (
    e: React.PointerEvent,
    mode: 'resize' | 'rotate',
    dir?: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const p = propsRef.current;
    if (p.disabled || !p.selectedNodeId || p.selectedNodeId === 'root') return;
    if (mode === 'resize') {
      beginDrag('resize', p.selectedNodeId, e, { handle: dir });
      return;
    }
    const overlay = overlayRef.current;
    if (!overlay || !selRect) return;
    const overlayRect = overlay.getBoundingClientRect();
    const centerClient = {
      x: overlayRect.left + selRect.left + selRect.width / 2,
      y: overlayRect.top + selRect.top + selRect.height / 2,
    };
    const startAngle =
      (Math.atan2(e.clientY - centerClient.y, e.clientX - centerClient.x) * 180) / Math.PI;
    beginDrag('rotate', p.selectedNodeId, e, { centerClient, startAngle });
  };

  const selectedNode = root && selectedNodeId ? findNodeById(root, selectedNodeId) : null;
  const showSelection =
    Boolean(selRect) &&
    Boolean(selectedNodeId) &&
    selectedNodeId !== 'root' &&
    selectedNode?.typeName !== 'Canvas' &&
    !disabled &&
    !props.panMode;
  const isCropTarget = Boolean(
    cropMode && selectedNode && selectedNode.typeName === 'PhotoFrame'
  );
  const focalX = liveFocal?.x ?? Number(selectedNode?.props?.focalX ?? 50);
  const focalY = liveFocal?.y ?? Number(selectedNode?.props?.focalY ?? 50);

  return (
    <div
      ref={overlayRef}
      data-testid="selection-overlay"
      data-export-ignore="true"
      className="absolute inset-0 z-30 pointer-events-none"
      style={{ overflow: 'visible' }}
    >
      {/* Snap guides */}
      {guides.v.map((line) => (
        <div
          key={`v-${line}`}
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-px bg-[var(--accent)]"
          style={{ left: `${line * zoom}px`, opacity: 0.9 }}
        />
      ))}
      {guides.h.map((line) => (
        <div
          key={`h-${line}`}
          aria-hidden="true"
          className="absolute left-0 right-0 h-px bg-[var(--accent)]"
          style={{ top: `${line * zoom}px`, opacity: 0.9 }}
        />
      ))}

      {/* Selection box */}
      {showSelection && selRect ? (
        <>
          <div
            aria-hidden="true"
            className="absolute border-2 border-[var(--accent)]"
            style={{
              left: selRect.left,
              top: selRect.top,
              width: selRect.width,
              height: selRect.height,
              boxShadow: '0 0 0 1px rgba(255,255,255,0.7)',
            }}
          />
          {!isCropTarget && !draggingMode ? (
            <div
              className="absolute px-1.5 py-0.5 bg-[var(--accent)] text-[var(--surface)] text-[10px] whitespace-nowrap"
              style={{
                left: selRect.left,
                top: Math.max(0, selRect.top - 20),
              }}
            >
              {COMPONENT_LABELS[selectedNode?.typeName ?? ''] ?? selectedNode?.typeName}
              {selectedNode ? ' · drag to move · double-click to edit' : ''}
            </div>
          ) : null}

          {isCropTarget ? (
            <>
              <div
                data-crop-hit="true"
                aria-label="Drag to set focal point"
                className="absolute cursor-crosshair"
                style={{
                  left: selRect.left,
                  top: selRect.top,
                  width: selRect.width,
                  height: selRect.height,
                  pointerEvents: 'auto',
                  touchAction: 'none',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute w-4 h-4 rounded-full border-2 border-[var(--accent)] bg-[var(--surface)]/70 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{
                  left: selRect.left + (selRect.width * focalX) / 100,
                  top: selRect.top + (selRect.height * focalY) / 100,
                }}
              />
              <div
                data-editor-ui="true"
                className="absolute left-1/2 -translate-x-1/2 bottom-3 px-3 py-1.5 bg-[var(--accent)] text-[var(--accent-contrast)] text-[11px] whitespace-nowrap shadow-lg"
              >
                Crop mode: drag inside photo to set focal point · scroll to zoom (
                {Number(selectedNode?.props?.zoom ?? 1).toFixed(2)}×)
              </div>
            </>
          ) : (
            <>
              {/* Resize handles */}
              {!draggingMode || draggingMode === 'resize'
                ? HANDLE_DEFS.map((h) => (
                    <div
                      key={h.dir}
                      data-editor-ui="true"
                      data-editor-handle={h.dir}
                      role="button"
                      aria-label={`Resize ${h.dir}`}
                      onPointerDown={(e) => startHandleDrag(e, 'resize', h.dir)}
                      className="absolute w-[10px] h-[10px] bg-[var(--surface)] border-2 border-[var(--accent)] -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
                      style={{
                        left: selRect.left + selRect.width * h.x,
                        top: selRect.top + selRect.height * h.y,
                        cursor: h.cursor,
                        touchAction: 'none',
                      }}
                    />
                  ))
                : null}

              {/* Rotate handle */}
              {!draggingMode || draggingMode === 'rotate' ? (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute w-px bg-[var(--accent)]"
                    style={{
                      left: selRect.left + selRect.width / 2,
                      top: Math.max(0, selRect.top - 24),
                      height: 24,
                    }}
                  />
                  <div
                    data-editor-ui="true"
                    data-editor-handle="rotate"
                    role="button"
                    aria-label="Rotate"
                    onPointerDown={(e) => startHandleDrag(e, 'rotate')}
                    className="absolute w-[14px] h-[14px] rounded-full bg-[var(--surface)] border-2 border-[var(--accent)] -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-grab"
                    style={{
                      left: selRect.left + selRect.width / 2,
                      top: Math.max(0, selRect.top - 28),
                      touchAction: 'none',
                    }}
                  />
                </>
              ) : null}
            </>
          )}
        </>
      ) : null}

      {/* Inline text editor */}
      {editingText ? (
        <textarea
          data-editor-ui="true"
          data-testid="inline-text-editor"
          autoFocus
          value={editingText.value}
          onChange={(e) => {
            const next = { ...editingText, value: e.target.value };
            editingTextRef.current = next;
            setEditingText(next);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape') {
              e.preventDefault();
              cancelTextEdit();
            } else if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              commitTextEdit();
            }
          }}
          onBlur={() => commitTextEdit()}
          style={{
            position: 'absolute',
            left: editingText.rect.left,
            top: editingText.rect.top,
            width: Math.max(140, editingText.rect.width),
            minHeight: Math.max(36, editingText.rect.height),
            fontSize: `${editingText.fontSize}px`,
            lineHeight: 1.25,
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            background: 'rgba(255,255,255,0.97)',
            border: '2px solid var(--accent)',
            boxShadow: '0 8px 28px rgba(17,17,17,0.22)',
            color: 'var(--ink)',
            padding: '6px 8px',
            resize: 'both',
            outline: 'none',
            zIndex: 5,
            pointerEvents: 'auto',
          }}
          placeholder="Type text…"
        />
      ) : null}
    </div>
  );
};
