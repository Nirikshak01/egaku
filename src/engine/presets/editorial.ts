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
leftTypeWrap = Adjust(typeStack, -14, -4, 1, 1, 0, 2)
typeStack = EditorialGrid(1, 3, "tight", null, [magTopLine, magDisplay, magScript])
magTopLine = MetaStrip("ISSUE 96", "WEEKEND", "", false, false, "#2B1B17")
magDisplay = DisplayType("Weekend Beauty", "playfair", "giant", "solid", "#2B1B17", "normal", "left")
magScript = DisplayType("slow morning rituals", "script", "xl", "solid", "#7A2E22", "normal", "left")
issueBadgeWrap = Adjust(magBottom, -16, 40, 1, 1, 0, 3)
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
issueTagWrap = Adjust(issueCorner, 26, 40, 1, 1, 0, 3)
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
colophonWrap = Adjust(pubMark, 0, 38, 1, 1, 0, 3)
pubMark = IconMark("lucide:book-open", "md", "#F5EFE2", "transparent", "none")`,
  },
];
