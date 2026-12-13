import type { DefGradNode, OpenUIAst, SceneNode } from '@egaku/core';
import { hexToRgb, RESET } from './themes.js';

interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

type Paint =
  | { kind: 'none' }
  | { kind: 'solid'; color: RGBA }
  | { kind: 'grad'; grad: DefGradNode };

function parseColor(hex: string | undefined, opacity = 1): RGBA | null {
  if (!hex || hex === 'none' || hex === 'transparent') return null;
  if (!hex.startsWith('#')) return { r: 220, g: 220, b: 220, a: opacity };
  const [r, g, b] = hexToRgb(hex);
  return { r, g, b, a: Math.max(0, Math.min(1, opacity)) };
}

function parseOffsetPct(offset: string): number {
  const n = parseFloat(offset.replace('%', ''));
  if (!Number.isFinite(n)) return 0;
  return offset.includes('%') ? n / 100 : n <= 1 ? n : n / 100;
}

function sampleGrad(grad: DefGradNode, nx: number, ny: number, opacity: number, cw: number, ch: number): RGBA {
  const stops = grad.stops;
  if (stops.length === 0) return { r: 255, g: 255, b: 255, a: opacity };

  const hasPct = grad.rawCoords.some((c) => c.endsWith('%'));
  const maxVal = Math.max(0, ...grad.coords.map((n) => Math.abs(n)));
  const normCoord = (val: number, dim: number): number => {
    if (hasPct) return val / 100;
    if (maxVal <= 1) return val;
    return val / Math.max(1, dim);
  };

  let t = 0;
  if (grad.gradType === 'radial') {
    const cx = normCoord(grad.coords[0] ?? 0.5, cw);
    const cy = normCoord(grad.coords[1] ?? 0.5, ch);
    const r = Math.max(0.01, normCoord(grad.coords[2] ?? 0.5, Math.max(cw, ch)));
    t = Math.hypot(nx - cx, ny - cy) / r;
  } else {
    const x1 = normCoord(grad.coords[0] ?? 0, cw);
    const y1 = normCoord(grad.coords[1] ?? 0, ch);
    const x2 = normCoord(grad.coords[2] ?? 1, cw);
    const y2 = normCoord(grad.coords[3] ?? 0, ch);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    t = len2 > 0 ? ((nx - x1) * dx + (ny - y1) * dy) / len2 : 0;
  }
  t = Math.max(0, Math.min(1, t));

  let s0 = stops[0];
  let s1 = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    const o0 = parseOffsetPct(stops[i].offset);
    const o1 = parseOffsetPct(stops[i + 1].offset);
    if (t >= o0 && t <= o1) {
      s0 = stops[i];
      s1 = stops[i + 1];
      const span = Math.max(0.0001, o1 - o0);
      const localT = (t - o0) / span;
      const c0 = parseColor(s0.color, 1) ?? { r: 0, g: 0, b: 0, a: 1 };
      const c1 = parseColor(s1.color, 1) ?? { r: 255, g: 255, b: 255, a: 1 };
      return {
        r: Math.round(c0.r + (c1.r - c0.r) * localT),
        g: Math.round(c0.g + (c1.g - c0.g) * localT),
        b: Math.round(c0.b + (c1.b - c0.b) * localT),
        a: opacity,
      };
    }
  }
  const c = parseColor(t <= 0.5 ? s0.color : s1.color, opacity);
  return c ?? { r: 255, g: 255, b: 255, a: opacity };
}

function resolvePaint(
  raw: string | undefined,
  grads: Map<string, DefGradNode>,
  opacity: number,
  defaultFill?: string,
): Paint {
  const val = raw ?? defaultFill;
  if (!val || val === 'none' || val === 'transparent') return { kind: 'none' };
  const urlMatch = val.match(/^url\(#([^)]+)\)$/);
  if (urlMatch) {
    const g = grads.get(urlMatch[1]);
    if (g) return { kind: 'grad', grad: g };
    return { kind: 'solid', color: { r: 160, g: 180, b: 240, a: opacity } };
  }
  const c = parseColor(val, opacity);
  return c ? { kind: 'solid', color: c } : { kind: 'none' };
}

interface Pt {
  x: number;
  y: number;
}

function flattenPath(d: string): { subpaths: Pt[][]; closed: boolean[] } {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) ?? [];
  const subpaths: Pt[][] = [];
  const closed: boolean[] = [];
  let current: Pt[] = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCtrl: Pt | null = null;
  let lastCmd = '';
  let i = 0;

  const nextNum = (): number => {
    const n = Number(tokens[i++]);
    return Number.isFinite(n) ? n : 0;
  };
  const hasNum = (): boolean => i < tokens.length && !/^[a-zA-Z]$/.test(tokens[i]);

  const flush = (isClosed: boolean) => {
    if (current.length > 0) {
      subpaths.push(current);
      closed.push(isClosed);
      current = [];
    }
  };

  while (i < tokens.length) {
    const tok = tokens[i];
    if (/^[a-zA-Z]$/.test(tok)) {
      lastCmd = tok;
      i++;
    } else if (!lastCmd) {
      i++;
      continue;
    }

    const cmd = lastCmd;
    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'Z') {
      if (current.length > 0) current.push({ x: sx, y: sy });
      cx = sx;
      cy = sy;
      flush(true);
      lastCtrl = null;
      lastCmd = '';
      continue;
    }

    if (!hasNum()) continue;

    switch (upper) {
      case 'M': {
        flush(false);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        cx = x;
        cy = y;
        sx = x;
        sy = y;
        current.push({ x, y });
        lastCmd = rel ? 'l' : 'L';
        lastCtrl = null;
        break;
      }
      case 'L': {
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        cx = x;
        cy = y;
        current.push({ x, y });
        lastCtrl = null;
        break;
      }
      case 'H': {
        const x = nextNum() + (rel ? cx : 0);
        cx = x;
        current.push({ x, y: cy });
        lastCtrl = null;
        break;
      }
      case 'V': {
        const y = nextNum() + (rel ? cy : 0);
        cy = y;
        current.push({ x: cx, y });
        lastCtrl = null;
        break;
      }
      case 'Q': {
        const x1 = nextNum() + (rel ? cx : 0);
        const y1 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        const steps = 10;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const u = 1 - t;
          current.push({
            x: u * u * cx + 2 * u * t * x1 + t * t * x,
            y: u * u * cy + 2 * u * t * y1 + t * t * y,
          });
        }
        lastCtrl = { x: x1, y: y1 };
        cx = x;
        cy = y;
        break;
      }
      case 'T': {
        const x1: number = lastCtrl ? 2 * cx - lastCtrl.x : cx;
        const y1: number = lastCtrl ? 2 * cy - lastCtrl.y : cy;
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        const steps = 10;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const u = 1 - t;
          current.push({
            x: u * u * cx + 2 * u * t * x1 + t * t * x,
            y: u * u * cy + 2 * u * t * y1 + t * t * y,
          });
        }
        lastCtrl = { x: x1, y: y1 };
        cx = x;
        cy = y;
        break;
      }
      case 'C': {
        const x1 = nextNum() + (rel ? cx : 0);
        const y1 = nextNum() + (rel ? cy : 0);
        const x2 = nextNum() + (rel ? cx : 0);
        const y2 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        const steps = 12;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const u = 1 - t;
          current.push({
            x: u * u * u * cx + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x,
            y: u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y,
          });
        }
        lastCtrl = { x: x2, y: y2 };
        cx = x;
        cy = y;
        break;
      }
      case 'S': {
        const x1: number = lastCtrl ? 2 * cx - lastCtrl.x : cx;
        const y1: number = lastCtrl ? 2 * cy - lastCtrl.y : cy;
        const x2 = nextNum() + (rel ? cx : 0);
        const y2 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        const steps = 12;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const u = 1 - t;
          current.push({
            x: u * u * u * cx + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x,
            y: u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y,
          });
        }
        lastCtrl = { x: x2, y: y2 };
        cx = x;
        cy = y;
        break;
      }
      case 'A': {
        // Approximate arc with endpoint line segment
        nextNum();
        nextNum();
        nextNum();
        nextNum();
        nextNum();
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        cx = x;
        cy = y;
        current.push({ x, y });
        lastCtrl = null;
        break;
      }
      default:
        i++;
        break;
    }
  }
  flush(false);
  return { subpaths, closed };
}

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function pointInPolygon(px: number, py: number, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

class PixelBuffer {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;

  constructor(width: number, height: number, bg: RGBA) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      this.data[i * 4] = bg.r;
      this.data[i * 4 + 1] = bg.g;
      this.data[i * 4 + 2] = bg.b;
      this.data[i * 4 + 3] = 255;
    }
  }

  blend(px: number, py: number, color: RGBA): void {
    if (px < 0 || py < 0 || px >= this.width || py >= this.height || color.a <= 0) return;
    const idx = (py * this.width + px) * 4;
    const a = color.a;
    const inv = 1 - a;
    this.data[idx] = Math.round(color.r * a + this.data[idx] * inv);
    this.data[idx + 1] = Math.round(color.g * a + this.data[idx + 1] * inv);
    this.data[idx + 2] = Math.round(color.b * a + this.data[idx + 2] * inv);
  }
}

export function rasterizeAstToBuffer(
  ast: OpenUIAst,
  pixelW: number,
  pixelH: number,
  fallbackBgHex: string,
): PixelBuffer {
  const bg = parseColor(ast.canvas.bgHex, 1) ?? parseColor(fallbackBgHex, 1) ?? { r: 20, g: 20, b: 26, a: 1 };
  const buf = new PixelBuffer(pixelW, pixelH, bg);

  const cw = ast.canvas.width || 512;
  const ch = ast.canvas.height || 512;
  const scale = Math.min(pixelW / cw, pixelH / ch);
  const offX = (pixelW - cw * scale) / 2;
  const offY = (pixelH - ch * scale) / 2;

  const toPxX = (x: number) => x * scale + offX;
  const toPxY = (y: number) => y * scale + offY;
  const toSvgX = (px: number) => (px - offX) / scale;
  const toSvgY = (py: number) => (py - offY) / scale;

  const grads = new Map<string, DefGradNode>();
  for (const d of ast.defs) {
    if (d.kind === 'def_grad') grads.set(d.id, d);
  }

  const paintColorAt = (paint: Paint, sx: number, sy: number): RGBA | null => {
    if (paint.kind === 'none') return null;
    if (paint.kind === 'solid') return paint.color;
    return sampleGrad(paint.grad, sx / cw, sy / ch, 1, cw, ch);
  };

  const mirrorCoord = (x: number, mirrorAxis: number | null) =>
    mirrorAxis === null ? x : 2 * mirrorAxis - x;

  const drawNode = (node: SceneNode, groupOp: number, mirrorAxis: number | null = null) => {
    if (node.hidden) return;
    if (node.kind === 'group') {
      const nextOp = groupOp * (node.opacity ?? 1);
      for (const c of node.children) drawNode(c, nextOp, mirrorAxis);
      return;
    }
    if (node.kind === 'mirror_x') {
      const nextOp = groupOp * (node.opacity ?? 1);
      for (const c of node.children) drawNode(c, nextOp, mirrorAxis);
      for (const c of node.children) drawNode(c, nextOp, node.axisX);
      return;
    }

    if (node.kind === 'text' || node.kind === 'text_arc' || node.kind === 'use') return;

    if (node.kind === 'mesh_bg') {
      const base = parseColor(node.bg ?? '#09090B', 1) ?? { r: 9, g: 9, b: 11, a: 1 };
      for (let py = 0; py < pixelH; py++) {
        for (let px = 0; px < pixelW; px++) {
          buf.blend(px, py, base);
        }
      }
      return;
    }

    if (node.kind === 'icon') {
      const c = parseColor(node.color ?? '#FFFFFF', groupOp * (node.op ?? 1));
      if (!c) return;
      const minPx = Math.max(0, Math.floor(toPxX(node.x)));
      const maxPx = Math.min(pixelW - 1, Math.ceil(toPxX(node.x + node.size)));
      const minPy = Math.max(0, Math.floor(toPxY(node.y)));
      const maxPy = Math.min(pixelH - 1, Math.ceil(toPxY(node.y + node.size)));
      for (let py = minPy; py <= maxPy; py++) {
        for (let px = minPx; px <= maxPx; px++) {
          if (px === minPx || px === maxPx || py === minPy || py === maxPy) {
            buf.blend(px, py, c);
          }
        }
      }
      return;
    }

    if (node.kind === 'pill' || node.kind === 'button') {
      const isBtn = node.kind === 'button';
      const size = node.size ?? (isBtn ? 16 : 13);
      const pxPad = node.px ?? (isBtn ? 28 : 16);
      const pyPad = node.py ?? (isBtn ? 14 : 8);
      const w = Math.round(node.label.length * size * 0.62 + (node.icon ? size + 8 : 0) + pxPad * 2);
      const h = Math.round(size + pyPad * 2);
      const c = parseColor(node.bg ?? (isBtn ? '#FF3B30' : '#1E293B'), groupOp * (node.op ?? 1));
      if (!c) return;
      const minPx = Math.max(0, Math.floor(toPxX(node.x)));
      const maxPx = Math.min(pixelW - 1, Math.ceil(toPxX(node.x + w)));
      const minPy = Math.max(0, Math.floor(toPxY(node.y)));
      const maxPy = Math.min(pixelH - 1, Math.ceil(toPxY(node.y + h)));
      for (let py = minPy; py <= maxPy; py++) {
        for (let px = minPx; px <= maxPx; px++) {
          buf.blend(px, py, c);
        }
      }
      return;
    }

    if (node.kind === 'card') {
      const c = parseColor(node.bg ?? '#161B22', groupOp * (node.op ?? 0.9));
      if (!c) return;
      const minPx = Math.max(0, Math.floor(toPxX(node.x)));
      const maxPx = Math.min(pixelW - 1, Math.ceil(toPxX(node.x + node.w)));
      const minPy = Math.max(0, Math.floor(toPxY(node.y)));
      const maxPy = Math.min(pixelH - 1, Math.ceil(toPxY(node.y + node.h)));
      for (let py = minPy; py <= maxPy; py++) {
        for (let px = minPx; px <= maxPx; px++) {
          buf.blend(px, py, c);
        }
      }
      return;
    }

    if (node.kind === 'barcode' || node.kind === 'frame' || node.kind === 'divider' || node.kind === 'star') {
      return;
    }

    if (node.kind === 'image') {
      const x0 = mirrorAxis === null ? node.x : 2 * mirrorAxis - (node.x + node.w);
      const minPx = Math.max(0, Math.floor(toPxX(x0)));
      const maxPx = Math.min(pixelW - 1, Math.ceil(toPxX(x0 + node.w)));
      const minPy = Math.max(0, Math.floor(toPxY(node.y)));
      const maxPy = Math.min(pixelH - 1, Math.ceil(toPxY(node.y + node.h)));
      for (let py = minPy; py <= maxPy; py++) {
        for (let px = minPx; px <= maxPx; px++) {
          const border = px === minPx || px === maxPx || py === minPy || py === maxPy;
          buf.blend(px, py, border ? { r: 122, g: 162, b: 247, a: 0.7 } : { r: 120, g: 130, b: 150, a: 0.25 });
        }
      }
      return;
    }

    const op = groupOp * (node.op ?? 1);
    const fillPaint = resolvePaint(
      'fill' in node ? node.fill : undefined,
      grads,
      op,
      node.kind === 'line' || node.kind === 'polyline' ? 'none' : '#000000',
    );
    const strokePaint = resolvePaint(node.stroke, grads, op, 'none');
    const sw = (node.sw ?? 1) * scale;
    const halfSw = Math.max(0.6, sw / 2);

    if (node.kind === 'rect') {
      const rx0 = mirrorAxis === null ? node.x : 2 * mirrorAxis - (node.x + node.w);
      const minPx = Math.max(0, Math.floor(toPxX(rx0) - halfSw - 1));
      const maxPx = Math.min(pixelW - 1, Math.ceil(toPxX(rx0 + node.w) + halfSw + 1));
      const minPy = Math.max(0, Math.floor(toPxY(node.y) - halfSw - 1));
      const maxPy = Math.min(pixelH - 1, Math.ceil(toPxY(node.y + node.h) + halfSw + 1));
      const rx = node.rx ?? 0;

      for (let py = minPy; py <= maxPy; py++) {
        for (let px = minPx; px <= maxPx; px++) {
          const sx = toSvgX(px + 0.5);
          const sy = toSvgY(py + 0.5);
          const dx = Math.max(rx0 + rx - sx, 0, sx - (rx0 + node.w - rx));
          const dy = Math.max(node.y + rx - sy, 0, sy - (node.y + node.h - rx));
          const inside =
            rx > 0
              ? Math.hypot(dx, dy) <= rx && sx >= rx0 && sx <= rx0 + node.w && sy >= node.y && sy <= node.y + node.h
              : sx >= rx0 && sx <= rx0 + node.w && sy >= node.y && sy <= node.y + node.h;

          if (inside && fillPaint.kind !== 'none') {
            const c = paintColorAt(fillPaint, sx, sy);
            if (c) buf.blend(px, py, c);
          }
          if (strokePaint.kind !== 'none') {
            const edgeDist = Math.abs(
              Math.max(
                Math.abs(sx - (rx0 + node.w / 2)) - node.w / 2,
                Math.abs(sy - (node.y + node.h / 2)) - node.h / 2,
              ),
            );
            if (edgeDist * scale <= halfSw) {
              const c = paintColorAt(strokePaint, sx, sy);
              if (c) buf.blend(px, py, c);
            }
          }
        }
      }
      return;
    }

    if (node.kind === 'circle' || node.kind === 'ellipse') {
      const ncx = mirrorCoord(node.cx, mirrorAxis);
      const rx = node.kind === 'circle' ? node.r : node.rx;
      const ry = node.kind === 'circle' ? node.r : node.ry;
      if (rx <= 0 || ry <= 0) return;

      const minPx = Math.max(0, Math.floor(toPxX(ncx - rx) - halfSw - 1));
      const maxPx = Math.min(pixelW - 1, Math.ceil(toPxX(ncx + rx) + halfSw + 1));
      const minPy = Math.max(0, Math.floor(toPxY(node.cy - ry) - halfSw - 1));
      const maxPy = Math.min(pixelH - 1, Math.ceil(toPxY(node.cy + ry) + halfSw + 1));

      for (let py = minPy; py <= maxPy; py++) {
        for (let px = minPx; px <= maxPx; px++) {
          const sx = toSvgX(px + 0.5);
          const sy = toSvgY(py + 0.5);
          const norm = Math.hypot((sx - ncx) / rx, (sy - node.cy) / ry);
          if (norm <= 1 && fillPaint.kind !== 'none') {
            const c = paintColorAt(fillPaint, sx, sy);
            if (c) buf.blend(px, py, c);
          }
          if (strokePaint.kind !== 'none') {
            const approxDistPx = Math.abs(norm - 1) * ((rx + ry) / 2) * scale;
            if (approxDistPx <= halfSw) {
              const c = paintColorAt(strokePaint, sx, sy);
              if (c) buf.blend(px, py, c);
            }
          }
        }
      }
      return;
    }

    if (node.kind === 'line') {
      if (strokePaint.kind === 'none') return;
      const x1 = toPxX(mirrorCoord(node.x1, mirrorAxis));
      const y1 = toPxY(node.y1);
      const x2 = toPxX(mirrorCoord(node.x2, mirrorAxis));
      const y2 = toPxY(node.y2);
      const minPx = Math.max(0, Math.floor(Math.min(x1, x2) - halfSw - 1));
      const maxPx = Math.min(pixelW - 1, Math.ceil(Math.max(x1, x2) + halfSw + 1));
      const minPy = Math.max(0, Math.floor(Math.min(y1, y2) - halfSw - 1));
      const maxPy = Math.min(pixelH - 1, Math.ceil(Math.max(y1, y2) + halfSw + 1));

      for (let py = minPy; py <= maxPy; py++) {
        for (let px = minPx; px <= maxPx; px++) {
          if (distToSegment(px + 0.5, py + 0.5, x1, y1, x2, y2) <= halfSw) {
            const c = paintColorAt(strokePaint, toSvgX(px + 0.5), toSvgY(py + 0.5));
            if (c) buf.blend(px, py, c);
          }
        }
      }
      return;
    }

    const subpaths: Pt[][] = [];
    if (node.kind === 'polygon' || node.kind === 'polyline') {
      const pts = node.points
        .trim()
        .split(/\s+/)
        .map((pair) => {
          const [x, y] = pair.split(',').map(Number);
          return { x: x || 0, y: y || 0 };
        });
      if (pts.length >= 2) subpaths.push(pts);
    } else if (node.kind === 'path') {
      subpaths.push(...flattenPath(node.d).subpaths);
    }

    for (const rawPoly of subpaths) {
      const poly =
        mirrorAxis === null
          ? rawPoly
          : rawPoly.map((p) => ({ x: mirrorCoord(p.x, mirrorAxis), y: p.y }));
      if (poly.length < 2) continue;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const p of poly) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }

      const minPx = Math.max(0, Math.floor(toPxX(minX) - halfSw - 1));
      const maxPx = Math.min(pixelW - 1, Math.ceil(toPxX(maxX) + halfSw + 1));
      const minPy = Math.max(0, Math.floor(toPxY(minY) - halfSw - 1));
      const maxPy = Math.min(pixelH - 1, Math.ceil(toPxY(maxY) + halfSw + 1));

      for (let py = minPy; py <= maxPy; py++) {
        for (let px = minPx; px <= maxPx; px++) {
          const sx = toSvgX(px + 0.5);
          const sy = toSvgY(py + 0.5);
          if (fillPaint.kind !== 'none' && poly.length >= 3 && pointInPolygon(sx, sy, poly)) {
            const c = paintColorAt(fillPaint, sx, sy);
            if (c) buf.blend(px, py, c);
          }
          if (strokePaint.kind !== 'none') {
            for (let k = 0; k < poly.length - 1; k++) {
              const d = distToSegment(
                px + 0.5,
                py + 0.5,
                toPxX(poly[k].x),
                toPxY(poly[k].y),
                toPxX(poly[k + 1].x),
                toPxY(poly[k + 1].y),
              );
              if (d <= halfSw) {
                const c = paintColorAt(strokePaint, sx, sy);
                if (c) buf.blend(px, py, c);
                break;
              }
            }
          }
        }
      }
    }
  };

  for (const node of ast.nodes) {
    drawNode(node, 1);
  }

  return buf;
}

/**
 * Renders an OpenUI AST into Unicode half-block (`▀`) ANSI lines for any terminal.
 */
export function renderAstToHalfBlockLines(
  ast: OpenUIAst,
  cols: number,
  rows: number,
  fallbackBgHex: string,
): string[] {
  const pixelW = Math.max(4, cols);
  const pixelH = Math.max(4, rows * 2);
  const buf = rasterizeAstToBuffer(ast, pixelW, pixelH, fallbackBgHex);
  const lines: string[] = [];

  for (let row = 0; row < rows; row++) {
    let line = '';
    const yTop = row * 2;
    const yBot = yTop + 1;
    for (let x = 0; x < pixelW; x++) {
      const iTop = (yTop * pixelW + x) * 4;
      const iBot = (yBot * pixelW + x) * 4;
      const tr = buf.data[iTop];
      const tg = buf.data[iTop + 1];
      const tb = buf.data[iTop + 2];
      const br = buf.data[iBot];
      const bg = buf.data[iBot + 1];
      const bb = buf.data[iBot + 2];
      line += `\x1b[38;2;${tr};${tg};${tb}m\x1b[48;2;${br};${bg};${bb}m▀`;
    }
    lines.push(line + RESET);
  }

  return lines;
}

export function isKittyTerminal(): boolean {
  return Boolean(process.env.KITTY_WINDOW_ID || process.env.TERM === 'xterm-kitty');
}

export function renderAstToKittyEscape(ast: OpenUIAst, size: number, fallbackBgHex: string): string {
  const buf = rasterizeAstToBuffer(ast, size, size, fallbackBgHex);
  const b64 = Buffer.from(buf.data.buffer).toString('base64');
  const chunks: string[] = [];
  const chunkSize = 4096;
  for (let i = 0; i < b64.length; i += chunkSize) {
    const part = b64.slice(i, i + chunkSize);
    const more = i + chunkSize < b64.length ? 1 : 0;
    if (i === 0) {
      chunks.push(`\x1b_Ga=T,f=32,s=${size},v=${size},t=d,m=${more};${part}\x1b\\`);
    } else {
      chunks.push(`\x1b_Gm=${more};${part}\x1b\\`);
    }
  }
  return chunks.join('');
}
