import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Lines } from './Mark';
import { useReveal, useTone } from './scroll';
import { LangHint } from '../components/ui/LangHint';
import { INDEXED, PLAYABLE_HERE, bySlug, shotSrc, type Game, type Slug } from '../data/games';

const GAMES = INDEXED.filter((g) => g.slug !== 'speed-typo');
const BASE = import.meta.env.BASE_URL;

/**
 * Behind each word of the cover, the game it describes (same order as duo.hero.words).
 * `video`: a short muted loop under public/videos/hero/ (mp4, about 5 s, ~1 MB), cut from the
 * game's own trailer; `poster` is its first frame, so the switch never flashes.
 * Until a game has one, its capture stands in, slowly zooming.
 */
const BEHIND: { slug: Slug; shot: number; video?: string; poster?: string }[] = [
  // Trailer 3, 0:22 to 0:27.6: the black rectangle comes down the corridor, then is gone (cropped above the subtitles)
  { slug: 'hors-antenne', shot: 0, video: 'videos/hero/hors-antenne.mp4', poster: 'videos/hero/hors-antenne.webp' },
  // the trailer, 0:27.6 to 0:32: sunset from the cliff, slowed to 0.83x
  { slug: 'feel', shot: 0, video: 'videos/hero/feel.mp4', poster: 'videos/hero/feel.webp' },
  { slug: 'color-gap', shot: 0 },
];

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The word that changes: each letter comes into focus, one after the other. */
function Word({ word }: { word: string }) {
  // long words shrink so they never leave a phone's screen
  const size = `min(1em, ${(94 / Math.max(1, word.length * 0.5)).toFixed(2)}vw)`;
  return (
    <span key={word} className="d-swap inline-block whitespace-nowrap" style={{ fontSize: size }}>
      {[...word].map((c, k) => (
        <span key={k} style={{ '--i': k } as CSSProperties}>
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </span>
  );
}

/** The game behind the words: its video if there is one, else its capture. Only the current one plays. */
function Behind({ game, shot, video, poster: posterFile, on, first }: { game: Game; shot: number; video?: string; poster?: string; on: boolean; first: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const s = game.shots[shot] ?? game.shots[0];
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (on && !still()) {
      v.currentTime = 0; // each time its word comes back, the same moment
      v.play().catch(() => {
        /* autoplay refused: the poster stays */
      });
    } else v.pause();
  }, [on]);
  const poster = posterFile ? `${BASE}${posterFile}` : s ? shotSrc(game.slug, s, 1600) : undefined;
  return (
    <div className={`absolute inset-0 transition-opacity duration-1000 ${on ? 'opacity-100' : 'opacity-0'}`} aria-hidden>
      {video ? (
        <video ref={ref} src={`${BASE}${video}`} poster={poster} muted loop playsInline preload={on || first ? 'auto' : 'metadata'} className="h-full w-full object-cover" />
      ) : (
        poster && <img src={poster} alt="" decoding="async" className={`h-full w-full object-cover ${on ? 'd-zoom' : ''}`} />
      )}
    </div>
  );
}

export function Hero({ onOpen }: { onOpen: (g: Game) => void }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  useReveal(ref, 0);
  useTone(section, 'light');
  const before = t('duo.hero.before', { returnObjects: true }) as string[];
  const words = t('duo.hero.words', { returnObjects: true }) as string[];
  const after = t('duo.hero.after', { returnObjects: true }) as string[];
  const n = Math.min(words.length, BEHIND.length);
  const [i, setI] = useState(0);

  useEffect(() => {
    if (n < 2 || still()) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % n), 4200);
    return () => window.clearInterval(id);
  }, [n]);

  const current = bySlug(BEHIND[i]?.slug ?? '');
  const lines = [...before, <Word key="w" word={words[i] ?? ''} />, ...after];

  return (
    <section
      ref={section}
      id="hero"
      className="relative flex min-h-[100svh] flex-col overflow-hidden bg-[#121212] pt-14 text-[#f2efe6] md:pt-16"
      style={{ '--ink': '#f2efe6', '--ink2': 'rgba(242, 239, 230, 0.7)' } as CSSProperties}
      aria-labelledby="hero-title"
    >
      {BEHIND.slice(0, n).map((b, k) => {
        const g = bySlug(b.slug);
        return g ? <Behind key={b.slug} game={g} shot={b.shot} video={b.video} poster={b.poster} on={k === i} first={k === 0} /> : null;
      })}
      {/* a flat veil, so the words read on any frame */}
      <div className="absolute inset-0 bg-[#121212]/45" aria-hidden />

      <div className="relative">
        <LangHint />
      </div>
      <div className="d-pad relative flex flex-1 flex-col items-center justify-center py-10">
        <h1 id="hero-title" ref={ref as never} className="d-rise d-display d-hero text-center">
          <span className="sr-only">
            Jules Gilli — {[...before, words[0], ...after].join(' ')}
          </span>
          <span aria-hidden>
            <Lines lines={lines} />
          </span>
        </h1>
        <p className="d-small mt-8 whitespace-pre-line text-center md:absolute md:left-[6%] md:top-1/2 md:mt-0 md:-translate-y-1/2 md:text-left lg:left-[9%]">
          {t('duo.hero.left')}
        </p>
        <p className="d-small mt-3 whitespace-pre-line text-center md:absolute md:right-[6%] md:top-1/2 md:mt-0 md:-translate-y-1/2 md:text-right lg:right-[9%]">
          {t('duo.hero.right', { games: GAMES.length, playable: PLAYABLE_HERE })}
        </p>
      </div>

      {current && (
        <div className="d-pad relative flex items-end justify-between gap-4 pb-6">
          <button type="button" onClick={() => onOpen(current)} className="d-label d-square text-left hover:underline">
            {t('duo.hero.behind', { title: current.title, year: current.year ?? '' })}
          </button>
          <a href="#musee" className="d-label hover:underline">
            {t('duo.hero.enter')} ↓
          </a>
        </div>
      )}
    </section>
  );
}
