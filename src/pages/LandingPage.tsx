import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Play, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import type { ElementNode } from '@openuidev/lang-core';
import { EditorialNavbar, type AppRoute } from '../components/EditorialNavbar';
import { EgakuLogo } from '../components/EgakuLogo';
import { EgakuCanvas } from '../engine/EgakuCanvas';
import { updateNodePropInProgram } from '../engine/edits';
import {
  createEgakuStreamingParser,
  parseEgakuProgram,
} from '../engine/parser';
import { EGAKU_PRESETS } from '../engine/presets';
import { updateCanvasFormatInProgram } from '../engine/programTransforms';
import { FORMAT_SPECS, type CanvasFormat } from '../engine/types';

export interface LandingPageProps {
  onNavigate: (route: AppRoute, anchorId?: string) => void;
  onOpenPresetInStudio: (presetId: string) => void;
}

type GalleryCategory =
  | 'Anime'
  | 'Editorial'
  | 'Product'
  | 'Food'
  | 'Event'
  | 'Thumbnail'
  | 'Logo';

const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Anime',
  'Editorial',
  'Product',
  'Food',
  'Event',
  'Thumbnail',
  'Logo',
];

const PRESET_CATEGORIES: Record<string, GalleryCategory[]> = {
  'anime-neon-split': ['Anime'],
  'anime-arch-cover': ['Anime'],
  'anime-bento-zine': ['Anime'],
  'swiss-editorial': ['Editorial', 'Event'],
  'text-behind-subject': ['Editorial'],
  'grid-car-editorial': ['Editorial', 'Product'],
  'hardware-mixed-media': ['Product', 'Editorial'],
  'food-promo-poster': ['Food'],
  'manga-cinema': ['Event', 'Editorial'],
  'manifesto-story-type': ['Event', 'Editorial'],
  'youtube-thumbnail': ['Thumbnail'],
  'minimalist-logo-sheet': ['Logo', 'Product'],
};

const POSTER_BASE = '/posters/';

/** Six straight columns. Columns 1-3 show on mobile, 1-4 on tablet, all 6 on desktop. */
const WALL_COLUMNS: Array<{ ids: string[]; visibility: string }> = [
  { ids: ['anime-neon-split', 'swiss-editorial', 'food-promo-poster'], visibility: 'flex' },
  { ids: ['hardware-mixed-media', 'anime-arch-cover', 'youtube-thumbnail'], visibility: 'flex' },
  { ids: ['manga-cinema', 'minimalist-logo-sheet', 'text-behind-subject'], visibility: 'flex' },
  { ids: ['grid-car-editorial', 'anime-bento-zine', 'food-promo-poster'], visibility: 'hidden md:flex' },
  { ids: ['manifesto-story-type', 'anime-neon-split', 'swiss-editorial'], visibility: 'hidden xl:flex' },
  { ids: ['anime-arch-cover', 'hardware-mixed-media', 'manga-cinema'], visibility: 'hidden xl:flex' },
];

const DEMO_PROGRAM = EGAKU_PRESETS[0].program;
const DEMO_ACCENTS = ['#D92B2B', '#2B4BFF', '#0F766E', '#111111'];
const DEMO_FORMATS: Array<{ id: CanvasFormat; label: string }> = [
  { id: 'poster-2x3', label: 'Poster 2:3' },
  { id: 'thumb-16x9', label: 'Thumbnail 16:9' },
  { id: 'banner-3x1', label: 'Banner 3:1' },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  onOpenPresetInStudio,
}) => {
  const [activeCategory, setActiveCategory] = useState<'All' | GalleryCategory>('All');
  const [demoProgram, setDemoProgram] = useState<string>(DEMO_PROGRAM);
  const [demoDisplayCode, setDemoDisplayCode] = useState<string>('');
  const [demoRoot, setDemoRoot] = useState<ElementNode | null>(null);
  const [demoStreaming, setDemoStreaming] = useState<boolean>(false);
  const [demoHeadline, setDemoHeadline] = useState<string>('FORM FOLLOWS GRID');
  const demoTimerRef = useRef<number | null>(null);
  const demoParserRef = useRef(createEgakuStreamingParser());
  const demoSectionRef = useRef<HTMLElement | null>(null);
  const demoHasAutoStartedRef = useRef<boolean>(false);

  const clearDemoTimer = useCallback(() => {
    if (demoTimerRef.current !== null) {
      window.clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }
  }, []);

  const startDemoStream = useCallback(() => {
    clearDemoTimer();
    const fullText = DEMO_PROGRAM;
    demoParserRef.current = createEgakuStreamingParser();
    setDemoStreaming(true);
    setDemoHeadline('FORM FOLLOWS GRID');
    setDemoProgram(DEMO_PROGRAM);
    setDemoDisplayCode('');
    setDemoRoot(null);
    const initial = demoParserRef.current.set('', false);
    setDemoRoot(initial.root ?? null);

    let cursor = 0;
    const charsPerTick = 26;
    demoTimerRef.current = window.setInterval(() => {
      cursor = Math.min(fullText.length, cursor + charsPerTick);
      const slice = fullText.slice(0, cursor);
      const done = cursor >= fullText.length;
      setDemoDisplayCode(slice);
      const parsed = demoParserRef.current.set(slice, done);
      if (parsed.root) setDemoRoot(parsed.root);
      if (done) {
        clearDemoTimer();
        setDemoStreaming(false);
        const finalParsed = parseEgakuProgram(fullText);
        setDemoRoot(finalParsed.root ?? null);
        setDemoProgram(fullText);
        setDemoDisplayCode(fullText);
      }
    }, 22);
  }, [clearDemoTimer]);

  useEffect(() => {
    return () => clearDemoTimer();
  }, [clearDemoTimer]);

  useEffect(() => {
    const el = demoSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      if (!demoHasAutoStartedRef.current) {
        demoHasAutoStartedRef.current = true;
        startDemoStream();
      }
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !demoHasAutoStartedRef.current) {
          demoHasAutoStartedRef.current = true;
          startDemoStream();
        }
      },
      { threshold: 0.28 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [startDemoStream]);

  const parsedGallery = useMemo(
    () =>
      EGAKU_PRESETS.map((preset) => ({
        preset,
        categories: PRESET_CATEGORIES[preset.id] ?? ['Editorial'],
        spec: FORMAT_SPECS[preset.format] ?? FORMAT_SPECS['poster-2x3'],
      })),
    []
  );

  const visibleGallery = useMemo(
    () =>
      parsedGallery.filter(
        (item) => activeCategory === 'All' || item.categories.includes(activeCategory)
      ),
    [activeCategory, parsedGallery]
  );

  const applyDemoProgram = (next: string) => {
    setDemoProgram(next);
    setDemoDisplayCode(next);
    const parsed = parseEgakuProgram(next);
    setDemoRoot(parsed.root ?? demoRoot);
  };

  const handleDemoHeadline = (value: string) => {
    setDemoHeadline(value);
    const next = updateNodePropInProgram(
      demoProgram,
      'heroTitle',
      'text',
      value.trim() ? value.toUpperCase() : 'FORM FOLLOWS GRID'
    );
    applyDemoProgram(next);
  };

  const handleDemoAccent = (color: string) => {
    let next = updateNodePropInProgram(demoProgram, 'subTitle', 'color', color);
    next = updateNodePropInProgram(next, 'shapeOne', 'color', color);
    applyDemoProgram(next);
  };

  const handleDemoFormat = (format: CanvasFormat) => {
    const next = updateCanvasFormatInProgram(demoProgram, format);
    applyDemoProgram(next);
  };

  const watchItStream = () => {
    const el = document.getElementById('demo');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    demoHasAutoStartedRef.current = true;
    startDemoStream();
  };

  return (
    <div className="min-h-screen bg-[var(--wall)] text-[var(--ink)] flex flex-col">
      <EditorialNavbar currentRoute="/" onNavigate={onNavigate} />

      <main className="flex-1">
        {/* Hero: straight poster wall with radial fade behind the headline */}
        <section
          aria-label="egaku overview"
          className="relative overflow-hidden border-b border-[var(--line)] bg-[var(--wall)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute inset-0 grid grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4 px-4 subtle-wall-dim">
              {WALL_COLUMNS.map((column, colIdx) => (
                <div
                  key={colIdx}
                  className={`${column.visibility} relative h-full overflow-hidden flex-col`}
                >
                  <div
                    className={`egaku-wall-track flex flex-col ${
                      colIdx % 2 === 0 ? '' : 'egaku-wall-track-reverse'
                    }`}
                    style={{ animationDuration: `${72 + (colIdx % 3) * 10}s` }}
                  >
                    {[0, 1].map((copy) => (
                      <div key={copy} className="flex flex-col gap-4 pb-4">
                        {column.ids.map((id, itemIdx) => (
                          <img
                            key={`${copy}-${id}-${itemIdx}`}
                            src={`${POSTER_BASE}${id}.webp`}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                            className="w-full h-auto block bg-[var(--surface)] border border-[var(--line)]"
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="absolute inset-0 hero-radial-fade" />
          </div>

          <div className="relative z-10 max-w-[960px] mx-auto px-4 sm:px-6 py-28 sm:py-36 lg:py-44 text-center">
            <h1
              className="mx-auto max-w-[17ch] font-semibold tracking-[-0.035em] leading-[1.02] text-[var(--ink)]"
              style={{ fontSize: 'clamp(2.4rem, 5.2vw, 4.4rem)', textWrap: 'balance' }}
            >
              Design at the speed of a sentence.
            </h1>
            <p className="mt-5 mx-auto max-w-[56ch] text-base sm:text-lg leading-relaxed text-[var(--muted)]">
              egaku streams editable posters, thumbnails and brand sheets in OpenUI Lang, right in your browser.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/studio')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <span>Open studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={watchItStream}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Watch it stream</span>
              </button>
            </div>
          </div>
        </section>

        {/* Live demo: code streams, poster builds, then can be edited */}
        <section
          id="demo"
          ref={demoSectionRef}
          className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-[var(--line)] scroll-mt-16"
        >
          <div className="max-w-[660px] mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Watch the code become a poster.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--muted)] leading-relaxed">
              A complete OpenUI Lang program streams in, the artboard builds as it arrives, and
              then you can reshape it without leaving the page.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-[var(--surface)] border border-[var(--line)] rounded-lg overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--line)]">
                <span className="text-sm font-semibold">OpenUI Lang</span>
                <div className="flex items-center gap-2">
                  <span
                    data-testid="landing-demo-status"
                    className="text-xs text-[var(--muted)] tabular-nums"
                  >
                    {demoStreaming ? 'Streaming…' : demoRoot ? 'Ready to edit' : 'Waiting to stream'}
                  </span>
                  <button
                    type="button"
                    onClick={startDemoStream}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[var(--line)] hover:border-[var(--muted)] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay</span>
                  </button>
                </div>
              </div>
              <pre className="p-4 h-[360px] sm:h-[420px] overflow-auto text-[11px] leading-relaxed bg-[var(--wall)] text-[var(--ink)]">
                <code data-testid="landing-demo-code">
                  {demoDisplayCode || '// waiting for stream…'}
                  {demoStreaming ? <span className="egaku-demo-caret" /> : null}
                </code>
              </pre>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center gap-5">
              <div
                data-testid="landing-demo-poster"
                className="w-full max-w-[380px] bg-[var(--surface)] border border-[var(--line)] shadow-sm"
              >
                {demoRoot ? (
                  <EgakuCanvas root={demoRoot} />
                ) : (
                  <div className="aspect-[2/3] grid place-items-center text-xs text-[var(--muted)] bg-[var(--surface)]">
                    Building the artboard…
                  </div>
                )}
              </div>

              <div
                className={`w-full max-w-[420px] space-y-3 transition-opacity ${
                  demoStreaming ? 'opacity-50 pointer-events-none' : 'opacity-100'
                }`}
                aria-disabled={demoStreaming}
              >
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--muted)]">Headline</span>
                  <input
                    type="text"
                    value={demoHeadline}
                    onChange={(e) => handleDemoHeadline(e.target.value)}
                    data-testid="landing-demo-headline"
                    className="w-full px-3 py-2 text-sm bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2" role="group" aria-label="Accent color">
                    <span className="text-xs font-medium text-[var(--muted)]">Accent</span>
                    {DEMO_ACCENTS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => handleDemoAccent(color)}
                        aria-label={`Use accent ${color}`}
                        className="w-6 h-6 rounded-full border border-[var(--line)] cursor-pointer"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2" role="group" aria-label="Format">
                    <span className="text-xs font-medium text-[var(--muted)]">Format</span>
                    {DEMO_FORMATS.map((fmt) => {
                      const active =
                        (demoRoot?.props?.format as string | undefined) === fmt.id;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => handleDemoFormat(fmt.id)}
                          aria-pressed={active}
                          className={`px-2 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                              : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPresetInStudio('swiss-editorial')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] cursor-pointer"
                >
                  <span>Continue in studio</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Filterable gallery */}
        <section
          id="showcase"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-[var(--line)] scroll-mt-16"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="max-w-[620px]">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                A gallery you can open and edit.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--muted)] leading-relaxed">
                Every piece is a live OpenUI Lang program. Filter by format and open any artwork
                in the studio.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/studio')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer self-start md:self-auto"
            >
              <span>Open blank studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div
            role="group"
            aria-label="Filter gallery by category"
            className="flex flex-wrap items-center gap-2 mb-8"
          >
            {(['All', ...GALLERY_CATEGORIES] as const).map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  data-testid={`gallery-filter-${category.toLowerCase()}`}
                  aria-pressed={active}
                  onClick={() => setActiveCategory(category)}
                  className={`px-3 py-1.5 text-sm font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                      : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)] hover:border-[var(--muted)]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleGallery.map(({ preset, categories, spec }) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`gallery-card-${preset.id}`}
                onClick={() => onOpenPresetInStudio(preset.id)}
                className="group text-left bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--muted)] transition-colors rounded-lg overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/5] overflow-hidden bg-[var(--wall)]">
                  <img
                    src={`${POSTER_BASE}${preset.id}.webp`}
                    alt={preset.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.015]"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                    <span>{categories.join(' · ')}</span>
                    <span>{spec.label}</span>
                  </div>
                  <h3 className="text-base font-semibold leading-snug">
                    {preset.title}
                  </h3>
                  <p className="text-sm text-[var(--muted)] leading-relaxed flex-1">
                    {preset.description}
                  </p>
                  <span className="pt-2 text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] inline-flex items-center gap-1.5">
                    Open in studio
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* How Monid is used */}
        <section
          id="monid"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-[var(--line)] scroll-mt-16"
        >
          <div className="max-w-[680px] mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              How Monid is used.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--muted)] leading-relaxed">
              Add a Monid key in settings and egaku can research a brand URL or topic before it
              writes the design program.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <article className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-3">
              <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--wall)] text-[var(--ink)]">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-base font-semibold">Discover and inspect</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Monid finds the tools that fit the request and inspects their inputs before any
                paid call is made.
              </p>
            </article>
            <article className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-3">
              <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--wall)] text-[var(--ink)]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="text-base font-semibold">Approve every paid run</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Before a billed run, egaku shows the price, what has already been spent, and your
                per-research spend cap so you can skip or approve it.
              </p>
            </article>
            <article className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-3">
              <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--wall)] text-[var(--ink)]">
                <Check className="w-4 h-4" />
              </div>
              <h3 className="text-base font-semibold">Keep working without it</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Without a Monid key, the studio still searches Wallhaven, Unsplash, Openverse,
                Wikimedia Commons and Iconify for real images and icons. If Monid is configured but
                fails, egaku falls back to Wallhaven first.
              </p>
            </article>
          </div>
        </section>

        {/* How keys are handled */}
        <section
          id="keys"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-b border-[var(--line)] scroll-mt-16"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Your keys stay with you.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--muted)] leading-relaxed">
                egaku is local-first. Presets and canvas editing work with no API key at all, and
                keys you add are kept in your browser rather than on a server.
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <article className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-2">
                <h3 className="text-base font-semibold">Local storage only</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  LLM and Monid keys are saved in this browser&apos;s local storage. You can clear
                  them at any time from the API keys dialog.
                </p>
              </article>
              <article className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-2">
                <h3 className="text-base font-semibold">Direct from your browser</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  LLM and Monid calls go straight from your browser to the provider you configure.
                  egaku has no backend server, database or proxy in the middle.
                </p>
              </article>
              <article className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-2">
                <h3 className="text-base font-semibold">Images and searches from your IP</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  Wallpaper searches and remote artwork load in your browser from your own IP.
                  Unsplash, Openverse, Wikimedia and Iconify are called directly; keyless Wallhaven
                  searches use the CORS-enabled r.jina.ai reader from your browser.
                </p>
              </article>
              <article className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-6 space-y-2">
                <h3 className="text-base font-semibold">Background removal on device</h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  Cutouts run locally in your browser with Transformers.js. Photos are never
                  uploaded to an egaku server for background removal.
                </p>
              </article>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              aria-label="egaku home"
              className="inline-flex items-center text-[var(--ink)] cursor-pointer"
            >
              <EgakuLogo size={20} variant={1} wordmarkClassName="font-semibold text-lg leading-none" />
            </button>
            <nav aria-label="Footer" className="flex flex-wrap items-center gap-4 text-sm text-[var(--muted)]">
              <button
                type="button"
                onClick={() => onNavigate('/studio')}
                className="hover:text-[var(--ink)] cursor-pointer"
              >
                Studio
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/docs')}
                className="hover:text-[var(--ink)] cursor-pointer"
              >
                Docs
              </button>
              <a
                href="https://github.com/Nirikshak01/egaku"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--ink)]"
              >
                GitHub
              </a>
            </nav>
          </div>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            Poster artwork is rendered by the egaku engine from OpenUI Lang programs. Photography
            and illustration via Wallhaven, Unsplash, Openverse, Wikimedia Commons and Iconify.
            Background removal uses ModNet via Transformers.js.
          </p>
        </div>
      </footer>
    </div>
  );
};
