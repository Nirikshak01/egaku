import {
  fetchDirect,
  isValidHttpUrl,
  sanitizeBaseUrl,
  type ConnectionTestResult,
} from './byok';
import {
  isSafeImageUrl,
  searchPublicVisualAssets,
  type ImageOrientation,
  type ImageSourcePreference,
  type PublicAssetItem,
} from './publicAssets';

export const MONID_STORAGE_KEY = 'egaku_monid_settings_v2';
export const DEFAULT_MONID_BASE_URL = 'https://api.monid.ai';
export const DEFAULT_MONID_SPEND_CAP_USD = 0.1;
export const DEFAULT_UNKNOWN_RUN_PRICE_USD = 0.01;

export interface MonidConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  /** Maximum USD allowed to be spent on paid /v1/run calls per research pass. */
  spendCapUsd: number;
}

export type MonidTracePhase = 'discover' | 'inspect' | 'run' | 'fallback';
export type MonidTraceStatus = 'ok' | 'error' | 'skipped';

export interface MonidTraceStep {
  id: string;
  phase: MonidTracePhase;
  tool: string;
  provider?: string;
  endpoint?: string;
  priceUsd: number;
  priceEstimated?: boolean;
  durationMs: number;
  result: string;
  status: MonidTraceStatus;
  url?: string;
}

export interface PaidRunApprovalRequest {
  tool: string;
  provider: string;
  endpoint: string;
  priceUsd: number;
  priceEstimated: boolean;
  spentSoFarUsd: number;
  spendCapUsd: number;
  query: string;
}

export interface MonidResearchOptions {
  /** Called before any paid /v1/run. Return true to approve, false to skip. */
  approvePaidRun?: (request: PaidRunApprovalRequest) => Promise<boolean> | boolean;
  /** Optional live trace callback while Discover → Inspect → Run progresses. */
  onTrace?: (trace: MonidTraceStep[]) => void;
  /** Target canvas orientation for fallback image searches. */
  orientation?: ImageOrientation;
  /** Preferred public image source when explicitly requested by user prompt. */
  preferredSource?: ImageSourcePreference;
}

export interface MonidResearchBundle {
  brandInfo: {
    name?: string;
    tagline?: string;
    summary?: string;
    url?: string;
  };
  headlines: string[];
  imageUrls: string[];
  assets: PublicAssetItem[];
  paletteHints: string[];
  toolsUsed: string[];
  durationMs: number;
  source: 'monid' | 'fallback';
  statusNote?: string;
  trace?: MonidTraceStep[];
  totalSpendUsd?: number;
  spendCapUsd?: number;
}

interface DiscoveredTool {
  provider: string;
  endpoint: string;
  description?: string;
  score?: number;
}

export function normalizeSpendCap(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return DEFAULT_MONID_SPEND_CAP_USD;
  return Math.min(50, Math.round(n * 100) / 100);
}

export function createDefaultMonidConfig(): MonidConfig {
  return {
    enabled: false,
    baseUrl: DEFAULT_MONID_BASE_URL,
    apiKey: '',
    spendCapUsd: DEFAULT_MONID_SPEND_CAP_USD,
  };
}

export function loadMonidConfig(): MonidConfig {
  const defaults = createDefaultMonidConfig();
  if (typeof window === 'undefined' || !window.localStorage) return defaults;
  try {
    const raw = window.localStorage.getItem(MONID_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<MonidConfig>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : defaults.enabled,
      baseUrl: typeof parsed.baseUrl === 'string' && parsed.baseUrl.trim() ? parsed.baseUrl : defaults.baseUrl,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      spendCapUsd:
        parsed.spendCapUsd === undefined
          ? defaults.spendCapUsd
          : normalizeSpendCap(parsed.spendCapUsd),
    };
  } catch {
    return defaults;
  }
}

export function saveMonidConfig(config: MonidConfig): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      MONID_STORAGE_KEY,
      JSON.stringify({ ...config, spendCapUsd: normalizeSpendCap(config.spendCapUsd) })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function monidHeaders(apiKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey.trim()}`,
  };
}

function errorMessageFromBody(body: string, fallback: string): string {
  const trimmed = body.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = JSON.parse(trimmed) as {
      error?: string | { message?: string };
      message?: string;
      detail?: string;
    };
    if (typeof parsed.error === 'string') return parsed.error;
    if (parsed.error && typeof parsed.error === 'object' && parsed.error.message) {
      return parsed.error.message;
    }
    if (typeof parsed.message === 'string') return parsed.message;
    if (typeof parsed.detail === 'string') return parsed.detail;
  } catch {
    // Plain text error body
  }
  return trimmed.slice(0, 180);
}

export async function testMonidConnection(
  config: MonidConfig
): Promise<ConnectionTestResult & { balance?: string }> {
  const base = sanitizeBaseUrl(config.baseUrl || DEFAULT_MONID_BASE_URL);
  if (!isValidHttpUrl(base)) {
    return {
      status: 'error',
      latencyMs: 0,
      message: 'Invalid Monid Base URL.',
    };
  }
  if (!config.apiKey.trim()) {
    return {
      status: 'invalid-key',
      latencyMs: 0,
      message: 'Enter a Monid API key (monid_live_...).',
    };
  }

  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    const res = await fetchDirect(`${base}/v1/wallet/balance`, {
      method: 'GET',
      headers: monidHeaders(config.apiKey),
    });
    const latencyMs = Math.round(
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt
    );

    if (res.status === 401 || res.status === 403) {
      return {
        status: 'invalid-key',
        latencyMs,
        message: 'Invalid Monid key — authentication failed.',
      };
    }
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      return {
        status: 'error',
        latencyMs,
        message: `HTTP ${res.status}: ${errorMessageFromBody(txt, res.statusText)}`,
      };
    }

    const payload = (await res.json().catch(() => ({}))) as {
      balance?: number | string;
      currency?: string;
    };
    const balance =
      payload.balance !== undefined
        ? `${payload.balance}${payload.currency ? ` ${payload.currency}` : ''}`
        : undefined;

    return {
      status: 'connected',
      latencyMs,
      balance,
      message: balance ? `Connected · Balance ${balance}` : 'Connected to Monid gateway',
    };
  } catch (err) {
    const latencyMs = Math.round(
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt
    );
    const msg = err instanceof Error ? err.message : String(err);
    const looksLikeCors =
      err instanceof TypeError || /failed to fetch|networkerror|cors|load failed/i.test(msg);
    if (looksLikeCors) {
      return {
        status: 'cors-blocked',
        latencyMs,
        message: 'Browser CORS blocked this Monid endpoint — verify the Base URL allows direct browser requests.',
      };
    }
    return { status: 'error', latencyMs, message: msg };
  }
}

async function monidDiscover(
  config: MonidConfig,
  query: string
): Promise<DiscoveredTool[]> {
  const base = sanitizeBaseUrl(config.baseUrl || DEFAULT_MONID_BASE_URL);
  const res = await fetchDirect(`${base}/v1/discover`, {
    method: 'POST',
    headers: monidHeaders(config.apiKey),
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Monid discover failed (${res.status}): ${errorMessageFromBody(body, res.statusText)}`);
  }
  const data = (await res.json()) as {
    tools?: DiscoveredTool[];
    results?: DiscoveredTool[];
    endpoints?: DiscoveredTool[];
  };
  const list = data.tools ?? data.results ?? data.endpoints ?? [];
  return Array.isArray(list) ? list : [];
}

async function monidInspect(
  config: MonidConfig,
  provider: string,
  endpoint: string
): Promise<Record<string, unknown>> {
  const base = sanitizeBaseUrl(config.baseUrl || DEFAULT_MONID_BASE_URL);
  const res = await fetchDirect(`${base}/v1/inspect`, {
    method: 'POST',
    headers: monidHeaders(config.apiKey),
    body: JSON.stringify({ provider, endpoint }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Monid inspect failed (${res.status}): ${errorMessageFromBody(body, res.statusText)}`);
  }
  return (await res.json().catch(() => ({}))) as Record<string, unknown>;
}

async function monidRun(
  config: MonidConfig,
  provider: string,
  endpoint: string,
  input: Record<string, unknown>
): Promise<unknown> {
  const base = sanitizeBaseUrl(config.baseUrl || DEFAULT_MONID_BASE_URL);
  const res = await fetchDirect(`${base}/v1/run`, {
    method: 'POST',
    headers: monidHeaders(config.apiKey),
    body: JSON.stringify({ provider, endpoint, input }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Monid run failed (${res.status}): ${errorMessageFromBody(body, res.statusText)}`);
  }
  return res.json().catch(() => null);
}

const PRICE_KEYS = [
  'priceUsd',
  'price_usd',
  'pricePerCall',
  'price_per_call',
  'unitPrice',
  'unit_price',
  'estimatedCost',
  'estimated_cost',
  'costUsd',
  'cost_usd',
  'cost',
  'price',
  'amount',
];

function parsePriceValue(value: unknown): number | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0 || value > 1000) return null;
    return Math.round(value * 1e6) / 1e6;
  }
  if (typeof value === 'string') {
    const match = value.trim().match(/^\$?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:usd|credits?)?$/i);
    if (!match) return null;
    const n = Number(match[1]);
    if (!Number.isFinite(n) || n < 0 || n > 1000) return null;
    return Math.round(n * 1e6) / 1e6;
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    for (const key of PRICE_KEYS) {
      if (key in obj) {
        const parsed = parsePriceValue(obj[key]);
        if (parsed !== null) return parsed;
      }
    }
  }
  return null;
}

/**
 * Extracts a per-run USD price from a Monid inspect response.
 * Supports flat fields and nested pricing/billing objects. Returns null when
 * the endpoint did not publish pricing metadata.
 */
export function extractPriceFromInspect(schema: Record<string, unknown>): number | null {
  if (!schema || typeof schema !== 'object') return null;
  const containers: Array<Record<string, unknown>> = [
    schema,
    schema.pricing as Record<string, unknown>,
    schema.billing as Record<string, unknown>,
    schema.rateLimits as Record<string, unknown>,
    schema.cost as Record<string, unknown>,
  ].filter((v): v is Record<string, unknown> => Boolean(v) && typeof v === 'object');
  for (const container of containers) {
    for (const key of PRICE_KEYS) {
      if (key in container) {
        const parsed = parsePriceValue(container[key]);
        if (parsed !== null) return parsed;
      }
    }
  }
  // Check one level deeper inside pricing/cost metadata objects
  for (const nestedKey of ['pricing', 'cost', 'billing']) {
    const nested = schema[nestedKey];
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      for (const value of Object.values(nested as Record<string, unknown>)) {
        const parsed = parsePriceValue(value);
        if (parsed !== null) return parsed;
      }
    }
  }
  return null;
}

/** True when adding priceUsd to spentUsd would stay within the per-research cap. */
export function isWithinSpendCap(
  spentUsd: number,
  priceUsd: number,
  spendCapUsd: number
): boolean {
  if (!Number.isFinite(priceUsd) || priceUsd < 0) return false;
  const cap = normalizeSpendCap(spendCapUsd);
  return spentUsd + priceUsd <= cap + 1e-9;
}

function buildDynamicInputFromSchema(
  inspectSchema: Record<string, unknown>,
  query: string,
  url?: string
): Record<string, unknown> {
  const props =
    (inspectSchema.inputSchema as { properties?: Record<string, unknown> } | undefined)
      ?.properties ??
    (inspectSchema.schema as { properties?: Record<string, unknown> } | undefined)?.properties ??
    (inspectSchema.properties as Record<string, unknown> | undefined) ??
    {};

  const keys = Object.keys(props);
  const input: Record<string, unknown> = {};

  if (url) {
    if (keys.includes('url')) input.url = url;
    else if (keys.includes('urls')) input.urls = [url];
    else if (keys.includes('startUrls')) input.startUrls = [{ url }];
    else if (keys.includes('target')) input.target = url;
  }

  if (keys.includes('query')) input.query = query;
  else if (keys.includes('q')) input.q = query;
  else if (keys.includes('searchTerms')) input.searchTerms = [query];
  else if (keys.includes('keywords')) input.keywords = query;
  else if (keys.includes('prompt')) input.prompt = query;
  else if (!url) input.query = query;

  if (keys.includes('limit')) input.limit = 6;
  else if (keys.includes('maxItems')) input.maxItems = 6;
  else if (keys.includes('num')) input.num = 6;

  return input;
}

export function extractUrlsAndColorsFromPayload(payload: unknown): {
  imageUrls: string[];
  hexColors: string[];
  texts: string[];
} {
  const imageUrls = new Set<string>();
  const hexColors = new Set<string>();
  const texts: string[] = [];

  const visit = (val: unknown, depth = 0) => {
    if (depth > 6 || val == null) return;
    if (typeof val === 'string') {
      if (
        /^https?:\/\/.+\.(jpg|jpeg|png|webp|avif)(\?.*)?$/i.test(val) ||
        (/image|img|photo|thumb/i.test(val) && isSafeImageUrl(val))
      ) {
        if (isSafeImageUrl(val)) imageUrls.add(val);
      }
      const hexMatches = val.match(/#[0-9A-Fa-f]{6}\b/g);
      if (hexMatches) {
        for (const hex of hexMatches.slice(0, 6)) hexColors.add(hex.toUpperCase());
      }
      if (val.length >= 12 && val.length <= 220 && !val.startsWith('http')) {
        texts.push(val.trim());
      }
      return;
    }
    if (Array.isArray(val)) {
      for (const item of val.slice(0, 20)) visit(item, depth + 1);
      return;
    }
    if (typeof val === 'object') {
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        if (
          typeof v === 'string' &&
          /(image|img|photo|thumbnail|cover|src|avatar|banner|url)/i.test(k) &&
          isSafeImageUrl(v) &&
          !/\.html?($|\?)/i.test(v)
        ) {
          imageUrls.add(v);
        }
        visit(v, depth + 1);
      }
    }
  };

  visit(payload);
  return {
    imageUrls: Array.from(imageUrls).slice(0, 10),
    hexColors: Array.from(hexColors).slice(0, 6),
    texts: Array.from(new Set(texts)).slice(0, 8),
  };
}

function safeHostname(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return undefined;
  }
}

function summarizePayload(payload: unknown): string {
  const extracted = extractUrlsAndColorsFromPayload(payload);
  const parts: string[] = [];
  if (extracted.imageUrls.length > 0) parts.push(`${extracted.imageUrls.length} images`);
  if (extracted.hexColors.length > 0) parts.push(`${extracted.hexColors.length} colors`);
  if (extracted.texts.length > 0) parts.push(`${extracted.texts.length} text cues`);
  return parts.join(' · ') || 'Payload returned with no recognized assets';
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/**
 * Agentic Visual & Brand Research Pipeline:
 * Uses Monid Discover → Inspect → Run with a visible trace, per-run price,
 * spend cap, and explicit approval before paid runs.
 * Falls back to Openverse / Wikimedia / Wallhaven when offline, unconfigured,
 * capped, declined, or on real Monid errors.
 */
export async function researchWithMonid(
  query: string,
  brandUrl?: string,
  configOverride?: MonidConfig,
  options?: MonidResearchOptions
): Promise<MonidResearchBundle> {
  const startedAt = nowMs();
  const config = configOverride ?? loadMonidConfig();
  const cleanQuery = query.trim();
  const cleanUrl = brandUrl?.trim() && isValidHttpUrl(brandUrl.trim()) ? brandUrl.trim() : undefined;
  const spendCapUsd = normalizeSpendCap(config.spendCapUsd);

  const trace: MonidTraceStep[] = [];
  let spentUsd = 0;
  let traceCounter = 0;

  const addTrace = (step: Omit<MonidTraceStep, 'id'>): MonidTraceStep => {
    traceCounter += 1;
    const full: MonidTraceStep = { id: `monid-step-${traceCounter}`, ...step };
    trace.push(full);
    try {
      options?.onTrace?.([...trace]);
    } catch {
      // Ignore trace listener errors
    }
    return full;
  };

  const canUseMonid = config.enabled && config.apiKey.trim().length > 0;

  if (canUseMonid) {
    const toolsUsed: string[] = [];
    const collectedImages = new Set<string>();
    const collectedColors = new Set<string>();
    const collectedHeadlines: string[] = [];
    const skipNotes: string[] = [];

    try {
      const discoverTool = async (label: string, discoverQuery: string): Promise<DiscoveredTool[]> => {
        const started = nowMs();
        const tool = `monid/discover:${label}`;
        try {
          const tools = await monidDiscover(config, discoverQuery);
          toolsUsed.push(tool);
          addTrace({
            phase: 'discover',
            tool,
            priceUsd: 0,
            durationMs: Math.round(nowMs() - started),
            result:
              tools.length > 0
                ? `${tools.length} tool${tools.length === 1 ? '' : 's'} · top ${tools[0]?.provider ?? 'unknown'}${tools[0]?.endpoint ?? ''}`
                : 'No matching tools returned',
            status: 'ok',
          });
          return tools;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          addTrace({
            phase: 'discover',
            tool,
            priceUsd: 0,
            durationMs: Math.round(nowMs() - started),
            result: msg,
            status: 'error',
          });
          throw err;
        }
      };

      const inspectTool = async (
        provider: string,
        endpoint: string
      ): Promise<{ schema: Record<string, unknown>; price: number | null }> => {
        const started = nowMs();
        const tool = `monid/inspect:${provider}${endpoint}`;
        try {
          const schema = await monidInspect(config, provider, endpoint);
          toolsUsed.push(tool);
          const price = extractPriceFromInspect(schema);
          addTrace({
            phase: 'inspect',
            tool,
            provider,
            endpoint,
            priceUsd: price ?? 0,
            priceEstimated: price === null,
            durationMs: Math.round(nowMs() - started),
            result:
              price === null
                ? 'Schema inspected · pricing not published'
                : price === 0
                ? 'Schema inspected · free endpoint'
                : `Schema inspected · $${price.toFixed(2)} per run`,
            status: 'ok',
          });
          return { schema, price };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          addTrace({
            phase: 'inspect',
            tool,
            provider,
            endpoint,
            priceUsd: 0,
            durationMs: Math.round(nowMs() - started),
            result: msg,
            status: 'error',
          });
          throw err;
        }
      };

      const runTool = async (
        label: string,
        provider: string,
        endpoint: string,
        schema: Record<string, unknown>,
        priceFromInspect: number | null,
        input: Record<string, unknown>
      ): Promise<unknown | null> => {
        const tool = `monid/run:${label}:${provider}${endpoint}`;
        const estimated = priceFromInspect === null;
        const priceUsd = estimated ? DEFAULT_UNKNOWN_RUN_PRICE_USD : priceFromInspect ?? 0;

        if (priceUsd > 0) {
          if (!isWithinSpendCap(spentUsd, priceUsd, spendCapUsd)) {
            const msg = `Skipped — $${(spentUsd + priceUsd).toFixed(2)} exceeds $${spendCapUsd.toFixed(2)} spend cap (spent $${spentUsd.toFixed(2)}).`;
            skipNotes.push(msg);
            addTrace({
              phase: 'run',
              tool,
              provider,
              endpoint,
              priceUsd,
              priceEstimated: estimated,
              durationMs: 0,
              result: msg,
              status: 'skipped',
            });
            return null;
          }
          let approved = false;
          if (options?.approvePaidRun) {
            try {
              approved = await options.approvePaidRun({
                tool: `${provider}${endpoint}`,
                provider,
                endpoint,
                priceUsd,
                priceEstimated: estimated,
                spentSoFarUsd: spentUsd,
                spendCapUsd,
                query: cleanQuery,
              });
            } catch {
              approved = false;
            }
          }
          if (!approved) {
            const msg = options?.approvePaidRun
              ? 'Skipped — paid run was not approved.'
              : 'Skipped — paid run requires explicit approval.';
            skipNotes.push(msg);
            addTrace({
              phase: 'run',
              tool,
              provider,
              endpoint,
              priceUsd,
              priceEstimated: estimated,
              durationMs: 0,
              result: msg,
              status: 'skipped',
            });
            return null;
          }
        }

        const started = nowMs();
        try {
          const result = await monidRun(config, provider, endpoint, input);
          spentUsd = Math.round((spentUsd + priceUsd) * 1e6) / 1e6;
          toolsUsed.push(`monid/run:${provider}${endpoint}`);
          addTrace({
            phase: 'run',
            tool: `monid/run:${provider}${endpoint}`,
            provider,
            endpoint,
            priceUsd,
            priceEstimated: estimated,
            durationMs: Math.round(nowMs() - started),
            result: summarizePayload(result),
            status: 'ok',
          });
          return result;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          addTrace({
            phase: 'run',
            tool: `monid/run:${provider}${endpoint}`,
            provider,
            endpoint,
            priceUsd: 0,
            priceEstimated: false,
            durationMs: Math.round(nowMs() - started),
            result: msg,
            status: 'error',
          });
          throw err;
        }
      };

      // 1. Discover → Inspect → Run Brand / Web Scraper if brandUrl provided
      if (cleanUrl) {
        const scrapeTools = await discoverTool(
          'brand',
          `scrape website metadata brand colors ${cleanUrl}`
        );
        const topScrape = scrapeTools[0];
        if (topScrape?.provider && topScrape?.endpoint) {
          const inspected = await inspectTool(topScrape.provider, topScrape.endpoint);
          const input = buildDynamicInputFromSchema(inspected.schema, cleanQuery || cleanUrl, cleanUrl);
          const result = await runTool(
            'brand',
            topScrape.provider,
            topScrape.endpoint,
            inspected.schema,
            inspected.price,
            input
          );
          if (result) {
            const extracted = extractUrlsAndColorsFromPayload(result);
            extracted.imageUrls.forEach((u) => collectedImages.add(u));
            extracted.hexColors.forEach((c) => collectedColors.add(c));
            extracted.texts.forEach((t) => collectedHeadlines.push(t));
          }
        } else {
          addTrace({
            phase: 'run',
            tool: 'monid/run:brand',
            priceUsd: 0,
            durationMs: 0,
            result: 'Skipped — no brand scraper tool discovered.',
            status: 'skipped',
          });
        }
      }

      // 2. Discover → Inspect → Run Visual Image Search
      if (cleanQuery) {
        const visualTools = await discoverTool(
          'visual',
          `image search high resolution photography ${cleanQuery}`
        );
        const topVisual = visualTools[0];
        if (topVisual?.provider && topVisual?.endpoint) {
          const inspected = await inspectTool(topVisual.provider, topVisual.endpoint);
          const input = buildDynamicInputFromSchema(inspected.schema, cleanQuery);
          const result = await runTool(
            'visual',
            topVisual.provider,
            topVisual.endpoint,
            inspected.schema,
            inspected.price,
            input
          );
          if (result) {
            const extracted = extractUrlsAndColorsFromPayload(result);
            extracted.imageUrls.forEach((u) => collectedImages.add(u));
            extracted.hexColors.forEach((c) => collectedColors.add(c));
            extracted.texts.slice(0, 3).forEach((t) => collectedHeadlines.push(t));
          }
        } else {
          addTrace({
            phase: 'run',
            tool: 'monid/run:visual',
            priceUsd: 0,
            durationMs: 0,
            result: 'Skipped — no visual search tool discovered.',
            status: 'skipped',
          });
        }
      }

      const imageUrls = Array.from(collectedImages);
      if (imageUrls.length > 0 || collectedHeadlines.length > 0) {
        const durationMs = Math.round(nowMs() - startedAt);
        return {
          brandInfo: {
            url: cleanUrl,
            name: safeHostname(cleanUrl),
            tagline: collectedHeadlines[0],
            summary: collectedHeadlines[1],
          },
          headlines: Array.from(new Set(collectedHeadlines)).slice(0, 5),
          imageUrls,
          assets: imageUrls.map((url, idx) => ({
            id: `monid-${idx}`,
            url,
            thumbnailUrl: url,
            title: collectedHeadlines[idx] ?? cleanQuery ?? 'Monid Reference',
            source: 'monid',
          })),
          paletteHints: Array.from(collectedColors),
          toolsUsed,
          durationMs,
          source: 'monid',
          trace,
          totalSpendUsd: spentUsd,
          spendCapUsd,
          statusNote:
            skipNotes.length > 0 ? `Some paid runs were skipped: ${skipNotes.join(' ')}` : undefined,
        };
      }
    } catch (err) {
      const fallback = await searchPublicVisualAssets(
        cleanQuery || cleanUrl || 'editorial design',
        {
          preferWallhaven: true,
          orientation: options?.orientation,
          preferredSource: options?.preferredSource,
        }
      );
      const durationMs = Math.round(nowMs() - startedAt);
      const errMsg = err instanceof Error ? err.message : 'fallback';
      addTrace({
        phase: 'fallback',
        tool: 'public-assets',
        priceUsd: 0,
        durationMs,
        result: `${fallback.items.length} public assets via ${fallback.toolsUsed.join(', ') || 'public providers'}`,
        status: 'ok',
      });
      return {
        brandInfo: {
          url: cleanUrl,
          name: safeHostname(cleanUrl),
        },
        headlines: [],
        imageUrls: fallback.items.map((i) => i.url),
        assets: fallback.items,
        paletteHints: [],
        toolsUsed: [...toolsUsed, ...fallback.toolsUsed],
        durationMs,
        source: 'fallback',
        statusNote: `Monid unavailable (${errMsg}); using public assets with Wallhaven first.`,
        trace,
        totalSpendUsd: spentUsd,
        spendCapUsd,
      };
    }
  }

  // Zero-key public asset engine fallback
  const searchTopic =
    cleanQuery || (cleanUrl ? safeHostname(cleanUrl) : undefined) || 'editorial photography';
  const publicRes = await searchPublicVisualAssets(searchTopic, {
    preferWallhaven: true,
    orientation: options?.orientation,
    preferredSource: options?.preferredSource,
  });
  const durationMs = Math.round(nowMs() - startedAt);
  addTrace({
    phase: 'fallback',
    tool: 'public-assets',
    priceUsd: 0,
    durationMs,
    result: `${publicRes.items.length} public assets via ${publicRes.toolsUsed.join(', ') || 'public providers'}`,
    status: 'ok',
  });

  return {
    brandInfo: {
      url: cleanUrl,
      name: safeHostname(cleanUrl),
    },
    headlines: [],
    imageUrls: publicRes.items.map((i) => i.url),
    assets: publicRes.items,
    paletteHints: [],
    toolsUsed: publicRes.toolsUsed,
    durationMs,
    source: 'fallback',
    statusNote:
      config.enabled && !config.apiKey.trim()
        ? 'Monid key not configured — using public image sources (Wallhaven first).'
        : canUseMonid
        ? 'Monid returned no usable assets — using public image sources (Wallhaven first).'
        : undefined,
    trace,
    totalSpendUsd: 0,
    spendCapUsd,
  };
}
