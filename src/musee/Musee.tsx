import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useScrollProgress } from '../duo/scroll';
import { usePlayer } from '../components/ui/Player';
import { MUSEUM, PANELS, PATH_LENGTH, SVH_PER_METRE, type Panel } from './plan';
import { BASE_CAHIER, bySlug, cahierOf, type Game } from '../data/games';
import type { MuseumHandle } from './engine';
import { Glyph } from '../components/ui/Glyph';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The text of one floating panel. Laid out at a fixed size; the engine scales it with the distance. */
function PanelText({ panel }: { panel: Panel }) {
  const { t } = useTranslation();

  if (panel.kind === 'hall') {
    return (
      <div className="w-[880px] text-center">
        <p className="d-label d-square text-[22px]">{t('musee.label', { n: MUSEUM.length })}</p>
        <p className="d-display mt-4 text-[150px] leading-[0.86]">
          {(t('musee.hall.title', { returnObjects: true }) as string[]).map((l) => (
            <span key={l} className="block">
              {l}
            </span>
          ))}
        </p>
      </div>
    );
  }

  const game = panel.slug ? bySlug(panel.slug) : undefined;
  if (!game) return null;
  const c = cahierOf(game);
  const n = String(MUSEUM.indexOf(game.slug) + 1).padStart(2, '0');
  const badge = game.award ? t(`games.${game.slug}.award`, { defaultValue: game.award }) : game.status ? t('cahier.wip') : null;

  if (panel.kind === 'title') {
    return (
      <div className="w-[1100px] text-center" style={{ color: c.ink }}>
        <p className="d-label text-[26px]">
          {t('musee.world', { n })} — {game.genre}
        </p>
        <h3 className="d-display mt-5 text-[230px] leading-[0.86]">{game.title}</h3>
      </div>
    );
  }

  if (panel.kind === 'cartel') {
    const facts = [game.role, game.team && game.team > 1 ? t('quiet.team', { n: game.team }) : null, game.platforms.join(' · ')].filter(Boolean);
    return (
      <article className="w-[440px] p-6" style={{ background: c.paper, color: c.ink }}>
        <p className="d-label opacity-60">
          {t('musee.world', { n })} — {t('musee.cartel')}
        </p>
        <h3 className="d-sub mt-3 text-[30px]">
          {game.title}, {game.year ?? '—'}
        </h3>
        <p className="d-small mt-1 opacity-70">
          {game.genre} — {game.engine}
        </p>
        <p className="d-label mt-4">{facts.join(' · ')}</p>
        {badge && <p className="d-label d-square mt-3">{badge}</p>}
      </article>
    );
  }

  // the line: the game's hook, said big, on its own in the space
  return (
    <p className="d-statement w-[900px] text-[64px] max-sm:w-[560px] max-sm:!text-[50px]" style={{ color: c.ink }}>
      {t(`games.${game.slug}.hook`)}
    </p>
  );
}

/**
 * The museum: a pinned 3D walk through the worlds of the biggest games, at the pace of the scroll.
 * The words float in the worlds (real HTML, placed by the engine); the actions stay in a bar.
 * The 3D loads only when the visitor gets close; without WebGL the panels lie flat, one after another.
 */
export function Musee({ onOpen }: { onOpen: (g: Game) => void }) {
  const { t } = useTranslation();
  const { play } = usePlayer();
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const panelEls = useRef<(HTMLDivElement | null)[]>([]);
  const engine = useRef<MuseumHandle | null>(null);
  const progress = useRef(0);
  const [zone, setZone] = useState(0);
  const [gl, setGl] = useState<'wait' | 'on' | 'off'>('wait');

  useScrollProgress(section, (p) => {
    progress.current = p;
    engine.current?.setProgress(p);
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
            handle = createMuseum(canvas.current, { start: progress.current, still: reduced(), onZone: setZone });
            handle.setPanels(
              PANELS.map((p, i) => ({
                el: panelEls.current[i] as HTMLElement,
                zone: p.zone,
                at: p.at,
                width: p.width,
                near: p.near,
                // on a phone the label and the line stay readable: at least this share of the screen's width
                readable: p.kind === 'cartel' ? 0.66 : p.kind === 'line' ? 0.88 : 0,
              })).filter((p) => p.el),
            );
            engine.current = handle;
            if (import.meta.env.DEV) (window as unknown as { musee: MuseumHandle }).musee = handle;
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

  const slug = zone > 0 ? MUSEUM[zone - 1] : undefined;
  const game = slug ? bySlug(slug) : undefined;
  const c = game ? cahierOf(game) : BASE_CAHIER;
  const flat = gl === 'off';

  return (
    <section
      ref={section}
      id="musee"
      aria-label={t('musee.label', { n: MUSEUM.length })}
      style={flat ? undefined : { height: `calc(${(PATH_LENGTH * SVH_PER_METRE).toFixed(0)}svh + 100svh)` }}
      className={`relative ${flat ? 'm-flat' : ''}`}
    >
      <div className="m-stage sticky top-0 h-[100svh] overflow-hidden" style={{ background: c.paper, color: c.ink } as CSSProperties}>
        <canvas ref={canvas} className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${gl === 'on' ? 'opacity-100' : 'opacity-0'}`} aria-hidden />

        {PANELS.map((p, i) => (
          <div
            key={i}
            ref={(el) => {
              panelEls.current[i] = el;
            }}
            className="m-panel"
          >
            <PanelText panel={p} />
          </div>
        ))}

        <ol className="d-label pointer-events-none absolute left-0 right-0 top-16 flex justify-center gap-5 md:top-20" aria-hidden>
          {MUSEUM.map((s, i) => (
            <li key={s} className={`transition-opacity duration-500 ${i === zone - 1 ? 'opacity-100' : 'opacity-40'}`}>
              {String(i + 1).padStart(2, '0')} {bySlug(s)?.title}
            </li>
          ))}
        </ol>

        <div className="m-bar absolute bottom-4 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 md:bottom-6 md:left-8 md:right-8">
          {game ? (
            <div className="flex flex-wrap gap-2">
              {(game.build || game.itch) && (
                <button type="button" onClick={() => play(game)} className="d-chip" style={{ background: c.spot, color: c.onSpot }}>
                  {game.build ? (
                    <>
                      <Glyph name="play" /> {t('duo.reel.play', { title: game.title })}
                    </>
                  ) : (
                    <>
                      {t('duo.work.download')} {game.title} <Glyph name="out" />
                    </>
                  )}
                </button>
              )}
              {!game.build && !game.itch && game.devlogs && (
                <a href={game.devlogs.playlist} target="_blank" rel="noopener noreferrer" className="d-chip" style={{ background: c.spot, color: c.onSpot }}>
                  {t('devlogs.watch')} <Glyph name="out" />
                </a>
              )}
              <button type="button" onClick={() => onOpen(game)} className="d-chip" style={{ background: c.ink, color: c.paper }}>
                {t('cahier.dossier')} →
              </button>
            </div>
          ) : (
            <p className="d-small">{t('musee.hall.hint')} ↓</p>
          )}
          <a href="#apres-musee" className="d-label px-2 py-2 underline underline-offset-4">
            {t('musee.skip')} ↓
          </a>
        </div>
      </div>
    </section>
  );
}
