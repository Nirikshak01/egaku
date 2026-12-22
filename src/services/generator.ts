import type { ParseResult } from '@openuidev/lang-core';
import { egakuLibrary } from '../engine/library';
import {
  createEgakuStreamingParser,
  mergeOpenUIStatements,
  parseEgakuProgram,
  parseEgakuWithDiagnostics,
} from '../engine/parser';
import { EGAKU_PRESETS } from '../engine/presets';
import type { CanvasFormat } from '../engine/types';
import {
  buildProviderHeaders,
  fetchDirect,
  getProviderPreset,
  isValidHttpUrl,
  sanitizeBaseUrl,
  type ProviderConfig,
  type ProviderId,
} from './byok';
import type { MonidResearchBundle } from './monid';
import {
  buildArtDirectorSkillPrompt,
  selectBlueprintForPrompt,
  type StructuralBlueprint,
} from './artDirectorSkill';

export interface GenerationRecipe {
  id: string;
  title: string;
  format: CanvasFormat;
  category: string;
  description: string;
  program: string;
}

const RECIPE_KEYWORDS: Record<string, string[]> = {
  'swiss-editorial': ['swiss', 'bauhaus', 'grid', 'editorial', 'museum', 'exhibition', 'manifesto', 'typographic', 'constructivist'],
  'manga-cinema': ['manga', 'cinema', 'noir', 'tokyo', 'film', 'japanese', 'duotone', 'screening', 'detective'],
  'text-behind-subject': ['text behind', 'layered', 'botanical', 'subject', 'magazine', 'flower', 'editorial', 'depth'],
  'grid-car-editorial': ['car', 'automotive', 'auto', 'coupe', 'brutalist', 'chassis', 'turbo', 'spec'],
  'food-promo-poster': ['food', 'matcha', 'cafe', 'restaurant', 'promo', 'menu', 'drink', 'coffee', 'discount', 'sale'],
  'hardware-mixed-media': ['hardware', 'audio', 'synth', 'product', 'industrial', 'device', 'tech', 'gadget', 'launch'],
  'youtube-thumbnail': ['youtube', 'thumbnail', 'video', 'episode', 'clickbait', 'channel', 'stream'],
  'minimalist-logo-sheet': ['logo', 'brand', 'identity', 'lockup', 'minimal', 'mark', 'wordmark', 'branding'],
  'anime-neon-split': ['anime', 'neon', 'night', 'city', 'midnight', 'cinema', 'split', 'japanese', 'anime poster'],
  'anime-arch-cover': ['anime', 'illustration', 'cover', 'magazine', 'character', 'art', 'anime cover', 'manga'],
  'anime-bento-zine': ['anime', 'zine', 'illustration', 'manga', 'editorial', 'art', 'bento', 'anime art'],
  'manifesto-story-type': ['story', 'instagram', 'vertical', 'manifesto', 'kinetic', 'type', 'story', '9:16', 'social'],
};

export function getRecipeById(id: string): GenerationRecipe | null {
  const preset = EGAKU_PRESETS.find((p) => p.id === id);
  if (!preset) return null;
  return {
    id: preset.id,
    title: preset.title,
    format: preset.format,
    category: preset.category,
    description: preset.description,
    program: preset.program,
  };
}

/**
 * Deterministically chooses one of the 12 hand-tuned style recipes based on
 * the user prompt and requested canvas format.
 */
export function selectDesignRecipe(
  prompt: string,
  format?: CanvasFormat | 'auto'
): GenerationRecipe {
  const lower = prompt.toLowerCase();
  const illustrationIntent = /\b(anime|manga|illustration|character art|otaku|shonen|shojo|chibi)\b/i.test(lower);
  let bestPreset = EGAKU_PRESETS[0];
  let bestScore = -Infinity;

  for (const preset of EGAKU_PRESETS) {
    let score = 0;
    if (format && format !== 'auto' && preset.format === format) score += 2;
    const keywords = RECIPE_KEYWORDS[preset.id] ?? [];
    for (const kw of keywords) {
      if (kw && lower.includes(kw)) score += kw.includes(' ') ? 4 : 2;
    }
    if (illustrationIntent && preset.id.startsWith('anime-')) score += 3;
    if (/\b(brand|logo|identity)\b/i.test(lower) && preset.id === 'minimalist-logo-sheet') score += 4;
    if (/\b(youtube|thumbnail|video)\b/i.test(lower) && preset.id === 'youtube-thumbnail') score += 4;
    if (preset.format === format) score += 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestPreset = preset;
    }
  }

  return {
    id: bestPreset.id,
    title: bestPreset.title,
    format: bestPreset.format,
    category: bestPreset.category,
    description: bestPreset.description,
    program: bestPreset.program,
  };
}

export interface GenerateDesignRequest {
  prompt: string;
  format?: CanvasFormat | 'auto';
  currentProgram?: string;
  mode: 'generate' | 'refine';
  research?: MonidResearchBundle | null;
  pinnedImageUrls?: string[];
  /** Explicit user-uploaded local asset refs (`asset:<id>`) that must take priority. */
  uploadedAssetRefs?: string[];
  providerId: ProviderId;
  providerConfig: ProviderConfig;
  signal?: AbortSignal;
  recipe?: GenerationRecipe;
  onUpdate: (program: string, parseResult: ParseResult) => void;
}

/** Extracts `// PLAN: ...` lines emitted by ArtDirectorSkill before the OpenUI Lang program. */
export function extractPlanLines(raw: string): string[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const plans: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('```')) continue;
    const match = trimmed.match(/^(?:\/\/|#)\s*PLAN:\s*(.+)$/i);
    if (match) {
      plans.push(match[1].trim());
    } else if (/^root\s*=/i.test(trimmed)) {
      break;
    }
  }
  return plans;
}

export function stripOpenUIFences(raw: string): string {
  let cleaned = raw.trimStart();
  if (cleaned.startsWith('```')) {
    const firstNewline = cleaned.indexOf('\n');
    if (firstNewline !== -1) {
      cleaned = cleaned.slice(firstNewline + 1);
    } else {
      return '';
    }
  }
  const endFence = cleaned.lastIndexOf('\n```');
  if (endFence !== -1 && endFence > cleaned.length - 12) {
    cleaned = cleaned.slice(0, endFence);
  } else if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  // Strip ArtDirectorSkill internal planning comment lines (`// PLAN: ...` or `# PLAN: ...`)
  const lines = cleaned.split(/\r?\n/);
  const filtered: string[] = [];
  for (const line of lines) {
    if (/^\s*(?:\/\/|#)\s*PLAN\s*:/i.test(line)) continue;
    filtered.push(line);
  }
  return filtered.join('\n').trimStart();
}

export function buildArtDirectorSystemPrompt(options?: {
  research?: MonidResearchBundle | null;
  pinnedImageUrls?: string[];
  uploadedAssetRefs?: string[];
  recipe?: GenerationRecipe | null;
  blueprint?: StructuralBlueprint | null;
  mode?: 'generate' | 'refine';
  format?: CanvasFormat | 'auto';
  prompt?: string;
}): string {
  const baseSchemaPrompt = egakuLibrary.prompt({
    preamble:
      'You are Egaku v2.2, a studio-grade Art Director and Generative Graphic Design Engine outputting pure OpenUI Lang programs (28 components, 14 fonts).',
    additionalRules: [
      'Output valid OpenUI Lang statements starting with `root = Canvas(...)` (in fresh "New design" mode you may emit up to 4 short `// PLAN:` comment lines immediately before `root = Canvas(...)`). Never output markdown code fences, prose explanations, or JSON.',
      'Follow exact positional argument order for every component signature listed above. Use `null` for skipped optional positional arguments. Note: `LayeredStage(backLayer, subjectLayer, frontLayer)` REQUIRES a non-null `subjectLayer`.',
      'Design Craft Rules: Establish sharp typographic hierarchy (pair 2–3 contrasting fonts from dela, oswald, dmserif, bricolage, bebas, playfair, script, unbounded, anton, syne, serif, grotesk, mono, jp), generous negative space, and a cohesive 60/30/10 3-color palette (background, ink, 1 intentional accent).',
      'Use `LayeredStage(backLayer, subjectLayer, frontLayer)` for Text-Behind-Subject magazine posters and glass-over-aura compositions.',
      'Use `GlassCard` + `AuraMesh` for frosted glassmorphism and glowing vinyl/music posters.',
      'Use `SpecTable` for JP magazine infoboxes, vinyl tracklists, streetwear specs, and A24 movie billing credits.',
      'Use `ArcText` for circular/arched kinetic typography and brand stamps, and `MarqueeBand` for full-width repeating ticker/ribbon headlines.',
      'Use `PolaroidCard` + `TapeStrip` for nostalgic scrapbook collages, travel zines, and cafe/lifestyle prints.',
      'Use `CrosshairHUD` for anime/manga targeting frames, camera viewfinders, and tactical HUD dossiers.',
      'Use `TextureOverlay` ("paper-fold", "grunge", "dust", "halftone-dots", "scanlines", "photocopy", "riso-speckle") directly inside root `Canvas(..., [...])` for tactile analog print character.',
      'Use `SplitPanels(slices, direction, gap, imageUrl, duotone, skew, children)` for sliced editorial/automotive/cinema compositions.',
      'Use `LogoLockup` + `IconMark` + `CropMarks("blueprint", ...)` for brand identity sheets.',
      'PhotoFrame positional arguments (14 total) are (src, fit, duotone, clipShape, contrast, overlayText, focalX, focalY, zoom, cutout, scrim, scrimOpacity, vignette, blendMode). Only set `cutout` (index 9) to `true` when a transparent cutout asset is explicitly available; use `scrim` + `scrimOpacity` + `vignette` whenever text sits over photography.',
      'For `PhotoFrame(src, ...)`, `PolaroidCard(src, ...)`, and `SplitPanels(..., imageUrl, ...)`: ALWAYS use user-uploaded `asset:<id>` references first when provided (never replace them with stock photos or `query:...`). Otherwise pick the best-matching verified real image URL from the research/asset list (Wallhaven, Unsplash, Openverse, Wikimedia, or Monid). Only use `query:...` when no verified URL fits, and keep it STRICTLY 1–2 concrete noun keywords (e.g. `query:silhouette portrait`, `query:tokyo street`, `query:sports car`, `query:espresso cup`). NEVER write long phrases, mood adjectives, colors, or words like "moody", "cinematic", "aesthetic", or "background". Never invent fake image URLs.',
      'When refining an existing program, preserve any existing `asset:<id>` image references unless the user explicitly asks to replace or remove them.',
      'Keep every text block compact enough to avoid clipping, overflowing the artboard, or colliding with overlapping text blocks. Prefer fewer, bolder elements over cramped layouts.',
    ],
  });

  const sections: string[] = [baseSchemaPrompt];

  const isRefine = options?.mode === 'refine';
  if (!isRefine) {
    // Anti-template-cloning rule: in fresh "New design" mode, NEVER inject full preset code.
    const blueprint =
      options?.blueprint ??
      selectBlueprintForPrompt(options?.prompt ?? options?.recipe?.title ?? '', options?.format);
    sections.push(buildArtDirectorSkillPrompt(blueprint, options?.format));
  } else if (options?.recipe) {
    sections.push(
      [
        '',
        '',
        `### ACTIVE STYLE CONTEXT: ${options.recipe.title} (${options.recipe.id})`,
        `Category: ${options.recipe.category}. Keep cohesion with the current design unless the user requests a drastic layout shift.`,
      ].join('\n')
    );
  }

  const rawPinned = options?.pinnedImageUrls ?? [];
  const uploadedRefs = Array.from(
    new Set([
      ...(options?.uploadedAssetRefs ?? []),
      ...rawPinned.filter((u) => u.startsWith('asset:')),
    ])
  );
  const pinnedWebUrls = rawPinned.filter((u) => !u.startsWith('asset:'));
  const research = options?.research;

  const hasContext =
    uploadedRefs.length > 0 ||
    pinnedWebUrls.length > 0 ||
    (research &&
      (research.imageUrls.length > 0 ||
        research.brandInfo.name ||
        research.paletteHints.length > 0));

  if (hasContext) {
    const contextLines: string[] = ['\n\n### RESEARCH & ASSET CONTEXT'];
    if (uploadedRefs.length > 0) {
      contextLines.push(
        'USER-UPLOADED IMAGES (HIGHEST PRIORITY — use these exact `asset:...` strings directly in PhotoFrame or SplitPanels; do NOT replace with stock URLs or `query:...`):'
      );
      uploadedRefs.forEach((ref, idx) => {
        contextLines.push(`  ${idx + 1}. ${ref}`);
      });
    }
    if (research?.brandInfo.name) {
      contextLines.push(`Brand: ${research.brandInfo.name}${research.brandInfo.url ? ` (${research.brandInfo.url})` : ''}`);
    }
    if (research?.brandInfo.tagline) {
      contextLines.push(`Extracted Copy / Tagline: "${research.brandInfo.tagline}"`);
    }
    if (research?.headlines.length) {
      contextLines.push(`Headlines / Cues: ${research.headlines.slice(0, 4).join(' | ')}`);
    }
    if (research?.paletteHints.length) {
      contextLines.push(`Color Palette Hints: ${research.paletteHints.join(', ')}`);
    }
    const sourceByUrl = new Map<string, string>();
    for (const item of research?.assets ?? []) {
      if (item.url && item.source) sourceByUrl.set(item.url, item.source);
    }
    const webImages = Array.from(
      new Set([...pinnedWebUrls, ...(research?.imageUrls ?? [])])
    )
      .filter((u) => !u.startsWith('asset:'))
      .slice(0, 8);
    if (webImages.length > 0) {
      contextLines.push(
        uploadedRefs.length > 0
          ? 'Additional Verified Web / Scraped Image URLs (only use for secondary slots if needed):'
          : 'Verified High-Resolution Scraped / Searched Image URLs (use directly in PhotoFrame or SplitPanels):'
      );
      webImages.forEach((url, idx) => {
        const srcTag = sourceByUrl.get(url);
        contextLines.push(`  ${idx + 1}. ${srcTag ? `[${srcTag}] ` : ''}${url}`);
      });
    }
    sections.push(contextLines.join('\n'));
  }

  return sections.join('');
}

export function buildUserDesignMessage(params: {
  prompt: string;
  format?: CanvasFormat | 'auto';
  mode: 'generate' | 'refine';
  currentProgram?: string;
  recipe?: GenerationRecipe | null;
  refinePatchOnly?: boolean;
  uploadedAssetRefs?: string[];
}): string {
  const formatHint =
    params.format && params.format !== 'auto'
      ? `Target Canvas format: "${params.format}".`
      : 'Choose the most fitting Canvas format ("poster-2x3", "poster-4x5", "thumb-16x9", "banner-3x1", "square-1x1", "story-9x16", or "logo-1x1").';
  const recipeHint = params.recipe
    ? `Selected style recipe: "${params.recipe.id}" (${params.recipe.title}).`
    : '';
  const uploadHint =
    params.uploadedAssetRefs && params.uploadedAssetRefs.length > 0
      ? `Use these user-uploaded image assets directly as the primary image(s): ${params.uploadedAssetRefs.join(', ')}.`
      : '';

  if (params.mode === 'refine' && params.currentProgram?.trim()) {
    const patchInstructions = params.refinePatchOnly
      ? [
          'Return ONLY the changed or new OpenUI Lang statements (one statement per line, each `id = Component(...)`).',
          'Do NOT repeat unchanged statements. Do NOT include a code fence, prose, or JSON.',
          'The app applies your patch with mergeStatements(existing, patch): patched statements override by id, `id = null` deletes a statement, and unreachable statements are garbage-collected. If you introduce a new statement, reference it from a changed parent statement so it stays reachable.',
        ]
      : [
          'Return the complete updated OpenUI Lang program starting with `root = Canvas(...)` (no markdown fences).',
        ];
    return [
      'Refine the following existing OpenUI Lang graphic program according to the art-direction instruction.',
      formatHint,
      recipeHint,
      uploadHint,
      ...patchInstructions.filter(Boolean),
      '',
      'CURRENT PROGRAM:',
      params.currentProgram.trim(),
      '',
      `REFINEMENT INSTRUCTION: ${params.prompt.trim()}`,
    ].filter(Boolean).join('\n');
  }

  return [
    `Create a completely ORIGINAL studio-grade OpenUI Lang graphic design from a blank slate for: ${params.prompt.trim()}`,
    formatHint,
    recipeHint ? `Style direction hint (do NOT clone any preset code): ${params.recipe?.category ?? ''} / ${params.recipe?.title ?? ''}` : '',
    uploadHint,
    'First output 4 short `// PLAN:` lines (Skeleton, Fonts, Palette, Mix), then immediately start the OpenUI Lang program with `root = Canvas(...)`.',
  ].filter(Boolean).join('\n');
}

export function buildRepairPrompt(params: {
  program: string;
  diagnostics: string[];
}): string {
  return [
    'The following OpenUI Lang program failed validation. Repair it into a complete, valid program.',
    'Fix only what is needed to resolve the diagnostics and keep the design intent intact.',
    'Output ONLY the corrected full OpenUI Lang program starting with `root = Canvas(...)` — no markdown fences, prose, or JSON.',
    '',
    'VALIDATION DIAGNOSTICS:',
    ...(params.diagnostics.length > 0
      ? params.diagnostics.map((d) => `- ${d}`)
      : ['- Unknown parse failure']),
    '',
    'BROKEN PROGRAM:',
    params.program,
  ].join('\n');
}

export interface ProgramValidation {
  valid: boolean;
  diagnostics: string[];
  parseResult: ParseResult;
}

function normalizeGeneratedProgram(source: string): string {
  return stripOpenUIFences(source)
    // Join accidental line breaks right after assignment `=` (e.g. `photo1 =\nPhotoFrame(...)`)
    .replace(/^([ \t]*[A-Za-z_][A-Za-z0-9_]*[ \t]*=)[ \t]*\r?\n[ \t]*(?=[A-Z])/gm, '$1 ')
    .trim();
}

export function validateOpenUIProgram(source: string): ProgramValidation {
  const cleaned = normalizeGeneratedProgram(source);
  if (!cleaned) {
    const empty = parseEgakuProgram('');
    return { valid: false, diagnostics: ['Program is empty.'], parseResult: empty };
  }
  const detailed = parseEgakuWithDiagnostics(cleaned);
  const parseResult = detailed.parseResult;
  const diagnostics: string[] = [];
  for (const d of detailed.diagnostics) {
    const prefix = d.line ? `line ${d.line} ` : '';
    diagnostics.push(`${prefix}${d.code}: ${d.message}`);
  }
  for (const refName of parseResult.meta.unresolved) {
    diagnostics.push(`unresolved-ref: "${refName}" is not defined.`);
  }
  if (!parseResult.root) {
    diagnostics.push('Missing root Canvas(...) statement.');
  }
  return {
    valid: Boolean(parseResult.root) && diagnostics.length === 0,
    diagnostics: Array.from(new Set(diagnostics)),
    parseResult,
  };
}

/** Applies changed-statement patch to existing program with mergeStatements. */
export function applyStatementPatch(existing: string, patch: string): string {
  return mergeOpenUIStatements(existing, patch);
}

function buildRequestConfig(params: {
  providerId: ProviderId;
  providerConfig: ProviderConfig;
  stream: boolean;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
}): {
  endpoint: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
  isAnthropic: boolean;
} {
  const { providerId, providerConfig } = params;
  const base = sanitizeBaseUrl(providerConfig.baseUrl);
  if (!isValidHttpUrl(base)) {
    throw new Error('Invalid provider Base URL. Open Settings to configure your provider.');
  }
  if (!providerConfig.apiKey.trim() && providerId !== 'custom') {
    throw new Error('No API key configured for the selected provider. Open Settings to add your key.');
  }
  const preset = getProviderPreset(providerId);
  const model = providerConfig.model.trim() || preset.defaultModel;
  const headers = buildProviderHeaders(providerId, providerConfig.apiKey);
  const isAnthropic = preset.protocol === 'anthropic';
  const endpoint = isAnthropic ? `${base}/messages` : `${base}/chat/completions`;

  const body = isAnthropic
    ? {
        model,
        max_tokens: params.maxTokens ?? 6144,
        stream: params.stream,
        temperature: params.temperature ?? 0.7,
        system: params.systemPrompt,
        messages: [{ role: 'user', content: params.userPrompt }],
      }
    : {
        model,
        stream: params.stream,
        temperature: params.temperature ?? 0.7,
        messages: [
          { role: 'system', content: params.systemPrompt },
          { role: 'user', content: params.userPrompt },
        ],
      };
  return { endpoint, headers, body, isAnthropic };
}

function providerError(status: number, errBody: string, statusText: string): Error {
  if (status === 401 || status === 403) {
    return new Error(`Authentication failed (${status}). Check your API key in Settings.`);
  }
  return new Error(`Provider error (${status}): ${errBody.slice(0, 180) || statusText}`);
}

/**
 * Streams raw text from the selected provider (OpenAI-compatible or Anthropic).
 * Handles non-streaming JSON gracefully if a provider ignores stream:true.
 */
async function streamProviderText(
  params: {
    providerId: ProviderId;
    providerConfig: ProviderConfig;
    systemPrompt: string;
    userPrompt: string;
    stream: boolean;
    temperature?: number;
    maxTokens?: number;
    signal?: AbortSignal;
  },
  onDelta?: (delta: string, complete: boolean) => void
): Promise<string> {
  const { endpoint, headers, body, isAnthropic } = buildRequestConfig(params);
  const response = await fetchDirect(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: params.signal,
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw providerError(response.status, errBody, response.statusText);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!response.body || contentType.includes('application/json')) {
    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      content?: Array<{ text?: string }>;
    };
    const text =
      json.choices?.[0]?.message?.content ??
      json.content?.map((c) => c.text ?? '').join('') ??
      '';
    onDelta?.(text, true);
    return text;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let sseBuffer = '';
  let accumulated = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    sseBuffer += decoder.decode(value, { stream: true });

    const lines = sseBuffer.split('\n');
    sseBuffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith(':')) continue;
      if (!line.startsWith('data:')) continue;
      const payloadStr = line.slice(5).trim();
      if (payloadStr === '[DONE]') continue;

      try {
        const event = JSON.parse(payloadStr) as {
          choices?: Array<{ delta?: { content?: string }; text?: string }>;
          type?: string;
          delta?: { type?: string; text?: string };
        };

        if (isAnthropic) {
          if (event.type === 'content_block_delta' && typeof event.delta?.text === 'string') {
            accumulated += event.delta.text;
            onDelta?.(event.delta.text, false);
          }
        } else {
          const delta = event.choices?.[0]?.delta?.content ?? event.choices?.[0]?.text ?? '';
          if (typeof delta === 'string' && delta.length > 0) {
            accumulated += delta;
            onDelta?.(delta, false);
          }
        }
      } catch {
        // Ignore partial SSE JSON lines
      }
    }
  }
  onDelta?.('', true);
  return accumulated;
}

export async function requestProviderCompletion(params: {
  providerId: ProviderId;
  providerConfig: ProviderConfig;
  systemPrompt: string;
  userPrompt: string;
  signal?: AbortSignal;
  temperature?: number;
  maxTokens?: number;
}): Promise<string> {
  const raw = await streamProviderText(
    { ...params, stream: false },
    undefined
  );
  return stripOpenUIFences(raw);
}

export async function streamOpenUILang(
  req: GenerateDesignRequest
): Promise<{ program: string; parseResult: ParseResult; planLines: string[] }> {
  const blueprint = selectBlueprintForPrompt(req.prompt, req.format);
  const systemPrompt = buildArtDirectorSystemPrompt({
    research: req.research,
    pinnedImageUrls: req.pinnedImageUrls,
    uploadedAssetRefs: req.uploadedAssetRefs,
    recipe: req.recipe,
    blueprint,
    mode: req.mode,
    format: req.format,
    prompt: req.prompt,
  });
  const userMessage = buildUserDesignMessage({
    prompt: req.prompt,
    format: req.format,
    mode: req.mode,
    currentProgram: req.currentProgram,
    recipe: req.recipe,
    uploadedAssetRefs: req.uploadedAssetRefs,
  });

  const streamParser = createEgakuStreamingParser();
  let rawAccumulated = '';

  const pushTextDelta = (delta: string, complete = false) => {
    rawAccumulated += delta;
    const clean = stripOpenUIFences(rawAccumulated);
    const parsed = streamParser.set(clean, complete);
    req.onUpdate(clean, parsed);
    return { clean, parsed };
  };

  await streamProviderText(
    {
      providerId: req.providerId,
      providerConfig: req.providerConfig,
      systemPrompt,
      userPrompt: userMessage,
      stream: true,
      signal: req.signal,
    },
    (delta, complete) => {
      if (delta) pushTextDelta(delta, false);
      if (complete) {
        const clean = stripOpenUIFences(rawAccumulated);
        const finalResult = streamParser.set(clean, true);
        req.onUpdate(clean, finalResult);
      }
    }
  );

  const planLines = extractPlanLines(rawAccumulated);
  const finalClean = normalizeGeneratedProgram(rawAccumulated);
  const finalResult = streamParser.set(finalClean, true);
  req.onUpdate(finalClean, finalResult);
  return { program: finalClean, parseResult: finalResult, planLines };
}

/**
 * Iteration stream: the model returns ONLY changed/new statements (a patch).
 * The patch is applied to the current program live with mergeStatements.
 */
export async function streamOpenUIPatch(
  req: GenerateDesignRequest & { currentProgram: string }
): Promise<{ patch: string; program: string; parseResult: ParseResult }> {
  const systemPrompt = buildArtDirectorSystemPrompt({
    research: req.research,
    pinnedImageUrls: req.pinnedImageUrls,
    uploadedAssetRefs: req.uploadedAssetRefs,
    recipe: req.recipe,
    mode: 'refine',
    format: req.format,
    prompt: req.prompt,
  });
  const userMessage = buildUserDesignMessage({
    prompt: req.prompt,
    format: req.format,
    mode: 'refine',
    currentProgram: req.currentProgram,
    recipe: req.recipe,
    refinePatchOnly: true,
    uploadedAssetRefs: req.uploadedAssetRefs,
  });

  const baseProgram = stripOpenUIFences(req.currentProgram).trim();
  let rawPatch = '';
  let latestProgram = baseProgram;
  let latestParse = parseEgakuProgram(baseProgram);

  const applyAndEmit = (final: boolean) => {
    const cleanPatch = stripOpenUIFences(rawPatch);
    if (cleanPatch.trim()) {
      try {
        const merged = applyStatementPatch(baseProgram, cleanPatch);
        if (merged.trim()) {
          latestProgram = merged;
          latestParse = parseEgakuProgram(merged);
          req.onUpdate(merged, latestParse);
          return;
        }
      } catch {
        // Partial patch not mergeable yet; keep last valid merged preview.
      }
    }
    if (final) {
      req.onUpdate(latestProgram, latestParse);
    }
  };

  await streamProviderText(
    {
      providerId: req.providerId,
      providerConfig: req.providerConfig,
      systemPrompt,
      userPrompt: userMessage,
      stream: true,
      signal: req.signal,
      temperature: 0.5,
    },
    (delta, complete) => {
      if (delta) {
        rawPatch += delta;
      }
      if (delta || complete) applyAndEmit(Boolean(complete));
    }
  );

  const cleanPatch = stripOpenUIFences(rawPatch).trim();
  let finalProgram = latestProgram;
  let finalParse = latestParse;
  if (cleanPatch) {
    let mergedFinal: string | null = null;
    try {
      mergedFinal = applyStatementPatch(baseProgram, cleanPatch);
    } catch (err) {
      throw new Error(
        `Iteration patch could not be merged with mergeStatements: ${
          err instanceof Error ? err.message : 'invalid patch'
        }`
      );
    }
    if (mergedFinal && mergedFinal.trim()) {
      finalProgram = mergedFinal;
      finalParse = parseEgakuProgram(mergedFinal);
    }
  }
  req.onUpdate(finalProgram, finalParse);
  return { patch: cleanPatch, program: finalProgram, parseResult: finalParse };
}

export interface ValidateAndRepairResult {
  program: string;
  parseResult: ParseResult;
  diagnostics: string[];
  repaired: boolean;
  repairSucceeded: boolean;
}

/**
 * Validates a generated program and performs at most ONE model repair call
 * when parse/unresolved-reference errors are present.
 */
export async function validateAndRepairProgram(params: {
  program: string;
  providerId: ProviderId;
  providerConfig: ProviderConfig;
  prompt: string;
  format?: CanvasFormat | 'auto';
  research?: MonidResearchBundle | null;
  pinnedImageUrls?: string[];
  uploadedAssetRefs?: string[];
  recipe?: GenerationRecipe;
  signal?: AbortSignal;
}): Promise<ValidateAndRepairResult> {
  const initial = validateOpenUIProgram(params.program);
  if (initial.valid) {
    return {
      program: stripOpenUIFences(params.program).trim(),
      parseResult: initial.parseResult,
      diagnostics: [],
      repaired: false,
      repairSucceeded: false,
    };
  }

  try {
    const systemPrompt = buildArtDirectorSystemPrompt({
      research: params.research,
      pinnedImageUrls: params.pinnedImageUrls,
      uploadedAssetRefs: params.uploadedAssetRefs,
      recipe: params.recipe,
    });
    const repairPrompt = buildRepairPrompt({
      program: params.program,
      diagnostics: initial.diagnostics,
    });
    const rawRepair = await streamProviderText({
      providerId: params.providerId,
      providerConfig: params.providerConfig,
      systemPrompt,
      userPrompt: repairPrompt,
      stream: false,
      temperature: 0.2,
      maxTokens: 6144,
      signal: params.signal,
    });
    const repairedProgram = normalizeGeneratedProgram(rawRepair);
    const after = validateOpenUIProgram(repairedProgram);
    if (after.valid) {
      return {
        program: repairedProgram,
        parseResult: after.parseResult,
        diagnostics: [],
        repaired: true,
        repairSucceeded: true,
      };
    }
    return {
      program: repairedProgram && after.parseResult.root ? repairedProgram : params.program,
      parseResult: repairedProgram && after.parseResult.root ? after.parseResult : initial.parseResult,
      diagnostics: after.diagnostics,
      repaired: true,
      repairSucceeded: false,
    };
  } catch {
    return {
      program: params.program,
      parseResult: initial.parseResult,
      diagnostics: initial.diagnostics,
      repaired: true,
      repairSucceeded: false,
    };
  }
}

export function buildDesignControlsRequest(params: {
  prompt: string;
  program: string;
}): { systemPrompt: string; userPrompt: string } {
  return {
    systemPrompt:
      'You output ONLY a tiny valid OpenUI Lang program for Egaku generative design controls. Output component statements only — no markdown fences, no prose, no JSON, no Canvas.',
    userPrompt: [
      'Explore design alternatives for the current Egaku graphic program.',
      'Output exactly these OpenUI Lang statements:',
      'root = DesignControls([headline1, headline2, headline3], [palette1, palette2, palette3], [layout1, layout2])',
      '',
      'Rules:',
      '- Headlines: 3 short, bold alternative headlines (max 6 words each) that fit the design and prompt.',
      '- Palettes: 3 strings formatted exactly "bg|ink|accent" using valid 6-digit hex colors, e.g. "#0B1220|#FFF7EC|#FF5D73".',
      '- Layouts: 2 distinct layout variant tokens chosen from: "centered", "left-aligned", "split-stage", "full-bleed".',
      '- Do NOT output root = Canvas(...) or any other statements.',
      '',
      `USER PROMPT: ${params.prompt.trim()}`,
      '',
      'CURRENT PROGRAM:',
      params.program.trim(),
    ].join('\n'),
  };
}
