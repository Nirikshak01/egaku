<p align="left">
  <img src="public/favicon.svg" alt="Egaku mascot logo" width="80" height="80" />
</p>

# egaku (描く) v2.2

**Design with Egaku in one sentence.** egaku streams editable posters, thumbnails and social graphics in OpenUI Lang, right in the browser.

egaku is a generative graphic design studio built on [`@openuidev/lang-core`](https://www.npmjs.com/package/@openuidev/lang-core). A program made of 28 fixed-stage layout, typography, media and craft components (across 14 fonts and 9 optical/print FX) streams into a live artboard that can be dragged, edited, reflowed and exported at print resolution. No API key is needed to browse the 106 presets, edit artwork, or export.

- **Live app:** [https://egaku.pages.dev](https://egaku.pages.dev)
- **Source:** [https://github.com/Nirikshak01/egaku](https://github.com/Nirikshak01/egaku)
- **Release:** [v2.2.0](https://github.com/Nirikshak01/egaku/releases/tag/v2.2.0)

![egaku landing page](docs/screenshots/landing.webp)

## What's new in v2.2

- **28 semantic OpenUI Lang components & 14 fonts.** Adds `TextureOverlay`, `TapeStrip`, `CrosshairHUD`, `MarqueeBand`, and `PolaroidCard`, plus `Dela Gothic One` (`dela`), `Oswald` (`oswald`), `DM Serif Display` (`dmserif`), `Bricolage Grotesque` (`bricolage`), and `Noto Sans Devanagari` fallback for Hindi/Devanagari copy. `PhotoFrame` now includes gradient scrims, vignette, and CSS blend modes alongside cutouts and focal-point crops.
- **106 curated presets across 10 categories & 7 formats.** Anime (18), Editorial (14), Cinema (12), Product (12), Streetwear (12), Vinyl (12), Kinetic (10), Banner (7), Glass (6), and Brand (3) — showcased in an edge-to-edge **Pinterest-style masonry Gallery** (`/gallery`) and a **20-poster live landing wall** (6 clean mobile posters below the navbar), all rendered smoothly via `PresetThumbnail`.
- **ArtDirectorSkill v2.2 & syntax hardening.** Fresh **New design** runs compose original layouts from 14 structural blueprints with a strict accuracy checklist, collapsible **Art direction plan** (`// PLAN:` brief), single-line/balanced-bracket repair, and streaming diagnostics that stay quiet while tokens are still arriving.
- **Precision canvas selection & layout fixes.** Decorative full-bleed overlays (`CropMarks`, `TextureOverlay`, `CrosshairHUD`) pass pointer clicks straight through to artwork underneath (still selectable in **Layers**). Circular `PhotoFrame` crops stay true 1:1 circles via `ResizeObserver`, and single-column `EditorialGrid` stacks keep compact chrome rows from crushing hero imagery.
- **Mobile `100dvh` studio shell.** Locks the Studio workspace to the real dynamic viewport (`fixed inset-0 h-dvh overscroll-none`) with `viewport-fit=cover` and safe-area padding so the **Create / Layers / Edit / Code** bottom bar stays visible on every phone with zero scrolling needed.
- **Pure static, browser-only app.** No Cloudflare Functions, no backend proxy, no server-side image fetching, and no server secrets. Every provider call, image search, image download, model download and cutout runs directly from the user's browser and IP.
- **Direct public image search & BYOK.** Wallhaven searches run in the browser through the CORS-enabled Jina Reader (`r.jina.ai`). Unsplash, Openverse, Wikimedia Commons and Iconify are called directly. OpenRouter, OpenAI, Gemini, Anthropic (with the browser access header) and custom OpenAI-compatible endpoints stream directly from the browser; keys stay in `localStorage`.
- **Export and cutout without a server.** Remote images are fetched directly with CORS, falling back to a browser-side `wsrv.nl` request for hosts that block CORS; background removal runs on-device with ModNet.

## What it does

- **Streaming artboards.** OpenUI Lang code streams token by token into the same renderer used for thumbnails, studio previews and exports. Try it in the studio or browse the live hero wall on the landing page.
- **Direct manipulation.** Select blocks on the canvas (clicking cleanly through decorative overlays) to drag, resize, rotate, crop photos, edit text inline, nudge with arrow keys, duplicate, delete and reorder layers. Every change stays in sync with the OpenUI Lang source and can be undone or redone.
- **Code editing with round-trip AST safety.** The Code tab is a CodeMirror editor with diagnostics and line highlighting. Serializing and reparsing a program produces the same AST; copy and paste are separate undo steps.
- **106 studio presets across 10 categories & 7 formats.** Anime, Editorial, Cinema, Product, Streetwear, Vinyl, Kinetic, Banner, Glass, and Brand sheets filterable by category, format ratio, and keyword search. Every preset reflows across all seven canvas formats.
- **Prompt generation with your own key.** Connect OpenRouter, OpenAI, Google Gemini, Anthropic, NVIDIA NIM, OpenUI / Thesys, or a custom OpenAI-compatible endpoint. Keys are stored in browser `localStorage` only and sent directly to the endpoint you configure.
- **Optional Monid research with public fallback.** With a Monid key, egaku runs `Discover → Inspect → Run` against a brand URL or topic to extract copy, palette hints and reference imagery before writing the design program. Paid runs show a price and require approval against your per-research cap. If a Monid request fails or returns no usable assets, egaku automatically falls back to Wallhaven and the other enabled public image sources.
- **Public image sources.** Search and insert images from Wallhaven (keyless, SFW), Unsplash (free access key), Openverse and Wikimedia Commons, and icons from Iconify. Toggle sources and add an Unsplash Access Key under **API keys → Image sources**. If Monid is disabled, has no key, or fails, egaku tries Wallhaven first and then the other enabled sources. Upload local files or paste an image URL. Background removal runs on-device with ModNet through Transformers.js.
- **Client-side export.** Export PNG, JPG, WebP or PDF at 1×, 2× or 4×, plus the raw `.oui` source and a portable `.egaku.json` bundle with embedded uploaded assets. Exports rasterize the same fixed-stage render as the studio.
- **Autosave and sharing.** Designs autosave to IndexedDB. Share links compress the OpenUI Lang program into the URL hash with lz-string.
- **Responsive studio.** Resizable, collapsible panels on desktop; slide-in drawers on tablet; full-width `100dvh` canvas with a pinned Create, Layers, Edit and Code bottom bar on mobile (with safe-area support, touch drag, and pinch zoom).

## Screenshots

| Live OpenUI Lang demo | Filterable preset gallery |
| --- | --- |
| ![Streaming demo](docs/screenshots/live-demo.webp) | ![Gallery](docs/screenshots/gallery.webp) |

| Studio on desktop | Studio in dark mode |
| --- | --- |
| ![Studio desktop](docs/screenshots/studio.webp) | ![Studio dark](docs/screenshots/studio-dark.webp) |

| Studio on tablet | Studio on mobile (360px) |
| --- | --- |
| ![Studio tablet](docs/screenshots/studio-tablet.webp) | ![Studio mobile](docs/screenshots/studio-mobile.webp) |

| Docs and component reference |
| --- |
| ![Docs](docs/screenshots/docs.webp) |

## Run locally

Requirements: Node.js 20+ and npm. No environment variables, server secrets, or backend runtime are required.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The Vite dev server serves the same static SPA as production; all provider and image requests go straight from the browser to the remote service.

```bash
npm run lint     # tsc --noEmit
npm test         # engine and service tests with tsx
npm run build    # production build into dist/
npm run preview  # serve the production build locally
```

### Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page with 20 live curated floating posters (6 clean on mobile) |
| `/gallery` | Edge-to-edge Pinterest masonry gallery of all 106 presets |
| `/studio` | Full studio workspace (`?preset=<id>` opens a preset) |
| `/docs` | Architecture notes, full 28-component reference, provider and Monid setup |
| `/dev/selftest` | In-browser engine self-test across every preset and format |

The legacy `/brand` page has been removed.

## Using the studio

- **Desktop:** resize the Prompt and Inspect panels by dragging their dividers, collapse either panel from the top bar, switch the Inspect panel between Inspect and Code, and toggle Guides for safe-area and bleed marks.
- **Tablet:** Prompt and Inspect open as overlays from the top bar, leaving the canvas full width.
- **Mobile (360px and up):** the workspace locks to `100dvh` with `viewport-fit=cover` and safe-area padding so the Create, Layers, Edit and Code bottom bar is always reachable without scrolling. Drag artwork with one finger and pinch to zoom the stage. The format picker stays labelled in the top bar.
- **Formats:** Poster 2:3 (1080×1620), Poster 4:5 (1080×1350), Thumbnail 16:9 (1280×720), Banner 3:1 (1500×500), Social 1:1 (1080×1080), Story 9:16 (1080×1920) and Logo 1:1 (1080×1080). The artboard is always rendered at fixed logical pixels and scaled uniformly for display; exports multiply that stage by 1×, 2× or 4× within safe browser canvas limits.
- **Shortcuts:** `Ctrl/Cmd+Z` undo, `Ctrl/Cmd+Shift+Z` or `Ctrl/Cmd+Y` redo, `Ctrl/Cmd+D` duplicate, arrow keys nudge (1px, or 10px with Shift), `Delete`/`Backspace` removes the selected block, `Escape` clears selection or closes overlays.

## OpenUI Lang components

Every component is registered with official `defineComponent` and Zod schemas in `src/engine/library.ts`. The full interactive reference with descriptions and examples is at `/docs`.

| Component | Group | Positional signature |
| --- | --- | --- |
| `Canvas` | Canvas & layout | `(format, bg, ink, accent, grain, halftone, padding, children)` |
| `Adjust` | Canvas & layout | `(child, dx, dy, scaleX, scaleY, rotate, z)` |
| `EditorialGrid` | Canvas & layout | `(columns, rows, gap, dividerColor, children)` |
| `SplitPanels` | Canvas & layout | `(slices, direction, gap, imageUrl, duotone, skew, children)` |
| `LayeredStage` | Canvas & layout | `(backLayer, subjectLayer, frontLayer)` |
| `BentoPoster` | Canvas & layout | `(columns, gap, radius, borderColor, children)` |
| `GlassCard` | Canvas & layout | `(blur, opacity, tint, borderOpacity, radius, padding, children)` |
| `DisplayType` | Typography | `(text, font, size, style, color, blendMode, align)` |
| `VerticalType` | Typography | `(text, font, size, color, tracking, position)` |
| `EditorialCopy` | Typography | `(text, columns, serif, size, color, uppercase)` |
| `KineticRepeat` | Typography | `(text, count, font, style, color)` |
| `MetaStrip` | Typography | `(left, center, right, borderTop, borderBottom, color)` |
| `ArcText` | Typography | `(text, shape, font, size, color, letterSpacing, rotate)` |
| `SpecTable` | Typography | `(rows, variant, columns, dividerColor, color)` |
| `MarqueeBand` | Typography | `(text, font, bg, color, separator, rotate, size)` |
| `PhotoFrame` | Visuals & media | `(src, fit, duotone, clipShape, contrast, overlayText, focalX, focalY, zoom, cutout, scrim, scrimOpacity, vignette, blendMode)` |
| `PolaroidCard` | Visuals & media | `(src, caption, subcaption, frameColor, inkColor, rotate, duotone, aspect)` |
| `IconMark` | Visuals & media | `(icon, size, color, bg, shape)` |
| `GeoShape` | Visuals & media | `(shape, color, secondaryColor, opacity, blendMode)` |
| `AuraMesh` | Visuals & media | `(colors, style, intensity, blur)` |
| `BarcodeTag` | Visuals & media | `(code, label, color, orientation)` |
| `StickerBadge` | Visuals & media | `(text, subtext, shape, bg, color, rotate)` |
| `RoughMark` | Craft & logos | `(kind, color, strokeWidth)` |
| `CropMarks` | Craft & logos | `(style, color)` |
| `TextureOverlay` | Craft & logos | `(kind, opacity, color, blendMode)` |
| `TapeStrip` | Craft & logos | `(style, color, rotate, width, label)` |
| `CrosshairHUD` | Craft & logos | `(variant, color, label, sublabel, strokeWidth)` |
| `LogoLockup` | Craft & logos | `(icon, wordmark, tagline, layout, font, color, accent)` |

`PhotoFrame` accepts a URL, an `asset:<id>` reference to a locally uploaded image, or a search query, and supports true 1:1 circular crops, focal-point/zoom crops, transparent cutouts, gradient scrims, vignette, and blend modes. `DisplayType` sizes (`xs` through `giant`) auto-fit their text box so type scales to the box rather than overflowing it.

## Architecture

```text
src/
  assets/images/  Bundled original high-res preset artwork (referenced via Vite imports)
  engine/         Pure OpenUI Lang runtime: library, parser, serializer, tokens,
                  EgakuCanvas, SvgFilters, programTransforms, edits, treeOps,
                  schemaIntrospect, presets, types. No router, storage or app state.
  pages/          LandingPage, GalleryPage, StudioPage, DocsPage, SelfTestPage
  components/     TopStudioBar, DirectorSidebar, LayersPanel, CanvasEditorOverlay,
                  InspectorPanel, CodeEditor, ImageDrawer, PresetThumbnail, modals, logo, navbar
  services/       generator, artDirectorSkill, byok, monid, publicAssets,
                  backgroundRemoval, exporter, storage, share, theme, domLint
public/
  posters/        Static WebP previews
  favicon.svg     Egaku mascot logo favicon
  _redirects      SPA fallback to /index.html
```

The engine boundary is deliberate: `src/engine/` has no `localStorage`, router or app-state imports. The landing page, gallery, studio, exporter and self-test all render through `EgakuCanvas`, so the same program produces the same composition everywhere. The production output in `dist/` is pure HTML, CSS, JavaScript, fonts, images and `_redirects` — there is no `functions/` directory and no server-side code.

### Rendering and editing pipeline

1. `parser.ts` wraps `createStreamingParser` from `@openuidev/lang-core`, strips code fences, tracks statement order and maps diagnostics to line numbers.
2. `EgakuCanvas.tsx` renders a fixed logical stage (`FORMAT_SPECS`), formats type, preserves 1:1 circular `PhotoFrame` crops via `ResizeObserver`, assigns smart semantic row tracks for `EditorialGrid`, resolves photos/icons and scopes SVG grain, halftone and duotone filters per artboard.
3. Edits go through pure helpers: `edits.ts` for prop changes, `treeOps.ts` / `programTransforms.ts` for Adjust wrappers, reflow, duotone, add/delete/duplicate/reorder, and `serializer.ts` for deterministic OpenUI Lang output.
4. `exporter.ts` rasterizes the live artboard with `modern-screenshot` and builds PDFs with `jspdf`; `.egaku.json` bundles and IndexedDB autosave live in `storage.ts`.
5. `generator.ts` + `artDirectorSkill.ts` build the art-direction prompt (14 structural blueprints + accuracy checklist), normalize broken line-wraps, validate balanced brackets via `parseEgakuWithDiagnostics`, and stream partial programs back into the same parser.

### Keys, Monid and privacy

- **Browser-only keys.** LLM, Monid and Unsplash keys are kept in `localStorage` and can be cleared from the API keys dialog. egaku is a static web page with no backend, so keys are never sent to or stored by egaku. Image source settings live under `egaku_asset_sources_v1`.
- **Direct browser requests.** Every LLM, Monid, image search and image download request originates in the browser from the user's IP. LLM presets that expose browser CORS work directly, including OpenRouter, OpenAI, Gemini, Anthropic (with `anthropic-dangerous-direct-browser-access`) and custom OpenAI-compatible gateways. Monid and NVIDIA NIM must expose CORS for direct browser use; if an endpoint blocks browser CORS, the UI reports it as a CORS error rather than routing through a proxy.
- **Monid flow.** When enabled, research runs through Monid's `Discover → Inspect → Run` pipeline. Before a paid run, egaku shows the price, spend so far and your spend cap, and waits for approval. Research output is injected into the generation prompt as brand copy, colors and references. On any Monid error the same generation run retries with public image sources, starting with Wallhaven.
- **No-key path.** Without any keys, presets, code editing, canvas editing, autosave, exports, share links and public asset search all work. Wallhaven, Openverse, Wikimedia Commons and Iconify need no key; Unsplash is skipped until you add a free access key. Without a Monid key, automatic research pulls images directly from the enabled public sources with Wallhaven prioritized.
- **Wallhaven without a server.** Wallhaven's API does not send CORS headers, so the browser fetches SFW (`purity=100`) search results through the CORS-enabled Jina Reader (`https://r.jina.ai/https://wallhaven.cc/api/v1/search?...`) directly from the user's IP. Results are parsed from the reader's wrapped JSON and cached in memory; the static app never proxies or scrapes Wallhaven itself. Jina Reader allows 20 requests per minute per client IP, and the UI rate-limits and caches to stay below that.
- **Remote images and exports.** Wallhaven's image CDN, Unsplash, Openverse, Wikimedia and Iconify support direct browser requests. Export and cutout fetch remote https images directly with CORS; if a host blocks CORS, the browser falls back to `wsrv.nl` from the user's IP. No image proxy runs on egaku's host.
- **On-device cutouts.** Background removal loads ModNet via Transformers.js in the browser; photos are not uploaded to a server for cutout processing. The ONNX Runtime WASM binary is loaded from jsDelivr because Cloudflare Pages rejects files over 25 MiB.

## Design system and brand

The interface uses CSS custom properties in `src/index.css` with light and dark themes (`html.dark`), toggled from the navbar or studio top bar and stored in `localStorage` as `egaku_theme_v1`.

- **Palette:** wall, surface, line, ink, muted and a single cobalt accent, with success, warning and danger tokens for both themes. Dark mode changes the interface only; artwork colors stay exactly as authored.
- **Typography:** Instrument Sans for UI, a 14-font display/serif/mono/script/JP family set (plus Devanagari fallback) for artwork and code. Monospace is reserved for code, signatures and metadata, never for interface labels.
- **Layout:** 8px spacing grid, 8px radius on controls, 0px radius on artwork. Headings and labels use sentence case. Cards and panels step up by border and surface contrast rather than heavy shadows.
- **Logo:** `public/favicon.svg` holds the Egaku mascot sticker SVG logo, rendered by `src/components/EgakuLogo.tsx` across the app, favicon, and README alongside the lowercase `egaku` wordmark.
- **Motion:** the landing poster wall drifts gently with a calm vertical float and smooth single-card hover lift/straighten (zero mouse parallax overhead). `prefers-reduced-motion: reduce` stops the animation and leaves the wall fully visible.

## Verification

- **Unit and service tests:** `npm test` runs 41 tests covering all 28 components, 14 fonts, 106 presets (with exact `parse(serialize(parse(code)))` round-trip, unique IDs, and 10-category/7-format coverage), parser diagnostics and auto-repair, serializer, tree edits, schema introspection, program transforms, ArtDirectorSkill anti-cloning, BYOK providers, direct browser fetch, Monid extraction and fallback, generator prompts, exporter dimensions, share links, Wallhaven reader URL construction and payload parsing, Unsplash mapping, client-side image relay URLs, privacy copy and image source settings.
- **Type check:** `npm run lint`.
- **Browser engine self-test:** open `/dev/selftest`. It checks 743 cases: 106 native presets, 636 reflows (every preset in every other format) and an `Adjust()` wrapper round-trip. Each case checks parsing, zero unresolved references, AST round-trip equality, text fit, horizontal clipping, artboard bounds, text collisions and `data-node-id` coverage.
- **Live lazy thumbnails:** Gallery, Studio Presets, and Landing hero cards render through `PresetThumbnail` with cached AST parsing (`IntersectionObserver` lazy-mounting in Gallery/Presets, eager mounting for the 20 Landing hero posters).

## Deploy to Cloudflare Pages

**Live:** [https://egaku.pages.dev](https://egaku.pages.dev) (Cloudflare Pages project `egaku`, `main` branch). The project is a static Vite SPA with no Functions, no build-time secrets and no database.

Deploy directly with Wrangler after logging in:

```bash
npm run build
npx wrangler pages deploy dist --project-name=egaku --branch=main
```

Or connect a Git repository:

1. Push this repository to GitHub (`https://github.com/Nirikshak01/egaku`).
2. Create a Cloudflare Pages project connected to it.
3. Set **Framework preset** to `Vite` (or `None`), **Build command** to `npm run build`, and **Build output directory** to `dist`.
4. Leave environment variables empty. There are no Pages Functions and no server secrets to configure.
5. Deploy. Cloudflare serves the SPA with `public/_redirects` (`/* /index.html 200`, copied to `dist/_redirects`), so `/gallery`, `/studio`, `/docs` and `/dev/selftest` all resolve to `index.html`.

Cloudflare Pages caps individual files at 25 MiB. The ONNX Runtime WebAssembly binary used by in-browser background removal is ~26 MiB, so the Vite build omits `ort-wasm-*.wasm` from `dist/` and `src/services/backgroundRemoval.ts` loads the runtime WASM and module loader from pinned jsDelivr URLs.

To verify the production output locally:

```bash
npm run build
ls dist/_redirects dist/favicon.svg dist/posters
find dist -type f -size +20M   # should print nothing
npx wrangler pages dev dist
```

A custom domain or `*.pages.dev` URL works with no additional routing configuration because the app is a static SPA with hash-based share links.

## Project scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite on port 3000 |
| `npm run lint` | TypeScript check with `tsc --noEmit` |
| `npm test` | Run engine and service tests |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run clean` | Remove `dist/` |
| `npm run deploy` | Build and deploy `dist/` to Cloudflare Pages project `egaku` |

## Asset credits

- **Poster artwork in presets:** rendered by the egaku engine from OpenUI Lang programs using bundled original artwork in `src/assets/images/` alongside attributed Wallhaven key art in legacy anime presets (`anime-neon-split` → `wallhaven-42kkgm`, `anime-arch-cover` → `wallhaven-9moe1x`, `anime-bento-zine` → `wallhaven-13vmo3`).
- **Public asset search:** Wallhaven (SFW results only, keyless via browser-side Jina Reader), Unsplash (free access key, direct browser request), Openverse, Wikimedia Commons and Iconify. Results keep their source attribution and license links; check each asset's license before commercial use.
- **Background removal:** ModNet via `@huggingface/transformers` (Transformers.js), executed locally in the browser.
- **Fonts:** Instrument Sans, Instrument Serif, Anton, Syne, Space Grotesk, Plus Jakarta Sans, JetBrains Mono, Noto Sans JP, Bebas Neue, Playfair Display, Caveat (`script`), Unbounded, Dela Gothic One, Oswald, DM Serif Display, Bricolage Grotesque, and Noto Sans Devanagari from Google Fonts under the SIL Open Font License / Apache 2.0.
- **Icons:** Lucide (ISC) in the interface; Iconify collections for artwork icons (per-collection licenses).
- **Engine and libraries:** `@openuidev/lang-core` (OpenUI Lang grammar and streaming parser), React, Vite, Tailwind CSS, CodeMirror 6, Zod, roughjs, modern-screenshot, jsPDF and lz-string.

Built for the **Burn The Chat OpenUI Buildathon** — Application and Best Use of Monid tracks.
