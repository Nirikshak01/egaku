import React, { useCallback, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { EditorialNavbar, type AppRoute } from '../components/EditorialNavbar';

export interface LandingPageProps {
  onNavigate: (route: AppRoute, anchorId?: string) => void;
}

const POSTER_BASE = '/posters/';

/** 12 unique posters balanced around the full viewport, filling widescreen gaps while keeping the center hero clear. */
const CANVAS_POSTERS: Array<{
  id: string;
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
  width: string;
  rotate: number;
  tape?: 'left' | 'center' | 'right';
  drift: 'a' | 'b' | 'c';
  duration: number;
  delay: number;
  depth: number;
  visibility?: string;
}> = [
  // Left band (staggered to fill mid-left space cleanly)
  {
    id: 'swiss-editorial',
    top: '9%',
    left: '1.8%',
    width: 'clamp(88px, min(11vw, 17.5vh), 178px)',
    rotate: -5,
    tape: 'center',
    drift: 'a',
    duration: 12.5,
    delay: -1.4,
    depth: 18,
  },
  {
    id: 'food-promo-poster',
    top: '40%',
    left: '11%',
    width: 'clamp(84px, min(10.5vw, 16.5vh), 168px)',
    rotate: 4,
    tape: 'left',
    drift: 'b',
    duration: 14.5,
    delay: -5.2,
    depth: 26,
    visibility: 'hidden sm:block',
  },
  {
    id: 'manga-cinema',
    bottom: '3.5%',
    left: '2.2%',
    width: 'clamp(88px, min(11vw, 17.5vh), 178px)',
    rotate: -4,
    tape: 'right',
    drift: 'c',
    duration: 13.8,
    delay: -3.1,
    depth: 16,
  },

  // Inner-left (top & bottom)
  {
    id: 'youtube-thumbnail',
    top: '11%',
    left: '18.5%',
    width: 'clamp(124px, min(15.2vw, 24vh), 248px)',
    rotate: 3,
    tape: 'right',
    drift: 'b',
    duration: 15.2,
    delay: -7.4,
    depth: 22,
    visibility: 'hidden md:block',
  },
  {
    id: 'anime-arch-cover',
    bottom: '6.5%',
    left: '23%',
    width: 'clamp(86px, min(10.6vw, 16.8vh), 170px)',
    rotate: 5,
    tape: 'center',
    drift: 'a',
    duration: 13.2,
    delay: -4.8,
    depth: 24,
    visibility: 'hidden md:block',
  },

  // Top-center (below nav box, above hero) & Bottom-center (below hero)
  {
    id: 'minimalist-logo-sheet',
    top: '9.5%',
    left: '44.5%',
    width: 'clamp(78px, min(9.8vw, 14.2vh), 152px)',
    rotate: -3,
    tape: 'center',
    drift: 'c',
    duration: 16,
    delay: -2.2,
    depth: 14,
    visibility: 'hidden sm:block',
  },
  {
    id: 'grid-car-editorial',
    bottom: '3%',
    left: '44.5%',
    width: 'clamp(80px, min(10vw, 14.8vh), 156px)',
    rotate: -4,
    tape: 'right',
    drift: 'a',
    duration: 14.2,
    delay: -6.1,
    depth: 15,
    visibility: 'hidden sm:block',
  },

  // Inner-right (top & bottom)
  {
    id: 'hardware-mixed-media',
    top: '10.5%',
    right: '19.5%',
    width: 'clamp(86px, min(10.6vw, 16.8vh), 170px)',
    rotate: 5,
    tape: 'left',
    drift: 'c',
    duration: 14.8,
    delay: -8.3,
    depth: 20,
    visibility: 'hidden md:block',
  },
  {
    id: 'anime-neon-split',
    bottom: '6.5%',
    right: '21.5%',
    width: 'clamp(86px, min(10.6vw, 16.8vh), 170px)',
    rotate: -5,
    tape: 'center',
    drift: 'b',
    duration: 12.8,
    delay: -3.7,
    depth: 25,
    visibility: 'hidden md:block',
  },

  // Right band (staggered to fill mid-right space cleanly)
  {
    id: 'anime-bento-zine',
    top: '9%',
    right: '2%',
    width: 'clamp(88px, min(11vw, 17.5vh), 178px)',
    rotate: 6,
    tape: 'left',
    drift: 'b',
    duration: 13.5,
    delay: -5.9,
    depth: 17,
  },
  {
    id: 'text-behind-subject',
    top: '40%',
    right: '10.5%',
    width: 'clamp(84px, min(10.5vw, 16.5vh), 168px)',
    rotate: -4,
    tape: 'center',
    drift: 'a',
    duration: 15.6,
    delay: -2.6,
    depth: 27,
    visibility: 'hidden sm:block',
  },
  {
    id: 'manifesto-story-type',
    bottom: '3.5%',
    right: '2%',
    width: 'clamp(88px, min(11vw, 17.5vh), 178px)',
    rotate: 5,
    tape: 'left',
    drift: 'c',
    duration: 14.1,
    delay: -9.0,
    depth: 19,
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const stage = stageRef.current;
    if (!stage || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    stage.style.setProperty('--px', nx.toFixed(4));
    stage.style.setProperty('--py', ny.toFixed(4));
  }, []);

  const handlePointerLeave = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty('--px', '0');
    stage.style.setProperty('--py', '0');
  }, []);

  return (
    <div className="h-dvh overflow-hidden bg-[var(--wall)] text-[var(--ink)] flex flex-col">
      <EditorialNavbar currentRoute="/" onNavigate={onNavigate} />

      <main className="flex-1 min-h-0 flex">
        <section
          aria-label="egaku overview"
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="relative flex-1 min-h-0 overflow-hidden bg-[var(--wall)] flex items-center justify-center"
        >
          <div
            ref={stageRef}
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 overflow-hidden"
            style={{ ['--px' as string]: '0', ['--py' as string]: '0' }}
          >
            {CANVAS_POSTERS.map((poster, idx) => (
              <div
                key={poster.id}
                className={`egaku-poster-motion-wrap absolute ${poster.visibility ?? ''}`}
                style={{
                  top: poster.top,
                  bottom: poster.bottom,
                  left: poster.left,
                  right: poster.right,
                  width: poster.width,
                  transform: `translate3d(calc(var(--px, 0) * ${poster.depth}px), calc(var(--py, 0) * ${poster.depth}px), 0)`,
                }}
              >
                <div
                  className="egaku-poster-enter"
                  style={{ animationDelay: `${idx * 45}ms` }}
                >
                  <div
                    className={`egaku-drift-${poster.drift}`}
                    style={{
                      animationDuration: `${poster.duration}s`,
                      animationDelay: `${poster.delay}s`,
                    }}
                  >
                    <div
                      className="egaku-canvas-poster relative"
                      style={{ transform: `rotate(${poster.rotate}deg)` }}
                    >
                      {poster.tape ? (
                        <span
                          className="egaku-canvas-tape"
                          style={{
                            left:
                              poster.tape === 'left'
                                ? '10px'
                                : poster.tape === 'right'
                                  ? 'auto'
                                  : '50%',
                            right: poster.tape === 'right' ? '10px' : 'auto',
                            transform:
                              poster.tape === 'left'
                                ? 'rotate(-14deg)'
                                : poster.tape === 'right'
                                  ? 'rotate(14deg)'
                                  : 'translateX(-50%) rotate(-2deg)',
                          }}
                        />
                      ) : null}
                      <img
                        src={`${POSTER_BASE}${poster.id}.webp`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className="w-full h-auto block"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="relative z-10 max-w-[720px] mx-auto px-4 text-center">
            <h1
              className="egaku-hero-enter mx-auto font-semibold tracking-[-0.03em] leading-[1.18] text-[var(--ink)]"
              style={{
                fontSize: 'clamp(1.6rem, 2.75vw, 2.45rem)',
                animationDelay: '60ms',
              }}
            >
              <span className="inline-flex flex-wrap sm:flex-nowrap items-center justify-center gap-x-2 gap-y-2 sm:whitespace-nowrap">
                <span>Design with</span>
                <span className="inline-flex items-center gap-1 h-[1.08em] pl-2 pr-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] overflow-visible align-middle relative top-[0.02em]">
                  <img
                    src="/favicon.svg"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="w-[1.56em] h-[1.56em] -ml-1.5 object-contain block shrink-0 select-none self-end relative -top-[0.1em]"
                  />
                  <span className="egaku-font-syne font-bold text-[0.74em] leading-none tracking-[-0.03em] text-[var(--ink)]">
                    Egaku
                  </span>
                </span>
                <span>in</span>
              </span>
              <span className="block mt-1">one sentence.</span>
            </h1>
            <p
              className="egaku-hero-enter mt-4 mx-auto max-w-[44ch] text-xs sm:text-sm leading-relaxed text-[var(--muted)]"
              style={{ animationDelay: '130ms' }}
            >
              Editable layouts, thumbnails and brand sheets — generated and fine-tuned right in your browser.
            </p>
            <div
              className="egaku-hero-enter mt-5 flex flex-wrap items-center justify-center gap-3"
              style={{ animationDelay: '200ms' }}
            >
              <button
                type="button"
                onClick={() => onNavigate('/studio')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
              >
                <span>Open studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/gallery')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)] transition-colors cursor-pointer"
              >
                <span>Browse gallery</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
