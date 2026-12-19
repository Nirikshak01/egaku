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

export function applyPaletteChoice(program: string, palette: PaletteOption): string {
  const parsed = parseEgakuProgram(program);
  if (!parsed.root || parsed.root.typeName !== 'Canvas') return program;
  return updateNodePropsInProgram(program, 'root', {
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
