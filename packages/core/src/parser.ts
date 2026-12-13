import type {
  AnimType,
  BlendMode,
  CanvasInfo,
  CommonStyleProps,
  DefClipNode,
  DefFilterNode,
  DefGlowNode,
  DefGradNode,
  DefNode,
  DefPatternNode,
  FilterType,
  GroupNode,
  MirrorGroupNode,
  OpenUIAst,
  ParseDiagnostic,
  ParseOptions,
  PatternType,
  SceneNode,
} from './types.js';

/**
 * Tokenizes a single OpenUI Vector Lang line respecting double and single quoted strings.
 */
export function tokenizeLine(line: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  const len = line.length;

  while (i < len) {
    while (i < len && (line[i] === ' ' || line[i] === '\t' || line[i] === '\r')) {
      i++;
    }
    if (i >= len) break;

    const ch = line[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let val = '';
      while (i < len && line[i] !== quote) {
        if (line[i] === '\\' && i + 1 < len) {
          const next = line[i + 1];
          if (next === 'n') {
            val += '\n';
            i += 2;
            continue;
          }
          i++;
        }
        val += line[i];
        i++;
      }
      if (i < len && line[i] === quote) i++;
      tokens.push(val);
    } else {
      let val = '';
      while (i < len && line[i] !== ' ' && line[i] !== '\t' && line[i] !== '\r') {
        if (line[i] === '"' || line[i] === "'") {
          const quote = line[i];
          i++;
          while (i < len && line[i] !== quote) {
            if (line[i] === '\\' && i + 1 < len) {
              const next = line[i + 1];
              if (next === 'n') {
                val += '\n';
                i += 2;
                continue;
              }
              i++;
            }
            val += line[i];
            i++;
          }
          if (i < len && line[i] === quote) i++;
        } else {
          val += line[i];
          i++;
        }
      }
      tokens.push(val);
    }
  }

  return tokens;
}

function parseKeyValues(tokens: string[]): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const tok of tokens) {
    const eqIdx = tok.indexOf('=');
    if (eqIdx > 0) {
      const k = tok.slice(0, eqIdx).trim().toLowerCase();
      const v = tok.slice(eqIdx + 1).trim();
      attrs[k] = v;
    }
  }
  return attrs;
}

function num(v: string | undefined, fallback = 0): number {
  if (v === undefined) return fallback;
  const cleaned = v.replace(/px$/i, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

function optNum(v: string | undefined): number | undefined {
  if (v === undefined) return undefined;
  const cleaned = v.replace(/px$/i, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

function parseAnim(v: string | undefined): AnimType | undefined {
  if (v === 'draw' || v === 'pulse' || v === 'float' || v === 'spin' || v === 'fade') return v;
  return undefined;
}

function parseBlend(v: string | undefined): BlendMode | undefined {
  if (v === 'multiply' || v === 'screen' || v === 'overlay' || v === 'soft-light') return v;
  return undefined;
}

function parseCap(v: string | undefined): 'round' | 'butt' | 'square' | undefined {
  if (v === 'round' || v === 'butt' || v === 'square') return v;
  return undefined;
}

function parseJoin(v: string | undefined): 'round' | 'miter' | 'bevel' | undefined {
  if (v === 'round' || v === 'miter' || v === 'bevel') return v;
  return undefined;
}

function extractCommonStyle(attrs: Record<string, string>, lineIndex: number): CommonStyleProps {
  const out: CommonStyleProps = { lineIndex };
  if (attrs.id !== undefined) out.id = attrs.id;
  if (attrs.name !== undefined) out.name = attrs.name;
  const rot = optNum(attrs.rot ?? attrs.rotate);
  if (rot !== undefined) out.rot = rot;
  if (attrs.hidden === 'true' || attrs.hidden === '1') out.hidden = true;
  if (attrs.fill !== undefined) out.fill = attrs.fill;
  const fillOp = optNum(attrs['fill-op'] ?? attrs['fill-opacity']);
  if (fillOp !== undefined) out.fillOp = fillOp;
  if (attrs.stroke !== undefined) out.stroke = attrs.stroke;
  const strokeOp = optNum(attrs['stroke-op'] ?? attrs['stroke-opacity']);
  if (strokeOp !== undefined) out.strokeOp = strokeOp;
  const sw = optNum(attrs.sw ?? attrs['stroke-width']);
  if (sw !== undefined) out.sw = sw;
  const op = optNum(attrs.op ?? attrs.opacity);
  if (op !== undefined) out.op = op;
  if (attrs.filter !== undefined) out.filter = attrs.filter;
  const clip = attrs.clip ?? attrs['clip-path'];
  if (clip !== undefined) out.clip = clip;
  const blend = parseBlend(attrs.blend ?? attrs['mix-blend-mode']);
  if (blend) out.blend = blend;
  const anim = parseAnim(attrs.anim);
  if (anim) out.anim = anim;
  if (attrs.transform !== undefined) out.transform = attrs.transform;
  return out;
}

function countPrimitives(nodes: SceneNode[]): number {
  let total = 0;
  for (const n of nodes) {
    total++;
    if (n.kind === 'group' || n.kind === 'mirror_x') {
      total += countPrimitives(n.children);
    }
  }
  return total;
}

/**
 * Zero-drop tolerant streaming parser for OpenUI Vector Lang (`*.oui`).
 */
export function parseOpenUIStream(input: string, options: ParseOptions = {}): OpenUIAst {
  const { final = false } = options;

  const canvas: CanvasInfo = { width: 512, height: 512 };
  const defs: DefNode[] = [];
  const rootNodes: SceneNode[] = [];
  const diagnostics: ParseDiagnostic[] = [];
  const groupStack: Array<GroupNode | MirrorGroupNode> = [];
  let activeClip: DefClipNode | null = null;

  if (!input) {
    return { canvas, defs, nodes: rootNodes, lineCount: 0, primitiveCount: 0, diagnostics };
  }

  const rawLines = input.split('\n');
  const linesToParse = final || input.endsWith('\n') ? rawLines : rawLines.slice(0, -1);

  const pushNode = (node: SceneNode) => {
    if (activeClip) {
      activeClip.children.push(node);
    } else if (groupStack.length > 0) {
      groupStack[groupStack.length - 1].children.push(node);
    } else {
      rootNodes.push(node);
    }
  };

  let parsedLines = 0;

  for (let idx = 0; idx < linesToParse.length; idx++) {
    const raw = linesToParse[idx].trim();
    if (!raw || raw.startsWith('#') || raw.startsWith('//') || raw.startsWith('```')) {
      continue;
    }

    const tokens = tokenizeLine(raw);
    if (tokens.length === 0) continue;

    const cmd = tokens[0].toLowerCase();
    parsedLines++;

    try {
      switch (cmd) {
        case 'canvas': {
          if (tokens.length < 3) {
            diagnostics.push({ line: idx + 1, message: 'canvas requires width and height', raw });
            break;
          }
          canvas.width = Math.max(1, num(tokens[1], 512));
          canvas.height = Math.max(1, num(tokens[2], 512));
          if (tokens[3] && !tokens[3].includes('=')) {
            canvas.bgHex = tokens[3];
          } else {
            const attrs = parseKeyValues(tokens.slice(3));
            if (attrs.bg ?? attrs.fill) canvas.bgHex = attrs.bg ?? attrs.fill;
          }
          break;
        }

        case 'def_grad': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'def_grad requires id, type, coords, stops', raw });
            break;
          }
          const id = tokens[1];
          const gradType = tokens[2] === 'radial' ? 'radial' : 'linear';
          const rawCoords = tokens[3].split(',').map((s) => s.trim()).filter(Boolean);
          const coords = rawCoords.map((s) => num(s.replace(/%$/, ''), 0));
          const stops = tokens[4]
            .split(',')
            .map((entry) => {
              const atIdx = entry.lastIndexOf('@');
              if (atIdx === -1) return { color: entry.trim(), offset: '0%' };
              const color = entry.slice(0, atIdx).trim();
              let offset = entry.slice(atIdx + 1).trim();
              if (!offset.endsWith('%')) {
                const n = Number(offset);
                if (Number.isFinite(n)) {
                  offset = n <= 1 ? `${Math.round(n * 100)}%` : `${n}%`;
                }
              }
              return { color, offset };
            })
            .filter((s) => s.color.length > 0);

          const grad: DefGradNode = { kind: 'def_grad', id, gradType, rawCoords, coords, stops };
          defs.push(grad);
          break;
        }

        case 'def_pattern': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'def_pattern requires id, w, h, type', raw });
            break;
          }
          const id = tokens[1];
          const width = Math.max(2, num(tokens[2], 20));
          const height = Math.max(2, num(tokens[3], 20));
          const rawType = tokens[4].toLowerCase();
          const patternType: PatternType =
            rawType === 'grid' || rawType === 'lines' || rawType === 'diag' || rawType === 'cross'
              ? rawType
              : 'dots';
          const attrs = parseKeyValues(tokens.slice(5));
          const pat: DefPatternNode = {
            kind: 'def_pattern',
            id,
            width,
            height,
            patternType,
            color: attrs.color ?? attrs.fill ?? attrs.stroke,
            op: optNum(attrs.op ?? attrs.opacity),
          };
          defs.push(pat);
          break;
        }

        case 'def_filter': {
          if (tokens.length < 3) {
            diagnostics.push({ line: idx + 1, message: 'def_filter requires id and type', raw });
            break;
          }
          const id = tokens[1];
          const rawType = tokens[2].toLowerCase();
          const filterType: FilterType =
            rawType === 'shadow' || rawType === 'blur' ? rawType : 'glow';
          const attrs = parseKeyValues(tokens.slice(3));
          const filter: DefFilterNode = {
            kind: 'def_filter',
            id,
            filterType,
            blur: Math.max(0, num(attrs.blur ?? attrs.std, 6)),
            dx: optNum(attrs.dx),
            dy: optNum(attrs.dy),
            color: attrs.color,
            op: optNum(attrs.op ?? attrs.opacity),
          };
          defs.push(filter);
          break;
        }

        case 'def_glow': {
          if (tokens.length < 4) {
            diagnostics.push({ line: idx + 1, message: 'def_glow requires id, blurRadius, color', raw });
            break;
          }
          const glow: DefGlowNode = {
            kind: 'def_glow',
            id: tokens[1],
            blurRadius: Math.max(0, num(tokens[2], 4)),
            color: tokens[3],
          };
          defs.push(glow);
          break;
        }

        case 'def_clip': {
          const id = tokens[1] || `clip_${idx}`;
          activeClip = { kind: 'def_clip', id, children: [] };
          defs.push(activeClip);
          break;
        }

        case 'end_clip': {
          activeClip = null;
          break;
        }

        case 'group': {
          const hasExplicitId = tokens[1] && !tokens[1].includes('=');
          const id = hasExplicitId ? tokens[1] : `g_${idx}`;
          const attrs = parseKeyValues(hasExplicitId ? tokens.slice(2) : tokens.slice(1));
          const group: GroupNode = {
            kind: 'group',
            id: attrs.id ?? id,
            name: attrs.name,
            rot: optNum(attrs.rot ?? attrs.rotate),
            hidden: attrs.hidden === 'true' || attrs.hidden === '1' ? true : undefined,
            lineIndex: idx,
            opacity: optNum(attrs.op ?? attrs.opacity),
            transform: attrs.transform,
            clip: attrs.clip ?? attrs['clip-path'],
            filter: attrs.filter,
            blend: parseBlend(attrs.blend ?? attrs['mix-blend-mode']),
            anim: parseAnim(attrs.anim),
            children: [],
          };
          pushNode(group);
          groupStack.push(group);
          break;
        }

        case 'mirror_x': {
          const axisX = tokens[1] && !tokens[1].includes('=') ? num(tokens[1], 256) : 256;
          const attrs = parseKeyValues(tokens[1] && !tokens[1].includes('=') ? tokens.slice(2) : tokens.slice(1));
          const mirror: MirrorGroupNode = {
            kind: 'mirror_x',
            id: attrs.id ?? `mirror_${idx}`,
            name: attrs.name,
            rot: optNum(attrs.rot ?? attrs.rotate),
            hidden: attrs.hidden === 'true' || attrs.hidden === '1' ? true : undefined,
            lineIndex: idx,
            axisX,
            opacity: optNum(attrs.op ?? attrs.opacity),
            transform: attrs.transform,
            clip: attrs.clip ?? attrs['clip-path'],
            filter: attrs.filter,
            blend: parseBlend(attrs.blend ?? attrs['mix-blend-mode']),
            anim: parseAnim(attrs.anim),
            children: [],
          };
          pushNode(mirror);
          groupStack.push(mirror);
          break;
        }

        case 'end_group':
        case 'end_mirror': {
          if (groupStack.length > 0) {
            groupStack.pop();
          }
          break;
        }

        case 'rect': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'rect requires x, y, w, h', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(5));
          pushNode({
            kind: 'rect',
            x: num(tokens[1]),
            y: num(tokens[2]),
            w: Math.max(0, num(tokens[3])),
            h: Math.max(0, num(tokens[4])),
            rx: optNum(attrs.rx),
            ry: optNum(attrs.ry),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'circle': {
          if (tokens.length < 4) {
            diagnostics.push({ line: idx + 1, message: 'circle requires cx, cy, r', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(4));
          pushNode({
            kind: 'circle',
            cx: num(tokens[1]),
            cy: num(tokens[2]),
            r: Math.max(0, num(tokens[3])),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'ellipse': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'ellipse requires cx, cy, rx, ry', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(5));
          pushNode({
            kind: 'ellipse',
            cx: num(tokens[1]),
            cy: num(tokens[2]),
            rx: Math.max(0, num(tokens[3])),
            ry: Math.max(0, num(tokens[4])),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'line': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'line requires x1, y1, x2, y2', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(5));
          pushNode({
            kind: 'line',
            x1: num(tokens[1]),
            y1: num(tokens[2]),
            x2: num(tokens[3]),
            y2: num(tokens[4]),
            cap: parseCap(attrs.cap ?? attrs['stroke-linecap']),
            dash: attrs.dash ?? attrs['stroke-dasharray'],
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'polygon':
        case 'polyline': {
          const pointTokens: string[] = [];
          let attrStart = 1;
          for (let i = 1; i < tokens.length; i++) {
            if (tokens[i].includes('=')) {
              attrStart = i;
              break;
            }
            pointTokens.push(tokens[i]);
            attrStart = i + 1;
          }
          if (pointTokens.length === 0) {
            diagnostics.push({ line: idx + 1, message: `${cmd} requires points`, raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(attrStart));
          if (cmd === 'polygon') {
            pushNode({
              kind: 'polygon',
              points: pointTokens.join(' '),
              ...extractCommonStyle(attrs, idx),
            });
          } else {
            pushNode({
              kind: 'polyline',
              points: pointTokens.join(' '),
              cap: parseCap(attrs.cap ?? attrs['stroke-linecap']),
              join: parseJoin(attrs.join ?? attrs['stroke-linejoin']),
              dash: attrs.dash ?? attrs['stroke-dasharray'],
              ...extractCommonStyle(attrs, idx),
            });
          }
          break;
        }

        case 'path': {
          if (tokens.length < 2) {
            diagnostics.push({ line: idx + 1, message: 'path requires d string', raw });
            break;
          }
          const d = tokens[1];
          const attrs = parseKeyValues(tokens.slice(2));
          pushNode({
            kind: 'path',
            d,
            cap: parseCap(attrs.cap ?? attrs['stroke-linecap']),
            join: parseJoin(attrs.join ?? attrs['stroke-linejoin']),
            dash: attrs.dash ?? attrs['stroke-dasharray'],
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'text': {
          if (tokens.length < 4) {
            diagnostics.push({ line: idx + 1, message: 'text requires x, y, content', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(4));
          const anchorRaw = attrs.anchor ?? attrs['text-anchor'];
          const anchor =
            anchorRaw === 'start' || anchorRaw === 'middle' || anchorRaw === 'end' ? anchorRaw : undefined;
          const valignRaw = attrs.valign;
          const valign =
            valignRaw === 'top' || valignRaw === 'middle' || valignRaw === 'bottom' ? valignRaw : undefined;
          const weightRaw = attrs.weight ?? attrs['font-weight'];
          const weightNum = optNum(weightRaw);
          pushNode({
            kind: 'text',
            x: num(tokens[1]),
            y: num(tokens[2]),
            content: tokens[3],
            font: attrs.font ?? attrs['font-family'],
            size: optNum(attrs.size ?? attrs['font-size']),
            weight: weightNum ?? weightRaw,
            anchor,
            valign,
            maxw: optNum(attrs.maxw),
            tracking: optNum(attrs.tracking ?? attrs['letter-spacing']),
            leading: optNum(attrs.leading ?? attrs['line-height']),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'text_arc': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'text_arc requires cx, cy, r, content', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(5));
          const weightRaw = attrs.weight ?? attrs['font-weight'];
          const weightNum = optNum(weightRaw);
          const pos = attrs.pos === 'bottom' ? 'bottom' : 'top';
          pushNode({
            kind: 'text_arc',
            cx: num(tokens[1]),
            cy: num(tokens[2]),
            r: Math.max(4, num(tokens[3])),
            content: tokens[4],
            pos,
            start: optNum(attrs.start),
            font: attrs.font ?? attrs['font-family'],
            size: optNum(attrs.size ?? attrs['font-size']),
            weight: weightNum ?? weightRaw,
            tracking: optNum(attrs.tracking ?? attrs['letter-spacing']),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'icon': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'icon requires name, x, y, size', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(5));
          pushNode({
            kind: 'icon',
            iconName: tokens[1],
            x: num(tokens[2]),
            y: num(tokens[3]),
            size: Math.max(8, num(tokens[4], 24)),
            color: attrs.color ?? attrs.stroke ?? attrs.fill,
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'pill': {
          if (tokens.length < 4) {
            diagnostics.push({ line: idx + 1, message: 'pill requires x, y, label', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(4));
          const weightRaw = attrs.weight ?? attrs['font-weight'];
          const weightNum = optNum(weightRaw);
          pushNode({
            kind: 'pill',
            x: num(tokens[1]),
            y: num(tokens[2]),
            label: tokens[3],
            bg: attrs.bg ?? attrs.fill,
            color: attrs.color,
            size: optNum(attrs.size ?? attrs['font-size']),
            font: attrs.font,
            weight: weightNum ?? weightRaw,
            px: optNum(attrs.px),
            py: optNum(attrs.py),
            rx: optNum(attrs.rx),
            icon: attrs.icon,
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'button': {
          if (tokens.length < 4) {
            diagnostics.push({ line: idx + 1, message: 'button requires x, y, label', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(4));
          const weightRaw = attrs.weight ?? attrs['font-weight'];
          const weightNum = optNum(weightRaw);
          pushNode({
            kind: 'button',
            x: num(tokens[1]),
            y: num(tokens[2]),
            label: tokens[3],
            bg: attrs.bg ?? attrs.fill,
            color: attrs.color,
            size: optNum(attrs.size ?? attrs['font-size']),
            font: attrs.font,
            weight: weightNum ?? weightRaw,
            px: optNum(attrs.px),
            py: optNum(attrs.py),
            rx: optNum(attrs.rx),
            icon: attrs.icon,
            glow: attrs.glow === 'true' || attrs.glow === '1',
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'star': {
          if (tokens.length < 6) {
            diagnostics.push({ line: idx + 1, message: 'star requires cx, cy, rOuter, rInner, points', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(6));
          pushNode({
            kind: 'star',
            cx: num(tokens[1]),
            cy: num(tokens[2]),
            rOuter: Math.max(2, num(tokens[3], 40)),
            rInner: Math.max(1, num(tokens[4], 18)),
            points: Math.max(3, Math.round(num(tokens[5], 5))),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'barcode': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'barcode requires x, y, w, h', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(5));
          pushNode({
            kind: 'barcode',
            x: num(tokens[1]),
            y: num(tokens[2]),
            w: Math.max(20, num(tokens[3], 160)),
            h: Math.max(10, num(tokens[4], 40)),
            color: attrs.color ?? attrs.fill,
            seed: optNum(attrs.seed),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'frame': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'frame requires x, y, w, h', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(5));
          const st = attrs.style;
          const frameStyle =
            st === 'full' || st === 'crosshairs' || st === 'dashed' || st === 'corners' ? st : 'corners';
          pushNode({
            kind: 'frame',
            x: num(tokens[1]),
            y: num(tokens[2]),
            w: Math.max(10, num(tokens[3], 400)),
            h: Math.max(10, num(tokens[4], 400)),
            frameStyle,
            color: attrs.color ?? attrs.stroke,
            size: optNum(attrs.size),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'card': {
          if (tokens.length < 5) {
            diagnostics.push({ line: idx + 1, message: 'card requires x, y, w, h', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(5));
          pushNode({
            kind: 'card',
            x: num(tokens[1]),
            y: num(tokens[2]),
            w: Math.max(10, num(tokens[3], 240)),
            h: Math.max(10, num(tokens[4], 160)),
            bg: attrs.bg ?? attrs.fill,
            rx: optNum(attrs.rx),
            blur: attrs.blur === 'true' || attrs.blur === '1',
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'mesh_bg': {
          const colors: string[] = [];
          let attrStart = 1;
          for (let i = 1; i < tokens.length; i++) {
            if (tokens[i].includes('=')) {
              attrStart = i;
              break;
            }
            colors.push(tokens[i]);
            attrStart = i + 1;
          }
          const attrs = parseKeyValues(tokens.slice(attrStart));
          pushNode({
            kind: 'mesh_bg',
            colors: colors.length > 0 ? colors : ['#3B82F6', '#8B5CF6', '#EC4899'],
            bg: attrs.bg ?? attrs.fill,
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'divider': {
          if (tokens.length < 4) {
            diagnostics.push({ line: idx + 1, message: 'divider requires x, y, w', raw });
            break;
          }
          const attrs = parseKeyValues(tokens.slice(4));
          const st = attrs.style;
          const divStyle =
            st === 'dashed' || st === 'double' || st === 'diamond' || st === 'solid' ? st : 'solid';
          pushNode({
            kind: 'divider',
            x: num(tokens[1]),
            y: num(tokens[2]),
            w: Math.max(10, num(tokens[3], 200)),
            divStyle,
            color: attrs.color ?? attrs.stroke,
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'image': {
          if (tokens.length < 6) {
            diagnostics.push({ line: idx + 1, message: 'image requires x, y, w, h, src', raw });
            break;
          }
          const rest = tokens.slice(5);
          const attrs = parseKeyValues(rest);
          const src = attrs.src ?? attrs.href ?? (rest[0] && !rest[0].includes('=') ? rest[0] : '');
          const fitRaw = attrs.fit;
          const fit = fitRaw === 'cover' || fitRaw === 'fill' || fitRaw === 'contain' ? fitRaw : 'contain';
          pushNode({
            kind: 'image',
            x: num(tokens[1]),
            y: num(tokens[2]),
            w: Math.max(1, num(tokens[3])),
            h: Math.max(1, num(tokens[4])),
            src,
            fit,
            rx: optNum(attrs.rx),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        case 'use': {
          if (tokens.length < 2) {
            diagnostics.push({ line: idx + 1, message: 'use requires href', raw });
            break;
          }
          const href = tokens[1].startsWith('#') ? tokens[1] : `#${tokens[1]}`;
          const attrs = parseKeyValues(tokens.slice(2));
          pushNode({
            kind: 'use',
            href,
            x: optNum(attrs.x),
            y: optNum(attrs.y),
            w: optNum(attrs.w ?? attrs.width),
            h: optNum(attrs.h ?? attrs.height),
            ...extractCommonStyle(attrs, idx),
          });
          break;
        }

        default: {
          diagnostics.push({ line: idx + 1, message: `Unknown primitive: ${cmd}`, raw });
          break;
        }
      }
    } catch (err) {
      diagnostics.push({
        line: idx + 1,
        message: err instanceof Error ? err.message : 'Parse error',
        raw,
      });
    }
  }

  return {
    canvas,
    defs,
    nodes: rootNodes,
    lineCount: parsedLines,
    primitiveCount: countPrimitives(rootNodes),
    diagnostics,
  };
}

/**
 * Parses a complete OpenUI Vector Lang document (including the last line without trailing newline).
 */
export function parseOpenUI(input: string): OpenUIAst {
  return parseOpenUIStream(input, { final: true });
}
