import type { EgakuPreset } from '../types';

export const BRAND_PRESETS: EgakuPreset[] = [
  {
    id: 'minimalist-logo-sheet',
    title: 'Minimalist Brand Logo Sheet',
    category: 'brand',
    styleTag: 'Identity / Brand',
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
    id: 'monogram-type-specimen',
    title: 'Monogram & Type Specimen',
    category: 'brand',
    styleTag: 'Brand / Specimen',
    format: 'poster-4x5',
    description: 'Studio brand guideline poster featuring a monogram LogoLockup, SpecTable font and color specifications, and CMYK CropMarks.',
    program: `root = Canvas("poster-4x5", "#F6F4EF", "#141414", "#1D4ED8", 0.14, "none", "editorial", [crops, headBar, monoHero, specGrid, colorBar, footBar])
crops = CropMarks("cmyk", "#141414")
headBar = MetaStrip("BRAND GUIDELINES 01", "SPECIMEN SHEET", "REV 2026", true, true, "#141414")
monoHero = LogoLockup("lucide:hexagon", "VECTR", "DESIGN SYSTEMS STUDIO", "monogram", "unbounded", "#141414", "#1D4ED8")
specGrid = SpecTable(["DISPLAY | UNBOUNDED / BEBAS", "EDITORIAL | PLAYFAIR DISPLAY", "SYSTEM | INTER / JETBRAINS", "GRID | 12-COL MODULAR"], "specs", 2, "#14141433", "#141414")
colorBar = SpecTable(["INK | #141414", "PAPER | #F6F4EF", "COBALT | #1D4ED8"], "index", 3, "#1414142E", "#141414")
footBar = MetaStrip("MIN CLEARSPACE: 1X", "VECTOR MASTER", "ALL RIGHTS RESERVED", true, false, "#141414")`,
  },
  {
    id: 'minimalist-studio-mark',
    title: 'Minimalist Studio Mark',
    category: 'brand',
    styleTag: 'Brand / Dark Mark',
    format: 'logo-1x1',
    description: 'Clean #111113 identity tile featuring an oversized centered geometric LogoLockup framed tightly by a circular ArcText seal and hairline corner crop marks.',
    program: `root = Canvas("logo-1x1", "#111113", "#F4F4F5", "#F59E0B", 0.1, "none", "none", [crops, markStage])
crops = CropMarks("corners", "#F4F4F555")
markStage = LayeredStage(sealWrap, lockupWrap, null)
sealWrap = Adjust(sealRing, 0, 0, 1.18, 1.18, -12, 1)
sealRing = ArcText("ATELIER NOVA · DESIGN STUDIO · EST. 2026 · ", "circle", "mono", "lg", "#F59E0B", "0.14em", 0)
lockupWrap = Adjust(centerLockup, 0, 0, 1.15, 1.15, 0, 2)
centerLockup = LogoLockup("lucide:asterisk", "NOVA", "IDENTITY SYSTEM", "stacked", "unbounded", "#F4F4F5", "#F59E0B")`,
  },
];
