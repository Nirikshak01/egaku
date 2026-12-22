import { applyAdjustInProgram, updateNodePropInProgram } from '../engine/edits';
import { parseEgakuProgram } from '../engine/parser';
import { getEffectiveAdjust } from '../engine/treeOps';
import type { FormatSpec } from '../engine/types';

export type LintIssueKind = 'overflow' | 'collision' | 'contrast' | 'empty-area';

export interface LintIssue {
  kind: LintIssueKind;
  severity: 'warning' | 'error';
  nodeId?: string;
  message: string;
  metrics?: Record<string, number | string>;
  suggestedColor?: string;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface LintElementInput {
  nodeId: string;
  nodeType: string;
  rect: RectLike;
  isText: boolean;
  inLayeredStage?: boolean;
  isDecorativeBackdrop?: boolean;
}

export interface LayoutLintInput {
  viewportWidth: number;
  viewportHeight: number;
  elements: LintElementInput[];
}

const clampChannel = (n: number): number => Math.max(0, Math.min(255, Math.round(n)));

export function parseCssColor(input: string): RgbColor | null {
  const raw = input.trim().toLowerCase();
  if (!raw || raw === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (raw.startsWith('#')) {
    const hex = raw.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      if ([r, g, b].some(Number.isNaN)) return null;
      return { r, g, b, a: 1 };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if ([r, g, b, a].some(Number.isNaN)) return null;
      return { r, g, b, a };
    }
    return null;
  }
  const rgbMatch = raw.match(
    /^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)(?:[\s,/]+([0-9.]+%?))?\s*\)$/
  );
  if (rgbMatch) {
    const r = clampChannel(Number(rgbMatch[1]));
    const g = clampChannel(Number(rgbMatch[2]));
    const b = clampChannel(Number(rgbMatch[3]));
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      const rawA = rgbMatch[4];
      a = rawA.endsWith('%') ? Number(rawA.slice(0, -1)) / 100 : Number(rawA);
    }
    if (!Number.isFinite(a)) a = 1;
    return { r, g, b, a: Math.max(0, Math.min(1, a)) };
  }
  return null;
}

export function compositeColor(fg: RgbColor, bg: RgbColor): RgbColor {
  const a = Math.max(0, Math.min(1, fg.a));
  const bgA = Math.max(0, Math.min(1, bg.a));
  const outA = a + bgA * (1 - a);
  if (outA <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  return {
    r: (fg.r * a + bg.r * bgA * (1 - a)) / outA,
    g: (fg.g * a + bg.g * bgA * (1 - a)) / outA,
    b: (fg.b * a + bg.b * bgA * (1 - a)) / outA,
    a: outA,
  };
}

function srgbChannel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(color: RgbColor): number {
  return 0.2126 * srgbChannel(color.r) + 0.7152 * srgbChannel(color.g) + 0.0722 * srgbChannel(color.b);
}

export function contrastRatio(fg: RgbColor, bg: RgbColor): number {
  const composed = compositeColor(fg, bg);
  const l1 = relativeLuminance(composed);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function colorToHex(color: RgbColor): string {
  const hex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${hex(color.r)}${hex(color.g)}${hex(color.b)}`.toUpperCase();
}

export function rectIntersectionArea(a: RectLike, b: RectLike): number {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.left + a.width, b.left + b.width);
  const bottom = Math.min(a.top + a.height, b.top + b.height);
  if (right <= left || bottom <= top) return 0;
  return (right - left) * (bottom - top);
}

function isOverflow(rect: RectLike, vw: number, vh: number, tolerance: number): boolean {
  return (
    rect.left < -tolerance ||
    rect.top < -tolerance ||
    rect.left + rect.width > vw + tolerance ||
    rect.top + rect.height > vh + tolerance
  );
}

const COVERAGE_GRID = 12;

export function computeCoverageRatio(
  viewportWidth: number,
  viewportHeight: number,
  elements: LintElementInput[]
): number {
  if (viewportWidth <= 0 || viewportHeight <= 0) return 0;
  const content = elements.filter((el) => !el.inLayeredStage);
  if (content.length === 0) return 0;
  let covered = 0;
  const total = COVERAGE_GRID * COVERAGE_GRID;
  for (let gy = 0; gy < COVERAGE_GRID; gy++) {
    for (let gx = 0; gx < COVERAGE_GRID; gx++) {
      const px = ((gx + 0.5) / COVERAGE_GRID) * viewportWidth;
      const py = ((gy + 0.5) / COVERAGE_GRID) * viewportHeight;
      const hit = content.some(
        (el) =>
          px >= el.rect.left &&
          px <= el.rect.left + el.rect.width &&
          py >= el.rect.top &&
          py <= el.rect.top + el.rect.height
      );
      if (hit) covered++;
    }
  }
  return covered / total;
}

export const MIN_CONTENT_COVERAGE = 0.16;

export function detectLayoutIssues(input: LayoutLintInput): LintIssue[] {
  const issues: LintIssue[] = [];
  const { viewportWidth: vw, viewportHeight: vh, elements } = input;
  if (vw <= 0 || vh <= 0) return issues;
  const tolerance = Math.max(4, Math.min(vw, vh) * 0.004);

  // 1. Overflow beyond artboard bounds (skip intentionally stage-clipped decorative backdrops)
  for (const el of elements) {
    if (el.isDecorativeBackdrop) continue;
    if (isOverflow(el.rect, vw, vh, tolerance)) {
      const overflowLeft = Math.max(0, -el.rect.left);
      const overflowTop = Math.max(0, -el.rect.top);
      const overflowRight = Math.max(0, el.rect.left + el.rect.width - vw);
      const overflowBottom = Math.max(0, el.rect.top + el.rect.height - vh);
      issues.push({
        kind: 'overflow',
        severity: 'error',
        nodeId: el.nodeId,
        message: `${el.nodeType || el.nodeId} overflows the artboard (${Math.round(
          Math.max(overflowLeft, overflowRight, overflowTop, overflowBottom)
        )}px outside).`,
        metrics: {
          overflowLeft,
          overflowTop,
          overflowRight,
          overflowBottom,
          width: el.rect.width,
          height: el.rect.height,
          left: el.rect.left,
          top: el.rect.top,
        },
      });
    }
  }

  // 2. Collisions between text blocks (skip intentional LayeredStage overlaps)
  const textEls = elements.filter((el) => el.isText && !el.inLayeredStage);
  for (let i = 0; i < textEls.length; i++) {
    for (let j = i + 1; j < textEls.length; j++) {
      const a = textEls[i];
      const b = textEls[j];
      if (a.nodeId === b.nodeId) continue;
      const areaA = a.rect.width * a.rect.height;
      const areaB = b.rect.width * b.rect.height;
      if (areaA <= 0 || areaB <= 0) continue;
      const overlap = rectIntersectionArea(a.rect, b.rect);
      if (overlap <= 16) continue;
      const minArea = Math.min(areaA, areaB);
      const ratio = overlap / minArea;
      if (ratio > 0.18) {
        issues.push({
          kind: 'collision',
          severity: 'error',
          nodeId: b.nodeId,
          message: `${a.nodeType || a.nodeId} collides with ${b.nodeType || b.nodeId} (${Math.round(
            ratio * 100
          )}% overlap).`,
          metrics: {
            overlapArea: overlap,
            overlapRatio: ratio,
            otherNodeId: a.nodeId,
            nodeWidth: b.rect.width,
            nodeHeight: b.rect.height,
          },
        });
      }
    }
  }

  // 3. Empty area / weak content coverage
  const coverage = computeCoverageRatio(vw, vh, elements);
  if (elements.length < 2 || coverage < MIN_CONTENT_COVERAGE) {
    const largest = elements
      .filter((el) => !el.inLayeredStage)
      .slice()
      .sort((a, b) => b.rect.width * b.rect.height - a.rect.width * a.rect.height)[0];
    issues.push({
      kind: 'empty-area',
      severity: 'warning',
      nodeId: largest?.nodeId,
      message:
        elements.length < 2
          ? 'Artboard looks empty — fewer than 2 visible content nodes rendered.'
          : `Large empty area detected (${Math.round(coverage * 100)}% content coverage).`,
      metrics: {
        coverage,
        elementCount: elements.length,
      },
    });
  }

  return issues;
}

const TEXT_NODE_TYPES = new Set([
  'DisplayType',
  'VerticalType',
  'EditorialCopy',
  'KineticRepeat',
  'MetaStrip',
  'ArcText',
  'SpecTable',
  'LogoLockup',
  'BarcodeTag',
  'StickerBadge',
]);

const DECORATIVE_BACKDROP_TYPES = new Set([
  'GeoShape',
  'AuraMesh',
  'KineticRepeat',
]);

function resolveBackgroundColor(el: HTMLElement, artboard: HTMLElement): RgbColor {
  let current: HTMLElement | null = el;
  while (current && current !== artboard.parentElement) {
    const bg = getComputedStyle(current).backgroundColor;
    const parsed = parseCssColor(bg);
    if (parsed && parsed.a > 0.05) return parsed;
    current = current.parentElement;
  }
  return { r: 255, g: 255, b: 255, a: 1 };
}

/**
 * Inspects the rendered artboard DOM for overflow, text collisions,
 * contrast failures, and empty area. Uses bounding boxes relative to artboard.
 */
export function lintRenderedArtboard(artboard: HTMLElement): LintIssue[] {
  const boardRect = artboard.getBoundingClientRect();
  if (boardRect.width <= 0 || boardRect.height <= 0) return [];
  const layoutWidth = artboard.offsetWidth || boardRect.width;
  const layoutHeight = artboard.offsetHeight || boardRect.height;
  const scaleX = boardRect.width / layoutWidth;
  const scaleY = boardRect.height / layoutHeight;
  const rawNodes = Array.from(artboard.querySelectorAll<HTMLElement>('[data-node-id]'));
  const elements: LintElementInput[] = [];
  const textMetrics: Array<{
    nodeId: string;
    nodeType: string;
    color: string;
    fontSize: number;
    fontWeight: number;
    background: RgbColor;
  }> = [];

  for (const el of rawNodes) {
    const nodeId = el.getAttribute('data-node-id');
    const nodeType = el.getAttribute('data-node-type') ?? '';
    if (
      !nodeId ||
      nodeId === 'root' ||
      nodeType === 'Canvas' ||
      nodeType === 'Adjust' ||
      nodeType === 'TextureOverlay' ||
      nodeType === 'TapeStrip' ||
      nodeType === 'CrosshairHUD'
    ) {
      continue;
    }
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
      continue;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const rect: RectLike = {
      left: (r.left - boardRect.left) / scaleX,
      top: (r.top - boardRect.top) / scaleY,
      width: r.width / scaleX,
      height: r.height / scaleY,
    };
    const isText = TEXT_NODE_TYPES.has(nodeType);
    const inLayeredStage = Boolean(el.closest('[data-node-type="LayeredStage"]'));
    const isDecorativeBackdrop =
      inLayeredStage && DECORATIVE_BACKDROP_TYPES.has(nodeType);
    elements.push({ nodeId, nodeType, rect, isText, inLayeredStage, isDecorativeBackdrop });
    if (isText) {
      // DisplayType applies its typography/color to an inner text element, so
      // the outer data-node-id wrapper only inherits the Canvas ink color.
      const inner =
        nodeType === 'DisplayType'
          ? (el.firstElementChild as HTMLElement | null)
          : null;
      const textStyle = inner ? getComputedStyle(inner) : style;
      textMetrics.push({
        nodeId,
        nodeType,
        color: textStyle.color,
        fontSize: parseFloat(textStyle.fontSize) || 16,
        fontWeight: Number(textStyle.fontWeight) || 400,
        background: resolveBackgroundColor(el, artboard),
      });
    }
  }

  const issues = detectLayoutIssues({
    viewportWidth: layoutWidth,
    viewportHeight: layoutHeight,
    elements,
  });

  // 4. Contrast checks on rendered text nodes
  const seenContrast = new Set<string>();
  for (const t of textMetrics) {
    const fg = parseCssColor(t.color);
    if (!fg || fg.a <= 0.05) continue;
    const ratio = contrastRatio(fg, t.background);
    const isLarge = t.fontSize >= 24 || (t.fontSize >= 18 && t.fontWeight >= 700);
    const threshold = isLarge ? 3 : 4.5;
    if (ratio < threshold && !seenContrast.has(t.nodeId)) {
      seenContrast.add(t.nodeId);
      const candidates: Array<{ color: RgbColor; ratio: number }> = [
        { color: { r: 17, g: 17, b: 17, a: 1 }, ratio: contrastRatio({ r: 17, g: 17, b: 17, a: 1 }, t.background) },
        { color: { r: 250, g: 250, b: 250, a: 1 }, ratio: contrastRatio({ r: 250, g: 250, b: 250, a: 1 }, t.background) },
      ];
      candidates.sort((a, b) => b.ratio - a.ratio);
      issues.push({
        kind: 'contrast',
        severity: 'warning',
        nodeId: t.nodeId,
        message: `${t.nodeType} contrast is ${ratio.toFixed(2)}:1 (needs ${threshold}:1).`,
        metrics: {
          ratio,
          threshold,
          fontSize: t.fontSize,
          fontWeight: t.fontWeight,
        },
        suggestedColor: colorToHex(candidates[0].color),
      });
    }
  }

  return issues;
}

export interface LintAutoFixResult {
  code: string;
  fixed: LintIssue[];
  remaining: LintIssue[];
  changed: boolean;
}

/**
 * Deterministically repairs lint issues in OpenUI Lang code:
 * overflow → nudge + scale via Adjust, collision → shrink colliding node,
 * contrast → recolor to accessible ink/paper, empty-area → enlarge largest visual.
 */
export function autoFixProgramForLint(params: {
  program: string;
  issues: LintIssue[];
  formatSpec: Pick<FormatSpec, 'width' | 'height'>;
  fallbackInk?: string;
}): LintAutoFixResult {
  let code = params.program;
  const fixed: LintIssue[] = [];
  const remaining: LintIssue[] = [];
  const handledNodes = new Set<string>();
  const width = params.formatSpec.width;
  const height = params.formatSpec.height;

  for (const issue of params.issues) {
    const nodeId = issue.nodeId;
    if (!nodeId) {
      remaining.push(issue);
      continue;
    }
    const parsed = parseEgakuProgram(code);
    if (!parsed.root) {
      remaining.push(issue);
      continue;
    }
    const key = `${issue.kind}:${nodeId}`;
    if (handledNodes.has(key)) {
      fixed.push(issue);
      continue;
    }
    let next = code;

    if (issue.kind === 'overflow') {
      const left = Number(issue.metrics?.left ?? 0);
      const top = Number(issue.metrics?.top ?? 0);
      const w = Number(issue.metrics?.width ?? 0);
      const h = Number(issue.metrics?.height ?? 0);
      const eff = getEffectiveAdjust(parsed.root, nodeId);
      let dx = eff.dx;
      let dy = eff.dy;
      let sx = eff.scaleX;
      let sy = eff.scaleY;
      const overflowLeft = Number(issue.metrics?.overflowLeft ?? 0);
      const overflowTop = Number(issue.metrics?.overflowTop ?? 0);
      const overflowRight = Number(issue.metrics?.overflowRight ?? 0);
      const overflowBottom = Number(issue.metrics?.overflowBottom ?? 0);
      if (overflowLeft > 0) dx += (overflowLeft / width) * 100;
      if (overflowRight > 0) dx -= (overflowRight / width) * 100;
      if (overflowTop > 0) dy += (overflowTop / height) * 100;
      if (overflowBottom > 0) dy -= (overflowBottom / height) * 100;
      if (w > width || h > height) {
        const factor = Math.max(0.62, Math.min(width / Math.max(w, 1), height / Math.max(h, 1)));
        sx = Math.max(0.25, sx * factor);
        sy = Math.max(0.25, sy * factor);
      } else if (left < 0 || top < 0) {
        sx = Math.max(0.75, sx * 0.94);
        sy = Math.max(0.75, sy * 0.94);
      }
      next = applyAdjustInProgram(code, nodeId, {
        dx: Number(dx.toFixed(3)),
        dy: Number(dy.toFixed(3)),
        scaleX: Number(sx.toFixed(3)),
        scaleY: Number(sy.toFixed(3)),
      });
    } else if (issue.kind === 'collision') {
      const eff = getEffectiveAdjust(parsed.root, nodeId);
      next = applyAdjustInProgram(code, nodeId, {
        scaleX: Number((eff.scaleX * 0.92).toFixed(3)),
        scaleY: Number((eff.scaleY * 0.92).toFixed(3)),
      });
    } else if (issue.kind === 'contrast') {
      const color = issue.suggestedColor ?? params.fallbackInk ?? '#111111';
      next = updateNodePropInProgram(code, nodeId, 'color', color);
    } else if (issue.kind === 'empty-area') {
      const eff = getEffectiveAdjust(parsed.root, nodeId);
      if (eff.scaleX < 1.14) {
        next = applyAdjustInProgram(code, nodeId, {
          scaleX: Number(Math.min(1.14, eff.scaleX * 1.08).toFixed(3)),
          scaleY: Number(Math.min(1.14, eff.scaleY * 1.08).toFixed(3)),
        });
      }
    }

    if (next !== code) {
      const check = parseEgakuProgram(next);
      if (check.root && check.meta.errors.filter((e) => e.severity !== 'warning').length === 0) {
        code = next;
        fixed.push(issue);
        handledNodes.add(key);
      } else {
        remaining.push(issue);
      }
    } else {
      remaining.push(issue);
    }
  }

  return { code, fixed, remaining, changed: code !== params.program };
}
