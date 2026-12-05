import { useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Lines, Mark } from './Mark';
import { step, useReveal, useScrollProgress } from './scroll';
import { usePlayer } from '../components/ui/Player';
import { GAMES, PLAYABLE_HERE, cahierOf, shotSrc } from '../data/games';
import { Glyph } from '../components/ui/Glyph';

const PLAYABLE = GAMES.filter((g) => g.build && g.slug !== 'speed-typo');

/**
 * Pinned while it scrolls: the mark splits down the middle and opens onto the games that
 * play in this page, one frame each, printed in that game's inks. Then it closes again.
 */
export function Reel() {
  const { t } = useTranslation();
  const { play } = usePlayer();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [frame, setFrame] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  useReveal(title);

  useScrollProgress(section, (p) => {
    // reduced motion: no pinning, the window stays open on the first game
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const o = still ? 1 : Math.min(step(0.04, 0.2, p), 1 - step(0.84, 0.97, p));
    stage.current?.style.setProperty('--open', o.toFixed(4));
    const f = still ? 0 : Math.min(PLAYABLE.length - 1, Math.max(0, Math.floor(((p - 0.2) / 0.64) * PLAYABLE.length)));
    setFrame(f);
    setIsOpen(o > 0.6);
  });

  const lines = t('duo.reel.title', { returnObjects: true, n: PLAYABLE_HERE }) as string[];

  return (
    <section ref={section} className="relative h-[360svh] motion-reduce:h-auto" aria-labelledby="reel-title">
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center gap-[3svh] overflow-hidden pt-14 motion-reduce:static">
        <h2 id="reel-title" ref={title} className="d-rise d-display d-title text-center">
          <Lines lines={lines} />
        </h2>

        <div
          ref={stage}
          className="relative flex h-[var(--h)] w-full items-stretch justify-center"
          style={
            {
              '--open': 0,
              '--h': 'min(42svh, 400px, 34vw)',
              '--w': 'min(62vw, calc(var(--h) * 1.78), calc(100vw - var(--h) - 48px))',
            } as CSSProperties
          }
        >
          <Mark part="left" className="h-full w-auto shrink-0" />
          <div
            className="relative overflow-hidden"
            style={{ width: 'calc(var(--open) * var(--w))', marginInline: 'calc(var(--open) * 14px)' }}
          >
            {PLAYABLE.map((g, i) => {
              const c = cahierOf(g);
              const shot = g.shots[0];
              return (
                <div
                  key={g.slug}
                  className={`d-reel-frame ${i < frame ? 'is-past' : i === frame ? 'is-on' : ''}`}
                  style={{ background: c.spot, color: c.onSpot }}
                  aria-hidden={i !== frame || !isOpen}
                >
                  <div className="absolute left-1/2 top-1/2 w-[var(--w)] -translate-x-1/2 -translate-y-1/2">
                    <p className="d-display px-[4%] text-center text-[calc(var(--w)*0.15)] leading-[0.84]">{g.title}</p>
                    <img
                      src={shotSrc(g.slug, shot, 800)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute left-1/2 top-1/2 w-[44%] -translate-x-1/2 -translate-y-1/2 border-[3px]"
                      style={{ borderColor: c.onSpot, aspectRatio: `${shot.w} / ${shot.h}` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => play(g)}
                    tabIndex={i === frame && isOpen ? 0 : -1}
                    className="d-chip absolute bottom-2 left-2 min-h-[32px] bg-[#121212] px-2.5 py-1.5 text-[14px] text-[#f2efe6] hover:bg-[#f2efe6] hover:text-[#121212] md:bottom-3 md:left-3 md:min-h-[40px] md:px-[14px] md:text-[17px]"
                    aria-label={t('duo.reel.play', { title: g.title })}
                  >
                    <span aria-hidden className="md:hidden"><Glyph name="play" /> {t('duo.work.play')}</span>
                    <span aria-hidden className="hidden md:inline"><Glyph name="play" /> {t('duo.reel.play', { title: g.title })}</span>
                  </button>
                  <span className="d-label absolute bottom-4 right-4 hidden tabular-nums md:block">
                    {String(i + 1).padStart(2, '0')} / {String(PLAYABLE.length).padStart(2, '0')}
                  </span>
                </div>
              );
            })}
          </div>
          <Mark part="right" className="h-full w-auto shrink-0" />
        </div>

        <p className="d-small max-w-[46ch] px-4 text-center">{t('duo.reel.lead')}</p>
      </div>
    </section>
  );
}
