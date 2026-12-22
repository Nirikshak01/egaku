import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { EditorialNavbar, type AppRoute } from '../components/EditorialNavbar';
import { PresetThumbnail } from '../components/PresetThumbnail';
import { EGAKU_PRESETS } from '../engine/presets';

export interface LandingPageProps {
  onNavigate: (route: AppRoute, anchorId?: string) => void;
}

/** 20 curated posters (19 user-selected + swiss-editorial) filling desktop perimeter symmetrically (6 clean on mobile). */
const CANVAS_POSTERS: Array<{
  id: string;
  posClass: string;
  width: string;
  rotate: number;
  tape?: 'left' | 'center' | 'right';
  drift: 'a' | 'b' | 'c';
  duration: number;
  delay: number;
  centerX?: 'always' | 'mobile';
}> = [
  // Top band (7 on desktop; 3 crisp spaced posters on mobile below fixed navbar)
  {
    id: 'swiss-editorial',
    posClass: 'top-[max(74px,9%)] left-[2%] md:left-[1.4%]',
    width: 'clamp(76px, min(8.9vw, 13.8vh), 134px)',
    rotate: -5,
    tape: 'center',
    drift: 'a',
    duration: 18,
    delay: -1.4,
  },
  {
    id: 'podcast-episode-promo',
    posClass: 'hidden md:block top-[max(82px,10.5%)] left-[13%]',
    width: 'clamp(112px, min(12.2vw, 18.8vh), 182px)',
    rotate: 3,
    tape: 'right',
    drift: 'b',
    duration: 21,
    delay: -6.2,
  },
  {
    id: 'grid-car-editorial',
    posClass: 'top-[max(80px,9.5%)] left-1/2 md:left-[28.5%]',
    width: 'clamp(70px, min(7.9vw, 12.6vh), 118px)',
    rotate: -3,
    tape: 'center',
    drift: 'c',
    duration: 20,
    delay: -2.6,
    centerX: 'mobile',
  },
  {
    id: 'botanical-circuit',
    posClass: 'hidden md:block top-[max(74px,9%)] left-1/2',
    width: 'clamp(76px, min(8.4vw, 12.6vh), 124px)',
    rotate: 2,
    tape: 'center',
    drift: 'a',
    duration: 22,
    delay: -4.1,
    centerX: 'always',
  },
  {
    id: 'anime-arch-cover',
    posClass: 'hidden md:block top-[max(80px,9.5%)] right-[28.5%]',
    width: 'clamp(74px, min(8.1vw, 12.8vh), 120px)',
    rotate: 4,
    tape: 'left',
    drift: 'b',
    duration: 19,
    delay: -5.8,
  },
  {
    id: 'midnight-coupe',
    posClass: 'hidden md:block top-[max(82px,10.5%)] right-[13%]',
    width: 'clamp(112px, min(12.2vw, 18.8vh), 182px)',
    rotate: -3,
    tape: 'center',
    drift: 'c',
    duration: 21,
    delay: -7.5,
  },
  {
    id: 'ronin-fragments',
    posClass: 'top-[max(74px,9%)] right-[2%] md:right-[1.4%]',
    width: 'clamp(76px, min(8.9vw, 13.8vh), 134px)',
    rotate: 5,
    tape: 'left',
    drift: 'a',
    duration: 18.5,
    delay: -3.2,
  },

  // Mid band (6 flanking hero — 3 left, 3 right — filling empty side gaps cleanly)
  {
    id: 'red-sandstone',
    posClass: 'hidden sm:block top-[37.5%] left-[1.4%]',
    width: 'clamp(78px, min(8.5vw, 13.6vh), 128px)',
    rotate: 4,
    tape: 'left',
    drift: 'b',
    duration: 20.5,
    delay: -5.1,
  },
  {
    id: 'food-promo-poster',
    posClass: 'hidden lg:block top-[34%] left-[11.2%]',
    width: 'clamp(78px, min(8.2vw, 13vh), 122px)',
    rotate: -4,
    tape: 'center',
    drift: 'c',
    duration: 22.5,
    delay: -3.4,
  },
  {
    id: 'riso-red-cobalt-zine',
    posClass: 'hidden lg:block top-[50%] left-[20.4%]',
    width: 'clamp(72px, min(7.6vw, 12.2vh), 114px)',
    rotate: -5,
    tape: 'right',
    drift: 'a',
    duration: 21,
    delay: -6.8,
  },
  {
    id: 'chromatic-aura-10',
    posClass: 'hidden lg:block top-[50%] right-[20.4%]',
    width: 'clamp(72px, min(7.6vw, 12.2vh), 114px)',
    rotate: 5,
    tape: 'left',
    drift: 'b',
    duration: 21.5,
    delay: -2.9,
  },
  {
    id: 'archive-lookbook-26',
    posClass: 'hidden lg:block top-[34%] right-[11.2%]',
    width: 'clamp(78px, min(8.2vw, 13vh), 122px)',
    rotate: 4,
    tape: 'center',
    drift: 'a',
    duration: 22,
    delay: -8.1,
  },
  {
    id: 'monolith-form',
    posClass: 'hidden sm:block top-[37.5%] right-[1.4%]',
    width: 'clamp(78px, min(8.5vw, 13.6vh), 128px)',
    rotate: -4,
    tape: 'right',
    drift: 'c',
    duration: 20,
    delay: -2.1,
  },

  // Bottom band (7 on desktop; 3 crisp spaced posters on mobile)
  {
    id: 'anime-neon-split',
    posClass: 'bottom-[2.2%] left-[2%] md:left-[1.4%]',
    width: 'clamp(76px, min(8.9vw, 13.8vh), 134px)',
    rotate: -4,
    tape: 'right',
    drift: 'c',
    duration: 19.5,
    delay: -3.1,
  },
  {
    id: 'rangefinder-field-note',
    posClass: 'hidden sm:block bottom-[3%] left-[13%]',
    width: 'clamp(76px, min(8.5vw, 13.2vh), 128px)',
    rotate: 4,
    tape: 'center',
    drift: 'a',
    duration: 18.5,
    delay: -4.8,
  },
  {
    id: 'hangar-sunset-94',
    posClass: 'hidden md:block bottom-[2.2%] left-[28.5%]',
    width: 'clamp(64px, min(7vw, 11vh), 104px)',
    rotate: -3,
    tape: 'left',
    drift: 'b',
    duration: 20,
    delay: -7.2,
  },
  {
    id: 'design-moves',
    posClass: 'bottom-[2.4%] left-1/2',
    width: 'clamp(70px, min(7.6vw, 11.4vh), 112px)',
    rotate: -2,
    tape: 'center',
    drift: 'a',
    duration: 19.5,
    delay: -6.1,
    centerX: 'always',
  },
  {
    id: 'acid-botanical-rave',
    posClass: 'hidden md:block bottom-[2.4%] right-[28.5%]',
    width: 'clamp(74px, min(8.1vw, 12.6vh), 120px)',
    rotate: 3,
    tape: 'right',
    drift: 'c',
    duration: 20.5,
    delay: -1.9,
  },
  {
    id: 'text-behind-subject',
    posClass: 'hidden sm:block bottom-[3%] right-[13%]',
    width: 'clamp(76px, min(8.5vw, 13.2vh), 128px)',
    rotate: -4,
    tape: 'center',
    drift: 'b',
    duration: 18.5,
    delay: -3.7,
  },
  {
    id: 'manifesto-story-type',
    posClass: 'bottom-[2.2%] right-[2%] md:right-[1.4%]',
    width: 'clamp(66px, min(7.3vw, 11.4vh), 112px)',
    rotate: 4,
    tape: 'left',
    drift: 'a',
    duration: 19.5,
    delay: -9.0,
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const curatedPosters = useMemo(() => {
    const presetMap = new Map(EGAKU_PRESETS.map((preset) => [preset.id, preset]));
    return CANVAS_POSTERS.map((slot) => {
      const preset = presetMap.get(slot.id);
      return preset ? { ...slot, preset } : null;
    }).filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, []);

  const handleOpenPreset = (presetId: string) => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.pathname = '/studio';
      url.searchParams.set('preset', presetId);
      url.hash = '';
      window.history.pushState({}, '', url.toString());
      window.dispatchEvent(new PopStateEvent('popstate'));
      return;
    }
    onNavigate('/studio');
  };

  return (
    <div className="h-dvh overflow-hidden bg-[var(--wall)] text-[var(--ink)] flex flex-col">
      <EditorialNavbar currentRoute="/" onNavigate={onNavigate} />

      <main className="flex-1 min-h-0 flex">
        <section
          aria-label="egaku overview"
          className="relative flex-1 min-h-0 overflow-hidden bg-[var(--wall)] flex items-center justify-center"
        >
          <div
            aria-hidden="true"
            className="select-none absolute inset-0 overflow-hidden pointer-events-none"
          >
            {curatedPosters.map((poster, idx) => (
              <div
                key={poster.id}
                className={`absolute ${poster.posClass} hover:z-[5] ${
                  poster.centerX === 'always'
                    ? '-translate-x-1/2'
                    : poster.centerX === 'mobile'
                      ? '-translate-x-1/2 md:translate-x-0'
                      : ''
                }`}
                style={{ width: poster.width }}
              >
                <div
                  className={`egaku-poster-enter egaku-drift-${poster.drift}`}
                  style={{
                    animationDelay: `${idx * 35}ms, ${poster.delay}s`,
                    animationDuration: `0.62s, ${poster.duration}s`,
                  }}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => handleOpenPreset(poster.preset.id)}
                    className="egaku-canvas-poster pointer-events-auto relative block w-full text-left cursor-pointer"
                    style={{ ['--poster-rot' as string]: `${poster.rotate}deg` }}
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
                    <div className="w-full overflow-hidden bg-white">
                      <PresetThumbnail
                        preset={poster.preset}
                        eager
                        fitMode="width"
                        className="w-full"
                      />
                    </div>
                  </button>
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
