import type { EgakuPreset } from './types';

export const EGAKU_PRESETS: EgakuPreset[] = [
  {
    id: 'swiss-editorial',
    title: 'Swiss Editorial Poster',
    category: 'Editorial / Bauhaus',
    format: 'poster-2x3',
    description: 'Constructivist grid with Anton + Instrument Serif, Bauhaus geometry, barcode, and CMYK crop marks.',
    program: `root = Canvas("poster-2x3", "#F3EFE6", "#111111", "#D92B2B", 0.22, "subtle", "editorial", [crops, topMeta, heroTitle, subTitle, bauhausGrid, bottomGrid, footMeta])
crops = CropMarks("cmyk", "#111111")
topMeta = MetaStrip("KUNSTHALLE BASEL", "EXHIBITION NO. 42", "1968 — 2026", true, true, "#111111")
heroTitle = DisplayType("FORM FOLLOWS GRID", "anton", "giant", "solid", "#111111", "normal", "left")
subTitle = DisplayType("Constructive Typography & Spatial Rhythm", "serif", "md", "italic-serif", "#D92B2B", "normal", "left")
bauhausGrid = EditorialGrid(3, 1, "tight", "#11111133", [shapeOne, shapeTwo, copyCol])
shapeOne = GeoShape("sunburst", "#D92B2B", "#F3EFE6", 0.95, "multiply")
shapeTwo = GeoShape("circle", "#111111", "transparent", 0.92, "normal")
copyCol = EditorialCopy("Every proportion in the typographic field obeys an invisible mathematical module. Hairline rules, asymmetric tension, and unhurried whitespace govern visual authority.", 1, false, "sm", "#111111", false)
bottomGrid = EditorialGrid(2, 1, "normal", "#11111133", [manifesto, serial])
manifesto = EditorialCopy("LECTURE SERIES · AUDITORIUM B · THURSDAY 19:00 · FREE ADMISSION FOR STUDENTS & ARCHIVISTS", 2, false, "xs", "#111111", true)
serial = BarcodeTag("4902-SWISS-042", "ARCHIVAL PRINT // 042", "#111111", "horizontal")
footMeta = MetaStrip("SWISS INTERNATIONAL STYLE", "SPECIMEN B", "EDITION 01/250", true, false, "#111111")`,
  },
  {
    id: 'manga-cinema',
    title: 'Manga / Cinema Split Poster',
    category: 'Cinema / Tokyo Noir',
    format: 'poster-2x3',
    description: 'Crimson-noir duotone cinema plate with vertical Japanese spine typography and 35mm print stamp.',
    program: `root = Canvas("poster-2x3", "#0B090A", "#F5ECEE", "#E11D48", 0.34, "bold", "editorial", [crops, headerStrip, mainSplit, titleRow, footerStrip])
crops = CropMarks("corners", "#F5ECEE")
headerStrip = MetaStrip("SHINJUKU PICTURE HOUSE", "35MM NITRATE PRINT", "DIR. K. TAKAHASHI", true, true, "#F5ECEE")
mainSplit = EditorialGrid(4, 1, "tight", "#F5ECEE26", [panelLeft, panelPhoto, panelPhoto2, spineCol])
panelLeft = EditorialGrid(1, 3, "tight", "#F5ECEE22", [actBadge, actCopy, actRough])
actBadge = StickerBadge("FOURTH NIGHT", "LIMITED SCREENING", "stamp", "#E11D48", "#F5ECEE", -6)
actCopy = EditorialCopy("Rain falls across Kabukicho as neon reflections fracture along wet asphalt. A solitary detective waits beneath the shuttered awning.", 1, true, "sm", "#F5ECEE", false)
actRough = RoughMark("underline", "#E11D48", 2.5)
panelPhoto = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "crimson-noir", "rect", 1.25, "SCENE 04 // RAIN")
panelPhoto2 = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "mono-contrast", "diagonal", 1.35, "CLOSE STUDY")
spineCol = VerticalType("東京深夜映画祭・第四夜「雨と影」", "jp", "lg", "#E11D48", "0.24em", "right")
titleRow = DisplayType("SHADOW IN THE RAIN", "anton", "xl", "extrude", "#F5ECEE", "normal", "left")
footerStrip = MetaStrip("MONO SOUND · 118 MIN", "SCREENING 23:30", "TOHO ARCHIVE SERIES", true, false, "#F5ECEE")`,
  },
  {
    id: 'text-behind-subject',
    title: 'Text-Behind-Subject Botanical',
    category: 'Editorial / Layered',
    format: 'poster-4x5',
    description: '3-layer Z-index composition placing giant stretched display typography behind a sculptural botanical subject.',
    program: `root = Canvas("poster-4x5", "#0E1112", "#EFEAE0", "#D9A05B", 0.25, "none", "editorial", [crops, topBar, stage, bottomBar])
crops = CropMarks("corners", "#EFEAE0")
topBar = MetaStrip("MUSEUM OF BOTANY", "MONOGRAPH SERIES", "VOL. IX", false, true, "#EFEAE0")
stage = LayeredStage(backText, subjectPhoto, frontOverlay)
backText = EditorialGrid(1, 3, "tight", null, [backLine1, backLine2, backLine3])
backLine1 = DisplayType("NOCTURNE", "anton", "giant", "stretched", "#D9A05B", "normal", "center")
backLine2 = KineticRepeat("CALLA LILY", 3, "syne", "outline", "#EFEAE0")
backLine3 = DisplayType("BOTANICA", "anton", "giant", "solid", "#EFEAE0", "normal", "center")
subjectPhoto = PhotoFrame("/src/assets/images/botanical_still_life_1797496026477.jpg", "cover", "none", "rect", 1.24, null)
frontOverlay = EditorialGrid(2, 1, "normal", null, [frontLeft, frontRight])
frontLeft = DisplayType("Silence in White", "serif", "md", "italic-serif", "#EFEAE0", "normal", "left")
frontRight = EditorialCopy("Zantedeschia aethiopica studied under single-source overhead tungsten light. Plate 14 from the winter herbarium folio.", 1, false, "xs", "#EFEAE0", true)
bottomBar = MetaStrip("PLATE 14 / 40", "WINTER HERBARIUM", "CURATED ARCHIVE", true, false, "#EFEAE0")`,
  },
  {
    id: 'grid-car-editorial',
    title: 'Grid Car Editorial Poster',
    category: 'Automotive / Brutalist',
    format: 'poster-2x3',
    description: '4-column sliced automotive photography with brutalist condensed type and technical spec strip.',
    program: `root = Canvas("poster-2x3", "#EAEAE4", "#121212", "#E63B2E", 0.2, "subtle", "editorial", [crops, topStrip, carTitle, carPanels, specGrid, bottomStrip])
crops = CropMarks("blueprint", "#121212")
topStrip = MetaStrip("CHASSIS CODE: AX-86", "BRUTALIST PAVILION", "HOMOLOGATION SPEC", true, true, "#121212")
carTitle = DisplayType("APEX TURBO 86", "anton", "giant", "solid", "#121212", "normal", "left")
carPanels = SplitPanels(4, "vertical", 1.3, "/src/assets/images/brutalist_coupe_auto_1797496029736.jpg", "mono-contrast", 0, [])
specGrid = EditorialGrid(3, 1, "tight", "#12121233", [specCol1, specCol2, specCol3])
specCol1 = EditorialCopy("ENGINE: 1.8L FLAT-FOUR TURBOCHARGED // 145 PS @ 5200 RPM // 5-SPEED MANUAL", 1, false, "xs", "#121212", true)
specCol2 = RoughMark("arrow", "#E63B2E", 2.8)
specCol3 = BarcodeTag("JP-1986-XT86", "SERIAL // 0086-GT", "#121212", "horizontal")
bottomStrip = MetaStrip("WEDGE AERODYNAMICS · CD 0.29", "TOKYO TEST TRACK", "ISSUE 12", true, false, "#121212")`,
  },
  {
    id: 'food-promo-poster',
    title: 'Food & Promo Poster',
    category: 'Hospitality / Promo',
    format: 'poster-4x5',
    description: 'Rhythmic KineticRepeat backdrop, arch-clipped matcha photography, and rotated starburst discount sticker.',
    program: `root = Canvas("poster-4x5", "#F7F2E8", "#18241C", "#D9381E", 0.2, "subtle", "editorial", [topMeta, promoHead, promoStage, promoFooter])
topMeta = MetaStrip("KISSA KYOTO", "CEREMONIAL UJI MATCHA", "DAILY 08:00 — 16:00", true, true, "#18241C")
promoHead = DisplayType("MORNING MATCHA RITUAL", "syne", "lg", "solid", "#18241C", "normal", "center")
promoStage = LayeredStage(repeatBg, dishFrame, badgeOverlay)
repeatBg = KineticRepeat("MATCHA", 6, "anton", "outline", "#1F5132")
dishFrame = PhotoFrame("/src/assets/images/artisan_matcha_editorial_1797496028254.jpg", "cover", "none", "arch", 1.08, "UJI TIRAMISU + ESPRESSO")
badgeOverlay = EditorialGrid(2, 1, "normal", null, [promoSpacer, promoSticker])
promoSpacer = EditorialCopy("STONE-MILLED FIRST HARVEST", 1, false, "xs", "#18241C", true)
promoSticker = StickerBadge("25% OFF", "BEFORE 11AM", "starburst", "#D9381E", "#FFFFFF", -10)
promoFooter = MetaStrip("214 NAKAGYO WARD", "WALK-INS WELCOME", "VALID THIS SEASON", true, false, "#18241C")`,
  },
  {
    id: 'hardware-mixed-media',
    title: 'Hardware / Mixed-Media Editorial',
    category: 'Industrial / Nothing',
    format: 'poster-4x5',
    description: 'Monochrome dot-matrix BentoPoster hardware spec sheet with RoughMark annotations and barcode tag.',
    program: `root = Canvas("poster-4x5", "#EFEFE9", "#111111", "#D92B2B", 0.16, "bold", "editorial", [crops, topMeta, hwTitle, hwBento, hwFoot])
crops = CropMarks("corners", "#111111")
topMeta = MetaStrip("FIELD AUDIO INSTRUMENT", "MODEL C-24", "88.2 KHZ / 24-BIT", true, true, "#111111")
hwTitle = DisplayType("ANALOG FIELD SYNTH", "mono", "lg", "solid", "#111111", "normal", "left")
hwBento = BentoPoster(2, 1.8, 1.4, "#11111144", [photoCard, specCard, iconCard, barcodeCard])
photoCard = PhotoFrame("/src/assets/images/minimal_audio_hardware_1797496028006.jpg", "cover", "mono-contrast", "rect", 1.15, "REV 2.4 PROTOTYPE")
specCard = EditorialGrid(1, 3, "tight", null, [specLabel, specCopy, specRough])
specLabel = StickerBadge("LIMITED RUN", "500 UNITS", "pill", "#111111", "#EFEFE9", 0)
specCopy = EditorialCopy("CNC milled anodized aluminum chassis with smoked polycarbonate window and tactile rotary encoders.", 1, false, "sm", "#111111", false)
specRough = RoughMark("circle", "#D92B2B", 2.6)
iconCard = EditorialGrid(2, 1, "tight", null, [dialIcon, dialMeta])
dialIcon = IconMark("lucide:sliders-horizontal", "lg", "#D92B2B", "transparent", "square")
dialMeta = EditorialCopy("DUAL PREAMP · LOW NOISE FLOOR · USB-C AUDIO", 1, false, "xs", "#111111", true)
barcodeCard = BarcodeTag("NS-FR24031-C24", "LONDON LAB // S.N. 031", "#111111", "horizontal")
hwFoot = MetaStrip("ENGINEERED FOR FIELD CAPTURE", "DOC 08", "ALL RIGHTS RESERVED", true, false, "#111111")`,
  },
  {
    id: 'youtube-thumbnail',
    title: 'YouTube Thumbnail',
    category: 'Digital / Video',
    format: 'thumb-16x9',
    description: 'High-contrast 16:9 split composition with giant punch headline, pill callout, and diagonal photo frame.',
    program: `root = Canvas("thumb-16x9", "#121212", "#F7F7F5", "#FF3B30", 0.14, "none", "editorial", [thumbGrid])
thumbGrid = EditorialGrid(2, 1, "normal", null, [leftCol, rightCol])
leftCol = EditorialGrid(1, 3, "tight", null, [badgeRow, mainHeadline, subStrip])
badgeRow = StickerBadge("DEEP DIVE", "EPISODE 14", "pill", "#FF3B30", "#FFFFFF", -2)
mainHeadline = DisplayType("WHY GRIDS BEAT TEMPLATES", "anton", "lg", "solid", "#F7F7F5", "normal", "left")
subStrip = MetaStrip("TYPOGRAPHY", "SYSTEMS", "28:14", true, false, "#F7F7F5")
rightCol = LayeredStage(rightBg, rightPhoto, rightFront)
rightBg = GeoShape("grid-mesh", "#FFFFFF22", "transparent", 0.8, "normal")
rightPhoto = PhotoFrame("/src/assets/images/studio_desk_wide_1797496028226.jpg", "cover", "none", "diagonal", 1.15, null)
rightFront = RoughMark("arrow", "#FF3B30", 3.4)`,
  },
  {
    id: 'minimalist-logo-sheet',
    title: 'Minimalist Brand Logo Sheet',
    category: 'Identity / Brand',
    format: 'logo-1x1',
    description: 'Precision brand construction sheet with stacked & horizontal LogoLockup, IconMark grid, and blueprint marks.',
    program: `root = Canvas("logo-1x1", "#F8F7F4", "#111111", "#C2410C", 0.12, "none", "editorial", [crops, topMeta, primaryLockup, constructionGrid, footMeta])
crops = CropMarks("blueprint", "#111111")
topMeta = MetaStrip("BRAND IDENTITY SHEET", "SCALE 1:1", "KOBO ARCHITECTURAL", true, true, "#111111")
primaryLockup = LogoLockup("lucide:compass", "KOBO LAB", "ARCHITECTURAL OBJECTS & PRINT", "stacked", "syne", "#111111", "#C2410C")
constructionGrid = BentoPoster(3, 2, 1.2, "#11111126", [markCell, horizCell, paletteCell])
markCell = IconMark("lucide:compass", "xl", "#111111", "#EFECE4", "circle")
horizCell = LogoLockup("lucide:compass", "KOBO", "TOKYO", "horizontal", "mono", "#111111", "#C2410C")
paletteCell = GeoShape("ring", "#C2410C", "#EFECE4", 1, "normal")
footMeta = MetaStrip("PRIMARY: #111111", "ACCENT: #C2410C", "PAPER: #F8F7F4", true, false, "#111111")`,
  },
  {
    id: 'anime-neon-split',
    title: 'Anime Neon Split Poster',
    category: 'Anime / Cinema',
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
    category: 'Anime / Editorial',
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
    category: 'Anime / Zine',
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
    id: 'manifesto-story-type',
    title: 'Typographic Manifesto Story',
    category: 'Digital / Typography',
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
];
