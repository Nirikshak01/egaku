import type { EgakuPreset } from '../types';

export const PRODUCT_PRESETS: EgakuPreset[] = [
  {
    id: 'grid-car-editorial',
    title: 'Grid Car Editorial Poster',
    category: 'product',
    styleTag: 'Automotive / Brutalist',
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
    category: 'product',
    styleTag: 'Hospitality / Promo',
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
    category: 'product',
    styleTag: 'Industrial / Nothing',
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
    id: 'atelier-perfume-editorial',
    title: 'Atelier Perfume Editorial',
    category: 'product',
    styleTag: 'Luxury / Emerald',
    format: 'poster-4x5',
    description: 'Deep Forest Emerald luxury perfume ad pairing champagne-gold Playfair display type overlapping a tall arch-clipped still life with a delicate script subtitle.',
    program: `root = Canvas("poster-4x5", "#0F291E", "#E6CFA0", "#E6CFA0", 0.16, "none", "none", [emeraldStage, scentNote, originStrip])
emeraldStage = LayeredStage(archWrap, headOverlay, null)
archWrap = Adjust(focalPlate, 0, 8, 0.72, 0.84, 0, 1)
focalPlate = PhotoFrame("/src/assets/images/botanical_still_life_1797496026477.jpg", "cover", "none", "arch", 1.12, null)
headOverlay = Adjust(brandHead, 0, -26, 1.04, 1.04, 0, 2)
brandHead = DisplayType("Vespera No. 04", "playfair", "giant", "italic-serif", "#E6CFA0", "normal", "center")
scentNote = DisplayType("cedar, bergamot & iris", "script", "lg", "solid", "#E6CFA0", "normal", "center")
originStrip = MetaStrip("MAISON SŌL", "EXTRAIT 50ML", "PARIS · TOKYO", false, false, "#E6CFA0CC")`,
  },
  {
    id: 'street-cafe-menu-promo',
    title: 'Street Cafe Menu Promo',
    category: 'product',
    styleTag: 'Cafe / Social 1:1',
    format: 'square-1x1',
    description: 'Punchy square cafe promo card with subtle KineticRepeat pattern, Fresh Drop sticker badge, and mini SpecTable price/hours strip.',
    program: `root = Canvas("square-1x1", "#FAF5EC", "#1C1917", "#EA580C", 0.16, "subtle", "editorial", [topStrip, promoStage, menuTable, footStrip])
topStrip = MetaStrip("ROASTERY // KIOSK 02", "ICED & HOT", "SHIBUYA", true, true, "#1C1917")
promoStage = LayeredStage(repeatWash, cupShot, freshBadge)
repeatWash = KineticRepeat("COLD BREW", 5, "bebas", "outline", "#D6CBB8")
cupShot = PhotoFrame("/src/assets/images/artisan_matcha_editorial_1797496028254.jpg", "cover", "none", "circle", 1.1, null)
freshBadge = StickerBadge("FRESH DROP", "SUMMER MENU", "starburst", "#EA580C", "#FFFFFF", -8)
menuTable = SpecTable(["MATCHA TONIC | ¥680", "OAT LATTE | ¥620", "HOURS | 07:30–18:00"], "specs", 3, "#1C191733", "#1C1917")
footStrip = MetaStrip("TAKEAWAY ONLY", "SINGLE ORIGIN", "DAILY", true, false, "#1C1917")`,
  },
  {
    id: 'air-cooled-archive',
    title: 'Air-Cooled Archive',
    category: 'product',
    styleTag: 'Automotive / Swiss Spec',
    format: 'poster-4x5',
    description: 'Clean Swiss spec sheet showcasing a classic silver side-profile coupe, oversized 911 grotesk numeral, Japanese subtitle, and folded paper grain.',
    program: `root = Canvas("poster-4x5", "#EDEAE3", "#141414", "#E4002B", 0.14, "none", "editorial", [topStrip, heroHead, carFrame, specRow, footStrip, crops, tex])
topStrip = MetaStrip("ARCHIVAL PLATE 07", "FLAT-SIX / REAR ENGINE", "SINCE 1964", true, true, "#141414")
heroHead = EditorialGrid(2, 1, "tight", null, [num911, jpSoul])
num911 = DisplayType("911", "grotesk", "giant", "solid", "#141414", "normal", "left")
jpSoul = DisplayType("空冷の魂", "jp", "lg", "solid", "#E4002B", "normal", "right")
carFrame = PhotoFrame("/src/assets/images/a07_aircooled_archive_1797848321255.jpg", "cover", "none", "rect", 1.08, null, 50, 58, 1.22, false, "none", 0, 0.08, "normal")
specRow = SpecTable(["ENGINE | FLAT-SIX AIR-COOLED", "LAYOUT | REAR ENGINE", "PRODUCTION | SINCE 1964", "COLOR | POLAR SILVER"], "specs", 2, "#14141433", "#141414")
footStrip = MetaStrip("AIR-COOLED ARCHIVE", "PROFILE STUDY", "NO. 911", true, false, "#141414")
crops = CropMarks("blueprint", "#141414")
tex = TextureOverlay("paper-fold", 0.16, "#141414", "multiply")`,
  },
  {
    id: 'rosso-slices',
    title: 'Rosso Slices',
    category: 'product',
    styleTag: 'Automotive / Sliced Grid',
    format: 'poster-2x3',
    description: 'Four-slice vertical crimson-noir sports car poster with sharp Bebas headline, Japanese speed callout, barcode, and film dust overlay.',
    program: `root = Canvas("poster-2x3", "#0D0D0D", "#FFF4E6", "#D40000", 0.24, "none", "editorial", [topMeta, sliceCar, titleRow, footBar, tex])
topMeta = MetaStrip("LAP 01", "8500 RPM", "ROSSO CORSA", true, true, "#FFF4E6")
sliceCar = SplitPanels(4, "vertical", 1.2, "/src/assets/images/a08_rosso_slices_1797848321222.jpg", "crimson-noir", -3, [])
titleRow = EditorialGrid(2, 1, "tight", null, [velHead, redJp])
velHead = DisplayType("VELOCITÀ", "bebas", "giant", "solid", "#FFF4E6", "normal", "left")
redJp = DisplayType("赤い速度", "jp", "lg", "solid", "#D40000", "normal", "right")
footBar = EditorialGrid(2, 1, "tight", null, [lapCopy, lapCode])
lapCopy = EditorialCopy("LAP 01 — 8500 RPM // GOLDEN HOUR CIRCUIT STUDY", 1, false, "xs", "#FFF4E6", true)
lapCode = BarcodeTag("RS-8500-01", "ROSSO // 01", "#D40000", "horizontal")
tex = TextureOverlay("dust", 0.22, "#FFF4E6", "screen")`,
  },
  {
    id: 'slow-whisk',
    title: 'Slow Whisk',
    category: 'product',
    styleTag: 'Cafe / Matcha Editorial',
    format: 'poster-4x5',
    description: 'Calm sunlit matcha editorial photograph paired with serif typography, stone-ground tasting notes, sticker seal, and paper-fold texture.',
    program: `root = Canvas("poster-4x5", "#F2EBDD", "#24361F", "#7A9A3A", 0.14, "none", "editorial", [topBar, matchaShot, textRow, footBar, tex])
topBar = MetaStrip("CEREMONIAL GRADE", "STONE GROUND", "MORNING LIGHT", true, true, "#24361F")
matchaShot = PhotoFrame("/src/assets/images/a18_slow_whisk_1797848555070.jpg", "cover", "none", "rect", 1.05, null, 50, 50, 1.02, false, "top", 0.14, 0.12, "normal")
textRow = EditorialGrid(2, 1, "tight", null, [titleCol, sealCol])
titleCol = EditorialGrid(1, 2, "none", null, [slowTitle, jpNote])
slowTitle = DisplayType("slow morning", "serif", "xl", "italic-serif", "#24361F", "normal", "left")
jpNote = DisplayType("抹茶・一服", "jp", "md", "solid", "#7A9A3A", "normal", "left")
sealCol = StickerBadge("UJI", "FIRST HARVEST", "pill", "#24361F", "#F2EBDD", -4)
footBar = MetaStrip("CEREMONIAL GRADE / STONE GROUND", "WHISK SLOW", "NO. 18", true, false, "#24361F")
tex = TextureOverlay("paper-fold", 0.18, "#24361F", "multiply")`,
  },
  {
    id: 'pocket-tools',
    title: 'Pocket Tools',
    category: 'product',
    styleTag: 'Product / Hardware Bento',
    format: 'square-1x1',
    description: 'Minimalist Teenage-Engineering-inspired square hardware BentoPoster combining hero product angle, macro knob crop, specs, and barcode.',
    program: `root = Canvas("square-1x1", "#E4E4E2", "#1A1A1A", "#FF5F00", 0.12, "none", "editorial", [topMeta, hwBento, footBar, tex])
topMeta = MetaStrip("POCKET AUDIO", "TOOL–1", "道具", true, true, "#1A1A1A")
hwBento = BentoPoster(2, 1.4, 1.2, "#1A1A1A26", [heroCell, rightCol])
heroCell = PhotoFrame("/src/assets/images/a19_pocket_tools_1797848553954.jpg", "cover", "none", "rect", 1.06, null, 50, 50, 1.04, false, "none", 0, 0.1, "normal")
rightCol = EditorialGrid(1, 3, "tight", null, [titleBox, macroCrop, specList])
titleBox = EditorialGrid(1, 2, "none", null, [toolName, toolJp])
toolName = DisplayType("TOOL–1", "grotesk", "xl", "solid", "#1A1A1A", "normal", "left")
toolJp = DisplayType("道具", "jp", "md", "solid", "#FF5F00", "normal", "left")
macroCrop = PhotoFrame("/src/assets/images/a19_pocket_tools_1797848553954.jpg", "cover", "none", "rect", 1.1, null, 52, 62, 1.85, false, "none", 0, 0.08, "normal")
specList = SpecTable(["KNOBS | 4 ROTARY", "BATTERY | 12H", "MASS | 98G"], "specs", 1, "#1A1A1A2E", "#1A1A1A")
footBar = BarcodeTag("TL-01-98G", "4 KNOBS / 12H BATTERY / 98G", "#1A1A1A", "horizontal")
tex = TextureOverlay("dust", 0.08, "#1A1A1A", "multiply")`,
  },
  {
    id: 'espresso-pour-cafe',
    title: 'Iced Espresso Study',
    category: 'product',
    styleTag: 'Cafe / Editorial Menu',
    format: 'poster-4x5',
    description: 'Sunlit ribbed glass of swirling iced espresso paired with warm DM Serif Display title, tasting SpecTable, and clean cream cafe framing.',
    program: `root = Canvas("poster-4x5", "#241911", "#FAF3E8", "#D9A05B", 0.16, "none", "none", [cafeStage, tex])
cafeStage = LayeredStage(pourPhoto, cafeOverlay, null)
pourPhoto = PhotoFrame("/src/assets/images/v22_espresso_pour_1797852298205.jpg", "cover", "none", "rect", 1.1, null, 50, 48, 1.02, false, "top", 0.68, 0.24, "normal")
cafeOverlay = EditorialGrid(1, 3, "tight", null, [topRow, midSpacer, botMenu])
topRow = EditorialGrid(1, 2, "none", null, [roastMeta, cafeHead])
roastMeta = MetaStrip("SINGLE ORIGIN", "ETHIOPIA YIRGACHEFFE", "COLD POUR", false, true, "#D9A05B")
cafeHead = DisplayType("Iced Cortado", "dmserif", "giant", "italic-serif", "#FAF3E8", "normal", "left")
midSpacer = StickerBadge("HOUSE", "ROAST", "pill", "#D9A05B", "#241911", -5)
botMenu = SpecTable(["NOTES | CACAO · BERGAMOT", "RATIO | 18G / 36ML", "PRICE | $5.50"], "specs", 1, "#FAF3E855", "#FAF3E8")
tex = TextureOverlay("dust", 0.12, "#FAF3E8", "screen")`,
  },
  {
    id: 'obsidian-headphones-spec',
    title: 'Obsidian Reference',
    category: 'product',
    styleTag: 'Product / Audio Launch',
    format: 'poster-2x3',
    description: 'Architectural matte-black audiophile headphones floating in silver rim light beneath Bricolage Grotesque masthead and technical HUD reticle.',
    program: `root = Canvas("poster-2x3", "#090B0D", "#F4F6F8", "#94A3B8", 0.1, "none", "none", [audioStage, hud])
audioStage = LayeredStage(phonePhoto, audioOverlay, null)
phonePhoto = PhotoFrame("/src/assets/images/v22_headphones_obsidian_1797852318315.jpg", "cover", "none", "rect", 1.08, null, 50, 48, 1.02, false, "bottom", 0.62, 0.28, "normal")
audioOverlay = EditorialGrid(1, 3, "tight", null, [topSpec, midEmpty, botCard])
topSpec = EditorialGrid(1, 2, "none", null, [modelMeta, modelWord])
modelMeta = MetaStrip("MODEL R-01", "OPEN-BACK", "40MM DRIVER", false, true, "#94A3B8")
modelWord = DisplayType("SILENCE", "bricolage", "giant", "solid", "#F4F6F8", "normal", "center")
midEmpty = VerticalType("IMPEDANCE 250 Ω", "mono", "sm", "#94A3B8AA", "0.22em", "right")
botCard = EditorialGrid(2, 1, "tight", null, [specCol, tagBar])
specCol = SpecTable(["RESPONSE | 5–40KHZ", "WEIGHT | 268G", "SHELL | CNC AL"], "specs", 1, "#F4F6F833", "#F4F6F8")
tagBar = BarcodeTag("R01-AUDIO-268", "REFERENCE EDITION", "#F4F6F8", "horizontal")
hud = CrosshairHUD("grid-dots", "#94A3B833", "R-01", "LAB SPEC", 1.5)`,
  },
  {
    id: 'tarmac-orange-coupe',
    title: 'Tarmac 07 Coupe',
    category: 'product',
    styleTag: 'Automotive / Swiss Overhead',
    format: 'square-1x1',
    description: 'Overhead architectural photograph of a matte tangerine coupe on cool grey concrete with bold Oswald numerals and kinetic ticker MarqueeBand.',
    program: `root = Canvas("square-1x1", "#3F454C", "#F8FAFC", "#FF6B1A", 0.14, "none", "none", [carStage, tex])
carStage = LayeredStage(carPhoto, carOverlay, null)
carPhoto = PhotoFrame("/src/assets/images/v22_orange_track_car_1797852302181.jpg", "cover", "none", "rect", 1.1, null, 50, 50, 1.02, false, "top", 0.42, 0.18, "normal")
carOverlay = EditorialGrid(1, 3, "tight", null, [topBand, sideSpec, botBand])
topBand = EditorialGrid(2, 1, "tight", null, [numHead, metaTag])
numHead = DisplayType("GT // 07", "oswald", "giant", "solid", "#F8FAFC", "normal", "left")
metaTag = StickerBadge("TRACK", "SPEC", "pill", "#FF6B1A", "#111111", 4)
sideSpec = VerticalType("AERO STUDY · 2026", "mono", "sm", "#F8FAFCBB", "0.22em", "right")
botBand = MarqueeBand("TANGERINE TARMAC · 0-100 IN 3.1S", "bricolage", "#FF6B1A", "#111111", "▸", 0, "sm")
tex = TextureOverlay("grunge", 0.1, "#111111", "multiply")`,
  },
];
