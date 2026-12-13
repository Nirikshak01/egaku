import fs from 'node:fs';
import path from 'node:path';
import {
  calculateTokenMetrics,
  compileSvgToOpenUI,
  DEMO_DESIGNS,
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
import { isLiveCliConfig, loadCliConfig, resolveEnvKeyForProvider, saveCliConfig, type EgakuCliConfig } from './config.js';
import { renderAstToHalfBlockLines } from './rasterizer.js';
import { bgRgb, BOLD, CLI_THEMES, DIM, fgRgb, RESET, THEME_ORDER, type CliThemeName } from './themes.js';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  text: string;
  badge?: string;
}

type LeftTab = 1 | 2 | 3;

const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

function stripAnsi(s: string): string {
  return s.replace(/\x1b\[[0-9;]*m/g, '');
}

function padRightVisible(str: string, width: number): string {
  const vis = stripAnsi(str).length;
  if (vis >= width) return str;
  return str + ' '.repeat(width - vis);
}

function truncateVisible(str: string, width: number): string {
  if (width <= 0) return '';
  if (stripAnsi(str).length <= width) return str;
  // Simple truncation for plain strings
  const plain = stripAnsi(str);
  return plain.slice(0, Math.max(0, width - 1)) + '…';
}

function wrapText(text: string, width: number): string[] {
  if (width <= 4) return [text.slice(0, width)];
  const out: string[] = [];
  for (const para of text.split('\n')) {
    if (para.length <= width) {
      out.push(para);
      continue;
    }
    let line = '';
    for (const word of para.split(' ')) {
      if ((line + (line ? ' ' : '') + word).length > width) {
        if (line) out.push(line);
        if (word.length > width) {
          for (let i = 0; i < word.length; i += width) {
            out.push(word.slice(i, i + width));
          }
          line = '';
        } else {
          line = word;
        }
      } else {
        line = line ? `${line} ${word}` : word;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

export async function startTui(initialTheme?: CliThemeName): Promise<void> {
  let config: EgakuCliConfig = loadCliConfig();
  if (initialTheme && CLI_THEMES[initialTheme]) {
    config.theme = initialTheme;
  }

  let activeTab: LeftTab = 1;
  let currentOui = DEMO_DESIGNS[0].oui;
  let isStreaming = false;
  let spinnerIdx = 0;
  let inputBuffer = '';
  let abortController: AbortController | null = null;
  let spinnerTimer: NodeJS.Timeout | null = null;
  let lastFetchedModels: string[] = config.cachedModels ?? [];

  const initialLive = isLiveCliConfig(config);
  const messages: ChatMessage[] = [
    {
      role: 'system',
      text: initialLive
        ? `Ready (${config.provider} • ${config.model || resolveProviderDefaults(config.provider).model}). Type a prompt or /help.`
        : 'Demo Mode active. Type a prompt to stream, /url <base> & /key <key> (or /provider ollama) to connect an LLM, or /help.',
    },
  ];

  const render = () => {
    const cols = Math.max(60, process.stdout.columns || 100);
    const rows = Math.max(18, process.stdout.rows || 30);
    const theme = CLI_THEMES[config.theme] || CLI_THEMES['tokyo-night'];

    const leftW = Math.floor(cols * 0.65);
    const rightW = cols - leftW - 1; // 1 col divider
    const contentH = rows - 2; // top bar + bottom status/input

    const ast = isStreaming ? parseOpenUIStream(currentOui) : parseOpenUI(currentOui);
    const svg = renderToSvg(ast);
    const metrics = calculateTokenMetrics(currentOui, svg);

    const bg = bgRgb(theme.bg);
    const panelBg = bgRgb(theme.panelBg);
    const fg = fgRgb(theme.fg);
    const muted = fgRgb(theme.muted);
    const border = fgRgb(theme.border);
    const accent = fgRgb(theme.accent);
    const accent2 = fgRgb(theme.accent2);
    const success = fgRgb(theme.success);
    const danger = fgRgb(theme.danger);

    const out: string[] = [];

    // Header Row
    const tab1 =
      activeTab === 1
        ? `${accent}${BOLD}[1] Live Vector Preview${RESET}${panelBg}`
        : `${muted}[1] Live Vector Preview${RESET}${panelBg}`;
    const tab2 =
      activeTab === 2
        ? `${accent}${BOLD}[2] OpenUI Lang Stream${RESET}${panelBg}`
        : `${muted}[2] OpenUI Lang Stream${RESET}${panelBg}`;
    const tab3 =
      activeTab === 3
        ? `${accent}${BOLD}[3] Raw SVG${RESET}${panelBg}`
        : `${muted}[3] Raw SVG${RESET}${panelBg}`;

    const leftHeader = `${panelBg} ${accent}${BOLD}描く EGAKU${RESET}${panelBg}  ${tab1} ${muted}│${RESET}${panelBg} ${tab2} ${muted}│${RESET}${panelBg} ${tab3}`;
    const modeLabel = isLiveCliConfig(config)
      ? `${config.provider} • ${config.model || resolveProviderDefaults(config.provider).model}`
      : 'DEMO MODE';
    const rightHeader = `${panelBg} ${accent2}${BOLD}CHAT${RESET}${panelBg} ${muted}• ${truncateVisible(modeLabel, Math.max(8, rightW - 14))}`;

    out.push(
      padRightVisible(leftHeader, leftW) +
        `${panelBg}${border}│${RESET}` +
        padRightVisible(rightHeader, rightW) +
        RESET,
    );

    // Prepare Left Pane Lines
    const leftLines: string[] = [];
    if (activeTab === 1) {
      const innerCols = Math.max(10, leftW - 4);
      const innerRows = Math.max(6, contentH - 2);
      const cw = Math.max(1, ast.canvas.width || 512);
      const ch = Math.max(1, ast.canvas.height || 512);
      const scale = Math.min(innerCols / cw, (innerRows * 2) / ch);
      const artCols = Math.max(4, Math.floor(cw * scale));
      const artRows = Math.max(4, Math.floor((ch * scale) / 2));
      const padLeft = Math.max(0, Math.floor((leftW - artCols) / 2));
      const padTop = Math.max(0, Math.floor((contentH - artRows) / 2));

      const rasterLines = renderAstToHalfBlockLines(ast, artCols, artRows, theme.bg);
      for (let r = 0; r < contentH; r++) {
        if (r >= padTop && r < padTop + rasterLines.length) {
          const artLine = rasterLines[r - padTop];
          const rightPad = Math.max(0, leftW - padLeft - artCols);
          leftLines.push(
            `${bg}${' '.repeat(padLeft)}${artLine}${bg}${' '.repeat(rightPad)}${RESET}`,
          );
        } else {
          leftLines.push(`${bg}${' '.repeat(leftW)}${RESET}`);
        }
      }
    } else {
      const codeLines = (activeTab === 2 ? currentOui : svg).split('\n');
      const start = Math.max(0, codeLines.length - contentH);
      for (let r = 0; r < contentH; r++) {
        const rawLine = codeLines[start + r];
        if (rawLine !== undefined) {
          const lineNum = `${muted}${String(start + r + 1).padStart(3, ' ')} ${RESET}${bg}`;
          const codeText = truncateVisible(rawLine, Math.max(4, leftW - 6));
          leftLines.push(padRightVisible(`${bg} ${lineNum}${fg}${codeText}`, leftW) + RESET);
        } else {
          leftLines.push(`${bg}${' '.repeat(leftW)}${RESET}`);
        }
      }
    }

    // Prepare Right Pane Lines (Chat + Input Box)
    const inputBoxH = 3;
    const badgeH = 2;
    const chatH = Math.max(4, contentH - inputBoxH - badgeH);
    const wrappedChat: string[] = [];

    for (const msg of messages) {
      const prefix =
        msg.role === 'user'
          ? `${accent}${BOLD}› ${RESET}${panelBg}${fg}`
          : msg.role === 'assistant'
            ? `${success}${BOLD}◈ ${RESET}${panelBg}${fg}`
            : `${muted}• `;
      const lines = wrapText(msg.text, Math.max(10, rightW - 4));
      lines.forEach((l, i) => {
        wrappedChat.push(`${panelBg} ${i === 0 ? prefix : '  ' + (msg.role === 'system' ? muted : fg)}${l}`);
      });
      if (msg.badge) {
        wrappedChat.push(`${panelBg}   ${accent2}${msg.badge}`);
      }
      wrappedChat.push(`${panelBg}`);
    }

    if (isStreaming) {
      const spin = SPINNER_FRAMES[spinnerIdx % SPINNER_FRAMES.length];
      wrappedChat.push(`${panelBg} ${accent}${spin} Streaming OpenUI Vector Lang...`);
    }

    const visibleChat = wrappedChat.slice(-chatH);
    const rightLines: string[] = [];

    for (let r = 0; r < chatH; r++) {
      const line = visibleChat[r] ?? `${panelBg}`;
      rightLines.push(padRightVisible(line, rightW) + RESET);
    }

    // Token-savings badge bar
    const tokenBadge = ` ${success}${metrics.openuiTokens} tok${muted} vs ${fg}${metrics.svgTokens} SVG tok ${muted}• ${accent}-${metrics.savingsPercent}%`;
    rightLines.push(`${panelBg}${border}${'─'.repeat(rightW)}${RESET}`);
    rightLines.push(padRightVisible(`${panelBg}${tokenBadge}`, rightW) + RESET);

    // Input box
    rightLines.push(`${panelBg}${border}${'─'.repeat(rightW)}${RESET}`);
    const maxInputShow = Math.max(6, rightW - 5);
    const shownInput =
      inputBuffer.length > maxInputShow ? '…' + inputBuffer.slice(-(maxInputShow - 1)) : inputBuffer;
    rightLines.push(
      padRightVisible(`${panelBg} ${accent}${BOLD}>${RESET}${panelBg} ${fg}${shownInput}${accent}█`, rightW) + RESET,
    );
    rightLines.push(`${panelBg} ${muted}Tab:View  Ctrl+T:${theme.name}  /help`);

    // Combine Left + Right
    for (let r = 0; r < contentH; r++) {
      const l = leftLines[r] ?? `${bg}${' '.repeat(leftW)}${RESET}`;
      const rr = rightLines[r] ?? `${panelBg}${' '.repeat(rightW)}${RESET}`;
      out.push(`${l}${panelBg}${border}│${RESET}${rr}`);
    }

    // Footer bar
    const footerLeft = `${panelBg} ${muted}Canvas: ${ast.canvas.width}x${ast.canvas.height}  Nodes: ${ast.nodes.length}  Theme: ${accent}${theme.label}`;
    const footerRight = `${panelBg}${muted}Ctrl+C: Exit `;
    const gap = Math.max(0, cols - stripAnsi(footerLeft).length - stripAnsi(footerRight).length);
    out.push(footerLeft + `${panelBg}${' '.repeat(gap)}` + footerRight + RESET);

    process.stdout.write('\x1b[H' + out.join('\n'));
  };

  const runPrompt = async (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    if (trimmed.startsWith('/')) {
      const parts = trimmed.split(/\s+/);
      const cmd = parts[0].toLowerCase();
      const arg = trimmed.slice(cmd.length).trim();

      switch (cmd) {
        case '/help': {
          messages.push({
            role: 'system',
            text: '/url <base_url> | /key <key|clear> | /provider <openui|custom|openai|openrouter|gemini|groq|ollama> | /fetch [filter] | /models [filter] | /model <id|#> | /theme <name> | /import <svg> | /export <svg> | /clear',
          });
          return;
        }
        case '/url': {
          if (!arg) {
            const curr = normalizeBaseUrl(config.baseUrl, config.provider);
            messages.push({ role: 'system', text: `Current Base URL: ${curr}. Usage: /url <base_url>` });
            return;
          }
          const normalized = normalizeBaseUrl(arg, config.provider);
          config = saveCliConfig({ baseUrl: normalized });
          messages.push({ role: 'system', text: `Base URL saved: ${normalized}` });
          return;
        }
        case '/key': {
          if (!arg) {
            messages.push({ role: 'system', text: 'Usage: /key <api_key> (or /key clear)' });
            return;
          }
          const nextKey = arg.toLowerCase() === 'clear' ? '' : arg;
          config = saveCliConfig({ apiKey: nextKey });
          messages.push({
            role: 'system',
            text: nextKey ? 'API key saved to ~/.config/egaku/config.json' : 'API key cleared.',
          });
          return;
        }
        case '/provider': {
          const p = arg as ProviderName;
          if (!PROVIDER_PRESETS[p]) {
            messages.push({
              role: 'system',
              text: `Providers: ${Object.keys(PROVIDER_PRESETS).join(', ')}`,
            });
            return;
          }
          const defs = resolveProviderDefaults(p);
          const envKey = resolveEnvKeyForProvider(p);
          const nextKey = config.apiKey || envKey;
          config = saveCliConfig({
            provider: p,
            baseUrl: p === 'custom' ? config.baseUrl || defs.baseUrl : defs.baseUrl,
            model: defs.model,
            apiKey: nextKey,
          });
          messages.push({
            role: 'system',
            text: `Provider set to ${p} (${config.baseUrl} • ${defs.model})${!config.apiKey && envKey ? ' • key loaded from env' : ''}`,
          });
          return;
        }
        case '/fetch':
        case '/models': {
          const filter = arg.toLowerCase();
          const base = normalizeBaseUrl(config.baseUrl, config.provider);
          messages.push({ role: 'system', text: `Fetching models from ${base}/models...` });
          render();

          const res = await fetchAvailableModels({
            provider: config.provider,
            baseUrl: base,
            apiKey: config.apiKey,
          });

          if (!res.ok) {
            messages.push({
              role: 'system',
              text: `Fetch failed (${res.latencyMs}ms): ${res.error}`,
            });
            return;
          }

          config = saveCliConfig({ cachedModels: res.models });
          const filtered = filter
            ? res.models.filter((m) => m.toLowerCase().includes(filter))
            : res.models;
          lastFetchedModels = filtered.slice(0, 20);

          if (lastFetchedModels.length === 0) {
            messages.push({
              role: 'system',
              text: `${res.models.length} models loaded (${res.latencyMs}ms), 0 matched "${arg}".`,
            });
            return;
          }

          const numbered = lastFetchedModels.map((m, idx) => `${idx + 1}. ${m}`).join('\n');
          const more = filtered.length > 20 ? `\n...and ${filtered.length - 20} more (refine with /models <query>)` : '';
          messages.push({
            role: 'assistant',
            text: `${numbered}${more}\nUse /model <number_or_id>`,
            badge: `${res.models.length} models • ${res.latencyMs}ms`,
          });
          return;
        }
        case '/model': {
          if (!arg) {
            const currModel = config.model || resolveProviderDefaults(config.provider).model;
            messages.push({ role: 'system', text: `Active model: ${currModel}. Usage: /model <id_or_number>` });
            return;
          }
          const idxNum = Number(arg);
          let chosen = arg;
          if (Number.isInteger(idxNum) && idxNum >= 1 && idxNum <= lastFetchedModels.length) {
            chosen = lastFetchedModels[idxNum - 1];
          }
          config = saveCliConfig({ model: chosen });
          messages.push({ role: 'system', text: `Model set to ${chosen}` });
          return;
        }
        case '/theme': {
          const t = arg as CliThemeName;
          if (!CLI_THEMES[t]) {
            messages.push({ role: 'system', text: `Themes: ${THEME_ORDER.join(', ')}` });
            return;
          }
          config = saveCliConfig({ theme: t });
          messages.push({ role: 'system', text: `Theme switched to ${t}` });
          return;
        }
        case '/import': {
          if (!arg) {
            messages.push({ role: 'system', text: 'Usage: /import <path/to/file.svg>' });
            return;
          }
          try {
            const resolved = path.resolve(arg);
            const rawSvg = fs.readFileSync(resolved, 'utf8');
            currentOui = compileSvgToOpenUI(rawSvg);
            const metrics = calculateTokenMetrics(currentOui, rawSvg);
            messages.push({
              role: 'assistant',
              text: `Reverse-compiled ${path.basename(resolved)}`,
              badge: `${metrics.openuiTokens} tok vs ${metrics.svgTokens} SVG tok • -${metrics.savingsPercent}%`,
            });
          } catch (err) {
            messages.push({
              role: 'system',
              text: `Import failed: ${err instanceof Error ? err.message : String(err)}`,
            });
          }
          return;
        }
        case '/export': {
          const outName = arg || 'egaku-output.svg';
          try {
            const resolved = path.resolve(outName);
            const svg = renderToSvg(parseOpenUI(currentOui));
            fs.writeFileSync(resolved, svg + '\n', 'utf8');
            messages.push({ role: 'system', text: `Exported ${resolved}` });
          } catch (err) {
            messages.push({
              role: 'system',
              text: `Export failed: ${err instanceof Error ? err.message : String(err)}`,
            });
          }
          return;
        }
        case '/clear': {
          currentOui = 'canvas 512 512';
          messages.length = 0;
          messages.push({ role: 'system', text: 'Canvas & chat cleared.' });
          return;
        }
        default: {
          messages.push({ role: 'system', text: `Unknown command: ${cmd}. Try /help.` });
          return;
        }
      }
    }

    // Generation request
    if (isStreaming && abortController) {
      abortController.abort();
    }

    messages.push({ role: 'user', text: trimmed });
    isStreaming = true;
    abortController = new AbortController();
    const existing = currentOui;
    currentOui = 'canvas 512 512';

    spinnerTimer = setInterval(() => {
      spinnerIdx++;
      render();
    }, 90);

    try {
      const onChunk = (acc: string) => {
        currentOui = acc;
        render();
      };

      const live = isLiveCliConfig(config);
      const finalOui = live
        ? await streamOpenUIGeneration({
            prompt: trimmed,
            existingOui: existing,
            config,
            signal: abortController.signal,
            onChunk,
          })
        : await streamDemoGeneration(trimmed, onChunk, { signal: abortController.signal });

      currentOui = finalOui;
      const metrics = calculateTokenMetrics(finalOui);
      messages.push({
        role: 'assistant',
        text: live
          ? `Generated via ${config.model || resolveProviderDefaults(config.provider).model}.`
          : 'Streamed Demo vector scene.',
        badge: `${metrics.openuiTokens} tok vs ${metrics.svgTokens} SVG tok • -${metrics.savingsPercent}%`,
      });
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        messages.push({
          role: 'system',
          text: `Error: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
    } finally {
      isStreaming = false;
      if (spinnerTimer) {
        clearInterval(spinnerTimer);
        spinnerTimer = null;
      }
      render();
    }
  };

  // Enter alternate screen & raw mode
  process.stdout.write('\x1b[?1049h\x1b[?25l\x1b[2J');
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
  }
  process.stdin.resume();
  process.stdin.setEncoding('utf8');

  const cleanup = () => {
    if (spinnerTimer) clearInterval(spinnerTimer);
    if (abortController) abortController.abort();
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(false);
    }
    process.stdout.write('\x1b[?25h\x1b[?1049l' + RESET);
  };

  process.on('SIGWINCH', render);

  return new Promise<void>((resolve) => {
    const exit = () => {
      cleanup();
      process.stdin.removeListener('data', onData);
      process.removeListener('SIGWINCH', render);
      resolve();
    };

    const onData = (chunk: string) => {
      // Ctrl+C
      if (chunk === '\x03') {
        exit();
        return;
      }
      // Ctrl+T -> cycle theme
      if (chunk === '\x14') {
        const idx = THEME_ORDER.indexOf(config.theme);
        const nextTheme = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
        config = saveCliConfig({ theme: nextTheme });
        render();
        return;
      }
      // Tab -> cycle left view tab
      if (chunk === '\t') {
        activeTab = activeTab === 1 ? 2 : activeTab === 2 ? 3 : 1;
        render();
        return;
      }
      // Alt+1 / Alt+2 / Alt+3
      if (chunk === '\x1b1') {
        activeTab = 1;
        render();
        return;
      }
      if (chunk === '\x1b2') {
        activeTab = 2;
        render();
        return;
      }
      if (chunk === '\x1b3') {
        activeTab = 3;
        render();
        return;
      }
      // Enter
      if (chunk === '\r' || chunk === '\n') {
        const toSend = inputBuffer;
        inputBuffer = '';
        render();
        void runPrompt(toSend).then(render);
        return;
      }
      // Backspace
      if (chunk === '\x7f' || chunk === '\b') {
        if (inputBuffer.length > 0) {
          inputBuffer = inputBuffer.slice(0, -1);
          render();
        }
        return;
      }
      // Ignore other escape sequences
      if (chunk.startsWith('\x1b')) {
        return;
      }
      // Printable characters
      inputBuffer += chunk.replace(/[\r\n\t]/g, '');
      render();
    };

    process.stdin.on('data', onData);
    render();
  });
}
