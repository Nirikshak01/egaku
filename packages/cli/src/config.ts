import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PROVIDER_PRESETS, type ProviderName } from '@egaku/core';
import type { CliThemeName } from './themes.js';

export interface EgakuCliConfig {
  provider: ProviderName;
  apiKey: string;
  baseUrl?: string;
  model?: string;
  cachedModels?: string[];
  theme: CliThemeName;
}

export function isLiveCliConfig(cfg: EgakuCliConfig): boolean {
  const preset = PROVIDER_PRESETS[cfg.provider] ?? PROVIDER_PRESETS.openui;
  return Boolean(cfg.apiKey?.trim() || (!preset.requiresKey && cfg.baseUrl?.trim()));
}

export function resolveEnvKeyForProvider(provider: ProviderName): string {
  switch (provider) {
    case 'openui':
      return process.env.EGAKU_API_KEY || process.env.THESYS_API_KEY || '';
    case 'openrouter':
      return process.env.EGAKU_API_KEY || process.env.OPENROUTER_API_KEY || '';
    case 'gemini':
      return process.env.EGAKU_API_KEY || process.env.GEMINI_API_KEY || '';
    case 'openai':
      return process.env.EGAKU_API_KEY || process.env.OPENAI_API_KEY || '';
    default:
      return (
        process.env.EGAKU_API_KEY ||
        process.env.THESYS_API_KEY ||
        process.env.OPENAI_API_KEY ||
        process.env.OPENROUTER_API_KEY ||
        process.env.GEMINI_API_KEY ||
        ''
      );
  }
}

export function getConfigPath(): string {
  return path.join(os.homedir(), '.config', 'egaku', 'config.json');
}

export function loadCliConfig(): EgakuCliConfig {
  const configPath = getConfigPath();
  let fileConfig: Partial<EgakuCliConfig> = {};

  try {
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf8');
      fileConfig = JSON.parse(raw) as Partial<EgakuCliConfig>;
    }
  } catch {
    // Ignore malformed config file
  }

  let inferredProvider: ProviderName = fileConfig.provider ?? 'openui';
  if (!fileConfig.provider) {
    if (process.env.THESYS_API_KEY || process.env.EGAKU_API_KEY) inferredProvider = 'openui';
    else if (process.env.OPENAI_API_KEY) inferredProvider = 'openai';
    else if (process.env.OPENROUTER_API_KEY) inferredProvider = 'openrouter';
    else if (process.env.GEMINI_API_KEY) inferredProvider = 'gemini';
  }

  const envKey =
    resolveEnvKeyForProvider(inferredProvider) ||
    process.env.EGAKU_API_KEY ||
    process.env.THESYS_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.OPENROUTER_API_KEY ||
    process.env.GEMINI_API_KEY ||
    '';

  return {
    provider: inferredProvider,
    apiKey: fileConfig.apiKey || envKey,
    baseUrl: fileConfig.baseUrl,
    model: fileConfig.model,
    cachedModels: Array.isArray(fileConfig.cachedModels) ? fileConfig.cachedModels : undefined,
    theme: fileConfig.theme ?? 'tokyo-night',
  };
}

export function saveCliConfig(partial: Partial<EgakuCliConfig>): EgakuCliConfig {
  const current = loadCliConfig();
  const next: EgakuCliConfig = {
    ...current,
    ...partial,
  };
  const configPath = getConfigPath();
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(next, null, 2) + '\n', 'utf8');
  return next;
}
