import type { EgakuPreset } from '../types';

export const ANIME_PRESETS: EgakuPreset[] = [
  {
    id: 'anime-neon-split',
    title: 'Anime Neon Split Poster',
    category: 'anime',
    styleTag: 'Anime / Cinema',
    format: 'poster-2x3',
    description: 'Four-slice crimson-noir anime cinema poster using real Wallhaven key art, vertical Japanese spine type, and a midnight red accent.',
    program: `root = Canvas("poster-2x3", "#07090F", "#F2F4F8", "#FF3D68", 0.3, "bold", "editorial", [crops, header, stage, titleRow, footer])
crops = CropMarks("corners", "#F2F4F8")
header = MetaStrip("NEON DISTRICT ARCHIVE", "KEY ART SERIES 01", "TOKYO / 02:14 AM", true, true, "#F2F4F8")
stage = SplitPanels(4, "vertical", 1.6, "https://w.wallhaven.cc/full/42/wallhaven-42kkgm.jpg", "crimson-noir", 0, [leftCol, null, null, spine])
leftCol = EditorialGrid(1, 2, "tight", "#F2F4F826", [stamp, copy])
stamp = StickerBadge("CASE 042", "MIDNIGHT CHAPTER", "stamp", "#FF3D68", "#07090F", -5)
copy = EditorialCopy("A rain-slicked crossing, a train that never stops, and one promise made under sodium light.", 1, true, "xs", "#F2F4F8", false)
spine = VerticalType("深夜アニメーション映画祭・第一夜", "jp", "md", "#FF3D68", "0.18em", "right")
titleRow = DisplayType("CROSSING AT MIDNIGHT", "anton", "xl", "extrude", "#F2F4F8", "normal", "left")
footer = MetaStrip("WALLHAVEN KEY ART // WHVN.CC/42KKGM", "SCREENING 24:00", "ARCHIVE PRINT 01/100", true, false, "#F2F4F8")`,
  },
  {
    id: 'anime-arch-cover',
    title: 'Anime Arch Magazine Cover',
    category: 'anime',
    styleTag: 'Anime / Editorial',
    format: 'poster-4x5',
    description: 'Layered magazine cover with arch-clipped real Wallhaven illustration, echo typography backdrop, and ruby sticker callout.',
    program: `root = Canvas("poster-4x5", "#0B1220", "#FFF7EC", "#FF5D73", 0.24, "subtle", "editorial", [crops, topBar, coverStage, bottomBar])
crops = CropMarks("cmyk", "#FFF7EC")
topBar = MetaStrip("MANGA ILLUSTRATION QUARTERLY", "ISSUE 09", "AUTUMN EDITION", true, true, "#FFF7EC")
coverStage = LayeredStage(echoBack, archPhoto, frontTitle)
echoBack = KineticRepeat("YORU", 5, "syne", "outline", "#2B3F63")
archPhoto = PhotoFrame("https://w.wallhaven.cc/full/9m/wallhaven-9moe1x.png", "cover", "none", "arch", 1.08, null)
frontTitle = EditorialGrid(2, 1, "normal", null, [titleStack, badgeCol])
titleStack = EditorialGrid(1, 3, "tight", null, [series, coverLine, subCopy])
series = StickerBadge("NEW ARC", "COVER STORY", "pill", "#FF5D73", "#0B1220", 0)
coverLine = DisplayType("YORU NO HOSHI", "serif", "lg", "italic-serif", "#FFF7EC", "normal", "left")
subCopy = EditorialCopy("A quiet observatory above the harbor keeps the last map of a vanishing sky.", 1, false, "xs", "#FFF7EC", true)
badgeCol = EditorialGrid(2, 1, "tight", null, [spacerCopy, cornerBadge])
spacerCopy = EditorialCopy("ART // WALLHAVEN 9MOE1X", 1, false, "xs", "#FF5D73", true)
cornerBadge = StickerBadge("LIMITED", "PRINT RUN", "starburst", "#FF5D73", "#0B1220", 8)
bottomBar = MetaStrip("WHVN.CC/9MOE1X", "ILLUSTRATION & TYPE", "PRINTED IN 2026", true, false, "#FFF7EC")`,
  },
  {
    id: 'anime-bento-zine',
    title: 'Anime Bento Zine Spread',
    category: 'anime',
    styleTag: 'Anime / Zine',
    format: 'poster-2x3',
    description: 'Modular BentoPoster zine layout with real Wallhaven art, mono metadata cards, vertical kana type, and a barcode colophon.',
    program: `root = Canvas("poster-2x3", "#F4EFE6", "#14110F", "#E0452C", 0.2, "subtle", "editorial", [crops, masthead, bento, footer])
crops = CropMarks("blueprint", "#14110F")
masthead = MetaStrip("ZINE CULTURE // VOL. 12", "ILLUSTRATION & ANIME", "WINTER 2026", true, true, "#14110F")
bento = BentoPoster(2, 1.4, 1, "#14110F33", [artPanel, sideStack, quoteCard, codeCard])
artPanel = PhotoFrame("https://w.wallhaven.cc/full/13/wallhaven-13vmo3.jpg", "cover", "none", "rect", 1.1, "PLATE 01")
sideStack = EditorialGrid(1, 3, "tight", null, [kanjiCol, sideTitle, sideCopy])
kanjiCol = VerticalType("夜明けのイラストレーション", "jp", "md", "#E0452C", "0.16em", "left")
sideTitle = DisplayType("BLUE HOUR", "syne", "md", "solid", "#14110F", "normal", "left")
sideCopy = EditorialCopy("Fan-made worlds, ink lines, and the quiet drama of early morning light across a harbor town.", 1, true, "xs", "#14110F", false)
quoteCard = DisplayType("STILL AWAKE", "anton", "lg", "stretched", "#E0452C", "normal", "center")
codeCard = EditorialGrid(1, 2, "tight", null, [barcode, sourceNote])
barcode = BarcodeTag("WH-13VMO3-2026", "ARCHIVE // KEY ART", "#14110F", "horizontal")
sourceNote = EditorialCopy("REAL ART SOURCE: WHVN.CC/13VMO3", 1, false, "xs", "#14110F", true)
footer = MetaStrip("MODULAR PRINT SYSTEM", "SPECIMEN 12", "NO DOWNLOADED ASSETS", true, false, "#14110F")`,
  },
  {
    id: 'manga-character-dossier',
    title: 'Manga Character Dossier',
    category: 'anime',
    styleTag: 'Manga / Character Sheet',
    format: 'poster-4x5',
    description: 'Off-white and black character profile sheet with Wallhaven anime artwork, vertical JP name, SpecTable stats, and barcode serial.',
    program: `root = Canvas("poster-4x5", "#F5F2EB", "#121212", "#D92B2B", 0.18, "subtle", "editorial", [crops, headStrip, mainSheet, footStrip])
crops = CropMarks("corners", "#121212")
headStrip = MetaStrip("CHARACTER DOSSIER // 07", "FILE: MITSUKI", "ARCHIVE SPEC", true, true, "#121212")
mainSheet = EditorialGrid(2, 1, "tight", "#12121233", [artCol, dataCol])
artCol = EditorialGrid(1, 2, "tight", "#12121226", [charPhoto, jpSpine])
charPhoto = PhotoFrame("https://w.wallhaven.cc/full/9m/wallhaven-9moe1x.png", "cover", "mono-contrast", "rect", 1.18, "FIG. 01")
jpSpine = VerticalType("三ツ木・観測者記録", "jp", "lg", "#D92B2B", "0.2em", "left")
dataCol = EditorialGrid(1, 4, "tight", "#12121226", [charName, charRole, charStats, charBarcode])
charName = DisplayType("MITSUKI ASA", "bebas", "xl", "solid", "#121212", "normal", "left")
charRole = StickerBadge("CLASS A", "UNIT 04", "rating-box", "#121212", "#F5F2EB", 0)
charStats = SpecTable(["HEIGHT | 164 CM", "SECTOR | HARBOR NORTH", "AFFINITY | NIGHT OPTICS", "STATUS | ACTIVE FIELD", "ORIGIN | WHVN.CC/9MOE1X"], "specs", 1, "#12121233", "#121212")
charBarcode = BarcodeTag("JP-ASA-007-A", "CHARACTER INDEX", "#121212", "horizontal")
footStrip = MetaStrip("MANGA PRODUCTION ARCHIVE", "PLATE 07/12", "DO NOT DISTRIBUTE", true, false, "#121212")`,
  },
  {
    id: 'crimson-arc-multi-panel',
    title: 'Crimson Arc Multi-Panel',
    category: 'anime',
    styleTag: 'Manga / Multi-Panel',
    format: 'poster-2x3',
    description: 'Intense crimson-noir 3-panel EditorialGrid manga spread with thick black gutters and a JP + Bebas headline block.',
    program: `root = Canvas("poster-2x3", "#09090B", "#F5F0EA", "#E11D48", 0.28, "bold", "editorial", [topMeta, titleBand, panelGrid, captionRow, footMeta])
topMeta = MetaStrip("CHAPTER 42 // FINAL ARC", "CRIMSON SPREAD", "RIGHT TO LEFT", true, true, "#F5F0EA")
titleBand = EditorialGrid(2, 1, "tight", "#F5F0EA2E", [jpBand, engTitle])
jpBand = VerticalType("紅の弧・最終章", "jp", "lg", "#E11D48", "0.18em", "left")
engTitle = DisplayType("CRIMSON ARC", "bebas", "giant", "extrude", "#F5F0EA", "normal", "left")
panelGrid = EditorialGrid(3, 1, "tight", "#09090B", [panelOne, panelTwo, panelThree])
panelOne = PhotoFrame("https://w.wallhaven.cc/full/42/wallhaven-42kkgm.jpg", "cover", "crimson-noir", "rect", 1.28, "01")
panelTwo = PhotoFrame("https://w.wallhaven.cc/full/13/wallhaven-13vmo3.jpg", "cover", "crimson-noir", "rect", 1.22, "02")
panelThree = PhotoFrame("https://w.wallhaven.cc/full/9m/wallhaven-9moe1x.png", "cover", "crimson-noir", "rect", 1.25, "03")
captionRow = EditorialCopy("Three simultaneous frames cut across the skyline. Ink contrast locks the pace at maximum tension. Sources: whvn.cc/42kkgm · whvn.cc/13vmo3 · whvn.cc/9moe1x.", 1, false, "xs", "#F5F0EA", true)
footMeta = MetaStrip("MANGA PRINT EDITION", "INK: K+R DUOTONE", "ISSUE 42", true, false, "#E11D48")`,
  },
  {
    id: 'cyber-anime-banner',
    title: 'Shibuya Acid Banner',
    category: 'anime',
    styleTag: 'Anime / Acid 3:1',
    format: 'banner-3x1',
    description: 'High-contrast 3:1 anime banner pairing mono-contrast SplitPanels key art with solid pitch black, razor acid-lime bar, Unbounded title, Japanese kana, and barcode.',
    program: `root = Canvas("banner-3x1", "#0C0C0E", "#F4F4F5", "#C6FF00", 0.16, "none", "none", [bannerGrid])
bannerGrid = EditorialGrid(2, 1, "none", "#C6FF00", [artZone, rightZone])
artZone = SplitPanels(3, "vertical", 1.2, "https://w.wallhaven.cc/full/42/wallhaven-42kkgm.jpg", "mono-contrast", -5, [])
rightZone = EditorialGrid(3, 1, "tight", null, [acidBar, mainText, jpTag])
acidBar = Adjust(limeRule, 0, 0, 0.24, 1, 0, 1)
limeRule = GeoShape("checker", "#C6FF00", "#C6FF00", 1, "normal")
mainText = EditorialGrid(1, 2, "tight", null, [bannerTitle, codeTag])
bannerTitle = DisplayType("SHIBUYA ACID", "unbounded", "lg", "solid", "#FFFFFF", "normal", "left")
codeTag = BarcodeTag("WH-42KKGM", "WHVN.CC/42KKGM", "#C6FF00", "horizontal")
jpTag = VerticalType("渋谷・酸性記録", "jp", "md", "#C6FF00", "0.2em", "right")`,
  },
  {
    id: 'neon-blade-diagonal',
    title: 'Neon Blade Diagonal',
    category: 'anime',
    styleTag: 'Anime / Acid Diagonal',
    format: 'poster-2x3',
    description: 'Deep obsidian upper-left and razor-sharp electric acid-lime lower-right diagonal split with vertical Anton type, Wallhaven anime figure, HUD reticle, and slanted kinetic headline.',
    program: `root = Canvas("poster-2x3", "#0A0A0B", "#B8FF00", "#B8FF00", 0.14, "none", "none", [bladeStage])
bladeStage = LayeredStage(limeZone, charLayer, hudLayer)
limeZone = Adjust(limeSlab, 24, 44, 2.2, 1.3, -34, 1)
limeSlab = GeoShape("checker", "#B8FF00", "#B8FF00", 1, "normal")
charLayer = Adjust(charFrame, 2, -2, 0.78, 0.9, 0, 2)
charFrame = PhotoFrame("https://w.wallhaven.cc/full/9m/wallhaven-9moe1x.png", "cover", "acid-obsidian", "diagonal", 1.3, null, 50, 35, 1, true)
hudLayer = EditorialGrid(1, 3, "tight", null, [topHud, midHud, botHud])
topHud = EditorialGrid(2, 1, "tight", null, [unitTag, reticleWrap])
unitTag = MetaStrip("UNIT 04 // WHVN.CC/9MOE1X", "", "", false, false, "#B8FF00")
reticleWrap = Adjust(reticleCircle, 28, -2, 0.42, 0.42, 0, 4)
reticleCircle = GeoShape("ring", "#B8FF00", "transparent", 0.95, "normal")
midHud = EditorialGrid(2, 1, "tight", null, [vertWrap, slantWrap])
vertWrap = Adjust(vertCode, -10, -4, 1.05, 1.05, 0, 3)
vertCode = VerticalType("NEON // 04", "anton", "xl", "#B8FF00", "0.14em", "left")
slantWrap = Adjust(bladeTitle, 2, 6, 0.96, 0.96, -14, 4)
bladeTitle = DisplayType("SPINNING BLADES", "anton", "xl", "slant-kinetic", "#0A0A0B", "normal", "right")
botHud = SpecTable(["SYS | BLADE-04", "CUT | -34 DEG", "INK | #0A0A0B / #B8FF00"], "specs", 3, "#0A0A0B44", "#0A0A0B")`,
  },
  {
    id: 'tokyo-neon-signage',
    title: 'Tokyo Neon Signage',
    category: 'anime',
    styleTag: 'Anime / Flat Neon Sign',
    format: 'poster-2x3',
    description: 'Pitch black architectural neon signage with flat electric-cyan and hot-magenta vertical frames, heavy vertical Japanese kanji, barcode strip, and sharp Unbounded footer.',
    program: `root = Canvas("poster-2x3", "#070709", "#FFFFFF", "#FF0055", 0.1, "none", "editorial", [topTag, signGrid, footTitle])
topTag = MetaStrip("SECTOR 09", "SIGNAGE PLATE", "FLAT INK", false, true, "#00F0FF")
signGrid = EditorialGrid(3, 1, "tight", "#00F0FF", [cyanStrip, magentaCenter, specStrip])
cyanStrip = EditorialGrid(1, 2, "tight", "#00F0FF", [kanaLeft, cyanCode])
kanaLeft = VerticalType("電脳東京・高電圧看板", "jp", "lg", "#00F0FF", "0.22em", "left")
cyanCode = StickerBadge("2099", "OPEN", "rating-box", "#00F0FF", "#070709", 0)
magentaCenter = EditorialGrid(1, 2, "tight", "#FF0055", [kanjiHero, centerMeta])
kanjiHero = VerticalType("未来の都市", "jp", "xl", "#FF0055", "0.18em", "left")
centerMeta = MetaStrip("NEO SHINJUKU", "NO. 88", "", true, false, "#FF0055")
specStrip = EditorialGrid(1, 2, "tight", "#00F0FF", [sideSpec, signBarcode])
sideSpec = SpecTable(["VOLT | 1200V", "GRID | 3-COL", "HUE | #00F0FF", "KEY | #FF0055"], "specs", 1, "#FFFFFF26", "#FFFFFF")
signBarcode = BarcodeTag("TYO-2099-NEON", "WHVN.CC/13VMO3", "#00F0FF", "vertical")
footTitle = DisplayType("CYBER DISTRICT 2099", "unbounded", "lg", "solid", "#FFFFFF", "normal", "center")`,
  },
  {
    id: 'crimson-handler',
    title: 'Crimson Handler',
    category: 'anime',
    styleTag: 'Anime / Brutalist',
    format: 'poster-2x3',
    description: 'Deep crimson brutalist anime poster with heavy halftone texture, giant Anton headline, vertical Japanese kanji, and contract barcode.',
    program: `root = Canvas("poster-2x3", "#B1060F", "#F2E9DC", "#0B0B0B", 0.28, "subtle", "none", [stage, crops, tex])
stage = LayeredStage(heroImg, frontCol, null)
heroImg = PhotoFrame("/src/assets/images/a01_crimson_handler_1797848272449.jpg", "cover", "crimson-noir", "rect", 1.18, null, 50, 42, 1.04, false, "top", 0.55, 0.34, "normal")
frontCol = EditorialGrid(1, 3, "tight", null, [topMeta, headRow, footBlock])
topMeta = MetaStrip("CONTRACT NO. 04", "CRIMSON HANDLER", "TERMS FINAL", false, true, "#F2E9DC")
headRow = EditorialGrid(2, 1, "tight", null, [obeyWord, jpCol])
obeyWord = DisplayType("OBEY", "anton", "giant", "solid", "#F2E9DC", "normal", "left")
jpCol = VerticalType("支配", "jp", "xl", "#0B0B0B", "0.24em", "right")
footBlock = EditorialGrid(2, 1, "tight", null, [contractNote, codeTag])
contractNote = EditorialCopy("Contract No. 04 — terms are final. Issued under seal.", 1, false, "xs", "#F2E9DC", true)
codeTag = BarcodeTag("CH-04-FINAL", "SEAL // 04", "#F2E9DC", "horizontal")
crops = CropMarks("corners", "#F2E9DC")
tex = TextureOverlay("halftone-dots", 0.14, "#0B0B0B", "multiply")`,
  },
  {
    id: 'twin-impact',
    title: 'Twin Impact',
    category: 'anime',
    styleTag: 'Anime / Shonen Split',
    format: 'poster-4x5',
    description: 'High-contrast diagonal split shonen key art with chromatic finish, slanted kinetic Anton headline, Japanese kanji, and scanline overlay.',
    program: `root = Canvas("poster-4x5", "#0A0A14", "#FFFFFF", "#FF5A1F", 0.16, "none", "editorial", [topMeta, splitArt, typeRow, footMark, tex])
topMeta = MetaStrip("ROUND FINAL", "NO RETREAT", "KEY ART 02", true, true, "#FFFFFF")
splitArt = SplitPanels(2, "vertical", 1.2, "/src/assets/images/a02_twin_impact_1797848269159.jpg", "chromatic", -6, [])
typeRow = EditorialGrid(2, 1, "tight", null, [limitHead, jpSub])
limitHead = DisplayType("LIMIT BREAK", "anton", "xl", "slant-kinetic", "#FF5A1F", "normal", "left")
jpSub = DisplayType("限界突破", "jp", "lg", "solid", "#FFFFFF", "normal", "right")
footMark = EditorialGrid(2, 1, "tight", null, [roundCopy, slashLine])
roundCopy = EditorialCopy("ROUND FINAL / NO RETREAT // DUAL IMPACT STUDY", 1, false, "xs", "#FFFFFF", true)
slashLine = RoughMark("underline", "#FF5A1F", 3.2)
tex = TextureOverlay("scanlines", 0.12, "#FFFFFF", "overlay")`,
  },
  {
    id: 'unit-zeroseven-dossier',
    title: 'Unit Zero-Seven Dossier',
    category: 'anime',
    styleTag: 'Anime / Mecha 9:16',
    format: 'story-9x16',
    description: 'Vertical tactical mecha dossier pairing full-body rain-soaked key art with blueprint crop marks, Japanese vertical callout, spec table, and scanlines.',
    program: `root = Canvas("story-9x16", "#0C1116", "#E8EEF2", "#FF7A00", 0.14, "none", "editorial", [topStrip, unitStage, specBlock, footRow, crops, tex])
topStrip = MetaStrip("TACTICAL DOSSIER", "UNIT 07", "ARMED", true, true, "#E8EEF2")
unitStage = LayeredStage(mechImg, sideOverlay, null)
mechImg = PhotoFrame("/src/assets/images/a03_unit_zeroseven_1797848270334.jpg", "cover", "none", "rect", 1.12, null, 50, 48, 1.18, false, "bottom", 0.7, 0.3, "normal")
sideOverlay = EditorialGrid(2, 1, "tight", null, [jpSpine, unitTitle])
jpSpine = VerticalType("機体番号 零七・戦術記録", "jp", "md", "#FF7A00", "0.2em", "left")
unitTitle = DisplayType("UNIT 07", "bebas", "giant", "solid", "#E8EEF2", "normal", "right")
specBlock = SpecTable(["HEIGHT | 14.2M", "STATUS | ARMED", "FRAME | MK-VII WHITE", "ZONE | TOKYO ALLEY"], "specs", 2, "#E8EEF233", "#E8EEF2")
footRow = BarcodeTag("U07-142M-TYO", "HEIGHT 14.2M // STATUS: ARMED", "#FF7A00", "horizontal")
crops = CropMarks("blueprint", "#E8EEF2")
tex = TextureOverlay("scanlines", 0.14, "#E8EEF2", "soft-light")`,
  },
  {
    id: 'sleeping-tide',
    title: 'Sleeping Tide',
    category: 'anime',
    styleTag: 'Anime / Pastel Dream',
    format: 'poster-4x5',
    description: 'Airy pastel anime portrait framed by floating ArcText, a frosted bottom-third GlassCard with script title, and soft dust grain.',
    program: `root = Canvas("poster-4x5", "#BFD9F5", "#22304F", "#FFB7D5", 0.14, "none", "none", [tideStage, tex])
tideStage = LayeredStage(tidePhoto, ringLayer, glassOverlay)
tidePhoto = PhotoFrame("/src/assets/images/a04_sleeping_tide_1797848268524.jpg", "cover", "none", "rect", 1.04, null, 50, 38, 1.02, false, "bottom", 0.24, 0.12, "normal")
ringLayer = Adjust(tideArc, 28, -28, 0.76, 0.76, -12, 2)
tideArc = ArcText("QUIET WATER · VOL. 01 · 夢の中 · ", "circle", "grotesk", "sm", "#22304F", "0.14em", 0)
glassOverlay = GlassCard(18, 0.62, "#FFFFFF", 0.55, 2, "editorial", [cardRow])
cardRow = EditorialGrid(2, 1, "tight", null, [dreamCopy, dreamBadge])
dreamCopy = EditorialGrid(1, 3, "none", null, [dreamHead, dreamSub, dreamJp])
dreamHead = DisplayType("dreaming", "script", "xl", "solid", "#22304F", "normal", "left")
dreamSub = EditorialCopy("vol. 01 — somewhere quiet", 1, false, "xs", "#22304F", false)
dreamJp = DisplayType("夢の中", "jp", "md", "solid", "#22304F", "normal", "left")
dreamBadge = StickerBadge("VOL. 01", "DREAMCORE", "pill", "#FFB7D5", "#22304F", -4)
tex = TextureOverlay("dust", 0.12, "#FFFFFF", "screen")`,
  },
  {
    id: 'ronin-fragments',
    title: 'Ronin Fragments',
    category: 'anime',
    styleTag: 'Anime / B&W Zine',
    format: 'poster-2x3',
    description: 'High-contrast black-and-white five-panel manga collage overlaid with photocopy texture, crimson ECHO title, vertical kanji, and hand-drawn mark.',
    program: `root = Canvas("poster-2x3", "#F1EEE7", "#111111", "#D7261E", 0.36, "subtle", "none", [zineStage, crops, tex])
zineStage = LayeredStage(mangaPlate, zineFront, null)
mangaPlate = PhotoFrame("/src/assets/images/a05_ronin_fragments_1797848275907.jpg", "cover", "dither-mono", "rect", 1.18, null, 50, 50, 1.02, false, "bottom", 0.62, 0.2, "normal")
zineFront = EditorialGrid(1, 2, "tight", null, [topBand, botBand])
topBand = EditorialGrid(2, 1, "tight", null, [issueMeta, jpEdge])
issueMeta = MetaStrip("ISSUE 05", "RONIN ZINE", "", false, false, "#D7261E")
jpEdge = VerticalType("残響", "jp", "xl", "#D7261E", "0.22em", "right")
botBand = EditorialGrid(2, 1, "tight", null, [echoWrap, markWrap])
echoWrap = EditorialGrid(1, 2, "none", null, [echoTitle, echoSub])
echoTitle = DisplayType("ECHO", "anton", "giant", "solid", "#D7261E", "normal", "left")
echoSub = EditorialCopy("Issue 05 / the road remembers", 1, false, "xs", "#F1EEE7", true)
markWrap = RoughMark("cross", "#D7261E", 3.5)
crops = CropMarks("corners", "#111111")
tex = TextureOverlay("photocopy", 0.22, "#111111", "multiply")`,
  },
  {
    id: 'voltage-kid',
    title: 'Voltage Kid',
    category: 'anime',
    styleTag: 'Anime / Acid Violet',
    format: 'poster-4x5',
    description: 'Deep violet shonen poster blending electric lime lightning artwork with giant Unbounded type, Japanese kanji, sticker badge, and halftone texture.',
    program: `root = Canvas("poster-4x5", "#1B0B3B", "#FFFFFF", "#C6FF00", 0.16, "none", "none", [voltStage, tex])
voltStage = LayeredStage(surgeBack, fighterPlate, voltFront)
surgeBack = Adjust(surgeWord, 0, -24, 1.04, 1.04, 0, 1)
surgeWord = DisplayType("SURGE", "unbounded", "giant", "solid", "#C6FF00", "normal", "center")
fighterPlate = PhotoFrame("/src/assets/images/a06_voltage_kid_1797848341526.jpg", "cover", "chromatic", "rect", 1.14, null, 50, 44, 1.04, false, "bottom", 0.68, 0.28, "lighten")
voltFront = EditorialGrid(2, 1, "tight", null, [chStack, voltBadge])
chStack = EditorialGrid(1, 2, "none", null, [chKanji, chCopy])
chKanji = DisplayType("覚醒", "jp", "lg", "solid", "#C6FF00", "normal", "left")
chCopy = EditorialCopy("Chapter 12: Overload", 1, false, "sm", "#FFFFFF", true)
voltBadge = StickerBadge("CH. 12", "OVERLOAD", "starburst", "#C6FF00", "#1B0B3B", -8)
tex = TextureOverlay("halftone-dots", 0.12, "#C6FF00", "screen")`,
  },
  {
    id: 'crimson-gaze-manga',
    title: 'Crimson Gaze',
    category: 'anime',
    styleTag: 'Manga / Crimson Ink',
    format: 'poster-2x3',
    description: 'Razor-sharp manga close-up with crimson-noir ink contrast, Dela Gothic One title, vertical kanji spine, viewfinder CrosshairHUD, and photocopy grain.',
    program: `root = Canvas("poster-2x3", "#09090B", "#F5F2EB", "#DC1E28", 0.22, "none", "none", [gazeStage, hud, tex])
gazeStage = LayeredStage(eyePhoto, frontOverlay, null)
eyePhoto = PhotoFrame("/src/assets/images/v22_crimson_manga_eye_1797851884006.jpg", "cover", "none", "rect", 1.24, null, 50, 42, 1.04, false, "bottom", 0.72, 0.34, "normal")
frontOverlay = EditorialGrid(1, 3, "tight", null, [topBar, midSpacer, botBlock])
topBar = MetaStrip("CH. 04 // INK STUDY", "赤眼", "EDITION 26", false, true, "#F5F2EB")
midSpacer = VerticalType("紅蓮の視線", "jp", "xl", "#DC1E28", "0.24em", "right")
botBlock = EditorialGrid(1, 2, "tight", null, [heroTitle, marqueeBar])
heroTitle = DisplayType("BLOOD INK", "dela", "giant", "solid", "#F5F2EB", "normal", "left")
marqueeBar = MarqueeBand("ORIGINAL MANGA PRESS", "oswald", "#DC1E28", "#F5F2EB", "✦", 0, "sm")
hud = CrosshairHUD("viewfinder", "#F5F2EB88", "FRAME 004", "ISO 3200", 2)
tex = TextureOverlay("photocopy", 0.16, "#09090B", "multiply")`,
  },
  {
    id: 'midnight-rooftop-blade',
    title: 'Rooftop Blade',
    category: 'anime',
    styleTag: 'Anime / Rain Noir',
    format: 'poster-4x5',
    description: 'Rain-soaked Tokyo rooftop swordswoman silhouette framed by Oswald condensed typography, crimson rim glow, and tactical crosshair overlay.',
    program: `root = Canvas("poster-4x5", "#0B0F14", "#F4F4F5", "#E11D48", 0.18, "none", "none", [roofStage, hud, tex])
roofStage = LayeredStage(roofPhoto, roofType, null)
roofPhoto = PhotoFrame("/src/assets/images/v22_rooftop_katana_1797851884618.jpg", "cover", "none", "rect", 1.12, null, 50, 56, 1.02, false, "top", 0.56, 0.32, "normal")
roofType = EditorialGrid(1, 3, "tight", null, [topRow, titleStack, botMeta])
topRow = MetaStrip("SHINJUKU ROOFTOP", "23:48 JST", "夜刃", false, false, "#E11D48")
titleStack = EditorialGrid(1, 2, "none", null, [mainHead, subLine])
mainHead = DisplayType("SILENT EDGE", "oswald", "giant", "solid", "#F4F4F5", "normal", "left")
subLine = DisplayType("Rain never washes away the blade.", "dmserif", "md", "italic-serif", "#E4E4E7", "normal", "left")
botMeta = MetaStrip("ORIGINAL ANIME KEY VISUAL", "REEL 02", "2026", true, false, "#CBD5E1")
hud = CrosshairHUD("crosshair", "#E11D4866", "LOCK // 01", "TOKYO", 1.5)
tex = TextureOverlay("dust", 0.14, "#F4F4F5", "screen")`,
  },
  {
    id: 'signal-idol-hud',
    title: 'Signal Idol 09',
    category: 'anime',
    styleTag: 'Anime / Cyber HUD',
    format: 'poster-4x5',
    description: 'Sleek futuristic studio portrait framed by cyan-silver CrosshairHUD brackets, Bricolage Grotesque headline, and tilted hazard tape strip.',
    program: `root = Canvas("poster-4x5", "#0A0E12", "#ECFEFF", "#22D3EE", 0.14, "none", "none", [cyberStage, hud, tex])
cyberStage = LayeredStage(idolPhoto, cyberOverlay, null)
idolPhoto = PhotoFrame("/src/assets/images/v22_cyber_idol_hud_1797851886740.jpg", "cover", "none", "rect", 1.1, null, 50, 34, 1.04, false, "bottom", 0.72, 0.28, "normal")
cyberOverlay = EditorialGrid(1, 3, "tight", null, [topStrip, tapeRow, bottomCopy])
topStrip = MetaStrip("FREQ 109.4 MHZ", "UNIT 09", "SIGNAL", false, true, "#22D3EE")
tapeRow = Adjust(tapeTag, -28, 12, 0.56, 1, -9, 3)
tapeTag = TapeStrip("hazard", "#22D3EE", -8, "sm", "ON AIR")
bottomCopy = EditorialGrid(2, 1, "tight", null, [nameWrap, specMini])
nameWrap = EditorialGrid(1, 2, "none", null, [idolHead, idolSub])
idolHead = DisplayType("KIRA // 09", "bricolage", "xl", "solid", "#ECFEFF", "normal", "left")
idolSub = EditorialCopy("Late-night synthetic broadcast from Sector 4.", 1, false, "xs", "#BAE6FD", true)
specMini = SpecTable(["BPM | 128", "CH | 09", "SYNC | OK"], "specs", 1, "#22D3EE44", "#ECFEFF")
hud = CrosshairHUD("box", "#22D3EE88", "CAM-09", "4K 60FPS", 2)
tex = TextureOverlay("halftone-dots", 0.1, "#22D3EE", "screen")`,
  },
  {
    id: 'hangar-sunset-94',
    title: 'Hangar Sunset 94',
    category: 'anime',
    styleTag: 'Anime / Retro 90s Story',
    format: 'story-9x16',
    description: 'Nostalgic 1990s cel-shaded pilot overlooking an amber sunset sky, topped with bold Dela Gothic One display type and warm film dust.',
    program: `root = Canvas("story-9x16", "#161B2E", "#FFF7ED", "#F97316", 0.24, "none", "none", [pilotStage, tex])
pilotStage = LayeredStage(pilotPhoto, pilotOverlay, null)
pilotPhoto = PhotoFrame("/src/assets/images/v22_retro_pilot_1797851934797.jpg", "cover", "none", "rect", 1.08, null, 50, 56, 1.02, false, "top", 0.58, 0.24, "normal")
pilotOverlay = EditorialGrid(1, 3, "tight", null, [topMeta, skyTitle, footRow])
topMeta = MetaStrip("OVA ARCHIVE 1994", "FLIGHT 07", "35MM CEL", false, true, "#FDBA74")
skyTitle = EditorialGrid(1, 2, "none", null, [ovaHead, ovaSub])
ovaHead = DisplayType("LAST SORTIE", "dela", "xl", "solid", "#FFF7ED", "normal", "center")
ovaSub = DisplayType("Golden hour at the old airfield", "dmserif", "md", "italic-serif", "#FED7AA", "normal", "center")
footRow = MarqueeBand("90S ANIMATION RETROSPECTIVE", "oswald", "#F97316", "#161B2E", "★", -2, "sm")
tex = TextureOverlay("dust", 0.2, "#FFF7ED", "screen")`,
  },
];
