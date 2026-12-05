import { useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Lines, Mark } from './Mark';
import { useReveal } from './scroll';
import { usePlayer } from '../components/ui/Player';
import { FEATURED, INDEXED, cahierOf, shotSrc, type Game } from '../data/games';
import { Glyph } from '../components/ui/Glyph';

const ALL = INDEXED.filter((g) => g.slug !== 'speed-typo');

/** Where each card floats past the pinned mark (desktop): left edge, width, pull-up. */
const SPOTS = [
  { left: '8%', width: '33%' },
  { left: '58%', width: '33%' },
  { left: '1%', width: '41%' },
  { left: '66%', width: '33%' },
  { left: '16%', width: '33%' },
];

function Card({ game, i, onOpen }: { game: Game; i: number; onOpen: (g: Game) => void }) {
  const { t } = useTranslation();
  const { play } = usePlayer();
  const c = cahierOf(game);
  const shot = game.shots[0];
  const spot = SPOTS[i % SPOTS.length];
  const badge = game.award ? t(`games.${game.slug}.award`, { defaultValue: game.award }) : game.status ? t('cahier.wip') : null;
  return (
    <li
      className={`d-card relative w-[86%] odd:ml-[3%] even:ml-[11%] md:!ml-[var(--l)] md:w-[var(--w)] ${i > 0 ? 'mt-[8svh] md:-mt-[14svh]' : ''}`}
      style={{ '--l': spot.left, '--w': spot.width } as CSSProperties}
    >
      <div className="relative overflow-hidden bg-[#121212]" style={{ aspectRatio: `${shot.w} / ${shot.h}` }}>
        <img
          src={shotSrc(game.slug, shot, 1600)}
          srcSet={`${shotSrc(game.slug, shot, 800)} 800w, ${shotSrc(game.slug, shot, 1600)} 1600w`}
          sizes="(min-width: 768px) 40vw, 86vw"
          width={shot.w}
          height={shot.h}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
        <button type="button" onClick={() => onOpen(game)} className="absolute inset-0" aria-label={`${game.title} — ${t('duo.work.open')}`} />
        {badge && <span className="d-label pointer-events-none absolute left-3 top-3 bg-[#f2efe6] px-2 py-1.5 text-[#121212]">{badge}</span>}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-end gap-2">
          <span className="d-chip" style={{ background: c.spot, color: c.onSpot }}>
            {game.title}
          </span>
          {(game.build || game.itch) && (
            <button
              type="button"
              onClick={() => play(game)}
              className="d-chip pointer-events-auto bg-[#121212] text-[#f2efe6] hover:bg-[#f2efe6] hover:text-[#121212]"
            >
              {game.build ? (
                <>
                  <Glyph name="play" /> {t('duo.work.play')}
                </>
              ) : (
                <>
                  {t('duo.work.download')} <Glyph name="out" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
      <p className="d-small mt-3 max-w-[40ch]">{t(`games.${game.slug}.hook`)}</p>
    </li>
  );
}

/** Every game, one row each. On a desktop the capture follows the cursor. */
function Index({ onOpen }: { onOpen: (g: Game) => void }) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const peek = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Game | null>(null);

  const move = (e: MouseEvent) => {
    const b = box.current?.getBoundingClientRect();
    if (!b || !peek.current) return;
    peek.current.style.transform = `translate3d(${e.clientX - b.left + 24}px, ${e.clientY - b.top - 90}px, 0)`;
  };

  return (
    <div ref={box} className="relative" onMouseMove={move} onMouseLeave={() => setHover(null)}>
      <ol className="border-t border-current">
        {ALL.map((g, i) => (
          <li key={g.slug} className="border-b border-current">
            <button
              type="button"
              onClick={() => onOpen(g)}
              onMouseEnter={() => setHover(g)}
              onFocus={() => setHover(null)}
              className="d-row grid w-full grid-cols-[32px_1fr_auto] items-center gap-3 py-3 text-left md:grid-cols-[56px_1fr_220px_80px_150px] md:gap-6 md:py-4"
            >
              <span className="d-label tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <span className="d-display text-[34px] md:text-[clamp(40px,4.6vw,76px)]">{g.title}</span>
              <span className="d-label hidden md:block">{g.genre}</span>
              <span className="d-label hidden tabular-nums md:block">{g.year ?? '—'}</span>
              <span className="d-label text-right">
                {g.build ? (
                  <span className="bg-[var(--d-red)] px-2 py-1 text-[#f2efe6]">{t('index.playableHere')}</span>
                ) : g.status ? (
                  t('cahier.wip')
                ) : (
                  'itch.io'
                )}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div
        ref={peek}
        aria-hidden
        className={`pointer-events-none absolute left-0 top-0 z-10 hidden w-[300px] transition-opacity duration-200 md:block ${hover ? 'opacity-100' : 'opacity-0'}`}
      >
        {hover?.shots[0] && (
          <img
            key={hover.slug}
            src={shotSrc(hover.slug, hover.shots[0], 800)}
            alt=""
            className="d-focus block w-full"
            style={{ aspectRatio: `${hover.shots[0].w} / ${hover.shots[0].h}` }}
          />
        )}
      </div>
    </div>
  );
}

export function Work({ onOpen }: { onOpen: (g: Game) => void }) {
  const { t } = useTranslation();
  const head = useRef<HTMLHeadingElement>(null);
  useReveal(head);
  return (
    <section id="games" className="relative pt-[12svh]" aria-labelledby="work-title">
      <p className="d-label d-square d-pad">{t('duo.work.label', { n: FEATURED.length })}</p>

      <div className="relative">
        <div className="pointer-events-none sticky top-0 flex h-[100svh] items-center justify-center">
          <Mark className="h-[min(44svh,420px)] w-auto text-[var(--d-red)]" />
        </div>
        <ul className="relative -mt-[100svh] pb-[30svh] pt-[55svh]">
          {FEATURED.map((g, i) => (
            <Card key={g.slug} game={g} i={i} onOpen={onOpen} />
          ))}
        </ul>
      </div>

      <div className="d-pad pb-[16svh]">
        <h2 id="work-title" ref={head} className="d-rise d-display d-title mb-8 md:mb-12">
          <Lines
            lines={[
              <>
                {t('duo.work.all')}
                <sup className="ml-2 align-top text-[0.4em] leading-none">{String(ALL.length).padStart(2, '0')}</sup>
              </>,
            ]}
          />
        </h2>
        <Index onOpen={onOpen} />
      </div>
    </section>
  );
}
