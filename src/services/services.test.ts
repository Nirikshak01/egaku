import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PROVIDER_PRESETS,
  buildProviderHeaders,
  createDefaultByokSettings,
  fetchDirect,
  isValidHttpUrl,
} from './byok';
import {
  applyStatementPatch,
  buildArtDirectorSystemPrompt,
  buildDesignControlsRequest,
  buildRepairPrompt,
  buildUserDesignMessage,
  selectDesignRecipe,
  stripOpenUIFences,
  validateOpenUIProgram,
} from './generator';
import {
  applyHeadlineChoice,
  applyLayoutChoice,
  applyPaletteChoice,
  parseDesignControls,
} from './designControls';
import {
  autoFixProgramForLint,
  contrastRatio,
  detectLayoutIssues,
  parseCssColor,
} from './domLint';
import {
  createDefaultMonidConfig,
  extractPriceFromInspect,
  extractUrlsAndColorsFromPayload,
  isWithinSpendCap,
  normalizeSpendCap,
  researchWithMonid,
} from './monid';
import {
  buildSearchQueryCandidates,
  clearPhotoQueryCache,
  clearPublicSearchCache,
  buildWallhavenReaderUrl,
  clearWallhavenCache,
  compactImageSearchQuery,
  derivePublicSearchQuery,
  extractWallhavenPayload,
  inferWallhavenCategories,
  isSafeImageUrl,
  mapUnsplashResponse,
  mapWallhavenResponse,
  searchIconifyIcons,
  searchPublicVisualAssets,
  searchUnsplashImages,
  searchWallhavenImages,
} from './publicAssets';
import {
  BACKGROUND_REMOVAL_MODEL,
  BACKGROUND_REMOVAL_MODEL_LICENSE,
  fetchImageBlobForCutout,
} from './backgroundRemoval';
import {
  buildShareUrl,
  decodeShareCode,
  encodeShareCode,
  readShareCodeFromHash,
} from './share';
import {
  addBlockInProgram,
  applyAdjustInProgram,
  buildLayerTree,
  deleteNodeInProgram,
  duplicateNodeInProgram,
  findFirstNodeOfType,
  flattenLayerTree,
  hideNodeInProgram,
  resetAdjustInProgram,
  updateNodePropInProgram,
} from '../engine/edits';
import { parseEgakuProgram } from '../engine/parser';
import { EGAKU_PRESETS } from '../engine/presets';
import { ADJUST_FIELDS, getComponentFields } from '../engine/schemaIntrospect';
import { findNodeById, getEffectiveAdjust } from '../engine/treeOps';
import {
  buildClientImageRelayUrl,
  computeTargetExportDimensions,
  isRemoteHttpUrl,
} from './exporter';

test('BYOK defines all 7 required provider presets with clean defaults', () => {
  assert.equal(PROVIDER_PRESETS.length, 7);
  const ids = PROVIDER_PRESETS.map((p) => p.id);
  assert.deepEqual(ids, [
    'openrouter',
    'openai',
    'gemini',
    'anthropic',
    'nvidia',
    'openui',
    'custom',
  ]);

  const defaults = createDefaultByokSettings();
  assert.equal(defaults.activeProvider, 'openrouter');
  assert.equal(defaults.providers.openrouter.baseUrl, 'https://openrouter.ai/api/v1');
  assert.equal(defaults.providers.openai.baseUrl, 'https://api.openai.com/v1');
  assert.equal(
    defaults.providers.gemini.baseUrl,
    'https://generativelanguage.googleapis.com/v1beta/openai'
  );
  assert.equal(defaults.providers.anthropic.baseUrl, 'https://api.anthropic.com/v1');
  assert.equal(defaults.providers.nvidia.baseUrl, 'https://integrate.api.nvidia.com/v1');
});

test('BYOK builds protocol-appropriate headers for OpenAI vs Anthropic', () => {
  const openAiHeaders = buildProviderHeaders('openai', 'sk-test-123');
  assert.equal(openAiHeaders['Authorization'], 'Bearer sk-test-123');

  const anthropicHeaders = buildProviderHeaders('anthropic', 'sk-ant-123');
  assert.equal(anthropicHeaders['x-api-key'], 'sk-ant-123');
  assert.equal(anthropicHeaders['anthropic-version'], '2023-06-01');
  assert.equal(anthropicHeaders['anthropic-dangerous-direct-browser-access'], 'true');
});

test('URL validation blocks unsafe schemes and allows https/http/local assets', () => {
  assert.equal(isValidHttpUrl('https://api.monid.ai'), true);
  assert.equal(isValidHttpUrl('http://localhost:11434/v1'), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);

  assert.equal(isSafeImageUrl('/src/assets/images/test.jpg'), true);
  assert.equal(isSafeImageUrl('https://example.com/photo.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('Monid payload extractor collects verified image URLs, hex colors, and headlines', () => {
  const extracted = extractUrlsAndColorsFromPayload({
    title: 'Kobo Kyoto Studio — Modernist Architecture',
    palette: 'Primary #111111 with accent #C2410C on #F8F7F4',
    items: [
      { imageUrl: 'https://cdn.example.com/architecture.jpg' },
      { thumbnail: 'https://cdn.example.com/detail.png' },
      { unsafe: 'javascript:alert(1)' },
    ],
  });

  assert.equal(extracted.imageUrls.length, 2);
  assert.ok(extracted.imageUrls.includes('https://cdn.example.com/architecture.jpg'));
  assert.deepEqual(extracted.hexColors, ['#111111', '#C2410C', '#F8F7F4']);
  assert.ok(extracted.texts.some((t) => t.includes('Kobo Kyoto Studio')));
});

test('Generator strips markdown fences and injects research context into Art Director prompt', () => {
  const stripped = stripOpenUIFences('```openui\nroot = Canvas("poster-2x3")\n```');
  assert.equal(stripped.trim(), 'root = Canvas("poster-2x3")');

  const sysPrompt = buildArtDirectorSystemPrompt({
    pinnedImageUrls: ['https://cdn.example.com/pinned.jpg'],
    research: {
      brandInfo: { name: 'Kobo Studio', url: 'https://kobo.example.com', tagline: 'Form & Print' },
      headlines: ['Exhibition 2026'],
      imageUrls: ['https://cdn.example.com/ref.jpg'],
      assets: [],
      paletteHints: ['#D92B2B'],
      toolsUsed: ['monid/discover:brand'],
      durationMs: 120,
      source: 'monid',
    },
  });

  assert.ok(sysPrompt.includes('Canvas('));
  assert.ok(sysPrompt.includes('LayeredStage('));
  assert.ok(sysPrompt.includes('https://cdn.example.com/pinned.jpg'));
  assert.ok(sysPrompt.includes('Kobo Studio'));
  assert.ok(sysPrompt.includes('#D92B2B'));

  const refineMsg = buildUserDesignMessage({
    prompt: 'Switch to crimson-noir duotone',
    format: 'thumb-16x9',
    mode: 'refine',
    currentProgram: 'root = Canvas("poster-2x3", "#FFF", "#111", "#D92B2B", 0.2, "none", "editorial", [])',
  });
  assert.ok(refineMsg.includes('CURRENT PROGRAM:'));
  assert.ok(refineMsg.includes('REFINEMENT INSTRUCTION: Switch to crimson-noir duotone'));
});

test('Exporter calculates 1x/2x/4x dimensions and safely builds client-side image relay URLs', () => {
  const dims1x = computeTargetExportDimensions('poster-2x3', 1);
  assert.equal(dims1x.widthPx, 1080);
  assert.equal(dims1x.heightPx, 1620);
  assert.equal(dims1x.reducedForDeviceLimit, false);

  const dims2x = computeTargetExportDimensions('poster-2x3', 2);
  assert.equal(dims2x.widthPx, 2160);
  assert.equal(dims2x.heightPx, 3240);

  const dims4x = computeTargetExportDimensions('poster-2x3', 4);
  assert.equal(dims4x.widthPx, 4320);
  assert.equal(dims4x.heightPx, 6480);

  // Largest safe size: constrained device limits shrink the multiplier and flag the reduction
  const capped = computeTargetExportDimensions('poster-2x3', 4, {
    maxSide: 5000,
    maxArea: 20_000_000,
  });
  assert.equal(capped.reducedForDeviceLimit, true);
  assert.ok(capped.widthPx <= 5000);
  assert.ok(capped.heightPx <= 5000);
  assert.ok(capped.widthPx * capped.heightPx <= 20_000_000);
  assert.equal(capped.requestedScale, 4);

  assert.equal(isRemoteHttpUrl('https://cdn.example.com/a.jpg'), true);
  assert.equal(isRemoteHttpUrl('javascript:alert(1)'), false);
  assert.equal(
    buildClientImageRelayUrl('https://cdn.example.com/a.jpg?w=800'),
    'https://wsrv.nl/?url=https%3A%2F%2Fcdn.example.com%2Fa.jpg%3Fw%3D800'
  );
  assert.equal(buildClientImageRelayUrl('javascript:alert(1)'), null);
  assert.equal(buildClientImageRelayUrl('http://cdn.example.com/a.jpg'), null);
});

test('Direct provider fetch rejects non-http URLs and always calls browser fetch directly', async () => {
  await assert.rejects(
    () => fetchDirect('javascript:alert(1)', { method: 'GET' }),
    /Invalid endpoint URL/
  );

  const originalFetch = globalThis.fetch;
  let seenUrl = '';
  let seenMethod = '';
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    seenUrl = String(input);
    seenMethod = init?.method ?? '';
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  try {
    await fetchDirect('https://custom-llm.example.com/v1/models', { method: 'POST' });
    assert.equal(seenUrl, 'https://custom-llm.example.com/v1/models');
    assert.equal(seenMethod, 'POST');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Share links round-trip OpenUI Lang code through compressed URL hash', () => {
  const code = `${EGAKU_PRESETS[0].program}\n# 日本語 & special % chars ? #`;
  const encoded = encodeShareCode(code);
  assert.ok(encoded.length > 0);
  assert.ok(!encoded.includes('#'));
  assert.equal(decodeShareCode(encoded), code);

  const url = buildShareUrl(code, 'https://egaku.example', '/studio');
  assert.ok(url.startsWith('https://egaku.example/studio#d='));
  const hash = url.slice(url.indexOf('#'));
  assert.equal(readShareCodeFromHash(hash), code);
  assert.equal(readShareCodeFromHash(''), null);
  assert.equal(readShareCodeFromHash('#other=1'), null);
});

test('Wallhaven mapper filters unsafe URLs, dedupes, and keeps attribution', () => {
  const items = mapWallhavenResponse(
    {
      items: [
        {
          id: 'abc',
          url: 'https://w.wallhaven.cc/full/abc.jpg',
          thumbnailUrl: 'https://th.wallhaven.cc/small/abc.jpg',
          title: 'Neon Alley',
          resolution: '1920x1080',
          sourceUrl: 'https://wallhaven.cc/w/abc',
        },
        { id: 'bad', url: 'javascript:alert(1)' },
        { id: 'dup', url: 'https://w.wallhaven.cc/full/abc.jpg' },
        { id: 'two', url: 'https://w.wallhaven.cc/full/two.jpg' },
      ],
    },
    'fallback query'
  );
  assert.equal(items.length, 2);
  assert.equal(items[0].title, 'Neon Alley');
  assert.equal(items[0].source, 'wallhaven');
  assert.equal(items[0].sourceUrl, 'https://wallhaven.cc/w/abc');
  assert.equal(items[1].title, 'fallback query');
  assert.equal(items[1].thumbnailUrl, 'https://w.wallhaven.cc/full/two.jpg');
});

test('Unsplash mapper filters unsafe URLs, dedupes, and keeps attribution', () => {
  const items = mapUnsplashResponse(
    {
      results: [
        {
          id: 'us1',
          alt_description: 'Concrete staircase',
          urls: {
            regular: 'https://images.unsplash.com/photo-1?w=1080',
            small: 'https://images.unsplash.com/photo-1?w=400',
          },
          user: { name: 'Ada Lens' },
          links: { html: 'https://unsplash.com/photos/us1' },
        },
        { id: 'bad', urls: { regular: 'javascript:alert(1)' } },
        {
          id: 'dup',
          urls: { regular: 'https://images.unsplash.com/photo-1?w=1080' },
        },
      ],
    },
    'fallback'
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].source, 'unsplash');
  assert.equal(items[0].title, 'Concrete staircase');
  assert.equal(items[0].attribution, 'Ada Lens · Unsplash');
  assert.equal(items[0].sourceUrl, 'https://unsplash.com/photos/us1');
  assert.equal(items[0].thumbnailUrl, 'https://images.unsplash.com/photo-1?w=400');
});

test('Unsplash search sends the key via Authorization and maps results', async () => {
  clearPublicSearchCache();
  const originalFetch = globalThis.fetch;
  let requestedUrl = '';
  let authHeader = '';
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    requestedUrl = String(input);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    authHeader = headers.Authorization ?? headers.authorization ?? '';
    return new Response(
      JSON.stringify({
        results: [
          {
            id: 'photo-1',
            alt_description: 'Modern museum',
            urls: {
              regular: 'https://images.unsplash.com/photo-1',
              small: 'https://images.unsplash.com/photo-1-small',
            },
            user: { name: 'Museum Photographer' },
            links: { html: 'https://unsplash.com/photos/photo-1' },
          },
        ],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  }) as typeof fetch;
  try {
    const items = await searchUnsplashImages('modern museum', {
      accessKey: 'test-access-key',
      orientation: 'square',
      perPage: 6,
    });
    assert.equal(items.length, 1);
    assert.equal(items[0].url, 'https://images.unsplash.com/photo-1');
    const parsed = new URL(requestedUrl);
    assert.equal(parsed.hostname, 'api.unsplash.com');
    assert.equal(parsed.searchParams.get('query'), 'modern museum');
    assert.equal(parsed.searchParams.get('per_page'), '6');
    assert.equal(parsed.searchParams.get('orientation'), 'squarish');
    assert.equal(parsed.searchParams.get('content_filter'), 'high');
    assert.equal(authHeader, 'Client-ID test-access-key');
  } finally {
    globalThis.fetch = originalFetch;
    clearPublicSearchCache();
  }
});

test('Public fallback query derivation strips prompt filler but keeps subject keywords', () => {
  assert.equal(
    derivePublicSearchQuery('Create a bold modern anime poster with neon Tokyo streets'),
    'anime neon Tokyo streets'
  );
  assert.equal(derivePublicSearchQuery('poster'), 'poster');
  assert.equal(derivePublicSearchQuery(''), '');
  assert.equal(
    compactImageSearchQuery('moody shadow silhouette portrait cinematic black background'),
    'shadow silhouette'
  );
  const candidates = buildSearchQueryCandidates(
    'moody shadow silhouette portrait cinematic black background'
  );
  assert.equal(candidates[0], 'shadow silhouette');
  assert.ok(candidates.includes('portrait'));
  assert.equal(inferWallhavenCategories('anime neon city'), '010');
  assert.equal(inferWallhavenCategories('silhouette portrait', 'wallhaven'), '111');
  assert.equal(inferWallhavenCategories('sports car'), '101');
});

test('Wallhaven reader URL enforces SFW/purity/category/orientation defaults without API keys', () => {
  clearWallhavenCache();
  const url = buildWallhavenReaderUrl('anime');
  assert.ok(url.startsWith('https://r.jina.ai/https://wallhaven.cc/api/v1/search?'));
  const parsed = new URL(url.slice('https://r.jina.ai/'.length));
  assert.equal(parsed.searchParams.get('purity'), '100');
  assert.equal(parsed.searchParams.get('categories'), '010');
  assert.equal(parsed.searchParams.get('orientation'), 'portrait');
  assert.equal(parsed.searchParams.get('q'), 'anime');
  assert.equal(parsed.searchParams.get('apikey'), null);

  const landscape = new URL(
    buildWallhavenReaderUrl('city', {
      orientation: 'landscape',
      categories: '111',
      page: 2,
    }).slice('https://r.jina.ai/'.length)
  );
  assert.equal(landscape.searchParams.get('orientation'), 'landscape');
  assert.equal(landscape.searchParams.get('categories'), '111');
  assert.equal(landscape.searchParams.get('page'), '2');
  assert.equal(landscape.searchParams.get('purity'), '100');
});

test('Wallhaven reader parses Jina-wrapped payloads and searches directly from the browser', async () => {
  clearWallhavenCache();
  const payload = {
    data: [
      {
        id: 'relay1',
        short_url: 'https://whvn.cc/relay1',
        path: 'https://w.wallhaven.cc/full/re/wallhaven-relay1.jpg',
        resolution: '1920x1080',
        dimension_x: 1920,
        dimension_y: 1080,
        category: 'general',
        purity: 'sfw',
        thumbs: { large: 'https://th.wallhaven.cc/lg/re/relay1.jpg' },
      },
    ],
  };
  const wrapped = `Title: \n\nURL Source: https://wallhaven.cc/api/v1/search\n\nMarkdown Content:\n${JSON.stringify(payload)}`;
  const parsedPayload = extractWallhavenPayload(wrapped);
  assert.ok(parsedPayload);
  assert.equal(parsedPayload.data?.[0]?.id, 'relay1');
  assert.equal(extractWallhavenPayload('not json'), null);

  const originalFetch = globalThis.fetch;
  let readerUrl = '';
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    readerUrl = String(input);
    return new Response(wrapped, {
      status: 200,
      headers: { 'content-type': 'text/plain' },
    });
  }) as typeof fetch;
  try {
    const items = await searchWallhavenImages('anime', { orientation: 'portrait' });
    assert.equal(items.length, 1);
    assert.equal(items[0].source, 'wallhaven');
    assert.equal(items[0].sourceUrl, 'https://whvn.cc/relay1');
    assert.equal(items[0].url, 'https://w.wallhaven.cc/full/re/wallhaven-relay1.jpg');
    assert.ok(readerUrl.startsWith('https://r.jina.ai/https://wallhaven.cc/api/v1/search?'));
    assert.ok(!readerUrl.includes('/api/wallhaven'));

    // Cached result avoids a second network request.
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return new Response(wrapped, { status: 200 });
    }) as typeof fetch;
    const cached = await searchWallhavenImages('anime', { orientation: 'portrait' });
    assert.equal(cached.length, 1);
    assert.equal(calls, 0);

    // Upstream 429 surfaces a clear rate-limit error.
    clearWallhavenCache();
    globalThis.fetch = (async () =>
      new Response('rate limited', { status: 429 })) as typeof fetch;
    await assert.rejects(() => searchWallhavenImages('neon city'), /20 requests\/min/);
  } finally {
    globalThis.fetch = originalFetch;
    clearWallhavenCache();
  }
});

test('Monid failure falls back to Wallhaven first and returns real public images', async () => {
  clearPublicSearchCache();
  clearWallhavenCache();
  clearPhotoQueryCache();
  const originalFetch = globalThis.fetch;
  let wallhavenCalled = false;
  let wallhavenCategories = '';
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('api.monid.ai')) {
      return new Response(JSON.stringify({ error: 'Monid is down' }), {
        status: 503,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (url.startsWith('https://r.jina.ai/https://wallhaven.cc/api/v1/search')) {
      wallhavenCalled = true;
      wallhavenCategories =
        new URL(url.slice('https://r.jina.ai/'.length)).searchParams.get('categories') ?? '';
      const payload = {
        data: [
          {
            id: 'wh1',
            short_url: 'https://whvn.cc/wh1',
            path: 'https://w.wallhaven.cc/full/ab/wallhaven-wh1.jpg',
            resolution: '1920x1080',
            dimension_x: 1920,
            dimension_y: 1080,
            thumbs: { large: 'https://th.wallhaven.cc/lg/ab/wh1.jpg' },
          },
        ],
      };
      return new Response(`Markdown Content:\n${JSON.stringify(payload)}`, {
        status: 200,
        headers: { 'content-type': 'text/plain' },
      });
    }
    if (url.includes('api.openverse.org')) {
      return new Response(JSON.stringify({ results: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ query: { pages: {} } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const bundle = await researchWithMonid('anime neon city poster', undefined, {
      enabled: true,
      baseUrl: 'https://api.monid.ai',
      apiKey: 'monid_test_key',
      spendCapUsd: 0.1,
    });
    assert.equal(bundle.source, 'fallback');
    assert.ok(wallhavenCalled, 'Wallhaven should be queried in fallback');
    assert.equal(wallhavenCategories, '010');
    assert.ok(bundle.imageUrls.includes('https://w.wallhaven.cc/full/ab/wallhaven-wh1.jpg'));
    assert.ok(bundle.toolsUsed.includes('wallhaven'));
    assert.ok(bundle.statusNote?.includes('Wallhaven first'));
    assert.ok(bundle.trace?.some((step) => step.phase === 'fallback' && step.status === 'ok'));

    const { items, toolsUsed } = await searchPublicVisualAssets('anime neon city poster', {
      preferWallhaven: true,
    });
    assert.equal(items[0].source, 'wallhaven');
    assert.deepEqual(toolsUsed, ['wallhaven']);
  } finally {
    globalThis.fetch = originalFetch;
    clearPublicSearchCache();
    clearWallhavenCache();
    clearPhotoQueryCache();
  }
});

test('Engine edits update props, Adjust transforms, hide, duplicate, add and delete while keeping valid code', () => {
  const preset = EGAKU_PRESETS[0];
  const parsed = parseEgakuProgram(preset.program);
  assert.ok(parsed.root);
  const root = parsed.root!;

  const display = findFirstNodeOfType(root, 'DisplayType');
  assert.ok(display);
  const id = display!.statementId!;

  const updated = updateNodePropInProgram(preset.program, id, 'text', 'NEW HEADLINE');
  assert.ok(updated.includes('NEW HEADLINE'));
  const reparsed = parseEgakuProgram(updated);
  assert.ok(reparsed.root);
  assert.equal(findNodeById(reparsed.root, id)?.props?.text, 'NEW HEADLINE');

  const adjusted = applyAdjustInProgram(updated, id, { dx: 5, dy: -2, rotate: 12, scaleX: 1.2 });
  assert.ok(adjusted.includes('Adjust('));
  const adjRoot = parseEgakuProgram(adjusted).root!;
  const eff = getEffectiveAdjust(adjRoot, id);
  assert.equal(eff.dx, 5);
  assert.equal(eff.dy, -2);
  assert.equal(eff.rotate, 12);
  assert.equal(eff.scaleX, 1.2);
  assert.ok(eff.hasWrapper);

  const reset = resetAdjustInProgram(adjusted, id);
  assert.ok(!reset.includes('Adjust('));
  assert.equal(getEffectiveAdjust(parseEgakuProgram(reset).root!, id).hasWrapper, false);

  const hidden = hideNodeInProgram(updated, id, true);
  assert.equal(getEffectiveAdjust(parseEgakuProgram(hidden).root!, id).hidden, true);

  const duplicated = duplicateNodeInProgram(updated, id);
  assert.ok(duplicated.newNodeId);
  assert.notEqual(duplicated.newNodeId, id);
  assert.ok(parseEgakuProgram(duplicated.code).root);

  const added = addBlockInProgram(updated, 'PhotoFrame');
  assert.ok(added.newNodeId);
  const addedRoot = parseEgakuProgram(added.code).root!;
  assert.ok(findNodeById(addedRoot, added.newNodeId!));

  const deleted = deleteNodeInProgram(updated, id);
  assert.equal(findNodeById(parseEgakuProgram(deleted).root, id), null);

  const layers = buildLayerTree(root);
  const flat = flattenLayerTree(layers);
  assert.ok(flat.some((n) => n.id === id));
  assert.ok(flat.length >= 5);
});

test('Schema introspection derives inspector fields from Zod component schemas', () => {
  const photoFields = getComponentFields('PhotoFrame');
  const names = photoFields.map((f) => f.name);
  assert.ok(names.includes('src'));
  assert.ok(names.includes('focalX'));
  assert.ok(names.includes('focalY'));
  assert.ok(names.includes('zoom'));
  assert.ok(names.includes('duotone'));

  const zoom = photoFields.find((f) => f.name === 'zoom')!;
  assert.equal(zoom.kind, 'number');
  assert.equal(zoom.min, 1);
  assert.equal(zoom.max, 4);

  const src = photoFields.find((f) => f.name === 'src')!;
  assert.equal(src.required, true);

  const canvasNames = getComponentFields('Canvas').map((f) => f.name);
  assert.ok(canvasNames.includes('format'));
  assert.ok(canvasNames.includes('grain'));
  assert.ok(canvasNames.includes('halftone'));
  assert.equal(getComponentFields('Canvas').find((f) => f.name === 'format')?.kind, 'enum');

  assert.equal(ADJUST_FIELDS.length, 7);
  assert.ok(ADJUST_FIELDS.some((f) => f.name === 'hidden'));
});



test('Sprint 2B + Phase B + Phase 4 + v2.2 presets: 106 recipes with >=3 real Wallhaven anime posters and credits', () => {
  assert.equal(EGAKU_PRESETS.length, 106);
  const animePresets = EGAKU_PRESETS.filter(
    (p) => p.id.startsWith('anime-') && p.program.includes('https://w.wallhaven.cc/full/')
  );
  assert.ok(animePresets.length >= 3, 'expected at least 3 anime posters with Wallhaven URLs');
  assert.ok(animePresets.some((p) => p.program.includes('wallhaven-13vmo3.jpg')));
  assert.ok(animePresets.some((p) => p.program.includes('wallhaven-42kkgm.jpg')));
  assert.ok(animePresets.some((p) => p.program.includes('wallhaven-9moe1x.png')));
  assert.ok(
    animePresets.every((p) => /whvn\.cc\/(13vmo3|42kkgm|9moe1x)/i.test(p.program)),
    'each anime recipe should preserve its source credit URL'
  );
  const ids = new Set(EGAKU_PRESETS.map((p) => p.id));
  assert.equal(ids.size, 106);
});

test('PhotoFrame cutout prop is schema-backed, serializable, and preserves existing props', () => {
  const fields = getComponentFields('PhotoFrame');
  assert.ok(fields.some((f) => f.name === 'cutout' && f.kind === 'boolean'));
  const cutoutIdx = fields.findIndex((f) => f.name === 'cutout');
  assert.equal(cutoutIdx, 9, 'cutout must remain at positional index 9 for backwards compatibility');
  assert.deepEqual(
    fields.slice(cutoutIdx).map((f) => f.name),
    ['cutout', 'scrim', 'scrimOpacity', 'vignette', 'blendMode'],
    'Phase 3 PhotoFrame visual props must follow cutout without shifting earlier slots'
  );

  const preset = EGAKU_PRESETS.find((p) => p.id === 'anime-arch-cover')!;
  const root = parseEgakuProgram(preset.program).root!;
  const photo = findFirstNodeOfType(root, 'PhotoFrame')!;
  const id = photo.statementId!;
  const srcBefore = String(photo.props.src);

  const updated = updateNodePropInProgram(preset.program, id, 'cutout', true);
  const reparsed = parseEgakuProgram(updated);
  assert.equal(reparsed.meta.errors.length, 0);
  const photoAfter = findFirstNodeOfType(reparsed.root!, 'PhotoFrame')!;
  assert.equal(photoAfter.props.cutout, true);
  assert.equal(photoAfter.props.src, srcBefore);
  assert.equal(photoAfter.props.clipShape, 'arch');
});

test('Generator selects recipes, repairs once, patches changed statements, and builds controls', () => {
  assert.equal(selectDesignRecipe('anime poster tokyo neon night', 'auto').id, 'anime-neon-split');
  assert.equal(selectDesignRecipe('youtube thumbnail for my tech review', 'auto').id, 'youtube-thumbnail');
  assert.equal(selectDesignRecipe('minimalist brand logo identity sheet', 'auto').id, 'minimalist-logo-sheet');

  const refinePrompt = buildUserDesignMessage({
    prompt: 'Make the headline red',
    format: 'poster-2x3',
    mode: 'refine',
    currentProgram: EGAKU_PRESETS[0].program,
    refinePatchOnly: true,
  });
  assert.ok(refinePrompt.includes('mergeStatements'));
  assert.ok(refinePrompt.includes('Return ONLY the changed or new OpenUI Lang statements'));

  const repairPrompt = buildRepairPrompt({
    program: 'root = Canvas(bad)',
    diagnostics: ['invalid-args [root]: bad Canvas args'],
  });
  assert.ok(repairPrompt.includes('invalid-args [root]'));
  assert.ok(repairPrompt.includes('BROKEN PROGRAM:'));

  const valid = validateOpenUIProgram(EGAKU_PRESETS[0].program);
  assert.equal(valid.valid, true);
  const invalid = validateOpenUIProgram('root = Canvas("poster-2x3", missingRef)');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.diagnostics.length > 0);

  const base = EGAKU_PRESETS[0].program;
  const baseRoot = parseEgakuProgram(base).root!;
  const display = findFirstNodeOfType(baseRoot, 'DisplayType')!;
  const displayId = display.statementId!;
  const patch = `${displayId} = DisplayType("CHANGED BY ITERATE", "anton", "xl", "solid", "#111111", "normal", "left")`;
  const merged = applyStatementPatch(base, patch);
  assert.notEqual(merged, base);
  assert.ok(merged.includes('CHANGED BY ITERATE'));
  assert.equal(parseEgakuProgram(merged).meta.errors.length, 0);
  assert.equal(
    findFirstNodeOfType(parseEgakuProgram(merged).root!, 'DisplayType')?.props.text,
    'CHANGED BY ITERATE'
  );

  const controlsReq = buildDesignControlsRequest({
    prompt: 'anime poster',
    program: base,
  });
  assert.ok(controlsReq.userPrompt.includes('DesignControls('));
  assert.ok(controlsReq.userPrompt.includes('3 short, bold alternative headlines'));
  assert.ok(controlsReq.systemPrompt.includes('no Canvas'));

  const stripped = stripOpenUIFences(
    '// PLAN: Skeleton = Vinyl Sleeve\n// PLAN: Fonts = unbounded + playfair + mono\nroot = Canvas("square-1x1")'
  );
  assert.ok(!stripped.includes('// PLAN:'));
  assert.ok(stripped.startsWith('root = Canvas('));

  const freshSys = buildArtDirectorSystemPrompt({
    mode: 'generate',
    format: 'square-1x1',
    prompt: 'minimalist vinyl album cover with obi strip',
    recipe: {
      id: EGAKU_PRESETS[0].id,
      title: EGAKU_PRESETS[0].title,
      category: EGAKU_PRESETS[0].category,
      format: EGAKU_PRESETS[0].format,
      description: EGAKU_PRESETS[0].description,
      program: EGAKU_PRESETS[0].program,
    },
  });
  assert.ok(freshSys.includes('ART DIRECTOR SKILL'));
  assert.ok(!freshSys.includes('KUNSTHALLE BASEL'), 'Fresh mode must never clone preset verbatim');
});

test('Generative controls parse a small OpenUI Lang panel and edit program code', () => {
  const controlsProgram =
    'root = DesignControls(["Midnight Signal", "After Hours", "Neon Harbor"], ["#07090F|#F2F4F8|#FF3D68", "#0B1220|#FFF7EC|#FF5D73", "#F4EFE6|#14110F|#E0452C"], ["centered", "split-stage"])';
  const controls = parseDesignControls(controlsProgram);
  assert.equal(controls.headlines.length, 3);
  assert.equal(controls.palettes.length, 3);
  assert.equal(controls.layouts.length, 2);
  assert.equal(controls.palettes[0].bg, '#07090F');
  assert.equal(controls.layouts[1].kind, 'split-stage');

  assert.throws(
    () =>
      parseDesignControls(
        'root = DesignControls(["Only one"], ["#000000|#FFFFFF|#FF0000"], ["centered"])'
      ),
    /headlines/
  );

  const base = EGAKU_PRESETS[0].program;
  const withHeadline = applyHeadlineChoice(base, 'New Headline');
  assert.ok(withHeadline.includes('New Headline'));
  const withPalette = applyPaletteChoice(withHeadline, controls.palettes[0]);
  const paletteRoot = parseEgakuProgram(withPalette).root!;
  assert.equal(paletteRoot.props.bg, '#07090F');
  assert.equal(paletteRoot.props.ink, '#F2F4F8');
  assert.equal(paletteRoot.props.accent, '#FF3D68');
  const withLayout = applyLayoutChoice(withPalette, controls.layouts[1]);
  const finalRoot = parseEgakuProgram(withLayout).root!;
  assert.equal(finalRoot.props.padding, 'tight');
  assert.equal(parseEgakuProgram(withLayout).meta.errors.length, 0);
});

test('DOM layout lint detects overflow, collisions, empty area, and contrast; auto-fix edits valid code', () => {
  const issues = detectLayoutIssues({
    viewportWidth: 1000,
    viewportHeight: 1000,
    elements: [
      {
        nodeId: 'overflowNode',
        nodeType: 'DisplayType',
        rect: { left: -25, top: 0, width: 300, height: 80 },
        isText: true,
      },
      {
        nodeId: 'textA',
        nodeType: 'EditorialCopy',
        rect: { left: 100, top: 100, width: 240, height: 100 },
        isText: true,
      },
      {
        nodeId: 'textB',
        nodeType: 'DisplayType',
        rect: { left: 120, top: 120, width: 240, height: 100 },
        isText: true,
      },
    ],
  });
  assert.ok(issues.some((i) => i.kind === 'overflow' && i.nodeId === 'overflowNode'));
  assert.ok(issues.some((i) => i.kind === 'collision'));
  assert.ok(issues.some((i) => i.kind === 'empty-area'));

  const smallOnly = detectLayoutIssues({
    viewportWidth: 1000,
    viewportHeight: 1000,
    elements: [
      { nodeId: 'tiny', nodeType: 'EditorialCopy', rect: { left: 10, top: 10, width: 20, height: 20 }, isText: true },
    ],
  });
  assert.ok(smallOnly.some((i) => i.kind === 'empty-area'));

  const black = parseCssColor('#000000')!;
  const white = parseCssColor('#FFFFFF')!;
  const gray = parseCssColor('rgba(120, 120, 120, 0.5)')!;
  assert.equal(contrastRatio(black, white) > 20, true);
  assert.equal(contrastRatio(gray, white) < 4.5, true);

  const base = EGAKU_PRESETS[0].program;
  const root = parseEgakuProgram(base).root!;
  const display = findFirstNodeOfType(root, 'DisplayType')!;
  const id = display.statementId!;
  const darkInk = parseCssColor('#111111')!;
  const lowContrast = contrastRatio(darkInk, black) < 1.5;
  assert.equal(lowContrast, true);

  const fix = autoFixProgramForLint({
    program: base,
    issues: [
      {
        kind: 'overflow',
        severity: 'error',
        nodeId: id,
        message: 'overflow',
        metrics: {
          left: -20,
          top: 0,
          width: 1080,
          height: 100,
          overflowLeft: 20,
          overflowTop: 0,
          overflowRight: 0,
          overflowBottom: 0,
        },
      },
      {
        kind: 'contrast',
        severity: 'warning',
        nodeId: id,
        message: 'contrast',
        suggestedColor: '#FFFFFF',
      },
    ],
    formatSpec: { width: 1080, height: 1620 },
    fallbackInk: '#FFFFFF',
  });
  assert.equal(fix.changed, true);
  assert.equal(fix.fixed.length >= 1, true);
  const fixedRoot = parseEgakuProgram(fix.code).root!;
  assert.ok(fix.code.includes('Adjust('));
  assert.equal(findNodeById(fixedRoot, id)?.props.color, '#FFFFFF');
});

test('Monid spend cap, pricing extraction, and approval-gated trace work with real payloads', async () => {
  const defaults = createDefaultMonidConfig();
  assert.equal(defaults.spendCapUsd, 0.1);
  assert.equal(normalizeSpendCap(0.25), 0.25);
  assert.equal(normalizeSpendCap(-4), 0.1);
  assert.equal(normalizeSpendCap('bad'), 0.1);

  assert.equal(extractPriceFromInspect({ priceUsd: 0.02 }), 0.02);
  assert.equal(extractPriceFromInspect({ pricing: { perCall: '$0.05' } }), 0.05);
  assert.equal(extractPriceFromInspect({ price: 0 }), 0);
  assert.equal(extractPriceFromInspect({ description: 'free' }), null);

  assert.equal(isWithinSpendCap(0, 0.1, 0.1), true);
  assert.equal(isWithinSpendCap(0.05, 0.06, 0.1), false);

  const originalFetch = globalThis.fetch;
  const approvals: Array<{ provider: string; endpoint: string; priceUsd: number }> = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (url.endsWith('/v1/discover')) {
      const isBrand = String(body.query ?? '').includes('scrape');
      return new Response(
        JSON.stringify({
          tools: [
            {
              provider: 'mockco',
              endpoint: isBrand ? '/brand' : '/search',
              description: 'Mock tool',
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (url.endsWith('/v1/inspect')) {
      const isBrand = String(body.endpoint) === '/brand';
      return new Response(
        JSON.stringify({
          inputSchema: { properties: { query: { type: 'string' }, url: { type: 'string' } } },
          price: isBrand ? 0.05 : 0.1,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    if (url.endsWith('/v1/run')) {
      const isBrand = String(body.endpoint) === '/brand';
      return new Response(
        JSON.stringify(
          isBrand
            ? {
                title: 'Mock Studio Brand',
                palette: ['#112233'],
                imageUrl: 'https://cdn.example.com/brand.jpg',
              }
            : {
                imageUrl: 'https://cdn.example.com/search.jpg',
              }
        ),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ items: [], results: [] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const bundle = await researchWithMonid(
      'modern architecture studio',
      'https://brand.example.com',
      {
        enabled: true,
        baseUrl: 'https://api.monid.ai',
        apiKey: 'monid_test_key',
          spendCapUsd: 0.1,
      },
      {
        approvePaidRun: async (request) => {
          approvals.push({
            provider: request.provider,
            endpoint: request.endpoint,
            priceUsd: request.priceUsd,
          });
          return true;
        },
      }
    );

    assert.equal(bundle.source, 'monid');
    assert.equal(approvals.length, 1, 'second run would exceed cap and must not ask for approval');
    assert.equal(approvals[0].endpoint, '/brand');
    assert.equal(approvals[0].priceUsd, 0.05);
    assert.equal(bundle.totalSpendUsd, 0.05);
    assert.equal(bundle.spendCapUsd, 0.1);
    assert.ok(bundle.trace && bundle.trace.length >= 6);
    assert.ok(bundle.trace!.some((s) => s.phase === 'run' && s.priceUsd === 0.05 && s.status === 'ok'));
    assert.ok(
      bundle.trace!.some(
        (s) => s.phase === 'run' && s.status === 'skipped' && s.result.includes('exceed')
      )
    );
    assert.ok(bundle.imageUrls.includes('https://cdn.example.com/brand.jpg'));
    assert.ok(bundle.paletteHints.includes('#112233'));
    assert.ok(bundle.statusNote?.includes('spend cap'));
  } finally {
    globalThis.fetch = originalFetch;
  }

  const deniedBundle = await (async () => {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (url.endsWith('/v1/discover')) {
        return new Response(
          JSON.stringify({ tools: [{ provider: 'mockco', endpoint: '/brand' }] }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      if (url.endsWith('/v1/inspect')) {
        return new Response(JSON.stringify({ price: 0.02 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.endsWith('/v1/run')) {
        return new Response(JSON.stringify({ imageUrl: 'https://cdn.example.com/never.jpg' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      void body;
      return new Response(JSON.stringify({ items: [], results: [] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch;
    try {
      return await researchWithMonid(
        'architecture',
        'https://brand.example.com',
        {
          enabled: true,
          baseUrl: 'https://api.monid.ai',
          apiKey: 'monid_test_key',
              spendCapUsd: 0.1,
        },
        { approvePaidRun: async () => false }
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  })();

  assert.notEqual(deniedBundle.source, 'monid');
  assert.ok(deniedBundle.trace?.some((s) => s.status === 'skipped'));
  assert.ok(!deniedBundle.imageUrls.includes('https://cdn.example.com/never.jpg'));
});

test('Client-side image relay and direct fetch keep all requests in the browser', async () => {
  assert.equal(
    buildClientImageRelayUrl('https://w.wallhaven.cc/full/ab/wallhaven-wh1.jpg'),
    'https://wsrv.nl/?url=' + encodeURIComponent('https://w.wallhaven.cc/full/ab/wallhaven-wh1.jpg')
  );
  assert.equal(buildClientImageRelayUrl('javascript:alert(1)'), null);
  assert.equal(buildClientImageRelayUrl('http://example.com/a.jpg'), null);
});

test('Privacy copy and static-only pages disclose browser-only keys with no backend proxy', () => {
  const settings = readFileSync(new URL('../components/SettingsModal.tsx', import.meta.url), 'utf8');
  assert.ok(settings.includes('stored only in your browser'));
  assert.ok(settings.includes('static web page with no backend'));
  assert.ok(settings.includes('directly from your browser'));
  assert.ok(settings.includes('never sent to or stored by egaku'));
  assert.ok(settings.includes('spendCapUsd'));
  assert.ok(!settings.includes('/api/proxy'));

  const docs = readFileSync(new URL('../pages/DocsPage.tsx', import.meta.url), 'utf8');
  const landing = readFileSync(new URL('../pages/LandingPage.tsx', import.meta.url), 'utf8');
  for (const src of [docs, landing, settings]) {
    assert.ok(!src.includes('/api/proxy'));
    assert.ok(!src.includes('/api/img'));
    assert.ok(!src.includes('/api/wallhaven'));
  }
});


test('Wallhaven browser search maps results and Iconify maps icons directly', async () => {
  clearWallhavenCache();
  clearPublicSearchCache();
  const originalFetch = globalThis.fetch;
  let upstreamUrl = '';
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    upstreamUrl = String(input);
    return new Response(
      `Title: \n\nMarkdown Content:\n${JSON.stringify({
        data: [
          {
            id: 'abc123',
            path: 'https://w.wallhaven.cc/full/ab/wallhaven-abc123.jpg',
            short_url: 'https://whvn.cc/abc123',
            resolution: '1920x2560',
            thumbs: { large: 'https://th.wallhaven.cc/lg/ab/abc123.jpg' },
          },
        ],
      })}`,
      { status: 200, headers: { 'content-type': 'text/plain' } }
    );
  }) as typeof fetch;
  try {
    const items = await searchWallhavenImages('anime');
    assert.equal(items.length, 1);
    assert.equal(items[0].sourceUrl, 'https://whvn.cc/abc123');
    const parsed = new URL(upstreamUrl.slice('https://r.jina.ai/'.length));
    assert.equal(parsed.searchParams.get('purity'), '100');
    assert.equal(parsed.searchParams.get('categories'), '010');
    assert.equal(parsed.searchParams.get('orientation'), 'portrait');
    assert.equal(parsed.searchParams.get('q'), 'anime');
  } finally {
    globalThis.fetch = originalFetch;
    clearWallhavenCache();
  }

  clearPublicSearchCache();
  let iconifyUrl = '';
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    iconifyUrl = String(input);
    return new Response(JSON.stringify({ icons: ['mdi:arrow-left', 'lucide:arrow-right'] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;
  try {
    const icons = await searchIconifyIcons('arrow', 24);
    assert.equal(icons.length, 2);
    assert.equal(icons[0].prefix, 'mdi');
    assert.equal(icons[0].name, 'arrow-left');
    assert.ok(iconifyUrl.startsWith('https://api.iconify.design/search?query=arrow'));
  } finally {
    globalThis.fetch = originalFetch;
    clearPublicSearchCache();
  }
});

test('Background removal uses Apache-2.0 ModNet and fetches https images directly in the browser', async () => {
  assert.equal(BACKGROUND_REMOVAL_MODEL, 'Xenova/modnet');
  assert.equal(BACKGROUND_REMOVAL_MODEL_LICENSE, 'Apache-2.0');

  await assert.rejects(() => fetchImageBlobForCutout('query:tokyo neon'), /Resolve the query image/);
  await assert.rejects(
    () => fetchImageBlobForCutout('http://cdn.example.com/plain.jpg'),
    /Only https:\/\/ image URLs/
  );

  const originalFetch = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    return new Response(new Uint8Array([1, 2, 3, 4]), {
      status: 200,
      headers: { 'content-type': 'image/png' },
    });
  }) as typeof fetch;
  try {
    const blob = await fetchImageBlobForCutout('https://cdn.example.com/art.png');
    assert.equal(blob.size, 4);
    assert.equal(calls[0], 'https://cdn.example.com/art.png');
    assert.equal(calls.length, 1);

    // When the direct CORS fetch fails, the browser falls back to wsrv.nl.
    calls.length = 0;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url === 'https://cdn.example.com/art.png') {
        throw new TypeError('Failed to fetch');
      }
      return new Response(new Uint8Array([5, 6]), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      });
    }) as typeof fetch;
    const fallbackBlob = await fetchImageBlobForCutout('https://cdn.example.com/art.png');
    assert.equal(fallbackBlob.size, 2);
    assert.equal(calls[0], 'https://cdn.example.com/art.png');
    assert.equal(
      calls[1],
      'https://wsrv.nl/?url=' + encodeURIComponent('https://cdn.example.com/art.png')
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('validateOpenUIProgram catches unbalanced brackets and normalizes broken post-equals newlines', () => {
  const brokenBrackets = `root = Canvas("poster-2x3", "#F6F5F0", "#111111", "#FF4D00", 0.08, "none", "editorial", [hero
hero = DisplayType("WIN", "unbounded", "xl", "solid", "#111111", "normal", "left")`;
  const resBroken = validateOpenUIProgram(brokenBrackets);
  assert.equal(resBroken.valid, false);
  assert.ok(
    resBroken.diagnostics.some((d) => /unbalanced/i.test(d)),
    `Expected unbalanced delimiter diagnostic, got: ${JSON.stringify(resBroken.diagnostics)}`
  );

  const wrappedAssign = `root = Canvas("poster-2x3", "#F6F5F0", "#111111", "#FF4D00", 0.08, "none", "editorial", [hero])
hero =
DisplayType("WIN", "unbounded", "xl", "solid", "#111111", "normal", "left")`;
  const resWrapped = validateOpenUIProgram(wrappedAssign);
  assert.equal(resWrapped.valid, true, JSON.stringify(resWrapped.diagnostics));
});
