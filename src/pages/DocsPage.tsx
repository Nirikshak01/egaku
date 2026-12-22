import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { EditorialNavbar, type AppRoute } from '../components/EditorialNavbar';
import { EGAKU_COMPONENTS } from '../engine/library';
import { EGAKU_PRESETS, PRESET_CATEGORIES } from '../engine/presets';

export interface DocsPageProps {
  onNavigate: (route: AppRoute, anchorId?: string) => void;
}

type ComponentGroupFilter = 'all' | 'containers' | 'typography' | 'media' | 'craft';

interface ComponentDocEntry {
  name: string;
  group: Exclude<ComponentGroupFilter, 'all'>;
  groupLabel: string;
  propsSignature: string;
  description: string;
  example: string;
}

const COMPONENT_DOCS: ComponentDocEntry[] = [
  {
    name: 'Canvas',
    group: 'containers',
    groupLabel: 'Canvas & Layout',
    propsSignature: '(format, bg, ink, accent, grain, halftone, padding, children)',
    description:
      'Root artboard rendering at exact fixed logical pixel dimensions (e.g. 1080×1620, 1280×720, 1500×500) scaled uniformly via transform, with SVG paper grain and halftone screens.',
    example: 'root = Canvas("poster-2x3", "#F3EFE6", "#111111", "#D92B2B", 0.22, "subtle", "editorial", [hero])',
  },
  {
    name: 'Adjust',
    group: 'containers',
    groupLabel: 'Canvas & Layout',
    propsSignature: '(child, dx, dy, scaleX, scaleY, rotate, z)',
    description:
      'Non-reflowing spatial transform wrapper shifting a node by dx/dy percentage of canvas dimensions, scaling, rotating, and layering z-index without disturbing neighbor flow.',
    example: 'heroAdj = Adjust(hero, 0, -2.5, 1.05, 1.05, -2, 4)',
  },
  {
    name: 'EditorialGrid',
    group: 'containers',
    groupLabel: 'Canvas & Layout',
    propsSignature: '(columns, rows, gap, dividerColor, children)',
    description:
      'Swiss/Magazine CSS Grid container supporting hairline 1px dividers and semantic gap presets ("none" | "tight" | "normal" | "wide").',
    example: 'grid = EditorialGrid(3, 1, "tight", "#11111133", [col1, col2, col3])',
  },
  {
    name: 'SplitPanels',
    group: 'containers',
    groupLabel: 'Canvas & Layout',
    propsSignature: '(slices, direction, gap, imageUrl, duotone, skew, children)',
    description:
      'Multi-pane 2–6 slice strip container capable of slicing one photograph across panels or hosting per-panel child nodes with optional skew.',
    example: 'panels = SplitPanels(4, "vertical", 1.3, "/src/assets/car.jpg", "mono-contrast", 0, [])',
  },
  {
    name: 'LayeredStage',
    group: 'containers',
    groupLabel: 'Canvas & Layout',
    propsSignature: '(backLayer, subjectLayer, frontLayer)',
    description:
      '3-plane Z-index depth composer for Text-Behind-Subject layouts where subject photography blends against giant background typography.',
    example: 'stage = LayeredStage(backTitle, subjectPhoto, frontBadges)',
  },
  {
    name: 'BentoPoster',
    group: 'containers',
    groupLabel: 'Canvas & Layout',
    propsSignature: '(columns, gap, radius, borderColor, children)',
    description:
      'Modular card grid for industrial hardware spec sheets, product lookbooks, and architectural brand boards.',
    example: 'bento = BentoPoster(2, 1.8, 1.4, "#11111144", [photoCard, specCard])',
  },
  {
    name: 'GlassCard',
    group: 'containers',
    groupLabel: 'Canvas & Layout',
    propsSignature: '(blur, opacity, tint, borderOpacity, radius, padding, children)',
    description:
      'Frosted acrylic glassmorphism panel with backdrop blur (0–48px), configurable tint, opacity, and crisp 1px specular border.',
    example: 'glass = GlassCard(22, 0.18, "#FFFFFF", 0.36, 4, "editorial", [title, specs])',
  },
  {
    name: 'DisplayType',
    group: 'typography',
    groupLabel: 'Typography',
    propsSignature: '(text, font, size, style, color, blendMode, align)',
    description:
      'Hero display typography across 14 fonts (anton, syne, serif, grotesk, mono, jp, bebas, playfair, script, unbounded, dela, oswald, dmserif, bricolage) and 7 treatments (solid, hollow, stretched, extrude, italic-serif, blur-focus, slant-kinetic).',
    example: 'hero = DisplayType("FORM FOLLOWS GRID", "anton", "giant", "solid", "#111111", "normal", "left")',
  },
  {
    name: 'VerticalType',
    group: 'typography',
    groupLabel: 'Typography',
    propsSignature: '(text, font, size, color, tracking, position)',
    description:
      'Authentic CSS writing-mode: vertical-rl spine typography for Japanese editorial, cinema noir, and archival posters.',
    example: 'spine = VerticalType("東京深夜映画祭", "jp", "lg", "#E11D48", "0.24em", "right")',
  },
  {
    name: 'EditorialCopy',
    group: 'typography',
    groupLabel: 'Typography',
    propsSignature: '(text, columns, serif, size, color, uppercase)',
    description:
      'Editorial body copy, colophons, and multi-column manifesto text blocks with optional serif or tracked uppercase styling.',
    example: 'copy = EditorialCopy("Archival exhibition specimen.", 1, false, "sm", "#111111", false)',
  },
  {
    name: 'KineticRepeat',
    group: 'typography',
    groupLabel: 'Typography',
    propsSignature: '(text, count, font, style, color)',
    description:
      'Rhythmic stacked or echoed typographic backdrop supporting outline, fade, or solid repetition modes (2–16 lines).',
    example: 'echo = KineticRepeat("MATCHA", 6, "anton", "outline", "#1F5132")',
  },
  {
    name: 'MetaStrip',
    group: 'typography',
    groupLabel: 'Typography',
    propsSignature: '(left, center, right, borderTop, borderBottom, color)',
    description:
      'Monospace header/footer metadata strip with left, center, and right aligned slots and optional hairline borders.',
    example: 'top = MetaStrip("KUNSTHALLE BASEL", "EXHIBITION 42", "2026", true, true, "#111111")',
  },
  {
    name: 'ArcText',
    group: 'typography',
    groupLabel: 'Typography',
    propsSignature: '(text, shape, font, size, color, letterSpacing, rotate)',
    description:
      'True SVG textPath curved or circular ring typography (circle, arch-top, arch-bottom) for kinetic posters, vinyl labels, and brand seals.',
    example: 'seal = ArcText("LIMITED PRESSING · 2026 ·", "circle", "unbounded", "md", "#FFFFFF", "0.14em", -12)',
  },
  {
    name: 'SpecTable',
    group: 'typography',
    groupLabel: 'Typography',
    propsSignature: '(rows, variant, columns, dividerColor, color)',
    description:
      'Structured key-value and numbered table for JP magazine infoboxes, vinyl tracklists, streetwear specs, and A24 billing credits (index, specs, credits, tracklist).',
    example: 'tracks = SpecTable(["A1 | HARBOR FOG | 04:12", "A2 | SODIUM RAIN | 03:48"], "tracklist", 1, "#FFFFFF33", "#FFFFFF")',
  },
  {
    name: 'PhotoFrame',
    group: 'media',
    groupLabel: 'Visuals & Media',
    propsSignature: '(src, fit, duotone, clipShape, contrast, overlayText, focalX, focalY, zoom, cutout)',
    description:
      'Smart image frame accepting URLs, uploaded assets or query:<keywords> resolved through public providers, with 9 print/optical treatments (incl. dither-mono, chromatic, matte-frame), 6 clip shapes, focal/zoom crops and on-device cutout.',
    example: 'photo = PhotoFrame("query:brutalist concrete", "cover", "crimson-noir", "arch", 1.2, "PLATE 04")',
  },
  {
    name: 'IconMark',
    group: 'media',
    groupLabel: 'Visuals & Media',
    propsSignature: '(icon, size, color, bg, shape)',
    description:
      'Crisp Iconify vector glyph with optional circular or square badge frame.',
    example: 'mark = IconMark("lucide:compass", "lg", "#111111", "#EFECE4", "circle")',
  },
  {
    name: 'GeoShape',
    group: 'media',
    groupLabel: 'Visuals & Media',
    propsSignature: '(shape, color, secondaryColor, opacity, blendMode)',
    description:
      'Swiss & Bauhaus geometric SVG primitives: circle, starburst, ring, grid-mesh, checker, pill, sunburst.',
    example: 'sun = GeoShape("sunburst", "#D92B2B", "#F3EFE6", 0.95, "multiply")',
  },
  {
    name: 'AuraMesh',
    group: 'media',
    groupLabel: 'Visuals & Media',
    propsSignature: '(colors, style, intensity, blur)',
    description:
      'Ambient multi-orb radial and aurora glow layer (orbs, aurora, radial, spotlight) powering glassmorphism posters and vinyl sleeves.',
    example: 'mesh = AuraMesh(["#38BDF8", "#A855F7", "#F43F5E"], "aurora", 0.9, 80)',
  },
  {
    name: 'BarcodeTag',
    group: 'media',
    groupLabel: 'Visuals & Media',
    propsSignature: '(code, label, color, orientation)',
    description:
      'Deterministic SVG barcode generator with tabular monospace serial label in horizontal or vertical orientation.',
    example: 'tag = BarcodeTag("4902-SWISS-042", "ARCHIVAL PRINT // 042", "#111111", "horizontal")',
  },
  {
    name: 'StickerBadge',
    group: 'media',
    groupLabel: 'Visuals & Media',
    propsSignature: '(text, subtext, shape, bg, color, rotate)',
    description:
      'Rotated promotional sticker badge across 6 shapes (starburst, pill, stamp, tape, rating-box, hazard) from -45deg to 45deg.',
    example: 'badge = StickerBadge("R", "18+ ARCHIVE", "rating-box", "#DC2626", "#FFFFFF", -2)',
  },
  {
    name: 'RoughMark',
    group: 'craft',
    groupLabel: 'Craft & Logos',
    propsSignature: '(kind, color, strokeWidth)',
    description:
      'Deterministic roughjs hand-drawn SVG annotation (circle, underline, arrow, box, cross).',
    example: 'note = RoughMark("underline", "#E11D48", 2.5)',
  },
  {
    name: 'CropMarks',
    group: 'craft',
    groupLabel: 'Craft & Logos',
    propsSignature: '(style, color)',
    description:
      'Non-clipping corner print registration marks, blueprint dashed guides, and CMYK calibration swatch bar.',
    example: 'crops = CropMarks("cmyk", "#111111")',
  },
  {
    name: 'LogoLockup',
    group: 'craft',
    groupLabel: 'Craft & Logos',
    propsSignature: '(icon, wordmark, tagline, layout, font, color, accent)',
    description:
      'Brand identity lockup composing an Iconify mark, display wordmark, and tracked monospace tagline (stacked, horizontal, monogram).',
    example: 'logo = LogoLockup("lucide:compass", "KOBO LAB", "TOKYO", "stacked", "syne", "#111111", "#C2410C")',
  },
];

const PROVIDERS_GUIDE = [
  {
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    note: 'Unified OpenAI-compatible gateway to 200+ models. Direct browser CORS supported; click Fetch Models to pick any model.',
  },
  {
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    note: 'Gemini OpenAI-compatible endpoint (e.g. gemini-2.5-flash). Direct browser CORS supported.',
  },
  {
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    note: 'Official Chat Completions endpoint (gpt-4o, gpt-4.1, o3-mini).',
  },
  {
    name: 'Anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    note: 'Anthropic Messages API with direct browser access enabled — streams directly from your browser.',
  },
  {
    name: 'NVIDIA NIM',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    note: 'NVIDIA NIM hosted endpoints. Requires the endpoint to allow direct browser CORS requests.',
  },
  {
    name: 'OpenUI / Thesys & Custom',
    baseUrl: 'https://api.thesys.dev/v1/embed',
    note: 'Editable Base URL supports Thesys OpenUI, Ollama, Groq, Together, vLLM, or any OpenAI-compatible server.',
  },
];

export const DocsPage: React.FC<DocsPageProps> = ({ onNavigate }) => {
  const [groupFilter, setGroupFilter] = useState<ComponentGroupFilter>('all');

  const filteredComponents = useMemo(() => {
    if (groupFilter === 'all') return COMPONENT_DOCS;
    return COMPONENT_DOCS.filter((c) => c.group === groupFilter);
  }, [groupFilter]);

  return (
    <div className="min-h-screen bg-[var(--wall)] text-[var(--ink)] flex flex-col">
      <EditorialNavbar currentRoute="/docs" onNavigate={onNavigate} />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12 sm:pt-28 sm:pb-16 space-y-16">
        {/* Page Header */}
        <section className="border-b border-[var(--line)] pb-10">
          <h1
            className="font-studio-heading text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)] max-w-[26ch]"
            style={{ textWrap: 'balance' }}
          >
            Architecture and OpenUI Lang reference
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[var(--muted)] max-w-[68ch] leading-relaxed">
            egaku keeps its parser and fixed-stage graphic renderer inside{' '}
            <code className="text-[var(--ink)]">src/engine/</code>, separate from the studio
            workspace, so the same renderer powers the landing page, the editor, exports and the
            self-test.
          </p>
        </section>

        {/* Engine boundary */}
        <section className="space-y-6">
          <div>
            <h2 className="font-studio-heading text-xl sm:text-2xl font-semibold text-[var(--ink)]">
              Engine boundary
            </h2>
            <p className="text-sm text-[var(--muted)] mt-1">
              No app state, router hooks or storage APIs inside{' '}
              <code className="text-[var(--ink)]">src/engine/</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-3">
              <div className="text-sm font-semibold text-[var(--ink)]">
                Engine core (src/engine/)
              </div>
              <ul className="space-y-2.5 text-sm text-[var(--muted)] leading-relaxed">
                <li>
                  <code className="text-[var(--ink)]">library.ts</code> registers{' '}
                  {EGAKU_COMPONENTS.length} semantic components, 10 display/editorial fonts, and{' '}
                  {EGAKU_PRESETS.length} curated presets across {PRESET_CATEGORIES.length}{' '}
                  categories with official <code className="text-[var(--ink)]">defineComponent</code>{' '}
                  and <code className="text-[var(--ink)]">createLibrary</code>.
                </li>
                <li>
                  <code className="text-[var(--ink)]">parser.ts</code> and{' '}
                  <code className="text-[var(--ink)]">serializer.ts</code> wrap{' '}
                  <code className="text-[var(--ink)]">createStreamingParser</code> and{' '}
                  <code className="text-[var(--ink)]">mergeStatements</code> for round-trip AST
                  parsing, serialization and line-numbered diagnostics.
                </li>
                <li>
                  <code className="text-[var(--ink)]">EgakuCanvas.tsx</code> and{' '}
                  <code className="text-[var(--ink)]">SvgFilters.tsx</code> render a fixed logical
                  stage with format tokens, auto-fit display type and scoped SVG filters.
                </li>
                <li>
                  <code className="text-[var(--ink)]">programTransforms.ts</code> provides pure AST
                  helpers for format reflow, grain and halftone tweaks, duotone overrides and asset
                  injection.
                </li>
              </ul>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 flex flex-col gap-4 min-w-0">
              <div className="text-sm font-semibold text-[var(--ink)]">
                Rendering a program in the app
              </div>
              <pre className="bg-[var(--wall)] border border-[var(--line)] p-4 text-[11px] font-mono leading-relaxed overflow-x-auto text-[var(--ink)]">
                <code>{`import { parseEgakuProgram } from './engine/parser';
import { EgakuCanvas } from './engine/EgakuCanvas';

const { root } = parseEgakuProgram(program);
return <EgakuCanvas root={root} />;`}</code>
              </pre>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                The studio adds editing, storage, export and streaming around this engine. Exported
                images rasterize the same fixed-stage render at 1×, 2× or 4×.
              </p>
            </div>
          </div>
        </section>

        {/* 2. Complete OpenUI Lang Component Reference Table */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-studio-heading text-xl sm:text-2xl font-semibold text-[var(--ink)]">
                Component reference
              </h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                Every positional component registered in <code className="text-[var(--ink)]">egakuLibrary</code> ({EGAKU_COMPONENTS.length} total, 14 fonts, {EGAKU_PRESETS.length} presets) with Zod validation.
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter components by category"
              className="inline-flex flex-wrap items-center border border-[var(--line)] bg-[var(--surface)] rounded-lg p-1 gap-1 self-start sm:self-auto"
            >
              {(
                [
                  { id: 'all', label: `All (${COMPONENT_DOCS.length})` },
                  { id: 'containers', label: `Containers (${COMPONENT_DOCS.filter((c) => c.group === 'containers').length})` },
                  { id: 'typography', label: `Typography (${COMPONENT_DOCS.filter((c) => c.group === 'typography').length})` },
                  { id: 'media', label: `Media (${COMPONENT_DOCS.filter((c) => c.group === 'media').length})` },
                  { id: 'craft', label: `Craft (${COMPONENT_DOCS.filter((c) => c.group === 'craft').length})` },
                ] as const
              ).map((tab) => {
                const active = groupFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGroupFilter(tab.id)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--wall)] text-xs text-[var(--muted)]">
                  <th className="py-3 px-4 font-semibold">Component</th>
                  <th className="py-3 px-4 font-semibold">Positional signature</th>
                  <th className="py-3 px-4 font-semibold">Behavior &amp; example</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] text-xs">
                {filteredComponents.map((comp) => (
                  <tr key={comp.name} className="align-top hover:bg-[var(--wall)]/60">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-[var(--ink)]">{comp.name}</div>
                      <div className="text-[11px] text-[var(--muted)] mt-0.5">{comp.groupLabel}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[var(--accent)] max-w-[260px] break-words">
                      {comp.propsSignature}
                    </td>
                    <td className="py-3.5 px-4 space-y-2">
                      <p className="text-[var(--muted)] leading-relaxed">{comp.description}</p>
                      <pre className="bg-[var(--wall)] border border-[var(--line)] px-2.5 py-1.5 text-[11px] font-mono text-[var(--ink)] overflow-x-auto">
                        <code>{comp.example}</code>
                      </pre>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. BYOK & Monid Setup Guide */}
        <section className="space-y-6">
          <div>
            <h2 className="font-studio-heading text-xl sm:text-2xl font-semibold text-[var(--ink)]">
              Providers and Monid setup
            </h2>
            <p className="text-sm text-[var(--muted)] mt-1">
              Open <strong className="text-[var(--ink)]">API keys</strong> in the studio top bar to configure your preferred LLM or Monid key. egaku is a static web page with no backend: keys stay in your browser and requests go directly from your browser to your chosen endpoint.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PROVIDERS_GUIDE.map((prov) => (
              <div key={prov.name} className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-5 space-y-2">
                <div className="font-studio-heading text-sm font-semibold text-[var(--ink)]">
                  {prov.name}
                </div>
                <div className="font-mono text-[11px] text-[var(--accent)] break-all">
                  {prov.baseUrl}
                </div>
                <p className="text-xs text-[var(--muted)] leading-relaxed">{prov.note}</p>
              </div>
            ))}
          </div>

          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-3">
            <h3 className="font-studio-heading text-base font-semibold text-[var(--ink)]">
              Monid visual and brand research setup
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              <li>
                Open <strong className="text-[var(--ink)]">API keys → Monid integration</strong> inside the studio and paste your <code className="text-[var(--ink)]">monid_live_...</code> key.
              </li>
              <li>
                Click <strong className="text-[var(--ink)]">Test Monid connection</strong> to verify live wallet reachability and latency.
              </li>
              <li>
                Enter a topic or brand URL in the creative director sidebar and click <strong className="text-[var(--ink)]">Research</strong> (or generate directly) to run Monid&apos;s <code className="text-[var(--ink)]">Discover → Inspect → Run</code> pipeline and inject brand copy, palette hints, and scraped assets.
              </li>
            </ol>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-3">
            <h3 className="font-studio-heading text-base font-semibold text-[var(--ink)]">
              Public image sources and fallback
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              <li>
                Open <strong className="text-[var(--ink)]">API keys → Image sources</strong> to enable or disable Wallhaven, Unsplash, Openverse, and Wikimedia Commons.
              </li>
              <li>
                Wallhaven works without a key (SFW results only; searches run in your browser from your IP via the CORS-enabled <code className="text-[var(--ink)]">r.jina.ai</code> reader because Wallhaven does not allow browser CORS). Unsplash needs a free Access Key from <a href="https://unsplash.com/developers" target="_blank" rel="noreferrer noopener" className="text-[var(--ink)] underline">unsplash.com/developers</a> and is called directly from your browser.
              </li>
              <li>
                Without a Monid key, generation and asset search pull directly from the enabled public sources. If Monid is configured but a request fails, egaku tries Wallhaven first, then the other enabled sources.
              </li>
              <li>
                Keys stay in browser <code className="text-[var(--ink)]">localStorage</code>. All image searches, model downloads and cutout processing originate in your browser from your own IP — egaku only serves the static page.
              </li>
            </ol>
          </div>
        </section>

        {/* 4. About Egaku v2 */}
        <section className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-[660px] space-y-2">
            <h2 className="font-studio-heading text-xl font-semibold text-[var(--ink)]">
              About egaku
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              Built for the <strong className="text-[var(--ink)]">Application</strong> and{' '}
              <strong className="text-[var(--ink)]">Best Use of Monid</strong> tracks using Official{' '}
              <code className="text-[var(--ink)]">@openuidev/lang-core</code>, fixed-stage print typography, and a static browser-only SPA hosted on Cloudflare Pages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="https://github.com/Nirikshak01/egaku"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-lg hover:border-[var(--muted)] whitespace-nowrap shrink-0"
            >
              <span>GitHub</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/studio')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
