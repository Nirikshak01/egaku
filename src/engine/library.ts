import { createLibrary, defineComponent } from '@openuidev/lang-core';
import { z } from 'zod';

const FormatEnum = z.enum([
  'poster-2x3',
  'poster-4x5',
  'thumb-16x9',
  'banner-3x1',
  'square-1x1',
  'story-9x16',
  'logo-1x1',
]);

const FontEnum = z.enum([
  'anton',
  'syne',
  'serif',
  'grotesk',
  'mono',
  'jp',
  'bebas',
  'playfair',
  'script',
  'unbounded',
  'dela',
  'oswald',
  'dmserif',
  'bricolage',
]);

const DuotoneEnum = z.enum([
  'none',
  'crimson-noir',
  'cobalt-cream',
  'acid-obsidian',
  'sepia-print',
  'mono-contrast',
  'rose-noir',
  'dither-mono',
  'chromatic',
  'matte-frame',
]);

const HalftoneEnum = z.enum(['none', 'subtle', 'bold']);
const PaddingEnum = z.enum(['none', 'tight', 'editorial']);

// ---------------------------------------------------------------------------
// B. Typography Powerhouse (5)
// ---------------------------------------------------------------------------
export const DisplayType = defineComponent({
  name: 'DisplayType',
  description: 'Hero display typography with editorial fonts, treatments, and blend modes.',
  props: z.object({
    text: z.string(),
    font: FontEnum.optional(),
    size: z.enum(['md', 'lg', 'xl', 'giant']).optional(),
    style: z
      .enum(['solid', 'hollow', 'stretched', 'extrude', 'italic-serif', 'blur-focus', 'slant-kinetic'])
      .optional(),
    color: z.string().optional(),
    blendMode: z.enum(['normal', 'difference', 'multiply', 'overlay']).optional(),
    align: z.enum(['left', 'center', 'right']).optional(),
  }),
  component: () => null,
});

export const VerticalType = defineComponent({
  name: 'VerticalType',
  description: 'Authentic vertical-rl side typography for Japanese/editorial magazine spines.',
  props: z.object({
    text: z.string(),
    font: FontEnum.optional(),
    size: z.enum(['sm', 'md', 'lg', 'xl']).optional(),
    color: z.string().optional(),
    tracking: z.string().optional(),
    position: z.enum(['left', 'right']).optional(),
  }),
  component: () => null,
});

export const EditorialCopy = defineComponent({
  name: 'EditorialCopy',
  description: 'Multi-column editorial body copy, captions, or manifesto pull quote.',
  props: z.object({
    text: z.string(),
    columns: z.number().min(1).max(4).optional(),
    serif: z.boolean().optional(),
    size: z.enum(['xs', 'sm', 'md', 'lg']).optional(),
    color: z.string().optional(),
    uppercase: z.boolean().optional(),
  }),
  component: () => null,
});

export const KineticRepeat = defineComponent({
  name: 'KineticRepeat',
  description: 'Stacked or echoed typographic pattern for rhythmic poster backgrounds.',
  props: z.object({
    text: z.string(),
    count: z.number().min(2).max(16).optional(),
    font: FontEnum.optional(),
    style: z.enum(['outline', 'fade', 'solid']).optional(),
    color: z.string().optional(),
  }),
  component: () => null,
});

export const MetaStrip = defineComponent({
  name: 'MetaStrip',
  description: 'Magazine header/footer metadata bar with left, center, and right slots.',
  props: z.object({
    left: z.string().optional(),
    center: z.string().optional(),
    right: z.string().optional(),
    borderTop: z.boolean().optional(),
    borderBottom: z.boolean().optional(),
    color: z.string().optional(),
  }),
  component: () => null,
});

// ---------------------------------------------------------------------------
// C. Visuals, Media & Vector Marks (5)
// ---------------------------------------------------------------------------
export const PhotoFrame = defineComponent({
  name: 'PhotoFrame',
  description: 'Smart image frame supporting URLs, query:<keywords>, duotone SVG filters, clip shapes, cutouts, gradient scrims, vignette, and CSS blend modes.',
  props: z.object({
    src: z.string(),
    fit: z.enum(['cover', 'contain']).optional(),
    duotone: DuotoneEnum.optional(),
    clipShape: z.enum(['rect', 'arch', 'circle', 'pill', 'diagonal', 'torn']).optional(),
    contrast: z.number().min(0.5).max(2.5).optional(),
    overlayText: z.string().optional(),
    focalX: z.number().min(0).max(100).optional(),
    focalY: z.number().min(0).max(100).optional(),
    zoom: z.number().min(1).max(4).optional(),
    cutout: z.boolean().optional(),
    scrim: z
      .enum(['none', 'bottom', 'top', 'radial', 'left', 'right', 'duotone-fade'])
      .optional(),
    scrimOpacity: z.number().min(0).max(1).optional(),
    vignette: z.number().min(0).max(1).optional(),
    blendMode: z
      .enum([
        'normal',
        'multiply',
        'screen',
        'overlay',
        'lighten',
        'darken',
        'soft-light',
        'difference',
      ])
      .optional(),
  }),
  component: () => null,
});

export const IconMark = defineComponent({
  name: 'IconMark',
  description: 'Crisp Iconify vector symbol with optional geometric enclosure.',
  props: z.object({
    icon: z.string(),
    size: z.enum(['sm', 'md', 'lg', 'xl']).optional(),
    color: z.string().optional(),
    bg: z.string().optional(),
    shape: z.enum(['none', 'circle', 'square']).optional(),
  }),
  component: () => null,
});

export const GeoShape = defineComponent({
  name: 'GeoShape',
  description: 'Swiss & Bauhaus geometric primitive (circle, starburst, ring, grid-mesh, checker, pill, sunburst).',
  props: z.object({
    shape: z.enum(['circle', 'starburst', 'ring', 'grid-mesh', 'checker', 'pill', 'sunburst']),
    color: z.string().optional(),
    secondaryColor: z.string().optional(),
    opacity: z.number().min(0).max(1).optional(),
    blendMode: z.enum(['normal', 'multiply', 'difference', 'overlay', 'screen']).optional(),
  }),
  component: () => null,
});

export const BarcodeTag = defineComponent({
  name: 'BarcodeTag',
  description: 'Precision SVG barcode with monospace serial label.',
  props: z.object({
    code: z.string(),
    label: z.string().optional(),
    color: z.string().optional(),
    orientation: z.enum(['horizontal', 'vertical']).optional(),
  }),
  component: () => null,
});

export const StickerBadge = defineComponent({
  name: 'StickerBadge',
  description: 'Promotional/issue sticker badge (starburst, pill, stamp, tape, rating-box, hazard).',
  props: z.object({
    text: z.string(),
    subtext: z.string().optional(),
    shape: z.enum(['starburst', 'pill', 'stamp', 'tape', 'rating-box', 'hazard']).optional(),
    bg: z.string().optional(),
    color: z.string().optional(),
    rotate: z.number().min(-45).max(45).optional(),
  }),
  component: () => null,
});

export const ArcText = defineComponent({
  name: 'ArcText',
  description: 'True SVG textPath curved or circular ring typography for kinetic posters and brand stamps.',
  props: z.object({
    text: z.string(),
    shape: z.enum(['circle', 'arch-top', 'arch-bottom']).optional(),
    font: FontEnum.optional(),
    size: z.enum(['sm', 'md', 'lg', 'xl']).optional(),
    color: z.string().optional(),
    letterSpacing: z.string().optional(),
    rotate: z.number().min(-360).max(360).optional(),
  }),
  component: () => null,
});

export const SpecTable = defineComponent({
  name: 'SpecTable',
  description: 'Structured key-value / numbered rows for JP magazine infoboxes, vinyl tracklists, streetwear specs, and A24 billing credits. Use "KEY | VALUE" inside rows.',
  props: z.object({
    rows: z.array(z.string()),
    variant: z.enum(['index', 'specs', 'credits', 'tracklist']).optional(),
    columns: z.number().min(1).max(3).optional(),
    dividerColor: z.string().optional(),
    color: z.string().optional(),
  }),
  component: () => null,
});

export const AuraMesh = defineComponent({
  name: 'AuraMesh',
  description: 'Multi-orb soft ambient radial/aurora glow background layer for glassmorphism and vinyl covers.',
  props: z.object({
    colors: z.array(z.string()).optional(),
    style: z.enum(['orbs', 'aurora', 'radial', 'spotlight']).optional(),
    intensity: z.number().min(0).max(1).optional(),
    blur: z.number().min(0).max(160).optional(),
  }),
  component: () => null,
});

// ---------------------------------------------------------------------------
// D. Craft Accents & Logos (3)
// ---------------------------------------------------------------------------
export const RoughMark = defineComponent({
  name: 'RoughMark',
  description: 'Hand-drawn roughjs SVG editorial annotation (circle, underline, arrow, box, cross).',
  props: z.object({
    kind: z.enum(['circle', 'underline', 'arrow', 'box', 'cross']),
    color: z.string().optional(),
    strokeWidth: z.number().min(1).max(8).optional(),
  }),
  component: () => null,
});

export const CropMarks = defineComponent({
  name: 'CropMarks',
  description: 'Print registration marks, blueprint grid ticks, and CMYK swatch bar.',
  props: z.object({
    style: z.enum(['corners', 'cmyk', 'blueprint']).optional(),
    color: z.string().optional(),
  }),
  component: () => null,
});

export const TextureOverlay = defineComponent({
  name: 'TextureOverlay',
  description:
    'Full-bleed analog print and film texture overlay (paper-fold, grunge, dust, halftone-dots, scanlines, photocopy, riso-speckle) with blend mode and opacity.',
  props: z.object({
    kind: z.enum([
      'paper-fold',
      'grunge',
      'dust',
      'halftone-dots',
      'scanlines',
      'photocopy',
      'riso-speckle',
    ]),
    opacity: z.number().min(0).max(1).optional(),
    color: z.string().optional(),
    blendMode: z
      .enum(['multiply', 'screen', 'overlay', 'soft-light', 'darken', 'lighten'])
      .optional(),
  }),
  component: () => null,
});

export const TapeStrip = defineComponent({
  name: 'TapeStrip',
  description:
    'Torn translucent masking, scotch, washi, duct, or hazard tape strip used to pin photos, Polaroids, and zine collages.',
  props: z.object({
    style: z.enum(['masking', 'scotch', 'washi', 'duct', 'hazard']).optional(),
    color: z.string().optional(),
    rotate: z.number().min(-45).max(45).optional(),
    width: z.enum(['sm', 'md', 'lg', 'full']).optional(),
    label: z.string().optional(),
  }),
  component: () => null,
});

export const CrosshairHUD = defineComponent({
  name: 'CrosshairHUD',
  description:
    'Anime/editorial camera viewfinder, targeting reticle, box bracket, or dot-grid HUD overlay with optional frame labels.',
  props: z.object({
    variant: z.enum(['box', 'crosshair', 'viewfinder', 'grid-dots']).optional(),
    color: z.string().optional(),
    label: z.string().optional(),
    sublabel: z.string().optional(),
    strokeWidth: z.number().min(1).max(6).optional(),
  }),
  component: () => null,
});

export const MarqueeBand = defineComponent({
  name: 'MarqueeBand',
  description:
    'Full-width repeating ticker/ribbon banner for kinetic street, music, drop, and exhibition posters.',
  props: z.object({
    text: z.string(),
    font: FontEnum.optional(),
    bg: z.string().optional(),
    color: z.string().optional(),
    separator: z.string().optional(),
    rotate: z.number().min(-25).max(25).optional(),
    size: z.enum(['sm', 'md', 'lg']).optional(),
  }),
  component: () => null,
});

export const PolaroidCard = defineComponent({
  name: 'PolaroidCard',
  description:
    'Authentic instant-film Polaroid photo card with thick bottom caption margin, optional tilt, duotone treatment, and handwritten/mono caption.',
  props: z.object({
    src: z.string(),
    caption: z.string().optional(),
    subcaption: z.string().optional(),
    frameColor: z.string().optional(),
    inkColor: z.string().optional(),
    rotate: z.number().min(-30).max(30).optional(),
    duotone: DuotoneEnum.optional(),
    aspect: z.enum(['square', 'portrait', 'landscape']).optional(),
  }),
  component: () => null,
});

export const LogoLockup = defineComponent({
  name: 'LogoLockup',
  description: 'Precision brand mark composer combining Iconify vector mark, wordmark, and tagline.',
  props: z.object({
    icon: z.string(),
    wordmark: z.string(),
    tagline: z.string().optional(),
    layout: z.enum(['stacked', 'horizontal', 'monogram']).optional(),
    font: FontEnum.optional(),
    color: z.string().optional(),
    accent: z.string().optional(),
  }),
  component: () => null,
});

// Recursive child ref covering all graphic components (containers + leaves + Adjust)
const AnyGraphicRef: z.ZodType<unknown> = z.lazy(() =>
  z.union([
    Adjust.ref,
    EditorialGrid.ref,
    SplitPanels.ref,
    LayeredStage.ref,
    BentoPoster.ref,
    GlassCard.ref,
    DisplayType.ref,
    VerticalType.ref,
    EditorialCopy.ref,
    KineticRepeat.ref,
    MetaStrip.ref,
    ArcText.ref,
    SpecTable.ref,
    PhotoFrame.ref,
    IconMark.ref,
    GeoShape.ref,
    AuraMesh.ref,
    BarcodeTag.ref,
    StickerBadge.ref,
    RoughMark.ref,
    CropMarks.ref,
    TextureOverlay.ref,
    TapeStrip.ref,
    CrosshairHUD.ref,
    MarqueeBand.ref,
    PolaroidCard.ref,
    LogoLockup.ref,
  ])
);

// ---------------------------------------------------------------------------
// A. Canvas, Layout & Transform Containers (6)
// ---------------------------------------------------------------------------
export const Adjust = defineComponent({
  name: 'Adjust',
  description:
    'Manual transform wrapper adjusting a node in-place without reflowing neighbors. dx/dy are % of canvas width/height.',
  props: z.object({
    child: AnyGraphicRef,
    dx: z.number().optional(),
    dy: z.number().optional(),
    scaleX: z.number().min(0.1).max(10).optional(),
    scaleY: z.number().min(0.1).max(10).optional(),
    rotate: z.number().min(-360).max(360).optional(),
    z: z.number().optional(),
    hidden: z.boolean().optional(),
  }),
  component: () => null,
});

export const EditorialGrid = defineComponent({
  name: 'EditorialGrid',
  description: 'Swiss/Magazine CSS Grid with optional hairline dividers.',
  props: z.object({
    columns: z.number().min(1).max(12),
    rows: z.number().min(1).max(12).optional(),
    gap: z.union([z.enum(['none', 'tight', 'normal', 'wide']), z.number(), z.string()]).optional(),
    dividerColor: z.string().optional(),
    children: z.array(AnyGraphicRef),
  }),
  component: () => null,
});

export const SplitPanels = defineComponent({
  name: 'SplitPanels',
  description: 'Multi-pane window/car/anime slice container with optional single-image slicing and skew.',
  props: z.object({
    slices: z.number().min(2).max(6),
    direction: z.enum(['vertical', 'horizontal']).optional(),
    gap: z.number().min(0).max(10).optional(),
    imageUrl: z.string().optional(),
    duotone: DuotoneEnum.optional(),
    skew: z.number().min(-25).max(25).optional(),
    children: z.array(AnyGraphicRef).optional(),
  }),
  component: () => null,
});

export const LayeredStage = defineComponent({
  name: 'LayeredStage',
  description: '3-layer Z-index depth composer for Text-Behind-Subject poster compositions.',
  props: z.object({
    backLayer: z.union([AnyGraphicRef, z.array(AnyGraphicRef)]),
    subjectLayer: z.union([AnyGraphicRef, z.array(AnyGraphicRef)]),
    frontLayer: z.union([AnyGraphicRef, z.array(AnyGraphicRef)]).optional(),
  }),
  component: () => null,
});

export const BentoPoster = defineComponent({
  name: 'BentoPoster',
  description: 'Modular editorial/hardware card grid with precision borders and radii.',
  props: z.object({
    columns: z.number().min(1).max(6).optional(),
    gap: z.number().min(0).max(8).optional(),
    radius: z.number().min(0).max(12).optional(),
    borderColor: z.string().optional(),
    children: z.array(AnyGraphicRef),
  }),
  component: () => null,
});

export const GlassCard = defineComponent({
  name: 'GlassCard',
  description: 'Frosted acrylic glassmorphism panel with backdrop blur, opacity, tint, specular 1px border, and inner children.',
  props: z.object({
    blur: z.number().min(0).max(48).optional(),
    opacity: z.number().min(0).max(1).optional(),
    tint: z.string().optional(),
    borderOpacity: z.number().min(0).max(1).optional(),
    radius: z.number().min(0).max(12).optional(),
    padding: PaddingEnum.optional(),
    children: z.array(AnyGraphicRef),
  }),
  component: () => null,
});

export const Canvas = defineComponent({
  name: 'Canvas',
  description: 'Root artboard with fixed logical stage sizing, print grain, and halftone screens.',
  props: z.object({
    format: FormatEnum,
    bg: z.string().optional(),
    ink: z.string().optional(),
    accent: z.string().optional(),
    grain: z.number().min(0).max(1).optional(),
    halftone: HalftoneEnum.optional(),
    padding: PaddingEnum.optional(),
    children: z.array(AnyGraphicRef),
  }),
  component: () => null,
});

export const EGAKU_COMPONENTS = [
  Canvas,
  Adjust,
  EditorialGrid,
  SplitPanels,
  LayeredStage,
  BentoPoster,
  GlassCard,
  DisplayType,
  VerticalType,
  EditorialCopy,
  KineticRepeat,
  MetaStrip,
  ArcText,
  SpecTable,
  PhotoFrame,
  IconMark,
  GeoShape,
  AuraMesh,
  BarcodeTag,
  StickerBadge,
  RoughMark,
  CropMarks,
  TextureOverlay,
  TapeStrip,
  CrosshairHUD,
  MarqueeBand,
  PolaroidCard,
  LogoLockup,
] as const;

export const egakuLibrary = createLibrary({
  id: 'egaku-v2-graphics',
  root: 'Canvas',
  components: [...EGAKU_COMPONENTS],
  componentGroups: [
    {
      name: 'Canvas & Layout Containers',
      components: ['Canvas', 'Adjust', 'EditorialGrid', 'SplitPanels', 'LayeredStage', 'BentoPoster', 'GlassCard'],
    },
    {
      name: 'Typography Powerhouse',
      components: ['DisplayType', 'VerticalType', 'EditorialCopy', 'KineticRepeat', 'MetaStrip', 'ArcText', 'MarqueeBand', 'SpecTable'],
    },
    {
      name: 'Visuals, Media & Vector Marks',
      components: ['PhotoFrame', 'PolaroidCard', 'IconMark', 'GeoShape', 'AuraMesh', 'BarcodeTag', 'StickerBadge'],
    },
    {
      name: 'Craft Accents & Logos',
      components: ['RoughMark', 'CropMarks', 'TextureOverlay', 'TapeStrip', 'CrosshairHUD', 'LogoLockup'],
    },
  ],
});
