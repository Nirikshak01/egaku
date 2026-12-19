import type { CanvasFormat, EgakuFont } from '../engine/types';

export interface StructuralBlueprint {
  id: string;
  name: string;
  category:
    | 'cinema'
    | 'anime'
    | 'streetwear'
    | 'kinetic'
    | 'editorial'
    | 'vinyl'
    | 'glass'
    | 'product'
    | 'banner'
    | 'brand';
  formats: CanvasFormat[];
  keywords: string[];
  skeletonZones: string;
  recommendedComponents: string[];
  fontPairings: [EgakuFont, EgakuFont, EgakuFont?];
  fxSuggestion: string;
}

/**
 * 10 conceptual structural layout blueprints (NO copyable preset code!).
 * Fresh generation uses these zone formulas so the AI composes an original
 * layout from scratch instead of cloning an existing template.
 */
export const STRUCTURAL_BLUEPRINTS: StructuralBlueprint[] = [
  {
    id: 'center-monolith-matte',
    name: 'Center Monolith + Matte Frame',
    category: 'cinema',
    formats: ['poster-2x3', 'poster-4x5'],
    keywords: ['a24', 'movie', 'film', 'cinema', 'indie', 'drama', 'horror', 'festival', 'billing', 'credits', 'aftersun', 'lighthouse'],
    skeletonZones:
      'Top: quiet MetaStrip or hairline rule → Center (65% height): PhotoFrame with "matte-frame" or "dither-mono" holding solitary subject with ample quiet space → Lower zone: tall condensed DisplayType title (bebas/playfair) → Bottom: centered SpecTable("credits") billing block.',
    recommendedComponents: ['MetaStrip', 'PhotoFrame', 'DisplayType', 'SpecTable', 'CropMarks'],
    fontPairings: ['bebas', 'playfair', 'mono'],
    fxSuggestion: 'matte-frame or dither-mono on PhotoFrame; subtle 0.25 film grain.',
  },
  {
    id: 'asymmetric-split-65-35',
    name: 'Asymmetric 65/35 Split',
    category: 'editorial',
    formats: ['poster-2x3', 'poster-4x5', 'thumb-16x9'],
    keywords: ['editorial', 'swiss', 'bauhaus', 'magazine', 'exhibition', 'architecture', 'museum', 'design', 'grid'],
    skeletonZones:
      'Header: CropMarks + MetaStrip → Hero DisplayType spanning top → Body: 2-column or 3-column EditorialGrid pairing dominant visual/PhotoFrame (65%) against structured SpecTable/EditorialCopy/GeoShape (35%) → Footer: BarcodeTag + MetaStrip.',
    recommendedComponents: ['CropMarks', 'MetaStrip', 'DisplayType', 'EditorialGrid', 'PhotoFrame', 'SpecTable', 'GeoShape'],
    fontPairings: ['anton', 'playfair', 'mono'],
    fxSuggestion: 'Crisp hairline dividers matching ink at ~20% alpha; disciplined 60/30/10 color balance.',
  },
  {
    id: 'jp-magazine-infobox',
    name: 'JP Magazine Infobox Grid',
    category: 'editorial',
    formats: ['poster-2x3', 'poster-4x5'],
    keywords: ['japanese', 'japan', 'kyoto', 'tokyo', 'travel', 'zine', 'infobox', 'issue', 'magazine', 'archive', 'guide'],
    skeletonZones:
      'Top masthead with bilingual/kana MetaStrip → Asymmetric BentoPoster or multi-cell EditorialGrid combining vertical Japanese spine (VerticalType), primary PhotoFrame plate, numbered SpecTable("index") infobox, and compact EditorialCopy caption.',
    recommendedComponents: ['MetaStrip', 'EditorialGrid', 'BentoPoster', 'VerticalType', 'PhotoFrame', 'SpecTable', 'StickerBadge'],
    fontPairings: ['syne', 'jp', 'mono'],
    fxSuggestion: 'Paper-tone canvas with subtle halftone and crisp boxed cells.',
  },
  {
    id: 'layered-depth-cutout',
    name: 'Layered Depth Cutout',
    category: 'anime',
    formats: ['poster-2x3', 'poster-4x5', 'story-9x16'],
    keywords: ['anime', 'manga', 'character', 'hero', 'depth', 'behind', 'cutout', 'crimson', 'shonen', 'mecha', 'cyberpunk', 'noir'],
    skeletonZones:
      'Full-bleed LayeredStage: backLayer = giant DisplayType or KineticRepeat rhythm band → subjectLayer = PhotoFrame (high-contrast duotone or cutout) → frontLayer = crisp accent VerticalType, StickerBadge stamp, or italic serif/script overlay.',
    recommendedComponents: ['LayeredStage', 'KineticRepeat', 'PhotoFrame', 'DisplayType', 'VerticalType', 'StickerBadge', 'CropMarks'],
    fontPairings: ['anton', 'jp', 'mono'],
    fxSuggestion: 'crimson-noir or chromatic on PhotoFrame; slant-kinetic on secondary DisplayType.',
  },
  {
    id: 'streetwear-drop-collage',
    name: 'Streetwear Drop Collage',
    category: 'streetwear',
    formats: ['poster-4x5', 'poster-2x3', 'story-9x16'],
    keywords: ['streetwear', 'drop', 'hoodie', 'sneaker', 'fashion', 'lookbook', 'sports', 'nike', 'apparel', 'merch', 'r-rated', 'skate'],
    skeletonZones:
      'Top hazard tape or MetaStrip alert → Giant compressed DisplayType ("bebas"/"anton") layered with handwritten Script accent → Multi-panel SplitPanels or BentoPoster photo strip → Rating-box StickerBadge ("R") + SpecTable("specs") sizing/drop details + BarcodeTag.',
    recommendedComponents: ['StickerBadge', 'DisplayType', 'SplitPanels', 'PhotoFrame', 'SpecTable', 'BarcodeTag', 'RoughMark'],
    fontPairings: ['bebas', 'script', 'mono'],
    fxSuggestion: 'Use rating-box or hazard StickerBadge; dither-mono or mono-contrast PhotoFrame.',
  },
  {
    id: 'kinetic-type-collage',
    name: 'Kinetic Type Collage',
    category: 'kinetic',
    formats: ['poster-2x3', 'story-9x16', 'square-1x1'],
    keywords: ['kinetic', 'typography', 'type', 'brutalist', 'warp', 'blur', 'motion', 'poster', 'event', 'manifesto', 'club', 'rave', 'radial'],
    skeletonZones:
      'Type IS the hero (zero photo required unless requested): combine ArcText ring/arch mark + KineticRepeat diagonal/stacked echo + DisplayType with "blur-focus" or "slant-kinetic" treatment + high-contrast GeoShape counterweight + minimal MetaStrip footer.',
    recommendedComponents: ['ArcText', 'KineticRepeat', 'DisplayType', 'GeoShape', 'MetaStrip', 'SpecTable'],
    fontPairings: ['unbounded', 'anton', 'mono'],
    fxSuggestion: 'Mix hollow/solid/blur-focus/slant-kinetic styles with 1 bold neon/vermilion accent.',
  },
  {
    id: 'vinyl-sleeve-obi',
    name: 'Vinyl Sleeve + Obi Strip',
    category: 'vinyl',
    formats: ['square-1x1', 'poster-4x5'],
    keywords: ['vinyl', 'album', 'music', 'record', 'lp', 'cover', 'tracklist', 'ep', 'single', 'gig', 'concert', 'tour', 'dj', 'audio', 'obi'],
    skeletonZones:
      'Side Obi strip (VerticalType or narrow column with catalog SpecTable) paired beside LayeredStage sleeve art (AuraMesh ambient glow or duotone PhotoFrame + ArcText seal) → bold Unbounded/Syne title → crisp bottom SpecTable("tracklist") or tour date grid.',
    recommendedComponents: ['EditorialGrid', 'LayeredStage', 'AuraMesh', 'PhotoFrame', 'ArcText', 'VerticalType', 'SpecTable', 'BarcodeTag'],
    fontPairings: ['unbounded', 'playfair', 'mono'],
    fxSuggestion: 'chromatic or dither-mono on album plate; spotlight AuraMesh behind record graphic.',
  },
  {
    id: 'frosted-glass-aura',
    name: 'Frosted Glass over Aura',
    category: 'glass',
    formats: ['poster-4x5', 'story-9x16', 'square-1x1'],
    keywords: ['glass', 'glassmorphism', 'frosted', 'acrylic', 'aura', 'gradient', 'glow', 'ios', 'ui', 'ethereal', 'ambient', 'dreamy'],
    skeletonZones:
      'Full-bleed LayeredStage: backLayer = rich multi-orb AuraMesh (or vibrant PhotoFrame) → frontLayer = 1 or 2 translucent GlassCard acrylic containers housing crisp DisplayType ("unbounded" + "script" accent), SpecTable metadata, and IconMark.',
    recommendedComponents: ['LayeredStage', 'AuraMesh', 'GlassCard', 'DisplayType', 'SpecTable', 'IconMark', 'MetaStrip'],
    fontPairings: ['unbounded', 'script', 'mono'],
    fxSuggestion: 'High blur (18–28px) and subtle specular borderOpacity (0.3–0.45) on GlassCard.',
  },
  {
    id: 'product-spec-showcase',
    name: 'Product / Spec Showcase',
    category: 'product',
    formats: ['poster-4x5', 'poster-2x3', 'square-1x1'],
    keywords: ['product', 'car', 'auto', 'automotive', 'hardware', 'synth', 'perfume', 'coffee', 'matcha', 'food', 'cafe', 'restaurant', 'promo', 'ad', 'launch'],
    skeletonZones:
      'Clean top label bar → Strong focal product PhotoFrame (or SplitPanels sliced automotive shot) → Promotional starburst/pill StickerBadge or RoughMark callout → BentoPoster/SpecTable technical or menu rows → BarcodeTag serial.',
    recommendedComponents: ['MetaStrip', 'DisplayType', 'PhotoFrame', 'SplitPanels', 'SpecTable', 'StickerBadge', 'BarcodeTag', 'RoughMark'],
    fontPairings: ['grotesk', 'playfair', 'mono'],
    fxSuggestion: 'Use arch/diagonal clipShape for food/lifestyle or mono-contrast/blueprint for hardware.',
  },
  {
    id: 'high-ctr-banner-brand',
    name: 'Wide Banner / Brand Sheet',
    category: 'banner',
    formats: ['thumb-16x9', 'banner-3x1', 'logo-1x1'],
    keywords: ['youtube', 'thumbnail', 'banner', 'header', 'twitter', 'podcast', 'saas', 'dev', 'changelog', 'logo', 'brand', 'identity', 'wordmark'],
    skeletonZones:
      'For 16:9/3:1: tight 2-column horizontal EditorialGrid — bold DisplayType punchline + pill StickerBadge + MetaStrip left; PhotoFrame or AuraMesh+GlassCard focal right. For 1:1 logo sheet: blueprint CropMarks + central LogoLockup + 3-cell BentoPoster mark/colorway study.',
    recommendedComponents: ['EditorialGrid', 'DisplayType', 'LogoLockup', 'IconMark', 'GlassCard', 'AuraMesh', 'PhotoFrame', 'CropMarks', 'StickerBadge'],
    fontPairings: ['unbounded', 'grotesk', 'mono'],
    fxSuggestion: 'High legibility, minimal clutter, max 3-color palette, bold contrast on small screens.',
  },
];

const FONT_PAIRING_MATRIX = [
  'bebas + playfair + mono → A24 cinema, prestige drama, luxury streetwear',
  'anton + script + mono → Bold viral drops, food promos, music/sports energy',
  'unbounded + grotesk + mono → Futuristic vinyl covers, glassmorphism UI, tech banners',
  'syne + jp + mono → Anime zines, Tokyo noir, JP magazine infoboxes',
  'playfair + grotesk + mono → Editorial luxury, perfume, gallery monographs',
  'anton + serif (italic-serif) + mono → Classic Swiss exhibition posters & brutalist type',
].join('\n');

const COMPACT_SYNTAX_IDIOMS = [
  'Frosted Glass over Aura (4 lines):',
  '  stage = LayeredStage(bgMesh, glassBox, null)',
  '  bgMesh = AuraMesh(["#4F46E5", "#EC4899", "#06B6D4"], "orbs", 0.85, 70)',
  '  glassBox = GlassCard(22, 0.16, "#FFFFFF", 0.38, 2.2, "editorial", [title, specs])',
  'Structured Credits / Index / Tracklist (2 lines):',
  '  specs = SpecTable(["01 | OPENING ACT", "02 | MIDNIGHT DRIVE", "03 | FINAL REEL"], "tracklist", 1, "#FFFFFF33", "#FFFFFF")',
  '  ring = ArcText("LIMITED PRESSING · 2026 ·", "circle", "unbounded", "md", "#FFFFFF", "0.14em", 0)',
].join('\n');

export function selectBlueprintForPrompt(
  prompt: string,
  format?: CanvasFormat | 'auto'
): StructuralBlueprint {
  const lower = prompt.toLowerCase();
  let best = STRUCTURAL_BLUEPRINTS[0];
  let bestScore = -Infinity;

  for (const bp of STRUCTURAL_BLUEPRINTS) {
    let score = 0;
    if (format && format !== 'auto' && bp.formats.includes(format)) {
      score += 3;
    }
    for (const kw of bp.keywords) {
      if (lower.includes(kw)) score += kw.includes(' ') ? 5 : 2.5;
    }
    if (score > bestScore) {
      bestScore = score;
      best = bp;
    }
  }

  return best;
}

/**
 * Builds the anti-template-cloning Art Director instructions for fresh ("New design")
 * generation. Never injects full copyable preset code — only structural blueprints,
 * font pairing discipline, composition rules, and tiny syntax idioms.
 */
export function buildArtDirectorSkillPrompt(
  blueprint: StructuralBlueprint,
  format?: CanvasFormat | 'auto'
): string {
  const targetFormat =
    format && format !== 'auto' ? `"${format}"` : 'the best fitting format';

  const allBlueprintLines = STRUCTURAL_BLUEPRINTS.map(
    (bp) => `- [${bp.id}] ${bp.name}: ${bp.skeletonZones}`
  );

  return [
    '',
    '',
    '### ART DIRECTOR SKILL — ORIGINAL COMPOSITION MODE (ZERO TEMPLATE CLONING)',
    `You are designing from a BLANK SLATE for ${targetFormat}. Do NOT clone or recycle any preset template.`,
    `Recommended primary blueprint: "${blueprint.name}" (${blueprint.id}).`,
    `Recommended component mix: ${blueprint.recommendedComponents.join(', ')}.`,
    `Recommended font trio: ${blueprint.fontPairings.join(' + ')}.`,
    `Suggested FX treatment: ${blueprint.fxSuggestion}`,
    '',
    'INTERNAL 2-STEP DESIGN PLAN (output as 4 short `// PLAN:` comment lines BEFORE `root = Canvas(...)`, which the parser strips automatically):',
    '// PLAN: Skeleton = <chosen layout skeleton & zone ratio>',
    '// PLAN: Fonts = <Display font + Supporting/Accent font + Mono font>',
    '// PLAN: Palette = <60% bg hex / 30% ink hex / 10% accent hex>',
    '// PLAN: Mix = <4–7 Egaku components chosen specifically for this brief>',
    '',
    '10 STRUCTURAL LAYOUT BLUEPRINTS (Conceptual zones — compose original OpenUI Lang):',
    ...allBlueprintLines,
    '',
    'FONT PAIRING MATRIX (ALWAYS pair 2–3 contrasting fonts — never use a single font everywhere):',
    FONT_PAIRING_MATRIX,
    '',
    'COMPOSITION & CRAFT RULES:',
    '- Exactly 1 unmistakable hero focal point; establish dramatic scale contrast between display title and mono/body copy.',
    '- Follow the 60 / 30 / 10 color rule (60% canvas ground, 30% primary ink/surfaces, 10% sharp accent).',
    '- Fill 100% of the canvas frame with intentional rhythm — avoid giant accidental empty voids or cramped clipped text.',
    '- Prefer the v2.7 components where they elevate the genre: `GlassCard` + `AuraMesh` for glass/aura/music, `SpecTable` for JP infoboxes/credits/tracklists/specs, `ArcText` for circular/arched kinetic stamps, `StickerBadge(..., "rating-box" | "hazard")` for streetwear/industrial drops.',
    '- Only use real verified image URLs or user-uploaded `asset:<id>` refs supplied in context (or `query:<keywords>` if none supplied). Never invent fake URLs.',
    '',
    'TINY SYNTAX IDIOMS (New v2.7 component shapes only — never copy as a whole poster):',
    COMPACT_SYNTAX_IDIOMS,
  ].join('\n');
}
