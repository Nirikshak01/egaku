import React, {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Icon } from '@iconify/react';
import rough from 'roughjs';
import type { ElementNode } from '@openuidev/lang-core';
import {
  SvgFilters,
  getDuotoneFilterCss,
  getPaperGrainFilterId,
} from './SvgFilters';
import {
  FONT_METRICS,
  FORMAT_TOKENS,
  fontFamilyFor,
  type FormatTokenSet,
} from './tokens';
import {
  FORMAT_SPECS,
  type CanvasFormat,
  type DuotoneFilter,
  type EgakuFont,
  type FormatSpec,
} from './types';

export type MediaQueryResolver = (query: string) => Promise<string | null>;
export type CanvasFitMode = 'width' | 'contain' | 'none';

interface CanvasStageContextValue {
  format: CanvasFormat;
  spec: FormatSpec;
  tokens: FormatTokenSet;
  filterPrefix: string;
}

const DEFAULT_STAGE_CONTEXT: CanvasStageContextValue = {
  format: 'poster-2x3',
  spec: FORMAT_SPECS['poster-2x3'],
  tokens: FORMAT_TOKENS['poster-2x3'],
  filterPrefix: 'egaku',
};

const CanvasStageContext = createContext<CanvasStageContextValue>(
  DEFAULT_STAGE_CONTEXT
);
const MediaResolverContext = createContext<MediaQueryResolver | undefined>(
  undefined
);

function useCanvasStage(): CanvasStageContextValue {
  return useContext(CanvasStageContext);
}

function nodeIdOf(node: ElementNode): string {
  return node.statementId || node.componentId || node.typeName;
}

function unwrapAdjust(node: ElementNode): ElementNode {
  let curr: ElementNode = node;
  let guard = 0;
  while (curr.typeName === 'Adjust' && guard < 8) {
    const child = curr.props?.child;
    if (child && typeof child === 'object' && (child as ElementNode).type === 'element') {
      curr = child as ElementNode;
      guard++;
    } else {
      break;
    }
  }
  return curr;
}

function asNodeList(value: unknown): ElementNode[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is ElementNode =>
        Boolean(item) &&
        typeof item === 'object' &&
        (item as ElementNode).type === 'element'
    );
  }
  if (typeof value === 'object' && (value as ElementNode).type === 'element') {
    return [value as ElementNode];
  }
  return [];
}

function stringSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function nodeContainsVisualHero(node: ElementNode): boolean {
  const inner = unwrapAdjust(node);
  if (
    inner.typeName === 'PhotoFrame' ||
    inner.typeName === 'GeoShape' ||
    inner.typeName === 'AuraMesh' ||
    inner.typeName === 'GlassCard' ||
    inner.typeName === 'ArcText' ||
    inner.typeName === 'SplitPanels' ||
    inner.typeName === 'LayeredStage' ||
    inner.typeName === 'BentoPoster' ||
    inner.typeName === 'KineticRepeat' ||
    inner.typeName === 'VerticalType'
  ) {
    return true;
  }
  if (inner.typeName === 'EditorialGrid') {
    const children = asNodeList(inner.props?.children);
    return children.some(nodeContainsVisualHero);
  }
  return false;
}

function isGrowableBodyNode(node: ElementNode, format: CanvasFormat): boolean {
  const inner = unwrapAdjust(node);
  if (
    inner.typeName === 'SplitPanels' ||
    inner.typeName === 'LayeredStage' ||
    inner.typeName === 'BentoPoster' ||
    inner.typeName === 'GlassCard' ||
    inner.typeName === 'PhotoFrame' ||
    inner.typeName === 'GeoShape' ||
    inner.typeName === 'AuraMesh' ||
    inner.typeName === 'ArcText' ||
    inner.typeName === 'KineticRepeat'
  ) {
    return true;
  }
  if (inner.typeName === 'LogoLockup' && format === 'logo-1x1') {
    return true;
  }
  if (inner.typeName === 'EditorialGrid') {
    return nodeContainsVisualHero(inner);
  }
  return false;
}

// ---------------------------------------------------------------------------
// Auto-fit layout constraints
// ---------------------------------------------------------------------------

interface LayoutConstraint {
  el: HTMLElement;
  /** Compare rendered rects. False for ancestors above an Adjust wrapper,
   *  whose translation/rotation is intentional and must not shrink type. */
  checkRect: boolean;
  paddingY: number;
}

function collectLayoutConstraints(el: HTMLElement): LayoutConstraint[] {
  const out: LayoutConstraint[] = [];
  let cur: HTMLElement | null = el.parentElement;
  let aboveAdjust = false;

  while (cur) {
    const cs = getComputedStyle(cur);
    const paddingY =
      (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const isAdjust = cur.getAttribute('data-node-type') === 'Adjust';
    out.push({ el: cur, checkRect: !aboveAdjust && !isAdjust, paddingY });
    if (isAdjust) {
      aboveAdjust = true;
    }
    if (cur.getAttribute('data-testid') === 'egaku-canvas-artboard') {
      break;
    }
    cur = cur.parentElement;
  }
  return out;
}

/**
 * Checks whether `box` overflows any ancestor box. Uses both painted rects
 * (shared transforms) and transform-independent layout heights so manual
 * Adjust moves never trigger spurious type shrinking.
 */
function boxOverflowsConstraints(
  box: HTMLElement,
  constraints: LayoutConstraint[],
  tolerance = 1.5
): boolean {
  const boxRect = box.getBoundingClientRect();
  const boxHeight = box.offsetHeight;

  for (const c of constraints) {
    const el = c.el;
    if (!el.isConnected) continue;

    if (c.checkRect) {
      const er = el.getBoundingClientRect();
      if (er.width > 1 && er.height > 1) {
        const scale = er.width / Math.max(1, el.offsetWidth) || 1;
        const tol = tolerance * scale;
        if (
          boxRect.right > er.right + tol ||
          boxRect.left < er.left - tol ||
          boxRect.bottom > er.bottom + tol ||
          boxRect.top < er.top - tol
        ) {
          return true;
        }
      }
    }

    const innerHeight = el.clientHeight - c.paddingY;
    if (innerHeight > 2 && el.clientHeight > 2) {
      if (boxHeight > innerHeight + tolerance) return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Component Renderers (19 Semantic Graphic Components)
// ---------------------------------------------------------------------------

const DisplayTypeView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const text = String(props.text ?? '');
  const font = (props.font as EgakuFont | undefined) ?? 'anton';
  const style = String(props.style ?? 'solid');
  const size = String(props.size ?? 'xl');
  const color = (props.color as string | undefined) ?? 'currentColor';
  const blendMode =
    (props.blendMode as React.CSSProperties['mixBlendMode'] | undefined) ??
    'normal';
  const align =
    (props.align as React.CSSProperties['textAlign'] | undefined) ?? 'left';

  const effectiveFont: EgakuFont = style === 'italic-serif' ? 'serif' : font;
  const metrics = FONT_METRICS[effectiveFont] ?? FONT_METRICS.anton;
  const baseMaxPx =
    tokens.displayPx[size as keyof FormatTokenSet['displayPx']] ??
    tokens.displayPx.xl;
  const maxPx =
    style === 'stretched' ? Math.round(baseMaxPx * 1.06) : baseMaxPx;
  const minPx = tokens.displayMinPx;
  // Constant wrapper padding (independent of fittedPx) prevents a ResizeObserver
  // feedback loop where changing the fitted size changes the wrapper height,
  // which re-triggers fit and oscillates between two sizes.
  const fitPaddingPx = Math.max(2, Math.round(baseMaxPx * 0.05));

  const boxRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);
  const [fittedPx, setFittedPx] = useState<number>(maxPx);
  const [allowEmergencyBreak, setAllowEmergencyBreak] = useState<boolean>(false);

  useLayoutEffect(() => {
    let cancelled = false;

    const measureAndFit = () => {
      if (cancelled) return;
      const box = boxRef.current;
      const textEl = textRef.current;
      if (!box || !textEl) return;

      const availW = box.clientWidth;
      if (availW <= 0) return;

      // Constrain against every ancestor box up to the artboard so a fitted
      // DisplayType can never spill out of its immediate cell, layered stage
      // band, or the canvas itself. An Adjust() wrapper is handled with
      // transform-independent layout heights because its move/rotate is intent.
      const constraints = collectLayoutConstraints(box);

      const prevWordBreak = textEl.style.wordBreak;
      const prevOverflowWrap = textEl.style.overflowWrap;
      const prevFontSize = textEl.style.fontSize;

      // During binary search, forbid mid-word breaks so whole words shrink cleanly to fit width.
      textEl.style.wordBreak = 'normal';
      textEl.style.overflowWrap = 'normal';

      const fitsAt = (candidatePx: number): boolean => {
        textEl.style.fontSize = `${candidatePx}px`;
        if (textEl.scrollWidth > availW + 1) return false;
        if (boxOverflowsConstraints(box, constraints)) return false;
        return true;
      };

      let best = minPx;
      let stillWider = false;

      if (fitsAt(maxPx)) {
        best = maxPx;
      } else {
        if (!fitsAt(minPx)) {
          stillWider = textEl.scrollWidth > availW + 1;
        }
        let lo = minPx;
        let hi = maxPx;
        while (lo <= hi) {
          const mid = Math.floor((lo + hi) / 2);
          if (fitsAt(mid)) {
            best = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
      }

      textEl.style.wordBreak = prevWordBreak;
      textEl.style.overflowWrap = prevOverflowWrap;
      textEl.style.fontSize = prevFontSize;

      setFittedPx((prev) => (prev === best ? prev : best));
      setAllowEmergencyBreak((prev) => (prev === stillWider ? prev : stillWider));
    };

    measureAndFit();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && boxRef.current) {
      ro = new ResizeObserver(measureAndFit);
      ro.observe(boxRef.current);
      if (boxRef.current) {
        for (const c of collectLayoutConstraints(boxRef.current)) {
          ro.observe(c.el);
        }
      }
    }

    const onFontsDone = () => {
      if (!cancelled) measureAndFit();
    };
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(onFontsDone);
      document.fonts.addEventListener?.('loadingdone', onFontsDone);
    }

    return () => {
      cancelled = true;
      ro?.disconnect();
      if (typeof document !== 'undefined' && 'fonts' in document) {
        document.fonts.removeEventListener?.('loadingdone', onFontsDone);
      }
    };
  }, [text, effectiveFont, style, maxPx, minPx, align]);

  const cssStyle: React.CSSProperties = {
    fontFamily: metrics.fontFamily,
    fontSize: `${fittedPx}px`,
    lineHeight: metrics.lineHeight,
    letterSpacing: metrics.letterSpacing,
    fontWeight:
      effectiveFont === 'serif' || style === 'italic-serif'
        ? 400
        : metrics.weight,
    fontStyle: style === 'italic-serif' ? 'italic' : 'normal',
    textAlign: align,
    mixBlendMode: blendMode,
    color: style === 'hollow' ? 'transparent' : color,
    WebkitTextStroke:
      style === 'hollow'
        ? `${Math.max(1.5, Number((fittedPx * 0.018).toFixed(1)))}px ${color}`
        : undefined,
    textShadow:
      style === 'extrude'
        ? `${(fittedPx * 0.045).toFixed(1)}px ${(fittedPx * 0.045).toFixed(1)}px 0 rgba(0,0,0,0.24), ${(fittedPx * 0.09).toFixed(1)}px ${(fittedPx * 0.09).toFixed(1)}px 0 rgba(0,0,0,0.12)`
        : style === 'blur-focus'
        ? `0 0 ${Math.max(4, Math.round(fittedPx * 0.14))}px ${color === 'currentColor' ? 'rgba(0,0,0,0.45)' : color}, ${Math.round(fittedPx * 0.06)}px 0 ${Math.max(6, Math.round(fittedPx * 0.18))}px rgba(0,0,0,0.25)`
        : style === 'slant-kinetic'
        ? `${(fittedPx * 0.03).toFixed(1)}px ${(fittedPx * 0.025).toFixed(1)}px 0 rgba(0,0,0,0.18)`
        : undefined,
    filter: style === 'blur-focus' ? 'blur(0.6px)' : undefined,
    transform: style === 'slant-kinetic' ? 'skewX(-12deg)' : undefined,
    transformOrigin: style === 'slant-kinetic' ? 'center center' : undefined,
    textTransform: metrics.uppercaseDefault ? 'uppercase' : undefined,
    wordBreak: allowEmergencyBreak ? 'break-word' : 'normal',
    overflowWrap: allowEmergencyBreak ? 'anywhere' : 'normal',
    whiteSpace: 'pre-wrap',
    margin: 0,
    width: '100%',
    boxSizing: 'border-box',
  };

  return (
    <div
      ref={boxRef}
      data-node-id={nodeId}
      data-node-type="DisplayType"
      data-text-box="true"
      data-fitted-px={fittedPx}
      style={{
        width: '100%',
        minWidth: 0,
        flexShrink: 0,
        paddingBlock: `${fitPaddingPx}px`,
        boxSizing: 'border-box',
      }}
    >
      <div ref={textRef} style={cssStyle}>
        {text}
      </div>
    </div>
  );
};

const VerticalTypeView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const text = String(props.text ?? '');
  const font = (props.font as EgakuFont | undefined) ?? 'jp';
  const size = String(props.size ?? 'md');
  const color = (props.color as string | undefined) ?? 'currentColor';
  const tracking = (props.tracking as string | undefined) ?? '0.18em';
  const position = String(props.position ?? 'right');

  const baseFontSize =
    tokens.verticalPx[size as keyof FormatTokenSet['verticalPx']] ??
    tokens.verticalPx.md;

  const boxRef = useRef<HTMLDivElement | null>(null);
  const [fontSize, setFontSize] = useState<number>(baseFontSize);

  useLayoutEffect(() => {
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      const el = boxRef.current;
      if (!el) return;
      const availW = el.clientWidth - 16;
      const availH = el.clientHeight - 16;
      if (availW <= 0 || availH <= 0) return;
      const chars = Math.max(1, Array.from(text).length);
      const lineFactor = font === 'jp' ? 1.26 : 1.18;
      const byHeight = Math.floor(availH / (chars * lineFactor * 1.04));
      const byWidth = Math.floor(availW);
      const next = Math.max(10, Math.min(baseFontSize, byHeight, byWidth));
      setFontSize((prev) => (prev === next ? prev : next));
    };
    fit();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && boxRef.current) {
      ro = new ResizeObserver(fit);
      ro.observe(boxRef.current);
    }
    const onFonts = () => fit();
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(onFonts);
      document.fonts.addEventListener?.('loadingdone', onFonts);
    }
    return () => {
      cancelled = true;
      ro?.disconnect();
      if (typeof document !== 'undefined' && 'fonts' in document) {
        document.fonts.removeEventListener?.('loadingdone', onFonts);
      }
    };
  }, [text, font, baseFontSize]);

  return (
    <div
      ref={boxRef}
      data-node-id={nodeId}
      data-node-type="VerticalType"
      data-text-box="true"
      style={{
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
        fontFamily: fontFamilyFor(font),
        fontSize: `${fontSize}px`,
        fontWeight: font === 'jp' ? 900 : 700,
        letterSpacing: tracking,
        color,
        lineHeight: font === 'jp' ? 1.34 : 1.18,
        display: 'flex',
        alignItems: position === 'left' ? 'flex-start' : 'flex-end',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        minHeight: 0,
        padding: '8px 8px',
        boxSizing: 'border-box',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {text}
    </div>
  );
};

const EditorialCopyView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const text = String(props.text ?? '');
  const columns = Number(props.columns ?? 1);
  const serif = Boolean(props.serif ?? false);
  const size = String(props.size ?? 'sm');
  const color = (props.color as string | undefined) ?? 'currentColor';
  const uppercase = Boolean(props.uppercase ?? false);

  const fontSize =
    tokens.bodyPx[size as keyof FormatTokenSet['bodyPx']] ?? tokens.bodyPx.sm;
  const colGap = Math.round(tokens.unitBase * 2.8);

  const pRef = useRef<HTMLParagraphElement | null>(null);
  const [fittedFontSize, setFittedFontSize] = useState<number>(fontSize);

  useLayoutEffect(() => {
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      const el = pRef.current;
      if (!el) return;
      const bounded = el.closest(
        '[data-bounded-container="true"]'
      ) as HTMLElement | null;
      const parent = el.parentElement;
      const minFont = 9;
      const prev = el.style.fontSize;

      const fitsAt = (px: number): boolean => {
        el.style.fontSize = `${px}px`;
        const r = el.getBoundingClientRect();
        const targets: HTMLElement[] = [];
        if (bounded) targets.push(bounded);
        if (parent && parent !== bounded) targets.push(parent);
        for (const t of targets) {
          const tr = t.getBoundingClientRect();
          if (tr.height <= 0 || tr.width <= 0) continue;
          const scale = tr.width / Math.max(1, t.offsetWidth) || 1;
          const tol = 2 * scale;
          if (
            r.bottom > tr.bottom + tol ||
            r.top < tr.top - tol ||
            r.right > tr.right + tol ||
            r.left < tr.left - tol
          ) {
            return false;
          }
        }
        return true;
      };

      let best = minFont;
      if (fitsAt(fontSize)) {
        best = fontSize;
      } else {
        let lo = minFont;
        let hi = fontSize;
        while (lo <= hi) {
          const mid = Math.floor((lo + hi) / 2);
          if (fitsAt(mid)) {
            best = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
      }
      el.style.fontSize = prev;
      setFittedFontSize((p) => (p === best ? p : best));
    };
    fit();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && pRef.current) {
      ro = new ResizeObserver(fit);
      ro.observe(pRef.current);
      const bounded = pRef.current.closest('[data-bounded-container="true"]');
      if (bounded) ro.observe(bounded);
      if (pRef.current.parentElement) ro.observe(pRef.current.parentElement);
    }
    const onFonts = () => fit();
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(onFonts);
      document.fonts.addEventListener?.('loadingdone', onFonts);
    }
    return () => {
      cancelled = true;
      ro?.disconnect();
      if (typeof document !== 'undefined' && 'fonts' in document) {
        document.fonts.removeEventListener?.('loadingdone', onFonts);
      }
    };
  }, [text, columns, serif, fontSize, uppercase]);

  return (
    <p
      ref={pRef}
      data-node-id={nodeId}
      data-node-type="EditorialCopy"
      data-text-box="true"
      style={{
        margin: 0,
        fontFamily: serif ? fontFamilyFor('serif') : fontFamilyFor('grotesk'),
        fontSize: `${fittedFontSize}px`,
        lineHeight: serif ? 1.34 : 1.42,
        columnCount: columns > 1 ? columns : undefined,
        columnGap: columns > 1 ? `${colGap}px` : undefined,
        color,
        textTransform: uppercase ? 'uppercase' : 'none',
        letterSpacing: uppercase ? '0.07em' : serif ? '-0.005em' : '0em',
        fontWeight: uppercase ? 600 : 400,
        width: '100%',
        minWidth: 0,
        overflowWrap: 'break-word',
      }}
    >
      {text}
    </p>
  );
};

const KineticRepeatView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const text = String(props.text ?? 'EGAKU');
  const count = Math.max(2, Math.min(16, Number(props.count ?? 6)));
  const font = (props.font as EgakuFont | undefined) ?? 'anton';
  const style = String(props.style ?? 'outline');
  const color = (props.color as string | undefined) ?? 'currentColor';

  const u = tokens.unitBase;
  const baseFontSize = Math.round(count > 7 ? u * 8.2 : u * 12);
  const strokeWidth = Math.max(1.2, Number((u * 0.24).toFixed(1)));

  const boxRef = useRef<HTMLDivElement | null>(null);
  const [fontSize, setFontSize] = useState<number>(baseFontSize);

  useLayoutEffect(() => {
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      const el = boxRef.current;
      if (!el) return;
      const availW = el.clientWidth;
      const availH = el.clientHeight;
      if (availW <= 0 || availH <= 0) return;

      let measured = 0;
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.font = `${font === 'syne' ? 800 : 700} 100px ${fontFamilyFor(font)}`;
          const label = text.toUpperCase();
          measured = ctx.measureText(label).width;
        }
      } catch {
        measured = 0;
      }
      const byWidth =
        measured > 0 ? Math.floor((availW * 100) / measured) : baseFontSize;
      const byHeight = Math.floor(availH / (count * 0.92));
      const next = Math.max(10, Math.min(baseFontSize, byWidth, byHeight));
      setFontSize((prev) => (prev === next ? prev : next));
    };
    fit();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && boxRef.current) {
      ro = new ResizeObserver(fit);
      ro.observe(boxRef.current);
    }
    const onFonts = () => fit();
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(onFonts);
      document.fonts.addEventListener?.('loadingdone', onFonts);
    }
    return () => {
      cancelled = true;
      ro?.disconnect();
      if (typeof document !== 'undefined' && 'fonts' in document) {
        document.fonts.removeEventListener?.('loadingdone', onFonts);
      }
    };
  }, [text, count, font, baseFontSize]);

  const lines = Array.from({ length: count }, (_, idx) => {
    const progress = (idx + 1) / count;
    const isAnchor = idx === Math.floor(count / 2);
    const isOutline = style === 'outline' && !isAnchor;
    return (
      <div
        key={idx}
        style={{
          fontFamily: fontFamilyFor(font),
          fontSize: `${fontSize}px`,
          lineHeight: 0.92,
          fontWeight: font === 'syne' ? 800 : 700,
          textTransform: 'uppercase',
          letterSpacing: '0em',
          whiteSpace: 'nowrap',
          color: isOutline ? 'transparent' : color,
          WebkitTextStroke: isOutline ? `${strokeWidth}px ${color}` : undefined,
          opacity:
            style === 'fade' ? 0.14 + progress * 0.86 : isOutline ? 0.72 : 0.95,
        }}
      >
        {text}
      </div>
    );
  });

  return (
    <div
      ref={boxRef}
      data-node-id={nodeId}
      data-node-type="KineticRepeat"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        minHeight: 0,
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {lines}
    </div>
  );
};

const MetaStripView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const left = props.left ? String(props.left) : '';
  const center = props.center ? String(props.center) : '';
  const right = props.right ? String(props.right) : '';
  const borderTop = Boolean(props.borderTop ?? false);
  const borderBottom = Boolean(props.borderBottom ?? false);
  const color = (props.color as string | undefined) ?? 'currentColor';

  const u = tokens.unitBase;

  return (
    <div
      data-node-id={nodeId}
      data-node-type="MetaStrip"
      data-text-box="true"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: `${Math.round(u * 1.8)}px`,
        width: '100%',
        minWidth: 0,
        fontFamily: fontFamilyFor('mono'),
        fontSize: `${tokens.metaPx}px`,
        lineHeight: 1.25,
        fontWeight: 600,
        letterSpacing: '0.09em',
        textTransform: 'uppercase',
        color,
        paddingTop: borderTop ? `${tokens.metaPadY}px` : `${Math.round(u * 0.4)}px`,
        paddingBottom: borderBottom
          ? `${tokens.metaPadY}px`
          : `${Math.round(u * 0.4)}px`,
        borderTop: borderTop ? `1px solid ${color}` : undefined,
        borderBottom: borderBottom ? `1px solid ${color}` : undefined,
        fontVariantNumeric: 'tabular-nums',
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      <span
        style={{
          flex: '1 1 0%',
          minWidth: 0,
          textAlign: 'left',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {left}
      </span>
      {center ? (
        <span
          style={{
            flexShrink: 1,
            minWidth: 0,
            textAlign: 'center',
            opacity: 0.85,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {center}
        </span>
      ) : null}
      <span
        style={{
          flex: '1 1 0%',
          minWidth: 0,
          textAlign: 'right',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {right}
      </span>
    </div>
  );
};

const PhotoFrameView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
  inLayeredSubject?: boolean;
}> = ({ props, nodeId, inLayeredSubject }) => {
  const { tokens, filterPrefix } = useCanvasStage();
  const src = String(props.src ?? '');
  const fit = (props.fit as 'cover' | 'contain' | undefined) ?? 'cover';
  const duotone = (props.duotone as DuotoneFilter | undefined) ?? 'none';
  const clipShape = String(props.clipShape ?? 'rect');
  const contrast = Number(props.contrast ?? 1.05);
  const overlayText = props.overlayText ? String(props.overlayText) : undefined;
  const focalX = Math.max(0, Math.min(100, Number(props.focalX ?? 50)));
  const focalY = Math.max(0, Math.min(100, Number(props.focalY ?? 50)));
  const zoom = Math.max(1, Math.min(4, Number(props.zoom ?? 1)));
  const cutout = props.cutout === true;
  const transparentFrame = inLayeredSubject || cutout;

  const [imgError, setImgError] = useState(false);
  const resolveMediaQuery = useContext(MediaResolverContext);
  const isQuery = src.startsWith('query:');
  const isAsset = src.startsWith('asset:');
  const queryLabel = isQuery ? src.slice('query:'.length).trim() : '';
  const resolveRequest = isQuery ? queryLabel : isAsset ? src : '';

  const [resolvedQuerySrc, setResolvedQuerySrc] = useState<string | null>(null);
  const [resolvingQuery, setResolvingQuery] = useState<boolean>(false);

  useEffect(() => {
    setImgError(false);
  }, [src, resolvedQuerySrc]);

  useEffect(() => {
    if (!resolveRequest || !resolveMediaQuery) {
      setResolvedQuerySrc(null);
      setResolvingQuery(false);
      return;
    }

    let cancelled = false;
    setResolvingQuery(true);
    resolveMediaQuery(resolveRequest)
      .then((url) => {
        if (!cancelled) {
          setResolvedQuerySrc(url);
          setResolvingQuery(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedQuerySrc(null);
          setResolvingQuery(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [resolveRequest, resolveMediaQuery]);

  const effectiveSrc = isQuery || isAsset ? resolvedQuerySrc ?? '' : src;

  const clipClass =
    clipShape === 'arch'
      ? 'egaku-clip-arch'
      : clipShape === 'circle'
      ? 'egaku-clip-circle'
      : clipShape === 'pill'
      ? 'egaku-clip-pill'
      : clipShape === 'diagonal'
      ? 'egaku-clip-diagonal'
      : clipShape === 'torn'
      ? 'egaku-clip-torn'
      : '';

  const duotoneFilter = getDuotoneFilterCss(duotone, filterPrefix);
  const isMatteFrame = duotone === 'matte-frame';
  const filterChain = [
    duotoneFilter,
    contrast !== 1 ? `contrast(${contrast})` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const u = tokens.unitBase;
  const mattePad = isMatteFrame ? Math.round(u * 2.8) : 0;

  return (
    <div
      data-node-id={nodeId}
      data-node-type="PhotoFrame"
      data-cutout={cutout ? 'true' : undefined}
      className={clipClass}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 0,
        minWidth: 0,
        overflow: 'hidden',
        padding: isMatteFrame ? `${mattePad}px` : undefined,
        boxSizing: 'border-box',
        backgroundColor: isMatteFrame
          ? '#F7F5F0'
          : transparentFrame
          ? 'transparent'
          : 'rgba(17,17,17,0.06)',
        border: isMatteFrame ? '1px solid rgba(17,17,17,0.12)' : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        mixBlendMode: inLayeredSubject && !cutout ? 'lighten' : undefined,
      }}
    >
      {resolvingQuery ? (
        <div
          className="animate-pulse"
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: `${Math.round(u * 1.2)}px`,
            padding: `${Math.round(u * 3)}px`,
            background:
              'linear-gradient(135deg, rgba(17,17,17,0.08), rgba(17,17,17,0.16))',
            color: 'currentColor',
            textAlign: 'center',
          }}
        >
          <Icon
            icon="lucide:image"
            width={Math.round(u * 6.5)}
            height={Math.round(u * 6.5)}
          />
          <span
            style={{
              fontFamily: fontFamilyFor('mono'),
              fontSize: `${Math.round(u * 1.7)}px`,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
            }}
          >
            {isAsset ? 'Loading asset…' : `Resolving: ${queryLabel}`}
          </span>
        </div>
      ) : imgError || !effectiveSrc ? (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: `${Math.round(u * 1.4)}px`,
            padding: `${Math.round(u * 3)}px`,
            background:
              'radial-gradient(circle at 30% 25%, rgba(17,17,17,0.09), rgba(17,17,17,0.22))',
            color: 'currentColor',
            textAlign: 'center',
          }}
        >
          <Icon
            icon="lucide:aperture"
            width={Math.round(u * 7.2)}
            height={Math.round(u * 7.2)}
          />
          <span
            style={{
              fontFamily: fontFamilyFor('mono'),
              fontSize: `${Math.round(u * 1.8)}px`,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
            }}
          >
            {queryLabel || 'Visual Frame'}
          </span>
        </div>
      ) : (
        <img
          src={effectiveSrc}
          alt={overlayText || queryLabel || 'Editorial graphic plate'}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: fit,
            objectPosition: `${focalX}% ${focalY}%`,
            transform: zoom !== 1 ? `scale(${zoom})` : undefined,
            transformOrigin: `${focalX}% ${focalY}%`,
            display: 'block',
            filter: filterChain || undefined,
          }}
        />
      )}

      {overlayText ? (
        <div
          style={{
            position: 'absolute',
            insetInline: 0,
            bottom: 0,
            padding: `${Math.round(u * 2.2)}px ${Math.round(u * 2)}px ${Math.round(u * 1.6)}px`,
            background:
              'linear-gradient(to top, rgba(10,10,10,0.82), rgba(10,10,10,0))',
            color: '#F7F7F5',
            fontFamily: fontFamilyFor('mono'),
            fontSize: `${Math.round(u * 1.85)}px`,
            lineHeight: 1.25,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {overlayText}
        </div>
      ) : null}
    </div>
  );
};

const IconMarkView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const icon = String(props.icon ?? 'lucide:compass');
  const size = String(props.size ?? 'md');
  const color = (props.color as string | undefined) ?? 'currentColor';
  const bg = props.bg ? String(props.bg) : undefined;
  const shape = String(props.shape ?? 'none');

  const u = tokens.unitBase;
  const iconSizeMap: Record<string, number> = {
    sm: Math.round(u * 4.5),
    md: Math.round(u * 7.4),
    lg: Math.round(u * 11),
    xl: Math.round(u * 16),
  };
  const boxSizeMap: Record<string, number> = {
    sm: Math.round(u * 8),
    md: Math.round(u * 12.8),
    lg: Math.round(u * 18.5),
    xl: Math.round(u * 25),
  };

  const dim = iconSizeMap[size] ?? iconSizeMap.md;
  const boxDim = boxSizeMap[size] ?? boxSizeMap.md;

  return (
    <div
      data-node-id={nodeId}
      data-node-type="IconMark"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: shape === 'none' ? 'auto' : `${boxDim}px`,
        height: shape === 'none' ? 'auto' : `${boxDim}px`,
        borderRadius:
          shape === 'circle'
            ? '9999px'
            : shape === 'square'
            ? `${Math.round(u * 1.2)}px`
            : 0,
        backgroundColor: bg,
        color,
        border: shape !== 'none' && !bg ? `1px solid ${color}` : undefined,
        flexShrink: 0,
      }}
    >
      <Icon icon={icon} style={{ width: `${dim}px`, height: `${dim}px` }} />
    </div>
  );
};

const GeoShapeView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const shape = String(props.shape ?? 'circle');
  const color =
    (props.color as string | undefined) ?? 'var(--egaku-accent, #E11D48)';
  const secondary =
    (props.secondaryColor as string | undefined) ?? 'transparent';
  const opacity = Number(props.opacity ?? 1);
  const blendMode =
    (props.blendMode as React.CSSProperties['mixBlendMode'] | undefined) ??
    'normal';

  const uid = useId().replace(/:/g, '');
  const u = tokens.unitBase;

  const renderSvg = () => {
    switch (shape) {
      case 'circle':
        return (
          <svg
            viewBox="0 0 100 100"
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
          >
            <circle cx="50" cy="50" r="46" fill={color} />
          </svg>
        );
      case 'ring':
        return (
          <svg
            viewBox="0 0 100 100"
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
          >
            <circle
              cx="50"
              cy="50"
              r="42"
              fill={secondary}
              stroke={color}
              strokeWidth="6"
            />
            <circle
              cx="50"
              cy="50"
              r="24"
              fill="none"
              stroke={color}
              strokeWidth="1.5"
            />
          </svg>
        );
      case 'pill':
        return (
          <svg
            viewBox="0 0 160 80"
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
          >
            <rect x="4" y="8" width="152" height="64" rx="32" fill={color} />
          </svg>
        );
      case 'starburst': {
        const pts: string[] = [];
        const spikes = 16;
        for (let i = 0; i < spikes * 2; i++) {
          const r = i % 2 === 0 ? 48 : 22;
          const a = (i * Math.PI) / spikes;
          pts.push(
            `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`
          );
        }
        return (
          <svg
            viewBox="0 0 100 100"
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
          >
            <polygon points={pts.join(' ')} fill={color} />
          </svg>
        );
      }
      case 'sunburst': {
        const rays = Array.from({ length: 18 }, (_, i) => {
          const a1 = (i * 20 * Math.PI) / 180;
          const a2 = ((i * 20 + 10) * Math.PI) / 180;
          const x1 = 50 + 50 * Math.cos(a1);
          const y1 = 50 + 50 * Math.sin(a1);
          const x2 = 50 + 50 * Math.cos(a2);
          const y2 = 50 + 50 * Math.sin(a2);
          return (
            <polygon
              key={i}
              points={`50,50 ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`}
              fill={color}
            />
          );
        });
        return (
          <svg
            viewBox="0 0 100 100"
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
          >
            {rays}
            <circle
              cx="50"
              cy="50"
              r="14"
              fill={secondary === 'transparent' ? color : secondary}
            />
          </svg>
        );
      }
      case 'checker':
        return (
          <svg
            viewBox="0 0 120 60"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id={`chk-${uid}`}
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <rect width="10" height="10" fill={color} />
                <rect x="10" y="10" width="10" height="10" fill={color} />
                {secondary !== 'transparent' ? (
                  <>
                    <rect x="10" y="0" width="10" height="10" fill={secondary} />
                    <rect x="0" y="10" width="10" height="10" fill={secondary} />
                  </>
                ) : null}
              </pattern>
            </defs>
            <rect width="120" height="60" fill={`url(#chk-${uid})`} />
          </svg>
        );
      case 'grid-mesh':
      default:
        return (
          <svg
            viewBox="0 0 120 120"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id={`grid-${uid}`}
                width="15"
                height="15"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 15 0 L 0 0 0 15"
                  fill="none"
                  stroke={color}
                  strokeWidth="0.9"
                />
              </pattern>
            </defs>
            <rect width="120" height="120" fill={`url(#grid-${uid})`} />
          </svg>
        );
    }
  };

  return (
    <div
      data-node-id={nodeId}
      data-node-type="GeoShape"
      style={{
        width: '100%',
        height: '100%',
        minHeight: `${Math.round(u * 10)}px`,
        opacity,
        mixBlendMode: blendMode,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {renderSvg()}
    </div>
  );
};

const BarcodeTagView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const code = String(props.code ?? 'EGK-2026-001');
  const label = props.label ? String(props.label) : code;
  const color = (props.color as string | undefined) ?? 'currentColor';
  const orientation = String(props.orientation ?? 'horizontal');

  const bars: { x: number; w: number }[] = [];
  let cursor = 0;
  for (let i = 0; i < code.length; i++) {
    const ch = code.charCodeAt(i);
    const w1 = ((ch % 3) + 1) * 1.4;
    const g1 = (((ch >> 2) % 2) + 1) * 1.2;
    const w2 = (((ch >> 4) % 2) + 1) * 1.1;
    const g2 = 1.6;
    bars.push({ x: cursor, w: w1 });
    cursor += w1 + g1;
    bars.push({ x: cursor, w: w2 });
    cursor += w2 + g2;
  }
  const totalWidth = Math.max(cursor, 60);
  const u = tokens.unitBase;

  return (
    <div
      data-node-id={nodeId}
      data-node-type="BarcodeTag"
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: `${Math.round(u * 0.8)}px`,
        color,
        maxWidth: '100%',
        transform: orientation === 'vertical' ? 'rotate(-90deg)' : undefined,
        transformOrigin: 'center',
      }}
    >
      <svg
        viewBox={`0 0 ${totalWidth} 28`}
        style={{
          width: `${Math.round(u * 23)}px`,
          maxWidth: '100%',
          height: `${Math.round(u * 5)}px`,
          display: 'block',
        }}
        preserveAspectRatio="none"
      >
        {bars.map((bar, idx) => (
          <rect key={idx} x={bar.x} y={0} width={bar.w} height={28} fill={color} />
        ))}
      </svg>
      <div
        style={{
          fontFamily: fontFamilyFor('mono'),
          fontSize: `${Math.round(u * 1.55)}px`,
          lineHeight: 1.2,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          maxWidth: '100%',
        }}
      >
        {label}
      </div>
    </div>
  );
};

const StickerBadgeView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const text = String(props.text ?? '25% OFF');
  const subtext = props.subtext ? String(props.subtext) : undefined;
  const shape = String(props.shape ?? 'starburst');
  const bg =
    (props.bg as string | undefined) ?? 'var(--egaku-accent, #E11D48)';
  const color = (props.color as string | undefined) ?? '#FFFFFF';
  const rotate = Number(props.rotate ?? -8);

  const u = tokens.unitBase;

  if (shape === 'starburst') {
    const pts: string[] = [];
    const spikes = 18;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 49 : 39;
      const a = (i * Math.PI) / spikes;
      pts.push(
        `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`
      );
    }
    const starSize = Math.round(u * 19.5);
    const starTextPx = Math.max(
      Math.round(u * 1.6),
      Math.min(
        Math.round(u * 4),
        Math.floor((starSize * 0.6) / Math.max(4, text.length * 0.56))
      )
    );
    const starSubPx = Math.max(
      Math.round(u * 1.05),
      Math.min(
        Math.round(u * 1.5),
        Math.floor((starSize * 0.56) / Math.max(6, (subtext?.length ?? 6) * 0.62))
      )
    );
    return (
      <div
        data-node-id={nodeId}
        data-node-type="StickerBadge"
        style={{
          position: 'relative',
          width: `${starSize}px`,
          height: `${starSize}px`,
          transform: `rotate(${rotate}deg)`,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <svg
          viewBox="0 0 100 100"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        >
          <polygon points={pts.join(' ')} fill={bg} />
        </svg>
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            width: '62%',
            textAlign: 'center',
            color,
            lineHeight: 1.06,
          }}
        >
          <div
            style={{
              fontFamily: fontFamilyFor('anton'),
              fontSize: `${starTextPx}px`,
              textTransform: 'uppercase',
              overflowWrap: 'break-word',
            }}
          >
            {text}
          </div>
          {subtext ? (
            <div
              style={{
                fontFamily: fontFamilyFor('mono'),
                fontSize: `${starSubPx}px`,
                marginTop: `${Math.round(u * 0.4)}px`,
                letterSpacing: '0.04em',
                lineHeight: 1.15,
                overflowWrap: 'break-word',
              }}
            >
              {subtext}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (shape === 'rating-box') {
    const ratingCode = text.trim().slice(0, 3) || 'R';
    return (
      <div
        data-node-id={nodeId}
        data-node-type="StickerBadge"
        style={{
          display: 'inline-flex',
          alignItems: 'stretch',
          transform: `rotate(${rotate}deg)`,
          border: `${Math.max(2, Math.round(u * 0.3))}px solid ${bg}`,
          backgroundColor: '#FFFFFF',
          color: '#111111',
          maxWidth: '100%',
          boxSizing: 'border-box',
          flexShrink: 0,
          alignSelf: 'flex-start',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            backgroundColor: bg,
            color,
            fontFamily: fontFamilyFor('bebas'),
            fontSize: `${Math.round(u * 4.4)}px`,
            lineHeight: 0.92,
            padding: `${Math.round(u * 0.7)}px ${Math.round(u * 1.4)}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            letterSpacing: '0.02em',
          }}
        >
          {ratingCode}
        </div>
        <div
          style={{
            padding: `${Math.round(u * 0.6)}px ${Math.round(u * 1.2)}px`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            fontFamily: fontFamilyFor('mono'),
            fontSize: `${Math.max(10, Math.round(u * 1.25))}px`,
            lineHeight: 1.15,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#111111',
          }}
        >
          <span>RESTRICTED</span>
          {subtext ? (
            <span style={{ opacity: 0.78, fontSize: `${Math.max(9, Math.round(u * 1.05))}px` }}>
              {subtext}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  if (shape === 'hazard') {
    const stripeBg = `repeating-linear-gradient(-45deg, ${bg}, ${bg} 12px, #111111 12px, #111111 24px)`;
    return (
      <div
        data-node-id={nodeId}
        data-node-type="StickerBadge"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `rotate(${rotate}deg)`,
          background: stripeBg,
          padding: `${Math.round(u * 0.7)}px ${Math.round(u * 2.2)}px`,
          maxWidth: '100%',
          boxSizing: 'border-box',
          flexShrink: 0,
          alignSelf: 'flex-start',
          borderTop: `2px solid ${bg}`,
          borderBottom: `2px solid ${bg}`,
        }}
      >
        <span
          style={{
            backgroundColor: '#111111',
            color: bg,
            padding: `${Math.round(u * 0.35)}px ${Math.round(u * 1.1)}px`,
            fontFamily: fontFamilyFor('mono'),
            fontWeight: 700,
            fontSize: `${Math.max(11, Math.round(u * 1.65))}px`,
            lineHeight: 1.1,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {subtext ? `${text} // ${subtext}` : text}
        </span>
      </div>
    );
  }

  return (
    <div
      data-node-id={nodeId}
      data-node-type="StickerBadge"
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `rotate(${rotate}deg)`,
        backgroundColor: shape === 'stamp' ? 'transparent' : bg,
        color,
        border:
          shape === 'stamp'
            ? `${Math.max(2, Math.round(u * 0.42))}px double ${bg}`
            : shape === 'tape'
            ? '1px dashed rgba(0,0,0,0.2)'
            : undefined,
        borderRadius:
          shape === 'pill'
            ? '9999px'
            : shape === 'stamp'
            ? '9999px'
            : `${Math.round(u * 0.4)}px`,
        padding:
          shape === 'stamp'
            ? `${Math.round(u * 1.6)}px ${Math.round(u * 2)}px`
            : `${Math.round(u * 1.2)}px ${Math.round(u * 2.4)}px`,
        textAlign: 'center',
        maxWidth: '100%',
        boxSizing: 'border-box',
        flexShrink: 0,
        alignSelf: 'flex-start',
      }}
    >
      <span
        style={{
          fontFamily: fontFamilyFor('syne'),
          fontWeight: 800,
          fontSize: `${Math.max(
            Math.round(u * 1.5),
            Math.min(
              Math.round(u * 2.9),
              Math.floor((u * 30) / Math.max(6, text.length * 0.64))
            )
          )}px`,
          lineHeight: 1.12,
          textTransform: 'uppercase',
          letterSpacing: '0em',
          overflowWrap: 'break-word',
        }}
      >
        {text}
      </span>
      {subtext ? (
        <span
          style={{
            fontFamily: fontFamilyFor('mono'),
            fontSize: `${Math.round(u * 1.5)}px`,
            lineHeight: 1.15,
            marginTop: `${Math.round(u * 0.45)}px`,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
          }}
        >
          {subtext}
        </span>
      ) : null}
    </div>
  );
};

const RoughMarkView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const kind = String(props.kind ?? 'circle');
  const color =
    (props.color as string | undefined) ?? 'var(--egaku-accent, #E11D48)';
  const strokeWidth = Number(props.strokeWidth ?? 2.6);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const rc = rough.svg(svg);
    const seed = stringSeed(`${kind}-${color}-${strokeWidth}`);
    const opts = {
      stroke: color,
      strokeWidth,
      roughness: 1.65,
      bowing: 1.4,
      seed,
    };

    if (kind === 'circle') {
      svg.appendChild(rc.ellipse(100, 45, 176, 68, opts));
    } else if (kind === 'underline') {
      svg.appendChild(rc.line(8, 52, 192, 46, opts));
      svg.appendChild(
        rc.line(18, 62, 184, 58, { ...opts, strokeWidth: strokeWidth * 0.75 })
      );
    } else if (kind === 'box') {
      svg.appendChild(rc.rectangle(10, 10, 180, 70, opts));
    } else if (kind === 'cross') {
      svg.appendChild(rc.line(25, 15, 175, 75, opts));
      svg.appendChild(rc.line(175, 15, 25, 75, opts));
    } else if (kind === 'arrow') {
      svg.appendChild(
        rc.curve(
          [
            [16, 66],
            [86, 28],
            [176, 42],
          ],
          opts
        )
      );
      svg.appendChild(rc.line(156, 26, 180, 42, opts));
      svg.appendChild(rc.line(158, 58, 180, 42, opts));
    }
  }, [kind, color, strokeWidth]);

  const u = tokens.unitBase;

  return (
    <svg
      ref={svgRef}
      data-node-id={nodeId}
      data-node-type="RoughMark"
      viewBox="0 0 200 90"
      style={{
        width: '100%',
        height: `${Math.round(u * 7.6)}px`,
        display: 'block',
        overflow: 'visible',
        flexShrink: 0,
      }}
      preserveAspectRatio="xMidYMid meet"
    />
  );
};

const CropMarksView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const style = String(props.style ?? 'corners');
  const color = (props.color as string | undefined) ?? 'currentColor';
  const u = tokens.unitBase;
  const cornerDim = Math.round(u * 3.1);

  return (
    <div
      data-node-id={nodeId}
      data-node-type="CropMarks"
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: `${Math.round(u * 1.5)}px`,
        pointerEvents: 'none',
        zIndex: 25,
        color,
      }}
    >
      {[
        {
          top: 0,
          left: 0,
          borderTop: `1px solid ${color}`,
          borderLeft: `1px solid ${color}`,
        },
        {
          top: 0,
          right: 0,
          borderTop: `1px solid ${color}`,
          borderRight: `1px solid ${color}`,
        },
        {
          bottom: 0,
          left: 0,
          borderBottom: `1px solid ${color}`,
          borderLeft: `1px solid ${color}`,
        },
        {
          bottom: 0,
          right: 0,
          borderBottom: `1px solid ${color}`,
          borderRight: `1px solid ${color}`,
        },
      ].map((pos, idx) => (
        <div
          key={idx}
          style={{
            position: 'absolute',
            width: `${cornerDim}px`,
            height: `${cornerDim}px`,
            opacity: 0.65,
            ...pos,
          }}
        />
      ))}

      {style === 'blueprint' ? (
        <div
          style={{
            position: 'absolute',
            inset: `${Math.round(u * 1.1)}px`,
            border: `0.5px dashed ${color}`,
            opacity: 0.32,
          }}
        />
      ) : null}

      {style === 'cmyk' ? (
        <div
          style={{
            position: 'absolute',
            top: `${Math.round(u * 0.4)}px`,
            right: `${Math.round(u * 4.2)}px`,
            display: 'flex',
            gap: `${Math.round(u * 0.5)}px`,
            alignItems: 'center',
          }}
        >
          {['#00AEEF', '#EC008C', '#FFF200', '#111111'].map((swatch) => (
            <span
              key={swatch}
              style={{
                width: `${Math.round(u * 2)}px`,
                height: `${Math.round(u * 1.05)}px`,
                backgroundColor: swatch,
                border: '0.5px solid rgba(0,0,0,0.2)',
                display: 'inline-block',
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
};

const LogoLockupView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const icon = String(props.icon ?? 'lucide:hexagon');
  const wordmark = String(props.wordmark ?? 'EGAKU');
  const tagline = props.tagline ? String(props.tagline) : undefined;
  const layout = String(props.layout ?? 'stacked');
  const font = (props.font as EgakuFont | undefined) ?? 'syne';
  const color = (props.color as string | undefined) ?? 'currentColor';
  const accent =
    (props.accent as string | undefined) ?? 'var(--egaku-accent, #E11D48)';

  const isHorizontal = layout === 'horizontal';
  const isMonogram = layout === 'monogram';
  const u = tokens.unitBase;

  const boxSize = Math.round(
    isMonogram ? u * 21 : isHorizontal ? u * 7.8 : u * 16.5
  );
  const iconSize = Math.round(
    isMonogram ? u * 11.5 : isHorizontal ? u * 4.6 : u * 9.5
  );
  const baseWordmarkPx = Math.round(
    isMonogram ? u * 6.8 : isHorizontal ? u * 3.8 : u * 8.4
  );
  const wordmarkPx = Math.max(
    Math.round(u * 2.2),
    Math.min(
      baseWordmarkPx,
      Math.floor((u * (isHorizontal ? 46 : 58)) / Math.max(4, wordmark.length * 0.62))
    )
  );
  const baseTaglinePx = Math.round(isHorizontal ? u * 1.4 : u * 1.85);
  const taglinePx = Math.max(
    Math.round(u * 0.95),
    Math.min(
      baseTaglinePx,
      Math.floor((u * (isHorizontal ? 46 : 58)) / Math.max(6, (tagline?.length ?? 6) * 0.68))
    )
  );
  const metrics = FONT_METRICS[font] ?? FONT_METRICS.syne;

  return (
    <div
      data-node-id={nodeId}
      data-node-type="LogoLockup"
      data-text-box="true"
      style={{
        display: 'flex',
        flexDirection: isHorizontal ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: `${Math.round(isHorizontal ? u * 2.4 : u * 2.4)}px`,
        color,
        textAlign: isHorizontal ? 'left' : 'center',
        width: '100%',
        height: '100%',
        minWidth: 0,
        minHeight: 0,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: `${boxSize}px`,
          height: `${boxSize}px`,
          border: `${Math.max(2, Number((u * 0.34).toFixed(1)))}px solid ${color}`,
          borderRadius: isMonogram ? '9999px' : `${Math.round(u * 1.4)}px`,
          color: accent,
          flexShrink: 0,
        }}
      >
        <Icon
          icon={icon}
          style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
        />
      </div>

      <div style={{ minWidth: 0, maxWidth: '100%' }}>
        <div
          style={{
            fontFamily: metrics.fontFamily,
            fontSize: `${wordmarkPx}px`,
            fontWeight: font === 'serif' ? 400 : 800,
            lineHeight: 1.06,
            letterSpacing: font === 'mono' ? '0.04em' : '-0.02em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {wordmark}
        </div>
        {tagline ? (
          <div
            style={{
              fontFamily: fontFamilyFor('mono'),
              fontSize: `${taglinePx}px`,
              lineHeight: 1.25,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              opacity: 0.72,
              marginTop: `${Math.round(isHorizontal ? u * 0.45 : u * 0.9)}px`,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {tagline}
          </div>
        ) : null}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Container Renderers
// ---------------------------------------------------------------------------

const AdjustView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
  inLayeredSubject?: boolean;
}> = ({ props, nodeId, inLayeredSubject }) => {
  const { spec } = useCanvasStage();
  const child = asNodeList(props.child)[0] ?? null;
  const dx = Number(props.dx ?? 0);
  const dy = Number(props.dy ?? 0);
  const scaleX = Number(props.scaleX ?? 1);
  const scaleY = Number(props.scaleY ?? 1);
  const rotate = Number(props.rotate ?? 0);
  const z = props.z !== undefined && props.z !== null ? Number(props.z) : undefined;
  const hidden = props.hidden === true;

  if (hidden) return null;

  const tx = (dx / 100) * spec.width;
  const ty = (dy / 100) * spec.height;
  const transformParts: string[] = [];
  if (tx !== 0 || ty !== 0) {
    transformParts.push(`translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px)`);
  }
  if (scaleX !== 1 || scaleY !== 1) {
    transformParts.push(`scale(${scaleX}, ${scaleY})`);
  }
  if (rotate !== 0) {
    transformParts.push(`rotate(${rotate}deg)`);
  }

  return (
    <div
      data-node-id={nodeId}
      data-node-type="Adjust"
      style={{
        position: 'relative',
        width: '100%',
        height: child && isGrowableBodyNode(child, spec.id) ? '100%' : undefined,
        minWidth: 0,
        minHeight: 0,
        zIndex: z !== undefined && Number.isFinite(z) ? z : undefined,
        transform:
          transformParts.length > 0 ? transformParts.join(' ') : undefined,
        transformOrigin: 'center center',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {child ? (
        <RenderGraphicNode node={child} inLayeredSubject={inLayeredSubject} />
      ) : null}
    </div>
  );
};

const EditorialGridView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const columns = Math.max(1, Math.min(12, Number(props.columns ?? 2)));
  const rows = props.rows ? Number(props.rows) : undefined;
  const rawGap = props.gap;
  const dividerColor = props.dividerColor
    ? String(props.dividerColor)
    : undefined;
  const children = asNodeList(props.children);

  const u = tokens.unitBase;
  let gapCss = `${tokens.gap.normal}px`;
  if (rawGap === 'none' || rawGap === 0) gapCss = '0px';
  else if (rawGap === 'tight') gapCss = `${tokens.gap.tight}px`;
  else if (rawGap === 'normal') gapCss = `${tokens.gap.normal}px`;
  else if (rawGap === 'wide') gapCss = `${tokens.gap.wide}px`;
  else if (typeof rawGap === 'number') gapCss = `${Math.round(rawGap * u)}px`;
  else if (typeof rawGap === 'string') {
    gapCss = rawGap.endsWith('px') ? rawGap : `${tokens.gap.normal}px`;
  }

  const isSingleColStack = columns === 1 && children.length > 1;
  const hasVisualChildren = children.some(nodeContainsVisualHero);
  const cellPadY = Math.round(u * 1.4);
  const cellPadX = Math.round(u * 1.3);

  return (
    <div
      data-node-id={nodeId}
      data-node-type="EditorialGrid"
      data-bounded-container={hasVisualChildren || isSingleColStack ? 'true' : undefined}
      style={{
        display: 'grid',
        gridTemplateColumns: isSingleColStack
          ? 'minmax(0, 1fr)'
          : `repeat(${columns}, minmax(0, 1fr))`,
        // Single-column stacks get explicit equal row tracks. Flex auto-height
        // cells shrank/grew with their own content, so two sibling DisplayType
        // nodes could ratchet each other's fitted size forever. Fixed row
        // tracks give every child a stable box to fit against.
        gridTemplateRows: isSingleColStack
          ? `repeat(${children.length}, minmax(0, 1fr))`
          : rows && rows > 1
          ? `repeat(${rows}, minmax(0, 1fr))`
          : undefined,
        gap: dividerColor && gapCss === '0px' ? '0px' : gapCss,
        width: '100%',
        height: hasVisualChildren || isSingleColStack ? '100%' : undefined,
        flex: hasVisualChildren || isSingleColStack ? '1 1 0%' : '0 0 auto',
        minHeight: 0,
        minWidth: 0,
        alignItems: 'stretch',
      }}
    >
      {children.map((child, idx) => {
        const cellHasVisual = nodeContainsVisualHero(child);
        const isSingle = children.length === 1;
        return (
          <div
            key={nodeIdOf(child) ?? idx}
            data-grid-cell="true"
            style={{
              minWidth: 0,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent:
                cellHasVisual || isSingle
                  ? 'stretch'
                  : isSingleColStack
                  ? 'center'
                  : 'center',
              borderTop: dividerColor ? `1px solid ${dividerColor}` : undefined,
              borderRight:
                dividerColor &&
                columns > 1 &&
                (idx + 1) % columns !== 0 &&
                gapCss === '0px'
                  ? `1px solid ${dividerColor}`
                  : undefined,
              padding: dividerColor
                ? `${cellPadY}px ${cellPadX}px`
                : undefined,
              overflow: cellHasVisual ? 'hidden' : 'visible',
            }}
          >
            <RenderGraphicNode node={child} />
          </div>
        );
      })}
    </div>
  );
};

const SplitPanelsView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens, filterPrefix } = useCanvasStage();
  const slices = Math.max(2, Math.min(6, Number(props.slices ?? 4)));
  const direction = String(props.direction ?? 'vertical');
  const gap = Number(props.gap ?? 1.2);
  const imageUrl = props.imageUrl ? String(props.imageUrl) : undefined;
  const duotone = (props.duotone as DuotoneFilter | undefined) ?? 'none';
  const skew = Number(props.skew ?? 0);
  const children = asNodeList(props.children);

  const [imgError, setImgError] = useState(false);
  const resolveMediaQuery = useContext(MediaResolverContext);
  const isQuery = Boolean(imageUrl && imageUrl.startsWith('query:'));
  const isAsset = Boolean(imageUrl && imageUrl.startsWith('asset:'));
  const resolveRequest =
    imageUrl && isQuery
      ? imageUrl.slice('query:'.length).trim()
      : imageUrl && isAsset
      ? imageUrl
      : '';
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl, resolvedUrl]);

  useEffect(() => {
    if (!resolveRequest || !resolveMediaQuery) {
      setResolvedUrl(null);
      return;
    }
    let cancelled = false;
    resolveMediaQuery(resolveRequest)
      .then((url) => {
        if (!cancelled) setResolvedUrl(url);
      })
      .catch(() => {
        if (!cancelled) setResolvedUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [resolveRequest, resolveMediaQuery]);

  const effectiveImageUrl = isQuery || isAsset ? resolvedUrl ?? undefined : imageUrl;

  const isHorizontal = direction === 'horizontal';
  const duotoneFilter = getDuotoneFilterCss(duotone, filterPrefix);
  const u = tokens.unitBase;

  return (
    <div
      data-node-id={nodeId}
      data-node-type="SplitPanels"
      style={{
        display: 'flex',
        flexDirection: isHorizontal ? 'column' : 'row',
        gap: `${Math.round(gap * u)}px`,
        width: '100%',
        height: '100%',
        flex: '1 1 0%',
        minHeight: 0,
        minWidth: 0,
        alignItems: 'stretch',
        overflow: 'hidden',
      }}
    >
      {Array.from({ length: slices }, (_, i) => {
        const stagger = skew === 0 && i % 2 === 0 ? 0 : 0;
        const child = children[i];
        return (
          <div
            key={i}
            style={{
              flex: '1 1 0%',
              position: 'relative',
              overflow: 'hidden',
              transform:
                skew !== 0
                  ? isHorizontal
                    ? `skewY(${skew}deg)`
                    : `skewX(${skew}deg)`
                  : stagger
                  ? isHorizontal
                    ? `translateX(${stagger}%)`
                    : `translateY(${stagger}%)`
                  : undefined,
              backgroundColor: 'rgba(17,17,17,0.08)',
              minHeight: 0,
              minWidth: 0,
            }}
          >
            {effectiveImageUrl && !imgError ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  overflow: 'hidden',
                }}
              >
                <img
                  src={effectiveImageUrl}
                  alt={`Panel slice ${i + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  style={{
                    position: 'absolute',
                    top: isHorizontal ? `${-(i * 100)}%` : 0,
                    left: isHorizontal ? 0 : `${-(i * 100)}%`,
                    width: isHorizontal ? '100%' : `${slices * 100}%`,
                    height: isHorizontal ? `${slices * 100}%` : '100%',
                    maxWidth: 'none',
                    objectFit: 'cover',
                    filter: duotoneFilter || undefined,
                  }}
                />
              </div>
            ) : null}

            {child ? (
              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <RenderGraphicNode node={child} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

const LayeredStageView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const backNodes = asNodeList(props.backLayer);
  const subjectNodes = asNodeList(props.subjectLayer);
  const frontNodes = asNodeList(props.frontLayer);

  const shouldBlendSubject = subjectNodes.some((n) => {
    const inner = unwrapAdjust(n);
    return (
      inner.typeName === 'PhotoFrame' &&
      inner.props?.cutout !== true &&
      (!inner.props?.clipShape || inner.props.clipShape === 'rect')
    );
  });

  const u = tokens.unitBase;
  const layerPad = Math.round(u * 1.8);
  const layerGap = Math.round(u * 1.2);

  const frontInnerRef = useRef<HTMLDivElement | null>(null);
  const [frontHeight, setFrontHeight] = useState<number>(0);

  useLayoutEffect(() => {
    const el = frontInnerRef.current;
    if (!el) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const h = el.offsetHeight;
      setFrontHeight((prev) => (Math.abs(prev - h) <= 1 ? prev : h));
    };
    measure();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    return () => {
      cancelled = true;
      ro?.disconnect();
    };
  }, [frontNodes.length]);

  // Reserve the foreground overlay band so background display type never
  // collides with foreground titles. Only applies when front content exists.
  const backPadBottom =
    frontNodes.length > 0 && frontHeight > 0
      ? layerPad + frontHeight + layerGap
      : layerPad;

  return (
    <div
      data-node-id={nodeId}
      data-node-type="LayeredStage"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        flex: '1 1 0%',
        minHeight: 0,
        minWidth: 0,
        overflow: 'hidden',
        isolation: 'isolate',
      }}
    >
      {/* Layer 1: Background / Text-Behind-Subject */}
      <div
        data-bounded-container="true"
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'center',
          gap: `${layerGap}px`,
          padding: `${layerPad}px ${layerPad}px ${backPadBottom}px`,
          overflow: 'hidden',
        }}
      >
        {backNodes.map((n, i) => (
          <RenderGraphicNode key={nodeIdOf(n) ?? i} node={n} />
        ))}
      </div>

      {/* Layer 2: Focal Subject Plane */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          mixBlendMode: shouldBlendSubject ? 'lighten' : undefined,
        }}
      >
        {subjectNodes.map((n, i) => (
          <div
            key={nodeIdOf(n) ?? i}
            style={{ width: '100%', height: '100%' }}
          >
            <RenderGraphicNode node={n} inLayeredSubject={shouldBlendSubject} />
          </div>
        ))}
      </div>

      {/* Layer 3: Foreground Editorial Titles & Badges */}
      {frontNodes.length > 0 ? (
        <div
          data-bounded-container="true"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 3,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: frontNodes.length === 1 ? 'flex-end' : 'space-between',
            gap: `${layerGap}px`,
            padding: `${layerPad}px`,
            pointerEvents: 'none',
            overflow: 'hidden',
          }}
        >
          <div
            ref={frontInnerRef}
            style={{
              width: '100%',
              height: frontNodes.length === 1 ? undefined : '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: `${layerGap}px`,
              minHeight: 0,
            }}
          >
            {frontNodes.map((n, i) => (
              <RenderGraphicNode key={nodeIdOf(n) ?? i} node={n} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};

const BentoPosterView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const columns = Math.max(1, Math.min(6, Number(props.columns ?? 2)));
  const gap = Number(props.gap ?? 2);
  const radius = Number(props.radius ?? 2);
  const borderColor =
    (props.borderColor as string | undefined) ?? 'rgba(17,17,17,0.18)';
  const children = asNodeList(props.children);

  const u = tokens.unitBase;
  const cellPad = Math.round(u * 2);

  return (
    <div
      data-node-id={nodeId}
      data-node-type="BentoPoster"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gridAutoRows: 'minmax(0, 1fr)',
        gap: `${Math.round(gap * u)}px`,
        width: '100%',
        height: '100%',
        flex: '1 1 0%',
        minHeight: 0,
        alignItems: 'stretch',
      }}
    >
      {children.map((child, idx) => (
        <div
          key={nodeIdOf(child) ?? idx}
          data-bounded-container="true"
          style={{
            borderRadius: `${Math.round(radius * u)}px`,
            border: `1px solid ${borderColor}`,
            padding: `${cellPad}px`,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            minWidth: 0,
            minHeight: 0,
          }}
        >
          <RenderGraphicNode node={child} />
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Egaku v2.7 New Components: GlassCard, AuraMesh, SpecTable, ArcText
// ---------------------------------------------------------------------------

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  const a = Math.max(0, Math.min(1, alpha));
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
  }
  return `rgba(255, 255, 255, ${a.toFixed(3)})`;
}

const GlassCardView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const blur = Math.max(0, Math.min(48, Number(props.blur ?? 18)));
  const opacity = Math.max(0, Math.min(1, Number(props.opacity ?? 0.16)));
  const tint = typeof props.tint === 'string' && props.tint.trim() ? props.tint.trim() : '#FFFFFF';
  const borderOpacity = Math.max(0, Math.min(1, Number(props.borderOpacity ?? 0.35)));
  const radius = Math.max(0, Math.min(12, Number(props.radius ?? 2)));
  const paddingKey = String(props.padding ?? 'editorial');
  const children = asNodeList(props.children);
  const u = tokens.unitBase;
  const padPx =
    paddingKey === 'none'
      ? 0
      : paddingKey === 'tight'
      ? Math.round(u * 2)
      : Math.round(u * 3.4);

  return (
    <div
      data-node-id={nodeId}
      data-node-type="GlassCard"
      data-bounded-container="true"
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: `${Math.round(u * 1.6)}px`,
        width: '100%',
        height: '100%',
        minWidth: 0,
        minHeight: 0,
        padding: `${padPx}px`,
        borderRadius: `${Math.round(radius * u)}px`,
        background: `linear-gradient(135deg, ${hexToRgba(tint, Math.min(1, opacity + 0.08))}, ${hexToRgba(tint, Math.max(0.02, opacity * 0.55))})`,
        backdropFilter: `blur(${blur}px) saturate(140%)`,
        WebkitBackdropFilter: `blur(${blur}px) saturate(140%)`,
        border: `1px solid ${hexToRgba('#FFFFFF', borderOpacity)}`,
        boxShadow: `inset 0 1px 0 ${hexToRgba('#FFFFFF', Math.min(1, borderOpacity + 0.2))}, 0 ${Math.round(u * 1.2)}px ${Math.round(u * 4)}px rgba(0,0,0,0.18)`,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {children.map((child, idx) => (
        <RenderGraphicNode key={nodeIdOf(child) ?? idx} node={child} />
      ))}
    </div>
  );
};

const AuraMeshView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const rawColors = Array.isArray(props.colors)
    ? props.colors.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const c0 = rawColors[0] || '#4F46E5';
  const c1 = rawColors[1] || '#EC4899';
  const c2 = rawColors[2] || '#06B6D4';
  const c3 = rawColors[3] || c0;
  const styleKind = String(props.style ?? 'orbs');
  const intensity = Math.max(0, Math.min(1, Number(props.intensity ?? 0.78)));
  const blur = Math.max(0, Math.min(160, Number(props.blur ?? 64)));

  const background =
    styleKind === 'aurora'
      ? `radial-gradient(ellipse 80% 55% at 15% 20%, ${c0} 0%, transparent 65%), radial-gradient(ellipse 75% 50% at 85% 30%, ${c1} 0%, transparent 65%), radial-gradient(ellipse 90% 55% at 50% 85%, ${c2} 0%, transparent 70%)`
      : styleKind === 'radial'
      ? `radial-gradient(circle at 50% 50%, ${c0} 0%, ${c1} 40%, ${c2} 72%, transparent 98%)`
      : styleKind === 'spotlight'
      ? `radial-gradient(circle at 50% 38%, ${c0} 0%, ${c1} 30%, transparent 70%), radial-gradient(circle at 50% 85%, ${c2} 0%, transparent 60%)`
      : `radial-gradient(circle at 22% 28%, ${c0} 0%, transparent 56%), radial-gradient(circle at 78% 26%, ${c1} 0%, transparent 54%), radial-gradient(circle at 64% 78%, ${c2} 0%, transparent 58%), radial-gradient(circle at 24% 82%, ${c3} 0%, transparent 52%)`;

  return (
    <div
      data-node-id={nodeId}
      data-node-type="AuraMesh"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minWidth: 0,
        minHeight: 0,
        overflow: 'hidden',
        flex: '1 1 0%',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '-18%',
          background,
          opacity: intensity,
          filter: blur > 0 ? `blur(${blur}px)` : undefined,
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};

const SpecTableView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const rows = Array.isArray(props.rows)
    ? props.rows.map((r) => String(r)).filter((r) => r.trim().length > 0)
    : [];
  const variant = String(props.variant ?? 'specs');
  const columns = Math.max(1, Math.min(3, Number(props.columns ?? 1)));
  const dividerColor =
    (props.dividerColor as string | undefined) ?? 'rgba(128,128,128,0.32)';
  const color = (props.color as string | undefined) ?? 'currentColor';
  const u = tokens.unitBase;

  if (variant === 'credits') {
    const creditText = rows.join('   ·   ');
    return (
      <div
        data-node-id={nodeId}
        data-node-type="SpecTable"
        data-text-box="true"
        style={{
          width: '100%',
          color,
          borderTop: `1px solid ${dividerColor}`,
          paddingTop: `${Math.round(u * 1.1)}px`,
          textAlign: 'center',
          fontFamily: fontFamilyFor('bebas'),
          fontSize: `${Math.max(12, Math.round(u * 1.75))}px`,
          lineHeight: 1.25,
          letterSpacing: '0.09em',
          textTransform: 'uppercase',
          opacity: 0.9,
          boxSizing: 'border-box',
        }}
      >
        {creditText}
      </div>
    );
  }

  return (
    <div
      data-node-id={nodeId}
      data-node-type="SpecTable"
      data-text-box="true"
      style={{
        width: '100%',
        color,
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        columnGap: `${Math.round(u * 2.4)}px`,
        rowGap: 0,
        boxSizing: 'border-box',
        minWidth: 0,
      }}
    >
      {rows.map((raw, idx) => {
        const sepIdx = raw.indexOf('|');
        const hasPair = sepIdx !== -1;
        const left = hasPair ? raw.slice(0, sepIdx).trim() : variant === 'tracklist' || variant === 'index' ? String(idx + 1).padStart(2, '0') : raw.trim();
        const right = hasPair ? raw.slice(sepIdx + 1).trim() : variant === 'tracklist' || variant === 'index' ? raw.trim() : '';
        return (
          <div
            key={`${idx}-${left}`}
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: `${Math.round(u * 1.2)}px`,
              paddingBlock: `${Math.round(u * 0.72)}px`,
              borderTop: idx < columns ? `1px solid ${dividerColor}` : undefined,
              borderBottom: `1px solid ${dividerColor}`,
              minWidth: 0,
            }}
          >
            <span
              style={{
                fontFamily: variant === 'index' ? fontFamilyFor('anton') : fontFamilyFor('mono'),
                fontSize: `${Math.max(11, Math.round(variant === 'index' ? u * 2.0 : u * 1.45))}px`,
                letterSpacing: variant === 'index' ? '0.02em' : '0.08em',
                textTransform: 'uppercase',
                opacity: hasPair && variant !== 'index' ? 0.72 : 0.96,
                flexShrink: 0,
              }}
            >
              {left}
            </span>
            {right ? (
              <span
                style={{
                  fontFamily: variant === 'tracklist' ? fontFamilyFor('grotesk') : fontFamilyFor('mono'),
                  fontWeight: variant === 'tracklist' ? 600 : 500,
                  fontSize: `${Math.max(11, Math.round(variant === 'tracklist' ? u * 1.7 : u * 1.45))}px`,
                  letterSpacing: variant === 'tracklist' ? '0.01em' : '0.05em',
                  textTransform: variant === 'specs' ? 'uppercase' : undefined,
                  textAlign: 'right',
                  minWidth: 0,
                  overflowWrap: 'anywhere',
                }}
              >
                {right}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

const ArcTextView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const { tokens } = useCanvasStage();
  const uid = useId().replace(/:/g, '');
  const pathId = `egaku-arc-${uid}`;
  const text = String(props.text ?? 'EGAKU STUDIO · EDITION 2026 ·');
  const shape = String(props.shape ?? 'circle');
  const font = (props.font as EgakuFont | undefined) ?? 'unbounded';
  const size = String(props.size ?? 'md');
  const color = (props.color as string | undefined) ?? 'currentColor';
  const letterSpacing = (props.letterSpacing as string | undefined) ?? '0.12em';
  const rotate = Number(props.rotate ?? 0);
  const metrics = FONT_METRICS[font] ?? FONT_METRICS.unbounded;
  const u = tokens.unitBase;

  const boxSize =
    size === 'sm'
      ? Math.round(u * 18)
      : size === 'lg'
      ? Math.round(u * 38)
      : size === 'xl'
      ? Math.round(u * 52)
      : Math.round(u * 26);
  const fontPx =
    size === 'sm' ? 16 : size === 'lg' ? 22 : size === 'xl' ? 24 : 18;

  const d =
    shape === 'arch-top'
      ? 'M 18,120 A 82,82 0 0,1 182,120'
      : shape === 'arch-bottom'
      ? 'M 18,80 A 82,82 0 0,0 182,80'
      : 'M 100,100 m -74,0 a 74,74 0 1,1 148,0 a 74,74 0 1,1 -148,0';

  const viewBox = shape === 'circle' ? '0 0 200 200' : '0 0 200 140';
  const aspectHeight = shape === 'circle' ? boxSize : Math.round(boxSize * 0.7);

  return (
    <div
      data-node-id={nodeId}
      data-node-type="ArcText"
      data-text-box="true"
      style={{
        width: `${boxSize}px`,
        height: `${aspectHeight}px`,
        maxWidth: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        transform: rotate !== 0 ? `rotate(${rotate}deg)` : undefined,
        alignSelf: 'center',
      }}
    >
      <svg
        viewBox={viewBox}
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <defs>
          <path id={pathId} d={d} fill="none" />
        </defs>
        <text
          fill={color}
          style={{
            fontFamily: metrics.fontFamily,
            fontSize: `${fontPx}px`,
            fontWeight: metrics.weight,
            letterSpacing,
            textTransform: metrics.uppercaseDefault ? 'uppercase' : undefined,
          }}
        >
          <textPath
            href={`#${pathId}`}
            startOffset={shape === 'circle' ? '0%' : '50%'}
            textAnchor={shape === 'circle' ? 'start' : 'middle'}
          >
            {text}
          </textPath>
        </text>
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Recursive Node Dispatcher
// ---------------------------------------------------------------------------

export const RenderGraphicNode: React.FC<{
  node: ElementNode;
  inLayeredSubject?: boolean;
}> = ({ node, inLayeredSubject }) => {
  const props = node.props ?? {};
  const id = nodeIdOf(node);

  switch (node.typeName) {
    case 'Canvas':
      return <CanvasView props={props} nodeId={id} />;
    case 'Adjust':
      return (
        <AdjustView
          props={props}
          nodeId={id}
          inLayeredSubject={inLayeredSubject}
        />
      );
    case 'EditorialGrid':
      return <EditorialGridView props={props} nodeId={id} />;
    case 'SplitPanels':
      return <SplitPanelsView props={props} nodeId={id} />;
    case 'LayeredStage':
      return <LayeredStageView props={props} nodeId={id} />;
    case 'BentoPoster':
      return <BentoPosterView props={props} nodeId={id} />;
    case 'GlassCard':
      return <GlassCardView props={props} nodeId={id} />;
    case 'DisplayType':
      return <DisplayTypeView props={props} nodeId={id} />;
    case 'VerticalType':
      return <VerticalTypeView props={props} nodeId={id} />;
    case 'EditorialCopy':
      return <EditorialCopyView props={props} nodeId={id} />;
    case 'KineticRepeat':
      return <KineticRepeatView props={props} nodeId={id} />;
    case 'MetaStrip':
      return <MetaStripView props={props} nodeId={id} />;
    case 'ArcText':
      return <ArcTextView props={props} nodeId={id} />;
    case 'SpecTable':
      return <SpecTableView props={props} nodeId={id} />;
    case 'PhotoFrame':
      return (
        <PhotoFrameView
          props={props}
          nodeId={id}
          inLayeredSubject={inLayeredSubject}
        />
      );
    case 'IconMark':
      return <IconMarkView props={props} nodeId={id} />;
    case 'GeoShape':
      return <GeoShapeView props={props} nodeId={id} />;
    case 'AuraMesh':
      return <AuraMeshView props={props} nodeId={id} />;
    case 'BarcodeTag':
      return <BarcodeTagView props={props} nodeId={id} />;
    case 'StickerBadge':
      return <StickerBadgeView props={props} nodeId={id} />;
    case 'RoughMark':
      return <RoughMarkView props={props} nodeId={id} />;
    case 'CropMarks':
      return <CropMarksView props={props} nodeId={id} />;
    case 'LogoLockup':
      return <LogoLockupView props={props} nodeId={id} />;
    default:
      return null;
  }
};

function isVisualBodyNode(node: ElementNode): boolean {
  const inner = unwrapAdjust(node);
  if (inner.typeName === 'VerticalType') return false;
  return nodeContainsVisualHero(inner);
}

/**
 * Relative flex growth for a body node in a full-height stack.
 * 0 means the node keeps its intrinsic height (text, meta, badges).
 */
function bodyWeightForNode(node: ElementNode, format: CanvasFormat): number {
  const inner = unwrapAdjust(node);
  switch (inner.typeName) {
    case 'LayeredStage':
      return 1.5;
    case 'BentoPoster':
      return 1.25;
    case 'GlassCard':
      return 1.1;
    case 'SplitPanels':
      return 1.25;
    case 'EditorialGrid':
      return nodeContainsVisualHero(inner) ? 1.15 : 0;
    case 'PhotoFrame':
      return 1;
    case 'AuraMesh':
      return 1;
    case 'LogoLockup':
      return format === 'logo-1x1' ? 1.15 : 0;
    case 'KineticRepeat':
      return 0.9;
    case 'GeoShape':
      return 0.85;
    case 'VerticalType':
      return 0.55;
    default:
      return 0;
  }
}

const CanvasView: React.FC<{
  props: Record<string, unknown>;
  nodeId: string;
}> = ({ props, nodeId }) => {
  const format = (props.format as CanvasFormat | undefined) ?? 'poster-2x3';
  const spec = FORMAT_SPECS[format] ?? FORMAT_SPECS['poster-2x3'];
  const tokens = FORMAT_TOKENS[format] ?? FORMAT_TOKENS['poster-2x3'];
  const bg = (props.bg as string | undefined) ?? '#F4F1EA';
  const ink = (props.ink as string | undefined) ?? '#111111';
  const accent = (props.accent as string | undefined) ?? '#D92B2B';
  const grain = Math.max(0, Math.min(1, Number(props.grain ?? 0.16)));
  const halftone = String(props.halftone ?? 'none');
  const paddingKey =
    (props.padding as keyof FormatTokenSet['padding'] | undefined) ??
    'editorial';
  const children = asNodeList(props.children);

  const uid = useId().replace(/:/g, '');
  const filterPrefix = `egk-${uid}`;

  const paddingPx = tokens.padding[paddingKey] ?? tokens.padding.editorial;

  const cropMarks = children.filter(
    (c) => unwrapAdjust(c).typeName === 'CropMarks'
  );
  const flowChildren = children.filter(
    (c) => unwrapAdjust(c).typeName !== 'CropMarks'
  );

  const firstIsMeta =
    flowChildren.length > 0 &&
    unwrapAdjust(flowChildren[0]).typeName === 'MetaStrip';
  const lastIsMeta =
    flowChildren.length > 1 &&
    unwrapAdjust(flowChildren[flowChildren.length - 1]).typeName === 'MetaStrip';

  const topHeader = firstIsMeta ? flowChildren[0] : null;
  const bottomFooter = lastIsMeta
    ? flowChildren[flowChildren.length - 1]
    : null;
  const bodyChildren = flowChildren.slice(
    topHeader ? 1 : 0,
    bottomFooter ? flowChildren.length - 1 : flowChildren.length
  );

  const gapPx = tokens.canvasGap;
  const tightGapPx = tokens.gap.tight;

  const renderSlot = (
    child: ElementNode,
    idx: number,
    options: {
      zone: 'header' | 'body' | 'footer' | 'copy' | 'visual';
      grow?: boolean;
      weight?: number;
    }
  ) => {
    const weight = options.weight ?? 0;
    const grow = options.grow ?? weight > 0;
    return (
      <div
        key={`${options.zone}-${nodeIdOf(child)}-${idx}`}
        data-slot-zone={options.zone}
        style={{
          flex: grow ? `${Math.max(0.2, weight || 1)} 1 0%` : '0 0 auto',
          minWidth: 0,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'stretch',
        }}
      >
        <RenderGraphicNode node={child} />
      </div>
    );
  };

  const renderBoundedColumn = (
    nodes: ElementNode[],
    zone: 'copy' | 'visual',
    gap: number
  ) => (
    <div
      data-bounded-container={zone === 'copy' ? 'true' : undefined}
      data-landscape-column={zone}
      style={{
        minWidth: 0,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: zone === 'copy' ? 'space-between' : 'stretch',
        gap: `${gap}px`,
      }}
    >
      {nodes.map((child, idx) => {
        const weight = bodyWeightForNode(child, format);
        return renderSlot(child, idx, {
          zone,
          grow: weight > 0,
          weight: weight > 0 ? weight : 0,
        });
      })}
    </div>
  );

  const renderLandscapeMiddle = () => {
    const visuals = bodyChildren.filter(isVisualBodyNode);
    const copy = bodyChildren.filter((n) => !isVisualBodyNode(n));

    if (visuals.length > 0 && copy.length > 0) {
      return (
        <div
          data-landscape-columns="true"
          style={{
            flex: '1 1 0%',
            minHeight: 0,
            minWidth: 0,
            display: 'grid',
            gridTemplateColumns: `${tokens.landscapeColumns.copy}fr ${tokens.landscapeColumns.visual}fr`,
            gap: `${gapPx}px`,
            alignItems: 'stretch',
          }}
        >
          {renderBoundedColumn(copy, 'copy', tightGapPx)}
          {renderBoundedColumn(visuals, 'visual', tightGapPx)}
        </div>
      );
    }

    if (visuals.length > 0) {
      return (
        <div
          data-landscape-full-visual="true"
          style={{
            flex: '1 1 0%',
            minHeight: 0,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: `${tightGapPx}px`,
          }}
        >
          {visuals.map((child, idx) => {
            const weight = bodyWeightForNode(child, format);
            return renderSlot(child, idx, {
              zone: 'visual',
              grow: true,
              weight: weight > 0 ? weight : 1,
            });
          })}
        </div>
      );
    }

    if (copy.length === 1) {
      return (
        <div
          data-bounded-container="true"
          style={{
            flex: '1 1 0%',
            minHeight: 0,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          {renderSlot(copy[0], 0, { zone: 'copy', grow: false })}
        </div>
      );
    }

    const mid = Math.ceil(copy.length / 2);
    const left = copy.slice(0, mid);
    const right = copy.slice(mid);
    return (
      <div
        data-landscape-columns="true"
        style={{
          flex: '1 1 0%',
          minHeight: 0,
          minWidth: 0,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
          gap: `${gapPx}px`,
          alignItems: 'stretch',
        }}
      >
        {renderBoundedColumn(left, 'copy', tightGapPx)}
        {right.length > 0 ? (
          renderBoundedColumn(right, 'copy', tightGapPx)
        ) : (
          <div />
        )}
      </div>
    );
  };

  return (
    <CanvasStageContext.Provider
      value={{ format, spec, tokens, filterPrefix }}
    >
      <div
        className="egaku-canvas-root"
        data-testid="egaku-canvas-artboard"
        data-node-id={nodeId}
        data-node-type="Canvas"
        data-format={format}
        data-logical-width={spec.width}
        data-logical-height={spec.height}
        style={
          {
            position: 'relative',
            width: `${spec.width}px`,
            height: `${spec.height}px`,
            background: bg,
            color: ink,
            '--egaku-ink': ink,
            '--egaku-accent': accent,
            '--egaku-bg': bg,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            padding: `${paddingPx}px`,
            boxSizing: 'border-box',
          } as React.CSSProperties
        }
      >
        <SvgFilters idPrefix={filterPrefix} />

        {/* Full-height content stack with growing zones */}
        <div
          data-canvas-flow="true"
          style={{
            position: 'relative',
            zIndex: 2,
            flex: '1 1 0%',
            minHeight: 0,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: `${gapPx}px`,
          }}
        >
          {topHeader
            ? renderSlot(topHeader, -1, { zone: 'header', grow: false })
            : null}

          {tokens.isLandscape ? (
            renderLandscapeMiddle()
          ) : bodyChildren.length > 0 ? (
            bodyChildren.map((child, idx) => {
              const weight = bodyWeightForNode(child, format);
              return renderSlot(child, idx, {
                zone: 'body',
                grow: weight > 0,
                weight,
              });
            })
          ) : (
            <div style={{ flex: '1 1 0%', minHeight: 0 }} />
          )}

          {bottomFooter
            ? renderSlot(bottomFooter, 999, { zone: 'footer', grow: false })
            : null}
        </div>

        {/* Registration / Print Crop Marks */}
        {cropMarks.map((cm, idx) => (
          <RenderGraphicNode key={nodeIdOf(cm) ?? `crop-${idx}`} node={cm} />
        ))}

        {/* CSS Halftone Dot Screen Overlay */}
        {halftone !== 'none' ? (
          <div
            aria-hidden="true"
            className={
              halftone === 'bold'
                ? 'egaku-halftone-bold'
                : 'egaku-halftone-subtle'
            }
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 20,
              opacity: halftone === 'bold' ? 0.14 : 0.075,
              mixBlendMode: 'multiply',
            }}
          />
        ) : null}

        {/* SVG Paper / Film Grain Overlay */}
        {grain > 0 ? (
          <svg
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 21,
              opacity: grain * 0.45,
              mixBlendMode: 'overlay',
            }}
          >
            <rect
              width="100%"
              height="100%"
              filter={`url(#${getPaperGrainFilterId(filterPrefix)})`}
            />
          </svg>
        ) : null}
      </div>
    </CanvasStageContext.Provider>
  );
};

export interface EgakuCanvasProps {
  root: ElementNode | null;
  className?: string;
  resolveMediaQuery?: MediaQueryResolver;
  /**
   * - 'width': fills container width and scales exact fixed stage height proportionally (default for cards/galleries)
   * - 'contain': scales exact fixed stage to fit inside container width & height
   * - 'none': renders raw logical pixel dimensions (e.g. 1080×1620) directly without internal CSS scale
   */
  fitMode?: CanvasFitMode;
}

export const EgakuCanvas: React.FC<EgakuCanvasProps> = ({
  root,
  className,
  resolveMediaQuery,
  fitMode = 'width',
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({
    w: 0,
    h: 0,
  });

  const format =
    (root?.props?.format as CanvasFormat | undefined) ?? 'poster-2x3';
  const spec = FORMAT_SPECS[format] ?? FORMAT_SPECS['poster-2x3'];

  useLayoutEffect(() => {
    if (fitMode === 'none') return;
    const el = wrapperRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        setBoxSize({ w: rect.width, h: rect.height });
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitMode, spec.width, spec.height]);

  if (!root) {
    return (
      <div
        data-testid="egaku-canvas-empty"
        className={className}
        style={{
          width: fitMode === 'none' ? `${spec.width}px` : '100%',
          height: fitMode === 'none' ? `${spec.height}px` : undefined,
          aspectRatio: fitMode === 'none' ? undefined : spec.aspectRatioCss,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid rgba(17,17,17,0.14)',
          backgroundColor: '#F4F1EA',
          color: '#737373',
          fontFamily: fontFamilyFor('mono'),
          fontSize: fitMode === 'none' ? '24px' : '12px',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
        }}
      >
        Awaiting Canvas root statement
      </div>
    );
  }

  if (fitMode === 'none') {
    return (
      <MediaResolverContext.Provider value={resolveMediaQuery}>
        <div
          className={className}
          style={{
            width: `${spec.width}px`,
            height: `${spec.height}px`,
            position: 'relative',
          }}
        >
          <RenderGraphicNode node={root} />
        </div>
      </MediaResolverContext.Provider>
    );
  }

  const measuredW = boxSize.w > 0 ? boxSize.w : 320;
  const scale =
    fitMode === 'contain' && boxSize.h > 0
      ? Math.min(measuredW / spec.width, boxSize.h / spec.height)
      : measuredW / spec.width;

  return (
    <MediaResolverContext.Provider value={resolveMediaQuery}>
      <div
        ref={wrapperRef}
        className={className}
        style={{
          width: '100%',
          height: fitMode === 'contain' ? '100%' : undefined,
          aspectRatio: fitMode === 'width' ? spec.aspectRatioCss : undefined,
          position: 'relative',
          overflow: 'hidden',
          display: fitMode === 'contain' ? 'flex' : 'block',
          alignItems: fitMode === 'contain' ? 'center' : undefined,
          justifyContent: fitMode === 'contain' ? 'center' : undefined,
        }}
      >
        <div
          data-stage-scale={scale}
          style={{
            width: `${spec.width * scale}px`,
            height: `${spec.height * scale}px`,
            position: 'relative',
            flexShrink: 0,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${spec.width}px`,
              height: `${spec.height}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            <RenderGraphicNode node={root} />
          </div>
        </div>
      </div>
    </MediaResolverContext.Provider>
  );
};
