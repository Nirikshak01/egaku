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
acidBar = Adjust(limeRule, -30, 0, 0.14, 1, 0, 1)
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
vertCode = VerticalType("NDENE // 04", "anton", "xl", "#B8FF00", "0.14em", "left")
slantWrap = Adjust(bladeTitle, 4, 26, 1, 1, -34, 4)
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
];
