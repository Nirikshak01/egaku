import type { EgakuPreset } from '../types';

export const EDITORIAL_PRESETS: EgakuPreset[] = [
  {
    id: 'swiss-editorial',
    title: 'Swiss Editorial Poster',
    category: 'editorial',
    styleTag: 'Editorial / Bauhaus',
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
    id: 'text-behind-subject',
    title: 'Text-Behind-Subject Botanical',
    category: 'editorial',
    styleTag: 'Editorial / Layered',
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
    id: 'kyoto-travel-zine',
    title: 'Kyoto Travel Zine',
    category: 'editorial',
    styleTag: 'JP Magazine / Travel',
    format: 'poster-2x3',
    description: 'Authentic Japanese travel zine with vertical Noto Sans JP masthead, scenic top plate, multi-column essay, and SpecTable infobox.',
    program: `root = Canvas("poster-2x3", "#F5F0E6", "#1C1A17", "#B91C1C", 0.22, "subtle", "editorial", [topMast, heroBand, bodyGrid, infoBoxes, footBar])
topMast = MetaStrip("日本紀行 // KYOTO", "AUTUMN FOLIO", "NO. 018", true, true, "#1C1A17")
heroBand = EditorialGrid(3, 1, "tight", "#1C1A1726", [jpMast, scenicPhoto, leadCopy])
jpMast = VerticalType("京都静寂紀行・秋の記録", "jp", "lg", "#B91C1C", "0.24em", "left")
scenicPhoto = PhotoFrame("/src/assets/images/artisan_matcha_editorial_1797496028254.jpg", "cover", "none", "rect", 1.06, "NAKAGYO WARD")
leadCopy = EditorialCopy("Cedar alleys, stone lanterns, and quiet morning tea rooms tucked beside the Kamo river.", 1, true, "xs", "#1C1A17", false)
bodyGrid = EditorialCopy("From dawn walks across Higashiyama to late-afternoon temple gardens, every stop obeys the calm cadence of wood, moss, and paper screens.", 2, true, "sm", "#1C1A17", false)
infoBoxes = SpecTable(["01 | GINKAKU-JI PAVILION", "02 | UJI TEA HOUSE", "03 | PHILOSOPHER PATH", "04 | ARASHIYAMA BAMBOO"], "index", 2, "#1C1A1733", "#1C1A17")
footBar = MetaStrip("KYOTO TRAVEL GUIDE", "WINTER / AUTUMN", "¥1,400", true, false, "#1C1A17")`,
  },
  {
    id: 'weekend-beauty-mag',
    title: 'Weekend Beauty Mag',
    category: 'editorial',
    styleTag: 'Editorial / Blush Split',
    format: 'poster-4x5',
    description: 'Soft terracotta blush magazine cover with a full-height bleed photograph on the right and bold Playfair and script typography overlapping the edge.',
    program: `root = Canvas("poster-4x5", "#E8C5B5", "#2B1B17", "#7A2E22", 0.14, "none", "none", [blushStage])
blushStage = LayeredStage(bleedPhotoWrap, leftTypeWrap, issueBadgeWrap)
bleedPhotoWrap = Adjust(rightPhoto, 20, 0, 0.62, 1, 0, 1)
rightPhoto = PhotoFrame("/src/assets/images/botanical_still_life_1797496026477.jpg", "cover", "sepia-print", "rect", 1.08, null)
leftTypeWrap = Adjust(typeStack, 0, -4, 0.92, 0.92, 0, 2)
typeStack = EditorialGrid(1, 3, "tight", null, [magTopLine, magDisplay, magScript])
magTopLine = MetaStrip("ISSUE 96", "WEEKEND", "", false, false, "#2B1B17")
magDisplay = DisplayType("Weekend Beauty", "playfair", "giant", "solid", "#2B1B17", "normal", "left")
magScript = DisplayType("slow morning rituals", "script", "xl", "solid", "#7A2E22", "normal", "left")
issueBadgeWrap = Adjust(magBottom, 0, 0, 0.92, 0.92, 0, 3)
magBottom = EditorialCopy("BOTANICAL MIST · CLAY MASK · LINEN · CEDAR OIL", 1, false, "xs", "#2B1B17", true)`,
  },
  {
    id: 'modular-12-col-spec',
    title: 'Modular 12-Col Spec',
    category: 'editorial',
    styleTag: 'Swiss / Technical Grid',
    format: 'poster-2x3',
    description: 'Ultra-clean Swiss International Style specification poster with CMYK crop marks, red/black rules, BarcodeTag, and tight copy.',
    program: `root = Canvas("poster-2x3", "#F1EFEA", "#111111", "#E11D48", 0.16, "subtle", "editorial", [crops, metaTop, titleBar, moduleGrid, dataTable, bottomRow])
crops = CropMarks("cmyk", "#111111")
metaTop = MetaStrip("SWISS MODULE 12", "SYSTEM V2.7", "GRID RATIO 1:1.414", true, true, "#111111")
titleBar = DisplayType("MODULAR 12", "anton", "giant", "solid", "#111111", "normal", "left")
moduleGrid = EditorialGrid(3, 1, "tight", "#11111133", [blockRed, blockCopy, blockGeo])
blockRed = GeoShape("circle", "#E11D48", "transparent", 1, "normal")
blockCopy = EditorialCopy("Twelve equal vertical tracks govern margins, gutters, type baseline, and photographic crops with zero decorative noise.", 1, false, "xs", "#111111", false)
blockGeo = GeoShape("grid-mesh", "#111111", "transparent", 0.45, "normal")
dataTable = SpecTable(["COLUMNS | 12", "BASELINE | 8PX", "ACCENT | #E11D48", "TYPE | ANTON + MONO"], "specs", 2, "#11111133", "#111111")
bottomRow = EditorialGrid(2, 1, "normal", "#11111133", [colophon, barcode])
colophon = EditorialCopy("ARCHIVE SHEET // ZURICH INTERNATIONAL TYPOGRAPHY COLLECTION", 1, false, "xs", "#111111", true)
barcode = BarcodeTag("SW-12-2026", "DOC // M12", "#111111", "horizontal")`,
  },
  {
    id: 'old-money-editorial',
    title: 'Old Money Editorial',
    category: 'editorial',
    styleTag: 'Luxury / Espresso Cover',
    format: 'poster-4x5',
    description: 'Full-bleed warm espresso and charcoal luxury cover with oversized creamy-ivory Playfair masthead and subtle bottom-right issue tag.',
    program: `root = Canvas("poster-4x5", "#1C1917", "#F5EFE4", "#C8B39A", 0.18, "none", "none", [luxStage])
luxStage = LayeredStage(luxBackdrop, mastOverlay, issueTagWrap)
luxBackdrop = PhotoFrame("/src/assets/images/studio_desk_wide_1797496028226.jpg", "cover", "sepia-print", "rect", 1.24, null)
mastOverlay = Adjust(mastStack, 0, -24, 1.04, 1.04, 0, 2)
mastStack = EditorialGrid(1, 2, "none", null, [luxTitle, luxSub])
luxTitle = DisplayType("MAISON VÉRITÉ", "playfair", "giant", "solid", "#F5EFE4", "normal", "center")
luxSub = DisplayType("quiet luxury in wool & silk", "script", "lg", "solid", "#E5D5BE", "normal", "center")
issueTagWrap = Adjust(issueCorner, 0, 0, 0.94, 0.94, 0, 3)
issueCorner = MetaStrip("", "", "ISSUE VII · MILANO", false, false, "#F5EFE4")`,
  },
  {
    id: 'blossom-overprint',
    title: 'Blossom Overprint',
    category: 'editorial',
    styleTag: 'Editorial / Slate Blue',
    format: 'poster-4x5',
    description: 'Full-bleed dusty slate-blue poster placing giant parchment-cream split Anton lettering around a centered botanical photograph with a micro horizon MetaStrip.',
    program: `root = Canvas("poster-4x5", "#3E6990", "#EDE8D5", "#EDE8D5", 0.2, "none", "none", [blossomStage])
blossomStage = LayeredStage(topWordWrap, flowerCenter, frontBottom)
topWordWrap = Adjust(topWord, 0, -24, 1.12, 1.12, 0, 1)
topWord = DisplayType("BLOS", "anton", "giant", "solid", "#EDE8D5", "normal", "center")
flowerCenter = Adjust(flowerPlate, 0, 0, 0.56, 0.7, 0, 2)
flowerPlate = PhotoFrame("/src/assets/images/botanical_still_life_1797496026477.jpg", "cover", "none", "rect", 1.16, null)
frontBottom = EditorialGrid(1, 2, "tight", null, [horizonWrap, botWordWrap])
horizonWrap = Adjust(horizonMeta, 0, 0, 0.94, 0.94, 0, 3)
horizonMeta = MetaStrip("SPRING FOLIO", "NO. 08", "SLATE BLUE", false, false, "#EDE8D5")
botWordWrap = Adjust(botWord, 0, 24, 1.12, 1.12, 0, 3)
botWord = DisplayType("SOM", "anton", "giant", "solid", "#EDE8D5", "normal", "center")`,
  },
  {
    id: 'swiss-bauhaus-68',
    title: 'Swiss Bauhaus Poster 68',
    category: 'editorial',
    styleTag: 'Swiss / Bauhaus 68',
    format: 'poster-2x3',
    description: 'Pure red upper half and jet-black lower half exhibition poster intersected by cream geometric Bauhaus circles and left-aligned Kunsthalle Zürich grotesk typography.',
    program: `root = Canvas("poster-2x3", "#111111", "#F4F1EA", "#D92B2B", 0.16, "none", "none", [bauhausStage])
bauhausStage = LayeredStage(topRedHalf, geoOverlap, swissText)
topRedHalf = Adjust(redSlab, 0, -26, 1.04, 0.54, 0, 1)
redSlab = GeoShape("checker", "#D92B2B", "#D92B2B", 1, "normal")
geoOverlap = EditorialGrid(2, 1, "none", null, [creamCircleWrap, ringWrap])
creamCircleWrap = Adjust(creamCircle, -8, 0, 0.92, 0.92, 0, 2)
creamCircle = GeoShape("circle", "#F4F1EA", "transparent", 1, "normal")
ringWrap = Adjust(archRing, 10, 0, 0.92, 0.92, 0, 2)
archRing = GeoShape("ring", "#F4F1EA", "transparent", 1, "normal")
swissText = EditorialGrid(1, 3, "tight", null, [topDate, mainHall, bottomDates])
topDate = MetaStrip("1968", "EXHIBITION", "ZÜRICH", false, false, "#F4F1EA")
mainHall = Adjust(hallTitle, 0, 18, 0.92, 0.92, 0, 3)
hallTitle = DisplayType("KUNSTHALLE ZÜRICH", "grotesk", "xl", "solid", "#F4F1EA", "normal", "left")
bottomDates = SpecTable(["OPEN | 14.09 — 28.11", "HOURS | TUE–SUN 10–18", "HALL | 01–04"], "index", 3, "#F4F1EA33", "#F4F1EA")`,
  },
  {
    id: 'editorial-book-jacket',
    title: 'Editorial Book Jacket',
    category: 'editorial',
    styleTag: 'Editorial / Hardcover',
    format: 'poster-2x3',
    description: 'Deep Royal Terracotta hardcover book jacket with a wide warm-cream horizontal band, refined Playfair title, Caveat script author line, and publisher IconMark colophon.',
    program: `root = Canvas("poster-2x3", "#9E3422", "#F5EFE2", "#2B1B17", 0.2, "subtle", "none", [jacketStage])
jacketStage = LayeredStage(creamBandWrap, titleBand, colophonWrap)
creamBandWrap = Adjust(creamBand, 0, 0, 1.04, 0.56, 0, 1)
creamBand = GeoShape("checker", "#F5EFE2", "#F5EFE2", 1, "normal")
titleBand = Adjust(jacketCopy, 0, 0, 0.88, 0.5, 0, 2)
jacketCopy = EditorialGrid(1, 2, "tight", null, [bookTitle, bookAuthor])
bookTitle = DisplayType("THE ARCHITECTURE OF FORM", "playfair", "xl", "solid", "#2B1B17", "normal", "center")
bookAuthor = DisplayType("by Studio Egaku", "script", "lg", "solid", "#9E3422", "normal", "center")
colophonWrap = Adjust(pubMark, 0, 0, 1, 1, 0, 3)
pubMark = IconMark("lucide:book-open", "md", "#F5EFE2", "transparent", "none")`,
  },
  {
    id: 'red-sandstone',
    title: 'Red Sandstone',
    category: 'editorial',
    styleTag: 'Heritage / Delhi Editorial',
    format: 'poster-4x5',
    description: 'Symmetrical morning photograph of the Lahori Gate at Red Fort, Delhi, with serif DILLI masthead in the hazy sky, archive metadata, and paper-fold grain.',
    program: `root = Canvas("poster-4x5", "#E9DCC6", "#3B120C", "#A8321E", 0.2, "none", "none", [fortStage, crops, tex])
fortStage = LayeredStage(fortPhoto, fortOverlay, null)
fortPhoto = PhotoFrame("/src/assets/images/a11_red_sandstone_1797848402603.jpg", "cover", "none", "rect", 1.06, null, 50, 52, 1.02, false, "top", 0.3, 0.14, "normal")
fortOverlay = EditorialGrid(1, 2, "tight", null, [skyHeader, baseMeta])
skyHeader = EditorialGrid(1, 3, "none", null, [dilliWord, hindiTag, fortSub])
dilliWord = DisplayType("DILLI", "serif", "giant", "solid", "#3B120C", "normal", "center")
hindiTag = DisplayType("लाल क़िला", "serif", "md", "solid", "#A8321E", "normal", "center")
fortSub = EditorialCopy("Qila-e-Mubarak / completed 1648", 1, false, "xs", "#3B120C", true)
baseMeta = MetaStrip("LAHORI GATE", "DELHI HERITAGE", "1648", false, false, "#E9DCC6")
crops = CropMarks("corners", "#3B120C")
tex = TextureOverlay("paper-fold", 0.18, "#3B120C", "multiply")`,
  },
  {
    id: 'monolith-form',
    title: 'Monolith',
    category: 'editorial',
    styleTag: 'Fashion / High-Contrast Mono',
    format: 'poster-2x3',
    description: 'Stark pure-white high-fashion profile portrait with mono-contrast finish, oversized crimson-accented Playfair FORM title, CMYK crop marks, and subtle grunge.',
    program: `root = Canvas("poster-2x3", "#FFFFFF", "#000000", "#C8102E", 0.18, "none", "editorial", [topMeta, titleRow, modelFrame, footMeta, crops, tex])
topMeta = MetaStrip("AUTUMN STUDY", "12 LOOKS", "MONOLITH", true, true, "#000000")
titleRow = EditorialGrid(2, 1, "tight", null, [formWord, studyNote])
formWord = DisplayType("FORM", "playfair", "giant", "solid", "#000000", "normal", "left")
studyNote = DisplayType("Autumn study / 12 looks", "grotesk", "md", "solid", "#C8102E", "normal", "right")
modelFrame = PhotoFrame("/src/assets/images/a15_monolith_1797848404382.jpg", "cover", "mono-contrast", "rect", 1.18, null, 50, 42, 1.02, false, "none", 0, 0.06, "multiply")
footMeta = MetaStrip("PLATE 01 / 12", "ARCHIVAL MONO", "2026", true, false, "#000000")
crops = CropMarks("cmyk", "#000000")
tex = TextureOverlay("grunge", 0.12, "#000000", "multiply")`,
  },
  {
    id: 'atelier-quiet-form',
    title: 'Atelier Quiet Form',
    category: 'editorial',
    styleTag: 'Fashion / DM Serif Cover',
    format: 'poster-4x5',
    description: 'High-fashion Vogue-style cover pairing sunlit sculptural ivory tailoring with crisp DM Serif Display masthead and quiet editorial index.',
    program: `root = Canvas("poster-4x5", "#8B8E82", "#FAF8F3", "#1A1917", 0.14, "none", "none", [museStage, tex])
museStage = LayeredStage(musePhoto, museOverlay, null)
musePhoto = PhotoFrame("/src/assets/images/v22_muse_studio_1797852031419.jpg", "cover", "none", "rect", 1.08, null, 50, 32, 1.02, false, "top", 0.42, 0.18, "normal")
museOverlay = EditorialGrid(1, 3, "tight", null, [masthead, midVoid, footIndex])
masthead = EditorialGrid(1, 2, "none", null, [issueLine, coverTitle])
issueLine = MetaStrip("AUTUMN / WINTER", "ISSUE NO. 12", "MILAN", false, true, "#FAF8F3")
coverTitle = DisplayType("ATELIER", "dmserif", "giant", "solid", "#FAF8F3", "normal", "center")
midVoid = VerticalType("QUIET TAILORING · 2026", "mono", "sm", "#FAF8F3CC", "0.24em", "right")
footIndex = EditorialGrid(2, 1, "tight", null, [italicNote, lookMeta])
italicNote = DisplayType("Shadows of Linen", "dmserif", "md", "italic-serif", "#FAF8F3", "normal", "left")
lookMeta = SpecTable(["LOOK | 04 / 18", "FABRIC | RAW WOOL", "LIGHT | 14:20"], "specs", 1, "#FAF8F344", "#FAF8F3")
tex = TextureOverlay("dust", 0.1, "#FAF8F3", "screen")`,
  },
  {
    id: 'jaipur-stepwell-issue',
    title: 'Jaipur Stepwell',
    category: 'editorial',
    styleTag: 'Travel / Hindi Editorial',
    format: 'poster-2x3',
    description: 'Symmetrical Rajasthan sandstone stepwell paired with crisp Devanagari headline typography, warm cream framing, and DM Serif travel monograph copy.',
    program: `root = Canvas("poster-2x3", "#F3E8D7", "#23180F", "#B54A28", 0.18, "none", "editorial", [topMeta, archPhoto, titleStack, footSpecs, crops])
topMeta = MetaStrip("RAJASTHAN MONOGRAPH", "BAORI ARCHIVE", "INDIA", true, true, "#23180F")
archPhoto = PhotoFrame("/src/assets/images/v22_jaipur_stepwell_1797852159890.jpg", "cover", "none", "rect", 1.1, null, 50, 50, 1.02, false, "none", 0, 0.12, "normal")
titleStack = EditorialGrid(2, 1, "tight", null, [hindiTitle, engWrap])
hindiTitle = DisplayType("बावड़ी", "dmserif", "xl", "solid", "#B54A28", "normal", "left")
engWrap = EditorialGrid(1, 2, "none", null, [engTitle, engSub])
engTitle = DisplayType("STEPWELL", "oswald", "xl", "solid", "#23180F", "normal", "right")
engSub = EditorialCopy("Geometry carved beneath the desert sun.", 1, false, "xs", "#23180F", false)
footSpecs = MetaStrip("26.9124° N · 75.7873° E", "SANDSTONE", "ISSUE 09", true, false, "#23180F")
crops = CropMarks("corners", "#23180F")`,
  },
  {
    id: 'vermilion-tide-print',
    title: 'Vermilion Tide',
    category: 'editorial',
    styleTag: 'Print / Ink-Wash Botanical',
    format: 'poster-2x3',
    description: 'Minimalist vermilion and sumi ink jellyfish on warm washi paper with taped archival label, DM Serif display title, and riso speckle grain.',
    program: `root = Canvas("poster-2x3", "#F5F1E8", "#171615", "#C83226", 0.2, "none", "none", [inkStage, crops, tex])
inkStage = LayeredStage(jellyPhoto, inkOverlay, null)
jellyPhoto = PhotoFrame("/src/assets/images/v22_jellyfish_ink_1797852142933.jpg", "cover", "none", "rect", 1.08, null, 50, 48, 1.14, false, "none", 0, 0.06, "multiply")
inkOverlay = EditorialGrid(1, 3, "tight", null, [topBar, tapeNote, botStack])
topBar = MetaStrip("BOTANICAL INK SERIES", "PLATE 07", "水母", true, true, "#171615")
tapeNote = Adjust(washiStrip, 28, -6, 0.42, 1, 7, 3)
washiStrip = TapeStrip("washi", "#C83226", 6, "sm", "SUMI")
botStack = EditorialGrid(2, 1, "tight", null, [tideTitle, tideSpec])
tideTitle = DisplayType("Vermilion Tide", "dmserif", "xl", "italic-serif", "#C83226", "normal", "left")
tideSpec = EditorialCopy("Mineral pigment on handmade 210gsm kozo paper.", 1, false, "xs", "#171615", false)
crops = CropMarks("corners", "#171615")
tex = TextureOverlay("riso-speckle", 0.14, "#171615", "multiply")`,
  },
];
