import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseOpenUIStream,
  parseOpenUI,
  renderToSvg,
  compileSvgToOpenUI,
  calculateTokenMetrics,
  DEMO_DESIGNS,
  normalizeBaseUrl,
  buildModelsEndpoint,
  buildChatCompletionsEndpoint,
  fetchAvailableModels,
  PROVIDER_PRESETS,
  extractLayerBlocks,
  reorderLayerBlock,
  duplicateLayerBlock,
  deleteLayerBlock,
  deleteSelectedLine,
  updateLineTokens,
  toggleLineHidden,
  BUILTIN_ICON_NAMES,
} from './index.js';

describe('@egaku/core parser & streaming', () => {
  it('safely ignores incomplete trailing lines mid-stream without throwing', () => {
    const chunk1 = 'canvas 512 512 #111111\ncircle 256 256 80 fill=#FF3B30\nrec';
    const ast1 = parseOpenUIStream(chunk1);
    assert.equal(ast1.canvas.width, 512);
    assert.equal(ast1.canvas.height, 512);
    assert.equal(ast1.canvas.bgHex, '#111111');
    assert.equal(ast1.nodes.length, 1);
    assert.equal(ast1.nodes[0].kind, 'circle');

    const chunk2 = chunk1 + 't 100 100 50 50 rx=8 fill=#FFFFFF\n';
    const ast2 = parseOpenUIStream(chunk2);
    assert.equal(ast2.nodes.length, 2);
    assert.equal(ast2.nodes[1].kind, 'rect');
    if (ast2.nodes[1].kind === 'rect') {
      assert.equal(ast2.nodes[1].rx, 8);
    }
  });

  it('parses all DSL primitives and nested groups accurately', () => {
    const doc = [
      'canvas 640 480 #FAFAFA',
      'def_grad g1 linear 0,0,100,100 #FF0000@0%,#0000FF@100%',
      'def_glow glow1 6 #7AA2F7',
      'group hero opacity=0.9 transform="translate(10, 20)"',
      'rect 10 20 100 50 rx=6 fill=url(#g1) stroke=#111111 sw=2 op=0.8',
      'circle 100 100 40 fill=#FFFFFF',
      'ellipse 200 200 30 15 fill=#00FF00',
      'line 0 0 100 100 stroke=#333333 sw=3 cap=round dash=4,2',
      'polygon 10,10 50,10 30,40 fill=#D97757',
      'path "M 0 0 L 50 50 Z" fill=none stroke=#111111 sw=2 cap=round join=round filter=url(#glow1) anim=draw',
      'text 320 400 "Hello & <Egaku>" size=18 weight=700 fill=#111111 anchor=middle tracking=4',
      'end_group',
    ].join('\n');

    const ast = parseOpenUI(doc);
    assert.equal(ast.diagnostics.length, 0);
    assert.equal(ast.defs.length, 2);
    assert.equal(ast.nodes.length, 1);
    const group = ast.nodes[0];
    assert.equal(group.kind, 'group');
    if (group.kind === 'group') {
      assert.equal(group.id, 'hero');
      assert.equal(group.opacity, 0.9);
      assert.equal(group.transform, 'translate(10, 20)');
      assert.equal(group.children.length, 7);
    }
  });

  it('renders clean standalone SVG with defs, styles, and escaped text', () => {
    const doc = [
      'canvas 512 512 #000000',
      'def_grad sun radial 50,50,50,50 #FF3B30@0%,#000000@100%',
      'circle 256 256 120 fill=url(#sun) anim=pulse',
      'text 256 440 "A & B" size=16 anchor=middle fill=#FFFFFF',
    ].join('\n');

    const svg = renderToSvg(parseOpenUI(doc));
    assert.ok(svg.includes('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'));
    assert.ok(svg.includes('<radialGradient id="sun" cx="50%" cy="50%" r="50%">'));
    assert.ok(svg.includes('@keyframes egaku-pulse'));
    assert.ok(svg.includes('class="egaku-anim-pulse"'));
    assert.ok(svg.includes('A &amp; B'));
    assert.ok(svg.endsWith('</svg>'));
  });

  it('supports patterns, clips, filters, multi-line text, SVG aliases, and smart gradient coords', () => {
    const doc = [
      'canvas 800 1120 #F4EFE6',
      'def_grad g_norm linear 0,0,0,1 #111111@0%,#FFFFFF@100%',
      'def_grad g_px radial 256,256,180 #FF3B30@0%,#000000@100%',
      'def_pattern dots 20 20 dots color=#111111 op=0.2',
      'def_filter drop shadow blur=8 dx=0 dy=4 color=#000000 op=0.3',
      'def_clip frame',
      'rect 40 40 720 1040',
      'end_clip',
      'rect 0 0 800 1120 fill=url(#dots)',
      'polyline 10,10 50,50 90,10 stroke=#111111 stroke-width=3 stroke-dasharray=8,12 opacity=0.8',
      'rect 100 100 200 200 fill=url(#g_norm) filter=url(#drop) clip=url(#frame) blend=multiply',
      'text 400 200 "LINE ONE\\nLINE TWO" font=mono font-size=24 font-weight=700 anchor=middle leading=1.3',
      'use #dots x=10 y=10',
    ].join('\n');

    const ast = parseOpenUI(doc);
    assert.equal(ast.diagnostics.length, 0);
    assert.equal(ast.canvas.width, 800);
    assert.equal(ast.canvas.height, 1120);
    assert.equal(ast.defs.length, 5);

    const svg = renderToSvg(ast);
    assert.ok(svg.includes('<linearGradient id="g_norm" x1="0%" y1="0%" x2="0%" y2="100%">'));
    assert.ok(svg.includes('<radialGradient id="g_px" gradientUnits="userSpaceOnUse" cx="256" cy="256" r="180">'));
    assert.ok(svg.includes('<pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse">'));
    assert.ok(svg.includes('<feDropShadow dx="0" dy="4" stdDeviation="8"'));
    assert.ok(svg.includes('<clipPath id="frame">'));
    assert.ok(svg.includes('stroke-dasharray="8,12"'));
    assert.ok(svg.includes('style="mix-blend-mode: multiply"'));
    assert.ok(svg.includes('<tspan x="400" dy="0">LINE ONE</tspan>'));
    assert.ok(svg.includes('<tspan x="400" dy="31">LINE TWO</tspan>'));
    assert.ok(svg.includes('<use href="#dots" x="10" y="10" />'));
  });
});

describe('@egaku/core reverse compiler & token metrics', () => {
  it('reverse compiles raw SVG into compact OpenUI Vector Lang and flattens redundant groups', () => {
    const rawSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#7AA2F7" />
      <stop offset="100%" stop-color="#BB9AF7" />
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="400" height="400" fill="#1A1B26" />
  <g id="redundant">
    <circle cx="200" cy="200" r="80" style="fill: url(#bgGrad); stroke: #FFFFFF; stroke-width: 2px;" />
    <path d="M 100 200 L 300 200" stroke="#9ECE6A" stroke-width="3" stroke-linecap="round" />
  </g>
  <g id="moved" transform="translate(10, 20)" opacity="0.8">
    <rect x="10" y="10" width="40" height="40" rx="4" fill="#F7768E" />
  </g>
</svg>`;

    const oui = compileSvgToOpenUI(rawSvg);
    assert.ok(oui.startsWith('canvas 400 400 #1A1B26'));
    assert.ok(oui.includes('def_grad bgGrad linear 0,0,100,100 #7AA2F7@0%,#BB9AF7@100%'));
    assert.ok(!oui.includes('group redundant'), 'redundant group should be flattened');
    assert.ok(oui.includes('group moved opacity=0.8 transform="translate(10, 20)"'));
    assert.ok(oui.includes('circle 200 200 80 fill=url(#bgGrad) stroke=#FFFFFF sw=2'));
    assert.ok(oui.includes('path "M 100 200 L 300 200" stroke=#9ECE6A sw=3 cap=round'));

    // Round-trip verification
    const roundTripSvg = renderToSvg(parseOpenUI(oui));
    assert.ok(roundTripSvg.includes('viewBox="0 0 400 400"'));
    assert.ok(roundTripSvg.includes('<circle cx="200" cy="200" r="80"'));
  });

  it('calculates substantial token savings across all built-in demo designs', () => {
    for (const demo of DEMO_DESIGNS) {
      const svg = renderToSvg(parseOpenUI(demo.oui));
      const metrics = calculateTokenMetrics(demo.oui, svg);
      assert.ok(metrics.openuiTokens < metrics.svgTokens, `${demo.id} should use fewer tokens`);
      assert.ok(metrics.savingsPercent > 35, `${demo.id} savings (${metrics.savingsPercent}%) should be significant`);
    }
  });
});

describe('@egaku/core URL normalization & fetchAvailableModels', () => {
  it('normalizes OpenAI-compatible Base URLs without duplicating /v1', () => {
    assert.equal(normalizeBaseUrl('https://api.openai.com/v1/'), 'https://api.openai.com/v1');
    assert.equal(normalizeBaseUrl('https://api.openai.com'), 'https://api.openai.com/v1');
    assert.equal(
      normalizeBaseUrl('https://generativelanguage.googleapis.com/v1beta/openai/'),
      'https://generativelanguage.googleapis.com/v1beta/openai',
    );
    assert.equal(normalizeBaseUrl('http://localhost:11434'), 'http://localhost:11434/v1');
    assert.equal(normalizeBaseUrl('http://localhost:11434/v1/models'), 'http://localhost:11434/v1');
    assert.equal(
      buildModelsEndpoint('https://proxy.example.com/v1/chat/completions'),
      'https://proxy.example.com/v1/models',
    );
    assert.equal(
      buildChatCompletionsEndpoint('https://openrouter.ai/api/v1/'),
      'https://openrouter.ai/api/v1/chat/completions',
    );
    assert.equal(Object.keys(PROVIDER_PRESETS)[0], 'openui');
    assert.equal(PROVIDER_PRESETS.openui.baseUrl, 'https://api.thesys.dev/v1');
    assert.equal(PROVIDER_PRESETS.ollama.baseUrl, 'http://localhost:11434/v1');
    assert.equal(PROVIDER_PRESETS.gemini.baseUrl, 'https://generativelanguage.googleapis.com/v1beta/openai');
  });

  it('fetches, parses, and alphabetically sorts models across OpenAI, Gemini, and array shapes', async () => {
    const origFetch = globalThis.fetch;
    try {
      let capturedUrl = '';
      let capturedHeaders: Record<string, string> = {};

      // 1. Standard OpenAI { data: [{ id }] } + OpenRouter headers
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        capturedUrl = String(input);
        capturedHeaders = (init?.headers as Record<string, string>) ?? {};
        return new Response(
          JSON.stringify({
            data: [{ id: 'z-model' }, { id: 'a-model' }, { id: 'm-model' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }) as typeof fetch;

      const res1 = await fetchAvailableModels({
        provider: 'openrouter',
        baseUrl: 'https://openrouter.ai/api/v1/',
        apiKey: 'sk-or-test',
      });
      assert.equal(res1.ok, true);
      assert.deepEqual(res1.models, ['a-model', 'm-model', 'z-model']);
      assert.equal(capturedUrl, 'https://openrouter.ai/api/v1/models');
      assert.equal(capturedHeaders.Authorization, 'Bearer sk-or-test');
      assert.equal(capturedHeaders['X-Title'], 'Egaku');

      // 2. Local endpoint without API key & { models: [{ name: "models/..." }] } shape
      globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
        capturedHeaders = (init?.headers as Record<string, string>) ?? {};
        return new Response(
          JSON.stringify({
            models: [{ name: 'models/gemini-2.5-pro' }, { name: 'models/gemini-2.5-flash' }],
          }),
          { status: 200 },
        );
      }) as typeof fetch;

      const res2 = await fetchAvailableModels({
        provider: 'ollama',
        baseUrl: 'http://localhost:11434',
        apiKey: '',
      });
      assert.equal(res2.ok, true);
      assert.deepEqual(res2.models, ['gemini-2.5-flash', 'gemini-2.5-pro']);
      assert.equal(capturedHeaders.Authorization, undefined);

      // 3. Error response handling
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ error: { message: 'Invalid API key' } }), {
          status: 401,
          statusText: 'Unauthorized',
        })) as typeof fetch;

      const res3 = await fetchAvailableModels({
        provider: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: 'bad',
      });
      assert.equal(res3.ok, false);
      assert.match(res3.error ?? '', /401.*Invalid API key/);

      // 4. Empty models list handled gracefully
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ data: [] }), { status: 200 })) as typeof fetch;

      const res4 = await fetchAvailableModels({
        provider: 'openui',
        baseUrl: 'https://api.thesys.dev/v1',
        apiKey: 'test-key',
      });
      assert.equal(res4.ok, true);
      assert.deepEqual(res4.models, []);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});

describe('@egaku/core studio primitives & layerOps', () => {
  it('renders image with asset resolution, text_arc, mirror_x, rot, and interactive data-oui-line', () => {
    const doc = [
      'canvas 512 512 #FFFFFF',
      'mirror_x 256 id=wings',
      'path "M 140 200 L 240 260 L 180 320 Z" fill=#111111',
      'end_mirror',
      'text_arc 256 256 180 "EGAKU • STUDIO" start=-90 font=serif size=20 fill=#111111 tracking=4',
      'image 156 156 200 200 src="@asset_1" fit=cover rx=24 rot=15',
      'rect 10 10 40 40 fill=#FF0000 hidden=true',
    ].join('\n');

    const ast = parseOpenUI(doc);
    assert.equal(ast.diagnostics.length, 0);

    const svg = renderToSvg(ast, {
      assets: { '@asset_1': 'data:image/png;base64,AAAA' },
      interactive: true,
    });
    assert.ok(svg.includes('transform="translate(512, 0) scale(-1, 1)"'));
    assert.ok(svg.includes('<textPath href="#egaku_arc_0"'));
    assert.ok(svg.includes('href="data:image/png;base64,AAAA"'));
    assert.ok(svg.includes('preserveAspectRatio="xMidYMid slice"'));
    assert.ok(svg.includes('rotate(15 256 256)'));
    assert.ok(svg.includes('data-oui-line="1"'));
    assert.ok(!svg.includes('fill="#FF0000"'), 'hidden layer should not render into SVG');
  });

  it('extracts, reorders, duplicates, hides, updates, and deletes layer blocks cleanly', () => {
    const doc = [
      'canvas 800 1120 #F4EFE6',
      'rect 40 40 200 100 fill=#111111 name="BG Card"',
      'group badges',
      'circle 400 400 60 fill=#FF3B30',
      'end_group',
      'text 400 200 "POSTER" font=condensed size=96 fill=#111111',
    ].join('\n');

    const blocks = extractLayerBlocks(doc);
    assert.equal(blocks.length, 3);
    assert.equal(blocks[0].badge, 'RECT');
    assert.equal(blocks[0].label, 'BG Card');
    assert.equal(blocks[1].badge, 'GRP');
    assert.equal(blocks[1].lineStart, 2);
    assert.equal(blocks[1].lineEnd, 4);
    assert.equal(blocks[2].badge, 'TXT');

    // Bring first block (rect) to front
    const reordered = reorderLayerBlock(doc, 0, 'front');
    const blocksAfter = extractLayerBlocks(reordered);
    assert.equal(blocksAfter[2].badge, 'RECT');
    assert.equal(blocksAfter[0].badge, 'GRP');

    // Toggle hidden
    const hiddenDoc = toggleLineHidden(doc, 1);
    assert.ok(extractLayerBlocks(hiddenDoc)[0].hidden);

    // Update positional & attributes
    const updated = updateLineTokens(doc, 5, {
      positional: { 1: 420 },
      attrs: { size: 120, fill: '#D97757' },
      quotedContent: { tokenIdx: 3, value: 'NEW TITLE' },
    });
    const astUpd = parseOpenUI(updated);
    const txt = astUpd.nodes[2];
    assert.equal(txt.kind, 'text');
    if (txt.kind === 'text') {
      assert.equal(txt.x, 420);
      assert.equal(txt.size, 120);
      assert.equal(txt.fill, '#D97757');
      assert.equal(txt.content, 'NEW TITLE');
    }

    // Duplicate & delete
    const { nextOui, newLineIndex } = duplicateLayerBlock(doc, 1, 1);
    assert.equal(newLineIndex, 2);
    assert.equal(extractLayerBlocks(nextOui).length, 4);
    const deleted = deleteLayerBlock(nextOui, 2, 2);
    assert.equal(extractLayerBlocks(deleted).length, 3);
  });

  it('renders Pro design components (icon, pill, button, star, barcode, frame, mesh_bg, divider, text_arc pos=top/bottom, maxw, valign) and safe group-child deletion', () => {
    assert.ok(BUILTIN_ICON_NAMES.length >= 60);

    const doc = [
      'canvas 1280 720 #09090B',
      'mesh_bg #3B82F6 #8B5CF6 #EC4899 bg=#09090B',
      'frame 32 32 1216 656 style=corners color=#FFFFFF sw=1.5 size=20',
      'card 720 120 480 480 bg=#161B22 rx=16',
      'pill 72 140 "NEW RELEASE" bg=#1E293B color=#38BDF8 icon=sparkles',
      'text 72 220 "SHIP VECTOR UI FASTER THAN EVER" font=display size=64 maxw=420 fill=#FFFFFF',
      'button 72 440 "Get Started" bg=#FF3B30 color=#FFFFFF icon=arrow-right glow=true',
      'icon rocket 800 200 48 color=#7AA2F7',
      'star 960 320 60 26 8 fill=#F2B705',
      'barcode 72 560 180 40 color=#FFFFFF seed=42',
      'divider 72 520 400 style=diamond color=#FFFFFF',
      'text_arc 256 256 180 "TOP BADGE" pos=top font=mono size=16 fill=#FFFFFF',
      'text_arc 256 256 180 "BOTTOM BADGE" pos=bottom font=mono size=16 fill=#FFFFFF',
      'group nested',
      'rect 10 10 40 40 fill=#FF0000',
      'circle 80 80 20 fill=#00FF00',
      'end_group',
      'text 256 256 "SA" font=serif size=48 anchor=middle valign=middle fill=#FFFFFF',
    ].join('\n');

    const ast = parseOpenUI(doc);
    assert.equal(ast.diagnostics.length, 0);

    const svg = renderToSvg(ast, { interactive: true });
    assert.ok(svg.includes('<filter id="egaku_mesh_blur"'));
    assert.ok(svg.includes('dominant-baseline="central"'));
    assert.ok(svg.includes('<tspan x="72"'));
    assert.ok(svg.includes('A 180 180 0 1 1 256 76'));
    assert.ok(svg.includes('A 180 180 0 1 0 256 436'));
    assert.ok(svg.includes('NEW RELEASE'));
    assert.ok(svg.includes('Get Started'));
    assert.ok(svg.includes('data-oui-kind="star"'));
    assert.ok(svg.includes('data-oui-kind="barcode"'));

    // Deleting child rect (line 14) inside `group nested` must NOT delete sibling circle (line 15) or the group!
    const afterChildDelete = deleteSelectedLine(doc, 14);
    const astAfter = parseOpenUI(afterChildDelete);
    const grp = astAfter.nodes.find((n) => n.kind === 'group');
    assert.ok(grp && grp.kind === 'group');
    assert.equal(grp.children.length, 1);
    assert.equal(grp.children[0].kind, 'circle');
  });
});
