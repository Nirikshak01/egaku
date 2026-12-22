import type { EgakuPreset } from '../types';

export const KINETIC_PRESETS: EgakuPreset[] = [
  {
    id: 'manifesto-story-type',
    title: 'Typographic Manifesto Story',
    category: 'kinetic',
    styleTag: 'Digital / Typography',
    format: 'story-9x16',
    description: 'Bold 9:16 kinetic typography story with repeated display bands, numbering, and an asymmetric geometric counterweight.',
    program: `root = Canvas("story-9x16", "#101010", "#F6F1E7", "#FF5C35", 0.18, "none", "editorial", [crops, topMeta, manifestoRepeat, midGrid, tailMeta])
crops = CropMarks("corners", "#F6F1E7")
topMeta = MetaStrip("EGAKU STUDIO NOTES", "MANIFESTO 07", "2026", true, true, "#F6F1E7")
manifestoRepeat = KineticRepeat("MAKE IT LOUD", 4, "anton", "outline", "#FF5C35")
midGrid = EditorialGrid(2, 2, "tight", "#F6F1E733", [bigMark, midCopy, shapeCell, badgeCell])
bigMark = DisplayType("NO TEMPLATES.", "anton", "giant", "solid", "#F6F1E7", "normal", "left")
midCopy = EditorialCopy("Start from a grid, then break it with intent. Type carries the rhythm; one accent carries the argument.", 1, false, "sm", "#F6F1E7", false)
shapeCell = GeoShape("sunburst", "#FF5C35", "#101010", 0.95, "normal")
badgeCell = StickerBadge("SWIPE UP", "STUDIO DROP", "pill", "#F6F1E7", "#101010", -4)
tailMeta = MetaStrip("DESIGNED IN OPENUI LANG", "STORY CUT", "ISSUE 07", true, false, "#F6F1E7")`,
  },
  {
    id: 'cosmic-club-ring',
    title: 'Cosmic Club Ring',
    category: 'kinetic',
    styleTag: 'Kinetic / Club Poster',
    format: 'poster-2x3',
    description: 'ArcText circular kinetic ring headline paired with bold slanted Anton contrast and crisp Swiss club date strip.',
    program: `root = Canvas("poster-2x3", "#0B0C10", "#F4F4F5", "#A3E635", 0.2, "none", "editorial", [topDate, ringHero, slantPair, clubMeta])
topDate = MetaStrip("DONNERSTAG 06.03", "CLUB ZURICH", "23:00 — 06:00", true, true, "#F4F4F5")
ringHero = LayeredStage(ringGeo, ringText, ringCore)
ringGeo = GeoShape("ring", "#A3E635", "transparent", 0.35, "normal")
ringText = ArcText("COSMIC CLUB · ELECTRONIC NIGHT · 2026 · ", "circle", "unbounded", "xl", "#F4F4F5", "0.1em", -15)
ringCore = DisplayType("CC", "anton", "lg", "solid", "#A3E635", "normal", "center")
slantPair = EditorialGrid(1, 2, "tight", null, [clubLine1, clubLine2])
clubLine1 = DisplayType("COSMIC CLUB", "anton", "giant", "slant-kinetic", "#F4F4F5", "normal", "center")
clubLine2 = DisplayType("All night modular sound system", "playfair", "md", "italic-serif", "#A3E635", "normal", "center")
clubMeta = SpecTable(["FLOOR A | DJ KOMA · SORA", "FLOOR B | LIVE MODULAR SET", "ENTRY | CHF 22"], "specs", 1, "#F4F4F533", "#F4F4F5")`,
  },
  {
    id: 'focus-in-the-blur',
    title: 'Focus In The Blur',
    category: 'kinetic',
    styleTag: 'Kinetic / Ultramarine',
    format: 'poster-4x5',
    description: 'Deep Electric Ultramarine canvas contrasting oversized blur-focus display type against razor-sharp white italic Playfair and a vertical edge index.',
    program: `root = Canvas("poster-4x5", "#0D1B4C", "#FFFFFF", "#93C5FD", 0.18, "none", "editorial", [topBar, ultraStage, footBar])
topBar = MetaStrip("OPTICAL ESSAY", "STUDY 04", "DEPTH & TYPE", false, true, "#93C5FD")
ultraStage = LayeredStage(signalStack, edgeSpine, null)
signalStack = EditorialGrid(1, 2, "tight", null, [blurWord, sharpWord])
blurWord = DisplayType("LOST IN", "grotesk", "giant", "blur-focus", "#93C5FD", "normal", "left")
sharpWord = DisplayType("THE SIGNAL", "playfair", "giant", "italic-serif", "#FFFFFF", "normal", "right")
edgeSpine = Adjust(vertMeta, 44, 0, 1, 1, 0, 2)
vertMeta = VerticalType("ULTRAMARINE // NO. 04", "mono", "sm", "#93C5FD", "0.24em", "right")
footBar = MetaStrip("SHARP CONTRAST SYSTEM", "NO. 04 / 12", "2026", true, false, "#FFFFFFCC")`,
  },
  {
    id: 'type-in-motion-2027',
    title: 'Type In Motion 2027',
    category: 'kinetic',
    styleTag: 'Kinetic / Acid Brutalist',
    format: 'poster-2x3',
    description: 'Acid-lime and cobalt brutalist poster featuring staggered slant-kinetic wordmarks and structured festival schedule.',
    program: `root = Canvas("poster-2x3", "#1E3A8A", "#D9F99D", "#F8FAFC", 0.16, "none", "editorial", [crops, headStrip, motionGrid, schedule, footStrip])
crops = CropMarks("corners", "#D9F99D")
headStrip = MetaStrip("SYMPOSIUM 2027", "VISUAL DIRECTIONS", "BERLIN", true, true, "#D9F99D")
motionGrid = EditorialGrid(1, 3, "tight", "#D9F99D33", [wordOne, wordTwo, wordThree])
wordOne = DisplayType("TYPE IN", "unbounded", "giant", "slant-kinetic", "#D9F99D", "normal", "left")
wordTwo = DisplayType("MOTION", "anton", "giant", "hollow", "#F8FAFC", "normal", "right")
wordThree = DisplayType("2027", "bebas", "giant", "extrude", "#D9F99D", "normal", "center")
schedule = SpecTable(["10:00 | VARIABLE AXES LAB", "13:30 | KINETIC GRIDS TALK", "16:00 | LIVE TYPE BATTLE", "19:30 | CLOSING SHOWCASE"], "tracklist", 1, "#D9F99D44", "#F8FAFC")
footStrip = MetaStrip("OPEN REGISTRATION", "HALL 04", "BERLIN DESIGN WEEK", true, false, "#D9F99D")`,
  },
  {
    id: 'echo-sphere',
    title: 'Echo Sphere',
    category: 'kinetic',
    styleTag: 'Kinetic / Optical Square',
    format: 'square-1x1',
    description: 'Hypnotic square composition layering outline KineticRepeat bands behind a stark GeoShape orb and Swiss footer.',
    program: `root = Canvas("square-1x1", "#F2F0EB", "#0F0F0F", "#EF4444", 0.18, "subtle", "editorial", [topRule, echoStage, bottomRule])
topRule = MetaStrip("SPHERE STUDY", "OPTICAL 08", "1:1 PRINT", false, true, "#0F0F0F")
echoStage = LayeredStage(echoBg, orbShape, frontArch)
echoBg = KineticRepeat("SPHERE", 6, "unbounded", "outline", "#0F0F0F")
orbShape = GeoShape("circle", "#EF4444", "transparent", 0.94, "multiply")
frontArch = ArcText("SOUND · MASS · RHYTHM · ", "arch-top", "anton", "lg", "#0F0F0F", "0.14em", 0)
bottomRule = MetaStrip("OPTICAL SERIES", "EDITION 50", "2026", true, false, "#0F0F0F")`,
  },
  {
    id: 'design-moves',
    title: 'Design Moves',
    category: 'kinetic',
    styleTag: 'Kinetic / Swiss Stagger',
    format: 'poster-2x3',
    description: 'Black and off-white brutalist Swiss grid breaking single words across staggered cells with a hand-drawn RoughMark accent.',
    program: `root = Canvas("poster-2x3", "#0A0A0A", "#F5F5F4", "#F97316", 0.18, "none", "editorial", [headMeta, staggerGrid, accentMark, footMeta])
headMeta = MetaStrip("ANNUAL LECTURE", "27.08 — 19.09", "2026", true, true, "#F5F5F4")
staggerGrid = EditorialGrid(2, 3, "tight", "#F5F5F433", [cell1, cell2, cell3, cell4, cell5, cell6])
cell1 = DisplayType("DE", "anton", "giant", "solid", "#F5F5F4", "normal", "left")
cell2 = DisplayType("SIGN", "anton", "giant", "hollow", "#F97316", "normal", "right")
cell3 = DisplayType("MO", "unbounded", "xl", "solid", "#F97316", "normal", "center")
cell4 = DisplayType("VES", "bebas", "giant", "solid", "#F5F5F4", "normal", "left")
cell5 = EditorialCopy("Six weeks of Swiss typographic discipline, motion studies, and experimental print systems.", 1, false, "sm", "#F5F5F4", false)
cell6 = IconMark("lucide:arrow-up-right", "xl", "#F97316", "transparent", "square")
accentMark = RoughMark("underline", "#F97316", 3.5)
footMeta = MetaStrip("KUNSTHALLE ZURICH", "ROOM 12", "OPEN DAILY", true, false, "#F5F5F4")`,
  },
  {
    id: 'riso-red-cobalt-zine',
    title: 'Riso Red & Cobalt Zine',
    category: 'kinetic',
    styleTag: 'Print / Risograph',
    format: 'poster-2x3',
    description: 'Two-ink Risograph print poster on heavy warm newsprint with grain, bold halftone, multiplied cobalt-blue and crimson shapes, brutalist Syne headline, arrow mark, and edition stamp.',
    program: `root = Canvas("poster-2x3", "#F3EEE1", "#1B3BFF", "#E6261F", 0.45, "bold", "editorial", [risoTop, risoStage, risoFoot])
risoTop = MetaStrip("RISOGRAPH 2-INK", "COBALT + CRIMSON", "NO. 01", true, true, "#1B3BFF")
risoStage = LayeredStage(inkShapes, overprintTitle, accentMarks)
inkShapes = EditorialGrid(2, 1, "none", null, [cobaltWrap, crimsonWrap])
cobaltWrap = Adjust(cobaltDisc, 6, -6, 1.18, 1.18, 0, 1)
cobaltDisc = GeoShape("circle", "#1B3BFF", "transparent", 0.92, "multiply")
crimsonWrap = Adjust(crimsonBlock, -10, 12, 0.95, 0.95, 14, 1)
crimsonBlock = GeoShape("checker", "#E6261F", "#E6261F", 0.88, "multiply")
overprintTitle = DisplayType("OVERPRINT CLUB", "syne", "giant", "solid", "#E6261F", "multiply", "left")
accentMarks = EditorialGrid(2, 1, "tight", null, [risoArrow, risoStamp])
risoArrow = RoughMark("arrow", "#1B3BFF", 4)
risoStamp = StickerBadge("EDITION 01/50", "RISO LAB", "stamp", "#E6261F", "#F3EEE1", -10)
risoFoot = MetaStrip("SOY INK ON 170GSM", "OVERPRINT PRESS", "2026", true, false, "#1B3BFF")`,
  },
  {
    id: 'thermal-receipt-manifesto',
    title: 'Thermal Receipt Manifesto',
    category: 'kinetic',
    styleTag: 'Kinetic / Receipt',
    format: 'poster-2x3',
    description: 'Brutalist studio receipt on textured off-white thermal paper with top icon mark, monospace header, itemized studio values table, giant barcode, and angled red approved stamp.',
    program: `root = Canvas("poster-2x3", "#F8F8F4", "#111111", "#DC2626", 0.34, "subtle", "editorial", [receiptHead, itemTable, totalRule, stampStage, receiptFoot])
receiptHead = EditorialGrid(1, 3, "tight", "#11111144", [headIcon, storeName, storeMeta])
headIcon = IconMark("lucide:receipt-text", "lg", "#111111", "transparent", "none")
storeName = DisplayType("EGAKU DESIGN LAB", "mono", "md", "solid", "#111111", "normal", "center")
storeMeta = MetaStrip("ORDER #0064", "2026-12-19", "PAID", true, true, "#111111")
itemTable = SpecTable(["01. ZERO TEMPLATES | 100%", "02. PURE OPENUI | 0.00", "03. HARD GRIDS | 12 COL", "04. FLAT INKS | 2-TONE", "05. RAW EXPORT | 4K PNG", "06. LOCAL KEYS | 0.00"], "specs", 1, "#11111144", "#111111")
totalRule = MetaStrip("TOTAL", "NO SLOP GUARANTEED", "100%", true, true, "#111111")
stampStage = LayeredStage(bigBarcode, approvedStamp, null)
bigBarcode = BarcodeTag("8800-EGAKU-064", "THANK YOU FOR BUILDING", "#111111", "horizontal")
approvedStamp = Adjust(stampBadge, 22, -6, 1, 1, -14, 2)
stampBadge = StickerBadge("APPROVED", "STUDIO QA", "stamp", "#DC2626", "#F8F8F4", -8)
receiptFoot = MetaStrip("KEEP FOR ARCHIVE", "COPY 01/01", "EGAKU.STUDIO", true, false, "#111111")`,
  },
  {
    id: 'form-follows-noise',
    title: 'Form Follows Noise',
    category: 'kinetic',
    styleTag: 'Kinetic / Bauhaus Exhibition',
    format: 'poster-2x3',
    description: 'Strict Swiss Bauhaus screenprint poster pairing stretched hollow Unbounded NOISE type with primary geometry, Japanese exhibition label, ArcText, and riso speckle.',
    program: `root = Canvas("poster-2x3", "#F0EBDF", "#111111", "#E63222", 0.2, "none", "editorial", [topMeta, noiseRow, bauhausPlate, footRow, crops, tex])
topMeta = MetaStrip("HALL 3", "EXHIBITION OF MOVING TYPE", "展覧会", true, true, "#111111")
noiseRow = EditorialGrid(2, 1, "tight", null, [noiseTitle, noiseArc])
noiseTitle = DisplayType("NOISE", "unbounded", "giant", "hollow", "#E63222", "normal", "left")
noiseArc = ArcText("MOVING TYPE · HALL 3 · 展覧会 · ", "circle", "mono", "sm", "#111111", "0.14em", -10)
bauhausPlate = PhotoFrame("/src/assets/images/a20_form_follows_noise_1797848553787.jpg", "cover", "none", "rect", 1.06, null, 50, 50, 1.08, false, "none", 0, 0.08, "multiply")
footRow = EditorialGrid(2, 1, "tight", null, [exhCopy, jpTag])
exhCopy = EditorialCopy("Exhibition of moving type / Hall 3", 1, false, "sm", "#111111", false)
jpTag = DisplayType("展覧会", "jp", "lg", "solid", "#E63222", "normal", "right")
crops = CropMarks("cmyk", "#111111")
tex = TextureOverlay("riso-speckle", 0.14, "#111111", "multiply")`,
  },
  {
    id: 'rangefinder-field-note',
    title: 'Field Note 35mm',
    category: 'kinetic',
    styleTag: 'Kinetic / Analog HUD',
    format: 'poster-4x5',
    description: 'Sunlit matte olive-grey linen flat-lay of a classic black rangefinder camera framed with viewfinder HUD corners, bold Oswald headline, and taped shutter note.',
    program: `root = Canvas("poster-4x5", "#5C6051", "#F5F2E9", "#EAB308", 0.18, "none", "none", [camStage, hud, tex])
camStage = LayeredStage(camPhoto, camOverlay, null)
camPhoto = PhotoFrame("/src/assets/images/v22_vintage_camera_top_1797852301073.jpg", "cover", "none", "rect", 1.08, null, 50, 48, 1.02, false, "bottom", 0.62, 0.2, "normal")
camOverlay = EditorialGrid(1, 3, "tight", null, [topBand, tapeChip, botStack])
topBand = MetaStrip("OPTICS ARCHIVE", "35MM F/2", "MANUAL FOCUS", false, true, "#F5F2E9")
tapeChip = Adjust(tapeEl, -28, -4, 0.44, 1, -8, 3)
tapeEl = TapeStrip("masking", "#EAB308", -6, "sm", "EXP 36")
botStack = EditorialGrid(1, 2, "tight", null, [camTitle, camBand])
camTitle = DisplayType("FRAME IT RIGHT", "oswald", "giant", "solid", "#F5F2E9", "normal", "left")
camBand = MarqueeBand("ANALOG DISCIPLINE · NO PRESETS", "dela", "#EAB308", "#171717", "●", 0, "sm")
hud = CrosshairHUD("viewfinder", "#F5F2E988", "F/2.0 · 1/500", "35MM", 2)
tex = TextureOverlay("paper-fold", 0.14, "#171717", "multiply")`,
  },
];
