import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import {
  calculateTokenMetrics,
  compileSvgToOpenUI,
  fetchAvailableModels,
  normalizeBaseUrl,
  parseOpenUI,
  parseOpenUIStream,
  PROVIDER_PRESETS,
  renderToSvg,
  resolveProviderDefaults,
  streamDemoGeneration,
  streamOpenUIGeneration,
  type ProviderName,
} from '@egaku/core';
import { getConfigPath, isLiveCliConfig, loadCliConfig, resolveEnvKeyForProvider, saveCliConfig } from './config.js';
import { CLI_THEMES, fgRgb, BOLD, RESET, THEME_ORDER, type CliThemeName } from './themes.js';
import { startTui } from './tui.js';

const VERSION = '0.1.0';

function printHelp(): void {
  console.log(`
${BOLD}描く EGAKU${RESET} v${VERSION} — Generative Vector Graphics Engine & Bidirectional Compiler

${BOLD}USAGE:${RESET}
  egaku                                   Launch interactive split-pane TUI workspace
  egaku gen "<prompt>" [options]          Generate vector graphic from prompt
  egaku compile <input.svg> [-o out.oui]  Reverse-compile SVG to OpenUI Vector Lang
  egaku render <input.oui> [-o out.svg]   Compile OpenUI Vector Lang to standalone SVG
  egaku config                            Configure API key, base URL, provider & model
  egaku models [filter]                   Fetch and list models from configured endpoint

${BOLD}OPTIONS (gen):${RESET}
  -o, --output <file.svg>                 Output SVG file path (default: egaku-out.svg)
  --oui <file.oui>                        Also save OpenUI Vector Lang source
  --theme <name>                          CLI theme (${THEME_ORDER.join(', ')})

${BOLD}EXAMPLES:${RESET}
  egaku gen "Minimalist Japanese Torii emblem" -o torii.svg --oui torii.oui
  egaku compile logo.svg -o logo.oui
  egaku render torii.oui -o torii.svg
  egaku models flash
`);
}

function printTokenTable(label: string, oui: string, svg: string, themeName: CliThemeName = 'tokyo-night'): void {
  const m = calculateTokenMetrics(oui, svg);
  const t = CLI_THEMES[themeName] || CLI_THEMES['tokyo-night'];
  const accent = fgRgb(t.accent);
  const success = fgRgb(t.success);
  const muted = fgRgb(t.muted);

  console.log('');
  console.log(`${accent}${BOLD}┌─────────────────────────────────────────────────────────┐${RESET}`);
  console.log(`${accent}${BOLD}│${RESET} ${BOLD}${label.padEnd(55)}${RESET} ${accent}${BOLD}│${RESET}`);
  console.log(`${accent}${BOLD}├──────────────────────┬───────────────┬──────────────────┤${RESET}`);
  console.log(`${accent}${BOLD}│${RESET} Format               ${accent}${BOLD}│${RESET} Tokens (est.) ${accent}${BOLD}│${RESET} Chars / Lines    ${accent}${BOLD}│${RESET}`);
  console.log(`${accent}${BOLD}├──────────────────────┼───────────────┼──────────────────┤${RESET}`);
  console.log(
    `${accent}${BOLD}│${RESET} OpenUI Vector (*.oui)${accent}${BOLD}│${RESET} ${success}${String(m.openuiTokens).padEnd(13)}${RESET} ${accent}${BOLD}│${RESET} ${`${m.openuiChars}c / ${m.openuiLines}L`.padEnd(16)} ${accent}${BOLD}│${RESET}`,
  );
  console.log(
    `${accent}${BOLD}│${RESET} Standalone SVG       ${accent}${BOLD}│${RESET} ${String(m.svgTokens).padEnd(13)} ${accent}${BOLD}│${RESET} ${`${m.svgChars}c / ${m.svgLines}L`.padEnd(16)} ${accent}${BOLD}│${RESET}`,
  );
  console.log(`${accent}${BOLD}├──────────────────────┴───────────────┴──────────────────┤${RESET}`);
  console.log(
    `${accent}${BOLD}│${RESET} ${success}${BOLD}Token Savings: -${m.savingsPercent}% (${m.savedTokens} tokens saved, ${m.compressionRatio}x)${RESET}`.padEnd(
      76,
    ) + `${accent}${BOLD}│${RESET}`,
  );
  console.log(`${accent}${BOLD}└─────────────────────────────────────────────────────────┘${RESET}`);
  console.log(`${muted}Tip: Use \`egaku\` for live interactive split-pane preview.${RESET}\n`);
}

async function cmdGen(args: string[]): Promise<void> {
  let prompt = '';
  let outSvg = 'egaku-out.svg';
  let outOui: string | undefined;
  let themeName: CliThemeName | undefined;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o' || a === '--output') {
      outSvg = args[++i] || outSvg;
    } else if (a === '--oui') {
      outOui = args[++i];
    } else if (a === '--theme') {
      themeName = args[++i] as CliThemeName;
    } else if (!a.startsWith('-') && !prompt) {
      prompt = a;
    }
  }

  if (!prompt) {
    console.error('Error: Please provide a prompt. Example: egaku gen "Geometric fox origami mark"');
    process.exit(1);
  }

  const config = loadCliConfig();
  const activeTheme = themeName && CLI_THEMES[themeName] ? themeName : config.theme;
  const t = CLI_THEMES[activeTheme];
  const accent = fgRgb(t.accent);
  const muted = fgRgb(t.muted);

  const live = isLiveCliConfig(config);
  console.log(`${accent}${BOLD}描く EGAKU${RESET} ${muted}Generating: "${prompt}" (${live ? `${config.provider}/${config.model || resolveProviderDefaults(config.provider).model}` : 'Demo Mode'})${RESET}`);

  let lastLineCount = 0;
  const onChunk = (acc: string) => {
    const ast = parseOpenUIStream(acc);
    if (ast.lineCount > lastLineCount) {
      lastLineCount = ast.lineCount;
      process.stdout.write(`\r${muted}Streaming primitives... ${ast.lineCount} lines${RESET}`);
    }
  };

  const finalOui = live
    ? await streamOpenUIGeneration({ prompt, config, onChunk })
    : await streamDemoGeneration(prompt, onChunk);

  process.stdout.write('\n');

  const svg = renderToSvg(parseOpenUI(finalOui));
  fs.writeFileSync(path.resolve(outSvg), svg + '\n', 'utf8');
  console.log(`Saved SVG -> ${path.resolve(outSvg)}`);

  if (outOui) {
    fs.writeFileSync(path.resolve(outOui), finalOui + '\n', 'utf8');
    console.log(`Saved OUI -> ${path.resolve(outOui)}`);
  }

  printTokenTable('Token Benchmark', finalOui, svg, activeTheme);
}

function cmdCompile(args: string[]): void {
  let inputFile = '';
  let outOui: string | undefined;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o' || a === '--output') {
      outOui = args[++i];
    } else if (!a.startsWith('-') && !inputFile) {
      inputFile = a;
    }
  }

  if (!inputFile) {
    console.error('Error: Usage: egaku compile <input.svg> [-o output.oui]');
    process.exit(1);
  }

  const rawSvg = fs.readFileSync(path.resolve(inputFile), 'utf8');
  const oui = compileSvgToOpenUI(rawSvg);

  if (outOui) {
    fs.writeFileSync(path.resolve(outOui), oui + '\n', 'utf8');
    console.log(`Compiled ${inputFile} -> ${path.resolve(outOui)}`);
  } else {
    console.log(oui);
  }

  const config = loadCliConfig();
  printTokenTable(`Reverse Compile: ${path.basename(inputFile)}`, oui, rawSvg, config.theme);
}

function cmdRender(args: string[]): void {
  let inputFile = '';
  let outSvg: string | undefined;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o' || a === '--output') {
      outSvg = args[++i];
    } else if (!a.startsWith('-') && !inputFile) {
      inputFile = a;
    }
  }

  if (!inputFile) {
    console.error('Error: Usage: egaku render <input.oui> [-o output.svg]');
    process.exit(1);
  }

  const rawOui = fs.readFileSync(path.resolve(inputFile), 'utf8');
  const svg = renderToSvg(parseOpenUI(rawOui));

  if (outSvg) {
    fs.writeFileSync(path.resolve(outSvg), svg + '\n', 'utf8');
    console.log(`Rendered ${inputFile} -> ${path.resolve(outSvg)}`);
  } else {
    console.log(svg);
  }
}

async function cmdModels(args: string[]): Promise<void> {
  const filter = args.join(' ').trim().toLowerCase();
  const config = loadCliConfig();
  const baseUrl = normalizeBaseUrl(config.baseUrl, config.provider);
  console.log(`Fetching models from ${baseUrl}/models (${config.provider})...`);

  const res = await fetchAvailableModels({
    provider: config.provider,
    baseUrl,
    apiKey: config.apiKey,
  });

  if (!res.ok) {
    console.error(`Failed to fetch models (${res.latencyMs}ms): ${res.error}`);
    process.exit(1);
  }

  saveCliConfig({ cachedModels: res.models });
  const matched = filter ? res.models.filter((m) => m.toLowerCase().includes(filter)) : res.models;

  console.log(`\nLoaded ${res.models.length} models in ${res.latencyMs}ms${filter ? ` (${matched.length} matching "${filter}")` : ''}:\n`);
  matched.forEach((m, idx) => {
    const active = m === config.model ? ' *' : '';
    console.log(`  ${String(idx + 1).padStart(3, ' ')}. ${m}${active}`);
  });
  console.log('');
}

async function cmdConfig(): Promise<void> {
  const current = loadCliConfig();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  try {
    console.log(`\n${BOLD}Egaku Configuration${RESET} (${getConfigPath()})\n`);
    const validProviders = Object.keys(PROVIDER_PRESETS).join('|');
    const providerIn = (
      await rl.question(`Provider (${validProviders}) [${current.provider}]: `)
    ).trim() as ProviderName;
    const provider: ProviderName = PROVIDER_PRESETS[providerIn] ? providerIn : current.provider;
    const defs = resolveProviderDefaults(provider);

    const suggestedBase =
      provider === 'custom'
        ? current.baseUrl || defs.baseUrl
        : provider !== current.provider
          ? defs.baseUrl
          : current.baseUrl || defs.baseUrl;
    const baseUrlIn = (await rl.question(`Base URL [${suggestedBase}]: `)).trim();
    const baseUrl = normalizeBaseUrl(baseUrlIn || suggestedBase, provider);

    const envFallbackKey = resolveEnvKeyForProvider(provider);
    const defaultKey = current.apiKey || envFallbackKey;
    const apiKeyPrompt = `API Key [${defaultKey ? '****' + defaultKey.slice(-4) : 'none'}] (type "clear" to remove): `;
    const apiKeyIn = (await rl.question(apiKeyPrompt)).trim();
    const apiKey = apiKeyIn.toLowerCase() === 'clear' ? '' : apiKeyIn || defaultKey;

    let cachedModels = current.cachedModels ?? [];
    let selectedModel = current.model || defs.model;

    const doFetch = (await rl.question(`Fetch models live from ${baseUrl}/models? [Y/n]: `)).trim().toLowerCase();
    if (doFetch === '' || doFetch === 'y' || doFetch === 'yes') {
      process.stdout.write('Fetching models... ');
      const res = await fetchAvailableModels({ provider, baseUrl, apiKey });
      if (res.ok) {
        cachedModels = res.models;
        console.log(`${res.models.length} models loaded (${res.latencyMs}ms)\n`);

        let displayModels = res.models;
        if (res.models.length > 20) {
          const searchIn = (
            await rl.question(`Filter ${res.models.length} models (or press Enter to view top 25): `)
          ).trim().toLowerCase();
          displayModels = searchIn
            ? res.models.filter((m) => m.toLowerCase().includes(searchIn))
            : res.models.slice(0, 25);
        }

        displayModels.forEach((m, idx) => {
          console.log(`  ${String(idx + 1).padStart(3, ' ')}. ${m}`);
        });
        console.log('');

        const choice = (await rl.question(`Select model # or type model ID [${selectedModel}]: `)).trim();
        if (choice) {
          const num = Number(choice);
          if (Number.isInteger(num) && num >= 1 && num <= displayModels.length) {
            selectedModel = displayModels[num - 1];
          } else {
            selectedModel = choice;
          }
        }
      } else {
        console.log(`Failed: ${res.error}\n`);
        const manual = (await rl.question(`Model [${selectedModel}]: `)).trim();
        if (manual) selectedModel = manual;
      }
    } else {
      const manual = (await rl.question(`Model [${selectedModel}]: `)).trim();
      if (manual) selectedModel = manual;
    }

    const themeIn = (
      await rl.question(`Default Theme (${THEME_ORDER.join('|')}) [${current.theme}]: `)
    ).trim() as CliThemeName;

    const saved = saveCliConfig({
      provider,
      apiKey,
      baseUrl,
      model: selectedModel,
      cachedModels,
      theme: CLI_THEMES[themeIn] ? themeIn : current.theme,
    });

    console.log(`\nSaved configuration: ${saved.provider} • ${saved.model} (${saved.baseUrl}) • theme ${saved.theme}\n`);
  } finally {
    rl.close();
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd) {
    await startTui();
    return;
  }

  if (cmd === '--help' || cmd === '-h' || cmd === 'help') {
    printHelp();
    return;
  }

  if (cmd === '--version' || cmd === '-v') {
    console.log(`egaku v${VERSION}`);
    return;
  }

  switch (cmd) {
    case 'gen':
      await cmdGen(args.slice(1));
      break;
    case 'compile':
      cmdCompile(args.slice(1));
      break;
    case 'render':
      cmdRender(args.slice(1));
      break;
    case 'config':
      await cmdConfig();
      break;
    case 'models':
      await cmdModels(args.slice(1));
      break;
    default:
      console.error(`Unknown command: ${cmd}`);
      printHelp();
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
