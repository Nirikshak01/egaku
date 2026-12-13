import { parseOpenUI, tokenizeLine } from './parser.js';
import type { OpenUIAst, SceneNode } from './types.js';

export type LayerBadge =
  | 'IMG'
  | 'TXT'
  | 'ARC'
  | 'ICON'
  | 'PILL'
  | 'BTN'
  | 'STAR'
  | 'BAR'
  | 'FRM'
  | 'CARD'
  | 'MESH'
  | 'DIV'
  | 'RECT'
  | 'CIRC'
  | 'ELLP'
  | 'LINE'
  | 'POLY'
  | 'PATH'
  | 'MIR'
  | 'GRP'
  | 'USE';

export interface LayerBlock {
  lineStart: number;
  lineEnd: number;
  kind: SceneNode['kind'];
  badge: LayerBadge;
  label: string;
  hidden: boolean;
  node: SceneNode;
}

function badgeForKind(kind: SceneNode['kind']): LayerBadge {
  switch (kind) {
    case 'image':
      return 'IMG';
    case 'text':
      return 'TXT';
    case 'text_arc':
      return 'ARC';
    case 'icon':
      return 'ICON';
    case 'pill':
      return 'PILL';
    case 'button':
      return 'BTN';
    case 'star':
      return 'STAR';
    case 'barcode':
      return 'BAR';
    case 'frame':
      return 'FRM';
    case 'card':
      return 'CARD';
    case 'mesh_bg':
      return 'MESH';
    case 'divider':
      return 'DIV';
    case 'rect':
      return 'RECT';
    case 'circle':
      return 'CIRC';
    case 'ellipse':
      return 'ELLP';
    case 'line':
      return 'LINE';
    case 'polygon':
    case 'polyline':
      return 'POLY';
    case 'path':
      return 'PATH';
    case 'mirror_x':
      return 'MIR';
    case 'group':
      return 'GRP';
    case 'use':
      return 'USE';
  }
}

function labelForNode(node: SceneNode): string {
  if (node.name) return node.name;
  switch (node.kind) {
    case 'text':
    case 'text_arc': {
      const clean = node.content.replace(/\n/g, ' ').trim();
      return clean.length > 26 ? `"${clean.slice(0, 26)}…"` : `"${clean}"`;
    }
    case 'icon':
      return node.id || `icon:${node.iconName}`;
    case 'pill':
      return node.id || `Pill "${node.label}"`;
    case 'button':
      return node.id || `Btn "${node.label}"`;
    case 'star':
      return node.id || `Star ${node.points}pt`;
    case 'barcode':
      return node.id || `Barcode ${Math.round(node.w)}×${Math.round(node.h)}`;
    case 'frame':
      return node.id || `Frame (${node.frameStyle ?? 'corners'})`;
    case 'card':
      return node.id || `Card ${Math.round(node.w)}×${Math.round(node.h)}`;
    case 'mesh_bg':
      return node.id || `Mesh Backdrop`;
    case 'divider':
      return node.id || `Divider (${node.divStyle ?? 'solid'})`;
    case 'image':
      return node.id || node.src.slice(0, 24);
    case 'group':
      return node.id || `Group (${node.children.length})`;
    case 'mirror_x':
      return node.id || `Mirror x=${node.axisX}`;
    case 'rect':
      return node.id || `Rect ${Math.round(node.w)}×${Math.round(node.h)}`;
    case 'circle':
      return node.id || `Circle r=${Math.round(node.r)}`;
    case 'ellipse':
      return node.id || `Ellipse ${Math.round(node.rx)}×${Math.round(node.ry)}`;
    case 'line':
      return node.id || `Line`;
    case 'polygon':
      return node.id || `Polygon`;
    case 'polyline':
      return node.id || `Polyline`;
    case 'path':
      return node.id || `Path ${node.d.slice(0, 18)}`;
    case 'use':
      return node.id || `Use ${node.href}`;
  }
}

export function findNodeByLineIndex(nodes: SceneNode[], lineIndex: number): SceneNode | null {
  for (const n of nodes) {
    if (n.lineIndex === lineIndex) return n;
    if (n.kind === 'group' || n.kind === 'mirror_x') {
      const found = findNodeByLineIndex(n.children, lineIndex);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Extracts top-level visual layer blocks with exact [lineStart, lineEnd] bounds in `oui`.
 * Order is back-to-front (index 0 = backmost, last = frontmost).
 */
export function extractLayerBlocks(oui: string): LayerBlock[] {
  const ast: OpenUIAst = parseOpenUI(oui);
  const rawLines = oui.split('\n');
  const ranges: Array<{ start: number; end: number }> = [];

  let depth = 0;
  let inClip = false;
  let blockStart = -1;

  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i].trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//') || trimmed.startsWith('```')) {
      continue;
    }
    const cmd = tokenizeLine(trimmed)[0]?.toLowerCase() ?? '';
    if (cmd === 'def_clip') {
      inClip = true;
      continue;
    }
    if (cmd === 'end_clip') {
      inClip = false;
      continue;
    }
    if (inClip) continue;

    if (
      cmd === 'canvas' ||
      cmd === 'def_grad' ||
      cmd === 'def_pattern' ||
      cmd === 'def_filter' ||
      cmd === 'def_glow'
    ) {
      continue;
    }

    if (cmd === 'group' || cmd === 'mirror_x') {
      if (depth === 0) blockStart = i;
      depth++;
      continue;
    }

    if (cmd === 'end_group' || cmd === 'end_mirror') {
      if (depth > 0) {
        depth--;
        if (depth === 0 && blockStart >= 0) {
          ranges.push({ start: blockStart, end: i });
          blockStart = -1;
        }
      }
      continue;
    }

    if (depth === 0) {
      ranges.push({ start: i, end: i });
    }
  }

  // Handle unclosed group/mirror_x at EOF gracefully
  if (depth > 0 && blockStart >= 0) {
    ranges.push({ start: blockStart, end: rawLines.length - 1 });
  }

  const blocks: LayerBlock[] = [];
  for (let i = 0; i < ast.nodes.length; i++) {
    const node = ast.nodes[i];
    const range = ranges[i] ?? { start: node.lineIndex ?? 0, end: node.lineIndex ?? 0 };
    blocks.push({
      lineStart: range.start,
      lineEnd: range.end,
      kind: node.kind,
      badge: badgeForKind(node.kind),
      label: labelForNode(node),
      hidden: Boolean(node.hidden),
      node,
    });
  }

  return blocks;
}

/**
 * Reorders a top-level layer block in back-to-front order.
 */
export function reorderLayerBlock(
  oui: string,
  fromBlockIdx: number,
  target: 'forward' | 'backward' | 'front' | 'back' | number,
): string {
  const blocks = extractLayerBlocks(oui);
  if (fromBlockIdx < 0 || fromBlockIdx >= blocks.length || blocks.length < 2) return oui;

  let toIdx: number;
  if (target === 'forward') toIdx = Math.min(blocks.length - 1, fromBlockIdx + 1);
  else if (target === 'backward') toIdx = Math.max(0, fromBlockIdx - 1);
  else if (target === 'front') toIdx = blocks.length - 1;
  else if (target === 'back') toIdx = 0;
  else toIdx = Math.max(0, Math.min(blocks.length - 1, target));

  if (toIdx === fromBlockIdx) return oui;

  const lines = oui.split('\n');
  const headerLines: string[] = [];
  const blockSlices: string[][] = [];

  const firstBlockStart = blocks[0].lineStart;
  for (let i = 0; i < firstBlockStart; i++) {
    headerLines.push(lines[i]);
  }
  for (const b of blocks) {
    blockSlices.push(lines.slice(b.lineStart, b.lineEnd + 1));
  }

  const [moved] = blockSlices.splice(fromBlockIdx, 1);
  blockSlices.splice(toIdx, 0, moved);

  return [...headerLines, ...blockSlices.flat()].join('\n');
}

export function deleteLayerBlock(oui: string, lineStart: number, lineEnd: number): string {
  const lines = oui.split('\n');
  if (lineStart < 0 || lineEnd >= lines.length || lineStart > lineEnd) return oui;
  lines.splice(lineStart, lineEnd - lineStart + 1);
  return lines.join('\n');
}

/**
 * Safely deletes a selected node by lineIndex:
 * - If the line is a `group` or `mirror_x` header, deletes its matching block [lineStart..lineEnd].
 * - Otherwise (including primitives nested inside a group), deletes ONLY that single line!
 */
export function deleteSelectedLine(oui: string, lineIndex: number): string {
  const lines = oui.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return oui;
  const cmd = tokenizeLine(lines[lineIndex])[0]?.toLowerCase() ?? '';
  if (cmd === 'group' || cmd === 'mirror_x') {
    const blocks = extractLayerBlocks(oui);
    const blk = blocks.find((b) => b.lineStart === lineIndex);
    if (blk) return deleteLayerBlock(oui, blk.lineStart, blk.lineEnd);
  }
  lines.splice(lineIndex, 1);
  return lines.join('\n');
}

export function duplicateLayerBlock(
  oui: string,
  lineStart: number,
  lineEnd: number,
): { nextOui: string; newLineIndex: number } {
  const lines = oui.split('\n');
  if (lineStart < 0 || lineEnd >= lines.length || lineStart > lineEnd) {
    return { nextOui: oui, newLineIndex: lineStart };
  }
  const slice = lines.slice(lineStart, lineEnd + 1);
  // Nudge single-line primitive by +24px for clear visual feedback
  if (slice.length === 1) {
    const tokens = tokenizeLine(slice[0]);
    const cmd = tokens[0]?.toLowerCase();
    if (
      cmd === 'rect' ||
      cmd === 'image' ||
      cmd === 'circle' ||
      cmd === 'ellipse' ||
      cmd === 'text' ||
      cmd === 'text_arc' ||
      cmd === 'pill' ||
      cmd === 'button' ||
      cmd === 'star' ||
      cmd === 'barcode' ||
      cmd === 'frame' ||
      cmd === 'card'
    ) {
      const x = Number(tokens[1]);
      const y = Number(tokens[2]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        const updated = updateLineTokens(slice[0], 0, {
          positional: { 1: Math.round(x + 24), 2: Math.round(y + 24) },
          attrs: { id: undefined },
        });
        slice[0] = updated;
      }
    } else if (cmd === 'icon') {
      const x = Number(tokens[2]);
      const y = Number(tokens[3]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        slice[0] = updateLineTokens(slice[0], 0, {
          positional: { 2: Math.round(x + 24), 3: Math.round(y + 24) },
          attrs: { id: undefined },
        });
      }
    }
  }
  const insertAt = lineEnd + 1;
  lines.splice(insertAt, 0, ...slice);
  return { nextOui: lines.join('\n'), newLineIndex: insertAt };
}

function formatToken(raw: string, wasQuoted: boolean): string {
  if (wasQuoted || /\s/.test(raw) || raw.includes('\n')) {
    const escaped = raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
    return `"${escaped}"`;
  }
  return raw;
}

function formatAttrVal(val: string | number): string {
  const s = String(val);
  if (/\s/.test(s) || s.includes('\n')) {
    return `"${s.replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
  }
  return s;
}

/**
 * Updates positional arguments and/or key=value attributes on a specific line in OpenUI Lang.
 */
export function updateLineTokens(
  oui: string,
  lineIndex: number,
  updates: {
    positional?: Record<number, string | number>;
    attrs?: Record<string, string | number | undefined>;
    quotedContent?: { tokenIdx: number; value: string };
  },
): string {
  const lines = oui.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return oui;

  const line = lines[lineIndex];
  const tokens = tokenizeLine(line);
  if (tokens.length === 0) return oui;

  const cmd = tokens[0].toLowerCase();
  // Determine where key=value attrs begin based on command
  let attrStart = tokens.length;
  for (let i = 1; i < tokens.length; i++) {
    if (tokens[i].includes('=')) {
      attrStart = i;
      break;
    }
  }

  const posTokens = tokens.slice(0, attrStart);
  const kvOrder: string[] = [];
  const kvMap = new Map<string, string>();

  for (let i = attrStart; i < tokens.length; i++) {
    const eq = tokens[i].indexOf('=');
    if (eq > 0) {
      const k = tokens[i].slice(0, eq).trim();
      const v = tokens[i].slice(eq + 1).trim();
      if (!kvMap.has(k)) kvOrder.push(k);
      kvMap.set(k, v);
    }
  }

  if (updates.positional) {
    for (const [idxStr, val] of Object.entries(updates.positional)) {
      const idx = Number(idxStr);
      if (idx >= 0 && idx < posTokens.length) {
        posTokens[idx] = String(val);
      }
    }
  }

  if (updates.quotedContent) {
    const { tokenIdx, value } = updates.quotedContent;
    if (tokenIdx >= 0 && tokenIdx < posTokens.length) {
      posTokens[tokenIdx] = value;
    }
  }

  if (updates.attrs) {
    for (const [k, v] of Object.entries(updates.attrs)) {
      if (v === undefined || v === '') {
        kvMap.delete(k);
      } else {
        if (!kvMap.has(k)) kvOrder.push(k);
        kvMap.set(k, String(v));
      }
    }
  }

  const rebuiltPos = posTokens.map((t, idx) => {
    if (idx === 0) return t;
    if (cmd === 'path' && idx === 1) return formatToken(t, true);
    if ((cmd === 'text' || cmd === 'pill' || cmd === 'button') && idx === 3) return formatToken(t, true);
    if (cmd === 'text_arc' && idx === 4) return formatToken(t, true);
    return formatToken(t, false);
  });

  const rebuiltAttrs: string[] = [];
  for (const k of kvOrder) {
    const val = kvMap.get(k);
    if (val !== undefined) {
      rebuiltAttrs.push(`${k}=${formatAttrVal(val)}`);
    }
  }

  lines[lineIndex] = [...rebuiltPos, ...rebuiltAttrs].join(' ');
  return lines.join('\n');
}

export function toggleLineHidden(oui: string, lineIndex: number): string {
  const lines = oui.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return oui;
  const tokens = tokenizeLine(lines[lineIndex]);
  const isHidden = tokens.some((t) => t === 'hidden=true' || t === 'hidden=1');
  return updateLineTokens(oui, lineIndex, {
    attrs: { hidden: isHidden ? undefined : 'true' },
  });
}
