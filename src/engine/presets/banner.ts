import type { EgakuPreset } from '../types';

export const BANNER_PRESETS: EgakuPreset[] = [
  {
    id: 'youtube-thumbnail',
    title: 'YouTube Thumbnail',
    category: 'banner',
    styleTag: 'Digital / Video',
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
    id: 'tech-launch-hero-card',
    title: 'Obsidian v3 Launch',
    category: 'banner',
    styleTag: 'Tech / Launch 16:9',
    format: 'thumb-16x9',
    description: 'Linear/Raycast-inspired slate-black launch card with hairline grid rules, subtle cool silver spotlight, bold Unbounded headline, and frosted metric GlassCard.',
    program: `root = Canvas("thumb-16x9", "#0B0C0E", "#F8FAFC", "#E2E8F0", 0.08, "none", "none", [launchStage])
launchStage = LayeredStage(launchGlow, launchGrid, null)
launchGlow = AuraMesh(["#E2E8F0", "#475569", "#0B0C0E"], "spotlight", 0.28, 92)
launchGrid = EditorialGrid(1, 3, "none", "#FFFFFF18", [topVer, mainSplit, footStrip])
topVer = MetaStrip("CHANGELOG // RELEASE", "OBSIDIAN V3", "STABLE", false, true, "#94A3B8")
mainSplit = EditorialGrid(2, 1, "normal", "#FFFFFF18", [headlineCol, featureCard])
headlineCol = EditorialGrid(1, 2, "tight", null, [launchHead, launchSub])
launchHead = DisplayType("SHIP FASTER.", "unbounded", "xl", "solid", "#FFFFFF", "normal", "left")
launchSub = EditorialCopy("Precision browser design engine built on deterministic grids and clean vector output.", 1, false, "sm", "#94A3B8", false)
featureCard = GlassCard(18, 0.22, "#0F172A", 0.26, 2, "editorial", [cardSpecs])
cardSpecs = SpecTable(["LATENCY | 0.4ms", "EXPORT | 4K PNG", "RUNTIME | OPENUI"], "specs", 1, "#FFFFFF1E", "#F8FAFC")
footStrip = MetaStrip("EGAKU.STUDIO", "SYSTEM SPEC", "2026", true, false, "#64748B")`,
  },
  {
    id: 'creator-channel-banner',
    title: 'Creator Channel Banner',
    category: 'banner',
    styleTag: 'Channel / Banner 3:1',
    format: 'banner-3x1',
    description: 'Balanced 3-zone 1500x500 creator header with DisplayType wordmark, SpecTable upload schedule, and geometric sunburst accent.',
    program: `root = Canvas("banner-3x1", "#F4EFE6", "#141414", "#EA580C", 0.18, "subtle", "editorial", [crops, channelGrid])
crops = CropMarks("corners", "#141414")
channelGrid = EditorialGrid(3, 1, "normal", "#1414142E", [accentZone, nameZone, scheduleZone])
accentZone = GeoShape("sunburst", "#EA580C", "#F4EFE6", 0.95, "multiply")
nameZone = EditorialGrid(1, 2, "tight", null, [channelTitle, channelSub])
channelTitle = DisplayType("STUDIO KOMA", "bebas", "xl", "solid", "#141414", "normal", "center")
channelSub = DisplayType("design breakdowns & motion", "script", "md", "solid", "#EA580C", "normal", "center")
scheduleZone = SpecTable(["NEW VIDEOS | TUE & FRI", "HANDLE | @STUDIOKOMA", "TOPICS | TYPE / GRIDS"], "index", 1, "#14141433", "#141414")`,
  },
  {
    id: 'podcast-episode-promo',
    title: 'Podcast Episode Promo',
    category: 'banner',
    styleTag: 'Podcast / Thumb 16:9',
    format: 'thumb-16x9',
    description: 'Split 16:9 podcast episode thumbnail featuring bold Bebas episode typography, EP. 42 sticker badge, and clean portrait frame.',
    program: `root = Canvas("thumb-16x9", "#111318", "#F7F4EE", "#FACC15", 0.16, "subtle", "editorial", [podGrid])
podGrid = EditorialGrid(2, 1, "normal", "#F7F4EE26", [leftInfo, rightPortrait])
leftInfo = EditorialGrid(1, 4, "tight", null, [epBadge, epNum, epTitle, podMeta])
epBadge = StickerBadge("EP. 42", "AUDIO + VIDEO", "pill", "#FACC15", "#111318", -2)
epNum = DisplayType("DESIGNING", "bebas", "xl", "solid", "#FACC15", "normal", "left")
epTitle = DisplayType("UNDER PRESSURE", "bebas", "lg", "solid", "#F7F4EE", "normal", "left")
podMeta = MetaStrip("HOST: R. TANAKA", "GUEST: M. SATO", "54 MIN", true, false, "#CBD5E1")
rightPortrait = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "none", "rect", 1.12, "THE GRID SHOW")`,
  },
  {
    id: 'high-ctr-creator-split',
    title: 'High-CTR Creator Split',
    category: 'banner',
    styleTag: 'YouTube / Split 16:9',
    format: 'thumb-16x9',
    description: 'Punchy 16:9 split-screen creator thumbnail pairing solid #FFE500 yellow left side and massive black Anton headline with high-contrast dark studio photography and white arrow mark.',
    program: `root = Canvas("thumb-16x9", "#0B0C0E", "#111111", "#FFE500", 0.1, "none", "none", [splitStage])
splitStage = LayeredStage(yellowLeft, rightStudio, arrowOverlay)
yellowLeft = Adjust(yellowSlab, -26, 0, 0.54, 1.04, 0, 1)
yellowSlab = GeoShape("checker", "#FFE500", "#FFE500", 1, "normal")
rightStudio = EditorialGrid(2, 1, "none", null, [leftCopyCol, rightPhotoCol])
leftCopyCol = EditorialGrid(1, 3, "tight", null, [lineOne, lineTwo, speedBadge])
lineOne = DisplayType("STOP USING", "anton", "xl", "solid", "#111111", "normal", "left")
lineTwo = DisplayType("RAW SVG.", "anton", "xl", "solid", "#111111", "normal", "left")
speedBadge = StickerBadge("10X FASTER", "OPENUI", "rating-box", "#DC2626", "#FFFFFF", -3)
rightPhotoCol = PhotoFrame("/src/assets/images/studio_desk_wide_1797496028226.jpg", "cover", "mono-contrast", "rect", 1.32, null)
arrowOverlay = Adjust(whiteArrow, 4, 4, 0.42, 0.42, -12, 3)
whiteArrow = RoughMark("arrow", "#FFFFFF", 5)`,
  },
];
