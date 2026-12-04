import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Lines } from '../duo/Mark';
import { useScrollProgress } from '../duo/scroll';
import { usePlayer } from '../components/ui/Player';
import { MUSEUM, STOPS, STOP_T, WEIGHT, locate, type Stop } from './plan';
import { BASE_CAHIER, bySlug, cahierOf, type Game } from '../data/games';
import type { MuseumHandle } from './engine';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** What is printed over the 3D at one stop of the visit. */
function StopText({ stop, on, onOpen }: { stop: Stop; on: boolean; onOpen: (g: Game) => void }) {
  const { t } = useTranslation();
  const { play } = usePlayer();
  const cls = `m-stop d-rise ${on ? 'is-in' : ''}`;

  if (stop.kind === 'hall') {
    return (
      <div className={`${cls} flex flex-col items-center px-4 pt-[11svh] text-center`} aria-hidden={!on}>
        <p className="d-label d-square">{t('musee.label', { n: MUSEUM.length })}</p>
        <h2 className="d-display d-title mt-5">
          <Lines lines={t('musee.hall.title', { returnObjects: true }) as string[]} />
        </h2>
        <p className="d-small absolute bottom-[9svh] left-0 right-0">{t('musee.hall.hint')} ↓</p>
      </div>
    );
  }

  const game = stop.slug ? bySlug(stop.slug) : undefined;
  if (!game) return null;
  const c = cahierOf(game);
  const n = String(stop.world + 1).padStart(2, '0');
  const badge = game.award ? t(`games.${game.slug}.award`, { defaultValue: game.award }) : game.status ? t('cahier.wip') : null;

  if (stop.kind === 'title') {
    return (
      <div className={`${cls} flex flex-col items-center justify-center px-4 text-center`} aria-hidden={!on}>
        <p className="d-label">
          {t('musee.world', { n })} — {game.genre}
        </p>
        <h3 className="d-display mt-4 max-w-[12ch] text-[clamp(64px,12vw,220px)] leading-[0.86] [text-wrap:balance]">
          <Lines lines={[game.title]} />
        </h3>
      </div>
    );
  }

  if (stop.kind === 'info') {
    const facts = [game.role, game.team && game.team > 1 ? t('quiet.team', { n: game.team }) : null, game.platforms.join(' · ')].filter(Boolean);
    return (
      <div className={`${cls} flex items-end p-3 pb-[11svh] md:p-8 md:pb-[10svh]`} aria-hidden={!on}>
        <article className="w-full max-w-[440px] p-5 md:p-6" style={{ background: c.paper, color: c.ink }}>
          <p className="d-label opacity-60">
            {t('musee.world', { n })} — {t('musee.cartel')}
          </p>
          <h3 className="d-sub mt-3">
            {game.title}, {game.year ?? '—'}
          </h3>
          <p className="d-small mt-1 opacity-70">
            {game.genre} — {game.engine}
          </p>
          <p className="d-small mt-4">{t(`games.${game.slug}.hook`)}</p>
          <p className="d-label mt-4">{facts.join(' · ')}</p>
          {badge && <p className="d-label d-square mt-3">{badge}</p>}
        </article>
      </div>
    );
  }

  const i = MUSEUM.indexOf(game.slug);
  const next = MUSEUM[i + 1] ? bySlug(MUSEUM[i + 1]) : undefined;
  return (
    <div className={`${cls} flex flex-col items-start justify-end gap-4 p-3 pb-[11svh] md:p-8 md:pb-[10svh]`} aria-hidden={!on}>
      {badge && (
        <span className="d-label px-2 py-1.5" style={{ background: c.spot, color: c.onSpot }}>
          {badge}
        </span>
      )}
      <p className="d-display text-[clamp(44px,6vw,110px)] leading-[0.86]">
        <Lines lines={[game.title]} />
      </p>
      <div className="flex flex-wrap gap-2">
        {(game.build || game.itch) && (
          <button type="button" tabIndex={on ? 0 : -1} onClick={() => play(game)} className="d-chip" style={{ background: c.spot, color: c.onSpot }}>
            {game.build ? `▶ ${t('duo.work.play')}` : `${t('duo.work.download')} ↗`}
          </button>
        )}
        <button type="button" tabIndex={on ? 0 : -1} onClick={() => onOpen(game)} className="d-chip" style={{ background: c.ink, color: c.paper }}>
          {t('cahier.dossier')} →
        </button>
      </div>
      <p className="d-label">{next ? t('musee.next', { title: next.title }) : t('musee.end')} ↓</p>
    </div>
  );
}

/**
 * The museum: a pinned 3D visit through the worlds of the biggest games, driven by the scroll.
 * The 3D loads only when the visitor gets close; until then (or without WebGL) the text
 * still reads on each world's paper.
 */
export function Musee({ onOpen }: { onOpen: (g: Game) => void }) {
  const { t } = useTranslation();
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<MuseumHandle | null>(null);
  const tRef = useRef(0);
  const [stop, setStop] = useState(0);
  const [near, setNear] = useState(0);
  const [gl, setGl] = useState<'wait' | 'on' | 'off'>('wait');

  useScrollProgress(section, (p) => {
    const loc = locate(p);
    setStop(loc.stop);
    setNear(loc.near);
    const still = reduced();
    tRef.current = still ? STOP_T[loc.near] : loc.t;
    engine.current?.setTarget(tRef.current, still);
  });

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let handle: MuseumHandle | null = null;
    let dead = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        import('./engine')
          .then(({ createMuseum }) => {
            if (dead || !canvas.current) return;
            handle = createMuseum(canvas.current, tRef.current);
            engine.current = handle;
            setGl('on');
          })
          .catch(() => setGl('off'));
      },
      { rootMargin: '150% 0px' },
    );
    io.observe(el);
    return () => {
      dead = true;
      io.disconnect();
      handle?.dispose();
      engine.current = null;
    };
  }, []);

  const here = STOPS[near];
  const c = here.slug ? cahierOf(bySlug(here.slug)) : BASE_CAHIER;
  const world = here.world;

  return (
    <section ref={section} id="musee" aria-label={t('musee.label', { n: MUSEUM.length })} style={{ height: `calc(${WEIGHT.toFixed(2)} * 62svh + 100svh)` }} className="relative">
      <div className="m-stage sticky top-0 h-[100svh] overflow-hidden" style={{ background: c.paper, color: c.ink } as CSSProperties}>
        <canvas ref={canvas} className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${gl === 'on' ? 'opacity-100' : 'opacity-0'}`} aria-hidden />

        {STOPS.map((s, j) => (
          <StopText key={j} stop={s} on={j === stop} onOpen={onOpen} />
        ))}

        <ol className="d-label pointer-events-none absolute left-0 right-0 top-16 flex justify-center gap-5 md:top-20" aria-hidden>
          {MUSEUM.map((slug, i) => (
            <li key={slug} className={`transition-opacity duration-500 ${i === world ? 'opacity-100' : 'opacity-40'}`}>
              {String(i + 1).padStart(2, '0')} {bySlug(slug)?.title}
            </li>
          ))}
        </ol>

        <a href="#apres-musee" className="d-label absolute bottom-4 right-3 z-10 px-2 py-2 underline underline-offset-4 md:right-8">
          {t('musee.skip')} ↓
        </a>
      </div>
    </section>
  );
}
