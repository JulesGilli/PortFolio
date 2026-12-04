import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Lines } from './Mark';
import { useReveal, useTone } from './scroll';
import { LangHint } from '../components/ui/LangHint';
import { INDEXED, PLAYABLE_HERE, shotSrc, type Game } from '../data/games';

const GAMES = INDEXED.filter((g) => g.slug !== 'speed-typo');

/** The word that changes: each letter comes into focus, one after the other. */
function Rotating({ words }: { words: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (words.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % words.length), 2600);
    return () => window.clearInterval(id);
  }, [words.length]);
  const word = words[i] ?? '';
  return (
    <span key={word} className="d-swap inline-block whitespace-nowrap" aria-live="off">
      {[...word].map((c, k) => (
        <span key={k} style={{ '--i': k } as CSSProperties}>
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </span>
  );
}

/** A strip of captures from every game, running sideways. Each one opens its game. */
function Strip({ onOpen }: { onOpen: (g: Game) => void }) {
  const frames = GAMES.flatMap((g) => g.shots.slice(0, g.featured ? 2 : 1).map((s) => ({ g, s })));
  const loop = [...frames, ...frames];
  return (
    <div className="d-marquee-wrap overflow-hidden">
      <ul className="d-marquee" style={{ '--d-dur': `${frames.length * 6}s` } as CSSProperties}>
        {loop.map(({ g, s }, i) => (
          <li key={i} className="shrink-0" aria-hidden={i >= frames.length || undefined}>
            <button
              type="button"
              onClick={() => onOpen(g)}
              tabIndex={i >= frames.length ? -1 : undefined}
              className="block h-[clamp(150px,25svh,240px)] overflow-hidden bg-[#121212]"
              style={{ aspectRatio: `${s.w} / ${s.h}` }}
              aria-label={g.title}
            >
              <img
                src={shotSrc(g.slug, s, 800)}
                alt=""
                width={s.w}
                height={s.h}
                loading={i < 6 ? 'eager' : 'lazy'}
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Hero({ onOpen }: { onOpen: (g: Game) => void }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref, 0);
  const section = useRef<HTMLElement>(null);
  useTone(section, 'light');
  const before = t('duo.hero.before', { returnObjects: true }) as string[];
  const words = t('duo.hero.words', { returnObjects: true }) as string[];
  const after = t('duo.hero.after', { returnObjects: true }) as string[];
  const lines = [...before, <Rotating key="w" words={words} />, ...after];

  return (
    <section ref={section} id="hero" className="relative flex min-h-[100svh] flex-col pt-14 md:pt-16" aria-labelledby="hero-title">
      <LangHint />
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
      <Strip onOpen={onOpen} />
    </section>
  );
}
