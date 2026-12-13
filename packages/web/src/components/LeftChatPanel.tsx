import React, { useRef, useState } from 'react';
import type { AspectPreset, DesignMode } from '@egaku/core';

export interface WebChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  modelLabel?: string;
  primitiveCount?: number;
  savingsPercent?: number;
  tokensPill?: string;
  ouiSnapshot?: string;
}

interface LeftChatPanelProps {
  open: boolean;
  messages: WebChatMessage[];
  isStreaming: boolean;
  aspectPreset: AspectPreset;
  designMode: DesignMode;
  onChangeAspect: (aspect: AspectPreset) => void;
  onChangeDesignMode: (mode: DesignMode) => void;
  onSendPrompt: (prompt: string) => void;
  onImportSvg: (svgText: string, filename: string) => void;
  onSelectSnapshot: (oui: string) => void;
  onNewCanvas: () => void;
  onStopStream: () => void;
}

const STARTER_GALLERY: { title: string; tag: string; prompt: string }[] = [
  {
    title: 'Swiss brutalist jazz festival poster',
    tag: 'Poster • 800×1120',
    prompt: 'Swiss brutalist jazz festival poster',
  },
  {
    title: 'Minimalist Japanese sunset mountain scene',
    tag: 'Landscape • 1200×720',
    prompt: 'Minimalist Japanese sunset mountain scene',
  },
  {
    title: 'Clean geometric SaaS cloud architecture diagram',
    tag: 'Diagram • 1000×680',
    prompt: 'Clean geometric SaaS cloud architecture diagram',
  },
  {
    title: 'Bold geometric origami fox emblem',
    tag: 'Logo • 512×512',
    prompt: 'Bold geometric origami fox emblem',
  },
];

const DESIGN_MODES: { id: DesignMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'poster', label: 'Poster' },
  { id: 'banner', label: 'Banner' },
  { id: 'logo', label: 'Logo' },
];

const ASPECT_OPTIONS: { id: AspectPreset; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: '1:1', label: '1:1' },
  { id: '4:5', label: '4:5 Poster' },
  { id: '16:9', label: '16:9 Banner' },
];

export const LeftChatPanel: React.FC<LeftChatPanelProps> = ({
  open,
  messages,
  isStreaming,
  aspectPreset,
  designMode,
  onChangeAspect,
  onChangeDesignMode,
  onSendPrompt,
  onImportSvg,
  onSelectSnapshot,
  onNewCanvas,
  onStopStream,
}) => {
  const [input, setInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  if (!open) return null;

  const hasUserMessages = messages.some((m) => m.role === 'user' || m.role === 'assistant');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    onSendPrompt(trimmed);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const text = await file.text();
    onImportSvg(text, file.name);
  };

  const handleInputResize = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = `${Math.min(140, Math.max(44, el.scrollHeight))}px`;
  };

  return (
    <aside
      className="w-[340px] shrink-0 flex flex-col border-r h-full"
      style={{ backgroundColor: 'var(--panel)', borderColor: 'var(--border)' }}
    >
      {/* Sidebar Header */}
      <div
        className="px-4 py-2.5 border-b flex items-center justify-between"
        style={{ borderColor: 'var(--border)' }}
      >
        <span className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
          Studio Prompt
        </span>
        <button
          type="button"
          onClick={onNewCanvas}
          disabled={isStreaming}
          className="px-2.5 py-1 text-xs font-medium border rounded-sm cursor-pointer hover:opacity-80 disabled:opacity-40 transition-opacity"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--surface)',
            color: 'var(--ink)',
          }}
        >
          + New Canvas
        </button>
      </div>

      {/* Chat Timeline or Empty-State Starter Gallery */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
        {!hasUserMessages ? (
          <div className="space-y-3">
            <div className="text-[13px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              Describe any poster, illustration, architecture diagram, UI mockup, or logo — or drop an <span className="font-mono">.svg</span> file anywhere to reverse-compile it.
            </div>
            <div className="text-[11px] font-medium uppercase tracking-wider pt-2" style={{ color: 'var(--muted)' }}>
              Starter Gallery
            </div>
            <div className="space-y-2">
              {STARTER_GALLERY.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => onSendPrompt(item.prompt)}
                  className="w-full text-left p-3 border rounded-sm transition-all cursor-pointer hover:translate-y-[-1px] disabled:opacity-40"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--bg)',
                  }}
                >
                  <div className="text-[13px] font-medium leading-snug" style={{ color: 'var(--ink)' }}>
                    {item.title}
                  </div>
                  <div className="text-[11px] font-mono mt-1" style={{ color: 'var(--accent)' }}>
                    {item.tag}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            if (m.role === 'user') {
              return (
                <div key={m.id} className="flex justify-end">
                  <div
                    className="max-w-[88%] px-3.5 py-2 rounded-sm text-[13.5px] leading-relaxed border"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink)',
                    }}
                  >
                    {m.text}
                  </div>
                </div>
              );
            }

            if (m.role === 'assistant') {
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => m.ouiSnapshot && onSelectSnapshot(m.ouiSnapshot)}
                  className="w-full text-left p-3 border rounded-sm transition-colors cursor-pointer hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--border)',
                  }}
                  title={m.ouiSnapshot ? 'Click to restore this version' : undefined}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium truncate" style={{ color: 'var(--ink)' }}>
                      {m.text}
                    </span>
                    {m.savingsPercent !== undefined && (
                      <span
                        className="px-1.5 py-0.5 text-[11px] font-mono font-semibold shrink-0 rounded-sm"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        -{m.savingsPercent}%
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-[11px] font-mono" style={{ color: 'var(--muted)' }}>
                    {m.modelLabel && <span className="truncate">{m.modelLabel}</span>}
                    {m.primitiveCount !== undefined && <span>• {m.primitiveCount} primitives</span>}
                    {m.tokensPill && <span>• {m.tokensPill}</span>}
                  </div>
                </button>
              );
            }

            return (
              <div
                key={m.id}
                className="px-3 py-2 border-l-2 text-[13px] leading-relaxed"
                style={{
                  borderColor: m.text.startsWith('Error:') ? '#ef4444' : 'var(--border)',
                  color: m.text.startsWith('Error:') ? '#ef4444' : 'var(--muted)',
                  backgroundColor: 'var(--bg)',
                }}
              >
                {m.text}
              </div>
            );
          })
        )}

        {isStreaming && (
          <div className="flex items-center gap-2.5 px-3 py-2 border rounded-sm text-[13px] font-mono" style={{ borderColor: 'var(--accent)', color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }}>
            <span className="inline-block w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: 'var(--accent)' }} />
            <span>Streaming vector scene...</span>
          </div>
        )}
      </div>

      {/* Bottom Prompt Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t space-y-2"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--panel)' }}
      >
        {/* Design Mode Selector */}
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider shrink-0" style={{ color: 'var(--muted)' }}>
            Mode
          </span>
          <div className="flex items-center gap-1 flex-1 justify-end">
            {DESIGN_MODES.map((m) => {
              const active = designMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeDesignMode(m.id)}
                  className="px-2 py-0.5 text-[11px] font-mono border rounded-sm cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg)',
                    color: active ? '#ffffff' : 'var(--muted)',
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Aspect Ratio Quick Selector */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {ASPECT_OPTIONS.map((opt) => {
            const active = aspectPreset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeAspect(opt.id)}
                className="px-2 py-1 text-[11px] font-mono border rounded-sm cursor-pointer shrink-0 transition-colors"
                style={{
                  borderColor: active ? 'var(--accent)' : 'var(--border)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg)',
                  color: active ? 'var(--accent)' : 'var(--muted)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div
          className="border rounded-sm flex flex-col"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
        >
          <textarea
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              handleInputResize(e.target);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Describe any poster, scene, diagram, or edit..."
            className="w-full px-3 py-2.5 text-[13.5px] leading-snug bg-transparent outline-none resize-none"
            style={{ color: 'var(--ink)' }}
          />
          <div className="flex items-center justify-between px-2.5 py-2 border-t" style={{ borderColor: 'var(--border)' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".svg,image/svg+xml"
              className="hidden"
              onChange={(e) => void handleFiles(e.target.files)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs px-2.5 py-1 border rounded-sm font-mono cursor-pointer hover:opacity-80"
              style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)', backgroundColor: 'var(--panel)' }}
              title="Upload or drag-and-drop an .svg file to reverse-compile into OpenUI Lang"
            >
              + Import .svg
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStream}
                className="text-xs px-3.5 py-1.5 font-medium rounded-sm text-white cursor-pointer"
                style={{ backgroundColor: '#ef4444' }}
              >
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="text-xs px-3.5 py-1.5 font-medium rounded-sm text-white cursor-pointer disabled:opacity-40"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Generate →
              </button>
            )}
          </div>
        </div>
      </form>
    </aside>
  );
};
