import type { EgakuPreset } from '../types';

export const VINYL_PRESETS: EgakuPreset[] = [
  {
    id: 'obsidian-vinyl-sleeve',
    title: 'Obsidian Vinyl Sleeve',
    category: 'vinyl',
    styleTag: 'Vinyl / Obsidian',
    format: 'square-1x1',
    description: '12-inch dark record sleeve with AuraMesh metallic sheen, concentric vinyl ring disc, Unbounded title, and left Japanese Obi strip.',
    program: `root = Canvas("square-1x1", "#09090B", "#F4F4F5", "#94A3B8", 0.24, "subtle", "editorial", [crops, sleeveGrid])
crops = CropMarks("corners", "#F4F4F5")
sleeveGrid = EditorialGrid(2, 1, "tight", "#F4F4F526", [obiCol, mainSleeve])
obiCol = EditorialGrid(1, 2, "tight", "#F4F4F52E", [obiKanji, obiMeta])
obiKanji = VerticalType("黒曜石・第一集 限定盤", "jp", "md", "#94A3B8", "0.2em", "left")
obiMeta = BarcodeTag("JP-OBV-001", "¥3,850", "#F4F4F5", "vertical")
mainSleeve = LayeredStage(auraGlow, discRing, sleeveFront)
auraGlow = AuraMesh(["#334155", "#64748B", "#0F172A"], "radial", 0.9, 68)
discRing = GeoShape("ring", "#CBD5E1", "#09090B", 0.9, "screen")
sleeveFront = EditorialGrid(1, 3, "normal", null, [topMeta, artistTitle, sleeveFoot])
topMeta = MetaStrip("OBSIDIAN RECORDS", "12 INCH · 180G", "CAT. OBV-01", false, true, "#F4F4F5")
artistTitle = DisplayType("STATIC SILHOUETTE", "unbounded", "lg", "solid", "#F4F4F5", "normal", "left")
sleeveFoot = MetaStrip("STEREO 33⅓ RPM", "SIDE A / B", "TOKYO PRESS", true, false, "#94A3B8")`,
  },
  {
    id: 'false-awakening-ep',
    title: 'False Awakening EP',
    category: 'vinyl',
    styleTag: 'Vinyl / Brutalist',
    format: 'square-1x1',
    description: 'High-contrast crimson and paper brutalist EP cover with dither-mono artwork plate, circular ArcText stamp, and serial barcode.',
    program: `root = Canvas("square-1x1", "#F2EDE4", "#111111", "#C81E1E", 0.28, "bold", "editorial", [topStrip, epGrid, footStrip])
topStrip = MetaStrip("SUBTERRANEAN PRESS", "EP 004", "LIMITED 500 COPIES", true, true, "#111111")
epGrid = EditorialGrid(2, 1, "tight", "#11111133", [artStage, infoCol])
artStage = LayeredStage(artFrame, stampRing, null)
artFrame = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "dither-mono", "rect", 1.35, null)
stampRing = ArcText("FALSE AWAKENING · EP 004 · STEREO · ", "circle", "mono", "sm", "#C81E1E", "0.14em", -12)
infoCol = EditorialGrid(1, 4, "tight", "#11111126", [epTitle, epTag, epCopy, epCode])
epTitle = DisplayType("FALSE AWAKENING", "bebas", "xl", "solid", "#111111", "normal", "left")
epTag = StickerBadge("SIDE A", "45 RPM", "rating-box", "#C81E1E", "#FFFFFF", -2)
epCopy = EditorialCopy("Four analog tape sketches recorded between midnight and first train in Shimokitazawa.", 1, false, "xs", "#111111", false)
epCode = BarcodeTag("509970042026", "SR-004 // EP", "#111111", "horizontal")
footStrip = MetaStrip("MASTERED TO LACQUER", "33/45 RPM", "2026 EDITION", true, false, "#111111")`,
  },
  {
    id: 'after-hours-records',
    title: 'After Hours Records',
    category: 'vinyl',
    styleTag: 'Vinyl / Lo-Fi',
    format: 'square-1x1',
    description: 'Warm nostalgic lo-fi editorial album sleeve pairing italic Playfair and Caveat script over a matte-framed still life.',
    program: `root = Canvas("square-1x1", "#EFE8DC", "#2A211C", "#A45A3D", 0.22, "none", "editorial", [headBar, titleBlock, plate, noteRow, footBar])
headBar = MetaStrip("AFTER HOURS RECORDS", "VOL. 07", "HI-FI STEREO", true, true, "#2A211C")
titleBlock = EditorialGrid(1, 2, "none", null, [mainSerif, scriptSub])
mainSerif = DisplayType("Blue Velvet Room", "playfair", "xl", "italic-serif", "#2A211C", "normal", "center")
scriptSub = DisplayType("sessions after midnight", "script", "lg", "solid", "#A45A3D", "normal", "center")
plate = PhotoFrame("/src/assets/images/artisan_matcha_editorial_1797496028254.jpg", "cover", "matte-frame", "rect", 1.05, null)
noteRow = EditorialCopy("Recorded direct to quarter-inch tape in Kyoto. Pressed on warm cream heavyweight vinyl.", 1, true, "xs", "#2A211C", false)
footBar = MetaStrip("STEREO 33⅓ RPM", "SIDE A · 21:08", "AHR-007", true, false, "#2A211C")`,
  },
  {
    id: 'brutalist-gig-lineup',
    title: 'Brutalist Gig Lineup',
    category: 'vinyl',
    styleTag: 'Concert / Brutalist',
    format: 'poster-2x3',
    description: 'Raw underground concert poster with massive Anton venue type, tracklist-variant SpecTable lineup, and red RoughMark circle.',
    program: `root = Canvas("poster-2x3", "#E8E4DA", "#0E0E0E", "#DC2626", 0.3, "bold", "editorial", [crops, topMeta, venueHero, lineupStage, detailsRow, footMeta])
crops = CropMarks("corners", "#0E0E0E")
topMeta = MetaStrip("LIVE SHOW // ALL AGES", "DOORS 19:00", "NOV 14 · 2026", true, true, "#0E0E0E")
venueHero = DisplayType("CONCRETE HALL", "anton", "giant", "solid", "#0E0E0E", "normal", "left")
lineupStage = LayeredStage(lineupTable, markCircle, null)
lineupTable = SpecTable(["01 | KINETIC STATIC | 23:10", "02 | DEAD SIGNAL CLUB | 22:00", "03 | SUBSURFACE DUO | 21:00", "04 | TREMOR UNIT | 20:10", "05 | DJ H. KURODA | 19:00"], "tracklist", 1, "#0E0E0E44", "#0E0E0E")
markCircle = RoughMark("circle", "#DC2626", 3)
detailsRow = EditorialGrid(2, 1, "tight", "#0E0E0E33", [ticketBadge, addrCopy])
ticketBadge = StickerBadge("¥3,200", "ADVANCE + 1D", "hazard", "#DC2626", "#FFFFFF", -2)
addrCopy = EditorialCopy("BASEMENT B2, 4-12 SHIBUYA WARD. NO FLASH PHOTOGRAPHY. EARPLUGS AT DOOR.", 1, false, "xs", "#0E0E0E", true)
footMeta = MetaStrip("SOUND: KV2 AUDIO", "LIMITED 220 CAP", "POSTER #09", true, false, "#0E0E0E")`,
  },
  {
    id: 'blue-hour-side-ab',
    title: 'Blue Hour Side-A / Side-B',
    category: 'vinyl',
    styleTag: 'Vinyl / Liner Notes',
    format: 'poster-4x5',
    description: 'Back-cover vinyl tracklist and liner notes sheet using two-column EditorialGrid, SpecTable tracklists, duotone frame, and CropMarks.',
    program: `root = Canvas("poster-4x5", "#0E1624", "#E6ECF5", "#60A5FA", 0.2, "subtle", "editorial", [crops, topBar, headerLine, mainGrid, linerRow, footBar])
crops = CropMarks("blueprint", "#E6ECF5")
topBar = MetaStrip("BLUE HOUR LP — BACK COVER", "CAT. BH-2026", "STEREO 180G", true, true, "#E6ECF5")
headerLine = DisplayType("SIDE-A / SIDE-B", "bebas", "xl", "solid", "#E6ECF5", "normal", "left")
mainGrid = EditorialGrid(2, 1, "normal", "#E6ECF533", [tracksCol, sleeveArt])
tracksCol = EditorialGrid(1, 2, "tight", "#E6ECF526", [sideA, sideB])
sideA = SpecTable(["A1 | HARBOR FOG | 04:12", "A2 | SODIUM RAIN | 03:48", "A3 | LATE LOCAL | 05:21", "A4 | GLASS PIER | 04:05"], "tracklist", 1, "#E6ECF533", "#E6ECF5")
sideB = SpecTable(["B1 | LAST FERRY | 04:55", "B2 | STILL WATER | 03:32", "B3 | DAWN SIGNAL | 06:04", "B4 | BLUE HOUR | 02:58"], "tracklist", 1, "#E6ECF533", "#60A5FA")
sleeveArt = PhotoFrame("/src/assets/images/minimal_audio_hardware_1797496028006.jpg", "cover", "cobalt-cream", "rect", 1.15, "TAPE MASTER")
linerRow = EditorialCopy("Written, performed, and mixed at Studio Four between January and March. Lacquer cut at half speed for wide stereo separation.", 2, true, "xs", "#E6ECF5", false)
footBar = MetaStrip("ALL RIGHTS RESERVED", "MADE IN JAPAN", "BH-2026-LP", true, false, "#E6ECF5")`,
  },
  {
    id: 'techno-red-visor',
    title: 'Techno Red Visor',
    category: 'vinyl',
    styleTag: 'Club / Signal Red',
    format: 'poster-2x3',
    description: 'Deep matte teal-black club poster pairing a crimson-noir portrait upper stage with a punchy solid signal-red headline block, tight DJ lineup table, and barcode.',
    program: `root = Canvas("poster-2x3", "#0B1618", "#FFFFFF", "#FF2A1F", 0.22, "subtle", "none", [visorStage])
visorStage = LayeredStage(topPortrait, redBandBack, bottomContent)
topPortrait = Adjust(visorPhoto, 0, -18, 1, 0.66, 0, 1)
visorPhoto = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "crimson-noir", "rect", 1.38, null)
redBandBack = Adjust(redBlock, 0, 31, 1.04, 0.42, 0, 2)
redBlock = GeoShape("checker", "#FF2A1F", "#FF2A1F", 1, "normal")
bottomContent = Adjust(clubBlock, 0, 30, 0.94, 0.36, 0, 3)
clubBlock = EditorialGrid(1, 2, "tight", null, [clubHead, lineupRow])
clubHead = DisplayType("TECHNO KOBIET", "unbounded", "xl", "solid", "#0B1618", "normal", "left")
lineupRow = EditorialGrid(2, 1, "tight", "#0B161844", [djTable, clubCode])
djTable = SpecTable(["01 | ADA STAWAŻ", "02 | EL'MIRKA", "03 | VINYL SET", "DOOR | 23:00"], "tracklist", 2, "#0B161833", "#FFFFFF")
clubCode = BarcodeTag("TK-0703-PL", "KLUB MÓZG // 07.03", "#0B1618", "horizontal")`,
  },
  {
    id: 'acid-botanical-rave',
    title: 'Acid Botanical Rave',
    category: 'vinyl',
    styleTag: 'Rave / Acid Lime',
    format: 'poster-4x5',
    description: 'Void black asymmetric rave collage combining outline KineticRepeat background type, pill-cropped high-contrast photo, coral-lime circular ArcText stamp, and venue specs.',
    program: `root = Canvas("poster-4x5", "#09090B", "#B6FF00", "#FF3B5C", 0.24, "none", "editorial", [raveTop, raveStage, venueSpecs])
raveTop = MetaStrip("WAREHOUSE SERIES", "ACID BOTANICAL", "18+", false, true, "#B6FF00")
raveStage = LayeredStage(loudBack, pillPhoto, raveStamp)
loudBack = KineticRepeat("LOUD", 6, "anton", "outline", "#B6FF00")
pillPhoto = Adjust(botanicShot, 0, 0, 0.64, 0.82, 0, 2)
botanicShot = PhotoFrame("/src/assets/images/botanical_still_life_1797496026477.jpg", "cover", "acid-obsidian", "pill", 1.32, null)
raveStamp = Adjust(stampArc, 24, -22, 0.86, 0.86, -12, 3)
stampArc = ArcText("LIVE 23:00 — 06:00 · ACID RAVE · ", "circle", "mono", "md", "#FF3B5C", "0.14em", 0)
venueSpecs = SpecTable(["HALL | B2 FOUNDRY", "BPM | 138–152", "ENTRY | €18", "SOUND | FUNKTION-ONE"], "specs", 2, "#B6FF0044", "#FFFFFF")`,
  },
];
