import { BUILTIN_ICONS } from './icons.js';
import type {
  AnimType,
  AssetRegistry,
  CommonStyleProps,
  DefGradNode,
  DefNode,
  ImageNode,
  MeshBgNode,
  OpenUIAst,
  SceneNode,
  TextArcNode,
} from './types.js';

export interface RenderOptions {
  indent?: string;
  includeXmlDeclaration?: boolean;
  assets?: AssetRegistry;
  interactive?: boolean;
}

function escAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escText(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function resolveFontFamily(font?: string): string {
  if (!font || font === 'sans') return "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif";
  if (font === 'display') return "'Syne', 'Space Grotesk', sans-serif";
  if (font === 'condensed') return "'Oswald', 'Bebas Neue', sans-serif";
  if (font === 'serif') return "'Playfair Display', 'Cormorant Garamond', Georgia, serif";
  if (font === 'script') return "'Great Vibes', 'Dancing Script', cursive";
  if (font === 'mono') return "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";
  return font;
}

function collectAnims(nodes: SceneNode[], used: Set<AnimType>): void {
  for (const node of nodes) {
    if (node.hidden) continue;
    if (node.anim) used.add(node.anim);
    if (node.kind === 'group' || node.kind === 'mirror_x') {
      collectAnims(node.children, used);
    }
  }
}

interface GeneratedDef {
  markup: string;
}

function collectGeneratedDefs(
  nodes: SceneNode[],
  out: GeneratedDef[],
  arcIds: Map<TextArcNode, string>,
  imgClipIds: Map<ImageNode, string>,
  meshBlurId: { id?: string },
  btnGlowIds: Map<SceneNode, string>,
  pad: string,
): void {
  for (const node of nodes) {
    if (node.hidden) continue;
    if (node.kind === 'text_arc') {
      const id = `egaku_arc_${out.length}`;
      arcIds.set(node, id);
      const { cx, cy, r } = node;
      let d: string;
      if (node.pos === 'bottom') {
        // Counter-clockwise starting at top (cx, cy-r) -> bottom apex (cx, cy+r) at 50% (reads upright!)
        d = `M ${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx} ${cy + r} A ${r} ${r} 0 1 0 ${cx} ${cy - r}`;
      } else {
        // Clockwise starting at bottom (cx, cy+r) -> top apex (cx, cy-r) at 50% (reads upright!)
        d = `M ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r}`;
      }
      out.push({ markup: `${pad}<path id="${id}" d="${d}" fill="none" />` });
    } else if (node.kind === 'image' && node.rx && node.rx > 0 && !node.clip) {
      const id = `egaku_imgclip_${out.length}`;
      imgClipIds.set(node, id);
      out.push({
        markup: `${pad}<clipPath id="${id}"><rect x="${node.x}" y="${node.y}" width="${node.w}" height="${node.h}" rx="${node.rx}" /></clipPath>`,
      });
    } else if (node.kind === 'mesh_bg' && !meshBlurId.id) {
      const id = `egaku_mesh_blur`;
      meshBlurId.id = id;
      out.push({
        markup: `${pad}<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="90" /></filter>`,
      });
    } else if (node.kind === 'button' && node.glow) {
      const id = `egaku_btnglow_${out.length}`;
      btnGlowIds.set(node, id);
      const col = escAttr(node.bg ?? '#FF3B30');
      out.push({
        markup: `${pad}<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="4" stdDeviation="10" flood-color="${col}" flood-opacity="0.45" /></filter>`,
      });
    } else if (node.kind === 'group' || node.kind === 'mirror_x') {
      collectGeneratedDefs(node.children, out, arcIds, imgClipIds, meshBlurId, btnGlowIds, pad);
    }
  }
}

function renderStyleBlock(usedAnims: Set<AnimType>, indent: string): string {
  if (usedAnims.size === 0) return '';
  const rules: string[] = [];

  if (usedAnims.has('draw')) {
    rules.push(
      `@keyframes egaku-draw { to { stroke-dashoffset: 0; } }`,
      `.egaku-anim-draw { stroke-dasharray: 2400; stroke-dashoffset: 2400; animation: egaku-draw 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards; }`,
    );
  }
  if (usedAnims.has('pulse')) {
    rules.push(
      `@keyframes egaku-pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.04); opacity: 0.82; } }`,
      `.egaku-anim-pulse { transform-box: fill-box; transform-origin: center; animation: egaku-pulse 2.4s ease-in-out infinite; }`,
    );
  }
  if (usedAnims.has('float')) {
    rules.push(
      `@keyframes egaku-float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }`,
      `.egaku-anim-float { animation: egaku-float 3.2s ease-in-out infinite; }`,
    );
  }
  if (usedAnims.has('spin')) {
    rules.push(
      `@keyframes egaku-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`,
      `.egaku-anim-spin { transform-box: fill-box; transform-origin: center; animation: egaku-spin 8s linear infinite; }`,
    );
  }
  if (usedAnims.has('fade')) {
    rules.push(
      `@keyframes egaku-fade { from { opacity: 0; } to { opacity: 1; } }`,
      `.egaku-anim-fade { animation: egaku-fade 0.9s ease-out forwards; }`,
    );
  }

  return `${indent}<style>\n${rules.map((r) => `${indent}${indent}${r}`).join('\n')}\n${indent}</style>`;
}

function renderGradientAttrs(def: DefGradNode): string {
  const hasPct = def.rawCoords.some((c) => c.endsWith('%'));
  const maxVal = Math.max(0, ...def.coords.map((n) => Math.abs(n)));
  const isNormalized = !hasPct && maxVal <= 1;
  const isPercentRange = !hasPct && maxVal > 1 && maxVal <= 100;

  if (def.gradType === 'radial') {
    if (hasPct) {
      const cx = def.rawCoords[0] ?? '50%';
      const cy = def.rawCoords[1] ?? '50%';
      const r = def.rawCoords[2] ?? '50%';
      return `cx="${escAttr(cx)}" cy="${escAttr(cy)}" r="${escAttr(r)}"`;
    }
    if (isNormalized) {
      const cx = Math.round((def.coords[0] ?? 0.5) * 100);
      const cy = Math.round((def.coords[1] ?? 0.5) * 100);
      const r = Math.round((def.coords[2] ?? 0.5) * 100);
      return `cx="${cx}%" cy="${cy}%" r="${r}%"`;
    }
    if (isPercentRange) {
      const cx = def.coords[0] ?? 50;
      const cy = def.coords[1] ?? 50;
      const r = def.coords[2] ?? 50;
      return `cx="${cx}%" cy="${cy}%" r="${r}%"`;
    }
    const cx = def.coords[0] ?? 256;
    const cy = def.coords[1] ?? 256;
    const r = def.coords[2] ?? 180;
    return `gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"`;
  }

  if (hasPct) {
    const x1 = def.rawCoords[0] ?? '0%';
    const y1 = def.rawCoords[1] ?? '0%';
    const x2 = def.rawCoords[2] ?? '100%';
    const y2 = def.rawCoords[3] ?? '0%';
    return `x1="${escAttr(x1)}" y1="${escAttr(y1)}" x2="${escAttr(x2)}" y2="${escAttr(y2)}"`;
  }
  if (isNormalized) {
    const x1 = Math.round((def.coords[0] ?? 0) * 100);
    const y1 = Math.round((def.coords[1] ?? 0) * 100);
    const x2 = Math.round((def.coords[2] ?? 1) * 100);
    const y2 = Math.round((def.coords[3] ?? 0) * 100);
    return `x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%"`;
  }
  if (isPercentRange) {
    const x1 = def.coords[0] ?? 0;
    const y1 = def.coords[1] ?? 0;
    const x2 = def.coords[2] ?? 100;
    const y2 = def.coords[3] ?? 0;
    return `x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%"`;
  }
  const x1 = def.coords[0] ?? 0;
  const y1 = def.coords[1] ?? 0;
  const x2 = def.coords[2] ?? 100;
  const y2 = def.coords[3] ?? 0;
  return `gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`;
}

function renderDef(def: DefNode, pad: string, unit: string, ctx: RenderCtx): string {
  if (def.kind === 'def_grad') {
    const tag = def.gradType === 'radial' ? 'radialGradient' : 'linearGradient';
    const coordAttrs = renderGradientAttrs(def);
    const stops = def.stops
      .map((s) => `${pad}${unit}<stop offset="${escAttr(s.offset)}" stop-color="${escAttr(s.color)}" />`)
      .join('\n');
    return `${pad}<${tag} id="${escAttr(def.id)}" ${coordAttrs}>\n${stops}\n${pad}</${tag}>`;
  }

  if (def.kind === 'def_pattern') {
    const color = escAttr(def.color ?? '#888888');
    const opAttr = def.op !== undefined ? ` opacity="${def.op}"` : '';
    const w = def.width;
    const h = def.height;
    let inner = '';
    if (def.patternType === 'dots') {
      inner = `${pad}${unit}<circle cx="${w / 2}" cy="${h / 2}" r="${Math.max(1, Math.min(w, h) * 0.08)}" fill="${color}"${opAttr} />`;
    } else if (def.patternType === 'grid') {
      inner = `${pad}${unit}<path d="M ${w} 0 L 0 0 0 ${h}" fill="none" stroke="${color}" stroke-width="1"${opAttr} />`;
    } else if (def.patternType === 'lines') {
      inner = `${pad}${unit}<line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="${color}" stroke-width="1"${opAttr} />`;
    } else if (def.patternType === 'diag') {
      inner = `${pad}${unit}<path d="M -2 ${h + 2} L ${w + 2} -2 M -2 2 L 2 -2 M ${w - 2} ${h + 2} L ${w + 2} ${h - 2}" stroke="${color}" stroke-width="1"${opAttr} />`;
    } else {
      inner = `${pad}${unit}<path d="M ${w / 2} 0 V ${h} M 0 ${h / 2} H ${w}" stroke="${color}" stroke-width="1"${opAttr} />`;
    }
    return `${pad}<pattern id="${escAttr(def.id)}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">\n${inner}\n${pad}</pattern>`;
  }

  if (def.kind === 'def_filter') {
    if (def.filterType === 'blur') {
      return [
        `${pad}<filter id="${escAttr(def.id)}" x="-50%" y="-50%" width="200%" height="200%">`,
        `${pad}${unit}<feGaussianBlur stdDeviation="${def.blur}" />`,
        `${pad}</filter>`,
      ].join('\n');
    }
    if (def.filterType === 'shadow') {
      const dx = def.dx ?? 0;
      const dy = def.dy ?? 6;
      const color = escAttr(def.color ?? '#000000');
      const op = def.op ?? 0.25;
      return [
        `${pad}<filter id="${escAttr(def.id)}" x="-40%" y="-40%" width="180%" height="180%">`,
        `${pad}${unit}<feDropShadow dx="${dx}" dy="${dy}" stdDeviation="${def.blur}" flood-color="${color}" flood-opacity="${op}" />`,
        `${pad}</filter>`,
      ].join('\n');
    }
    const glowColor = escAttr(def.color ?? '#ffffff');
    return [
      `${pad}<filter id="${escAttr(def.id)}" x="-50%" y="-50%" width="200%" height="200%">`,
      `${pad}${unit}<feGaussianBlur stdDeviation="${def.blur}" result="blur" />`,
      `${pad}${unit}<feFlood flood-color="${glowColor}" result="color" />`,
      `${pad}${unit}<feComposite in="color" in2="blur" operator="in" result="glow" />`,
      `${pad}${unit}<feMerge>`,
      `${pad}${unit}${unit}<feMergeNode in="glow" />`,
      `${pad}${unit}${unit}<feMergeNode in="SourceGraphic" />`,
      `${pad}${unit}</feMerge>`,
      `${pad}</filter>`,
    ].join('\n');
  }

  if (def.kind === 'def_clip') {
    const children = def.children
      .map((c) => renderNode(c, pad + unit, unit, ctx))
      .filter(Boolean)
      .join('\n');
    if (!children) return `${pad}<clipPath id="${escAttr(def.id)}" />`;
    return `${pad}<clipPath id="${escAttr(def.id)}">\n${children}\n${pad}</clipPath>`;
  }

  return [
    `${pad}<filter id="${escAttr(def.id)}" x="-50%" y="-50%" width="200%" height="200%">`,
    `${pad}${unit}<feGaussianBlur stdDeviation="${def.blurRadius}" result="blur" />`,
    `${pad}${unit}<feFlood flood-color="${escAttr(def.color)}" result="color" />`,
    `${pad}${unit}<feComposite in="color" in2="blur" operator="in" result="glow" />`,
    `${pad}${unit}<feMerge>`,
    `${pad}${unit}${unit}<feMergeNode in="glow" />`,
    `${pad}${unit}${unit}<feMergeNode in="SourceGraphic" />`,
    `${pad}${unit}</feMerge>`,
    `${pad}</filter>`,
  ].join('\n');
}

function buildTransform(node: SceneNode, cx?: number, cy?: number): string | undefined {
  const parts: string[] = [];
  if (node.transform) parts.push(node.transform);
  if (node.rot !== undefined && node.rot !== 0) {
    if (cx !== undefined && cy !== undefined) {
      parts.push(`rotate(${node.rot} ${cx} ${cy})`);
    } else {
      parts.push(`rotate(${node.rot})`);
    }
  }
  return parts.length > 0 ? parts.join(' ') : undefined;
}

function commonAttrs(
  node: CommonStyleProps & { kind: string },
  ctx: RenderCtx,
  resolvedTransform?: string,
): string[] {
  const parts: string[] = [];
  if (node.id !== undefined) parts.push(`id="${escAttr(node.id)}"`);
  if (ctx.interactive && node.lineIndex !== undefined) {
    parts.push(`data-oui-line="${node.lineIndex}"`);
    parts.push(`data-oui-kind="${node.kind}"`);
  }
  if (node.fill !== undefined) parts.push(`fill="${escAttr(node.fill)}"`);
  if (node.fillOp !== undefined) parts.push(`fill-opacity="${node.fillOp}"`);
  if (node.stroke !== undefined) parts.push(`stroke="${escAttr(node.stroke)}"`);
  if (node.strokeOp !== undefined) parts.push(`stroke-opacity="${node.strokeOp}"`);
  if (node.sw !== undefined) parts.push(`stroke-width="${node.sw}"`);
  if (node.op !== undefined) parts.push(`opacity="${node.op}"`);
  if (node.filter !== undefined) parts.push(`filter="${escAttr(node.filter)}"`);
  if (node.clip !== undefined) parts.push(`clip-path="${escAttr(node.clip)}"`);
  if (node.blend !== undefined) parts.push(`style="mix-blend-mode: ${node.blend}"`);
  if (resolvedTransform !== undefined) parts.push(`transform="${escAttr(resolvedTransform)}"`);
  if (node.anim !== undefined) parts.push(`class="egaku-anim-${node.anim}"`);
  return parts;
}

function wrapTextLines(content: string, size: number, maxw?: number): { lines: string[]; effectiveSize: number } {
  if (content.includes('\n')) {
    return { lines: content.split('\n'), effectiveSize: size };
  }
  if (!maxw || maxw <= 0) {
    return { lines: [content], effectiveSize: size };
  }

  const charW = size * 0.56;
  const maxChars = Math.max(4, Math.floor(maxw / charW));
  if (content.length <= maxChars) {
    return { lines: [content], effectiveSize: size };
  }

  const words = content.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ` ${w}`;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);

  // If a single word is still wider than maxw, scale down font slightly
  const longest = Math.max(...lines.map((l) => l.length));
  const estWidth = longest * charW;
  const effectiveSize = estWidth > maxw ? Math.max(10, Math.round(size * (maxw / estWidth))) : size;
  return { lines, effectiveSize };
}

function renderIconMarkup(
  iconName: string,
  x: number,
  y: number,
  size: number,
  color: string,
  sw: number,
  ctx: RenderCtx,
  extraAttrs: string[],
  pad: string,
  unit: string,
): string {
  const cachedSvg = ctx.assets[`icon:${iconName}`];
  const scale = Number((size / 24).toFixed(4));
  const tf = `translate(${x}, ${y}) scale(${scale})`;
  const paths = BUILTIN_ICONS[iconName.toLowerCase()];

  if (cachedSvg) {
    return `${pad}<g transform="${tf}" ${extraAttrs.join(' ')}>${cachedSvg}</g>`;
  }

  const innerPaths = paths
    ? paths.map((d) => `${pad}${unit}<path d="${d}" />`).join('\n')
    : `${pad}${unit}<polygon points="12,3 21,12 12,21 3,12" />`;

  return `${pad}<g transform="${tf}" fill="none" stroke="${escAttr(color)}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extraAttrs.join(' ')}>\n${innerPaths}\n${pad}</g>`;
}

interface RenderCtx {
  canvasW: number;
  canvasH: number;
  assets: AssetRegistry;
  interactive: boolean;
  arcIds: Map<TextArcNode, string>;
  imgClipIds: Map<ImageNode, string>;
  meshBlurId?: string;
  btnGlowIds: Map<SceneNode, string>;
}

function renderNode(node: SceneNode, pad: string, unit: string, ctx: RenderCtx): string {
  if (node.hidden) return '';

  switch (node.kind) {
    case 'group': {
      const attrs: string[] = [`id="${escAttr(node.id)}"`];
      if (ctx.interactive && node.lineIndex !== undefined) {
        attrs.push(`data-oui-line="${node.lineIndex}"`, `data-oui-kind="group"`);
      }
      if (node.opacity !== undefined) attrs.push(`opacity="${node.opacity}"`);
      const tf = buildTransform(node);
      if (tf !== undefined) attrs.push(`transform="${escAttr(tf)}"`);
      if (node.clip !== undefined) attrs.push(`clip-path="${escAttr(node.clip)}"`);
      if (node.filter !== undefined) attrs.push(`filter="${escAttr(node.filter)}"`);
      if (node.blend !== undefined) attrs.push(`style="mix-blend-mode: ${node.blend}"`);
      if (node.anim !== undefined) attrs.push(`class="egaku-anim-${node.anim}"`);
      const children = node.children.map((c) => renderNode(c, pad + unit, unit, ctx)).filter(Boolean).join('\n');
      if (!children) return `${pad}<g ${attrs.join(' ')} />`;
      return `${pad}<g ${attrs.join(' ')}>\n${children}\n${pad}</g>`;
    }

    case 'mirror_x': {
      const attrs: string[] = [`id="${escAttr(node.id)}"`];
      if (ctx.interactive && node.lineIndex !== undefined) {
        attrs.push(`data-oui-line="${node.lineIndex}"`, `data-oui-kind="mirror_x"`);
      }
      if (node.opacity !== undefined) attrs.push(`opacity="${node.opacity}"`);
      const tf = buildTransform(node);
      if (tf !== undefined) attrs.push(`transform="${escAttr(tf)}"`);
      if (node.clip !== undefined) attrs.push(`clip-path="${escAttr(node.clip)}"`);
      if (node.filter !== undefined) attrs.push(`filter="${escAttr(node.filter)}"`);
      if (node.blend !== undefined) attrs.push(`style="mix-blend-mode: ${node.blend}"`);
      if (node.anim !== undefined) attrs.push(`class="egaku-anim-${node.anim}"`);
      const origChildren = node.children
        .map((c) => renderNode(c, pad + unit, unit, ctx))
        .filter(Boolean)
        .join('\n');
      const mirroredChildren = node.children
        .map((c) => renderNode(c, pad + unit + unit, unit, { ...ctx, interactive: false }))
        .filter(Boolean)
        .join('\n');
      const mirrorTf = `translate(${node.axisX * 2}, 0) scale(-1, 1)`;
      return [
        `${pad}<g ${attrs.join(' ')}>`,
        origChildren,
        `${pad}${unit}<g transform="${mirrorTf}">`,
        mirroredChildren,
        `${pad}${unit}</g>`,
        `${pad}</g>`,
      ]
        .filter(Boolean)
        .join('\n');
    }

    case 'rect': {
      const attrs = [`x="${node.x}"`, `y="${node.y}"`, `width="${node.w}"`, `height="${node.h}"`];
      if (node.rx !== undefined) attrs.push(`rx="${node.rx}"`);
      if (node.ry !== undefined) attrs.push(`ry="${node.ry}"`);
      const tf = buildTransform(node, node.x + node.w / 2, node.y + node.h / 2);
      attrs.push(...commonAttrs(node, ctx, tf));
      return `${pad}<rect ${attrs.join(' ')} />`;
    }

    case 'circle': {
      const tf = buildTransform(node, node.cx, node.cy);
      const attrs = [`cx="${node.cx}"`, `cy="${node.cy}"`, `r="${node.r}"`, ...commonAttrs(node, ctx, tf)];
      return `${pad}<circle ${attrs.join(' ')} />`;
    }

    case 'ellipse': {
      const tf = buildTransform(node, node.cx, node.cy);
      const attrs = [
        `cx="${node.cx}"`,
        `cy="${node.cy}"`,
        `rx="${node.rx}"`,
        `ry="${node.ry}"`,
        ...commonAttrs(node, ctx, tf),
      ];
      return `${pad}<ellipse ${attrs.join(' ')} />`;
    }

    case 'line': {
      const tf = buildTransform(node, (node.x1 + node.x2) / 2, (node.y1 + node.y2) / 2);
      const attrs = [`x1="${node.x1}"`, `y1="${node.y1}"`, `x2="${node.x2}"`, `y2="${node.y2}"`];
      if (node.cap !== undefined) attrs.push(`stroke-linecap="${node.cap}"`);
      if (node.dash !== undefined) attrs.push(`stroke-dasharray="${escAttr(node.dash)}"`);
      attrs.push(...commonAttrs(node, ctx, tf));
      return `${pad}<line ${attrs.join(' ')} />`;
    }

    case 'polygon': {
      const tf = buildTransform(node);
      const attrs = [`points="${escAttr(node.points)}"`, ...commonAttrs(node, ctx, tf)];
      return `${pad}<polygon ${attrs.join(' ')} />`;
    }

    case 'polyline': {
      const tf = buildTransform(node);
      const attrs = [`points="${escAttr(node.points)}"`];
      if (node.fill === undefined) attrs.push('fill="none"');
      if (node.cap !== undefined) attrs.push(`stroke-linecap="${node.cap}"`);
      if (node.join !== undefined) attrs.push(`stroke-linejoin="${node.join}"`);
      if (node.dash !== undefined) attrs.push(`stroke-dasharray="${escAttr(node.dash)}"`);
      attrs.push(...commonAttrs(node, ctx, tf));
      return `${pad}<polyline ${attrs.join(' ')} />`;
    }

    case 'path': {
      const tf = buildTransform(node);
      const attrs = [`d="${escAttr(node.d)}"`, ...commonAttrs(node, ctx, tf)];
      if (node.cap !== undefined) attrs.push(`stroke-linecap="${node.cap}"`);
      if (node.join !== undefined) attrs.push(`stroke-linejoin="${node.join}"`);
      if (node.dash !== undefined) attrs.push(`stroke-dasharray="${escAttr(node.dash)}"`);
      return `${pad}<path ${attrs.join(' ')} />`;
    }

    case 'text': {
      const rawSize = node.size ?? 16;
      const { lines, effectiveSize } = wrapTextLines(node.content, rawSize, node.maxw);
      const tf = buildTransform(node, node.x, node.y);
      const attrs = [`x="${node.x}"`, `y="${node.y}"`, `font-size="${effectiveSize}"`];
      if (node.weight !== undefined) attrs.push(`font-weight="${node.weight}"`);
      if (node.anchor !== undefined) attrs.push(`text-anchor="${node.anchor}"`);
      if (node.valign === 'middle' || (!node.valign && node.anchor === 'middle')) {
        attrs.push(`dominant-baseline="central"`);
      } else if (node.valign === 'top') {
        attrs.push(`dominant-baseline="hanging"`);
      }
      if (node.tracking !== undefined) attrs.push(`letter-spacing="${node.tracking}"`);
      attrs.push(`font-family="${escAttr(resolveFontFamily(node.font))}"`);
      attrs.push(...commonAttrs(node, ctx, tf));

      if (lines.length === 1) {
        return `${pad}<text ${attrs.join(' ')}>${escText(lines[0])}</text>`;
      }
      const lineStep = Math.round(effectiveSize * (node.leading ?? 1.25));
      const tspans = lines
        .map((line, i) => {
          const dy = i === 0 ? 0 : lineStep;
          return `${pad}${unit}<tspan x="${node.x}" dy="${dy}">${escText(line)}</tspan>`;
        })
        .join('\n');
      return `${pad}<text ${attrs.join(' ')}>\n${tspans}\n${pad}</text>`;
    }

    case 'text_arc': {
      const arcId = ctx.arcIds.get(node);
      if (!arcId) return '';
      const tf = buildTransform(node, node.cx, node.cy);
      const attrs: string[] = [];
      if (node.size !== undefined) attrs.push(`font-size="${node.size}"`);
      if (node.weight !== undefined) attrs.push(`font-weight="${node.weight}"`);
      if (node.tracking !== undefined) attrs.push(`letter-spacing="${node.tracking}"`);
      attrs.push(`font-family="${escAttr(resolveFontFamily(node.font))}"`);
      attrs.push(`dominant-baseline="central"`);
      attrs.push(...commonAttrs(node, ctx, tf));
      return `${pad}<text ${attrs.join(' ')}><textPath href="#${arcId}" startOffset="50%" text-anchor="middle">${escText(node.content)}</textPath></text>`;
    }

    case 'icon': {
      const color = node.color ?? '#FFFFFF';
      const sw = node.sw ?? 2;
      const extra: string[] = [];
      if (ctx.interactive && node.lineIndex !== undefined) {
        extra.push(`data-oui-line="${node.lineIndex}"`, `data-oui-kind="icon"`);
      }
      if (node.op !== undefined) extra.push(`opacity="${node.op}"`);
      if (node.filter !== undefined) extra.push(`filter="${escAttr(node.filter)}"`);
      if (node.anim !== undefined) extra.push(`class="egaku-anim-${node.anim}"`);
      return renderIconMarkup(node.iconName, node.x, node.y, node.size, color, sw, ctx, extra, pad, unit);
    }

    case 'pill':
    case 'button': {
      const isBtn = node.kind === 'button';
      const size = node.size ?? (isBtn ? 16 : 13);
      const px = node.px ?? (isBtn ? 28 : 16);
      const py = node.py ?? (isBtn ? 14 : 8);
      const rx = node.rx ?? 999;
      const bg = node.bg ?? (isBtn ? '#FF3B30' : '#1E293B');
      const color = node.color ?? (isBtn ? '#FFFFFF' : '#38BDF8');
      const font = node.font ?? (isBtn ? 'sans' : 'mono');
      const weight = node.weight ?? (isBtn ? 700 : 600);
      const iconGap = node.icon ? size + 8 : 0;
      const textW = node.label.length * size * 0.62;
      const totalW = Math.round(textW + iconGap + px * 2);
      const totalH = Math.round(size + py * 2);
      const gAttrs: string[] = [];
      if (ctx.interactive && node.lineIndex !== undefined) {
        gAttrs.push(`data-oui-line="${node.lineIndex}"`, `data-oui-kind="${node.kind}"`);
      }
      if (node.op !== undefined) gAttrs.push(`opacity="${node.op}"`);
      const glowId = ctx.btnGlowIds.get(node);
      if (glowId) gAttrs.push(`filter="url(#${glowId})"`);
      else if (node.filter) gAttrs.push(`filter="${escAttr(node.filter)}"`);
      const tf = buildTransform(node, node.x + totalW / 2, node.y + totalH / 2);
      if (tf) gAttrs.push(`transform="${escAttr(tf)}"`);

      const rectStroke = node.stroke ? ` stroke="${escAttr(node.stroke)}" stroke-width="${node.sw ?? 1.5}"` : '';
      const rectLine = `${pad}${unit}<rect x="${node.x}" y="${node.y}" width="${totalW}" height="${totalH}" rx="${Math.min(rx, totalH / 2)}" fill="${escAttr(bg)}"${rectStroke} />`;

      const textX = node.icon
        ? isBtn
          ? node.x + px + textW / 2
          : node.x + px + iconGap + textW / 2
        : node.x + totalW / 2;
      const textY = node.y + totalH / 2;
      const textLine = `${pad}${unit}<text x="${Math.round(textX)}" y="${Math.round(textY)}" font-family="${escAttr(resolveFontFamily(font))}" font-size="${size}" font-weight="${weight}" fill="${escAttr(color)}" text-anchor="middle" dominant-baseline="central">${escText(node.label)}</text>`;

      let iconLine = '';
      if (node.icon) {
        const iconX = isBtn ? node.x + totalW - px - size : node.x + px;
        const iconY = node.y + (totalH - size) / 2;
        iconLine = renderIconMarkup(node.icon, Math.round(iconX), Math.round(iconY), size, color, 2, ctx, [], pad + unit, unit);
      }

      return [
        `${pad}<g ${gAttrs.join(' ')}>`,
        rectLine,
        textLine,
        iconLine,
        `${pad}</g>`,
      ]
        .filter(Boolean)
        .join('\n');
    }

    case 'star': {
      const pts: string[] = [];
      const total = node.points * 2;
      for (let i = 0; i < total; i++) {
        const r = i % 2 === 0 ? node.rOuter : node.rInner;
        const ang = (i * Math.PI) / node.points - Math.PI / 2;
        const px = Number((node.cx + r * Math.cos(ang)).toFixed(2));
        const py = Number((node.cy + r * Math.sin(ang)).toFixed(2));
        pts.push(`${px},${py}`);
      }
      const tf = buildTransform(node, node.cx, node.cy);
      const attrs = [`points="${pts.join(' ')}"`, ...commonAttrs(node, ctx, tf)];
      return `${pad}<polygon ${attrs.join(' ')} />`;
    }

    case 'barcode': {
      const color = escAttr(node.color ?? '#FFFFFF');
      let seed = Math.round(node.seed ?? 42) || 42;
      const nextRand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
      const bars: string[] = [];
      let curX = node.x;
      const endX = node.x + node.w;
      while (curX < endX - 2) {
        const bw = nextRand() > 0.65 ? 4 : nextRand() > 0.35 ? 2.5 : 1.5;
        const gap = nextRand() > 0.5 ? 3 : 2;
        if (curX + bw <= endX) {
          bars.push(`${pad}${unit}<rect x="${Number(curX.toFixed(1))}" y="${node.y}" width="${bw}" height="${node.h}" fill="${color}" />`);
        }
        curX += bw + gap;
      }
      const gAttrs: string[] = [];
      if (ctx.interactive && node.lineIndex !== undefined) {
        gAttrs.push(`data-oui-line="${node.lineIndex}"`, `data-oui-kind="barcode"`);
      }
      if (node.op !== undefined) gAttrs.push(`opacity="${node.op}"`);
      return `${pad}<g ${gAttrs.join(' ')}>\n${bars.join('\n')}\n${pad}</g>`;
    }

    case 'frame': {
      const color = escAttr(node.color ?? '#FFFFFF');
      const sw = node.sw ?? 1.5;
      const s = node.size ?? 20;
      const { x, y, w, h, frameStyle = 'corners' } = node;
      const gAttrs: string[] = [];
      if (ctx.interactive && node.lineIndex !== undefined) {
        gAttrs.push(`data-oui-line="${node.lineIndex}"`, `data-oui-kind="frame"`);
      }
      if (node.op !== undefined) gAttrs.push(`opacity="${node.op}"`);

      let inner = '';
      if (frameStyle === 'full') {
        inner = `${pad}${unit}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${color}" stroke-width="${sw}" />`;
      } else if (frameStyle === 'dashed') {
        inner = `${pad}${unit}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-dasharray="6,6" />`;
      } else if (frameStyle === 'crosshairs') {
        const hs = Math.round(s / 2);
        const pts = [
          [x, y],
          [x + w, y],
          [x, y + h],
          [x + w, y + h],
        ];
        inner = pts
          .map(([px, py]) => `${pad}${unit}<path d="M ${px - hs} ${py} H ${px + hs} M ${px} ${py - hs} V ${py + hs}" fill="none" stroke="${color}" stroke-width="${sw}" />`)
          .join('\n');
      } else {
        const d = [
          `M ${x} ${y + s} V ${y} H ${x + s}`,
          `M ${x + w - s} ${y} H ${x + w} V ${y + s}`,
          `M ${x} ${y + h - s} V ${y + h} H ${x + s}`,
          `M ${x + w - s} ${y + h} H ${x + w} V ${y + h - s}`,
        ].join(' ');
        inner = `${pad}${unit}<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="square" />`;
      }
      return `${pad}<g ${gAttrs.join(' ')}>\n${inner}\n${pad}</g>`;
    }

    case 'card': {
      const attrs = [
        `x="${node.x}"`,
        `y="${node.y}"`,
        `width="${node.w}"`,
        `height="${node.h}"`,
        `rx="${node.rx ?? 16}"`,
        `fill="${escAttr(node.bg ?? '#161B22')}"`,
      ];
      if (node.stroke) attrs.push(`stroke="${escAttr(node.stroke)}"`);
      else attrs.push(`stroke="#30363D"`);
      attrs.push(`stroke-width="${node.sw ?? 1.5}"`);
      if (node.op !== undefined) attrs.push(`opacity="${node.op}"`);
      if (ctx.interactive && node.lineIndex !== undefined) {
        attrs.push(`data-oui-line="${node.lineIndex}"`, `data-oui-kind="card"`);
      }
      return `${pad}<rect ${attrs.join(' ')} />`;
    }

    case 'mesh_bg': {
      const m = node as MeshBgNode;
      const bg = escAttr(m.bg ?? '#09090B');
      const { canvasW, canvasH, meshBlurId } = ctx;
      const orbCoords = [
        [canvasW * 0.2, canvasH * 0.22, Math.max(canvasW, canvasH) * 0.34],
        [canvasW * 0.82, canvasH * 0.28, Math.max(canvasW, canvasH) * 0.32],
        [canvasW * 0.48, canvasH * 0.78, Math.max(canvasW, canvasH) * 0.36],
        [canvasW * 0.85, canvasH * 0.82, Math.max(canvasW, canvasH) * 0.28],
      ];
      const gAttrs: string[] = [];
      if (ctx.interactive && m.lineIndex !== undefined) {
        gAttrs.push(`data-oui-line="${m.lineIndex}"`, `data-oui-kind="mesh_bg"`);
      }
      const filterAttr = meshBlurId ? ` filter="url(#${meshBlurId})"` : '';
      const orbs = m.colors.slice(0, 4).map((c, idx) => {
        const [ox, oy, or] = orbCoords[idx % orbCoords.length];
        return `${pad}${unit}<circle cx="${Math.round(ox)}" cy="${Math.round(oy)}" r="${Math.round(or)}" fill="${escAttr(c)}" opacity="0.55"${filterAttr} />`;
      });
      return [
        `${pad}<g ${gAttrs.join(' ')}>`,
        `${pad}${unit}<rect width="${canvasW}" height="${canvasH}" fill="${bg}" />`,
        ...orbs,
        `${pad}</g>`,
      ].join('\n');
    }

    case 'divider': {
      const color = escAttr(node.color ?? '#FFFFFF');
      const sw = node.sw ?? 1.5;
      const { x, y, w, divStyle = 'solid' } = node;
      const gAttrs: string[] = [];
      if (ctx.interactive && node.lineIndex !== undefined) {
        gAttrs.push(`data-oui-line="${node.lineIndex}"`, `data-oui-kind="divider"`);
      }
      if (node.op !== undefined) gAttrs.push(`opacity="${node.op}"`);
      let inner = '';
      if (divStyle === 'dashed') {
        inner = `${pad}${unit}<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y}" stroke="${color}" stroke-width="${sw}" stroke-dasharray="6,6" />`;
      } else if (divStyle === 'double') {
        inner = `${pad}${unit}<line x1="${x}" y1="${y - 2}" x2="${x + w}" y2="${y - 2}" stroke="${color}" stroke-width="${sw}" />\n${pad}${unit}<line x1="${x}" y1="${y + 2}" x2="${x + w}" y2="${y + 2}" stroke="${color}" stroke-width="${sw}" />`;
      } else if (divStyle === 'diamond') {
        const mid = x + w / 2;
        inner = [
          `${pad}${unit}<line x1="${x}" y1="${y}" x2="${mid - 10}" y2="${y}" stroke="${color}" stroke-width="${sw}" />`,
          `${pad}${unit}<polygon points="${mid},${y - 5} ${mid + 5},${y} ${mid},${y + 5} ${mid - 5},${y}" fill="${color}" />`,
          `${pad}${unit}<line x1="${mid + 10}" y1="${y}" x2="${x + w}" y2="${y}" stroke="${color}" stroke-width="${sw}" />`,
        ].join('\n');
      } else {
        inner = `${pad}${unit}<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y}" stroke="${color}" stroke-width="${sw}" />`;
      }
      return `${pad}<g ${gAttrs.join(' ')}>\n${inner}\n${pad}</g>`;
    }

    case 'image': {
      const resolvedSrc =
        ctx.assets[node.src] ?? ctx.assets[node.src.replace(/^@/, '')] ?? node.src;
      const preserve =
        node.fit === 'cover'
          ? 'xMidYMid slice'
          : node.fit === 'fill'
            ? 'none'
            : 'xMidYMid meet';
      const tf = buildTransform(node, node.x + node.w / 2, node.y + node.h / 2);
      const clipId = ctx.imgClipIds.get(node);
      const effectiveNode = clipId && !node.clip ? { ...node, clip: `url(#${clipId})` } : node;
      const isRemote = resolvedSrc.startsWith('http://') || resolvedSrc.startsWith('https://');
      const attrs = [
        `x="${node.x}"`,
        `y="${node.y}"`,
        `width="${node.w}"`,
        `height="${node.h}"`,
        `href="${escAttr(resolvedSrc)}"`,
        `preserveAspectRatio="${preserve}"`,
        ...(isRemote ? ['crossorigin="anonymous"'] : []),
        ...commonAttrs(effectiveNode, ctx, tf),
      ];
      return `${pad}<image ${attrs.join(' ')} />`;
    }

    case 'use': {
      const tf = buildTransform(node);
      const attrs = [`href="${escAttr(node.href)}"`];
      if (node.x !== undefined) attrs.push(`x="${node.x}"`);
      if (node.y !== undefined) attrs.push(`y="${node.y}"`);
      if (node.w !== undefined) attrs.push(`width="${node.w}"`);
      if (node.h !== undefined) attrs.push(`height="${node.h}"`);
      attrs.push(...commonAttrs(node, ctx, tf));
      return `${pad}<use ${attrs.join(' ')} />`;
    }
  }
}

/**
 * Compiles an OpenUI Vector AST into clean, properly indented standalone `<svg>` markup.
 */
export function renderToSvg(ast: OpenUIAst, options: RenderOptions = {}): string {
  const unit = options.indent ?? '  ';
  const { width, height, bgHex } = ast.canvas;
  const lines: string[] = [];

  if (options.includeXmlDeclaration) {
    lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  }

  lines.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
  );

  const usedAnims = new Set<AnimType>();
  collectAnims(ast.nodes, usedAnims);
  const styleBlock = renderStyleBlock(usedAnims, unit);
  if (styleBlock) {
    lines.push(styleBlock);
  }

  const generatedDefs: GeneratedDef[] = [];
  const arcIds = new Map<TextArcNode, string>();
  const imgClipIds = new Map<ImageNode, string>();
  const meshBlurId: { id?: string } = {};
  const btnGlowIds = new Map<SceneNode, string>();
  collectGeneratedDefs(ast.nodes, generatedDefs, arcIds, imgClipIds, meshBlurId, btnGlowIds, unit + unit);

  const ctx: RenderCtx = {
    canvasW: width,
    canvasH: height,
    assets: options.assets ?? {},
    interactive: Boolean(options.interactive),
    arcIds,
    imgClipIds,
    meshBlurId: meshBlurId.id,
    btnGlowIds,
  };

  if (ast.defs.length > 0 || generatedDefs.length > 0) {
    lines.push(`${unit}<defs>`);
    for (const def of ast.defs) {
      lines.push(renderDef(def, unit + unit, unit, ctx));
    }
    for (const gdef of generatedDefs) {
      lines.push(gdef.markup);
    }
    lines.push(`${unit}</defs>`);
  }

  if (bgHex && bgHex !== 'none' && bgHex !== 'transparent') {
    lines.push(`${unit}<rect width="100%" height="100%" fill="${escAttr(bgHex)}" />`);
  }

  for (const node of ast.nodes) {
    const rendered = renderNode(node, unit, unit, ctx);
    if (rendered) lines.push(rendered);
  }

  lines.push('</svg>');
  return lines.join('\n');
}
