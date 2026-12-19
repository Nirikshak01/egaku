import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import {
  PROVIDER_PRESETS,
  fetchProviderModels,
  getProviderPreset,
  testProviderConnection,
  type ByokSettings,
  type ConnectionStatus,
  type ProviderConfig,
  type ProviderId,
  type ProviderModel,
} from '../services/byok';
import {
  DEFAULT_MONID_BASE_URL,
  testMonidConnection,
  type MonidConfig,
} from '../services/monid';
import {
  describeActiveAssetSources,
  type PublicAssetSettings,
} from '../services/publicAssets';

type SettingsTab = 'llm' | 'monid' | 'images';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  byokSettings: ByokSettings;
  onChangeByok: (next: ByokSettings) => void;
  monidConfig: MonidConfig;
  onChangeMonid: (next: MonidConfig) => void;
  assetSettings: PublicAssetSettings;
  onChangeAssetSettings: (next: PublicAssetSettings) => void;
  initialTab?: SettingsTab;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  byokSettings,
  onChangeByok,
  monidConfig,
  onChangeMonid,
  assetSettings,
  onChangeAssetSettings,
  initialTab = 'llm',
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showMonidKey, setShowMonidKey] = useState(false);
  const [showUnsplashKey, setShowUnsplashKey] = useState(false);

  const [fetchedModels, setFetchedModels] = useState<Record<string, ProviderModel[]>>({});
  const [modelSearch, setModelSearch] = useState('');
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchModelsError, setFetchModelsError] = useState<string | null>(null);

  const [llmStatus, setLlmStatus] = useState<{
    status: ConnectionStatus;
    latencyMs?: number;
    message?: string;
  }>({ status: 'idle' });

  const [monidStatus, setMonidStatus] = useState<{
    status: ConnectionStatus;
    latencyMs?: number;
    message?: string;
  }>({ status: 'idle' });

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activeProviderId = byokSettings.activeProvider;
  const activePreset = getProviderPreset(activeProviderId);
  const activeConfig = byokSettings.providers[activeProviderId];

  const modelsForActive = fetchedModels[activeProviderId] ?? [];
  const filteredModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    if (!q) return modelsForActive;
    return modelsForActive.filter(
      (m) => m.id.toLowerCase().includes(q) || m.label.toLowerCase().includes(q)
    );
  }, [modelsForActive, modelSearch]);

  if (!isOpen) return null;

  const updateProviderConfig = (patch: Partial<ProviderConfig>) => {
    onChangeByok({
      ...byokSettings,
      providers: {
        ...byokSettings.providers,
        [activeProviderId]: {
          ...activeConfig,
          ...patch,
        },
      },
    });
    setLlmStatus({ status: 'idle' });
  };

  const handleSwitchProvider = (nextId: ProviderId) => {
    onChangeByok({
      ...byokSettings,
      activeProvider: nextId,
    });
    setModelSearch('');
    setFetchModelsError(null);
    setLlmStatus({ status: 'idle' });
  };

  const handleFetchModels = async () => {
    setFetchingModels(true);
    setFetchModelsError(null);
    try {
      const models = await fetchProviderModels(activeProviderId, activeConfig);
      setFetchedModels((prev) => ({ ...prev, [activeProviderId]: models }));
      if (models.length > 0 && !models.some((m) => m.id === activeConfig.model)) {
        updateProviderConfig({ model: models[0].id });
      }
      if (models.length === 0) {
        setFetchModelsError('Provider returned 0 models. Enter a Model ID manually below.');
      }
    } catch (err) {
      setFetchModelsError(err instanceof Error ? err.message : 'Failed to fetch models.');
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTestLlm = async () => {
    setLlmStatus({ status: 'testing' });
    const result = await testProviderConnection(activeProviderId, activeConfig);
    setLlmStatus(result);
  };

  const handleTestMonid = async () => {
    setMonidStatus({ status: 'testing' });
    const result = await testMonidConnection(monidConfig);
    setMonidStatus(result);
  };

  const updateAssetSettings = (patch: Partial<PublicAssetSettings>) => {
    onChangeAssetSettings({ ...assetSettings, ...patch });
  };

  const renderStatusBanner = (state: {
    status: ConnectionStatus;
    latencyMs?: number;
    message?: string;
  }) => {
    if (state.status === 'idle') return null;
    if (state.status === 'testing') {
      return (
        <div className="flex items-center gap-2 border border-[var(--ink)]/15 bg-[var(--wall-strong)] px-3 py-2 text-xs">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Testing connection...</span>
        </div>
      );
    }

    const isConnected = state.status === 'connected';
    const label =
      state.status === 'connected'
        ? 'Connected'
        : state.status === 'invalid-key'
        ? 'Invalid Key'
        : state.status === 'cors-blocked'
        ? 'CORS Blocked'
        : 'Connection Error';

    return (
      <div
        role="status"
        className={`flex items-center justify-between gap-3 border px-3 py-2 text-xs ${
          isConnected
            ? 'border-[var(--success)]/30 bg-[var(--success-bg)] text-[var(--success-ink)]'
            : 'border-[var(--danger-ink)]/30 bg-[var(--danger-bg)] text-[var(--danger-ink)]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isConnected ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="font-semibold whitespace-nowrap">{label}</span>
          {state.message ? (
            <span className="truncate opacity-85">{state.message}</span>
          ) : null}
        </div>
        {typeof state.latencyMs === 'number' && state.latencyMs > 0 ? (
          <span className="tabular-nums whitespace-nowrap shrink-0">
            {state.latencyMs} ms
          </span>
        ) : null}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-2xl bg-[var(--wall)] text-[var(--ink)] border border-[var(--line)] rounded-xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--line)] bg-[var(--surface)] flex items-center justify-between gap-4 shrink-0">
          <h2 id="settings-modal-title" className="text-sm sm:text-base font-bold tracking-tight">
            Provider &amp; asset settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--wall)] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Collapsible Privacy Trust FAQ */}
        <div className="border-b border-[var(--line)] bg-[var(--wall-strong)] shrink-0">
          <button
            type="button"
            onClick={() => setPrivacyOpen((v) => !v)}
            aria-expanded={privacyOpen}
            className="rounded-none w-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2 text-left text-xs text-[var(--ink)] hover:bg-[var(--surface)]/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-[var(--surface)]/60"
          >
            <span className="flex items-center gap-2 min-w-0 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
              <span className="truncate">Browser-only key storage</span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 text-[var(--muted)] transition-transform duration-150 ${
                privacyOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          {privacyOpen ? (
            <div className="px-4 sm:px-5 pb-3 pt-0.5 text-[11px] leading-relaxed text-[var(--muted)]">
              Your API keys are stored only in your browser&apos;s{' '}
              <code className="font-mono text-[var(--ink)]">localStorage</code>. egaku is a{' '}
              static web page with no backend: every request goes directly from your browser (your
              IP) to the provider you choose, and keys are never sent to or stored by egaku.
            </div>
          ) : null}
        </div>

        {/* Modal Section Tabs */}
        <div className="px-3 sm:px-5 border-b border-[var(--line)] grid grid-cols-3 sm:flex sm:items-center sm:gap-2 bg-[var(--surface)] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('llm')}
            className={`rounded-none px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer text-center focus-visible:outline-none focus-visible:bg-[var(--wall)] ${
              activeTab === 'llm'
                ? 'border-[var(--accent)] text-[var(--ink)]'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            LLM
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('monid')}
            className={`rounded-none px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer text-center focus-visible:outline-none focus-visible:bg-[var(--wall)] ${
              activeTab === 'monid'
                ? 'border-[var(--accent)] text-[var(--ink)]'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            Monid
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('images')}
            data-testid="settings-tab-images"
            className={`rounded-none px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer text-center focus-visible:outline-none focus-visible:bg-[var(--wall)] ${
              activeTab === 'images'
                ? 'border-[var(--accent)] text-[var(--ink)]'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            Image
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'llm' ? (
            <>
              {/* 7 Provider Selector Buttons */}
              <div>
                <div className="text-xs font-semibold mb-2">Select provider</div>
                <div className="flex flex-wrap gap-1.5">
                  {PROVIDER_PRESETS.map((preset) => {
                    const selected = preset.id === activeProviderId;
                    const hasKey = Boolean(byokSettings.providers[preset.id]?.apiKey?.trim());
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSwitchProvider(preset.id)}
                        aria-pressed={selected}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                          selected
                            ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                            : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--muted)]'
                        }`}
                      >
                        {preset.name}
                        {hasKey ? ' · Key Set' : ''}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-[var(--ink)]/65">{activePreset.notes}</p>
              </div>

              {/* Base URL */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="byok-base-url" className="text-xs font-semibold">
                    Base URL
                  </label>
                  <button
                    type="button"
                    onClick={() => updateProviderConfig({ baseUrl: activePreset.defaultBaseUrl })}
                    className="text-[11px] text-[var(--ink)]/65 hover:text-[var(--ink)] underline cursor-pointer"
                  >
                    Use default
                  </button>
                </div>
                <input
                  id="byok-base-url"
                  type="url"
                  value={activeConfig.baseUrl}
                  onChange={(e) => updateProviderConfig({ baseUrl: e.target.value })}
                  placeholder={activePreset.defaultBaseUrl || 'https://api.example.com/v1'}
                  className="w-full px-3 py-2 text-xs bg-[var(--surface)] border border-[var(--ink)]/20 focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {/* API Key */}
              <div className="space-y-1.5">
                <label htmlFor="byok-api-key" className="text-xs font-semibold block">
                  API key
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      id="byok-api-key"
                      type={showApiKey ? 'text' : 'password'}
                      value={activeConfig.apiKey}
                      onChange={(e) => updateProviderConfig({ apiKey: e.target.value })}
                      placeholder={`Enter ${activePreset.name} API key...`}
                      autoComplete="off"
                      className="w-full px-3 py-2 pr-9 text-xs bg-[var(--surface)] border border-[var(--ink)]/20 focus:border-[var(--accent)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey((v) => !v)}
                      aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--ink)]/60 hover:text-[var(--ink)] cursor-pointer"
                    >
                      {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateProviderConfig({ apiKey: '' })}
                    aria-label="Clear API key"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[var(--ink)]/20 bg-[var(--surface)] hover:border-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              {/* Model Discovery & Selection */}
              <div className="space-y-2 border-t border-[var(--ink)]/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="byok-model-id" className="text-xs font-semibold">
                    Model selection
                  </label>
                  <button
                    type="button"
                    onClick={handleFetchModels}
                    disabled={fetchingModels}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--ink)]/25 bg-[var(--surface)] hover:border-[var(--ink)] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${fetchingModels ? 'animate-spin' : ''}`} />
                    <span>{fetchingModels ? 'Fetching models…' : 'Fetch models'}</span>
                  </button>
                </div>

                {fetchModelsError ? (
                  <p className="text-xs text-[var(--danger-ink)]">{fetchModelsError}</p>
                ) : null}

                {modelsForActive.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="search"
                      aria-label="Filter fetched models"
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      placeholder={`Filter ${modelsForActive.length} fetched models...`}
                      className="px-3 py-2 text-xs bg-[var(--surface)] border border-[var(--ink)]/20 focus:border-[var(--accent)] focus:outline-none"
                    />
                    <select
                      aria-label="Fetched model selector"
                      value={
                        filteredModels.some((m) => m.id === activeConfig.model)
                          ? activeConfig.model
                          : ''
                      }
                      onChange={(e) => {
                        if (e.target.value) updateProviderConfig({ model: e.target.value });
                      }}
                      className="px-3 py-2 text-xs bg-[var(--surface)] border border-[var(--ink)]/20 focus:border-[var(--accent)] focus:outline-none"
                    >
                      <option value="">
                        Select from {filteredModels.length} models…
                      </option>
                      {filteredModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div>
                  <input
                    id="byok-model-id"
                    type="text"
                    value={activeConfig.model}
                    onChange={(e) => updateProviderConfig({ model: e.target.value })}
                    placeholder="Manual model ID (e.g. gpt-4o, gemini-2.5-flash)"
                    className="w-full px-3 py-2 text-xs bg-[var(--surface)] border border-[var(--ink)]/20 focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Test Connection */}
              <div className="space-y-3 border-t border-[var(--ink)]/10 pt-4">
                <p className="text-[11px] text-[var(--ink)]/65">
                  Requests go directly from your browser to this provider. The endpoint must allow
                  browser CORS requests (all listed presets work directly).
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleTestLlm}
                    disabled={llmStatus.status === 'testing'}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <Wifi className="w-3.5 h-3.5" />
                    <span>Test connection</span>
                  </button>
                </div>

                {renderStatusBanner(llmStatus)}
              </div>
            </>
          ) : activeTab === 'monid' ? (
            <>
              {/* Monid integration Tab */}
              <div className="space-y-4">
                <div className="border border-[var(--ink)]/15 bg-[var(--surface)] p-3 text-[11px] text-[var(--ink)]/70 leading-relaxed">
                  If Monid is disabled, has no key, or fails while fetching, egaku falls back to the
                  enabled public image sources and tries Wallhaven first.{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('images')}
                    className="font-semibold text-[var(--ink)] underline cursor-pointer"
                  >
                    Open image sources
                  </button>
                </div>
                <label className="flex items-center justify-between gap-4 border border-[var(--ink)]/15 bg-[var(--surface)] p-3.5 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold">Enable Monid visual and brand research</div>
                    <div className="text-[11px] text-[var(--ink)]/65 mt-0.5">
                      Runs Discover → Inspect → Run on Monid to extract real brand copy, colors, and high-res photography before design generation.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={monidConfig.enabled}
                    onChange={(e) =>
                      onChangeMonid({ ...monidConfig, enabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-[var(--ink)] shrink-0"
                  />
                </label>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="monid-base-url" className="text-xs font-semibold">
                      Monid API base URL
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeMonid({ ...monidConfig, baseUrl: DEFAULT_MONID_BASE_URL })
                      }
                      className="text-[11px] text-[var(--ink)]/65 hover:text-[var(--ink)] underline cursor-pointer"
                    >
                      Use default ({DEFAULT_MONID_BASE_URL})
                    </button>
                  </div>
                  <input
                    id="monid-base-url"
                    type="url"
                    value={monidConfig.baseUrl}
                    onChange={(e) =>
                      onChangeMonid({ ...monidConfig, baseUrl: e.target.value })
                    }
                    placeholder={DEFAULT_MONID_BASE_URL}
                    className="w-full px-3 py-2 text-xs bg-[var(--surface)] border border-[var(--ink)]/20 focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="monid-api-key" className="text-xs font-semibold block">
                    Monid API key
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        id="monid-api-key"
                        type={showMonidKey ? 'text' : 'password'}
                        value={monidConfig.apiKey}
                        onChange={(e) => {
                          setMonidStatus({ status: 'idle' });
                          onChangeMonid({ ...monidConfig, apiKey: e.target.value });
                        }}
                        placeholder="monid_live_..."
                        autoComplete="off"
                        className="w-full px-3 py-2 pr-9 text-xs bg-[var(--surface)] border border-[var(--ink)]/20 focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowMonidKey((v) => !v)}
                        aria-label={showMonidKey ? 'Hide Monid key' : 'Show Monid key'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--ink)]/60 hover:text-[var(--ink)] cursor-pointer"
                      >
                        {showMonidKey ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMonidStatus({ status: 'idle' });
                        onChangeMonid({ ...monidConfig, apiKey: '' });
                      }}
                      aria-label="Clear Monid API key"
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[var(--ink)]/20 bg-[var(--surface)] hover:border-[var(--ink)] cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="monid-spend-cap" className="text-xs font-semibold block">
                    Max spend per research (USD)
                  </label>
                  <input
                    id="monid-spend-cap"
                    type="number"
                    min={0}
                    max={50}
                    step={0.01}
                    value={monidConfig.spendCapUsd}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      onChangeMonid({
                        ...monidConfig,
                        spendCapUsd: Number.isFinite(raw) ? Math.max(0, Math.min(50, raw)) : 0,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs bg-[var(--surface)] border border-[var(--ink)]/20 focus:border-[var(--accent)] focus:outline-none"
                  />
                  <p className="text-[11px] text-[var(--ink)]/65">
                    Default $0.10. Paid Monid Run calls require your approval and are skipped once
                    this per-research cap would be exceeded.
                  </p>
                </div>

                <div className="pt-1 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleTestMonid}
                    disabled={monidStatus.status === 'testing'}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <Wifi className="w-3.5 h-3.5" />
                    <span>Test Monid connection</span>
                  </button>
                </div>

                {renderStatusBanner(monidStatus)}
              </div>
            </>
          ) : (
            <>
              {/* Image sources Tab */}
              <div className="space-y-4" data-testid="image-sources-panel">
                <div className="border border-[var(--ink)]/15 bg-[var(--surface)] p-3.5 text-xs text-[var(--ink)]/70 leading-relaxed">
                  These public sources power asset search, automatic PhotoFrame resolution, and the
                  Monid fallback. Without a Monid key, egaku gathers images directly from the enabled
                  sources below. If a Monid request fails, Wallhaven is tried first.
                </div>

                {/* Wallhaven */}
                <div className="border border-[var(--ink)]/15 bg-[var(--surface)] p-3.5 space-y-3">
                  <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <div className="text-xs font-semibold">Wallhaven</div>
                      <div className="text-[11px] text-[var(--ink)]/65 mt-0.5">
                        SFW anime, illustration, and general photography. Keyless SFW search
                        runs in your browser from your IP via the CORS-enabled r.jina.ai reader.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      data-testid="asset-source-wallhaven-enabled"
                      checked={assetSettings.wallhavenEnabled}
                      onChange={(e) =>
                        updateAssetSettings({ wallhavenEnabled: e.target.checked })
                      }
                      className="w-4 h-4 accent-[var(--ink)] shrink-0"
                    />
                  </label>
                </div>

                {/* Unsplash */}
                <div className="border border-[var(--ink)]/15 bg-[var(--surface)] p-3.5 space-y-3">
                  <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <div className="text-xs font-semibold">Unsplash</div>
                      <div className="text-[11px] text-[var(--ink)]/65 mt-0.5">
                        High-resolution photography. Requires a free Unsplash Access Key from{' '}
                        <a
                          href="https://unsplash.com/developers"
                          target="_blank"
                          rel="noreferrer noopener"
                          className="underline text-[var(--ink)]"
                        >
                          unsplash.com/developers
                        </a>
                        .
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      data-testid="asset-source-unsplash-enabled"
                      checked={assetSettings.unsplashEnabled}
                      onChange={(e) =>
                        updateAssetSettings({ unsplashEnabled: e.target.checked })
                      }
                      className="w-4 h-4 accent-[var(--ink)] shrink-0"
                    />
                  </label>
                  <div className="space-y-1.5">
                    <label htmlFor="unsplash-access-key" className="text-xs font-semibold block">
                      Unsplash Access Key
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <input
                          id="unsplash-access-key"
                          data-testid="asset-source-unsplash-key"
                          type={showUnsplashKey ? 'text' : 'password'}
                          value={assetSettings.unsplashAccessKey}
                          onChange={(e) =>
                            updateAssetSettings({ unsplashAccessKey: e.target.value })
                          }
                          placeholder="Paste your Unsplash Access Key"
                          autoComplete="off"
                          className="w-full px-3 py-2 pr-9 text-xs bg-[var(--surface)] border border-[var(--ink)]/20 focus:border-[var(--accent)] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowUnsplashKey((v) => !v)}
                          aria-label={showUnsplashKey ? 'Hide Unsplash key' : 'Show Unsplash key'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[var(--ink)]/60 hover:text-[var(--ink)] cursor-pointer"
                        >
                          {showUnsplashKey ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateAssetSettings({ unsplashAccessKey: '' })}
                        aria-label="Clear Unsplash access key"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[var(--ink)]/20 bg-[var(--surface)] hover:border-[var(--ink)] cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear</span>
                      </button>
                    </div>
                    {assetSettings.unsplashEnabled && !assetSettings.unsplashAccessKey.trim() ? (
                      <p className="text-[11px] text-[var(--warning-ink)]">
                        Unsplash is enabled but has no key, so it will be skipped until you add one.
                      </p>
                    ) : (
                      <p className="text-[11px] text-[var(--ink)]/60">
                        Demo keys allow 50 requests/hour; egaku caches results and falls back to the
                        other enabled sources.
                      </p>
                    )}
                  </div>
                </div>

                {/* Keyless sources */}
                <div className="border border-[var(--ink)]/15 bg-[var(--surface)] p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold">Keyless sources</div>
                  <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <div className="text-[11px] font-semibold">Openverse</div>
                      <div className="text-[11px] text-[var(--ink)]/65">
                        Openly licensed images with attribution links.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      data-testid="asset-source-openverse-enabled"
                      checked={assetSettings.openverseEnabled}
                      onChange={(e) =>
                        updateAssetSettings({ openverseEnabled: e.target.checked })
                      }
                      className="w-4 h-4 accent-[var(--ink)] shrink-0"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <div className="text-[11px] font-semibold">Wikimedia Commons</div>
                      <div className="text-[11px] text-[var(--ink)]/65">
                        Public-domain and freely licensed media.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      data-testid="asset-source-wikimedia-enabled"
                      checked={assetSettings.wikimediaEnabled}
                      onChange={(e) =>
                        updateAssetSettings({ wikimediaEnabled: e.target.checked })
                      }
                      className="w-4 h-4 accent-[var(--ink)] shrink-0"
                    />
                  </label>
                </div>

                <p className="text-[11px] text-[var(--ink)]/60 leading-relaxed">
                  Image source keys stay in browser localStorage. Openverse, Wikimedia and Iconify
                  are called directly from your browser; Unsplash is called directly with your key;
                  Wallhaven searches go from your browser through r.jina.ai because Wallhaven does
                  not allow browser CORS. Check each asset&apos;s license before commercial use.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[var(--line)] bg-[var(--surface)] flex items-center justify-between gap-3 text-xs shrink-0">
          {activeTab === 'images' ? (
            <span className="text-[var(--muted)] min-w-0 truncate">
              Active:{' '}
              <span className="font-semibold text-[var(--ink)]">
                {describeActiveAssetSources(assetSettings).join(', ') || 'none'}
              </span>
            </span>
          ) : (
            <span className="text-[var(--muted)] min-w-0 truncate">
              <span className="font-semibold text-[var(--ink)]">{activePreset.name}</span> ·{' '}
              <span className="font-mono text-[11px]">{activeConfig.model || activePreset.defaultModel}</span>
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] cursor-pointer whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
