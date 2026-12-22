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
  {
    id: 'manga-panel-grid',
    name: 'Manga Multi-Panel + HUD',
    category: 'anime',
    formats: ['poster-2x3', 'poster-4x5', 'story-9x16'],
    keywords: ['manga', 'panel', 'choso', 'makima', 'naruto', 'toji', 'gojo', 'itachi', 'sakamoto', 'comic', 'action', 'katana', 'crimson', 'red', 'black', 'hud', 'viewfinder', 'anime edit', 'gfx'],
    skeletonZones:
      'High-contrast black/red/white palette → EditorialGrid or SplitPanels manga strip frames + bold dela/oswald DisplayType stacked beside VerticalType JP kana + CrosshairHUD("viewfinder" or "box") targeting overlay + TextureOverlay("photocopy" or "halftone-dots").',
    recommendedComponents: ['EditorialGrid', 'SplitPanels', 'PhotoFrame', 'DisplayType', 'VerticalType', 'CrosshairHUD', 'TextureOverlay', 'BarcodeTag'],
    fontPairings: ['dela', 'oswald', 'mono'],
    fxSuggestion: 'crimson-noir or dither-mono PhotoFrame + photocopy/halftone-dots TextureOverlay; sharp CrosshairHUD.',
  },
  {
    id: 'collage-scrapbook-zine',
    name: 'Scrapbook Polaroid Collage',
    category: 'streetwear',
    formats: ['poster-2x3', 'poster-4x5', 'square-1x1'],
    keywords: ['polaroid', 'scrapbook', 'collage', 'tape', 'memory', 'dump', 'aesthetic', 'diary', 'journal', 'retro', 'vintage', 'craft', 'cute', 'y2k', 'indie', 'cafe', 'travel', 'city'],
    skeletonZones:
      'Warm kraft/paper Canvas with TextureOverlay("paper-fold") → 1–2 tilted PolaroidCard frames pinned by translucent TapeStrip("masking" | "washi" | "scotch") → expressive bricolage/script headline + RoughMark doodle + StickerBadge seal.',
    recommendedComponents: ['PolaroidCard', 'TapeStrip', 'DisplayType', 'RoughMark', 'StickerBadge', 'TextureOverlay', 'MetaStrip'],
    fontPairings: ['bricolage', 'script', 'mono'],
    fxSuggestion: 'paper-fold or riso-speckle TextureOverlay; warm film tones and slight -4..+4 deg tilt.',
  },
  {
    id: 'swiss-monolith-marquee',
    name: 'Swiss Monolith + Ticker Band',
    category: 'kinetic',
    formats: ['poster-2x3', 'poster-4x5', 'square-1x1', 'story-9x16'],
    keywords: ['bold', 'minimal', 'monolith', 'swiss', 'statement', 'headline', 'stop', 'loud', 'sale', 'event', 'festival', 'concert', 'tour', 'announcement', 'marquee', 'ticker', 'ribbon', 'clean', 'modern', 'agency', 'social'],
    skeletonZones:
      'Massive single-word oswald/dela DisplayType anchoring upper/center zone → crisp MarqueeBand ticker ribbon separating headline from focused PhotoFrame (with scrim) or GeoShape → ultra-clean MetaStrip + CropMarks.',
    recommendedComponents: ['DisplayType', 'MarqueeBand', 'PhotoFrame', 'GeoShape', 'MetaStrip', 'CropMarks', 'SpecTable'],
    fontPairings: ['oswald', 'bricolage', 'mono'],
    fxSuggestion: '2-tone or 3-tone stark contrast (no muddy gradients); rotated MarqueeBand (-3 to 0 deg) for tension.',
  },
  {
    id: 'high-fashion-dmserif',
    name: 'High-Fashion DM Serif Cover',
    category: 'editorial',
    formats: ['poster-4x5', 'poster-2x3'],
    keywords: ['fashion', 'luxury', 'vogue', 'muse', 'beauty', 'magazine', 'cover', 'editorial', 'heritage', 'india', 'delhi', 'hindi', 'devanagari', 'monsoon', 'autumn', 'portrait', 'perfume', 'elegant', 'serif', 'classic'],
    skeletonZones:
      'Full-bleed LayeredStage portrait/architecture PhotoFrame with subtle top/bottom scrim + vignette → commanding dmserif DisplayType masthead straddling quiet sky/space → delicate mono or script subhead + minimal issue tag + optional subtle paper-fold/dust TextureOverlay.',
    recommendedComponents: ['LayeredStage', 'PhotoFrame', 'DisplayType', 'EditorialCopy', 'MetaStrip', 'CropMarks', 'TextureOverlay'],
    fontPairings: ['dmserif', 'bricolage', 'mono'],
    fxSuggestion: 'PhotoFrame scrim="bottom" or "top" (0.35–0.72) + vignette=0.25 for crisp editorial readability.',
  },
];

const FONT_PAIRING_MATRIX = [
  'dela + oswald + mono → Brutalist anime/manga key art, street GFX, loud drop posters',
  'dmserif + bricolage + mono → High-fashion covers, luxury editorials, heritage architecture',
  'oswald + script + mono → High-CTR thumbnails, concert flyers, bold social posts',
  'bricolage + script + mono → Scrapbook collages, Polaroid zines, cafe/lifestyle stories',
  'bebas + playfair + mono → A24 cinema, prestige drama, festival one-sheets',
  'unbounded + grotesk + mono → Futuristic vinyl sleeves, glassmorphism UI, tech launches',
  'syne + jp + mono → Tokyo noir, Japanese magazine infoboxes, shonen covers',
  'anton + serif (italic-serif) + mono → Classic Swiss exhibition posters & constructivist grids',
  'Hindi / Devanagari text: automatically supported via Noto Sans Devanagari inside serif, dmserif, playfair, grotesk, and bricolage!',
].join('\n');

const COMPACT_SYNTAX_IDIOMS = [
  'PhotoFrame with v2.2 scrim + vignette + blendMode (14 args):',
  '  hero = PhotoFrame("https://...", "cover", "none", "rect", 1.12, null, 50, 45, 1.04, false, "bottom", 0.68, 0.3, "normal")',
  'Layered Analog Texture + Viewfinder HUD (root Canvas siblings):',
  '  tex = TextureOverlay("paper-fold", 0.18, "#1A1A1A", "multiply")',
  '  hud = CrosshairHUD("viewfinder", "#FF3B30", "REC 01", "24 FPS", 2)',
  'Scrapbook Polaroid + Masking Tape + Ticker Ribbon:',
  '  tape = TapeStrip("masking", "#E9DFC4", -6, "md", "ARCHIVE")',
  '  card = PolaroidCard("https://...", "tokyo dusk", "2026.12", "#FAF8F4", "#1A1A1A", -3, "none", "square")',
  '  band = MarqueeBand("OPEN NIGHT 2026", "oswald", "#FF4D00", "#111111", " ✦ ", -2, "md")',
  'Frosted Glass over Aura:',
  '  bgMesh = AuraMesh(["#4F46E5", "#EC4899", "#06B6D4"], "orbs", 0.85, 70)',
  '  glassBox = GlassCard(22, 0.16, "#FFFFFF", 0.38, 2.2, "editorial", [title, specs])',
  'Structured Credits / Tracklist / Specs:',
  '  specs = SpecTable(["01 | OPENING ACT", "02 | MIDNIGHT DRIVE", "03 | FINAL REEL"], "tracklist", 1, "#FFFFFF33", "#FFFFFF")',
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
    '### ART DIRECTOR SKILL — EGAKU v2.2 ORIGINAL COMPOSITION MODE (ZERO TEMPLATE CLONING)',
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
    '// PLAN: Mix = <5–8 Egaku v2.2 components chosen specifically for this brief>',
    '',
    '14 STRUCTURAL LAYOUT BLUEPRINTS (Conceptual zones — compose original OpenUI Lang):',
    ...allBlueprintLines,
    '',
    'FONT PAIRING MATRIX (14 fonts — ALWAYS pair 2–3 contrasting fonts, never one font everywhere):',
    FONT_PAIRING_MATRIX,
    '',
    'USER-DEMAND ACCURACY CHECKLIST (STRICT — READ BEFORE EMITTING CODE):',
    '1. VERBATIM CONTENT: Preserve EVERY explicit headline, brand name, date, price, number, language (English/Japanese/Hindi), and color requested by the user. NEVER substitute unrelated gallery or studio placeholder names when the user gave their own topic or brand.',
    '2. STYLE & MOOD MATCH: Honor the exact aesthetic asked (minimalist, brutalist, anime/manga, retro Polaroid, luxury fashion, streetwear, techno flyer, cafe, SaaS launch). Do NOT default to cream paper + MetaStrip unless the prompt calls for Swiss/editorial.',
    '3. GUARANTEED READABILITY: Whenever text overlays a photograph inside `LayeredStage`, ALWAYS add `scrim` ("bottom" | "top" | "radial" | "left" | "right"), `scrimOpacity` (0.35–0.78), and optional `vignette` (0.15–0.45) on `PhotoFrame` so text pops with crisp contrast.',
    '4. ZERO CLIPPING / COLLISION: Prefer clean `EditorialGrid`, `BentoPoster`, or `LayeredStage(backPhoto, overlayGrid, null)` (never pass `null` as `subjectLayer` — it is required!). Avoid blind large `Adjust(..., dy=40)` pushes that shove headings off the artboard.',
    '5. EXACT v2.2 CRAFT: Elevate designs with `TextureOverlay` ("paper-fold" | "grunge" | "dust" | "halftone-dots" | "scanlines" | "photocopy" | "riso-speckle"), `TapeStrip` for collages/Polaroids, `CrosshairHUD` for anime/camera/tactical posters, `MarqueeBand` for ticker impact, and `PolaroidCard` for nostalgic prints. Put `TextureOverlay`, `CrosshairHUD`, and `CropMarks` directly in root `Canvas(..., [...])`.',
    '6. ICON ACCURACY: For `IconMark` and `LogoLockup`, use valid Iconify IDs such as `lucide:sparkles`, `lucide:camera`, `lucide:disc-3`, `lucide:zap`, `lucide:flame`, `lucide:coffee`, `lucide:compass`, `lucide:arrow-up-right`, `lucide:music`, `lucide:film`, `lucide:star`, `lucide:heart`, `lucide:shield`, `lucide:cpu`.',
    '7. IMAGE SOURCING: Use user-uploaded `asset:<id>` first, verified URLs from context second, and `query:...` ONLY as last resort with STRICTLY 1–2 concrete nouns (e.g. `query:samurai`, `query:espresso`, `query:sports car`). Never invent URLs.',
    '8. 60 / 30 / 10 COLOR DISCIPLINE: Avoid muddy purple-pink-blue rainbow gradients unless explicitly requested. Commit to one unmistakable hero focal point.',
    '9. SINGLE-LINE & BALANCED SYNTAX: Write EVERY statement on ONE single line (never break `name =\\nComponent(...)` across lines). Count and balance EVERY `(` `)`, `[` `]`, and `"` before finishing — zero trailing truncated lines.',
    '10. CLEAN GRIDS & BADGES: Always pass an explicit integer `rows` to `EditorialGrid(cols, rows, gap, divider, [...])` (never `null`). Keep `StickerBadge` labels short (1–2 words, e.g. "1ST", "GOLD", "NEW") so pills stay crisp and never wrap into tall bloated blocks.',
    '11. SHOWCASE / WINNER / AVATAR CARDS: For multi-item showcases (e.g. 3 winners, 3 speakers, 3 products), use `EditorialGrid(3, 1, "normal", null, [card1, card2, card3])` where each card is `EditorialGrid(1, 3, "tight", null, [shortBadge, circlePhoto, shortCaption])` with `clipShape="circle"` — circle photos automatically lock to true 1:1 ratio and compact rows auto-size cleanly.',
    '',
    'TINY SYNTAX IDIOMS (v2.2 component shapes only — never copy as a whole poster):',
    COMPACT_SYNTAX_IDIOMS,
  ].join('\n');
}
