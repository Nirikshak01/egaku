import type { EgakuPreset } from '../types';

export const CINEMA_PRESETS: EgakuPreset[] = [
  {
    id: 'manga-cinema',
    title: 'Manga / Cinema Split Poster',
    category: 'cinema',
    styleTag: 'Cinema / Tokyo Noir',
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
    id: 'afterglow-summer',
    title: 'Afterglow Summer',
    category: 'cinema',
    styleTag: 'A24 / Coming-of-Age',
    format: 'poster-2x3',
    description: 'Soft nostalgic matte-frame cinema portrait, lowercase editorial serif title, and classic centered A24 billing credits.',
    program: `root = Canvas("poster-2x3", "#EAE5DA", "#1C2A32", "#C97A4A", 0.24, "none", "editorial", [topRule, heroTitle, subLine, framePlate, billingBlock])
topRule = MetaStrip("A FILM BY C. WELLS", "SUMMER ARCHIVE", "35MM EASTMAN", false, true, "#1C2A32")
heroTitle = DisplayType("afterglow.", "playfair", "xl", "solid", "#1C2A32", "normal", "center")
subLine = DisplayType("Memories never fade the same way twice", "serif", "md", "italic-serif", "#C97A4A", "normal", "center")
framePlate = PhotoFrame("/src/assets/images/botanical_still_life_1797496026477.jpg", "cover", "matte-frame", "rect", 1.04, null)
billingBlock = SpecTable(["WRITTEN & DIRECTED BY | CLARA WELLS", "CINEMATOGRAPHY | M. OKADA", "ORIGINAL SCORE | H. SATO", "IN THEATERS THIS AUGUST"], "credits", 1, "#1C2A3233", "#1C2A32")`,
  },
  {
    id: 'event-horizon-90',
    title: 'Event Horizon 90',
    category: 'cinema',
    styleTag: 'A24 / Cobalt Minimal',
    format: 'poster-2x3',
    description: 'Bold Cobalt Klein Blue poster with a giant edge-to-edge cream numeral behind a centered monochrome plate and crisp white credits.',
    program: `root = Canvas("poster-2x3", "#1338BE", "#F4EFE6", "#FFFFFF", 0.18, "none", "none", [filmMeta, cobaltStage, footCredits])
filmMeta = MetaStrip("OFFICIAL SELECTION", "EVENT HORIZON", "90MM", false, false, "#FFFFFF")
cobaltStage = LayeredStage(bigNumWrap, plateWrap, null)
bigNumWrap = Adjust(giantNum, 0, -4, 1.32, 1.32, 0, 1)
giantNum = DisplayType("90", "bebas", "giant", "solid", "#F4EFE6", "normal", "center")
plateWrap = Adjust(monoPlate, 0, 4, 0.56, 0.64, 0, 2)
monoPlate = PhotoFrame("/src/assets/images/brutalist_coupe_auto_1797496029736.jpg", "cover", "mono-contrast", "rect", 1.24, null)
footCredits = SpecTable(["DIR. S. LIND | NORDIC FILM LAB", "SCORE | ATELIER NORD", "MCMXC"], "credits", 1, "#FFFFFF33", "#FFFFFF")`,
  },
  {
    id: 'ripped-paper-thriller',
    title: 'Ripped Paper Thriller',
    category: 'cinema',
    styleTag: 'A24 / Psychological Thriller',
    format: 'poster-2x3',
    description: 'Torn-edge layered photographic bands framed by crimson Bebas title and archival registration crop marks.',
    program: `root = Canvas("poster-2x3", "#120F10", "#F3EEE8", "#DC2626", 0.34, "bold", "editorial", [crops, alertStrip, tornBandOne, thrillerTitle, tornBandTwo, creditsStrip])
crops = CropMarks("corners", "#F3EEE8")
alertStrip = MetaStrip("UNRATED DIRECTOR CUT", "NOCTURNE PICTURES", "REEL 03", true, true, "#F3EEE8")
tornBandOne = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "crimson-noir", "torn", 1.28, "EVIDENCE // 09")
thrillerTitle = DisplayType("FRACTURED SILENCE", "bebas", "giant", "extrude", "#DC2626", "normal", "center")
tornBandTwo = PhotoFrame("/src/assets/images/studio_desk_wide_1797496028226.jpg", "cover", "dither-mono", "torn", 1.32, null)
creditsStrip = SpecTable(["STARRING | A. MORI · K. VANCE", "DIRECTOR | D. ROUSSEAU", "RATED R"], "credits", 1, "#F3EEE833", "#F3EEE8")`,
  },
  {
    id: 'midnight-monolith',
    title: 'Solar Eclipse Noir',
    category: 'cinema',
    styleTag: 'A24 / Sci-Fi Noir',
    format: 'poster-4x5',
    description: 'Pure obsidian artboard with a sharp burnt-orange vermilion eclipse halo, centered thin Playfair title, and wide-tracked warm ivory credits.',
    program: `root = Canvas("poster-4x5", "#08080A", "#F2EFE9", "#FF3D00", 0.22, "none", "editorial", [topMeta, eclipseStage, titleRow, creditsBar])
topMeta = MetaStrip("SOLSTICE ARCHIVE", "NO. 04", "70MM", false, false, "#F2EFE9")
eclipseStage = LayeredStage(haloGlow, rimRing, coreDisc)
haloGlow = AuraMesh(["#FF3D00", "#9A1B00", "#08080A"], "spotlight", 0.88, 42)
rimRing = Adjust(ringShape, 0, -4, 0.72, 0.72, 0, 2)
ringShape = GeoShape("ring", "#FF3D00", "transparent", 0.96, "normal")
coreDisc = Adjust(darkDisc, 0, -4, 0.68, 0.68, 0, 3)
darkDisc = GeoShape("circle", "#08080A", "transparent", 1, "normal")
titleRow = DisplayType("SOLSTICE", "playfair", "xl", "solid", "#F2EFE9", "normal", "center")
creditsBar = SpecTable(["A FILM BY E. KLINE | CINEMATOGRAPHY M. OKADA", "ORIGINAL SCORE | H. SATO", "IN THEATERS THIS WINTER"], "credits", 1, "#F2EFE926", "#F2EFE9")`,
  },
  {
    id: 'silence-gallery-cut',
    title: 'Silence Gallery Cut',
    category: 'cinema',
    styleTag: 'Festival / Monograph',
    format: 'poster-2x3',
    description: 'Asymmetric museum border pairing a stark dither-mono still against a vertical spine credit and compact catalog table.',
    program: `root = Canvas("poster-2x3", "#F6F4EF", "#141414", "#B91C1C", 0.18, "subtle", "editorial", [crops, headMeta, galleryGrid, titleLine, specRow])
crops = CropMarks("blueprint", "#141414")
headMeta = MetaStrip("CINEMATHEQUE EDITION", "PRINT 14 / 100", "2026", true, true, "#141414")
galleryGrid = EditorialGrid(3, 1, "tight", "#14141426", [spineCredit, ditherStill, noteCell])
spineCredit = VerticalType("静寂の記録・第十四章", "jp", "md", "#B91C1C", "0.22em", "left")
ditherStill = PhotoFrame("/src/assets/images/cinema_noir_portrait_1797496029023.jpg", "cover", "dither-mono", "rect", 1.38, null)
noteCell = EditorialCopy("Frame 412 extracted from the restored silver-gelatin print. Exhibited in the Autumn Quietude retrospective.", 1, true, "xs", "#141414", false)
titleLine = DisplayType("SILENCE IN MONO", "bebas", "xl", "solid", "#141414", "normal", "left")
specRow = SpecTable(["RUNTIME | 104 MIN", "ASPECT | 1.37:1", "STOCK | TRI-X 400"], "specs", 3, "#14141433", "#141414")`,
  },
  {
    id: 'a24-crimson-frame',
    title: 'A24 Crimson Frame',
    category: 'cinema',
    styleTag: 'A24 / Crimson Minimal',
    format: 'poster-2x3',
    description: 'Pure signal-vermilion red full-bleed movie poster sliced by a stark white vertical monolith, tucked lowercase grotesk title, and minimal billing credit line.',
    program: `root = Canvas("poster-2x3", "#C81D11", "#FFFFFF", "#FFFFFF", 0.2, "none", "none", [crimsonStage])
crimsonStage = LayeredStage(monolithBar, titleTuck, creditLine)
monolithBar = Adjust(whiteSlab, 18, 0, 0.26, 1.04, 0, 1)
whiteSlab = GeoShape("checker", "#FFFFFF", "#FFFFFF", 1, "normal")
titleTuck = Adjust(lowerTitle, -6, 22, 0.94, 0.94, 0, 2)
lowerTitle = DisplayType("aftershock.", "grotesk", "lg", "solid", "#FFFFFF", "normal", "left")
creditLine = Adjust(billingRow, 0, 0, 0.92, 1, 0, 3)
billingRow = SpecTable(["A FILM BY M. HARA | 35MM ANAMORPHIC | IN THEATERS AUTUMN"], "credits", 1, "#FFFFFF33", "#FFFFFF")`,
  },
  {
    id: 'the-quiet-room',
    title: 'The Quiet Room',
    category: 'cinema',
    styleTag: 'Cinema / Indie 35mm',
    format: 'poster-2x3',
    description: 'Restrained 35mm festival portrait in deep teal shadow with warm lamp glow, deep bottom scrim, Playfair title, and delicate dust grain.',
    program: `root = Canvas("poster-2x3", "#0F1F1E", "#EFE6D2", "#D9A441", 0.24, "none", "none", [filmStage, tex])
filmStage = LayeredStage(portraitPlate, filmOverlay, null)
portraitPlate = PhotoFrame("/src/assets/images/a10_the_quiet_room_1797848324053.jpg", "cover", "none", "rect", 1.08, null, 50, 40, 1.02, false, "bottom", 0.78, 0.45, "normal")
filmOverlay = EditorialGrid(1, 2, "tight", null, [topMeta, titleStack])
topMeta = MetaStrip("OFFICIAL SELECTION", "35MM PRINT", "2026", false, false, "#EFE6D2")
titleStack = EditorialGrid(1, 3, "tight", null, [filmTitle, filmSub, credits])
filmTitle = DisplayType("the last monsoon", "playfair", "xl", "italic-serif", "#EFE6D2", "normal", "left")
filmSub = DisplayType("a film in three silences", "serif", "md", "solid", "#D9A441", "normal", "left")
credits = SpecTable(["DIR. R. NAIR | 35MM ANAMORPHIC", "SOUND | AMBIENT MONO", "COMING SOON"], "credits", 1, "#EFE6D233", "#EFE6D2")
tex = TextureOverlay("dust", 0.2, "#EFE6D2", "screen")`,
  },
  {
    id: 'threshold-monolith',
    title: 'Threshold',
    category: 'cinema',
    styleTag: 'Cinema / Sci-Fi Minimal',
    format: 'poster-2x3',
    description: 'Minimalist deep-navy sci-fi silhouette framed before a massive ring of white light with cobalt-cream tone, curved ArcText, and Syne title.',
    program: `root = Canvas("poster-2x3", "#05081A", "#F4F6FF", "#6C8CFF", 0.16, "none", "none", [spaceStage, tex])
spaceStage = LayeredStage(astroShot, arcWrap, titleBlock)
astroShot = PhotoFrame("/src/assets/images/a12_threshold_1797848402628.jpg", "cover", "cobalt-cream", "rect", 1.12, null, 50, 50, 1.02, false, "bottom", 0.65, 0.35, "normal")
arcWrap = Adjust(haloArc, 0, -24, 0.74, 0.74, 0, 2)
haloArc = ArcText("PAST THE LIGHT · 静寂 · THRESHOLD · ", "arch-top", "mono", "sm", "#6C8CFF", "0.22em", 0)
titleBlock = EditorialGrid(1, 3, "tight", null, [mainTitle, subJp, subLine])
mainTitle = DisplayType("THRESHOLD", "syne", "xl", "solid", "#F4F6FF", "normal", "center")
subJp = DisplayType("静寂", "jp", "md", "solid", "#6C8CFF", "normal", "center")
subLine = DisplayType("what waits past the light", "serif", "md", "italic-serif", "#F4F6FF", "normal", "center")
tex = TextureOverlay("dust", 0.16, "#F4F6FF", "screen")`,
  },
  {
    id: 'last-local-express',
    title: 'Last Local Express',
    category: 'cinema',
    styleTag: 'Cinema / 35mm Monochrome',
    format: 'poster-2x3',
    description: 'Silver-gelatin black-and-white night train still anchored by bold condensed Oswald billing, DM Serif italic subtitle, and film-gate dust.',
    program: `root = Canvas("poster-2x3", "#09090B", "#F4F4F5", "#A1A1AA", 0.24, "none", "none", [trainStage, crops, tex])
trainStage = LayeredStage(trainPhoto, trainOverlay, null)
trainPhoto = PhotoFrame("/src/assets/images/v22_train_window_mono_1797852250242.jpg", "cover", "none", "rect", 1.16, null, 50, 44, 1.02, false, "bottom", 0.78, 0.28, "normal")
trainOverlay = EditorialGrid(1, 3, "tight", null, [topBilling, midGap, botTitle])
topBilling = MetaStrip("A FILM BY K. TAKAHASHI", "35MM TRI-X", "1978", false, true, "#E4E4E7")
midGap = VerticalType("終電・23:54", "jp", "sm", "#F4F4F5AA", "0.24em", "left")
botTitle = EditorialGrid(1, 3, "none", null, [filmHead, filmSub, creditLine])
filmHead = DisplayType("LAST LOCAL", "oswald", "giant", "solid", "#F4F4F5", "normal", "center")
filmSub = DisplayType("Somewhere between two stations", "dmserif", "md", "italic-serif", "#D4D4D8", "normal", "center")
creditLine = MetaStrip("CANNES SELECTION", "114 MIN", "MONO", true, false, "#A1A1AA")
crops = CropMarks("corners", "#F4F4F566")
tex = TextureOverlay("dust", 0.16, "#F4F4F5", "screen")`,
  },
  {
    id: 'amber-act-noir',
    title: 'Amber Act',
    category: 'cinema',
    styleTag: 'Cinema / Neo-Noir Stage',
    format: 'poster-2x3',
    description: 'Deep obsidian theater stage sliced by a single golden spotlight cone, crowned by razor-sharp DM Serif Display headline and theatrical billing.',
    program: `root = Canvas("poster-2x3", "#070605", "#F8F1E3", "#D99A4E", 0.2, "none", "none", [stageBox, tex])
stageBox = LayeredStage(spotPhoto, spotOverlay, null)
spotPhoto = PhotoFrame("/src/assets/images/v22_noir_spotlight_1797852142108.jpg", "cover", "none", "rect", 1.12, null, 62, 54, 1.02, false, "top", 0.52, 0.34, "normal")
spotOverlay = EditorialGrid(1, 3, "tight", null, [topCredits, heroStack, footBar])
topCredits = MetaStrip("NOCTURNE PICTURES", "ACT III", "WINTER 2026", false, true, "#D99A4E")
heroStack = EditorialGrid(1, 2, "none", null, [actWord, actSub])
actWord = DisplayType("AMBER ACT", "dmserif", "giant", "solid", "#F8F1E3", "normal", "left")
actSub = DisplayType("Every alibi fades under stage light.", "dmserif", "md", "italic-serif", "#E7C18E", "normal", "left")
footBar = MetaStrip("WRITTEN & DIRECTED BY M. SATO", "IMAX 70MM", "NOVEMBER", true, false, "#D99A4E")
tex = TextureOverlay("dust", 0.14, "#F8F1E3", "screen")`,
  },
  {
    id: 'golden-frame-story',
    title: 'Golden Frame 9:16',
    category: 'cinema',
    styleTag: 'Cinema / Story Cut',
    format: 'story-9x16',
    description: 'Poetic twilight beach silhouette framed inside a subtle camera CrosshairHUD with bold Bricolage Grotesque typography and release marquee.',
    program: `root = Canvas("story-9x16", "#161B26", "#FFF8F0", "#F97316", 0.2, "none", "none", [beachStage, hud, tex])
beachStage = LayeredStage(beachPhoto, beachOverlay, null)
beachPhoto = PhotoFrame("/src/assets/images/v22_sunset_silhouette_1797852141998.jpg", "cover", "none", "rect", 1.08, null, 42, 54, 1.02, false, "top", 0.52, 0.24, "normal")
beachOverlay = EditorialGrid(1, 3, "tight", null, [topBar, skyStack, botRibbon])
topBar = MetaStrip("SHORT FILM", "KODAK 500T", "09:16", false, false, "#FED7AA")
skyStack = EditorialGrid(1, 2, "none", null, [skyHead, skySub])
skyHead = DisplayType("BEFORE DUSK", "bricolage", "xl", "solid", "#FFF8F0", "normal", "left")
skySub = DisplayType("One roll of film. One quiet coast.", "dmserif", "md", "italic-serif", "#FDBA74", "normal", "left")
botRibbon = MarqueeBand("PREMIERING AT INDIE SHORTS", "oswald", "#F97316", "#161B26", "•", 0, "sm")
hud = CrosshairHUD("viewfinder", "#FFF8F066", "REC 24FPS", "50MM", 1.5)
tex = TextureOverlay("dust", 0.14, "#FFF8F0", "screen")`,
  },
];
