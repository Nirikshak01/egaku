import {
  createLibrary,
  createParser,
  defineComponent,
  type ElementNode,
  type Parser,
} from '@openuidev/lang-core';
import { z } from 'zod';
import {
  findFirstNodeOfType,
  updateNodePropInProgram,
  updateNodePropsInProgram,
} from '../engine/edits';
import { parseEgakuProgram, stripOpenUIFences } from '../engine/parser';
import type { ProviderConfig, ProviderId } from './byok';
import { buildDesignControlsRequest, requestProviderCompletion } from './generator';

export const DesignControls = defineComponent({
  name: 'DesignControls',
  description:
    'Generative design control chips: 3 headline options, 3 palettes (bg|ink|accent), and 2 layout variants.',
  props: z.object({
    headlines: z.array(z.string()),
    palettes: z.array(z.string()),
    layouts: z.array(z.string()),
  }),
  component: () => null,
});

const controlsLibrary = createLibrary({
  id: 'egaku-design-controls',
  root: 'DesignControls',
  components: [DesignControls],
});

let cachedControlsParser: Parser | null = null;
function getControlsParser(): Parser {
  if (!cachedControlsParser) {
    cachedControlsParser = createParser(controlsLibrary.toJSONSchema(), 'DesignControls');
  }
  return cachedControlsParser;
}

export interface PaletteOption {
  raw: string;
  bg: string;
  ink: string;
  accent: string;
}

export type LayoutKind = 'centered' | 'left-aligned' | 'split-stage' | 'full-bleed';

export interface LayoutOption {
  raw: string;
  label: string;
  kind: LayoutKind;
}

export interface DesignControlsSet {
  headlines: string[];
  palettes: PaletteOption[];
  layouts: LayoutOption[];
}

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

export function parsePaletteToken(token: string): PaletteOption | null {
  const parts = token
    .trim()
    .split('|')
    .map((p) => p.trim().toUpperCase());
  if (parts.length !== 3) return null;
  if (!parts.every((p) => HEX_RE.test(p))) return null;
  return {
    raw: `${parts[0]}|${parts[1]}|${parts[2]}`,
    bg: parts[0],
    ink: parts[1],
    accent: parts[2],
  };
}

export function normalizeLayoutToken(raw: string): LayoutOption | null {
  const clean = raw.trim();
  if (!clean) return null;
  const lower = clean.toLowerCase().replace(/[_\s]+/g, '-');
  let kind: LayoutKind = 'left-aligned';
  if (lower.includes('center')) kind = 'centered';
  else if (lower.includes('split')) kind = 'split-stage';
  else if (lower.includes('bleed')) kind = 'full-bleed';
  else if (lower.includes('left')) kind = 'left-aligned';
  const label = clean
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { raw: clean, label, kind };
}

/**
 * Parses the small OpenUI Lang controls program returned by the model.
 * Throws a real validation error when the response is malformed.
 */
export function parseDesignControls(rawProgram: string): DesignControlsSet {
  const clean = stripOpenUIFences(rawProgram).trim();
  if (!clean) throw new Error('Design controls response was empty.');
  const parsed = getControlsParser().parse(clean);
  const errors = parsed.meta.errors.filter((e) => e.severity !== 'warning');
  if (errors.length > 0 || !parsed.root) {
    throw new Error(
      `Design controls parse failed: ${errors[0]?.message ?? parsed.meta.unresolved[0] ?? 'missing root statement'}`
    );
  }
  if (parsed.root.typeName !== 'DesignControls') {
    throw new Error(`Expected DesignControls, received ${parsed.root.typeName}.`);
  }
  const props = parsed.root.props ?? {};
  const rawHeadlines = Array.isArray(props.headlines) ? props.headlines : [];
  const rawPalettes = Array.isArray(props.palettes) ? props.palettes : [];
  const rawLayouts = Array.isArray(props.layouts) ? props.layouts : [];

  const headlines = rawHeadlines
    .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
    .map((h) => h.trim())
    .slice(0, 3);
  if (headlines.length < 3) {
    throw new Error(`Design controls returned ${headlines.length} headlines; expected 3.`);
  }

  const palettes: PaletteOption[] = [];
  for (const token of rawPalettes) {
    if (typeof token !== 'string') continue;
    const parsedPalette = parsePaletteToken(token);
    if (parsedPalette) palettes.push(parsedPalette);
  }
  if (palettes.length < 3) {
    throw new Error('Design controls returned fewer than 3 valid "bg|ink|accent" palettes.');
  }

  const layouts: LayoutOption[] = [];
  for (const token of rawLayouts) {
    if (typeof token !== 'string') continue;
    const layout = normalizeLayoutToken(token);
    if (layout) layouts.push(layout);
  }
  if (layouts.length < 2) {
    throw new Error('Design controls returned fewer than 2 layout variants.');
  }

  return {
    headlines: headlines.slice(0, 3),
    palettes: palettes.slice(0, 3),
    layouts: layouts.slice(0, 2),
  };
}

/**
 * Calls the model AFTER streaming finishes to produce the tappable controls
 * panel as a small OpenUI Lang program.
 */
export async function generateDesignControls(params: {
  prompt: string;
  program: string;
  providerId: ProviderId;
  providerConfig: ProviderConfig;
  signal?: AbortSignal;
}): Promise<DesignControlsSet> {
  const { systemPrompt, userPrompt } = buildDesignControlsRequest({
    prompt: params.prompt,
    program: params.program,
  });
  const response = await requestProviderCompletion({
    providerId: params.providerId,
    providerConfig: params.providerConfig,
    systemPrompt,
    userPrompt,
    signal: params.signal,
    temperature: 0.8,
    maxTokens: 500,
  });
  return parseDesignControls(response);
}

// ---------------------------------------------------------------------------
// Applying control chips as OpenUI Lang code edits
// ---------------------------------------------------------------------------

function findFirstDisplayType(root: ElementNode | null): ElementNode | null {
  return findFirstNodeOfType(root, 'DisplayType');
}

function updateAllDisplayTypeAlign(program: string, align: 'left' | 'center' | 'right'): string {
  const parsed = parseEgakuProgram(program);
  if (!parsed.root) return program;
  const ids: string[] = [];
  const walk = (node: ElementNode) => {
    if (node.typeName === 'DisplayType' && node.statementId) ids.push(node.statementId);
    for (const val of Object.values(node.props ?? {})) {
      if (!val || typeof val !== 'object') continue;
      if (Array.isArray(val)) {
        for (const item of val) {
          if (item && typeof item === 'object' && (item as ElementNode).type === 'element') {
            walk(item as ElementNode);
          }
        }
      } else if ((val as ElementNode).type === 'element') {
        walk(val as ElementNode);
      }
    }
  };
  walk(parsed.root);
  let next = program;
  for (const id of ids) {
    next = updateNodePropInProgram(next, id, 'align', align);
  }
  return next;
}

export function applyHeadlineChoice(program: string, headline: string): string {
  const parsed = parseEgakuProgram(program);
  if (!parsed.root) return program;
  const display = findFirstDisplayType(parsed.root);
  const targetId = display?.statementId ?? display?.componentId;
  if (!targetId) return program;
  return updateNodePropInProgram(program, targetId, 'text', headline);
}

function normalizeHex6(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9A-F]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  return null;
}

function isDarkHex(hex6: string): boolean {
  const r = parseInt(hex6.slice(1, 3), 16);
  const g = parseInt(hex6.slice(3, 5), 16);
  const b = parseInt(hex6.slice(5, 7), 16);
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luma < 128;
}

export function applyPaletteChoice(program: string, palette: PaletteOption): string {
  const parsed = parseEgakuProgram(program);
  if (!parsed.root || parsed.root.typeName !== 'Canvas') return program;

  const oldBg = normalizeHex6(parsed.root.props?.bg);
  const oldInk = normalizeHex6(parsed.root.props?.ink);
  const oldAccent = normalizeHex6(parsed.root.props?.accent);
  const newBg = normalizeHex6(palette.bg) ?? palette.bg.toUpperCase();
  const newInk = normalizeHex6(palette.ink) ?? palette.ink.toUpperCase();
  const newAccent = normalizeHex6(palette.accent) ?? palette.accent.toUpperCase();

  // Build collision-free remap table (old 6-digit hex -> new 6-digit hex).
  // Matches quoted hex colors including optional 2-digit alpha suffixes (e.g. "#11111133").
  const colorMap = new Map<string, string>();
  if (oldBg && oldBg !== newBg) colorMap.set(oldBg, newBg);
  if (oldInk && oldInk !== newInk) colorMap.set(oldInk, newInk);
  if (oldAccent && oldAccent !== newAccent) colorMap.set(oldAccent, newAccent);

  let next = program;
  if (colorMap.size > 0) {
    next = next.replace(/"(#[0-9A-Fa-f]{6})([0-9A-Fa-f]{2})?"/g, (match, hex: string, alpha?: string) => {
      const target = colorMap.get(hex.toUpperCase());
      if (!target) return match;
      return `"${target}${alpha ? alpha.toUpperCase() : ''}"`;
    });
  }

  // Safety guard: if switching to a dark background and hardcoded black/charcoal ink escaped mapping,
  // flip near-black ink literals only when they match the old ink family brightness.
  if (oldBg && !isDarkHex(oldBg) && isDarkHex(newBg) && !isDarkHex(newInk)) {
    next = next.replace(/"(#(?:000000|0A0A0A|0B0B0B|111111|121212|14110F|181818))([0-9A-Fa-f]{2})?"/gi, (match, _hex, alpha?: string) => {
      if (match.toUpperCase().startsWith(`"${newBg}`)) return match;
      return `"${newInk}${alpha ? alpha.toUpperCase() : ''}"`;
    });
  }

  return updateNodePropsInProgram(next, 'root', {
    bg: palette.bg,
    ink: palette.ink,
    accent: palette.accent,
  });
}

export function applyLayoutChoice(program: string, layout: LayoutOption): string {
  const parsed = parseEgakuProgram(program);
  if (!parsed.root) return program;
  let next = program;
  if (layout.kind === 'centered') {
    next = updateAllDisplayTypeAlign(next, 'center');
    next = updateNodePropInProgram(next, 'root', 'padding', 'editorial');
  } else if (layout.kind === 'left-aligned') {
    next = updateAllDisplayTypeAlign(next, 'left');
    next = updateNodePropInProgram(next, 'root', 'padding', 'editorial');
  } else if (layout.kind === 'split-stage') {
    next = updateAllDisplayTypeAlign(next, 'left');
    next = updateNodePropInProgram(next, 'root', 'padding', 'tight');
  } else if (layout.kind === 'full-bleed') {
    next = updateAllDisplayTypeAlign(next, 'center');
    next = updateNodePropInProgram(next, 'root', 'padding', 'none');
  }
  return next;
}
