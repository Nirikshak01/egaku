import { matchDemoDesign } from './demos.js';
import { buildUserPrompt, EGAKU_SYSTEM_PROMPT, type AspectPreset, type DesignMode } from './prompt.js';

export type ProviderName = 'openui' | 'custom' | 'openai' | 'openrouter' | 'gemini' | 'groq' | 'ollama';

export interface LLMConfig {
  provider?: ProviderName;
  apiKey: string;
  baseUrl?: string;
  model?: string;
  cachedModels?: string[];
}

export interface StreamGenerationOptions {
  prompt: string;
  existingOui?: string;
  aspectPreset?: AspectPreset;
  designMode?: DesignMode;
  config: LLMConfig;
  signal?: AbortSignal;
  onChunk: (accumulatedOui: string, delta: string) => void;
}

export interface FetchModelsOptions {
  baseUrl?: string;
  apiKey?: string;
  provider?: ProviderName;
  signal?: AbortSignal;
}

export interface FetchModelsResult {
  ok: boolean;
  models: string[];
  error?: string;
  latencyMs: number;
}

export interface ProviderPreset {
  id: ProviderName;
  label: string;
  baseUrl: string;
  defaultModel: string;
  requiresKey: boolean;
}

export const PROVIDER_PRESETS: Record<ProviderName, ProviderPreset> = {
  openui: {
    id: 'openui',
    label: 'OpenUI',
    baseUrl: 'https://api.thesys.dev/v1',
    defaultModel: 'google/gemini-3.6-flash-free',
    requiresKey: true,
  },
  custom: {
    id: 'custom',
    label: 'Custom / OpenAI-Compat',
    baseUrl: '',
    defaultModel: 'gpt-4o-mini',
    requiresKey: false,
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    requiresKey: true,
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'anthropic/claude-3.5-sonnet',
    requiresKey: true,
  },
  gemini: {
    id: 'gemini',
    label: 'Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.5-flash',
    requiresKey: true,
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    requiresKey: true,
  },
  ollama: {
    id: 'ollama',
    label: 'Ollama',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    requiresKey: false,
  },
};

export function resolveProviderDefaults(provider: ProviderName = 'openui'): {
  baseUrl: string;
  model: string;
} {
  const preset = PROVIDER_PRESETS[provider] ?? PROVIDER_PRESETS.openui;
  return {
    baseUrl: preset.baseUrl || 'https://api.thesys.dev/v1',
    model: preset.defaultModel,
  };
}

/**
 * Normalizes any OpenAI-compatible Base URL:
 * - Trims whitespace and trailing slashes
 * - Strips trailing `/models` or `/chat/completions` if pasted directly
 * - Appends `/v1` only when the URL has no path segment (e.g. `http://localhost:11434`),
 *   never duplicating `/v1/v1`.
 */
export function normalizeBaseUrl(rawUrl?: string, provider: ProviderName = 'openai'): string {
  const fallback = resolveProviderDefaults(provider).baseUrl;
  let cleaned = (rawUrl ?? '').trim();
  if (!cleaned) cleaned = fallback;

  cleaned = cleaned.replace(/\/+$/, '');
  cleaned = cleaned.replace(/\/chat\/completions$/i, '');
  cleaned = cleaned.replace(/\/models$/i, '');
  cleaned = cleaned.replace(/\/+$/, '');

  try {
    const parsed = new URL(cleaned);
    if (!parsed.pathname || parsed.pathname === '/') {
      return `${cleaned}/v1`;
    }
    return cleaned;
  } catch {
    return cleaned;
  }
}

export function buildModelsEndpoint(baseUrl?: string, provider: ProviderName = 'openai'): string {
  const normalized = normalizeBaseUrl(baseUrl, provider);
  return `${normalized}/models`;
}

export function buildChatCompletionsEndpoint(baseUrl?: string, provider: ProviderName = 'openai'): string {
  const normalized = normalizeBaseUrl(baseUrl, provider);
  return `${normalized}/chat/completions`;
}

function buildRequestHeaders(apiKey: string | undefined, baseUrl: string, provider?: ProviderName): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  const key = (apiKey ?? '').trim();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }
  if (provider === 'openrouter' || baseUrl.toLowerCase().includes('openrouter.ai')) {
    headers['HTTP-Referer'] = 'https://egaku.dev';
    headers['X-Title'] = 'Egaku';
  }
  return headers;
}

function extractModelIds(payload: unknown): string[] {
  const ids = new Set<string>();
  const addId = (raw: unknown) => {
    if (typeof raw === 'string') {
      const clean = raw.trim().replace(/^models\//, '');
      if (clean) ids.add(clean);
    }
  };

  if (Array.isArray(payload)) {
    for (const item of payload) {
      if (typeof item === 'string') addId(item);
      else if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        addId(obj.id ?? obj.name ?? obj.model);
      }
    }
  } else if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const list = Array.isArray(obj.data)
      ? obj.data
      : Array.isArray(obj.models)
        ? obj.models
        : Array.isArray(obj.result)
          ? obj.result
          : Array.isArray(obj.items)
            ? obj.items
            : [];
    for (const item of list) {
      if (typeof item === 'string') addId(item);
      else if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        addId(rec.id ?? rec.name ?? rec.model);
      }
    }
  }

  return Array.from(ids).sort((a, b) => a.localeCompare(b));
}

function parseApiError(status: number, statusText: string, bodyText: string): string {
  try {
    const parsed = JSON.parse(bodyText) as { error?: { message?: string } | string; message?: string };
    const msg =
      (typeof parsed?.error === 'object' ? parsed.error?.message : parsed?.error) ||
      parsed?.message;
    if (msg) return `HTTP ${status}: ${msg}`;
  } catch {
    // Fallback to plain body text
  }
  const snippet = bodyText.trim().slice(0, 200);
  return snippet ? `HTTP ${status}: ${snippet}` : `HTTP ${status} ${statusText}`;
}

/**
 * Fetches available models from any OpenAI-compatible `GET /models` endpoint.
 */
export async function fetchAvailableModels(options: FetchModelsOptions): Promise<FetchModelsResult> {
  const start = Date.now();
  const provider = options.provider ?? 'openai';
  const normalizedBase = normalizeBaseUrl(options.baseUrl, provider);
  const endpoint = `${normalizedBase}/models`;
  const headers = buildRequestHeaders(options.apiKey, normalizedBase, provider);

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers,
      signal: options.signal,
    });

    const latencyMs = Math.max(1, Date.now() - start);
    const rawText = await response.text();

    if (!response.ok) {
      return {
        ok: false,
        models: [],
        error: parseApiError(response.status, response.statusText, rawText),
        latencyMs,
      };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        ok: false,
        models: [],
        error: 'Endpoint did not return valid JSON',
        latencyMs,
      };
    }

    const models = extractModelIds(parsed);
    return { ok: true, models, latencyMs };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - start);
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      models: [],
      error: msg.includes('fetch') ? `Network/CORS error reaching ${endpoint}: ${msg}` : msg,
      latencyMs,
    };
  }
}

function stripMarkdownFences(text: string): string {
  return text
    .replace(/^```[a-zA-Z]*\n?/gm, '')
    .replace(/```$/gm, '');
}

/**
 * Streams OpenUI Vector Lang from any OpenAI-compatible or native Gemini API.
 */
export async function streamOpenUIGeneration(options: StreamGenerationOptions): Promise<string> {
  const { prompt, existingOui, aspectPreset = 'auto', designMode = 'auto', config, signal, onChunk } = options;
  const provider = config.provider ?? 'openui';
  const defaults = resolveProviderDefaults(provider);
  const baseUrl = normalizeBaseUrl(config.baseUrl, provider);
  const model = (config.model || defaults.model).trim();
  const userContent = buildUserPrompt(prompt, existingOui, aspectPreset, designMode);

  // Only use native Google Gemini streaming when the user explicitly points to non-OpenAI Gemini v1beta
  const isGeminiNative =
    baseUrl.includes('generativelanguage.googleapis.com') && !baseUrl.includes('/openai');

  let response: Response;

  if (isGeminiNative) {
    const endpoint = `${baseUrl}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(config.apiKey.trim())}`;
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: EGAKU_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userContent }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 2048 },
      }),
    });
  } else {
    const endpoint = `${baseUrl}/chat/completions`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...buildRequestHeaders(config.apiKey, baseUrl, provider),
    };
    response = await fetch(endpoint, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.35,
        messages: [
          { role: 'system', content: EGAKU_SYSTEM_PROMPT },
          { role: 'user', content: userContent },
        ],
      }),
    });
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(parseApiError(response.status, response.statusText, errText));
  }

  if (!response.body) {
    throw new Error('Streaming response body unavailable');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') continue;

      let parsed: Record<string, unknown> | undefined;
      try {
        parsed = JSON.parse(data) as Record<string, unknown>;
      } catch {
        // Ignore partial SSE JSON chunks
        continue;
      }

      if (parsed?.error) {
        const errObj = parsed.error as { message?: string } | string;
        const msg = typeof errObj === 'object' ? errObj?.message : errObj;
        throw new Error(msg || JSON.stringify(parsed.error));
      }

      let delta = '';
      if (isGeminiNative) {
        const candidates = parsed?.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
        delta = candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      } else {
        const choices = parsed?.choices as Array<{ delta?: { content?: string } }> | undefined;
        delta = choices?.[0]?.delta?.content ?? '';
      }
      if (delta) {
        accumulated = stripMarkdownFences(accumulated + delta);
        onChunk(accumulated, delta);
      }
    }
  }

  const finalOut = stripMarkdownFences(accumulated).trim();
  if (!finalOut) {
    throw new Error('Model returned an empty response.');
  }
  return finalOut;
}

/**
 * Streams a built-in handcrafted Demo Design token-by-token when no API key is configured.
 */
export async function streamDemoGeneration(
  prompt: string,
  onChunk: (accumulatedOui: string, delta: string) => void,
  options: { chunkSize?: number; delayMs?: number; signal?: AbortSignal } = {},
): Promise<string> {
  const { chunkSize = 14, delayMs = 22, signal } = options;
  const demo = matchDemoDesign(prompt);
  const full = demo.oui;
  let idx = 0;

  while (idx < full.length) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const nextIdx = Math.min(full.length, idx + chunkSize);
    const delta = full.slice(idx, nextIdx);
    idx = nextIdx;
    onChunk(full.slice(0, idx), delta);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  return full;
}
