import type { EgakuPreset } from '../types';

export const GLASS_PRESETS: EgakuPreset[] = [
  {
    id: 'frosted-reveal',
    title: 'Frosted Reveal',
    category: 'glass',
    styleTag: 'Glass / Portrait',
    format: 'poster-4x5',
    description: 'Moody monochrome portrait revealed behind a centered vertical GlassCard with high blur, specular border, and Playfair/Grotesk typography.',
    program: `root = Canvas("poster-4x5", "#0B0D12", "#F5F7FA", "#93C5FD", 0.16, "none", "editorial", [topMeta, stage, footMeta])
topMeta = MetaStrip("OPTICAL SERIES 01", "FROSTED REVEAL", "2026", true, true, "#F5F7FA")
stage = LayeredStage(portraitBack, frostPane, null)
portraitBack = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "mono-contrast", "rect", 1.18, null)
frostPane = GlassCard(28, 0.22, "#FFFFFF", 0.42, 4, "editorial", [paneTitle, paneSub, paneBody])
paneTitle = DisplayType("Soft Focus", "playfair", "xl", "italic-serif", "#FFFFFF", "normal", "center")
paneSub = DisplayType("TRANSLUCENT STUDY", "grotesk", "md", "solid", "#E2E8F0", "normal", "center")
paneBody = EditorialCopy("Light diffuses across matte acrylic, softening hard contrast into calm depth and quiet tonal balance.", 1, false, "xs", "#F8FAFC", false)
footMeta = MetaStrip("BLUR 28PX · SPECULAR 1PX", "EDITION 04", "GLASS ARCHIVE", true, false, "#F5F7FA")`,
  },
  {
    id: 'chromatic-aura-10',
    title: 'Acid Slash 01',
    category: 'glass',
    styleTag: 'Acid / Brutalist',
    format: 'poster-2x3',
    description: 'Pure jet-black and razor-sharp diagonal acid-lime split with monochrome portrait cutout, HUD reticle, vertical Bebas type, and slanted kinetic headline.',
    program: `root = Canvas("poster-2x3", "#0A0A0C", "#C6FF00", "#C6FF00", 0.14, "none", "none", [slashStage])
slashStage = LayeredStage(limeSlash, subjectLayer, hudOverlay)
limeSlash = Adjust(limeBlock, 22, 46, 2.1, 1.25, -34, 1)
limeBlock = GeoShape("checker", "#C6FF00", "#C6FF00", 1, "normal")
subjectLayer = Adjust(portraitCut, 2, -2, 0.72, 0.86, 0, 2)
portraitCut = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "mono-contrast", "diagonal", 1.38, null)
hudOverlay = EditorialGrid(1, 3, "tight", null, [topRow, midRow, bottomRow])
topRow = EditorialGrid(2, 1, "tight", null, [topLeftLabel, reticleBox])
topLeftLabel = MetaStrip("UNIT 01 // ACID SLASH", "", "", false, false, "#C6FF00")
reticleBox = Adjust(reticleRing, 28, -2, 0.42, 0.42, 0, 4)
reticleRing = GeoShape("ring", "#C6FF00", "transparent", 0.92, "normal")
midRow = EditorialGrid(2, 1, "tight", null, [vertWrap, slantWrap])
vertWrap = Adjust(vertHead, -8, -4, 1.05, 1.05, 0, 3)
vertHead = VerticalType("ACID SLASH 01", "bebas", "xl", "#C6FF00", "0.14em", "left")
slantWrap = Adjust(slantBlock, 0, 6, 0.96, 0.96, -14, 4)
slantBlock = DisplayType("KINETIC", "anton", "xl", "slant-kinetic", "#0A0A0C", "normal", "right")
bottomRow = EditorialGrid(1, 2, "tight", null, [subPunch, bottomSpecs])
subPunch = DisplayType("NOISE CUT", "unbounded", "lg", "solid", "#0A0A0C", "normal", "left")
bottomSpecs = SpecTable(["SPLIT | -34 DEG HARD", "PALETTE | #0A0A0C / #C6FF00", "FRAME | MONO CONTRAST"], "specs", 3, "#0A0A0C44", "#0A0A0C")`,
  },
  {
    id: 'glow-diffusion-cover',
    title: 'Glow Diffusion Cover',
    category: 'glass',
    styleTag: 'Glass / Chromatic',
    format: 'square-1x1',
    description: 'Dark spotlight AuraMesh paired with a chromatic-aberration PhotoFrame and a floating frosted GlassCard caption pill.',
    program: `root = Canvas("square-1x1", "#050608", "#F8FAFC", "#22D3EE", 0.18, "subtle", "editorial", [topMeta, glowStage, footMeta])
topMeta = MetaStrip("DIFFUSION STUDY", "RGB SHIFT", "PLATE 03", false, true, "#F8FAFC")
glowStage = LayeredStage(spotMesh, chromaShot, captionPill)
spotMesh = AuraMesh(["#06B6D4", "#EC4899", "#0F172A"], "spotlight", 0.88, 76)
chromaShot = PhotoFrame("/src/assets/images/botanical_still_life_1797496026477.jpg", "cover", "chromatic", "pill", 1.15, null)
captionPill = GlassCard(20, 0.2, "#0B1120", 0.38, 6, "tight", [pillTitle, pillMeta])
pillTitle = DisplayType("AFTERGLOW", "unbounded", "md", "solid", "#FFFFFF", "normal", "center")
pillMeta = MetaStrip("FILTER: CHROMATIC", "SPOTLIGHT", "1:1", false, false, "#CBD5E1")
footMeta = MetaStrip("OPTICAL LAB", "SERIES C", "2026", true, false, "#94A3B8")`,
  },
  {
    id: 'glass-feed-ui-story',
    title: 'Monochrome Glass Editorial',
    category: 'glass',
    styleTag: 'Glass / Monochrome',
    format: 'story-9x16',
    description: 'Full-bleed moody monochrome architectural photo layered behind a razor-sharp frosted glass card, Instrument Serif italic title, and numbered time index.',
    program: `root = Canvas("story-9x16", "#0A0A0C", "#F4F4F5", "#E4E4E7", 0.16, "none", "none", [storyStage])
storyStage = LayeredStage(bgPhoto, glassOverlay, null)
bgPhoto = PhotoFrame("/src/assets/images/studio_desk_wide_1797496028226.jpg", "cover", "mono-contrast", "rect", 1.2, null)
glassOverlay = EditorialGrid(1, 3, "tight", null, [topIndex, centerGlass, footBar])
topIndex = MetaStrip("ISSUE 09 // ARCHIVE", "09:16", "MONO", false, true, "#F4F4F5")
centerGlass = Adjust(mainGlass, 0, 0, 0.9, 0.92, 0, 2)
mainGlass = GlassCard(24, 0.18, "#18181B", 0.48, 1, "editorial", [quietTitle, quietNote, timeIndex])
quietTitle = DisplayType("QUIET HOURS", "serif", "xl", "italic-serif", "#FFFFFF", "normal", "center")
quietNote = EditorialCopy("Architectural light across brushed concrete and matte steel. Recorded between dusk and midnight.", 1, false, "xs", "#E4E4E7", false)
timeIndex = SpecTable(["01 | 21:00 DUSK LIGHT", "02 | 22:30 STUDIO DESK", "03 | 23:45 STILL AIR", "04 | 01:10 ARCHIVE"], "index", 1, "#FFFFFF33", "#F4F4F5")
footBar = MetaStrip("MONOCHROME GLASS", "INDEX 04", "2026", true, false, "#D4D4D8")`,
  },
  {
    id: 'glazed-exhibition',
    title: 'Glazed Exhibition',
    category: 'glass',
    styleTag: 'Glass / Gallery',
    format: 'poster-4x5',
    description: 'Pastel AuraMesh exhibition poster where a split frosted GlassCard slices boldly across oversized DisplayType.',
    program: `root = Canvas("poster-4x5", "#F4F1F8", "#161321", "#7C3AED", 0.12, "none", "editorial", [crops, headStrip, exhStage, footStrip])
crops = CropMarks("corners", "#161321")
headStrip = MetaStrip("KUNSTHALLE NORD", "MAY 08 — JUL 22", "HALL 02", true, true, "#161321")
exhStage = LayeredStage(pastelWash, giantWord, splitGlass)
pastelWash = AuraMesh(["#FBCFE8", "#C4B5FD", "#BAE6FD"], "orbs", 0.9, 72)
giantWord = DisplayType("GLAZED", "bebas", "giant", "solid", "#161321", "normal", "center")
splitGlass = EditorialGrid(2, 1, "tight", null, [glassLeft, glassRight])
glassLeft = GlassCard(22, 0.38, "#FFFFFF", 0.55, 3, "editorial", [leftNote])
leftNote = EditorialCopy("An architectural survey of translucent glass, frosted acrylic, and diffused daylight in contemporary sculpture.", 1, true, "sm", "#161321", false)
glassRight = GlassCard(22, 0.3, "#FFFFFF", 0.5, 3, "editorial", [rightSpecs])
rightSpecs = SpecTable(["ARTISTS | 14", "ROOMS | 05", "ENTRY | FREE", "OPEN | 10–19H"], "index", 1, "#1613212E", "#161321")
footStrip = MetaStrip("EXHIBITION CATALOGUE", "SPONSORED BY LAB", "2026", true, false, "#161321")`,
  },
  {
    id: 'fluted-cosmos-glass',
    title: 'Fluted Glass Flora',
    category: 'glass',
    styleTag: 'Glass / Botanical Daylight',
    format: 'poster-4x5',
    description: 'Airy powder-blue botanical study of a white cosmos refracted behind fluted ribbed glass, paired with a translucent GlassCard and DM Serif caption.',
    program: `root = Canvas("poster-4x5", "#C7DAE6", "#0F2233", "#FFFFFF", 0.1, "none", "none", [floraStage])
floraStage = LayeredStage(floraPhoto, floraOverlay, null)
floraPhoto = PhotoFrame("/src/assets/images/v22_glass_prism_flower_1797852309526.jpg", "cover", "none", "rect", 1.06, null, 46, 46, 1.02, false, "none", 0, 0.08, "normal")
floraOverlay = EditorialGrid(1, 3, "tight", null, [topMeta, spacerVoid, botGlass])
topMeta = MetaStrip("DAYLIGHT STUDY 06", "REFRACTION", "FLUTED GLASS", false, true, "#0F2233")
spacerVoid = VerticalType("OPTICAL BOTANY", "mono", "sm", "#0F2233AA", "0.24em", "right")
botGlass = GlassCard(22, 0.28, "#FFFFFF", 0.48, 2, "editorial", [glassRow])
glassRow = EditorialGrid(2, 1, "tight", null, [floraTitle, floraCopy])
floraTitle = DisplayType("Still Light", "dmserif", "xl", "italic-serif", "#0F2233", "normal", "left")
floraCopy = EditorialCopy("Ribbed glass turns direct daylight into soft parallel rhythm.", 1, false, "xs", "#0F2233", false)`,
  },
];
