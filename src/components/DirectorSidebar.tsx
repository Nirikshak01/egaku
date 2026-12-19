import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ImagePlus,
  Loader2,
  Plus,
  Square,
  X,
} from 'lucide-react';
import type {
  DesignControlsSet,
  LayoutOption,
  PaletteOption,
} from '../services/designControls';

export interface AttachedImageItem {
  id: string;
  ref: string;
  name: string;
  previewUrl: string;
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: 'generate' | 'refine';
  images?: AttachedImageItem[];
  tone?: 'default' | 'error' | 'success';
  planLines?: string[];
  planSource?: 'ai' | 'blueprint';
  timestamp: number;
}

export interface DirectorSidebarProps {
  prompt: string;
  onChangePrompt: (next: string) => void;
  mode: 'generate' | 'refine';
  onChangeMode: (next: 'generate' | 'refine') => void;
  messages: ChatMessageItem[];
  attachedImages: AttachedImageItem[];
  uploadingImage?: boolean;
  onUploadImages: (files: FileList | File[]) => void;
  onRemoveAttachedImage: (id: string) => void;
  onUseImageOnCanvas: (img: AttachedImageItem) => void;
  isGenerating: boolean;
  isResearching: boolean;
  streamedChars: number;
  onSend: (e?: React.FormEvent) => void;
  onCancelStream: () => void;
  designControls: DesignControlsSet | null;
  controlsBusy?: boolean;
  onApplyHeadline: (headline: string) => void;
  onApplyPalette: (palette: PaletteOption) => void;
  onApplyLayout: (layout: LayoutOption) => void;
  onCloseMobile?: () => void;
}

export const DirectorSidebar: React.FC<DirectorSidebarProps> = ({
  prompt,
  onChangePrompt,
  mode,
  onChangeMode,
  messages,
  attachedImages,
  uploadingImage = false,
  onUploadImages,
  onRemoveAttachedImage,
  onUseImageOnCanvas,
  isGenerating,
  isResearching,
  streamedChars,
  onSend,
  onCancelStream,
  designControls,
  controlsBusy,
  onApplyHeadline,
  onApplyPalette,
  onApplyLayout,
  onCloseMobile,
}) => {
  const [selectedHeadline, setSelectedHeadline] = useState<string | null>(null);
  const [selectedPalette, setSelectedPalette] = useState<string | null>(null);
  const [selectedLayout, setSelectedLayout] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [expandedPlanIds, setExpandedPlanIds] = useState<Record<string, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedHeadline(null);
    setSelectedPalette(null);
    setSelectedLayout(null);
  }, [designControls]);

  // Auto-resize composer textarea cleanly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [prompt]);

  // Keep latest message visible
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, isGenerating, isResearching, streamedChars, designControls, controlsBusy]);

  const canSend =
    !isGenerating && !uploadingImage && (prompt.trim().length > 0 || attachedImages.length > 0);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadImages(e.dataTransfer.files);
    }
  };

  return (
    <aside
      aria-label="Creative director chat"
      className="w-full h-full bg-[var(--surface)] flex flex-col shrink-0 overflow-hidden"
    >
      {/* Sidebar Header: Creative director + New / Iterate */}
      <div className="px-3.5 py-2.5 border-b border-[var(--line)] flex items-center justify-between gap-2 shrink-0">
        <span className="font-studio-heading text-xs font-bold tracking-tight text-[var(--ink)]">
          Creative director
        </span>
        <div className="flex items-center gap-1">
          <div className="inline-flex border border-[var(--line)] bg-[var(--wall)] rounded-lg overflow-hidden p-0.5">
            <button
              type="button"
              onClick={() => onChangeMode('generate')}
              title="Compose a fresh original layout from scratch with ArtDirectorSkill"
              aria-pressed={mode === 'generate'}
              className={`px-2 py-0.5 text-[11px] font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                mode === 'generate'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              New design
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('refine')}
              title="Modify only changed blocks on the current canvas using mergeStatements"
              aria-pressed={mode === 'refine'}
              className={`px-2 py-0.5 text-[11px] font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                mode === 'refine'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Edit current
            </button>
          </div>
          {onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close creative director sidebar"
              className="lg:hidden p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Chat Messages Area */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto px-3.5 py-4 flex flex-col gap-3"
      >
        {messages.length === 0 && !isGenerating ? (
          <div className="my-auto flex flex-col items-center text-center px-4 py-8 gap-2.5">
            <div className="w-12 h-12 rounded-full border border-[var(--line)] bg-[var(--wall)] flex items-center justify-center p-1.5">
              <img
                src="/favicon.svg"
                alt="Egaku"
                className="w-full h-full object-contain select-none"
              />
            </div>
            <p className="text-xs font-semibold text-[var(--ink)]">
              {mode === 'refine' ? 'What should we refine?' : 'What should we design?'}
            </p>
            <p className="text-[11px] text-[var(--muted)] leading-relaxed max-w-[220px]">
              Describe your poster, thumbnail, or brand sheet, or attach a reference image below.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col gap-1 ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              {msg.role === 'user' ? (
                <div className="max-w-[90%] rounded-xl rounded-br-sm border border-[var(--line)] bg-[var(--wall)] px-3 py-2 space-y-2">
                  {msg.mode ? (
                    <div className="text-[10px] font-medium text-[var(--muted)]">
                      {msg.mode === 'refine' ? 'Edit current' : 'New design'}
                    </div>
                  ) : null}
                  {msg.images && msg.images.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.images.map((img) => (
                        <div
                          key={img.id}
                          className="group relative w-16 h-16 rounded-lg overflow-hidden border border-[var(--line)] bg-[var(--surface)]"
                        >
                          <img
                            src={img.previewUrl}
                            alt={img.name}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => onUseImageOnCanvas(img)}
                            title={`Place ${img.name} on canvas`}
                            className="absolute inset-x-0 bottom-0 bg-[var(--ink)]/80 text-[var(--surface)] text-[9px] font-medium py-0.5 flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <Plus className="w-2.5 h-2.5" />
                            Use
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {msg.text ? (
                    <p className="text-xs leading-relaxed text-[var(--ink)] whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div
                  className={`max-w-[94%] rounded-xl rounded-bl-sm border px-3 py-2 text-xs leading-relaxed break-words space-y-2 ${
                    msg.tone === 'error'
                      ? 'border-[var(--danger)]/35 bg-[var(--danger-bg)] text-[var(--danger-ink)]'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]'
                  }`}
                >
                  <div>{msg.text}</div>
                  {msg.planLines && msg.planLines.length > 0 ? (
                    <div className="pt-1 border-t border-[var(--line)]">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPlanIds((prev) => ({
                            ...prev,
                            [msg.id]: !prev[msg.id],
                          }))
                        }
                        aria-expanded={Boolean(expandedPlanIds[msg.id])}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
                      >
                        {expandedPlanIds[msg.id] ? (
                          <ChevronDown className="w-3 h-3 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3 h-3 shrink-0" />
                        )}
                        <span>Art direction plan</span>
                      </button>
                      {expandedPlanIds[msg.id] ? (
                        <ul className="mt-1.5 space-y-1 text-[11px] text-[var(--muted)] leading-snug bg-[var(--wall)] border border-[var(--line)] rounded-md p-2">
                          {msg.planLines.map((line, i) => (
                            <li key={`${msg.id}-plan-${i}`} className="break-words">
                              {line}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ))
        )}

        {/* Live Generation / Research Status Bubble */}
        {isGenerating ? (
          <div className="flex items-start">
            <div className="inline-flex items-center gap-2 rounded-xl rounded-bl-sm border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--muted)] tabular-nums">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)] shrink-0" />
              <span>
                {isResearching
                  ? 'Gathering references…'
                  : streamedChars > 0
                  ? `Generating… (${streamedChars} chars)`
                  : 'Thinking…'}
              </span>
            </div>
          </div>
        ) : null}

        {/* Post-generation OpenUI Controls (when returned by model) */}
        {controlsBusy ? (
          <div
            data-testid="design-controls-loading"
            className="flex items-center gap-1.5 text-[11px] text-[var(--muted)] px-1"
          >
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Preparing editable controls…</span>
          </div>
        ) : null}

        {designControls ? (
          <div
            data-testid="design-controls-panel"
            className="rounded-xl border border-[var(--line)] bg-[var(--wall)] p-2.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[var(--ink)]">
                Quick tweaks
              </span>
              <span className="text-[10px] text-[var(--muted)]">tap to apply</span>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[var(--muted)] mb-1">
                Headlines
              </div>
              <div className="flex flex-wrap gap-1.5">
                {designControls.headlines.map((headline, idx) => (
                  <button
                    key={`${headline}-${idx}`}
                    type="button"
                    data-testid={`control-headline-${idx}`}
                    onClick={() => {
                      setSelectedHeadline(headline);
                      onApplyHeadline(headline);
                    }}
                    className={`px-2 py-1 text-[11px] font-medium border rounded-md cursor-pointer text-left transition-colors ${
                      selectedHeadline === headline
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--ink)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                    }`}
                  >
                    {headline}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[var(--muted)] mb-1">
                Palettes
              </div>
              <div className="flex flex-wrap gap-1.5">
                {designControls.palettes.map((palette, idx) => (
                  <button
                    key={`${palette.raw}-${idx}`}
                    type="button"
                    data-testid={`control-palette-${idx}`}
                    title={`${palette.bg} / ${palette.ink} / ${palette.accent}`}
                    aria-label={`Apply palette ${palette.bg}, ${palette.ink}, ${palette.accent}`}
                    onClick={() => {
                      setSelectedPalette(palette.raw);
                      onApplyPalette(palette);
                    }}
                    className={`inline-flex items-center gap-1 p-1 border rounded-md cursor-pointer transition-colors ${
                      selectedPalette === palette.raw
                        ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]'
                        : 'border-[var(--line)] hover:border-[var(--ink)]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 inline-block rounded-sm border border-black/10"
                      style={{ backgroundColor: palette.bg }}
                    />
                    <span
                      className="w-4 h-4 inline-block rounded-sm border border-black/10 -ml-2"
                      style={{ backgroundColor: palette.accent }}
                    />
                    <span className="text-[9px] text-[var(--muted)]">
                      {palette.bg}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[var(--muted)] mb-1">
                Layouts
              </div>
              <div className="flex flex-wrap gap-1.5">
                {designControls.layouts.map((layout, idx) => (
                  <button
                    key={`${layout.raw}-${idx}`}
                    type="button"
                    data-testid={`control-layout-${idx}`}
                    onClick={() => {
                      setSelectedLayout(layout.raw);
                      onApplyLayout(layout);
                    }}
                    className={`px-2 py-1 text-[11px] font-medium border rounded-md cursor-pointer transition-colors ${
                      selectedLayout === layout.raw
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--ink)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                    }`}
                  >
                    {layout.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Pinned Bottom Chat Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) onSend(e);
        }}
        className="p-3 border-t border-[var(--line)] bg-[var(--surface)] shrink-0"
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={handleDrop}
          className={`rounded-xl border transition-colors bg-[var(--wall)] flex flex-col ${
            isDraggingFile
              ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/40'
              : 'border-[var(--line)] focus-within:border-[var(--accent)]'
          }`}
        >
          {/* Attached Image Preview Chips */}
          {attachedImages.length > 0 || uploadingImage ? (
            <div className="px-2.5 pt-2.5 flex flex-wrap items-center gap-2">
              {attachedImages.map((img) => (
                <div
                  key={img.id}
                  className="group relative w-12 h-12 rounded-lg overflow-hidden border border-[var(--line)] bg-[var(--surface)] shrink-0"
                  title={img.name}
                >
                  <img
                    src={img.previewUrl}
                    alt={img.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveAttachedImage(img.id)}
                    aria-label={`Remove ${img.name}`}
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[var(--ink)]/85 text-[var(--surface)] flex items-center justify-center cursor-pointer hover:bg-[var(--ink)]"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
              {uploadingImage ? (
                <div className="w-12 h-12 rounded-lg border border-dashed border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-[var(--muted)] shrink-0">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                </div>
              ) : null}
            </div>
          ) : null}

          <textarea
            ref={textareaRef}
            id="studio-prompt-input"
            rows={2}
            value={prompt}
            onChange={(e) => onChangePrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === 'refine'
                ? 'Describe what to change…'
                : 'Message creative director…'
            }
            className="w-full px-3 pt-2.5 pb-1.5 text-xs leading-relaxed bg-transparent text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none resize-none max-h-[132px]"
          />

          {/* Composer Bottom Bar: Upload image + Send / Stop */}
          <div className="px-2 pb-2 pt-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onUploadImages(e.target.files);
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload image"
                title="Upload image"
                data-testid="chat-upload-image-button"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)] border border-transparent hover:border-[var(--line)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <ImagePlus className="w-4 h-4" />
              </button>
            </div>

            {isGenerating ? (
              <button
                type="button"
                onClick={onCancelStream}
                aria-label="Stop generation"
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--danger)] text-[var(--surface)] hover:opacity-90 cursor-pointer shrink-0 transition-opacity"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send message"
                data-testid="chat-send-button"
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer shrink-0 transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </form>
    </aside>
  );
};
