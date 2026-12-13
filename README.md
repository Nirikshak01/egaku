<p align="center">
  <img src="Public/egaku.svg" alt="Egaku (描く) Logo" width="220" />
</p>

<h1 align="center">描く Egaku</h1>

<p align="center">
  <strong>AI-Native Generative Vector Graphics Engine, Bidirectional OpenUI Vector Lang Compiler &amp; Interactive Design Studio</strong>
</p>

<p align="center">
  <em>Posters • Banners • Logos • Architecture Diagrams • Illustrations — Zero Heavy Headless Browser Dependencies</em>
</p>

---

## Showcase

| Swiss Editorial Poster (`800×1120`) | Gradient Mesh & Starburst Poster (`800×1120`) |
| :---: | :---: |
| ![Demo 1 — Swiss Editorial Poster](Public/1.png) | ![Demo 2 — Gradient Mesh Poster](Public/2.png) |
| **Editorial Typography & Geometric Layout** | **Atmospheric Poster with Openverse / Stock Visuals** |
| ![Demo 3 — Editorial Geometric Poster](Public/3.png) | ![Demo 4 — Photographic Poster](Public/4.png) |

---

## Why Egaku?

Raw XML `<svg>` wastes LLM tokens on verbose closing tags, repeated namespaces, and boilerplate `<defs>`. **Egaku (描く)** introduces **OpenUI Vector Lang (`*.oui`)** — a compact, line-oriented declarative DSL that lets LLMs stream studio-grade posters, banners, logos, and diagrams in **~50–78% fewer tokens** than raw SVG, while compiling bidirectionally between `.oui` and standalone `.svg`.

Built to run smoothly on a **4GB RAM Linux machine** with zero Chromium/Puppeteer bloat — in the browser, in any terminal over SSH/Wayland, or as a zero-dependency Node library.

---

## Architecture

```
                     ┌──────────────────────────────────────┐
                     │        LLM Stream / Hand-Edited       │
                     │       OpenUI Vector Lang (*.oui)      │
                     └──────────────────┬───────────────────┘
                                        │
                    parseOpenUIStream() │  (zero-drop tolerant AST)
                                        ▼
┌───────────────────┐        ┌─────────────────────┐        ┌───────────────────────┐
│   Raw .svg File   │───────▶│    @egaku/core      │───────▶│   Standalone <svg>    │
│  (Logos / Icons)  │        │  Bidirectional AST  │        │  with <defs>/<style>  │
└───────────────────┘        └──────────┬──────────┘        └───────────┬───────────┘
  compileSvgToOpenUI()                  │                               │
                                        ├───────────────────────────────┤
                                        ▼                               ▼
                         ┌──────────────────────────┐    ┌──────────────────────────┐
                         │      egaku (CLI/TUI)     │    │   egaku-web (Studio)     │
                         │  esbuild 166KB binary    │    │  React + Tailwind CSS    │
                         │  Unicode Half-Block TUI  │    │  Direct Block Editor     │
                         └──────────────────────────┘    └──────────────────────────┘
```

### Monorepo Packages

| Package | Name | Description |
|---|---|---|
| `packages/core` | `@egaku/core` | Zero-dependency OpenUI Vector Lang parser, streaming AST builder, SVG renderer, SVG-to-OpenUI reverse compiler, 67 built-in vector icons, layer-block manipulator, and token benchmark engine |
| `packages/cli` | `egaku` | Fast interactive split-pane TUI + CLI bundled with `esbuild` (~166KB) with pure-TS Unicode half-block vector preview |
| `packages/web` | `egaku-web` | Figma/Canva-grade React + TypeScript + Tailwind CSS vector & graphic design studio with direct canvas manipulation, Z-index Layers Manager, and Demo Mode |

---

## Key Capabilities

### 1. Interactive Vector & Graphic Design Studio (`egaku-web`)
- **Direct Manipulation Canvas**: Click any element to select with bounding box, **8 resize handles**, and **rotation handle**. Drag to move with **smart alignment snap guides** to canvas center & edges.
- **Direct Text Editing**: Edit any `text`, `text_arc`, `pill`, or `button` label directly inside the **Properties Bar** text box or **double-click** on the canvas.
- **Contextual Properties Bar**: Adjust typography (`Syne`, `Oswald`, `Playfair Display`, `Great Vibes`, `Inter`, `JetBrains Mono`), size, weight, letter spacing, fill/stroke colors, corner radius (`rx`), image fit, opacity, duplicate (`Ctrl+D`), delete (`Del`/`Backspace`), and Undo/Redo (`Ctrl+Z` / `Ctrl+Shift+Z`).
- **Z-Index Layers Panel**: Front-to-back stacking list with drag-and-drop reordering, `Front` / `↑` / `↓` / `Back` controls, Eye visibility toggle (`hidden=true`), Lock toggle, Duplicate, and Delete.
- **3-Tab `+ Image` Picker & Open Images**:
  - Upload transparent **PNG / JPG / WebP / SVG** cutouts (stored compactly as `@asset_N` in OpenUI Lang) or drag-and-drop anywhere onto the window.
  - Paste any direct `https://...` image URL.
  - Search **Openverse / Wikimedia Commons** live with zero API key, or let the LLM generate `image ... src="stock:<keywords>"` which auto-resolves in the browser.
- **Quick `+ Pro ▾` Tools**: 1-click insertion for `+ Icon`, `+ Pill`, `+ Star`, `+ Barcode`, and `+ Frame`, alongside `+ Text`, `+ Rect`, `+ Circle`, `+ Line`.
- **Design Modes & Themes**: Switch between `Auto`, `Poster` (`800×1120`), `Banner` (`1280×720`), and `Logo` (`512×512`) generation modes, and toggle `Editorial Light`, `Nothing Dark`, and `Tokyo Night` themes live.
- **Clean Export**: Export standalone `.svg`, high-DPI `.png` (`1x` / `2x` with embedded `@asset_N` & CORS-safe remote images), or copy OpenUI Vector Lang.

### 2. Multi-Provider API & Live Model Fetching
- Built-in presets for **OpenUI** (`https://api.thesys.dev/v1`), **Custom / OpenAI-Compat** (LiteLLM, proxies, vLLM), **OpenAI**, **OpenRouter**, **Gemini**, **Groq**, and local **Ollama** (`http://localhost:11434/v1`).
- Live `GET /models` fetching with searchable model selector, manual model override, and built-in **Demo Mode** (5 gallery-worthy designs that stream out-of-the-box with zero API key).

---

## OpenUI Vector Lang (`*.oui`) Syntax Reference

One primitive per line — engineered for token-efficient, progressive LLM streaming:

```text
# Canvas & Definitions
canvas <width> <height> [bgHex|bg=none|bg=url(#id)]
def_grad <id> <linear|radial> <coords> <color1@offset1,color2@offset2,...>
def_pattern <id> <w> <h> <dots|grid|lines|diag|cross> [color=<hex>] [op=<0..1>]
def_filter <id> <glow|shadow|blur> [blur=<n>] [dx=<n>] [dy=<n>] [color=<hex>] [op=<0..1>]
def_clip <id> ... end_clip
group [id=<name>] [name="<label>"] [op=<0..1>] [transform="..."] [clip=url(#id)] [blend=...] ... end_group
mirror_x <axisX> [id=<name>] ... end_mirror

# Raw Vector Primitives
rect <x> <y> <w> <h> [rx=<r>] [ry=<r>] [fill=...] [stroke=...] [sw=<w>] [op=...] [rot=<deg>] [blend=...] [anim=...]
circle <cx> <cy> <r> [fill=...] [stroke=...] [sw=...] [op=...] [rot=...] [anim=...]
ellipse <cx> <cy> <rx> <ry> [fill=...] [stroke=...] [sw=...] [op=...] [rot=...]
line <x1> <y1> <x2> <y2> [stroke=...] [sw=...] [cap=<round|butt|square>] [dash=<a,b>] [op=...]
polygon <x1,y1 x2,y2 ...> [fill=...] [stroke=...] [sw=...] [op=...] [rot=...]
polyline <x1,y1 x2,y2 ...> [fill=none] [stroke=...] [sw=...] [cap=...] [join=...] [dash=...]
path "<d>" [fill=...] [stroke=...] [sw=...] [cap=...] [join=...] [dash=...] [filter=...] [clip=...] [anim=<draw|pulse|float|spin|fade>]
text <x> <y> "<content>" [font=<display|condensed|serif|script|sans|mono>] [size=<px>] [weight=<400..800>] [fill=...] [anchor=<start|middle|end>] [valign=<top|middle|bottom>] [maxw=<px>] [tracking=<num>] [leading=<num>]
text_arc <cx> <cy> <r> "<content>" [pos=<top|bottom>] [font=...] [size=...] [weight=...] [fill=...] [tracking=...]
image <x> <y> <w> <h> src="<@asset_N|https://...|stock:keywords>" [fit=<contain|cover|fill>] [rx=<r>] [op=...] [rot=...]

# Pro Design Components
mesh_bg <color1> <color2> <color3> [color4] [bg=#09090B]
icon <name> <x> <y> <size> [color=#FFFFFF] [sw=2] [op=1] [rot=0]   # 67 built-in icons + Iconify (lucide:*, mdi:*)
pill <x> <y> "<label>" [bg=...] [color=...] [stroke=...] [size=13] [font=mono] [icon=<name>]
button <x> <y> "<label>" [bg=...] [color=...] [size=16] [font=sans] [icon=<name>] [glow=true]
star <cx> <cy> <rOuter> <rInner> <points> [fill=...] [stroke=...] [sw=...] [rot=...]
barcode <x> <y> <w> <h> [color=#FFFFFF] [op=0.8] [seed=42]
frame <x> <y> <w> <h> [style=<corners|full|crosshairs|dashed>] [color=...] [sw=1.5] [size=20]
card <x> <y> <w> <h> [bg=#161B22] [stroke=#30363D] [rx=16] [op=0.9]
divider <x> <y> <w> [style=<solid|dashed|double|diamond>] [color=...] [op=0.4]
```

---

## Quick Start

### Install, Build & Test

```bash
npm install
npm run build
npm test
```

### Web Studio (`egaku-web`)

```bash
npm run dev:web
```

### CLI & Interactive TUI (`egaku`)

```bash
# Launch interactive split-pane TUI workspace
node packages/cli/dist/egaku.mjs

# Generate a vector from a prompt (uses Demo Mode if no API key is set)
node packages/cli/dist/egaku.mjs gen "Swiss brutalist jazz festival poster" -o poster.svg --oui poster.oui

# Reverse-compile an existing SVG into OpenUI Vector Lang
node packages/cli/dist/egaku.mjs compile Public/egaku.svg -o egaku.oui

# Compile an .oui file back into standalone SVG
node packages/cli/dist/egaku.mjs render poster.oui -o out.svg

# Interactive configuration with live model fetching (~/.config/egaku/config.json)
node packages/cli/dist/egaku.mjs config

# Fetch and list available models from the configured OpenAI-compatible endpoint
node packages/cli/dist/egaku.mjs models [filter]
```

#### Interactive TUI Shortcuts & Slash Commands

- `Tab` — Switch left pane (`[1] Live Vector Preview` | `[2] OpenUI Lang Stream` | `[3] Raw SVG`)
- `Ctrl+T` — Cycle CLI themes (`tokyo-night`, `nothing-dark`, `nothing-light`, `catppuccin-mocha`, `gruvbox`, `nord`)
- `/url <base_url>`, `/key <api_key|clear>`, `/provider <openui|custom|openai|openrouter|gemini|groq|ollama>`
- `/fetch [filter]` / `/models [filter]` — Fetch live models (`GET /models`) and list numbered matches
- `/model <id_or_number>` — Select a model by ID or number from `/models`
- `/theme <name>`, `/import <file.svg>`, `/export <out.svg>`, `/clear`, `/help`

---

## Token-Savings Benchmarks

Measured across the 5 built-in showcase scenes using `calculateTokenMetrics`:

| Design | Canvas | OpenUI Lang (`*.oui`) | Standalone SVG | Savings |
|---|---|---|---|---|
| Swiss brutalist jazz festival poster | `800×1120` | ~425 tokens | ~900 tokens | **~53%** |
| Sunset Mt. Fuji & Shinkansen | `1200×720` | ~380 tokens | ~820 tokens | **~54%** |
| Generative AI Architecture Diagram | `1000×680` | ~460 tokens | ~1,040 tokens | **~56%** |
| Geometric Origami Fox Mark | `512×512` | ~220 tokens | ~490 tokens | **~55%** |
| Cyberpunk Neon Cyber-Helmet | `512×512` | ~235 tokens | ~540 tokens | **~56%** |

*(Savings reach **70–85%** on verbose exported SVGs from Figma/Illustrator stripped by `compileSvgToOpenUI` and on Pro Components like `mesh_bg`, `barcode`, `icon`, and `mirror_x`.)*
