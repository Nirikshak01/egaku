export type ProviderId =
  | 'openrouter'
  | 'openai'
  | 'gemini'
  | 'anthropic'
  | 'nvidia'
  | 'openui'
  | 'custom';

export interface ProviderPreset {
  id: ProviderId;
  name: string;
  defaultBaseUrl: string;
  defaultModel: string;
  protocol: 'openai' | 'anthropic';
  notes: string;
}

export interface ProviderConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ByokSettings {
  activeProvider: ProviderId;
  providers: Record<ProviderId, ProviderConfig>;
}

export interface ProviderModel {
  id: string;
  label: string;
}

export type ConnectionStatus = 'idle' | 'testing' | 'connected' | 'invalid-key' | 'cors-blocked' | 'error';

export interface ConnectionTestResult {
  status: Exclude<ConnectionStatus, 'idle' | 'testing'>;
  latencyMs: number;
  message: string;
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-2.5-flash',
    protocol: 'openai',
    notes: 'Access 200+ models through a unified OpenAI-compatible endpoint.',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o',
    protocol: 'openai',
    notes: 'Official OpenAI Chat Completions API.',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.5-flash',
    protocol: 'openai',
    notes: 'Gemini OpenAI-compatible endpoint.',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-7-sonnet-20250219',
    protocol: 'anthropic',
    notes: 'Anthropic Messages API with direct browser access header (CORS-enabled).',
  },
  {
    id: 'nvidia',
    name: 'NVIDIA NIM',
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    defaultModel: 'meta/llama-3.3-70b-instruct',
    protocol: 'openai',
    notes: 'NVIDIA NIM hosted endpoints. Requires direct browser CORS support from the endpoint.',
  },
  {
    id: 'openui',
    name: 'OpenUI / Thesys',
    defaultBaseUrl: 'https://api.thesys.dev/v1/embed',
    defaultModel: 'c1/anthropic/claude-sonnet-4/v-20250815',
    protocol: 'openai',
    notes: 'Customizable OpenUI / Thesys generative UI endpoint.',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-Compatible',
    defaultBaseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    protocol: 'openai',
    notes: 'Any OpenAI-compatible server (Ollama, vLLM, LM Studio, Groq, Together).',
  },
];

export const BYOK_STORAGE_KEY = 'egaku_byok_settings_v2';

export function createDefaultByokSettings(): ByokSettings {
  const providers = {} as Record<ProviderId, ProviderConfig>;
  for (const preset of PROVIDER_PRESETS) {
    providers[preset.id] = {
      baseUrl: preset.defaultBaseUrl,
      apiKey: '',
      model: preset.defaultModel,
    };
  }
  return {
    activeProvider: 'openrouter',
    providers,
  };
}

export function loadByokSettings(): ByokSettings {
  const defaults = createDefaultByokSettings();
  if (typeof window === 'undefined' || !window.localStorage) return defaults;
  try {
    const raw = window.localStorage.getItem(BYOK_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ByokSettings>;
    const mergedProviders = { ...defaults.providers };
    if (parsed.providers) {
      for (const preset of PROVIDER_PRESETS) {
        const saved = parsed.providers[preset.id];
        if (saved && typeof saved === 'object') {
          mergedProviders[preset.id] = {
            baseUrl: typeof saved.baseUrl === 'string' ? saved.baseUrl : defaults.providers[preset.id].baseUrl,
            apiKey: typeof saved.apiKey === 'string' ? saved.apiKey : '',
            model: typeof saved.model === 'string' ? saved.model : defaults.providers[preset.id].model,
          };
        }
      }
    }
    const activeProvider =
      parsed.activeProvider && mergedProviders[parsed.activeProvider]
        ? parsed.activeProvider
        : defaults.activeProvider;
    return { activeProvider, providers: mergedProviders };
  } catch {
    return defaults;
  }
}

export function saveByokSettings(settings: ByokSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function getProviderPreset(id: ProviderId): ProviderPreset {
  return PROVIDER_PRESETS.find((p) => p.id === id) ?? PROVIDER_PRESETS[0];
}

export function sanitizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildProviderHeaders(
  providerId: ProviderId,
  apiKey: string
): Record<string, string> {
  const preset = getProviderPreset(providerId);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (preset.protocol === 'anthropic') {
    headers['x-api-key'] = apiKey.trim();
    headers['anthropic-version'] = '2023-06-01';
    headers['anthropic-dangerous-direct-browser-access'] = 'true';
  } else {
    if (apiKey.trim()) {
      headers['Authorization'] = `Bearer ${apiKey.trim()}`;
    }
    if (providerId === 'openrouter' && typeof window !== 'undefined') {
      headers['HTTP-Referer'] = window.location.origin;
      headers['X-Title'] = 'Egaku v2';
    }
  }
  return headers;
}

/**
 * Browser-direct fetch. egaku has no backend proxy: requests always go from
 * the user's browser (their IP) straight to the configured provider endpoint.
 */
export async function fetchDirect(targetUrl: string, init: RequestInit): Promise<Response> {
  if (!isValidHttpUrl(targetUrl)) {
    throw new Error('Invalid endpoint URL. Only http:// and https:// URLs are allowed.');
  }
  return fetch(targetUrl, init);
}

export async function fetchProviderModels(
  providerId: ProviderId,
  config: ProviderConfig
): Promise<ProviderModel[]> {
  const base = sanitizeBaseUrl(config.baseUrl);
  if (!isValidHttpUrl(base)) {
    throw new Error('Enter a valid Base URL before fetching models.');
  }

  const endpoint = `${base}/models`;
  const headers = buildProviderHeaders(providerId, config.apiKey);
  const res = await fetchDirect(endpoint, { method: 'GET', headers });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    if (res.status === 401 || res.status === 403) {
      throw new Error('Invalid API key or unauthorized access (HTTP ' + res.status + ').');
    }
    throw new Error(`Model list failed (${res.status}): ${errText.slice(0, 140) || res.statusText}`);
  }

  const data = (await res.json()) as {
    data?: Array<{ id?: string; name?: string }>;
    models?: Array<{ id?: string; name?: string }>;
  };

  const rawList = Array.isArray(data.data)
    ? data.data
    : Array.isArray(data.models)
    ? data.models
    : [];

  const models: ProviderModel[] = rawList
    .filter((item): item is { id: string; name?: string } => typeof item?.id === 'string' && item.id.length > 0)
    .map((item) => ({
      id: item.id,
      label: item.name && item.name !== item.id ? `${item.name} (${item.id})` : item.id,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  return models;
}

export async function testProviderConnection(
  providerId: ProviderId,
  config: ProviderConfig
): Promise<ConnectionTestResult> {
  const base = sanitizeBaseUrl(config.baseUrl);
  if (!isValidHttpUrl(base)) {
    return {
      status: 'error',
      latencyMs: 0,
      message: 'Invalid Base URL. Include https:// or http://',
    };
  }
  if (!config.apiKey.trim() && providerId !== 'custom') {
    return {
      status: 'invalid-key',
      latencyMs: 0,
      message: 'API key is required for this provider.',
    };
  }

  const preset = getProviderPreset(providerId);
  const headers = buildProviderHeaders(providerId, config.apiKey);
  const model = config.model.trim() || preset.defaultModel;
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const isAnthropic = preset.protocol === 'anthropic';
    const endpoint = isAnthropic ? `${base}/messages` : `${base}/chat/completions`;
    const payload = isAnthropic
      ? {
          model,
          max_tokens: 8,
          messages: [{ role: 'user', content: 'Reply with OK.' }],
        }
      : {
          model,
          max_tokens: 8,
          temperature: 0,
          messages: [{ role: 'user', content: 'Reply with OK.' }],
        };

    const res = await fetchDirect(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const latencyMs = Math.round(
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt
    );

    if (res.status === 401 || res.status === 403) {
      return {
        status: 'invalid-key',
        latencyMs,
        message: 'Invalid Key — authentication rejected by provider.',
      };
    }

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      return {
        status: 'error',
        latencyMs,
        message: `HTTP ${res.status}: ${bodyText.slice(0, 120) || res.statusText}`,
      };
    }

    return {
      status: 'connected',
      latencyMs,
      message: `Connected (${model})`,
    };
  } catch (err) {
    const latencyMs = Math.round(
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt
    );
    const msg = err instanceof Error ? err.message : String(err);
    const looksLikeCors =
      err instanceof TypeError ||
      /failed to fetch|networkerror|cors|load failed/i.test(msg);

    if (looksLikeCors) {
      return {
        status: 'cors-blocked',
        latencyMs,
        message: 'Browser CORS blocked this endpoint — try a CORS-enabled provider or gateway.',
      };
    }
    return {
      status: 'error',
      latencyMs,
      message: msg,
    };
  }
}
