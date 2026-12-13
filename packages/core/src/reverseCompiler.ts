interface XmlElement {
  tag: string;
  attrs: Record<string, string>;
  children: XmlElement[];
  text: string;
}

function unescapeXml(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function parseAttributes(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(raw)) !== null) {
    attrs[match[1]] = unescapeXml(match[2] ?? match[3] ?? '');
  }
  return attrs;
}

function parseXml(svg: string): XmlElement | null {
  const cleaned = svg
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  const stack: XmlElement[] = [];
  let root: XmlElement | null = null;

  const tokenRegex = /<(\/?)([a-zA-Z_:][\w:.-]*)([^>]*?)(\/?)>|([^<]+)/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match[5] !== undefined) {
      // Text content
      if (stack.length > 0) {
        const text = unescapeXml(match[5]);
        stack[stack.length - 1].text += text;
      }
      continue;
    }

    const isClose = match[1] === '/';
    const tag = match[2];
    const attrStr = match[3] ?? '';
    const isSelfClose = match[4] === '/';

    if (isClose) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
    } else {
      const el: XmlElement = {
        tag,
        attrs: parseAttributes(attrStr),
        children: [],
        text: '',
      };

      if (stack.length > 0) {
        stack[stack.length - 1].children.push(el);
      } else if (tag.toLowerCase() === 'svg') {
        root = el;
      }

      if (!isSelfClose) {
        stack.push(el);
      }
    }
  }

  return root;
}

function parseInlineStyle(styleStr: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!styleStr) return map;
  for (const part of styleStr.split(';')) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const k = part.slice(0, colon).trim().toLowerCase();
    const v = part.slice(colon + 1).trim();
    if (k && v) map[k] = v;
  }
  return map;
}

function mergedAttrs(el: XmlElement): Record<string, string> {
  const styleMap = parseInlineStyle(el.attrs.style);
  return { ...el.attrs, ...styleMap };
}

function cleanNum(val: string | undefined, fallback = 0): string {
  if (!val) return String(fallback);
  const stripped = val.replace(/px$/i, '').trim();
  const n = Number(stripped);
  if (!Number.isFinite(n)) return String(fallback);
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

function cleanPercent(val: string | undefined, fallback: number): number {
  if (!val) return fallback;
  const s = val.trim();
  if (s.endsWith('%')) {
    const n = Number(s.slice(0, -1));
    return Number.isFinite(n) ? Math.round(n) : fallback;
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return fallback;
  return n <= 1 && n >= 0 ? Math.round(n * 100) : Math.round(n);
}

function formatAttrValue(v: string): string {
  const trimmed = v.trim();
  if (/\s/.test(trimmed)) return `"${trimmed}"`;
  return trimmed;
}

function collectStyleTokens(attrs: Record<string, string>, skipFill = false): string[] {
  const tokens: string[] = [];
  if (!skipFill && attrs.fill !== undefined && attrs.fill !== '') {
    tokens.push(`fill=${formatAttrValue(attrs.fill)}`);
  }
  if (attrs['fill-opacity'] !== undefined && attrs['fill-opacity'] !== '' && attrs['fill-opacity'] !== '1') {
    tokens.push(`fill-op=${cleanNum(attrs['fill-opacity'], 1)}`);
  }
  if (attrs.stroke !== undefined && attrs.stroke !== '' && attrs.stroke !== 'none') {
    tokens.push(`stroke=${formatAttrValue(attrs.stroke)}`);
  }
  if (attrs['stroke-opacity'] !== undefined && attrs['stroke-opacity'] !== '' && attrs['stroke-opacity'] !== '1') {
    tokens.push(`stroke-op=${cleanNum(attrs['stroke-opacity'], 1)}`);
  }
  const sw = attrs['stroke-width'];
  if (sw !== undefined && sw !== '') {
    tokens.push(`sw=${cleanNum(sw, 1)}`);
  }
  if (attrs.opacity !== undefined && attrs.opacity !== '' && attrs.opacity !== '1') {
    tokens.push(`op=${cleanNum(attrs.opacity, 1)}`);
  }
  if (attrs.filter !== undefined && attrs.filter !== '') {
    tokens.push(`filter=${formatAttrValue(attrs.filter)}`);
  }
  if (attrs['clip-path'] !== undefined && attrs['clip-path'] !== '') {
    tokens.push(`clip=${formatAttrValue(attrs['clip-path'])}`);
  }
  if (attrs['mix-blend-mode'] !== undefined && attrs['mix-blend-mode'] !== '') {
    tokens.push(`blend=${attrs['mix-blend-mode']}`);
  }
  if (attrs.transform !== undefined && attrs.transform.trim() !== '') {
    tokens.push(`transform="${attrs.transform.trim()}"`);
  }
  return tokens;
}

function extractGradients(el: XmlElement, lines: string[]): void {
  const tag = el.tag.toLowerCase();
  if (tag === 'lineargradient' || tag === 'radialgradient') {
    const id = el.attrs.id;
    if (!id) return;
    const isRadial = tag === 'radialgradient';
    const coords = isRadial
      ? [
          cleanPercent(el.attrs.cx, 50),
          cleanPercent(el.attrs.cy, 50),
          cleanPercent(el.attrs.r, 50),
          50,
        ].join(',')
      : [
          cleanPercent(el.attrs.x1, 0),
          cleanPercent(el.attrs.y1, 0),
          cleanPercent(el.attrs.x2, 100),
          cleanPercent(el.attrs.y2, 0),
        ].join(',');

    const stops: string[] = [];
    for (const child of el.children) {
      if (child.tag.toLowerCase() === 'stop') {
        const st = mergedAttrs(child);
        const color = st['stop-color'] ?? '#000000';
        const offsetRaw = st.offset ?? '0%';
        const offset = offsetRaw.endsWith('%') ? offsetRaw : `${cleanPercent(offsetRaw, 0)}%`;
        stops.push(`${color}@${offset}`);
      }
    }
    if (stops.length > 0) {
      lines.push(`def_grad ${id} ${isRadial ? 'radial' : 'linear'} ${coords} ${stops.join(',')}`);
    }
    return;
  }

  if (tag === 'filter' && el.attrs.id) {
    const blur = el.children.find((c) => c.tag.toLowerCase() === 'fegaussianblur');
    const flood = el.children.find((c) => c.tag.toLowerCase() === 'feflood');
    if (blur) {
      const stdDev = cleanNum(blur.attrs.stdDeviation, 4);
      const color = flood ? mergedAttrs(flood)['flood-color'] ?? '#ffffff' : '#ffffff';
      lines.push(`def_glow ${el.attrs.id} ${stdDev} ${color}`);
    }
    return;
  }

  for (const child of el.children) {
    extractGradients(child, lines);
  }
}

/**
 * Reverse compiles a raw `.svg` string into clean, minimal OpenUI Vector Lang (`*.oui`).
 */
export function compileSvgToOpenUI(svgString: string): string {
  const root = parseXml(svgString);
  if (!root) {
    return 'canvas 512 512';
  }

  let width = 512;
  let height = 512;

  if (root.attrs.viewBox) {
    const parts = root.attrs.viewBox
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    if (parts.length >= 4) {
      width = Math.max(1, Math.round(parts[2]));
      height = Math.max(1, Math.round(parts[3]));
    }
  } else {
    if (root.attrs.width) width = Math.max(1, Number(cleanNum(root.attrs.width, 512)));
    if (root.attrs.height) height = Math.max(1, Number(cleanNum(root.attrs.height, 512)));
  }

  const defLines: string[] = [];
  extractGradients(root, defLines);

  const bodyLines: string[] = [];
  let bgHex: string | undefined;
  let checkedFirstRect = false;
  let groupCounter = 0;

  const visit = (el: XmlElement) => {
    const tag = el.tag.toLowerCase();
    if (
      tag === 'defs' ||
      tag === 'style' ||
      tag === 'title' ||
      tag === 'desc' ||
      tag === 'metadata' ||
      tag === 'lineargradient' ||
      tag === 'radialgradient' ||
      tag === 'filter'
    ) {
      return;
    }

    const attrs = mergedAttrs(el);

    if (tag === 'g') {
      if (el.children.length === 0) return;
      const hasOpacity = attrs.opacity !== undefined && attrs.opacity !== '1';
      const hasTransform = attrs.transform !== undefined && attrs.transform.trim() !== '';

      // Flatten redundant groups with no opacity or transform
      if (!hasOpacity && !hasTransform) {
        for (const child of el.children) visit(child);
        return;
      }

      const gid = attrs.id || `g${++groupCounter}`;
      const gParts = [`group ${gid}`];
      if (hasOpacity) gParts.push(`opacity=${cleanNum(attrs.opacity, 1)}`);
      if (hasTransform) gParts.push(`transform="${attrs.transform.trim()}"`);
      bodyLines.push(gParts.join(' '));
      for (const child of el.children) visit(child);
      bodyLines.push('end_group');
      return;
    }

    if (tag === 'rect') {
      const x = cleanNum(attrs.x, 0);
      const y = cleanNum(attrs.y, 0);
      const wRaw = attrs.width ?? '0';
      const hRaw = attrs.height ?? '0';
      const isFullBg =
        !checkedFirstRect &&
        x === '0' &&
        y === '0' &&
        (wRaw === '100%' || Number(cleanNum(wRaw)) === width) &&
        (hRaw === '100%' || Number(cleanNum(hRaw)) === height) &&
        attrs.fill &&
        attrs.fill !== 'none' &&
        !attrs.fill.startsWith('url(') &&
        !attrs.stroke &&
        !attrs.rx;

      checkedFirstRect = true;
      if (isFullBg) {
        bgHex = attrs.fill;
        return;
      }

      const w = wRaw === '100%' ? String(width) : cleanNum(wRaw, 0);
      const h = hRaw === '100%' ? String(height) : cleanNum(hRaw, 0);
      const parts = [`rect ${x} ${y} ${w} ${h}`];
      if (attrs.rx) parts.push(`rx=${cleanNum(attrs.rx, 0)}`);
      if (attrs.ry) parts.push(`ry=${cleanNum(attrs.ry, 0)}`);
      parts.push(...collectStyleTokens(attrs));
      bodyLines.push(parts.join(' '));
      return;
    }

    checkedFirstRect = true;

    if (tag === 'circle') {
      const cx = cleanNum(attrs.cx, 0);
      const cy = cleanNum(attrs.cy, 0);
      const r = cleanNum(attrs.r, 0);
      const parts = [`circle ${cx} ${cy} ${r}`, ...collectStyleTokens(attrs)];
      bodyLines.push(parts.join(' '));
      return;
    }

    if (tag === 'ellipse') {
      const cx = cleanNum(attrs.cx, 0);
      const cy = cleanNum(attrs.cy, 0);
      const rx = cleanNum(attrs.rx, 0);
      const ry = cleanNum(attrs.ry, 0);
      const parts = [`ellipse ${cx} ${cy} ${rx} ${ry}`, ...collectStyleTokens(attrs)];
      bodyLines.push(parts.join(' '));
      return;
    }

    if (tag === 'line') {
      const x1 = cleanNum(attrs.x1, 0);
      const y1 = cleanNum(attrs.y1, 0);
      const x2 = cleanNum(attrs.x2, 0);
      const y2 = cleanNum(attrs.y2, 0);
      const parts = [`line ${x1} ${y1} ${x2} ${y2}`, ...collectStyleTokens(attrs, true)];
      if (attrs['stroke-linecap']) parts.push(`cap=${attrs['stroke-linecap']}`);
      if (attrs['stroke-dasharray']) parts.push(`dash=${attrs['stroke-dasharray'].replace(/\s+/g, '')}`);
      bodyLines.push(parts.join(' '));
      return;
    }

    if (tag === 'polygon') {
      const rawPts = (attrs.points ?? '').trim().replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ');
      if (!rawPts) return;
      // Convert "x1 y1 x2 y2" into "x1,y1 x2,y2" if needed
      const tokens = rawPts.split(' ');
      const pairs: string[] = [];
      for (let i = 0; i < tokens.length; i++) {
        if (tokens[i].includes(',')) {
          pairs.push(tokens[i]);
        } else if (i + 1 < tokens.length) {
          pairs.push(`${tokens[i]},${tokens[i + 1]}`);
          i++;
        }
      }
      const parts = [`polygon ${pairs.join(' ')}`, ...collectStyleTokens(attrs)];
      bodyLines.push(parts.join(' '));
      return;
    }

    if (tag === 'polyline') {
      const rawPts = (attrs.points ?? '').trim().replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ');
      if (!rawPts) return;
      const tokens = rawPts.split(' ');
      const pairs: string[] = [];
      for (let i = 0; i < tokens.length; i++) {
        if (tokens[i].includes(',')) {
          pairs.push(tokens[i]);
        } else if (i + 1 < tokens.length) {
          pairs.push(`${tokens[i]},${tokens[i + 1]}`);
          i++;
        }
      }
      const parts = [`polyline ${pairs.join(' ')}`, ...collectStyleTokens(attrs)];
      if (attrs['stroke-linecap']) parts.push(`cap=${attrs['stroke-linecap']}`);
      if (attrs['stroke-linejoin']) parts.push(`join=${attrs['stroke-linejoin']}`);
      bodyLines.push(parts.join(' '));
      return;
    }

    if (tag === 'image' && (attrs.href || attrs['xlink:href'])) {
      const href = attrs.href || attrs['xlink:href'];
      const x = cleanNum(attrs.x, 0);
      const y = cleanNum(attrs.y, 0);
      const w = cleanNum(attrs.width, 100);
      const h = cleanNum(attrs.height, 100);
      const parts = [`image ${x} ${y} ${w} ${h} src="${href.replace(/"/g, '\\"')}"`];
      if (attrs.preserveAspectRatio?.includes('slice')) parts.push('fit=cover');
      else if (attrs.preserveAspectRatio === 'none') parts.push('fit=fill');
      if (attrs.opacity && attrs.opacity !== '1') parts.push(`op=${cleanNum(attrs.opacity, 1)}`);
      bodyLines.push(parts.join(' '));
      return;
    }

    if (tag === 'use' && (attrs.href || attrs['xlink:href'])) {
      const href = attrs.href || attrs['xlink:href'];
      const parts = [`use ${href}`];
      if (attrs.x) parts.push(`x=${cleanNum(attrs.x, 0)}`);
      if (attrs.y) parts.push(`y=${cleanNum(attrs.y, 0)}`);
      if (attrs.width) parts.push(`w=${cleanNum(attrs.width, 0)}`);
      if (attrs.height) parts.push(`h=${cleanNum(attrs.height, 0)}`);
      parts.push(...collectStyleTokens(attrs));
      bodyLines.push(parts.join(' '));
      return;
    }

    if (tag === 'path') {
      const d = (attrs.d ?? '').replace(/\s+/g, ' ').trim();
      if (!d) return;
      const parts = [`path "${d}"`, ...collectStyleTokens(attrs)];
      if (attrs['stroke-linecap']) parts.push(`cap=${attrs['stroke-linecap']}`);
      if (attrs['stroke-linejoin']) parts.push(`join=${attrs['stroke-linejoin']}`);
      bodyLines.push(parts.join(' '));
      return;
    }

    if (tag === 'text') {
      const x = cleanNum(attrs.x, 0);
      const y = cleanNum(attrs.y, 0);
      const content = el.text.replace(/\s+/g, ' ').trim();
      if (!content) return;
      const parts = [`text ${x} ${y} "${content.replace(/"/g, '\\"')}"`];
      if (attrs['font-size']) parts.push(`size=${cleanNum(attrs['font-size'], 16)}`);
      if (attrs['font-weight']) parts.push(`weight=${attrs['font-weight']}`);
      if (attrs.fill) parts.push(`fill=${formatAttrValue(attrs.fill)}`);
      if (attrs['text-anchor']) parts.push(`anchor=${attrs['text-anchor']}`);
      if (attrs['letter-spacing']) parts.push(`tracking=${cleanNum(attrs['letter-spacing'], 0)}`);
      bodyLines.push(parts.join(' '));
      return;
    }

    // Recurse into unknown wrapper tags
    for (const child of el.children) {
      visit(child);
    }
  };

  for (const child of root.children) {
    visit(child);
  }

  const canvasLine = bgHex ? `canvas ${width} ${height} ${bgHex}` : `canvas ${width} ${height}`;
  return [canvasLine, ...defLines, ...bodyLines].join('\n');
}
