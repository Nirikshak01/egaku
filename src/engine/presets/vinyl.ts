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
redBandBack = Adjust(redBlock, 0, 29, 1.04, 0.44, 0, 2)
redBlock = GeoShape("checker", "#FF2A1F", "#FF2A1F", 1, "normal")
bottomContent = Adjust(clubBlock, 0, 29, 0.94, 0.36, 0, 3)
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
  {
    id: 'sub-level',
    title: 'Sub Level',
    category: 'vinyl',
    styleTag: 'Music / Techno Flyer',
    format: 'poster-4x5',
    description: 'Gritty underground warehouse rave flyer featuring an acid-green laser cutting thick smoke, Unbounded headline, Japanese kanji, barcode, and grunge overlay.',
    program: `root = Canvas("poster-4x5", "#070707", "#EDEDED", "#B6FF2E", 0.34, "none", "editorial", [topMeta, raveFrame, raveRow, footBar, tex])
topMeta = MetaStrip("23:00 TILL SUNRISE", "140 BPM", "地下", true, true, "#B6FF2E")
raveFrame = PhotoFrame("/src/assets/images/a16_sub_level_1797848553497.jpg", "cover", "acid-obsidian", "rect", 1.15, null, 50, 48, 1.02, false, "top", 0.42, 0.32, "normal")
raveRow = EditorialGrid(2, 1, "tight", null, [subTitle, subJp])
subTitle = DisplayType("SUB//LEVEL", "unbounded", "lg", "solid", "#EDEDED", "normal", "left")
subJp = DisplayType("地下", "jp", "lg", "solid", "#B6FF2E", "normal", "right")
footBar = BarcodeTag("SL-140-B2", "23:00 TILL SUNRISE // 140 BPM", "#B6FF2E", "horizontal")
tex = TextureOverlay("grunge", 0.18, "#B6FF2E", "screen")`,
  },
  {
    id: 'botanical-circuit',
    title: 'Botanical Circuit',
    category: 'vinyl',
    styleTag: 'Vinyl / Riso Acid Yellow',
    format: 'square-1x1',
    description: 'Surreal square vinyl sleeve of an overgrown vintage analog synthesizer on acid yellow with curved ArcText, Syne title, hot-pink sticker, and riso speckle.',
    program: `root = Canvas("square-1x1", "#E6E22E", "#14241A", "#FF3D81", 0.22, "none", "none", [vinylStage, tex])
vinylStage = LayeredStage(synthPhoto, arcOverlay, frontRow)
synthPhoto = PhotoFrame("/src/assets/images/a17_botanical_circuit_1797848553181.jpg", "cover", "none", "rect", 1.08, null, 50, 50, 1.02, false, "bottom", 0.44, 0.18, "normal")
arcOverlay = Adjust(ringType, -28, -28, 0.72, 0.72, -14, 2)
ringType = ArcText("BOTANICAL CIRCUIT · SIDE A · 33⅓ · ", "circle", "mono", "sm", "#14241A", "0.14em", 0)
frontRow = EditorialGrid(2, 1, "tight", null, [overCopy, sideSticker])
overCopy = EditorialGrid(1, 2, "none", null, [overTitle, sideMeta])
overTitle = DisplayType("OVERGROWN", "syne", "xl", "solid", "#E6E22E", "normal", "left")
sideMeta = EditorialCopy("Side A — 33⅓ RPM", 1, false, "xs", "#FFFFFF", true)
sideSticker = StickerBadge("SIDE A", "33⅓ RPM", "pill", "#FF3D81", "#FFFFFF", -6)
tex = TextureOverlay("riso-speckle", 0.16, "#14241A", "multiply")`,
  },
  {
    id: 'brass-midnight-jazz',
    title: 'Brass At Midnight',
    category: 'vinyl',
    styleTag: 'Music / Jazz Session',
    format: 'poster-2x3',
    description: 'Low-key warm amber jazz club photograph featuring brass saxophone and upright bass beneath bold DM Serif Display headline and live-date marquee.',
    program: `root = Canvas("poster-2x3", "#0B0806", "#F7EBD5", "#D98A36", 0.22, "none", "none", [jazzStage, tex])
jazzStage = LayeredStage(jazzPhoto, jazzOverlay, null)
jazzPhoto = PhotoFrame("/src/assets/images/v22_jazz_brass_duo_1797852246000.jpg", "cover", "none", "rect", 1.12, null, 50, 56, 1.02, false, "top", 0.62, 0.3, "normal")
jazzOverlay = EditorialGrid(1, 3, "tight", null, [topDate, heroHead, botBand])
topDate = MetaStrip("BLUE NOTE CELLAR", "FRI 24 OCT", "DOORS 21:00", false, true, "#D98A36")
heroHead = EditorialGrid(1, 2, "none", null, [jazzTitle, jazzSub])
jazzTitle = DisplayType("BLUE BRASS", "dmserif", "giant", "solid", "#F7EBD5", "normal", "left")
jazzSub = DisplayType("Late quartet sessions in warm mono.", "dmserif", "md", "italic-serif", "#E8B878", "normal", "left")
botBand = MarqueeBand("LIVE RECORDING · TWO SETS ONLY", "oswald", "#D98A36", "#0B0806", "◆", 0, "sm")
tex = TextureOverlay("dust", 0.16, "#F7EBD5", "screen")`,
  },
  {
    id: 'brick-club-live',
    title: 'Brick Club Live',
    category: 'vinyl',
    styleTag: 'Music / Concert Flyer',
    format: 'poster-4x5',
    description: 'Intimate golden-backlit indie guitarist concert flyer anchored by Dela Gothic One title, set-time SpecTable, and angled MarqueeBand ticket ribbon.',
    program: `root = Canvas("poster-4x5", "#120D0A", "#FFF4E6", "#F59E0B", 0.2, "none", "none", [clubStage, tex])
clubStage = LayeredStage(guitarPhoto, clubOverlay, null)
guitarPhoto = PhotoFrame("/src/assets/images/v22_guitar_club_live_1797852149671.jpg", "cover", "none", "rect", 1.1, null, 52, 42, 1.02, false, "bottom", 0.76, 0.26, "normal")
clubOverlay = EditorialGrid(1, 3, "tight", null, [topMeta, botStack, ticketBand])
topMeta = MetaStrip("UNDERGROUND STAGE", "SAT 08 NOV", "20:00", false, true, "#F59E0B")
botStack = EditorialGrid(2, 1, "tight", null, [showTitle, lineSpecs])
showTitle = DisplayType("LIVE SET", "dela", "xl", "solid", "#FFF4E6", "normal", "left")
lineSpecs = SpecTable(["20:30 | STATIC ECHO", "21:45 | AMBER WIRE", "ENTRY | $18 DOOR"], "tracklist", 1, "#F59E0B55", "#FFF4E6")
ticketBand = MarqueeBand("LIMITED STANDING ROOM", "oswald", "#F59E0B", "#120D0A", "★", -2, "sm")
tex = TextureOverlay("grunge", 0.14, "#FFF4E6", "screen")`,
  },
  {
    id: 'portra-sky-sleeve',
    title: 'Skyline Signals LP',
    category: 'vinyl',
    styleTag: 'Vinyl / Retro Indie Cover',
    format: 'square-1x1',
    description: 'Dreamy blush-and-powder-blue Kodak Portra cloud cover crossed by silhouetted power lines, pinned with a pastel TapeStrip and Bricolage wordmark.',
    program: `root = Canvas("square-1x1", "#E9D9D7", "#1F2A3A", "#C85A48", 0.22, "subtle", "none", [lpStage, tex])
lpStage = LayeredStage(skyPhoto, lpOverlay, null)
skyPhoto = PhotoFrame("/src/assets/images/v22_retro_clouds_cable_1797852308723.jpg", "cover", "none", "rect", 1.08, null, 50, 50, 1.02, false, "top", 0.34, 0.12, "normal")
lpOverlay = EditorialGrid(1, 3, "tight", null, [topMeta, tapeFloat, botWord])
topMeta = MetaStrip("SIDE A / 33⅓ RPM", "LP-014", "1998", false, true, "#1F2A3A")
tapeFloat = Adjust(tapeEl, -30, -8, 0.44, 1, -11, 3)
tapeEl = TapeStrip("washi", "#FFFFFF", -8, "sm", "STEREO")
botWord = EditorialGrid(1, 2, "none", null, [lpHead, lpSub])
lpHead = DisplayType("retro sky", "bricolage", "giant", "solid", "#1F2A3A", "normal", "left")
lpSub = DisplayType("Power lines at five o'clock.", "dmserif", "md", "italic-serif", "#1F2A3A", "normal", "left")
tex = TextureOverlay("dust", 0.14, "#1F2A3A", "multiply")`,
  },
];
