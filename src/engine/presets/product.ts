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
    program: `root = Canvas("poster-4x5", "#0F291E", "#E6CFA0", "#E6CFA0", 0.16, "none", "none", [emeraldStage])
emeraldStage = LayeredStage(archWrap, headOverlay, subFooter)
archWrap = Adjust(focalPlate, 0, 14, 0.72, 0.84, 0, 1)
focalPlate = PhotoFrame("/src/assets/images/botanical_still_life_1797496026477.jpg", "cover", "none", "arch", 1.12, null)
headOverlay = Adjust(brandHead, 0, -28, 1.06, 1.06, 0, 2)
brandHead = DisplayType("Vespera No. 04", "playfair", "giant", "italic-serif", "#E6CFA0", "normal", "center")
subFooter = EditorialGrid(1, 2, "tight", null, [scentWrap, originNote])
scentWrap = Adjust(scentNote, 0, 32, 1, 1, 0, 3)
scentNote = DisplayType("cedar, bergamot & iris", "script", "lg", "solid", "#E6CFA0", "normal", "center")
originNote = Adjust(originStrip, 0, 36, 1, 1, 0, 3)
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
];
