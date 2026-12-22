import type { EgakuPreset } from '../types';

/** Streetwear & Sports Drops (6 distinct layouts). */
export const STREETWEAR_PRESETS: EgakuPreset[] = [
  {
    id: 'drop-004-tokyo-drift',
    title: 'Drop 004 // Tokyo Drift',
    category: 'streetwear',
    styleTag: 'Streetwear / Drop Alert',
    format: 'poster-4x5',
    description: 'Stacked Bebas drop headline paired with R-rated red box badge, monochrome frame, and sizing/stock spec table.',
    program: `root = Canvas("poster-4x5", "#EFECE6", "#111111", "#DC2626", 0.24, "subtle", "editorial", [topMeta, headBlock, heroGrid, specTable, footRow])
topMeta = MetaStrip("SHIBUYA FLAGSHIP", "DROP 004", "LIMITED 300 PCS", true, true, "#111111")
headBlock = EditorialGrid(2, 1, "tight", null, [dropTitle, ratingTag])
dropTitle = DisplayType("TOKYO DRIFT", "bebas", "giant", "solid", "#111111", "normal", "left")
ratingTag = StickerBadge("R", "18+ ARCHIVE", "rating-box", "#DC2626", "#FFFFFF", -2)
heroGrid = EditorialGrid(2, 1, "tight", "#1111112E", [heroPlate, rightCol])
heroPlate = PhotoFrame("/src/assets/images/brutalist_coupe_auto_1797496029736.jpg", "cover", "mono-contrast", "rect", 1.25, "NIGHT SPEC // 004")
rightCol = EditorialGrid(1, 2, "tight", null, [noteText, barcode])
noteText = EditorialCopy("Heavyweight 480gsm loopback fleece cut in an exaggerated boxy block with pigment-washed ink prints.", 1, false, "xs", "#111111", true)
barcode = BarcodeTag("TD-004-TYO26", "AUTHENTIC TAG", "#111111", "horizontal")
specTable = SpecTable(["RELEASE | SAT 11:00 JST", "SIZES | S / M / L / XL", "STOCK | 300 NUMBERED", "PRICE | ¥19,800"], "specs", 2, "#11111133", "#111111")
footRow = MetaStrip("WORLDWIDE SHIPPING", "NO RESTOCKS", "AUTUMN / WINTER 26", true, false, "#111111")`,
  },
  {
    id: 'youth-culture-zine',
    title: 'Youth Culture Zine',
    category: 'streetwear',
    styleTag: 'Streetwear / Grunge Zine',
    format: 'poster-2x3',
    description: 'Dark grunge base with layered display + graffiti script accent, angled hazard tape badge, and vertical barcode stamp.',
    program: `root = Canvas("poster-2x3", "#0D0D0F", "#F5F3EE", "#FACC15", 0.34, "bold", "editorial", [crops, hazardBar, stage, bottomRow])
crops = CropMarks("corners", "#F5F3EE")
hazardBar = StickerBadge("CAUTION", "YOUTH DROP 09", "hazard", "#FACC15", "#111111", -2)
stage = LayeredStage(backWord, zinePhoto, frontScript)
backWord = DisplayType("REBELLION", "anton", "giant", "hollow", "#F5F3EE", "normal", "center")
zinePhoto = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "dither-mono", "diagonal", 1.32, null)
frontScript = DisplayType("stay loud forever", "script", "xl", "solid", "#FACC15", "normal", "center")
bottomRow = EditorialGrid(2, 1, "normal", "#F5F3EE33", [zineCopy, zineCode])
zineCopy = EditorialCopy("ISSUE 09 // UNDERGROUND SKATE, CONCRETE AUDIO, AND LATE-NIGHT PRINT CULTURE. SHOT ON 400-SPEED FILM.", 1, false, "xs", "#F5F3EE", true)
zineCode = BarcodeTag("YCZ-09-2026", "ZINE // 009", "#F5F3EE", "horizontal")`,
  },
  {
    id: 'archive-lookbook-26',
    title: 'Archive Lookbook 26',
    category: 'streetwear',
    styleTag: 'Streetwear / Lookbook Grid',
    format: 'poster-4x5',
    description: 'Minimal grey studio BentoPoster outfit breakdown with crisp hairline cells and technical collection metadata.',
    program: `root = Canvas("poster-4x5", "#E4E4E2", "#141414", "#EA580C", 0.14, "none", "editorial", [headStrip, mastHead, bentoGrid, specsBar, footStrip])
headStrip = MetaStrip("COLLECTION 2026", "LOOKBOOK ARCHIVE", "PART I", true, true, "#141414")
mastHead = DisplayType("ARCHIVE 26", "unbounded", "lg", "solid", "#141414", "normal", "left")
bentoGrid = BentoPoster(2, 1.4, 0.8, "#1414142E", [lookA, lookB, lookC, lookD])
lookA = PhotoFrame("/src/assets/images/minimal_audio_hardware_1797496028006.jpg", "cover", "mono-contrast", "rect", 1.12, "OBJ 01")
lookB = EditorialGrid(1, 2, "tight", null, [lookBTag, lookBCopy])
lookBTag = StickerBadge("NEW SEASON", "FW26", "pill", "#EA580C", "#FFFFFF", 0)
lookBCopy = EditorialCopy("Modular outerwear engineered with taped seams, ripstop nylon shells, and matte gunmetal snaps.", 1, false, "xs", "#141414", false)
lookC = EditorialGrid(1, 2, "tight", null, [lookCIndex, lookCIcon])
lookCIndex = SpecTable(["01 | SHELL JACKET", "02 | CARGO PANT", "03 | FIELD BAG"], "index", 1, "#1414142E", "#141414")
lookCIcon = IconMark("lucide:shirt", "lg", "#141414", "transparent", "square")
lookD = PhotoFrame("/src/assets/images/studio_desk_wide_1797496028226.jpg", "cover", "sepia-print", "rect", 1.08, "STUDIO 02")
specsBar = SpecTable(["FABRICS | RIPSTOP / WOOL", "ORIGIN | OSAKA", "EDITION | 150 SETS"], "specs", 3, "#14141433", "#141414")
footStrip = MetaStrip("STUDIO ARCHIVE", "INDEX 26", "ALL PIECES NUMBERED", true, false, "#141414")`,
  },
  {
    id: 'sense-heavyweight-tee',
    title: 'Sense // Heavyweight Tee',
    category: 'streetwear',
    styleTag: 'Streetwear / Brutalist Print',
    format: 'poster-2x3',
    description: 'High-contrast dither-mono brutalist garment poster with left vertical edge type, geometric mark, and spec table.',
    program: `root = Canvas("poster-2x3", "#F7F7F5", "#0A0A0A", "#16A34A", 0.2, "bold", "editorial", [crops, topMeta, mainGrid, teeTitle, specSheet, footMeta])
crops = CropMarks("blueprint", "#0A0A0A")
topMeta = MetaStrip("GARMENT SPEC SHEET", "SENSE LAB", "310 GSM", true, true, "#0A0A0A")
mainGrid = EditorialGrid(3, 1, "tight", "#0A0A0A26", [edgeType, teePhoto, markCol])
edgeType = VerticalType("ヘビーウェイト・ブラックコットン", "jp", "md", "#0A0A0A", "0.2em", "left")
teePhoto = PhotoFrame("/src/assets/images/botanical_still_life_1797496026477.jpg", "cover", "dither-mono", "rect", 1.38, "PRINT TEST 04")
markCol = EditorialGrid(1, 2, "tight", null, [geoNode, markCopy])
geoNode = GeoShape("checker", "#0A0A0A", "#F7F7F5", 0.9, "normal")
markCopy = EditorialCopy("Pre-shrunk combed cotton with cracked plastisol chest graphic and ribbed 2.5cm collar.", 1, false, "xs", "#0A0A0A", true)
teeTitle = DisplayType("HEAVYWEIGHT 310", "bebas", "giant", "solid", "#0A0A0A", "normal", "left")
specSheet = SpecTable(["FIT | BOXY DROP SHOULDER", "WEIGHT | 310 GSM", "DYE | PIGMENT CHARCOAL", "PRINT | SCREEN 4-LAYER"], "specs", 2, "#0A0A0A33", "#0A0A0A")
footMeta = MetaStrip("MADE IN PORTUGAL", "BATCH 012", "CARE: COLD WASH", true, false, "#0A0A0A")`,
  },
  {
    id: 'velocity-runner-ad',
    title: 'Velocity Runner Ad',
    category: 'streetwear',
    styleTag: 'Sports / Sneaker Drop',
    format: 'poster-4x5',
    description: 'Dynamic LayeredStage sports ad with giant slant-kinetic typography behind the frame and bright release tag.',
    program: `root = Canvas("poster-4x5", "#0B1120", "#F8FAFC", "#22D3EE", 0.16, "none", "editorial", [topRow, runnerStage, specsLine, footRow])
topRow = MetaStrip("VELOCITY LABS", "PRO RUNNER V3", "DROP 09.12", true, true, "#F8FAFC")
runnerStage = LayeredStage(slantBack, runnerPhoto, frontCallout)
slantBack = EditorialGrid(1, 2, "tight", null, [kineticTop, kineticBot])
kineticTop = DisplayType("SPEED", "bebas", "giant", "slant-kinetic", "#22D3EE", "normal", "center")
kineticBot = DisplayType("ZERO DRAG", "anton", "xl", "hollow", "#F8FAFC", "normal", "center")
runnerPhoto = PhotoFrame("/src/assets/images/brutalist_coupe_auto_1797496029736.jpg", "cover", "chromatic", "diagonal", 1.18, null)
frontCallout = EditorialGrid(2, 1, "normal", null, [spacerNote, priceTag])
spacerNote = DisplayType("carbon plate", "script", "lg", "solid", "#FFFFFF", "normal", "left")
priceTag = StickerBadge("$185", "RELEASE 10AM", "starburst", "#22D3EE", "#0B1120", -8)
specsLine = SpecTable(["WEIGHT | 194G", "STACK | 39MM / 31MM", "FOAM | NITRO-X"], "specs", 3, "#F8FAFC33", "#F8FAFC")
footRow = MetaStrip("BUILT FOR 42.195 KM", "TOKYO MARATHON PACK", "V3.0", true, false, "#F8FAFC")`,
  },
  {
    id: 'midnight-street-story',
    title: 'Midnight Street Story',
    category: 'streetwear',
    styleTag: 'Streetwear / 9:16 Story',
    format: 'story-9x16',
    description: 'Vertical 9:16 drop countdown story with KineticRepeat backdrop, centered art frame, and bold CTA strip.',
    program: `root = Canvas("story-9x16", "#09090B", "#FAFAFA", "#EF4444", 0.22, "subtle", "editorial", [storyTop, storyStage, countdownSpecs, ctaBar])
storyTop = MetaStrip("DROP COUNTDOWN", "00:45:12", "ONLINE ONLY", true, true, "#FAFAFA")
storyStage = LayeredStage(repeatBg, centerCard, storyBadge)
repeatBg = KineticRepeat("MIDNIGHT DROP", 7, "bebas", "outline", "#27272A")
centerCard = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "crimson-noir", "pill", 1.22, "CAPSULE 06")
storyBadge = StickerBadge("R", "LIMITED ACCESS", "rating-box", "#EF4444", "#FFFFFF", -4)
countdownSpecs = SpecTable(["01 | BOMBER JACKET", "02 | CARGO DENIM", "03 | BEANIE PACK"], "index", 1, "#FAFAFA33", "#FAFAFA")
ctaBar = DisplayType("SHOP THE DROP →", "unbounded", "md", "solid", "#EF4444", "normal", "center")`,
  },
  {
    id: 'streetwear-mustard-drop',
    title: 'Streetwear Mustard Drop',
    category: 'streetwear',
    styleTag: 'Streetwear / Mustard',
    format: 'poster-4x5',
    description: 'Industrial ochre/mustard drop poster featuring a solid black left vertical bar, torn dither-mono photography, giant Bebas headline, red R-rated box, and bottom hazard strip.',
    program: `root = Canvas("poster-4x5", "#E6A817", "#111111", "#DC2626", 0.24, "subtle", "none", [mustardStage])
mustardStage = LayeredStage(leftRailWrap, mainDropGrid, hazardFooter)
leftRailWrap = Adjust(blackRail, -44, 0, 0.14, 1.04, 0, 1)
blackRail = GeoShape("checker", "#111111", "#111111", 1, "normal")
mainDropGrid = EditorialGrid(2, 1, "tight", null, [railTextWrap, dropContent])
railTextWrap = Adjust(railLabel, -19, 0, 1, 1, 0, 2)
railLabel = VerticalType("WINTER COLLECTION // 26", "mono", "md", "#FFFFFF", "0.2em", "left")
dropContent = EditorialGrid(1, 3, "tight", null, [topHeadline, tornShot, dropBadgeRow])
topHeadline = DisplayType("DON'T BLINK", "bebas", "giant", "solid", "#111111", "normal", "right")
tornShot = PhotoFrame("/src/assets/images/brutalist_coupe_auto_1797496029736.jpg", "cover", "dither-mono", "torn", 1.38, null)
dropBadgeRow = StickerBadge("R // LIMITED 150", "WORLDWIDE DROP", "rating-box", "#DC2626", "#FFFFFF", -2)
hazardFooter = Adjust(cautionTape, 0, 0, 1, 1, 0, 3)
cautionTape = StickerBadge("CAUTION", "HEAVYWEIGHT DROP 26", "hazard", "#111111", "#E6A817", 0)`,
  },
  {
    id: 'heavyweight-drop',
    title: 'Heavyweight Drop',
    category: 'streetwear',
    styleTag: 'Streetwear / Lookbook',
    format: 'poster-4x5',
    description: 'Concrete-grey hard-flash streetwear lookbook topped by giant Anton HEAVY typography, electric orange 480 GSM sticker badge, barcode, and grunge grain.',
    program: `root = Canvas("poster-4x5", "#C9C7C1", "#0A0A0A", "#FF4D00", 0.22, "none", "none", [dropStage, tex])
dropStage = LayeredStage(modelShot, dropOverlay, null)
modelShot = PhotoFrame("/src/assets/images/a13_heavyweight_drop_1797848414547.jpg", "cover", "none", "rect", 1.12, null, 50, 38, 1.02, false, "bottom", 0.5, 0.22, "normal")
dropOverlay = EditorialGrid(1, 2, "tight", null, [topBand, bottomBand])
topBand = EditorialGrid(2, 1, "tight", null, [heavyWord, gsmBadge])
heavyWord = DisplayType("HEAVY", "anton", "giant", "solid", "#0A0A0A", "normal", "left")
gsmBadge = StickerBadge("480 GSM", "DROP 003", "pill", "#FF4D00", "#FFFFFF", -6)
bottomBand = EditorialGrid(2, 1, "tight", null, [dropSpec, dropCode])
dropSpec = EditorialCopy("480 GSM / Drop 003 / limited", 1, false, "xs", "#FFFFFF", true)
dropCode = BarcodeTag("HD-480-003", "LIMITED RUN", "#FFFFFF", "horizontal")
tex = TextureOverlay("grunge", 0.16, "#0A0A0A", "multiply")`,
  },
  {
    id: 'cut-and-paste',
    title: 'Cut & Paste',
    category: 'streetwear',
    styleTag: 'Streetwear / Torn Collage',
    format: 'poster-2x3',
    description: 'Scanned mixed-media kraft-paper zine collage with cobalt Syne headline, hand-drawn rough circle mark, sticker badge, and paper-fold texture.',
    program: `root = Canvas("poster-2x3", "#D8C7A3", "#171717", "#1F4BD8", 0.34, "none", "editorial", [topMeta, collageBento, titleRow, footBar, tex])
topMeta = MetaStrip("ZINE NO. 7", "OFF SCRIPT", "THRIFTED", true, true, "#171717")
collageBento = BentoPoster(1, 1.2, 0.8, "#17171733", [collageShot])
collageShot = PhotoFrame("/src/assets/images/a14_cut_and_paste_1797848403812.jpg", "cover", "none", "rect", 1.1, null, 50, 48, 1.02, false, "none", 0, 0.18, "normal")
titleRow = EditorialGrid(2, 1, "tight", null, [scriptHead, markBadge])
scriptHead = DisplayType("OFF SCRIPT", "syne", "xl", "solid", "#1F4BD8", "normal", "left")
markBadge = EditorialGrid(2, 1, "tight", null, [zineCircle, zineBadge])
zineCircle = RoughMark("circle", "#1F4BD8", 3)
zineBadge = StickerBadge("NO. 07", "ZINE", "stamp", "#171717", "#D8C7A3", -8)
footBar = MetaStrip("zine no. 7 — thrifted, not bought new", "", "ARCHIVAL", true, false, "#171717")
tex = TextureOverlay("paper-fold", 0.24, "#171717", "multiply")`,
  },
  {
    id: 'concrete-pink-disc',
    title: 'Concrete & Pink Orb',
    category: 'streetwear',
    styleTag: 'Streetwear / Brutalist Accent',
    format: 'poster-2x3',
    description: 'Stark monochrome brutalist skyscraper punctuated by a single hot-pink geometric disc, bold Oswald headline, and tilted MarqueeBand.',
    program: `root = Canvas("poster-2x3", "#ECEAE4", "#111111", "#FF2E88", 0.18, "none", "none", [orbStage, tex])
orbStage = LayeredStage(towerPhoto, pinkDisc, typeOverlay)
towerPhoto = PhotoFrame("/src/assets/images/v22_concrete_tower_pink_1797851936224.jpg", "cover", "mono-contrast", "rect", 1.18, null, 45, 50, 1.02, false, "none", 0, 0.12, "normal")
pinkDisc = Adjust(discShape, 24, -14, 0.56, 0.56, 0, 2)
discShape = GeoShape("circle", "#FF2E88", "transparent", 0.96, "multiply")
typeOverlay = EditorialGrid(1, 3, "tight", null, [topBar, midWord, botRibbon])
topBar = MetaStrip("CONCRETE STUDY 08", "TOWER", "MONO + PINK", false, true, "#111111")
midWord = DisplayType("STATIC SKY", "oswald", "giant", "solid", "#111111", "normal", "right")
botRibbon = MarqueeBand("CITY ARCHIVE // FALL 26", "bricolage", "#111111", "#FF2E88", "•", -2, "sm")
tex = TextureOverlay("grunge", 0.14, "#111111", "multiply")`,
  },
  {
    id: 'tokyo-dusk-polaroid',
    title: 'Tokyo Dusk Scrapbook',
    category: 'streetwear',
    styleTag: 'Collage / Polaroid Zine',
    format: 'poster-4x5',
    description: 'Warm kraft paper scrapbook poster pinning a rain-slicked Tokyo crosswalk PolaroidCard with translucent masking TapeStrips and DM Serif caption.',
    program: `root = Canvas("poster-4x5", "#E8DFD1", "#1B1917", "#D9381E", 0.28, "subtle", "none", [topBar, cardStage, footRow, tex])
topBar = MetaStrip("TRAVEL ROLL #14", "TOKYO NIGHTS", "35MM PORTRA", true, true, "#1B1917")
cardStage = LayeredStage(paperGrid, mainPolaroid, tapeWrap)
paperGrid = GeoShape("grid-mesh", "#1B191714", "transparent", 0.8, "normal")
mainPolaroid = Adjust(tokyoCard, 0, 0, 0.94, 0.94, -4, 2)
tokyoCard = PolaroidCard("/src/assets/images/v22_polaroid_street_dusk_1797851886641.jpg", "Shibuya crossing after rain", "19:42 · ROLL 14", "#FCFBF7", "#1B1917", -2, "none", "square")
tapeWrap = Adjust(pinTape, -2, -32, 0.42, 1, 8, 4)
pinTape = TapeStrip("masking", "#DFC99B", 6, "md", "TKY-14")
footRow = EditorialGrid(2, 1, "tight", null, [footHead, stampMark])
footHead = DisplayType("Wet Asphalt", "dmserif", "xl", "italic-serif", "#1B1917", "normal", "left")
stampMark = StickerBadge("ISSUE 14", "FILM", "stamp", "#D9381E", "#FCFBF7", 9)
tex = TextureOverlay("paper-fold", 0.22, "#1B1917", "multiply")`,
  },
  {
    id: 'flash-concrete-drop',
    title: 'Raw Concrete Drop',
    category: 'streetwear',
    styleTag: 'Streetwear / Lookbook',
    format: 'poster-4x5',
    description: 'Hard-flash editorial skate portrait overlaid with bold Bricolage Grotesque drop headline, diagonal hazard TapeStrip, and compact garment spec table.',
    program: `root = Canvas("poster-4x5", "#C7C8C4", "#111111", "#FF4D00", 0.2, "none", "none", [dropStage, tex])
dropStage = LayeredStage(skaterPhoto, dropOverlay, null)
skaterPhoto = PhotoFrame("/src/assets/images/v22_skater_flash_1797851887944.jpg", "cover", "none", "rect", 1.14, null, 50, 44, 1.02, false, "bottom", 0.62, 0.16, "normal")
dropOverlay = EditorialGrid(1, 3, "tight", null, [headBand, tapeAccent, botGrid])
headBand = EditorialGrid(2, 1, "tight", null, [bigDrop, dropTag])
bigDrop = DisplayType("DROP 04", "bricolage", "giant", "solid", "#111111", "normal", "left")
dropTag = StickerBadge("HEAVYWEIGHT", "520 GSM", "pill", "#FF4D00", "#111111", 6)
tapeAccent = Adjust(washiBar, 26, -8, 0.48, 1, -12, 3)
washiBar = TapeStrip("scotch", "#FF4D00", -8, "sm", "LIMITED")
botGrid = EditorialGrid(2, 1, "tight", null, [subCopy, garmentSpecs])
subCopy = DisplayType("BUILT FOR CONCRETE.", "oswald", "lg", "solid", "#FFFFFF", "normal", "left")
garmentSpecs = SpecTable(["FIT | BOXY OVERSIZED", "STOCK | 150 UNITS", "RELEASE | FRIDAY"], "specs", 1, "#FFFFFF44", "#FFFFFF")
tex = TextureOverlay("grunge", 0.12, "#111111", "multiply")`,
  },
];
