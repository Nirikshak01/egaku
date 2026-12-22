import { egakuLibrary } from './library';

export type SchemaFieldKind =
  | 'string'
  | 'text'
  | 'color'
  | 'enum'
  | 'number'
  | 'boolean'
  | 'union';

export interface SchemaFieldOption {
  value: string;
  label: string;
}

export interface SchemaField {
  name: string;
  label: string;
  kind: SchemaFieldKind;
  required: boolean;
  options?: SchemaFieldOption[];
  min?: number;
  max?: number;
  step?: number;
  integer?: boolean;
  allowNumber?: boolean;
}

const COLOR_FIELD_NAMES = new Set([
  'bg',
  'ink',
  'accent',
  'color',
  'secondaryColor',
  'dividerColor',
  'borderColor',
  'tint',
]);

const TEXTAREA_FIELD_NAMES = new Set(['text', 'overlayText']);

const INTEGER_FIELD_NAMES = new Set(['columns', 'rows', 'count', 'slices', 'z']);

const LABEL_OVERRIDES: Record<string, string> = {
  bg: 'Background',
  ink: 'Ink',
  src: 'Image source',
  imageUrl: 'Image URL',
  duotone: 'Duotone',
  clipShape: 'Clip shape',
  blendMode: 'Blend mode',
  focalX: 'Focal X (%)',
  focalY: 'Focal Y (%)',
  borderTop: 'Top border',
  borderBottom: 'Bottom border',
  dividerColor: 'Divider color',
  borderColor: 'Border color',
  secondaryColor: 'Secondary color',
  strokeWidth: 'Stroke width',
  overlayText: 'Overlay text',
  uppercase: 'Uppercase',
  letterSpacing: 'Letter spacing',
  subtext: 'Subtext',
  wordmark: 'Wordmark',
  tagline: 'Tagline',
  layout: 'Layout',
  columns: 'Columns',
  rows: 'Rows',
  gap: 'Gap',
  radius: 'Radius',
  grain: 'Film grain',
  halftone: 'Halftone',
  padding: 'Padding',
  format: 'Format',
  contrast: 'Contrast',
  zoom: 'Zoom',
  dx: 'Offset X (%)',
  dy: 'Offset Y (%)',
  scaleX: 'Scale X',
  scaleY: 'Scale Y',
  rotate: 'Rotation (deg)',
  tint: 'Glass tint',
  blur: 'Blur (px)',
  opacity: 'Opacity',
  borderOpacity: 'Border opacity',
  intensity: 'Glow intensity',
  variant: 'Variant',
};

function labelFor(name: string): string {
  if (LABEL_OVERRIDES[name]) return LABEL_OVERRIDES[name];
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase());
}

function prettyOptionLabel(value: string): string {
  return value
    .replace(/[-_]/g, ' ')
    .replace(/^./, (c) => c.toUpperCase());
}

type ZodDef = Record<string, unknown> & {
  type?: string;
  innerType?: { _zod?: { def?: ZodDef } };
  entries?: Record<string, string>;
  checks?: Array<{ _zod?: { def?: Record<string, unknown> } }>;
  options?: Array<{ _zod?: { def?: ZodDef } }>;
};

function unwrapOptional(def: ZodDef): { def: ZodDef; required: boolean } {
  if (def.type === 'optional') {
    const inner = def.innerType?._zod?.def;
    if (inner) return { def: inner, required: false };
  }
  return { def, required: true };
}

function readNumberBounds(def: ZodDef): { min?: number; max?: number } {
  let min: number | undefined;
  let max: number | undefined;
  for (const check of def.checks ?? []) {
    const c = check._zod?.def;
    if (!c) continue;
    const checkName = String(c.check ?? '');
    const value = Number(c.value ?? c.minimum ?? c.maximum);
    if (!Number.isFinite(value)) continue;
    if (checkName.includes('greater') || checkName.includes('min')) {
      min = min === undefined ? value : Math.max(min, value);
    }
    if (checkName.includes('less') || checkName.includes('max')) {
      max = max === undefined ? value : Math.min(max, value);
    }
  }
  return { min, max };
}

function fieldFromDef(name: string, rawDef: ZodDef): SchemaField | null {
  const { def, required } = unwrapOptional(rawDef);
  const type = def.type;

  if (type === 'string') {
    const kind = COLOR_FIELD_NAMES.has(name)
      ? 'color'
      : TEXTAREA_FIELD_NAMES.has(name)
      ? 'text'
      : 'string';
    return { name, label: labelFor(name), kind, required };
  }

  if (type === 'boolean') {
    return { name, label: labelFor(name), kind: 'boolean', required };
  }

  if (type === 'number') {
    const { min, max } = readNumberBounds(def);
    const integer = INTEGER_FIELD_NAMES.has(name);
    return {
      name,
      label: labelFor(name),
      kind: 'number',
      required,
      min,
      max,
      integer,
      step: integer ? 1 : max !== undefined && max - (min ?? 0) <= 2 ? 0.01 : 0.1,
    };
  }

  if (type === 'enum') {
    const entries = def.entries ?? {};
    const options = Object.values(entries).map((value) => ({
      value: String(value),
      label:
        name === 'format'
          ? String(value)
              .replace('poster-', 'Poster ')
              .replace('thumb-', 'Thumbnail ')
              .replace('banner-', 'Banner ')
              .replace('square-', 'Square ')
              .replace('story-', 'Story ')
              .replace('logo-', 'Logo ')
              .replace('x', ':')
          : prettyOptionLabel(String(value)),
    }));
    return { name, label: labelFor(name), kind: 'enum', required, options };
  }

  if (type === 'union') {
    const optionDefs = (def.options ?? [])
      .map((o) => o._zod?.def)
      .filter((d): d is ZodDef => Boolean(d));
    const enumDef = optionDefs.find((d) => d.type === 'enum');
    const numberDef = optionDefs.find((d) => d.type === 'number');
    if (enumDef) {
      const entries = enumDef.entries ?? {};
      const options = Object.values(entries).map((value) => ({
        value: String(value),
        label: prettyOptionLabel(String(value)),
      }));
      const bounds = numberDef ? readNumberBounds(numberDef) : {};
      return {
        name,
        label: labelFor(name),
        kind: 'union',
        required,
        options,
        allowNumber: Boolean(numberDef),
        min: bounds.min,
        max: bounds.max,
        step: 0.5,
      };
    }
    return null;
  }

  // Arrays, element refs, objects, lazy schemas are managed structurally (Layers panel).
  return null;
}

const fieldsCache = new Map<string, SchemaField[]>();

export function getComponentFields(componentName: string): SchemaField[] {
  const cached = fieldsCache.get(componentName);
  if (cached) return cached;
  const def = egakuLibrary.components[componentName];
  if (!def) return [];
  const shape = (def.props as unknown as { shape?: Record<string, unknown> }).shape;
  if (!shape) return [];
  const fields: SchemaField[] = [];
  for (const [name, rawSchema] of Object.entries(shape)) {
    const rawDef = (rawSchema as { _zod?: { def?: ZodDef } })?._zod?.def;
    if (!rawDef) continue;
    const field = fieldFromDef(name, rawDef);
    if (field) fields.push(field);
  }
  fieldsCache.set(componentName, fields);
  return fields;
}

export const ADJUST_FIELDS: SchemaField[] = [
  { name: 'dx', label: 'Offset X (%)', kind: 'number', required: false, step: 0.1 },
  { name: 'dy', label: 'Offset Y (%)', kind: 'number', required: false, step: 0.1 },
  { name: 'scaleX', label: 'Scale X', kind: 'number', required: false, min: 0.1, max: 10, step: 0.01 },
  { name: 'scaleY', label: 'Scale Y', kind: 'number', required: false, min: 0.1, max: 10, step: 0.01 },
  { name: 'rotate', label: 'Rotation (deg)', kind: 'number', required: false, min: -360, max: 360, step: 1 },
  { name: 'z', label: 'Layer Z', kind: 'number', required: false, step: 1 },
  { name: 'hidden', label: 'Hidden', kind: 'boolean', required: false },
];

export const COMPONENT_LABELS: Record<string, string> = {
  Canvas: 'Canvas',
  Adjust: 'Adjust transform',
  EditorialGrid: 'Editorial grid',
  SplitPanels: 'Split panels',
  LayeredStage: 'Layered stage',
  BentoPoster: 'Bento poster',
  GlassCard: 'Glass card',
  DisplayType: 'Display type',
  VerticalType: 'Vertical type',
  EditorialCopy: 'Editorial copy',
  KineticRepeat: 'Kinetic repeat',
  MetaStrip: 'Meta strip',
  ArcText: 'Arc text',
  SpecTable: 'Spec table',
  PhotoFrame: 'Photo frame',
  IconMark: 'Icon mark',
  GeoShape: 'Geo shape',
  AuraMesh: 'Aura mesh',
  BarcodeTag: 'Barcode tag',
  StickerBadge: 'Sticker badge',
  RoughMark: 'Rough mark',
  CropMarks: 'Crop marks',
  TextureOverlay: 'Texture overlay',
  TapeStrip: 'Tape strip',
  CrosshairHUD: 'Crosshair HUD',
  MarqueeBand: 'Marquee band',
  PolaroidCard: 'Polaroid card',
  LogoLockup: 'Logo lockup',
};

export const ADDABLE_BLOCK_LABELS: Array<{ name: string; label: string; group: string }> = [
  { name: 'DisplayType', label: 'Display type', group: 'Typography' },
  { name: 'VerticalType', label: 'Vertical type', group: 'Typography' },
  { name: 'EditorialCopy', label: 'Editorial copy', group: 'Typography' },
  { name: 'KineticRepeat', label: 'Kinetic repeat', group: 'Typography' },
  { name: 'MetaStrip', label: 'Meta strip', group: 'Typography' },
  { name: 'ArcText', label: 'Arc text', group: 'Typography' },
  { name: 'MarqueeBand', label: 'Marquee band', group: 'Typography' },
  { name: 'SpecTable', label: 'Spec table', group: 'Typography' },
  { name: 'PhotoFrame', label: 'Photo frame', group: 'Visuals' },
  { name: 'PolaroidCard', label: 'Polaroid card', group: 'Visuals' },
  { name: 'IconMark', label: 'Icon mark', group: 'Visuals' },
  { name: 'GeoShape', label: 'Geo shape', group: 'Visuals' },
  { name: 'AuraMesh', label: 'Aura mesh', group: 'Visuals' },
  { name: 'BarcodeTag', label: 'Barcode tag', group: 'Visuals' },
  { name: 'StickerBadge', label: 'Sticker badge', group: 'Visuals' },
  { name: 'RoughMark', label: 'Rough mark', group: 'Craft' },
  { name: 'CropMarks', label: 'Crop marks', group: 'Craft' },
  { name: 'TextureOverlay', label: 'Texture overlay', group: 'Craft' },
  { name: 'TapeStrip', label: 'Tape strip', group: 'Craft' },
  { name: 'CrosshairHUD', label: 'Crosshair HUD', group: 'Craft' },
  { name: 'LogoLockup', label: 'Logo lockup', group: 'Craft' },
  { name: 'EditorialGrid', label: 'Editorial grid', group: 'Layout' },
  { name: 'SplitPanels', label: 'Split panels', group: 'Layout' },
  { name: 'LayeredStage', label: 'Layered stage', group: 'Layout' },
  { name: 'BentoPoster', label: 'Bento poster', group: 'Layout' },
  { name: 'GlassCard', label: 'Glass card', group: 'Layout' },
  { name: 'Adjust', label: 'Adjusted title', group: 'Layout' },
];
