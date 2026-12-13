import React, { useEffect, useMemo, useState } from 'react';
import {
  fetchAvailableModels,
  normalizeBaseUrl,
  PROVIDER_PRESETS,
  resolveProviderDefaults,
  type LLMConfig,
  type ProviderName,
} from '@egaku/core';

interface SettingsModalProps {
  open: boolean;
  config: LLMConfig;
  onClose: () => void;
  onSave: (config: LLMConfig) => void;
}

const PRESET_ORDER: ProviderName[] = ['openui', 'custom', 'openai', 'openrouter', 'gemini', 'groq', 'ollama'];

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, config, onClose, onSave }) => {
  const [provider, setProvider] = useState<ProviderName>(config.provider ?? 'openui');
  const [apiKey, setApiKey] = useState(config.apiKey ?? '');
  const [showKey, setShowKey] = useState(false);
  const [baseUrl, setBaseUrl] = useState(
    config.baseUrl || resolveProviderDefaults(config.provider ?? 'openui').baseUrl,
  );
  const [model, setModel] = useState(
    config.model || resolveProviderDefaults(config.provider ?? 'openui').model,
  );
  const [cachedModels, setCachedModels] = useState<string[]>(config.cachedModels ?? []);
  const [modelFilter, setModelFilter] = useState('');
  const [fetching, setFetching] = useState(false);
  const [fetchStatus, setFetchStatus] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const p = config.provider ?? 'openui';
    setProvider(p);
    setApiKey(config.apiKey ?? '');
    setBaseUrl(config.baseUrl || resolveProviderDefaults(p).baseUrl);
    setModel(config.model || resolveProviderDefaults(p).model);
    setCachedModels(config.cachedModels ?? []);
    setModelFilter('');
    setFetchStatus(null);
  }, [open, config]);

  const filteredModels = useMemo(() => {
    const q = modelFilter.trim().toLowerCase();
    if (!q) return cachedModels;
    return cachedModels.filter((m) => m.toLowerCase().includes(q));
  }, [cachedModels, modelFilter]);

  if (!open) return null;

  const handleProviderChange = (next: ProviderName) => {
    setProvider(next);
    setFetchStatus(null);
    const preset = PROVIDER_PRESETS[next];
    if (next !== 'custom') {
      setBaseUrl(preset.baseUrl);
      setModel(preset.defaultModel);
    }
  };

  const handleFetchModels = async () => {
    setFetching(true);
    setFetchStatus(null);
    const res = await fetchAvailableModels({
      provider,
      baseUrl: baseUrl.trim(),
      apiKey: apiKey.trim(),
    });
    setFetching(false);

    if (res.ok) {
      const isThesys = baseUrl.toLowerCase().includes('api.thesys.dev');
      const freeSlugs = isThesys
        ? ['google/gemini-3.6-flash-free', 'google/gemini-3.5-flash-free']
        : [];
      const merged = [
        ...freeSlugs.filter((s) => !res.models.includes(s)),
        ...res.models,
      ];
      setCachedModels(merged);
      setFetchStatus({
        kind: 'ok',
        text:
          merged.length > 0
            ? `${merged.length} models loaded • ${res.latencyMs}ms`
            : `0 models listed (enter model ID manually) • ${res.latencyMs}ms`,
      });
      if (!model.trim() && merged.length > 0) {
        setModel(merged[0]);
      }
    } else {
      setFetchStatus({
        kind: 'err',
        text: res.error || 'Failed to fetch models',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedBase = baseUrl.trim() ? normalizeBaseUrl(baseUrl, provider) : '';
    onSave({
      provider,
      apiKey: apiKey.trim(),
      baseUrl: cleanedBase,
      model: model.trim() || resolveProviderDefaults(provider).model,
      cachedModels,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg border p-5 shadow-xl max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--panel)',
          borderColor: 'var(--border)',
          color: 'var(--ink)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b pb-3 mb-4" style={{ borderColor: 'var(--border)' }}>
          <div>
            <h2 className="text-sm font-semibold tracking-wider uppercase">Engine & API Settings</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
              Connect any OpenAI-compatible API endpoint. Saved in browser localStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-2 py-1 border cursor-pointer hover:opacity-80 font-mono"
            style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
          >
            ESC
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {/* Provider Preset Pills */}
          <div>
            <label className="block uppercase tracking-wider mb-1.5 font-medium" style={{ color: 'var(--muted)' }}>
              Provider Preset
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_ORDER.map((id) => {
                const preset = PROVIDER_PRESETS[id];
                const active = provider === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleProviderChange(id)}
                    className="px-2.5 py-1 border font-mono text-[11px] cursor-pointer transition-colors"
                    style={{
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: active ? 'var(--accent)' : 'var(--bg)',
                      color: active ? '#ffffff' : 'var(--ink)',
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Base URL */}
          <div>
            <label className="block uppercase tracking-wider mb-1 font-medium" style={{ color: 'var(--muted)' }}>
              Base URL (OpenAI-Compatible)
            </label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.openai.com/v1 or http://localhost:11434/v1"
              className="w-full px-2.5 py-2 border bg-transparent outline-none font-mono"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
            />
          </div>

          {/* API Key with Show/Hide & Clear */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="uppercase tracking-wider font-medium" style={{ color: 'var(--muted)' }}>
                API Key
              </label>
              <div className="flex items-center gap-2 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="cursor-pointer hover:opacity-80"
                  style={{ color: 'var(--muted)' }}
                >
                  {showKey ? 'Hide' : 'Show'}
                </button>
                {apiKey && (
                  <button
                    type="button"
                    onClick={() => setApiKey('')}
                    className="cursor-pointer hover:opacity-80"
                    style={{ color: '#ef4444' }}
                  >
                    Clear Key
                  </button>
                )}
              </div>
            </div>
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                provider === 'ollama'
                  ? 'Optional for local Ollama / LM Studio'
                  : 'sk-... (leave blank for Demo Mode)'
              }
              className="w-full px-2.5 py-2 border bg-transparent outline-none font-mono"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
            />
          </div>

          {/* Live Fetch Models + Status Pill */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={fetching || !baseUrl.trim()}
              onClick={() => void handleFetchModels()}
              className="px-3 py-1.5 border font-mono text-[11px] flex items-center gap-2 cursor-pointer hover:opacity-85 disabled:opacity-40"
              style={{
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
                backgroundColor: 'var(--bg)',
              }}
            >
              {fetching && (
                <span
                  className="inline-block w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin"
                  aria-hidden="true"
                />
              )}
              <span>{fetching ? 'Fetching /models...' : 'Fetch Models'}</span>
            </button>

            {fetchStatus && (
              <span
                className="px-2 py-1 border font-mono text-[10px] truncate max-w-[270px]"
                style={{
                  borderColor: fetchStatus.kind === 'ok' ? 'var(--border)' : '#ef4444',
                  color: fetchStatus.kind === 'ok' ? 'var(--ink)' : '#ef4444',
                  backgroundColor: 'var(--bg)',
                }}
                title={fetchStatus.text}
              >
                {fetchStatus.text}
              </span>
            )}
          </div>

          {/* Searchable Fetched Models Selector */}
          {cachedModels.length > 0 && (
            <div className="border p-2.5 space-y-2" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={modelFilter}
                  onChange={(e) => setModelFilter(e.target.value)}
                  placeholder={`Search ${cachedModels.length} fetched models...`}
                  className="flex-1 px-2 py-1 border text-[11px] font-mono bg-transparent outline-none"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                />
                <span className="text-[10px] font-mono shrink-0" style={{ color: 'var(--muted)' }}>
                  {filteredModels.length}/{cachedModels.length}
                </span>
              </div>

              <div className="max-h-36 overflow-y-auto space-y-0.5 pr-1">
                {filteredModels.length === 0 ? (
                  <div className="text-[11px] font-mono py-2 text-center" style={{ color: 'var(--muted)' }}>
                    No matching models
                  </div>
                ) : (
                  filteredModels.map((m) => {
                    const selected = m === model;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setModel(m)}
                        className="w-full text-left px-2 py-1 text-[11px] font-mono truncate cursor-pointer flex items-center justify-between"
                        style={{
                          backgroundColor: selected ? 'var(--accent)' : 'transparent',
                          color: selected ? '#ffffff' : 'var(--ink)',
                        }}
                      >
                        <span className="truncate">{m}</span>
                        {selected && <span className="text-[10px] ml-2">ACTIVE</span>}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Manual Model ID Override */}
          <div>
            <label className="block uppercase tracking-wider mb-1 font-medium" style={{ color: 'var(--muted)' }}>
              Model ID (Selected or Manual Override)
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="e.g. gpt-4o-mini, claude-3.5-sonnet, qwen2.5-coder"
              className="w-full px-2.5 py-2 border bg-transparent outline-none font-mono"
              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
            <button
              type="button"
              onClick={() => {
                onSave({
                  provider: 'openui',
                  apiKey: '',
                  baseUrl: resolveProviderDefaults('openui').baseUrl,
                  model: resolveProviderDefaults('openui').model,
                  cachedModels,
                });
                onClose();
              }}
              className="px-3 py-1.5 border cursor-pointer hover:opacity-80"
              style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
            >
              Use Demo Mode
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 font-medium cursor-pointer text-white"
              style={{ backgroundColor: 'var(--accent)' }}
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
