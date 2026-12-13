import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateTokenMetrics,
  compileSvgToOpenUI,
  deleteSelectedLine,
  DEMO_DESIGNS,
  duplicateLayerBlock,
  extractLayerBlocks,
  findNodeByLineIndex,
  parseOpenUI,
  parseOpenUIStream,
  PROVIDER_PRESETS,
  renderToSvg,
  resolveProviderDefaults,
  streamDemoGeneration,
  streamOpenUIGeneration,
  updateLineTokens,
  type AspectPreset,
  type AssetRegistry,
  type DesignMode,
  type LLMConfig,
  type SceneNode,
} from '@egaku/core';
import { ArtboardStage, type InsertBlockKind } from './components/ArtboardStage';
import { LeftChatPanel, type WebChatMessage } from './components/LeftChatPanel';
import { SettingsModal } from './components/SettingsModal';
import { XRayDrawer } from './components/XRayDrawer';
import { fetchIconifySvgInner, resolveStockImageUrl } from './utils/openAssets';

type WebTheme = 'editorial-light' | 'nothing-dark' | 'tokyo-night';

const THEMES: { id: WebTheme; label: string }[] = [
  { id: 'editorial-light', label: 'Light' },
  { id: 'nothing-dark', label: 'Nothing' },
  { id: 'tokyo-night', label: 'Tokyo' },
];

function loadSavedConfig(): LLMConfig {
  try {
    const raw = localStorage.getItem('egaku:llmConfig');
    if (raw) return JSON.parse(raw) as LLMConfig;
  } catch {
    // ignore
  }
  const defs = resolveProviderDefaults('openui');
  return { provider: 'openui', apiKey: '', baseUrl: defs.baseUrl, model: defs.model };
}

function loadSavedTheme(): WebTheme {
  try {
    const raw = localStorage.getItem('egaku:theme') as WebTheme | null;
    if (raw && THEMES.some((t) => t.id === raw)) return raw;
  } catch {
    // ignore
  }
  return 'editorial-light';
}

function readFileAsDataUrl(file: File): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => resolve({ dataUrl, width: img.naturalWidth || 320, height: img.naturalHeight || 320 });
      img.onerror = () => resolve({ dataUrl, width: 320, height: 320 });
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function App() {
  const [theme, setTheme] = useState<WebTheme>(loadSavedTheme);
  const [config, setConfig] = useState<LLMConfig>(loadSavedConfig);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>('auto');
  const [designMode, setDesignMode] = useState<DesignMode>('auto');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [ouiString, setOuiString] = useState<string>(DEMO_DESIGNS[0].oui);
  const [assets, setAssets] = useState<AssetRegistry>({});
  const assetCounterRef = useRef(1);

  const [past, setPast] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);

  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [lockedLines, setLockedLines] = useState<Set<number>>(new Set());

  const [hasUserScene, setHasUserScene] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const [messages, setMessages] = useState<WebChatMessage[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('egaku:theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const commitOui = useCallback(
    (next: string, pushHistory = true) => {
      if (pushHistory && next !== ouiString) {
        setPast((p) => [...p.slice(-39), ouiString]);
        setFuture([]);
      }
      setOuiString(next);
      setHasUserScene(true);
    },
    [ouiString],
  );

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const prev = p[p.length - 1];
      setFuture((f) => [ouiString, ...f.slice(0, 39)]);
      setOuiString(prev);
      setSelectedLine(null);
      return p.slice(0, -1);
    });
  }, [ouiString]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-39), ouiString]);
      setOuiString(next);
      setSelectedLine(null);
      return f.slice(1);
    });
  }, [ouiString]);

  const ast = useMemo(
    () => (isStreaming ? parseOpenUIStream(ouiString) : parseOpenUI(ouiString)),
    [ouiString, isStreaming],
  );
  const interactiveSvgString = useMemo(
    () => renderToSvg(ast, { assets, interactive: !isStreaming }),
    [ast, assets, isStreaming],
  );
  const exportSvgString = useMemo(
    () => renderToSvg(ast, { assets, interactive: false }),
    [ast, assets],
  );
  const metrics = useMemo(() => calculateTokenMetrics(ouiString, exportSvgString), [ouiString, exportSvgString]);

  const selectedNode = useMemo(
    () => (selectedLine !== null ? findNodeByLineIndex(ast.nodes, selectedLine) : null),
    [ast.nodes, selectedLine],
  );

  // Auto-resolve `stock:<keywords>` images and `prefix:name` Iconify icons into assets cache
  const resolvingRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const collectExternal = (nodes: SceneNode[]) => {
      for (const n of nodes) {
        if (n.kind === 'image' && n.src.startsWith('stock:')) {
          const key = n.src;
          if (!assets[key] && !resolvingRef.current.has(key)) {
            resolvingRef.current.add(key);
            void resolveStockImageUrl(key.slice(6)).then((url) => {
              setAssets((prev) => ({ ...prev, [key]: url }));
            });
          }
        } else if (n.kind === 'icon' && n.iconName.includes(':')) {
          const key = `icon:${n.iconName}`;
          if (!assets[key] && !resolvingRef.current.has(key)) {
            resolvingRef.current.add(key);
            void fetchIconifySvgInner(n.iconName).then((inner) => {
              if (inner) setAssets((prev) => ({ ...prev, [key]: inner }));
            });
          }
        } else if (n.kind === 'group' || n.kind === 'mirror_x') {
          collectExternal(n.children);
        }
      }
    };
    collectExternal(ast.nodes);
  }, [ast.nodes, assets]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedLine === null) return;
    const blocks = extractLayerBlocks(ouiString);
    const containerBlk = blocks.find(
      (b) => b.lineStart === selectedLine && (b.kind === 'group' || b.kind === 'mirror_x'),
    );
    const start = containerBlk ? containerBlk.lineStart : selectedLine;
    const end = containerBlk ? containerBlk.lineEnd : selectedLine;
    const { nextOui, newLineIndex } = duplicateLayerBlock(ouiString, start, end);
    commitOui(nextOui, true);
    setSelectedLine(newLineIndex);
  }, [ouiString, selectedLine, commitOui]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedLine === null) return;
    const nextOui = deleteSelectedLine(ouiString, selectedLine);
    commitOui(nextOui, true);
    setSelectedLine(null);
  }, [ouiString, selectedLine, commitOui]);

  // Global Keyboard Shortcuts (Undo, Redo, Duplicate, Delete)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isEditingField) return;

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedLine !== null) {
          e.preventDefault();
          handleDeleteSelected();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDuplicateSelected, handleDeleteSelected, selectedLine]);

  const handleSaveConfig = (next: LLMConfig) => {
    setConfig(next);
    try {
      localStorage.setItem('egaku:llmConfig', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const provider = config.provider ?? 'openui';
  const preset = PROVIDER_PRESETS[provider] ?? PROVIDER_PRESETS.openui;
  const isLiveMode = Boolean(
    config.apiKey?.trim() || (!preset.requiresKey && config.baseUrl?.trim()),
  );
  const activeModel = config.model?.trim() || resolveProviderDefaults(provider).model;

  const handleNewCanvas = () => {
    if (isStreaming && abortRef.current) abortRef.current.abort();
    setMessages([]);
    setPast([]);
    setFuture([]);
    setSelectedLine(null);
    setLockedLines(new Set());
    setHasUserScene(false);
    const newCanvas =
      designMode === 'poster'
        ? 'canvas 800 1120 #F4EFE6'
        : designMode === 'banner'
          ? 'canvas 1280 720 #111111'
          : 'canvas 512 512 #FAFAFA';
    setOuiString(newCanvas);
  };

  const handleInsertBlock = (kind: InsertBlockKind) => {
    const cx = Math.round(ast.canvas.width / 2);
    const cy = Math.round(ast.canvas.height / 2);
    let line = '';
    if (kind === 'text') {
      line = `text ${cx} ${cy} "EDITABLE HEADLINE" font=display size=48 weight=700 fill=#111111 anchor=middle valign=middle`;
    } else if (kind === 'rect') {
      line = `rect ${cx - 100} ${cy - 60} 200 120 rx=12 fill=#D97757`;
    } else if (kind === 'circle') {
      line = `circle ${cx} ${cy} 72 fill=#111111`;
    } else if (kind === 'line') {
      line = `line ${cx - 120} ${cy} ${cx + 120} ${cy} stroke=#111111 sw=4 cap=round`;
    } else if (kind === 'icon') {
      line = `icon sparkles ${cx - 24} ${cy - 24} 48 color=#D97757 sw=2`;
    } else if (kind === 'pill') {
      line = `pill ${cx - 75} ${cy - 18} "NEW FEATURE" bg=#111111 color=#FFFFFF icon=sparkle`;
    } else if (kind === 'star') {
      line = `star ${cx} ${cy} 64 28 8 fill=#D97757`;
    } else if (kind === 'barcode') {
      line = `barcode ${cx - 90} ${cy - 22} 180 44 color=#111111 op=0.85`;
    } else if (kind === 'frame') {
      line = `frame 32 32 ${Math.max(80, ast.canvas.width - 64)} ${Math.max(80, ast.canvas.height - 64)} style=corners color=#111111 sw=2 size=24`;
    }
    const next = ouiString.trimEnd() ? `${ouiString.trimEnd()}\n${line}` : `canvas 512 512\n${line}`;
    const newIdx = next.split('\n').length - 1;
    commitOui(next, true);
    setSelectedLine(newIdx);
  };

  const handleInsertImageUrl = (url: string, label?: string) => {
    const w = Math.min(360, Math.round(ast.canvas.width * 0.5));
    const h = Math.min(360, Math.round(ast.canvas.height * 0.5));
    const x = Math.round((ast.canvas.width - w) / 2);
    const y = Math.round((ast.canvas.height - h) / 2);
    const cleanName = (label || 'Web Image').replace(/"/g, '').slice(0, 28);
    const line = `image ${x} ${y} ${w} ${h} src="${url}" fit=contain name="${cleanName}"`;
    const next = ouiString.trimEnd() ? `${ouiString.trimEnd()}\n${line}` : `canvas 512 512\n${line}`;
    const newIdx = next.split('\n').length - 1;
    commitOui(next, true);
    setSelectedLine(newIdx);
  };

  const handleUploadImage = async (file: File) => {
    const { dataUrl, width, height } = await readFileAsDataUrl(file);
    const assetKey = `@asset_${assetCounterRef.current++}`;
    setAssets((prev) => ({ ...prev, [assetKey]: dataUrl }));

    const maxDim = Math.min(ast.canvas.width * 0.6, ast.canvas.height * 0.6, 420);
    const scale = Math.min(maxDim / Math.max(1, width), maxDim / Math.max(1, height), 1);
    const w = Math.max(48, Math.round(width * scale));
    const h = Math.max(48, Math.round(height * scale));
    const x = Math.round((ast.canvas.width - w) / 2);
    const y = Math.round((ast.canvas.height - h) / 2);
    const cleanName = file.name.replace(/"/g, '').slice(0, 28);

    const line = `image ${x} ${y} ${w} ${h} src="${assetKey}" fit=contain name="${cleanName}"`;
    const next = ouiString.trimEnd() ? `${ouiString.trimEnd()}\n${line}` : `canvas 512 512\n${line}`;
    const newIdx = next.split('\n').length - 1;
    commitOui(next, true);
    setSelectedLine(newIdx);
  };

  const handleReplaceImage = async (file: File) => {
    if (selectedLine === null) return;
    const { dataUrl } = await readFileAsDataUrl(file);
    const assetKey = `@asset_${assetCounterRef.current++}`;
    setAssets((prev) => ({ ...prev, [assetKey]: dataUrl }));
    const next = updateLineTokens(ouiString, selectedLine, {
      attrs: { src: assetKey, name: file.name.replace(/"/g, '').slice(0, 28) },
    });
    commitOui(next, true);
  };

  const handleSendPrompt = async (prompt: string) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const existing = ouiString;
    const contextToSend = hasUserScene ? existing : undefined;

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: prompt }]);
    setSelectedLine(null);
    setIsStreaming(true);
    setOuiString('canvas 512 512');

    try {
      const onChunk = (acc: string) => {
        setOuiString(acc);
      };

      const finalOui = isLiveMode
        ? await streamOpenUIGeneration({
            prompt,
            existingOui: contextToSend,
            aspectPreset,
            designMode,
            config,
            signal: controller.signal,
            onChunk,
          })
        : await streamDemoGeneration(prompt, onChunk, { signal: controller.signal });

      setPast((p) => [...p.slice(-39), existing]);
      setFuture([]);
      setOuiString(finalOui);
      setHasUserScene(true);

      const finalAst = parseOpenUI(finalOui);
      const finalMetrics = calculateTokenMetrics(finalOui, renderToSvg(finalAst, { assets }));
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: prompt.length > 44 ? prompt.slice(0, 44) + '…' : prompt,
          modelLabel: isLiveMode ? activeModel : 'Demo Mode',
          primitiveCount: finalAst.primitiveCount,
          savingsPercent: finalMetrics.savingsPercent,
          tokensPill: `${finalMetrics.openuiTokens}/${finalMetrics.svgTokens} tok`,
          ouiSnapshot: finalOui,
        },
      ]);
    } catch (err) {
      setOuiString(existing);
      if (!(err instanceof Error && err.name === 'AbortError')) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'system',
            text: `Error: ${err instanceof Error ? err.message : String(err)}`,
          },
        ]);
      }
    } finally {
      setIsStreaming(false);
    }
  };

  const handleImportSvg = (rawSvg: string, filename: string) => {
    try {
      const compiled = compileSvgToOpenUI(rawSvg);
      commitOui(compiled, true);
      setSelectedLine(null);
      const compiledAst = parseOpenUI(compiled);
      const m = calculateTokenMetrics(compiled, rawSvg);
      setMessages((prev) => [
        ...prev,
        {
          id: `imp-${Date.now()}`,
          role: 'assistant',
          text: `Imported ${filename}`,
          modelLabel: 'Reverse Compiler',
          primitiveCount: compiledAst.primitiveCount,
          savingsPercent: m.savingsPercent,
          tokensPill: `${m.openuiTokens}/${m.svgTokens} tok`,
          ouiSnapshot: compiled,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'system',
          text: `Failed to parse SVG: ${err instanceof Error ? err.message : String(err)}`,
        },
      ]);
    }
  };

  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden relative"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsDraggingFile(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFile(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        const file = e.dataTransfer.files?.[0];
        if (!file) return;
        if (file.name.toLowerCase().endsWith('.svg') || file.type === 'image/svg+xml') {
          void file.text().then((txt) => handleImportSvg(txt, file.name));
        } else if (file.type.startsWith('image/')) {
          void handleUploadImage(file);
        }
      }}
    >
      {/* Full-Window Drag & Drop Overlay */}
      {isDraggingFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] pointer-events-none">
          <div
            className="px-6 py-4 border-2 border-dashed rounded-sm text-sm font-mono"
            style={{
              backgroundColor: 'var(--panel)',
              borderColor: 'var(--accent)',
              color: 'var(--ink)',
            }}
          >
            Drop .png/.jpg/.webp to place image block • Drop .svg to reverse-compile
          </div>
        </div>
      )}

      {/* Slim Studio Top Header (52px) */}
      <header
        className="h-[52px] shrink-0 px-4 border-b flex items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--panel)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setLeftOpen((o) => !o)}
            className="px-2 py-1 border rounded-sm text-xs font-mono cursor-pointer hover:opacity-80"
            style={{ borderColor: 'var(--border)', color: leftOpen ? 'var(--accent)' : 'var(--muted)' }}
            title="Toggle Prompt Sidebar"
          >
            ◧
          </button>
          <div className="flex items-center gap-2 font-mono text-[13px] tracking-widest uppercase font-semibold">
            <span className="inline-block w-2.5 h-2.5 rounded-[1px]" style={{ backgroundColor: 'var(--accent)' }} />
            <span>描く EGAKU</span>
          </div>
        </div>

        {/* Live Canvas Metadata Pill */}
        <div
          className="hidden md:flex items-center gap-2.5 px-3 py-1 border rounded-sm text-xs font-mono"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--bg)',
            color: 'var(--ink-secondary)',
          }}
        >
          <span>
            {ast.canvas.width}×{ast.canvas.height}
          </span>
          <span style={{ color: 'var(--border)' }}>•</span>
          <span>{ast.primitiveCount} layers</span>
          <span style={{ color: 'var(--border)' }}>•</span>
          <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
            -{metrics.savingsPercent}% tokens vs SVG
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <div className="flex items-center border rounded-sm overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className="px-2.5 py-1 cursor-pointer transition-colors"
                style={{
                  backgroundColor: theme === t.id ? 'var(--accent)' : 'transparent',
                  color: theme === t.id ? '#ffffff' : 'var(--muted)',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="px-2.5 py-1 border rounded-sm cursor-pointer hover:opacity-80 flex items-center gap-1.5 max-w-[200px]"
            style={{ borderColor: 'var(--border)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
            title="Configure API provider, Base URL, API key & models"
          >
            <span
              className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: isLiveMode ? 'var(--accent)' : 'var(--muted)' }}
            />
            <span className="truncate">{isLiveMode ? activeModel : 'Demo'}</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            className="px-2.5 py-1 border rounded-sm cursor-pointer hover:opacity-80"
            style={{
              borderColor: 'var(--border)',
              color: drawerOpen ? 'var(--accent)' : 'var(--muted)',
              backgroundColor: 'var(--bg)',
            }}
          >
            Layers & Code {drawerOpen ? '▾' : '▸'}
          </button>
        </div>
      </header>

      {/* 3-Zone Studio Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftChatPanel
          open={leftOpen}
          messages={messages}
          isStreaming={isStreaming}
          aspectPreset={aspectPreset}
          designMode={designMode}
          onChangeAspect={setAspectPreset}
          onChangeDesignMode={setDesignMode}
          onSendPrompt={(p) => void handleSendPrompt(p)}
          onImportSvg={handleImportSvg}
          onSelectSnapshot={(snap) => {
            commitOui(snap, true);
            setSelectedLine(null);
          }}
          onNewCanvas={handleNewCanvas}
          onStopStream={() => abortRef.current?.abort()}
        />

        <ArtboardStage
          interactiveSvgString={interactiveSvgString}
          exportSvgString={exportSvgString}
          ouiString={ouiString}
          canvasWidth={ast.canvas.width}
          canvasHeight={ast.canvas.height}
          selectedLine={selectedLine}
          selectedNode={selectedNode}
          lockedLines={lockedLines}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          onSelectLine={setSelectedLine}
          onCommitOui={commitOui}
          onLiveOui={setOuiString}
          onInsertBlock={handleInsertBlock}
          onUploadImage={(f) => void handleUploadImage(f)}
          onInsertImageUrl={handleInsertImageUrl}
          onReplaceImage={(f) => void handleReplaceImage(f)}
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteSelected={handleDeleteSelected}
          onUndo={handleUndo}
          onRedo={handleRedo}
        />

        <XRayDrawer
          open={drawerOpen}
          ouiString={ouiString}
          svgString={exportSvgString}
          ast={ast}
          selectedLine={selectedLine}
          lockedLines={lockedLines}
          onSelectLine={setSelectedLine}
          onToggleLock={(line) => {
            setLockedLines((prev) => {
              const next = new Set(prev);
              if (next.has(line)) next.delete(line);
              else next.add(line);
              return next;
            });
          }}
          onCommitOui={commitOui}
        />
      </div>

      <SettingsModal
        open={settingsOpen}
        config={config}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveConfig}
      />
    </div>
  );
}

export default App;
