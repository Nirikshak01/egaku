import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Crosshair,
  Grid,
  Hand,
  Layers as LayersIcon,
  Loader2,
  MousePointer2,
  Play,
  Plus,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  Square,
  Undo2,
  X,
} from 'lucide-react';
import { CanvasEditorOverlay } from '../components/CanvasEditorOverlay';
import {
  DirectorSidebar,
  type AttachedImageItem,
  type ChatMessageItem,
} from '../components/DirectorSidebar';
import { ImageDrawer } from '../components/ImageDrawer';
import { InspectorPanel, type InspectorTab } from '../components/InspectorPanel';
import { LayersPanel } from '../components/LayersPanel';
import { MyDesignsModal } from '../components/MyDesignsModal';
import { PresetsDrawer } from '../components/PresetsDrawer';
import { SettingsModal } from '../components/SettingsModal';
import { TopStudioBar } from '../components/TopStudioBar';
import type { ElementNode } from '@openuidev/lang-core';
import { EgakuCanvas, type MediaQueryResolver } from '../engine/EgakuCanvas';
import {
  addBlockInProgram,
  applyAdjustInProgram,
  deleteNodeInProgram,
  duplicateNodeInProgram,
  findFirstNodeOfType,
  hideNodeInProgram,
  moveNodeInProgram,
  resetAdjustInProgram,
  updateNodePropInProgram,
  updateNodePropsInProgram,
} from '../engine/edits';
import {
  createEgakuStreamingParser,
  parseEgakuProgram,
  parseWithLastGood,
} from '../engine/parser';
import { EGAKU_PRESETS } from '../engine/presets';
import {
  insertAssetIntoProgram,
  updateCanvasFormatInProgram,
  updateDuotonesInProgram,
} from '../engine/programTransforms';
import { COMPONENT_LABELS } from '../engine/schemaIntrospect';
import {
  findNodeById,
  getEffectiveAdjust,
  normalizeSelectionId,
  type AddableComponent,
  type AdjustPatch,
} from '../engine/treeOps';
import {
  FORMAT_SPECS,
  type CanvasFormat,
  type DuotoneFilter,
  type ParseDiagnostic,
} from '../engine/types';
import {
  getProviderPreset,
  loadByokSettings,
  saveByokSettings,
  type ByokSettings,
} from '../services/byok';
import {
  exportArtboardDesign,
  type ExportRequest,
} from '../services/exporter';
import { removeBackgroundAndStore } from '../services/backgroundRemoval';
import {
  applyHeadlineChoice,
  applyLayoutChoice,
  applyPaletteChoice,
  generateDesignControls,
  type DesignControlsSet,
  type LayoutOption,
  type PaletteOption,
} from '../services/designControls';
import { autoFixProgramForLint, lintRenderedArtboard } from '../services/domLint';
import {
  getRecipeById,
  selectDesignRecipe,
  streamOpenUILang,
  streamOpenUIPatch,
  validateAndRepairProgram,
} from '../services/generator';
import { selectBlueprintForPrompt } from '../services/artDirectorSkill';
import {
  loadMonidConfig,
  researchWithMonid,
  saveMonidConfig,
  type MonidConfig,
  type MonidResearchBundle,
  type PaidRunApprovalRequest,
} from '../services/monid';
import {
  detectPreferredImageSource,
  formatToOrientation,
  loadPublicAssetSettings,
  resolvePhotoQueryUrl,
  savePublicAssetSettings,
  type PublicAssetSettings,
} from '../services/publicAssets';
import { readShareCodeFromHash } from '../services/share';
import {
  importDesignBundle,
  makeDesignId,
  resolveAssetUrl,
  saveAssetBlob,
  saveSavedDesign,
  type SavedDesign,
} from '../services/storage';

export interface StudioPageProps {
  initialPresetId?: string | null;
  onBackToLanding?: () => void;
}

function resolveInitialPreset(presetId?: string | null) {
  if (presetId) {
    const found = EGAKU_PRESETS.find((p) => p.id === presetId);
    if (found) return found;
  }
  return EGAKU_PRESETS[0];
}

function computeInitialLoad(initialPresetId?: string | null) {
  const preset = resolveInitialPreset(initialPresetId);
  const shared = typeof window !== 'undefined' ? readShareCodeFromHash() : null;
  if (shared) {
    const detailed = parseWithLastGood(shared, null);
    if (!detailed.hasErrors && detailed.parseResult.root) {
      return { preset, code: shared, title: 'Shared design', fromShare: true };
    }
  }
  return { preset, code: preset.program, title: preset.title, fromShare: false };
}

function waitForArtboardPaint(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
      resolve();
      return;
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

export const StudioPage: React.FC<StudioPageProps> = ({
  initialPresetId,
  onBackToLanding,
}) => {
  // Responsive drawer initial visibility (open on desktop >=1024px, collapsed on mobile/tablet)
  const [leftOpen, setLeftOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [rightOpen, setRightOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [leftWidth, setLeftWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return 320;
    const stored = Number(window.localStorage.getItem('egaku_left_panel_width'));
    return stored >= 240 && stored <= 520 ? stored : 320;
  });
  const [rightWidth, setRightWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return 380;
    const stored = Number(window.localStorage.getItem('egaku_right_panel_width'));
    return stored >= 280 && stored <= 600 ? stored : 380;
  });
  const [resizingPanel, setResizingPanel] = useState<'left' | 'right' | null>(null);
  const [mobileSheet, setMobileSheet] = useState<'create' | 'layers' | 'edit' | 'code' | null>(null);
  const [isPinching, setIsPinching] = useState<boolean>(false);

  // Initial program: share hash wins when valid, otherwise preset
  const [initialLoad] = useState(() => computeInitialLoad(initialPresetId));
  const initialParsedRef = useRef<ReturnType<typeof parseWithLastGood> | null>(null);
  if (!initialParsedRef.current) {
    initialParsedRef.current = parseWithLastGood(initialLoad.code, null);
  }
  const initialParsed = initialParsedRef.current;

  const [activePresetId, setActivePresetId] = useState<string>(initialLoad.preset.id);
  const [sourceCode, setSourceCode] = useState<string>(initialLoad.code);
  const [currentDesignId, setCurrentDesignId] = useState<string>(() => makeDesignId());
  const [currentTitle, setCurrentTitle] = useState<string>(initialLoad.title);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [saveNonce, setSaveNonce] = useState<number>(0);

  // Undo/Redo history kept in refs so keyboard shortcuts always see latest values
  const historyRef = useRef<string[]>([initialLoad.code]);
  const historyIndexRef = useRef<number>(0);
  const [historyVersion, setHistoryVersion] = useState<number>(0);
  const lastCoalesceRef = useRef<{ key: string; time: number } | null>(null);
  const dirtyRef = useRef<boolean>(false);
  const sourceCodeRef = useRef<string>(sourceCode);
  sourceCodeRef.current = sourceCode;
  const titleRef = useRef<string>(currentTitle);
  titleRef.current = currentTitle;
  const designIdRef = useRef<string>(currentDesignId);
  designIdRef.current = currentDesignId;
  const presetIdRef = useRef<string>(activePresetId);
  presetIdRef.current = activePresetId;

  const lastGoodRootRef = useRef<ElementNode | null>(initialParsed.renderRoot);
  const [streamParseResult, setStreamParseResult] = useState(initialParsed.parseResult);
  const [renderRoot, setRenderRoot] = useState<ElementNode | null>(initialParsed.renderRoot);
  const [parseDiagnostics, setParseDiagnostics] = useState<ParseDiagnostic[]>(
    initialParsed.diagnostics
  );
  const [usedLastGood, setUsedLastGood] = useState<boolean>(false);
  const [hasParseErrors, setHasParseErrors] = useState<boolean>(initialParsed.hasErrors);
  const [isStreamingReplay, setIsStreamingReplay] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isResearching, setIsResearching] = useState<boolean>(false);
  const [streamedChars, setStreamedChars] = useState<number>(0);
  const replayTargetRef = useRef<string>('');

  // Selection, editing modes & panels
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [cropMode, setCropMode] = useState<boolean>(false);
  const [imageDrawerOpen, setImageDrawerOpen] = useState<boolean>(false);
  const [myDesignsOpen, setMyDesignsOpen] = useState<boolean>(false);
  const [backgroundBusyNodeId, setBackgroundBusyNodeId] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<'prompt' | 'layers'>('prompt');
  const [rightTab, setRightTab] = useState<InspectorTab>('inspect');

  // Zoom, Pan & Safe Guides
  const [zoomMode, setZoomMode] = useState<'fit' | 'manual'>('fit');
  const [manualZoomPercent, setManualZoomPercent] = useState<number>(100);
  const [fitZoomRatio, setFitZoomRatio] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [canvasTool, setCanvasTool] = useState<'select' | 'pan'>('select');
  const [showSafeGuides, setShowSafeGuides] = useState<boolean>(false);

  // Settings, Presets, Director State
  const [byokSettings, setByokSettings] = useState<ByokSettings>(() => loadByokSettings());
  const [monidConfig, setMonidConfig] = useState<MonidConfig>(() => loadMonidConfig());
  const [assetSettings, setAssetSettings] = useState<PublicAssetSettings>(() =>
    loadPublicAssetSettings()
  );
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'llm' | 'monid' | 'images'>(
    'llm'
  );
  const [presetsOpen, setPresetsOpen] = useState<boolean>(false);

  const [promptInput, setPromptInput] = useState<string>('');
  const [brandUrlInput, setBrandUrlInput] = useState<string>('');
  const [generationMode, setGenerationMode] = useState<'generate' | 'refine'>('generate');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [attachedImages, setAttachedImages] = useState<AttachedImageItem[]>([]);
  const [uploadingChatImage, setUploadingChatImage] = useState<boolean>(false);
  const lastPromptRef = useRef<string>('');
  const [researchBundle, setResearchBundle] = useState<MonidResearchBundle | null>(null);
  const [pinnedImageUrls, setPinnedImageUrls] = useState<string[]>([]);
  const [designControls, setDesignControls] = useState<DesignControlsSet | null>(null);
  const [controlsBusy, setControlsBusy] = useState<boolean>(false);
  const [pendingPaidRun, setPendingPaidRun] = useState<PaidRunApprovalRequest | null>(null);

  // Export & Quick Feedback Toast
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedQuick, setCopiedQuick] = useState<boolean>(false);

  const streamTimerRef = useRef<number | null>(null);
  const streamParserRef = useRef(createEgakuStreamingParser());
  const abortControllerRef = useRef<AbortController | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapperRef = useRef<HTMLDivElement | null>(null);
  const artboardCaptureRef = useRef<HTMLDivElement | null>(null);
  const panStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const paidApprovalResolverRef = useRef<((approved: boolean) => void) | null>(null);
  const panelResizeRef = useRef<{ side: 'left' | 'right'; startX: number; startWidth: number } | null>(null);
  const pinchRef = useRef<{
    pointers: Map<number, { x: number; y: number }>;
    startDist: number;
    startZoom: number;
    startPan: { x: number; y: number };
    startMid: { x: number; y: number };
    active: boolean;
  }>({
    pointers: new Map(),
    startDist: 0,
    startZoom: 1,
    startPan: { x: 0, y: 0 },
    startMid: { x: 0, y: 0 },
    active: false,
  });

  const activePreset = useMemo(
    () => EGAKU_PRESETS.find((p) => p.id === activePresetId) ?? EGAKU_PRESETS[0],
    [activePresetId]
  );

  const activeFormat: CanvasFormat =
    (renderRoot?.props?.format as CanvasFormat | undefined) ?? activePreset.format;
  const formatSpec = FORMAT_SPECS[activeFormat] ?? FORMAT_SPECS['poster-2x3'];

  const activeProviderPreset = getProviderPreset(byokSettings.activeProvider);
  const activeProviderConfig = byokSettings.providers[byokSettings.activeProvider];
  const hasApiKey =
    byokSettings.activeProvider === 'custom' ||
    Boolean(activeProviderConfig?.apiKey?.trim());
  const monidActive = monidConfig.enabled && Boolean(monidConfig.apiKey.trim());

  const showToast = useCallback((msg: string, autoClearMs = 4500) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (autoClearMs > 0) {
      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage(null);
      }, autoClearMs);
    }
  }, []);

  const pushHistoryProgram = useCallback((nextCode: string, coalesceKey?: string) => {
    const history = historyRef.current;
    const idx = historyIndexRef.current;
    const sliced = history.slice(0, idx + 1);
    if (sliced[sliced.length - 1] === nextCode) return;
    const now = Date.now();
    const prevCoalesce = lastCoalesceRef.current;
    const canCoalesce =
      Boolean(coalesceKey) &&
      prevCoalesce !== null &&
      prevCoalesce.key === coalesceKey &&
      now - prevCoalesce.time < 900 &&
      idx > 0;
    if (canCoalesce) {
      sliced[idx] = nextCode;
    } else {
      sliced.push(nextCode);
      if (sliced.length > 80) sliced.shift();
    }
    historyRef.current = sliced;
    historyIndexRef.current = sliced.length - 1;
    lastCoalesceRef.current = coalesceKey ? { key: coalesceKey, time: now } : null;
    setHistoryVersion((v) => v + 1);
  }, []);

  const evaluateAndSetProgram = useCallback((nextCode: string) => {
    const detailed = parseWithLastGood(nextCode, lastGoodRootRef.current);
    if (!detailed.hasErrors && detailed.parseResult.root) {
      lastGoodRootRef.current = detailed.parseResult.root;
    }
    setStreamParseResult(detailed.parseResult);
    setRenderRoot(detailed.renderRoot);
    setParseDiagnostics(detailed.diagnostics);
    setUsedLastGood(detailed.usedLastGood);
    setHasParseErrors(detailed.hasErrors);
  }, []);

  const requestPaidRunApproval = useCallback((request: PaidRunApprovalRequest) => {
    return new Promise<boolean>((resolve) => {
      if (paidApprovalResolverRef.current) {
        paidApprovalResolverRef.current(false);
        paidApprovalResolverRef.current = null;
      }
      paidApprovalResolverRef.current = resolve;
      setPendingPaidRun(request);
    });
  }, []);

  const settlePaidRunApproval = useCallback((approved: boolean) => {
    const resolve = paidApprovalResolverRef.current;
    paidApprovalResolverRef.current = null;
    setPendingPaidRun(null);
    resolve?.(approved);
  }, []);

  const stopAllStreams = useCallback(() => {
    if (paidApprovalResolverRef.current) {
      paidApprovalResolverRef.current(false);
      paidApprovalResolverRef.current = null;
      setPendingPaidRun(null);
    }
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreamingReplay(false);
    setIsGenerating(false);
  }, []);

  const applyProgramChange = useCallback(
    (nextCode: string, recordHistory: boolean | string = true) => {
      stopAllStreams();
      setSourceCode(nextCode);
      evaluateAndSetProgram(nextCode);
      if (recordHistory !== false) {
        pushHistoryProgram(
          nextCode,
          typeof recordHistory === 'string' ? recordHistory : undefined
        );
        dirtyRef.current = true;
        setSaveState('saving');
      }
    },
    [evaluateAndSetProgram, pushHistoryProgram, stopAllStreams]
  );

  const applyHistoryAt = useCallback(
    (nextIdx: number) => {
      const history = historyRef.current;
      if (nextIdx < 0 || nextIdx >= history.length) return;
      stopAllStreams();
      historyIndexRef.current = nextIdx;
      lastCoalesceRef.current = null;
      setHistoryVersion((v) => v + 1);
      const target = history[nextIdx];
      setSourceCode(target);
      evaluateAndSetProgram(target);
      dirtyRef.current = true;
      setSaveState('saving');
    },
    [evaluateAndSetProgram, stopAllStreams]
  );

  const handleUndo = useCallback(() => {
    applyHistoryAt(historyIndexRef.current - 1);
  }, [applyHistoryAt]);

  const handleRedo = useCallback(() => {
    applyHistoryAt(historyIndexRef.current + 1);
  }, [applyHistoryAt]);

  // Autosave to IndexedDB (debounced) after any user edit / rename
  useEffect(() => {
    if (!dirtyRef.current) return;
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      const design: SavedDesign = {
        id: designIdRef.current,
        title: titleRef.current.trim() || 'Untitled design',
        code: sourceCodeRef.current,
        presetId: presetIdRef.current,
        updatedAt: Date.now(),
      };
      saveSavedDesign(design)
        .then(() => {
          if (
            sourceCodeRef.current === design.code &&
            titleRef.current === design.title &&
            designIdRef.current === design.id
          ) {
            dirtyRef.current = false;
            setSaveState('saved');
          }
        })
        .catch(() => {
          setSaveState('idle');
        });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [sourceCode, currentTitle, currentDesignId, activePresetId, saveNonce]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current !== null) window.clearInterval(streamTimerRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Measure center stage container to calculate crisp 'Fit' scale for exact fixed logical stage
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const recomputeFit = () => {
      const rect = el.getBoundingClientRect();
      const padX = window.innerWidth < 640 ? 32 : 72;
      const padY = window.innerWidth < 640 ? 96 : 112;
      const availW = Math.max(180, rect.width - padX);
      const availH = Math.max(180, rect.height - padY);

      const scale = Math.min(
        availW / formatSpec.width,
        availH / formatSpec.height,
        1.0
      );
      const next = Math.max(0.15, Number(scale.toFixed(4)));
      setFitZoomRatio((prev) => (prev === next ? prev : next));
    };

    recomputeFit();
    let rafId = 0;
    const observer = new ResizeObserver(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        recomputeFit();
      });
    });
    observer.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [activeFormat, formatSpec.height, formatSpec.width, leftOpen, rightOpen]);

  const effectiveZoom = zoomMode === 'fit' ? fitZoomRatio : manualZoomPercent / 100;
  const effectiveZoomPercent = Math.round(effectiveZoom * 100);
  const scaledBoardWidthPx = Math.round(formatSpec.width * effectiveZoom);
  const scaledBoardHeightPx = Math.round(formatSpec.height * effectiveZoom);

  const effectiveZoomRef = useRef(effectiveZoom);
  effectiveZoomRef.current = effectiveZoom;
  const panOffsetRef = useRef(panOffset);
  panOffsetRef.current = panOffset;

  // Desktop resizable side panels
  useEffect(() => {
    if (!resizingPanel) return;
    const onMove = (e: PointerEvent) => {
      const info = panelResizeRef.current;
      if (!info) return;
      e.preventDefault();
      if (info.side === 'left') {
        const next = Math.max(240, Math.min(520, info.startWidth + (e.clientX - info.startX)));
        setLeftWidth(Math.round(next));
      } else {
        const next = Math.max(280, Math.min(600, info.startWidth - (e.clientX - info.startX)));
        setRightWidth(Math.round(next));
      }
    };
    const onUp = () => {
      const info = panelResizeRef.current;
      if (info) {
        try {
          window.localStorage.setItem(
            info.side === 'left' ? 'egaku_left_panel_width' : 'egaku_right_panel_width',
            String(info.side === 'left' ? leftWidth : rightWidth)
          );
        } catch {
          // Ignore storage failures.
        }
      }
      panelResizeRef.current = null;
      setResizingPanel(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [resizingPanel, leftWidth, rightWidth]);

  // Touch pinch zoom on the canvas stage
  useEffect(() => {
    const stage = stageContainerRef.current;
    if (!stage) return;
    const pinch = pinchRef.current;

    const midpoint = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    });
    const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
      Math.hypot(a.x - b.x, a.y - b.y);

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      pinch.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch.pointers.size === 2) {
        e.stopPropagation();
        e.preventDefault();
        const pts = Array.from(pinch.pointers.values());
        pinch.startDist = Math.max(1, distance(pts[0], pts[1]));
        pinch.startZoom = effectiveZoomRef.current;
        pinch.startPan = { ...panOffsetRef.current };
        pinch.startMid = midpoint(pts[0], pts[1]);
        pinch.active = true;
        setIsPinching(true);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      if (!pinch.pointers.has(e.pointerId)) return;
      pinch.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!pinch.active || pinch.pointers.size < 2) return;
      e.stopPropagation();
      e.preventDefault();
      const pts = Array.from(pinch.pointers.values());
      const dist = Math.max(1, distance(pts[0], pts[1]));
      const mid = midpoint(pts[0], pts[1]);
      const nextZoom = Math.max(0.15, Math.min(4, pinch.startZoom * (dist / pinch.startDist)));
      setZoomMode('manual');
      setManualZoomPercent(Math.round(nextZoom * 100));
      setPanOffset({
        x: pinch.startPan.x + (mid.x - pinch.startMid.x),
        y: pinch.startPan.y + (mid.y - pinch.startMid.y),
      });
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      pinch.pointers.delete(e.pointerId);
      if (pinch.pointers.size < 2 && pinch.active) {
        pinch.active = false;
        setIsPinching(false);
      }
    };

    const onUpBlock = (e: PointerEvent) => {
      onUp(e);
      if (e.pointerType !== 'touch') return;
      if (pinch.active) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    stage.addEventListener('pointerdown', onDown, true);
    stage.addEventListener('pointermove', onMove, true);
    stage.addEventListener('pointerup', onUpBlock, true);
    stage.addEventListener('pointercancel', onUpBlock, true);
    return () => {
      stage.removeEventListener('pointerdown', onDown, true);
      stage.removeEventListener('pointermove', onMove, true);
      stage.removeEventListener('pointerup', onUpBlock, true);
      stage.removeEventListener('pointercancel', onUpBlock, true);
    };
  }, []);

  // Close mobile sheet when crossing into tablet/desktop width
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => {
      if (mq.matches) setMobileSheet(null);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Escape closes mobile sheet
  useEffect(() => {
    if (!mobileSheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSheet(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileSheet]);

  const resolveMediaQuery: MediaQueryResolver = useCallback(
    async (query: string) => {
      if (query.startsWith('asset:')) {
        return resolveAssetUrl(query);
      }
      const orientation = formatToOrientation(activeFormat);
      const preferredSource = detectPreferredImageSource(query);
      return resolvePhotoQueryUrl(
        query,
        monidActive
          ? async (q) => {
              const bundle = await researchWithMonid(q, undefined, monidConfig, {
                orientation,
                preferredSource,
              });
              return bundle.imageUrls[0] ?? null;
            }
          : undefined
      );
    },
    [activeFormat, monidActive, monidConfig]
  );

  // Keep selection valid and normalized to the inner node (Adjust wrapper transparent)
  useEffect(() => {
    if (!selectedNodeId) return;
    if (!renderRoot || !findNodeById(renderRoot, selectedNodeId)) {
      setSelectedNodeId(null);
      return;
    }
    const normalized = normalizeSelectionId(renderRoot, selectedNodeId);
    if (normalized !== selectedNodeId) {
      setSelectedNodeId(normalized);
    }
  }, [renderRoot, selectedNodeId]);

  // Crop mode only valid while a PhotoFrame is selected
  useEffect(() => {
    if (!cropMode) return;
    if (!selectedNodeId || !renderRoot) {
      setCropMode(false);
      return;
    }
    const node = findNodeById(renderRoot, selectedNodeId);
    if (!node || node.typeName !== 'PhotoFrame') {
      setCropMode(false);
    }
  }, [cropMode, selectedNodeId, renderRoot]);

  const ensureEditable = useCallback((): boolean => {
    if (hasParseErrors) {
      showToast('Code has parse errors. Fix them in the Code tab before editing on canvas.', 4500);
      return false;
    }
    return true;
  }, [hasParseErrors, showToast]);

  // -------------------------------------------------------------------------
  // Canvas selection & program edits
  // -------------------------------------------------------------------------

  const handleSelectNode = useCallback(
    (nodeId: string | null) => {
      if (!nodeId) {
        setSelectedNodeId(null);
        setCropMode(false);
        return;
      }
      const normalized = renderRoot ? normalizeSelectionId(renderRoot, nodeId) : nodeId;
      setSelectedNodeId(normalized);
    },
    [renderRoot]
  );

  const handleUpdateProp = useCallback(
    (nodeId: string, key: string, value: unknown) => {
      if (!ensureEditable()) return;
      const next = updateNodePropInProgram(sourceCode, nodeId, key, value);
      if (next === sourceCode) return;
      applyProgramChange(next, `${nodeId}:${key}`);
    },
    [sourceCode, ensureEditable, applyProgramChange]
  );

  const handleUpdateProps = useCallback(
    (nodeId: string, patch: Record<string, unknown>) => {
      if (!ensureEditable()) return;
      const next = updateNodePropsInProgram(sourceCode, nodeId, patch);
      if (next === sourceCode) return;
      applyProgramChange(next, `${nodeId}:${Object.keys(patch).join(',')}`);
    },
    [sourceCode, ensureEditable, applyProgramChange]
  );

  const handleAdjust = useCallback(
    (nodeId: string, patch: AdjustPatch) => {
      if (!ensureEditable()) return;
      const next = applyAdjustInProgram(sourceCode, nodeId, patch);
      if (next === sourceCode) return;
      applyProgramChange(next, `adjust:${nodeId}`);
    },
    [sourceCode, ensureEditable, applyProgramChange]
  );

  const handleResetAdjust = useCallback(
    (nodeId: string) => {
      if (!ensureEditable()) return;
      const next = resetAdjustInProgram(sourceCode, nodeId);
      if (next === sourceCode) return;
      applyProgramChange(next, true);
      showToast('Transform reset');
    },
    [sourceCode, ensureEditable, applyProgramChange, showToast]
  );

  const handleTweakDuotone = useCallback(
    (duotone: DuotoneFilter) => {
      if (!ensureEditable()) return;
      applyProgramChange(updateDuotonesInProgram(sourceCode, duotone), true);
    },
    [sourceCode, ensureEditable, applyProgramChange]
  );

  const handleApplyHeadline = useCallback(
    (headline: string) => {
      if (!ensureEditable()) return;
      const next = applyHeadlineChoice(sourceCodeRef.current, headline);
      if (next === sourceCodeRef.current) return;
      applyProgramChange(next, true);
      showToast(`Headline updated: ${headline}`);
    },
    [ensureEditable, applyProgramChange, showToast]
  );

  const handleApplyPalette = useCallback(
    (palette: PaletteOption) => {
      if (!ensureEditable()) return;
      const next = applyPaletteChoice(sourceCodeRef.current, palette);
      if (next === sourceCodeRef.current) return;
      applyProgramChange(next, true);
      showToast(`Palette updated: ${palette.bg} / ${palette.ink} / ${palette.accent}`);
    },
    [ensureEditable, applyProgramChange, showToast]
  );

  const handleApplyLayout = useCallback(
    (layout: LayoutOption) => {
      if (!ensureEditable()) return;
      const next = applyLayoutChoice(sourceCodeRef.current, layout);
      if (next === sourceCodeRef.current) return;
      applyProgramChange(next, true);
      showToast(`Layout variant applied: ${layout.label}`);
    },
    [ensureEditable, applyProgramChange, showToast]
  );

  const handleRemoveBackground = useCallback(
    async (nodeId: string, src: string) => {
      if (!ensureEditable()) return;
      if (!src.trim()) {
        showToast('This frame has no image to process.');
        return;
      }
      setBackgroundBusyNodeId(nodeId);
      try {
        const result = await removeBackgroundAndStore(src, {
          onProgress: (message) => showToast(`Background removal: ${message}`, 0),
        });
        const currentCode = sourceCodeRef.current;
        const next = updateNodePropsInProgram(currentCode, nodeId, {
          src: result.ref,
          cutout: true,
        });
        if (next === currentCode) {
          showToast('Could not update the PhotoFrame with the cutout asset.', 5000);
          return;
        }
        applyProgramChange(next, true);
        showToast('Background removed — transparent cutout saved (cutout = true).', 5500);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        showToast(`Background removal failed: ${message}`, 6500);
      } finally {
        setBackgroundBusyNodeId(null);
      }
    },
    [ensureEditable, applyProgramChange, showToast]
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      if (!ensureEditable()) return;
      const node = renderRoot ? findNodeById(renderRoot, nodeId) : null;
      if (!node || node.typeName === 'Canvas' || nodeId === 'root') return;
      const next = deleteNodeInProgram(sourceCode, nodeId);
      if (next === sourceCode) return;
      applyProgramChange(next, true);
      if (selectedNodeId === nodeId) {
        setSelectedNodeId(null);
        setCropMode(false);
      }
      showToast(`Deleted ${COMPONENT_LABELS[node.typeName] ?? node.typeName}`);
    },
    [sourceCode, renderRoot, selectedNodeId, ensureEditable, applyProgramChange, showToast]
  );

  const handleDuplicateNode = useCallback(
    (nodeId: string) => {
      if (!ensureEditable()) return;
      const result = duplicateNodeInProgram(sourceCode, nodeId);
      if (result.code === sourceCode) return;
      applyProgramChange(result.code, true);
      if (result.newNodeId) setSelectedNodeId(result.newNodeId);
      showToast('Duplicated block');
    },
    [sourceCode, ensureEditable, applyProgramChange, showToast]
  );

  const handleReorderNode = useCallback(
    (nodeId: string, targetId: string, position: 'before' | 'after') => {
      if (!ensureEditable()) return;
      const next = moveNodeInProgram(sourceCode, nodeId, targetId, position);
      if (next === sourceCode) return;
      applyProgramChange(next, true);
      showToast('Reordered layer');
    },
    [sourceCode, ensureEditable, applyProgramChange, showToast]
  );

  const handleToggleHidden = useCallback(
    (nodeId: string, hidden: boolean) => {
      if (!ensureEditable()) return;
      const next = hideNodeInProgram(sourceCode, nodeId, hidden);
      if (next === sourceCode) return;
      applyProgramChange(next, true);
    },
    [sourceCode, ensureEditable, applyProgramChange]
  );

  const handleAddBlock = useCallback(
    (componentName: AddableComponent) => {
      if (!ensureEditable()) return;
      const result = addBlockInProgram(sourceCode, componentName);
      if (result.code === sourceCode) return;
      applyProgramChange(result.code, true);
      if (result.newNodeId) setSelectedNodeId(result.newNodeId);
      showToast(`Added ${COMPONENT_LABELS[componentName] ?? componentName}`);
    },
    [sourceCode, ensureEditable, applyProgramChange, showToast]
  );

  // Image replacement target
  const imageTarget = useMemo(() => {
    if (!renderRoot) return null;
    if (selectedNodeId) {
      const sel = findNodeById(renderRoot, selectedNodeId);
      if (sel && (sel.typeName === 'PhotoFrame' || sel.typeName === 'SplitPanels')) {
        const id = sel.statementId ?? sel.componentId ?? null;
        if (id) {
          return {
            node: sel,
            id,
            propKey: sel.typeName === 'SplitPanels' ? 'imageUrl' : 'src',
          };
        }
      }
    }
    for (const typeName of ['PhotoFrame', 'SplitPanels'] as const) {
      const found = findFirstNodeOfType(renderRoot, typeName);
      if (found) {
        const id = found.statementId ?? found.componentId ?? null;
        if (id) {
          return {
            node: found,
            id,
            propKey: typeName === 'SplitPanels' ? 'imageUrl' : 'src',
          };
        }
      }
    }
    return null;
  }, [renderRoot, selectedNodeId]);

  const imageInitialQuery = useMemo(() => {
    const src = imageTarget?.node.props?.src ?? imageTarget?.node.props?.imageUrl;
    if (typeof src === 'string' && src.startsWith('query:')) {
      return src.slice('query:'.length).trim();
    }
    return '';
  }, [imageTarget]);

  const openImageDrawer = useCallback(() => {
    if (!imageTarget) {
      showToast('No image frame on canvas. Add a PhotoFrame from Layers → Add block.');
      return;
    }
    setImageDrawerOpen(true);
  }, [imageTarget, showToast]);

  const handleApplyImage = useCallback(
    (value: string, sourceLabel: string) => {
      if (!imageTarget) return;
      if (!ensureEditable()) return;
      const next = updateNodePropInProgram(sourceCode, imageTarget.id, imageTarget.propKey, value);
      if (next === sourceCode) return;
      applyProgramChange(next, true);
      setSelectedNodeId(imageTarget.id);
      setImageDrawerOpen(false);
      const isPhoto = imageTarget.node.typeName === 'PhotoFrame';
      setCropMode(isPhoto);
      showToast(
        isPhoto
          ? `Image replaced (${sourceLabel}). Drag inside the frame to set focal point, scroll to zoom.`
          : `Image replaced (${sourceLabel}).`
      );
    },
    [imageTarget, sourceCode, ensureEditable, applyProgramChange, showToast]
  );

  // Saved designs handlers
  const resetTransientEditorState = useCallback(() => {
    lastCoalesceRef.current = null;
    setSelectedNodeId(null);
    setCropMode(false);
    setZoomMode('fit');
    setPanOffset({ x: 0, y: 0 });
  }, []);

  const handleOpenSavedDesign = useCallback(
    (design: SavedDesign) => {
      stopAllStreams();
      setGenerationError(null);
      setDesignControls(null);
      setControlsBusy(false);
      setCurrentDesignId(design.id);
      setCurrentTitle(design.title || 'Untitled design');
      if (design.presetId && EGAKU_PRESETS.some((p) => p.id === design.presetId)) {
        setActivePresetId(design.presetId);
      }
      dirtyRef.current = false;
      setSaveState('idle');
      resetTransientEditorState();
      setSourceCode(design.code);
      evaluateAndSetProgram(design.code);
      historyRef.current = [design.code];
      historyIndexRef.current = 0;
      setHistoryVersion((v) => v + 1);
      showToast(`Opened “${design.title || 'Untitled design'}”`);
    },
    [stopAllStreams, resetTransientEditorState, evaluateAndSetProgram, showToast]
  );

  const handleNewDesign = useCallback(() => {
    stopAllStreams();
    setDesignControls(null);
    setControlsBusy(false);
    const preset = activePreset;
    setCurrentDesignId(makeDesignId());
    setCurrentTitle(preset.title);
    setActivePresetId(preset.id);
    dirtyRef.current = false;
    setSaveState('idle');
    resetTransientEditorState();
    setSourceCode(preset.program);
    evaluateAndSetProgram(preset.program);
    historyRef.current = [preset.program];
    historyIndexRef.current = 0;
    setHistoryVersion((v) => v + 1);
    showToast(`Started new design from ${preset.title}`);
  }, [
    activePreset,
    stopAllStreams,
    resetTransientEditorState,
    evaluateAndSetProgram,
    showToast,
  ]);

  const handleRenameCurrent = useCallback((title: string) => {
    dirtyRef.current = true;
    setSaveState('saving');
    setCurrentTitle(title);
  }, []);

  const handleImportBundleText = useCallback(
    async (jsonText: string) => {
      const result = await importDesignBundle(jsonText);
      stopAllStreams();
      setDesignControls(null);
      setControlsBusy(false);
      setCurrentDesignId(makeDesignId());
      setCurrentTitle(result.title);
      dirtyRef.current = true;
      setSaveState('saving');
      resetTransientEditorState();
      setSourceCode(result.code);
      evaluateAndSetProgram(result.code);
      historyRef.current = [result.code];
      historyIndexRef.current = 0;
      setHistoryVersion((v) => v + 1);
      const parts = [`Imported “${result.title}”`];
      if (result.restoredAssets > 0) {
        parts.push(`${result.restoredAssets} embedded asset${result.restoredAssets === 1 ? '' : 's'} restored`);
      }
      if (result.missingAssets.length > 0) {
        parts.push(`${result.missingAssets.length} asset${result.missingAssets.length === 1 ? '' : 's'} missing`);
      }
      showToast(parts.join(' · '), 6000);
    },
    [stopAllStreams, resetTransientEditorState, evaluateAndSetProgram, showToast]
  );

  // Handlers
  const handleSelectFormat = (nextFormat: CanvasFormat) => {
    stopAllStreams();
    const updated = updateCanvasFormatInProgram(sourceCode, nextFormat);
    applyProgramChange(updated, true);
    setPanOffset({ x: 0, y: 0 });
  };

  const handleSelectPreset = (presetId: string) => {
    stopAllStreams();
    setGenerationError(null);
    setDesignControls(null);
    setControlsBusy(false);
    const preset = EGAKU_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    applyProgramChange(preset.program, true);
    setSelectedNodeId(null);
    setCropMode(false);
    setZoomMode('fit');
    setPanOffset({ x: 0, y: 0 });
  };

  const handleCodeChange = (nextCode: string) => {
    applyProgramChange(nextCode, 'code');
  };

  const handlePastedCode = (nextCode: string) => {
    // Distinct paste action: never coalesce with adjacent typing or pastes.
    applyProgramChange(nextCode, true);
  };

  const handleResetPreset = () => {
    stopAllStreams();
    setGenerationError(null);
    setDesignControls(null);
    setControlsBusy(false);
    applyProgramChange(activePreset.program, true);
    setSelectedNodeId(null);
    setCropMode(false);
  };

  const handleReplayStream = () => {
    if (isStreamingReplay) {
      stopAllStreams();
      applyProgramChange(replayTargetRef.current || sourceCode || activePreset.program, false);
      return;
    }

    setGenerationError(null);
    const fullText = sourceCode.trim().length > 0 ? sourceCode : activePreset.program;
    replayTargetRef.current = fullText;
    streamParserRef.current = createEgakuStreamingParser();
    setIsStreamingReplay(true);
    setStreamedChars(0);
    setSourceCode('');
    const initialStreamRes = streamParserRef.current.set('', false);
    setStreamParseResult(initialStreamRes);
    setRenderRoot(initialStreamRes.root);
    setParseDiagnostics([]);
    setUsedLastGood(false);
    setHasParseErrors(false);

    let cursor = 0;
    const charsPerTick = 16;
    streamTimerRef.current = window.setInterval(() => {
      cursor = Math.min(fullText.length, cursor + charsPerTick);
      const slice = fullText.slice(0, cursor);
      const done = cursor >= fullText.length;

      setSourceCode(slice);
      setStreamedChars(slice.length);
      const parsed = streamParserRef.current.set(slice, done);
      setStreamParseResult(parsed);
      if (parsed.root) {
        setRenderRoot(parsed.root);
      }

      if (done) {
        if (streamTimerRef.current !== null) {
          window.clearInterval(streamTimerRef.current);
          streamTimerRef.current = null;
        }
        setIsStreamingReplay(false);
        evaluateAndSetProgram(fullText);
        pushHistoryProgram(fullText);
        dirtyRef.current = true;
        setSaveState('saving');
      }
    }, 20);
  };

  const appendChatMessage = useCallback(
    (msg: Omit<ChatMessageItem, 'id' | 'timestamp'>) => {
      setChatMessages((prev) => [
        ...prev,
        {
          ...msg,
          id: `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
        },
      ]);
    },
    []
  );

  const handleUploadChatImages = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      setUploadingChatImage(true);
      try {
        const added: AttachedImageItem[] = [];
        for (const file of list) {
          if (!file.type.startsWith('image/')) {
            showToast(`Skipped “${file.name}”: only image files can be uploaded.`);
            continue;
          }
          if (file.size > 18 * 1024 * 1024) {
            showToast(`Skipped “${file.name}”: exceeds 18 MB upload limit.`);
            continue;
          }
          const saved = await saveAssetBlob(file, file.name || 'upload');
          const previewUrl = URL.createObjectURL(file);
          added.push({
            id: saved.id,
            ref: saved.ref,
            name: file.name || 'Uploaded image',
            previewUrl,
          });
        }
        if (added.length > 0) {
          setAttachedImages((prev) => [...prev, ...added]);
        }
      } catch (err) {
        showToast(err instanceof Error ? `Upload failed: ${err.message}` : 'Image upload failed.');
      } finally {
        setUploadingChatImage(false);
      }
    },
    [showToast]
  );

  const handleRemoveAttachedImage = useCallback((id: string) => {
    setAttachedImages((prev) => prev.filter((img) => img.id !== id));
  }, []);

  const handleRunResearch = async () => {
    const query = promptInput.trim() || lastPromptRef.current || activePreset.title;
    setIsResearching(true);
    setGenerationError(null);
    try {
      const bundle = await researchWithMonid(query, brandUrlInput, monidConfig, {
        approvePaidRun: requestPaidRunApproval,
        orientation: formatToOrientation(activeFormat),
        preferredSource: detectPreferredImageSource(query),
      });
      setResearchBundle(bundle);
    } catch (err) {
      setGenerationError(err instanceof Error ? err.message : 'Asset research failed.');
    } finally {
      setIsResearching(false);
    }
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isGenerating) {
      stopAllStreams();
      return;
    }

    const cleanPrompt = promptInput.trim();
    const currentAttachments = attachedImages;

    if (!cleanPrompt && currentAttachments.length === 0) {
      setGenerationError('Type a message or attach an image in the chat box.');
      return;
    }

    // Record user turn immediately & clear composer
    appendChatMessage({
      role: 'user',
      text: cleanPrompt,
      mode: generationMode,
      images: currentAttachments.length > 0 ? currentAttachments : undefined,
    });
    setPromptInput('');
    setAttachedImages([]);

    // Image-only send: place directly on canvas (works even in zero-key mode)
    if (!cleanPrompt && currentAttachments.length > 0) {
      let nextCode = sourceCodeRef.current;
      for (const img of currentAttachments) {
        nextCode = insertAssetIntoProgram(nextCode, img.ref, 'photo');
      }
      applyProgramChange(nextCode, true);
      const count = currentAttachments.length;
      appendChatMessage({
        role: 'assistant',
        tone: 'success',
        text: `Added ${count} uploaded image${count === 1 ? '' : 's'} to your canvas.`,
      });
      showToast(`Added ${count} image${count === 1 ? '' : 's'} to canvas`);
      return;
    }

    lastPromptRef.current = cleanPrompt;

    if (!hasApiKey) {
      const msg = `No API key configured for ${activeProviderPreset.name}. Click API keys to add your key.`;
      setGenerationError(msg);
      appendChatMessage({
        role: 'assistant',
        tone: 'error',
        text: msg,
      });
      return;
    }

    stopAllStreams();
    setGenerationError(null);
    setIsGenerating(true);
    setStreamedChars(0);
    setDesignControls(null);
    setControlsBusy(false);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // 1. Asset-first research (Monid Discover→Inspect→Run with approval/cap, or public fallback)
      const preferredSource = detectPreferredImageSource(cleanPrompt);
      const orientation = formatToOrientation(activeFormat);
      const hasImageSearchIntent =
        /\b(image|images|photo|photos|picture|pic|wallpaper|wallhaven|unsplash|openverse|wikimedia|scrape|search|background|replace|swap|fetch|find)\b/i.test(
          cleanPrompt
        );
      const uploadedOnlyPrompt =
        currentAttachments.length > 0 && !hasImageSearchIntent && !brandUrlInput.trim();
      const shouldResearch =
        !uploadedOnlyPrompt &&
        (generationMode === 'generate' ||
          Boolean(brandUrlInput.trim()) ||
          hasImageSearchIntent);

      let bundle = researchBundle;
      if (shouldResearch) {
        setIsResearching(true);
        bundle = await researchWithMonid(cleanPrompt, brandUrlInput, monidConfig, {
          approvePaidRun: requestPaidRunApproval,
          orientation,
          preferredSource,
        });
        setResearchBundle(bundle);
        setIsResearching(false);
      }

      if (controller.signal.aborted) return;

      // 2. Choose one of the 12 hand-tuned style recipes + target format
      const recipe =
        generationMode === 'refine'
          ? getRecipeById(activePresetId) ?? selectDesignRecipe(cleanPrompt, activeFormat)
          : selectDesignRecipe(cleanPrompt, activeFormat);

      let latestProgram = '';
      setHasParseErrors(false);
      setParseDiagnostics([]);
      setUsedLastGood(false);
      const streamUpdate = (program: string, parseResult: ReturnType<typeof parseEgakuProgram>) => {
        latestProgram = program;
        setSourceCode(program);
        setStreamedChars(program.length);
        setStreamParseResult(parseResult);
        if (parseResult.root) {
          setRenderRoot(parseResult.root);
        }
      };

      // 3. Stream: full program for New, changed-statements-only patch (mergeStatements) for Iterate
      const uploadedAssetRefs = Array.from(
        new Set([
          ...currentAttachments.map((a) => a.ref),
          ...pinnedImageUrls.filter((u) => u.startsWith('asset:')),
        ])
      );
      const effectivePinned =
        currentAttachments.length > 0
          ? Array.from(new Set([...pinnedImageUrls, ...currentAttachments.map((a) => a.ref)]))
          : pinnedImageUrls;

      let generatedPlanLines: string[] = [];
      if (generationMode === 'refine') {
        const result = await streamOpenUIPatch({
          prompt: cleanPrompt,
          format: activeFormat,
          mode: 'refine',
          currentProgram: sourceCodeRef.current,
          research: bundle,
          pinnedImageUrls: effectivePinned,
          uploadedAssetRefs,
          providerId: byokSettings.activeProvider,
          providerConfig: activeProviderConfig,
          signal: controller.signal,
          recipe,
          onUpdate: streamUpdate,
        });
        latestProgram = result.program;
      } else {
        const result = await streamOpenUILang({
          prompt: cleanPrompt,
          format: activeFormat,
          mode: 'generate',
          research: bundle,
          pinnedImageUrls: effectivePinned,
          uploadedAssetRefs,
          providerId: byokSettings.activeProvider,
          providerConfig: activeProviderConfig,
          signal: controller.signal,
          recipe,
          onUpdate: streamUpdate,
        });
        latestProgram = result.program;
        generatedPlanLines = result.planLines;
      }

      if (controller.signal.aborted) return;

      if (!latestProgram.trim()) {
        setGenerationError('Provider returned an empty OpenUI Lang program.');
        return;
      }

      // 4. Validate + repair at most once (keep effectivePinned & uploadedAssetRefs intact!)
      const validation = await validateAndRepairProgram({
        program: latestProgram,
        providerId: byokSettings.activeProvider,
        providerConfig: activeProviderConfig,
        prompt: cleanPrompt,
        format: activeFormat,
        research: bundle,
        pinnedImageUrls: effectivePinned,
        uploadedAssetRefs,
        recipe,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      let finalCode = validation.program || latestProgram;
      const stillInvalid =
        validation.diagnostics.length > 0 || !validation.parseResult.root;
      if (stillInvalid) {
        setGenerationError(
          `Generated program still has validation issues after one repair: ${
            validation.diagnostics[0] ?? 'missing root Canvas statement'
          }`
        );
      }

      evaluateAndSetProgram(finalCode);
      setStreamedChars(finalCode.length);

      // 5. Rendered DOM lint for overflow / collision / contrast / empty area + auto-fix
      let lintNote = '';
      if (validation.parseResult.root) {
        await waitForArtboardPaint();
        if (controller.signal.aborted) return;
        const artboard =
          (artboardCaptureRef.current?.querySelector(
            '[data-testid="egaku-canvas-artboard"]'
          ) as HTMLElement | null) ??
          (document.querySelector('[data-testid="egaku-canvas-artboard"]') as HTMLElement | null);
        if (artboard) {
          const issues = lintRenderedArtboard(artboard);
          if (issues.length > 0) {
            const fixResult = autoFixProgramForLint({
              program: finalCode,
              issues,
              formatSpec,
              fallbackInk:
                typeof renderRoot?.props?.ink === 'string'
                  ? (renderRoot.props.ink as string)
                  : 'var(--ink)',
            });
            if (fixResult.changed) {
              finalCode = fixResult.code;
              evaluateAndSetProgram(finalCode);
              lintNote = ` · auto-fixed ${fixResult.fixed.length} layout issue${
                fixResult.fixed.length === 1 ? '' : 's'
              }`;
            } else if (fixResult.remaining.length > 0) {
              lintNote = ` · ${fixResult.remaining.length} layout warning${
                fixResult.remaining.length === 1 ? '' : 's'
              }`;
            }
          }
        }
      }

      if (controller.signal.aborted) return;

      setSourceCode(finalCode);
      evaluateAndSetProgram(finalCode);
      pushHistoryProgram(finalCode);
      dirtyRef.current = true;
      setSaveState('saving');
      setSaveNonce((n) => n + 1);
      setSelectedNodeId(null);
      setCropMode(false);
      const activeBlueprint = selectBlueprintForPrompt(cleanPrompt, activeFormat);
      const summaryParts: string[] = [
        generationMode === 'refine'
          ? `Updated · ${recipe.title}`
          : `Design ready · ${activeBlueprint.name}`,
      ];
      const usedUploadsCount = uploadedAssetRefs.filter((ref) => finalCode.includes(ref)).length;
      if (usedUploadsCount > 0) {
        summaryParts.push(
          `${usedUploadsCount} uploaded image${usedUploadsCount === 1 ? '' : 's'} used`
        );
      } else if (shouldResearch && bundle && bundle.imageUrls.length > 0) {
        const srcList =
          bundle.toolsUsed.length > 0
            ? bundle.toolsUsed.join(', ')
            : bundle.source === 'monid'
            ? 'Monid'
            : 'public sources';
        summaryParts.push(`${bundle.imageUrls.length} images via ${srcList}`);
      }
      if (validation.repairSucceeded) summaryParts.push('repaired once');
      const readyMsg = `${summaryParts.join(' · ')}${lintNote}`;
      const planLines =
        generationMode === 'generate'
          ? generatedPlanLines.length > 0
            ? generatedPlanLines
            : [
                `Skeleton = ${activeBlueprint.name}`,
                `Fonts = ${activeBlueprint.fontPairings.join(' + ')}`,
                `Components = ${activeBlueprint.recommendedComponents.slice(0, 6).join(', ')}`,
                ...(usedUploadsCount > 0
                  ? [`Assets = ${usedUploadsCount} uploaded image${usedUploadsCount === 1 ? '' : 's'}`]
                  : bundle && bundle.imageUrls.length > 0
                  ? [`Assets = ${bundle.imageUrls.length} researched (${bundle.toolsUsed.join(', ') || bundle.source})`]
                  : [`FX = ${activeBlueprint.fxSuggestion}`]),
              ]
          : undefined;
      appendChatMessage({
        role: 'assistant',
        tone: 'success',
        text: readyMsg,
        planLines,
        planSource: generatedPlanLines.length > 0 ? 'ai' : 'blueprint',
      });
      showToast(readyMsg, 6000);

      // 6. Generative controls: ask the model for a small OpenUI Lang panel
      //    (3 headlines, 3 palettes, 2 layout variants) rendered as editable chips.
      setControlsBusy(true);
      try {
        const controls = await generateDesignControls({
          prompt: cleanPrompt,
          program: finalCode,
          providerId: byokSettings.activeProvider,
          providerConfig: activeProviderConfig,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setDesignControls(controls);
        }
      } catch (controlsErr) {
        if ((controlsErr as { name?: string })?.name !== 'AbortError') {
          showToast(
            `Design controls unavailable: ${
              controlsErr instanceof Error ? controlsErr.message : 'Unknown error'
            }`,
            6000
          );
        }
      } finally {
        setControlsBusy(false);
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        const msg = err instanceof Error ? err.message : 'Generation failed.';
        setGenerationError(msg);
        appendChatMessage({
          role: 'assistant',
          tone: 'error',
          text: msg,
        });
      }
    } finally {
      setIsResearching(false);
      setIsGenerating(false);
      setControlsBusy(false);
      abortControllerRef.current = null;
    }
  };

  const handleInjectAsset = async (value: string, kind: 'photo' | 'icon', label?: string) => {
    if (!ensureEditable()) return;
    const nextCode = insertAssetIntoProgram(sourceCodeRef.current, value, kind);
    applyProgramChange(nextCode, true);
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Ignore clipboard denials
    }
    showToast(
      kind === 'photo'
        ? `Inserted photo${label ? ` (${label})` : ''} & copied URL`
        : `Inserted icon ${value} & copied ID`
    );
  };

  const handleUseImageOnCanvas = useCallback(
    (img: AttachedImageItem) => {
      if (!ensureEditable()) return;
      const nextCode = insertAssetIntoProgram(sourceCodeRef.current, img.ref, 'photo');
      applyProgramChange(nextCode, true);
      showToast(`Added “${img.name}” to canvas`);
    },
    [ensureEditable, applyProgramChange, showToast]
  );

  const handleQuickCopy = async () => {
    try {
      await navigator.clipboard.writeText(sourceCode);
      setCopiedQuick(true);
      showToast('Copied OpenUI Lang program to clipboard');
      window.setTimeout(() => setCopiedQuick(false), 1500);
    } catch {
      showToast('Copy unavailable in this browser context');
    }
  };

  const handleExport = async (request: ExportRequest) => {
    setIsExporting(true);
    try {
      const boardNode =
        (artboardCaptureRef.current?.querySelector(
          '[data-testid="egaku-canvas-artboard"]'
        ) as HTMLElement | null) ?? artboardCaptureRef.current;

      const result = await exportArtboardDesign({
        request,
        artboardElement: boardNode,
        format: activeFormat,
        programSource: sourceCode,
        titleSlug: currentTitle.trim() || activePreset.title,
        onProgress: (msg) => showToast(msg, 0),
      });
      showToast(result.label, 5500);
    } catch (err) {
      showToast(err instanceof Error ? `Export failed: ${err.message}` : 'Export failed.', 5000);
    } finally {
      setIsExporting(false);
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (pinchRef.current.active) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea, select, [data-no-pan="true"]')) return;
    if (canvasTool === 'pan') {
      e.preventDefault();
    }
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: panOffset.x,
      origY: panOffset.y,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panStartRef.current) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    setPanOffset({
      x: panStartRef.current.origX + dx,
      y: panStartRef.current.origY + dy,
    });
  };

  const handleStagePointerUp = () => {
    setIsPanning(false);
    panStartRef.current = null;
  };

  // Global keyboard shortcuts: undo/redo, duplicate, delete, nudge, escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen || presetsOpen || imageDrawerOpen || myDesignsOpen || mobileSheet) return;
      const target = e.target as HTMLElement | null;
      const inCodeMirror = Boolean(target?.closest?.('.cm-editor'));
      const inField =
        Boolean(target?.closest?.('input, textarea, select, [contenteditable="true"]')) &&
        !inCodeMirror;
      if (inField) return;

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z') {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        e.stopPropagation();
        handleRedo();
        return;
      }
      if (inCodeMirror) return;

      if (mod && key === 'd') {
        if (!selectedNodeId || selectedNodeId === 'root') return;
        e.preventDefault();
        handleDuplicateNode(selectedNodeId);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!selectedNodeId || selectedNodeId === 'root') return;
        e.preventDefault();
        handleDeleteNode(selectedNodeId);
        return;
      }

      if (e.key === 'Escape') {
        if (cropMode) setCropMode(false);
        else setSelectedNodeId(null);
        return;
      }

      if (!mod && key === 'v') {
        setCanvasTool('select');
        return;
      }
      if (!mod && key === 'h') {
        setCanvasTool('pan');
        return;
      }

      if (e.key.startsWith('Arrow')) {
        if (!selectedNodeId || selectedNodeId === 'root' || !renderRoot) return;
        if (hasParseErrors) return;
        const step = e.shiftKey ? 10 : 1;
        const base = getEffectiveAdjust(renderRoot, selectedNodeId);
        let dx = base.dx;
        let dy = base.dy;
        if (e.key === 'ArrowLeft') dx -= (step / formatSpec.width) * 100;
        else if (e.key === 'ArrowRight') dx += (step / formatSpec.width) * 100;
        else if (e.key === 'ArrowUp') dy -= (step / formatSpec.height) * 100;
        else if (e.key === 'ArrowDown') dy += (step / formatSpec.height) * 100;
        else return;
        e.preventDefault();
        const next = applyAdjustInProgram(sourceCode, selectedNodeId, {
          dx: Number(dx.toFixed(3)),
          dy: Number(dy.toFixed(3)),
        });
        applyProgramChange(next, `nudge:${selectedNodeId}`);
        return;
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    settingsOpen,
    presetsOpen,
    imageDrawerOpen,
    myDesignsOpen,
    selectedNodeId,
    cropMode,
    renderRoot,
    hasParseErrors,
    sourceCode,
    formatSpec,
    mobileSheet,
    handleUndo,
    handleRedo,
    handleDuplicateNode,
    handleDeleteNode,
    applyProgramChange,
  ]);

  const isStreamingActive = isGenerating || isStreamingReplay;
  const canUndo = historyIndexRef.current > 0;
  const canRedo = historyIndexRef.current < historyRef.current.length - 1;
  void historyVersion;
  void usedLastGood;

  return (
    <div className="fixed inset-0 h-dvh w-full flex flex-col bg-[var(--wall)] text-[var(--ink)] overflow-hidden overscroll-none">
      <TopStudioBar
        activeFormat={activeFormat}
        onSelectFormat={handleSelectFormat}
        zoomMode={zoomMode}
        zoomPercent={effectiveZoomPercent}
        onZoomIn={() => {
          setZoomMode('manual');
          setManualZoomPercent((prev) =>
            Math.min(200, (zoomMode === 'fit' ? effectiveZoomPercent : prev) + 10)
          );
        }}
        onZoomOut={() => {
          setZoomMode('manual');
          setManualZoomPercent((prev) =>
            Math.max(15, (zoomMode === 'fit' ? effectiveZoomPercent : prev) - 10)
          );
        }}
        onZoomFit={() => {
          setZoomMode('fit');
          setPanOffset({ x: 0, y: 0 });
        }}
        onZoom100={() => {
          setZoomMode('manual');
          setManualZoomPercent(100);
          setPanOffset({ x: 0, y: 0 });
        }}
        showSafeGuides={showSafeGuides}
        onToggleSafeGuides={() => setShowSafeGuides((v) => !v)}
        canvasTool={canvasTool}
        onChangeCanvasTool={setCanvasTool}
        onOpenPresets={() => setPresetsOpen(true)}
        onOpenMyDesigns={() => setMyDesignsOpen(true)}
        monidActive={monidActive}
        onOpenMonidSettings={() => {
          setSettingsInitialTab('monid');
          setSettingsOpen(true);
        }}
        hasApiKey={hasApiKey}
        onOpenApiKeys={() => {
          setSettingsInitialTab('llm');
          setSettingsOpen(true);
        }}
        isExporting={isExporting}
        onExport={handleExport}
        leftOpen={leftOpen}
        onToggleLeft={() =>
          setLeftOpen((prev) => {
            const next = !prev;
            if (next && typeof window !== 'undefined' && window.innerWidth < 1024) {
              setRightOpen(false);
            }
            return next;
          })
        }
        rightOpen={rightOpen}
        onToggleRight={() =>
          setRightOpen((prev) => {
            const next = !prev;
            if (next && typeof window !== 'undefined' && window.innerWidth < 1024) {
              setLeftOpen(false);
            }
            return next;
          })
        }
        onBrandClick={onBackToLanding}
      />

      {/* Non-blocking Error Banner */}
      {generationError ? (
        <div
          role="status"
          className="px-4 py-2 bg-[var(--danger-bg)] border-b border-[var(--danger)]/30 text-xs text-[var(--danger-ink)] flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <span>{generationError}</span>
          <div className="flex items-center gap-3 shrink-0">
            {!hasApiKey ? (
              <button
                type="button"
                onClick={() => {
                  setSettingsInitialTab('llm');
                  setSettingsOpen(true);
                }}
                className="font-semibold underline cursor-pointer"
              >
                Open API Keys
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setGenerationError(null)}
              aria-label="Dismiss error"
              className="p-0.5 hover:opacity-70 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Main 3-Zone Studio Body */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Tablet drawer backdrop */}
        {leftOpen || rightOpen ? (
          <div
            role="presentation"
            onClick={() => {
              setLeftOpen(false);
              setRightOpen(false);
            }}
            className="hidden md:block lg:hidden fixed inset-0 top-14 z-30 bg-[var(--overlay)]"
          />
        ) : null}

        {/* Left Sidebar: Prompt + Layers tabs. Desktop inline + resizable, tablet overlay drawer */}
        {leftOpen ? (
          <div
            data-testid="studio-left-panel"
            style={{ ["--left-panel-width" as string]: `${leftWidth}px` }}
            className="studio-left-panel hidden md:flex fixed top-14 bottom-0 left-0 z-40 h-auto bg-[var(--surface)] border-r border-[var(--line)] shadow-xl flex-col overflow-hidden shrink-0 lg:static lg:top-auto lg:bottom-auto lg:h-full lg:shadow-none"
          >
            <div className="flex items-center gap-1 px-2 py-1.5 border-b border-[var(--line)] bg-[var(--surface)] shrink-0">
              <button
                type="button"
                onClick={() => setLeftTab('prompt')}
                aria-pressed={leftTab === 'prompt'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  leftTab === 'prompt'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--ink)]'
                    : 'bg-transparent text-[var(--muted)] border-transparent hover:text-[var(--ink)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Prompt</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('layers')}
                aria-pressed={leftTab === 'layers'}
                data-testid="left-tab-layers"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  leftTab === 'layers'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--ink)]'
                    : 'bg-transparent text-[var(--muted)] border-transparent hover:text-[var(--ink)]'
                }`}
              >
                <LayersIcon className="w-3.5 h-3.5" />
                <span>Layers</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftOpen(false)}
                aria-label="Close left sidebar"
                className="lg:hidden ml-auto p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              {leftTab === 'prompt' ? (
                <DirectorSidebar
                  prompt={promptInput}
                  onChangePrompt={setPromptInput}
                  mode={generationMode}
                  onChangeMode={setGenerationMode}
                  messages={chatMessages}
                  attachedImages={attachedImages}
                  uploadingImage={uploadingChatImage}
                  onUploadImages={handleUploadChatImages}
                  onRemoveAttachedImage={handleRemoveAttachedImage}
                  onUseImageOnCanvas={handleUseImageOnCanvas}
                  isGenerating={isGenerating}
                  isResearching={isResearching}
                  streamedChars={streamedChars}
                  onSend={handleGenerate}
                  onCancelStream={stopAllStreams}
                  designControls={designControls}
                  controlsBusy={controlsBusy}
                  onApplyHeadline={handleApplyHeadline}
                  onApplyPalette={handleApplyPalette}
                  onApplyLayout={handleApplyLayout}
                />
              ) : (
                <LayersPanel
                  root={renderRoot}
                  selectedNodeId={selectedNodeId}
                  disabled={hasParseErrors}
                  onSelect={handleSelectNode}
                  onReorder={handleReorderNode}
                  onToggleHidden={handleToggleHidden}
                  onDuplicate={handleDuplicateNode}
                  onDelete={handleDeleteNode}
                  onAddBlock={handleAddBlock}
                />
              )}
            </div>
          </div>
        ) : null}

        {/* Desktop left panel resize handle */}
        {leftOpen ? (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize left panel"
            title="Drag to resize left panel"
            onPointerDown={(e) => {
              e.preventDefault();
              panelResizeRef.current = {
                side: 'left',
                startX: e.clientX,
                startWidth: leftWidth,
              };
              setResizingPanel('left');
            }}
            className="hidden lg:block w-1.5 shrink-0 cursor-col-resize bg-[var(--line)] hover:bg-[var(--accent)] transition-colors"
          />
        ) : null}

        {/* Center Stage: Precision Dot-Matrix Artboard */}
        <main
          ref={stageContainerRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          aria-label="Precision Artboard Stage"
          style={{ touchAction: 'none' }}
          className={`flex-1 min-w-0 min-h-0 relative egaku-dot-matrix flex items-center justify-center overflow-hidden ${
            isPanning
              ? 'cursor-grabbing'
              : canvasTool === 'pan'
              ? 'cursor-grab'
              : 'cursor-default'
          }`}
        >
          {/* Live Streaming OpenUI Lang Indicator Badge */}
          {isStreamingActive ? (
            <div
              role="status"
              className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] shadow-sm flex items-center gap-2 text-xs tabular-nums whitespace-nowrap max-w-[calc(100%-1.5rem)] truncate"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)] shrink-0" />
              <span>Streaming OpenUI Lang... ({streamedChars} chars)</span>
            </div>
          ) : null}

          {/* Export / Copy Progress Toast */}
          {toastMessage ? (
            <div
              role="status"
              data-testid="studio-toast"
              className="absolute top-3 right-3 z-20 px-3 py-1.5 bg-[var(--surface)] text-[var(--ink)] border border-[var(--ink)]/25 shadow-sm flex items-center gap-2 text-xs max-w-[min(420px,calc(100%-1.5rem))]"
            >
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                aria-label="Dismiss notification"
                className="text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : null}

          {/* Scaled & Panned Artboard Wrapper */}
          <div
            ref={canvasWrapperRef}
            data-testid="canvas-wrapper"
            className="relative shrink-0"
            style={{
              width: `${scaledBoardWidthPx}px`,
              height: `${scaledBoardHeightPx}px`,
              transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
              touchAction: 'none',
            }}
          >
            {/* Exportable Pure Fixed-Stage Artboard Surface */}
            <div
              ref={artboardCaptureRef}
              className="bg-[var(--surface)] shadow-[0_14px_38px_rgba(17,17,17,0.14)] ring-1 ring-[var(--ink)]/10"
              style={{
                width: `${formatSpec.width}px`,
                height: `${formatSpec.height}px`,
                transform: `scale(${effectiveZoom})`,
                transformOrigin: 'top left',
              }}
            >
              <EgakuCanvas
                root={renderRoot}
                fitMode="none"
                resolveMediaQuery={resolveMediaQuery}
              />
            </div>

            {/* Interactive selection / transform / inline-text / crop overlay (non-exported) */}
            <CanvasEditorOverlay
              wrapperRef={canvasWrapperRef}
              artboardCaptureRef={artboardCaptureRef}
              root={renderRoot}
              sourceCode={sourceCode}
              selectedNodeId={selectedNodeId}
              zoom={effectiveZoom}
              formatSpec={formatSpec}
              cropMode={cropMode}
              panMode={canvasTool === 'pan'}
              disabled={hasParseErrors}
              onSelect={handleSelectNode}
              onAdjust={handleAdjust}
              onUpdateProp={handleUpdateProp}
              onUpdateProps={handleUpdateProps}
            />

            {/* Non-Exported Safe Guides & Print Bleed Overlay */}
            {showSafeGuides ? (
              <div
                aria-hidden="true"
                data-testid="safe-guides-overlay"
                className="pointer-events-none absolute inset-0"
              >
                {/* Outer 3mm Bleed Boundary */}
                <div className="absolute -inset-2.5 border border-dashed border-[var(--danger)]/75" />
                {/* Inner 5% Safe Text Margin */}
                <div className="absolute inset-[5%] border border-dashed border-[var(--accent)]/85" />
                {/* Center Crosshairs */}
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[var(--ink)]/15" />
                <div className="absolute top-1/2 left-0 right-0 h-px bg-[var(--ink)]/15" />
                {/* Quiet Spec Readout */}
                <div className="absolute -top-6 left-0 text-[10px] tabular-nums text-[var(--danger)] bg-[var(--surface)]/90 px-1.5 py-0.5 border border-[var(--danger)]/35 whitespace-nowrap">
                  {formatSpec.width}×{formatSpec.height}px · 3mm Bleed &amp; Safe Margin
                </div>
              </div>
            ) : null}
          </div>

          {/* Bottom Floating Quick-Bar */}
          <div
            data-no-pan="true"
            className="no-scrollbar absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-[var(--surface)] border border-[var(--line)] rounded-xl shadow-sm px-1.5 py-1 flex items-center gap-0.5 sm:gap-1 max-w-[calc(100%-1rem)] overflow-x-auto"
            style={{ touchAction: 'pan-x' }}
          >
            {/* Mobile / Tablet Select & Hand Pan tool toggle */}
            <div
              role="group"
              aria-label="Canvas interaction tool"
              className="lg:hidden inline-flex items-center bg-[var(--wall)] border border-[var(--line)] rounded-lg p-0.5 gap-0.5 shrink-0"
            >
              <button
                type="button"
                onClick={() => setCanvasTool('select')}
                aria-pressed={canvasTool === 'select'}
                aria-label="Select tool"
                title="Select & edit elements"
                data-testid="mobile-tool-select"
                className={`inline-flex items-center justify-center w-7 h-7 rounded-md transition-colors cursor-pointer ${
                  canvasTool === 'select'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCanvasTool('pan')}
                aria-pressed={canvasTool === 'pan'}
                aria-label="Hand pan tool"
                title="Pan canvas"
                data-testid="mobile-tool-pan"
                className={`inline-flex items-center justify-center w-7 h-7 rounded-md transition-colors cursor-pointer ${
                  canvasTool === 'pan'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="lg:hidden h-4 w-px bg-[var(--line)] mx-0.5 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={handleReplayStream}
              aria-label={isStreamingReplay ? 'Stop replay' : 'Replay stream'}
              title={isStreamingReplay ? 'Stop replay' : 'Replay stream'}
              className={`inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:h-auto sm:px-2.5 sm:py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isStreamingReplay
                  ? 'bg-[var(--danger)] text-[var(--surface)]'
                  : 'text-[var(--ink)] hover:bg-[var(--wall)]'
              }`}
            >
              {isStreamingReplay ? (
                <>
                  <Square className="w-3.5 h-3.5 sm:w-3 sm:h-3 fill-current" />
                  <span className="hidden sm:inline">Stop replay</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 sm:w-3 sm:h-3 fill-current" />
                  <span className="hidden sm:inline">Replay stream</span>
                </>
              )}
            </button>

            <span className="hidden sm:inline h-4 w-px bg-[var(--line)] shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
              data-testid="undo-button"
              className="inline-flex items-center justify-center gap-1 w-8 h-8 sm:w-auto sm:h-auto sm:px-2 sm:py-1 rounded-lg text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--wall)] disabled:opacity-35 cursor-pointer disabled:cursor-default whitespace-nowrap shrink-0"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              aria-label="Redo"
              title="Redo (Ctrl+Shift+Z)"
              data-testid="redo-button"
              className="inline-flex items-center justify-center gap-1 w-8 h-8 sm:w-auto sm:h-auto sm:px-2 sm:py-1 rounded-lg text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--wall)] disabled:opacity-35 cursor-pointer disabled:cursor-default whitespace-nowrap shrink-0"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Redo</span>
            </button>

            <span className="hidden sm:inline h-4 w-px bg-[var(--line)] shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={handleQuickCopy}
              aria-label="Copy OpenUI Lang"
              title="Copy OpenUI Lang"
              className="inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:h-auto sm:px-2.5 sm:py-1 rounded-lg text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--wall)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedQuick ? (
                <Check className="w-3.5 h-3.5 text-[var(--success)]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {copiedQuick ? 'Copied' : 'Copy OpenUI Lang'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowSafeGuides((v) => !v)}
              aria-label="Toggle guides"
              aria-pressed={showSafeGuides}
              title="Toggle guides"
              className={`lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors shrink-0 cursor-pointer ${
                showSafeGuides
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--ink)] hover:bg-[var(--wall)]'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
            </button>

            <span
              data-testid="save-status"
              className="hidden md:inline text-[10px] text-[var(--muted)] px-1.5 whitespace-nowrap shrink-0"
            >
              {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved' : 'Autosave on'}
            </span>

            {panOffset.x !== 0 || panOffset.y !== 0 ? (
              <button
                type="button"
                onClick={() => setPanOffset({ x: 0, y: 0 })}
                aria-label="Center canvas"
                title="Center canvas"
                className="inline-flex items-center justify-center gap-1 w-8 h-8 sm:w-auto sm:h-auto sm:px-2 sm:py-1 rounded-lg text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--wall)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Center</span>
              </button>
            ) : null}
          </div>
        </main>

        {/* Desktop right panel resize handle */}
        {rightOpen ? (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize right panel"
            title="Drag to resize right panel"
            onPointerDown={(e) => {
              e.preventDefault();
              panelResizeRef.current = {
                side: 'right',
                startX: e.clientX,
                startWidth: rightWidth,
              };
              setResizingPanel('right');
            }}
            className="hidden lg:block w-1.5 shrink-0 cursor-col-resize bg-[var(--line)] hover:bg-[var(--accent)] transition-colors"
          />
        ) : null}

        {/* Right Panel: Inspector (schema controls) + CodeMirror code editor. Desktop resizable, tablet drawer */}
        {rightOpen ? (
          <div
            data-testid="studio-right-panel"
            style={{ ["--right-panel-width" as string]: `${rightWidth}px` }}
            className="studio-right-panel hidden md:flex fixed top-14 bottom-0 right-0 z-40 h-auto bg-[var(--surface)] border-l border-[var(--line)] shadow-xl shrink-0 lg:static lg:top-auto lg:bottom-auto lg:h-full lg:shadow-none lg:border-l-0"
          >
            <InspectorPanel
              sourceCode={sourceCode}
              root={renderRoot}
              parseResult={streamParseResult}
              diagnostics={parseDiagnostics}
              selectedNodeId={selectedNodeId}
              hasErrors={hasParseErrors && !isStreamingActive}
              cropMode={cropMode}
              activeTab={rightTab}
              onTabChange={setRightTab}
              onCodeChange={handleCodeChange}
              onPasteCode={handlePastedCode}
              onResetPreset={handleResetPreset}
              onUpdateProp={handleUpdateProp}
              onAdjust={handleAdjust}
              onResetAdjust={handleResetAdjust}
              onOpenImageDrawer={openImageDrawer}
              onToggleCropMode={() => setCropMode((v) => !v)}
              onRemoveBackground={handleRemoveBackground}
              backgroundRemovalBusy={backgroundBusyNodeId === selectedNodeId}
              onTweakDuotone={handleTweakDuotone}
              onNotify={(msg) => showToast(msg)}
              onCloseMobile={() => setRightOpen(false)}
              brandUrl={brandUrlInput}
              onChangeBrandUrl={setBrandUrlInput}
              monidEnabled={monidConfig.enabled}
              isResearching={isResearching}
              onRunResearch={handleRunResearch}
              researchBundle={researchBundle}
              pinnedImageUrls={pinnedImageUrls}
              onTogglePinImage={(url) =>
                setPinnedImageUrls((prev) =>
                  prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
                )
              }
              defaultAssetQuery={promptInput || lastPromptRef.current}
              onInjectAsset={handleInjectAsset}
            />
          </div>
        ) : null}
      </div>

      {/* Mobile bottom tabs + bottom sheet (full-screen for Create chat) */}
      {mobileSheet ? (
        <>
          {mobileSheet !== 'create' ? (
            <div
              role="presentation"
              onClick={() => setMobileSheet(null)}
              className="md:hidden fixed inset-0 z-40 bg-[var(--overlay)]"
            />
          ) : null}
          <section
            role="dialog"
            aria-modal="true"
            aria-label={`Studio ${mobileSheet}`}
            data-testid={`mobile-sheet-${mobileSheet}`}
            className={
              mobileSheet === 'create'
                ? 'md:hidden fixed inset-0 z-50 bg-[var(--surface)] flex flex-col overflow-hidden'
                : 'md:hidden fixed left-0 right-0 bottom-14 z-50 h-[min(72vh,560px)] bg-[var(--surface)] border-t border-[var(--line)] rounded-t-xl shadow-2xl flex flex-col overflow-hidden'
            }
          >
            {mobileSheet === 'edit' || mobileSheet === 'code' ? (
              <InspectorPanel
                sourceCode={sourceCode}
                root={renderRoot}
                parseResult={streamParseResult}
                diagnostics={parseDiagnostics}
                selectedNodeId={selectedNodeId}
                hasErrors={hasParseErrors && !isStreamingActive}
                cropMode={cropMode}
                activeTab={rightTab}
                onTabChange={(tab) => {
                  setRightTab(tab);
                  setMobileSheet(tab === 'code' ? 'code' : 'edit');
                }}
                onCodeChange={handleCodeChange}
                onPasteCode={handlePastedCode}
                onResetPreset={handleResetPreset}
                onUpdateProp={handleUpdateProp}
                onAdjust={handleAdjust}
                onResetAdjust={handleResetAdjust}
                onOpenImageDrawer={openImageDrawer}
                onToggleCropMode={() => setCropMode((v) => !v)}
                onRemoveBackground={handleRemoveBackground}
                backgroundRemovalBusy={backgroundBusyNodeId === selectedNodeId}
                onTweakDuotone={handleTweakDuotone}
                onNotify={(msg) => showToast(msg)}
                onCloseMobile={() => setMobileSheet(null)}
                brandUrl={brandUrlInput}
                onChangeBrandUrl={setBrandUrlInput}
                monidEnabled={monidConfig.enabled}
                isResearching={isResearching}
                onRunResearch={handleRunResearch}
                researchBundle={researchBundle}
                pinnedImageUrls={pinnedImageUrls}
                onTogglePinImage={(url) =>
                  setPinnedImageUrls((prev) =>
                    prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
                  )
                }
                defaultAssetQuery={promptInput || lastPromptRef.current}
                onInjectAsset={handleInjectAsset}
              />
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 px-3.5 py-3 border-b border-[var(--line)] shrink-0">
                  {mobileSheet === 'create' ? (
                    <button
                      type="button"
                      onClick={() => setMobileSheet(null)}
                      data-testid="mobile-chat-back-to-editor"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--ink)] bg-[var(--wall)] border border-[var(--line)] hover:border-[var(--muted)] cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Editor</span>
                    </button>
                  ) : (
                    <h2 className="text-sm font-semibold">Layers</h2>
                  )}
                  {mobileSheet === 'create' ? (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                      <img src="/favicon.svg" alt="" className="w-5 h-5 object-contain" />
                      <span>Studio chat</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setMobileSheet(null)}
                      aria-label="Close sheet"
                      className="p-1.5 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex-1 min-h-0 overflow-hidden">
                  {mobileSheet === 'create' ? (
                    <DirectorSidebar
                      prompt={promptInput}
                      onChangePrompt={setPromptInput}
                      mode={generationMode}
                      onChangeMode={setGenerationMode}
                      messages={chatMessages}
                      attachedImages={attachedImages}
                      uploadingImage={uploadingChatImage}
                      onUploadImages={handleUploadChatImages}
                      onRemoveAttachedImage={handleRemoveAttachedImage}
                      onUseImageOnCanvas={handleUseImageOnCanvas}
                      isGenerating={isGenerating}
                      isResearching={isResearching}
                      streamedChars={streamedChars}
                      onSend={handleGenerate}
                      onCancelStream={stopAllStreams}
                      designControls={designControls}
                      controlsBusy={controlsBusy}
                      onApplyHeadline={handleApplyHeadline}
                      onApplyPalette={handleApplyPalette}
                      onApplyLayout={handleApplyLayout}
                    />
                  ) : (
                    <LayersPanel
                      root={renderRoot}
                      selectedNodeId={selectedNodeId}
                      disabled={hasParseErrors}
                      onSelect={handleSelectNode}
                      onReorder={handleReorderNode}
                      onToggleHidden={handleToggleHidden}
                      onDuplicate={handleDuplicateNode}
                      onDelete={handleDeleteNode}
                      onAddBlock={handleAddBlock}
                    />
                  )}
                </div>
              </>
            )}
          </section>
        </>
      ) : null}

      <nav
        aria-label="Studio mobile tools"
        className="md:hidden min-h-14 shrink-0 grid grid-cols-4 border-t border-[var(--line)] bg-[var(--surface)] relative z-40 pb-[max(env(safe-area-inset-bottom),0.25rem)] pt-1"
      >
        {(
          [
            { id: 'create', label: 'Create', Icon: Sparkles },
            { id: 'layers', label: 'Layers', Icon: LayersIcon },
            { id: 'edit', label: 'Edit', Icon: SlidersHorizontal },
            { id: 'code', label: 'Code', Icon: Code2 },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = mobileSheet === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={`mobile-tab-${id}`}
              aria-pressed={active}
              onClick={() => {
                setMobileSheet((prev) => {
                  const next = prev === id ? null : id;
                  if (next === 'code') setRightTab('code');
                  else if (next === 'edit' && rightTab === 'code') setRightTab('inspect');
                  return next;
                });
              }}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[var(--accent)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
      <ImageDrawer
        key={imageTarget?.id ?? 'no-target'}
        open={imageDrawerOpen}
        onClose={() => setImageDrawerOpen(false)}
        targetLabel={
          imageTarget
            ? `${COMPONENT_LABELS[imageTarget.node.typeName] ?? imageTarget.node.typeName} · ${imageTarget.id}`
            : undefined
        }
        format={activeFormat}
        initialQuery={imageInitialQuery}
        onApplyImage={handleApplyImage}
        onOpenSettings={() => {
          setImageDrawerOpen(false);
          setSettingsInitialTab('images');
          setSettingsOpen(true);
        }}
      />

      <MyDesignsModal
        open={myDesignsOpen}
        onClose={() => setMyDesignsOpen(false)}
        currentDesignId={currentDesignId}
        currentTitle={currentTitle}
        onRenameCurrent={handleRenameCurrent}
        onOpenDesign={handleOpenSavedDesign}
        onNewDesign={handleNewDesign}
        onImportBundleText={handleImportBundleText}
        onNotify={(msg) => showToast(msg)}
      />

      <PresetsDrawer
        isOpen={presetsOpen}
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        onClose={() => setPresetsOpen(false)}
      />

      {pendingPaidRun ? (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[var(--overlay)] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="monid-approval-title"
        >
          <div
            data-testid="monid-approval-modal"
            className="w-full max-w-md bg-[var(--surface)] text-[var(--ink)] border border-[var(--ink)]/20 shadow-2xl p-5 space-y-3"
          >
            <h2 id="monid-approval-title" className="text-sm font-bold">
              Approve paid Monid run?
            </h2>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              Monid Discover and Inspect are complete. The next Run call is billed and will only
              proceed if you approve it within your per-research spend cap.
            </p>
            <div className="bg-[var(--wall)] border border-[var(--line)] p-3 text-xs space-y-1">
              <div className="truncate">
                <span className="text-[var(--muted)]">Tool:</span> {pendingPaidRun.tool}
              </div>
              <div>
                <span className="text-[var(--muted)]">
                  {pendingPaidRun.priceEstimated ? 'Estimated price:' : 'Price:'}
                </span>{' '}
                ${pendingPaidRun.priceUsd.toFixed(2)}
                {pendingPaidRun.priceEstimated ? ' (not published)' : ''}
              </div>
              <div>
                <span className="text-[var(--muted)]">Spent so far:</span> $
                {pendingPaidRun.spentSoFarUsd.toFixed(2)} / $
                {pendingPaidRun.spendCapUsd.toFixed(2)} cap
              </div>
            </div>
            <p className="text-[11px] text-[var(--muted)]">
              Skipping uses free public image providers (Wallhaven / Unsplash / Openverse /
              Wikimedia) and continues generation without this paid Run.
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                data-testid="monid-approval-deny"
                onClick={() => settlePaidRunApproval(false)}
                className="px-3 py-1.5 text-xs font-semibold bg-[var(--surface)] text-[var(--ink)] border border-[var(--ink)]/20 hover:border-[var(--ink)] cursor-pointer"
              >
                Skip paid run
              </button>
              <button
                type="button"
                data-testid="monid-approval-approve"
                onClick={() => settlePaidRunApproval(true)}
                className="px-3 py-1.5 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] border border-[var(--ink)] hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                Approve ${pendingPaidRun.priceUsd.toFixed(2)} run
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        byokSettings={byokSettings}
        onChangeByok={(next) => {
          setByokSettings(next);
          saveByokSettings(next);
        }}
        monidConfig={monidConfig}
        onChangeMonid={(next) => {
          setMonidConfig(next);
          saveMonidConfig(next);
        }}
        assetSettings={assetSettings}
        onChangeAssetSettings={(next) => {
          setAssetSettings(next);
          savePublicAssetSettings(next);
        }}
        initialTab={settingsInitialTab}
      />
    </div>
  );
};
