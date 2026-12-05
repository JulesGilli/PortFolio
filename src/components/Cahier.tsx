import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Masthead } from './ui/Masthead';
import { MetaRow } from './ui/MetaRow';
import type { SpecRow } from './ui/SpecTable';
import { usePlayer } from './ui/Player';
import { useAchievements } from './ui/Achievements';
import { cahierOf, devlogUrl, shotSrc, type Game, FEATURED } from '../data/games';
import { cahierStyle, useCahierSection } from '../issue';
import { Glyph } from './ui/Glyph';

const PLATFORM: Record<string, string> = { web: 'Web', win: 'Windows', mac: 'macOS', linux: 'Linux' };

/** Masthead text with the game's identity mark (quoted, never copied). */
export function GameMast({ game }: { game: Game }) {
  if (game.slug === 'color-gap') {
    return (
      <>
        <span className="strike-color">Color</span> GAP
        <span className="ml-[0.2em] inline-flex gap-[0.08em] align-baseline">
          <span className="inline-block h-[0.18em] w-[0.18em] bg-[#F2C230]" />
          <span className="inline-block h-[0.18em] w-[0.18em] bg-[#DE4646]" />
          <span className="inline-block h-[0.18em] w-[0.18em] bg-[#2B5FC4]" />
        </span>
      </>
    );
  }
  if (game.slug === 'hors-antenne') {
    // the camcorder's REC dot (the one round shape of the site: it quotes the game's HUD)
    return (
      <>
        <span
          aria-hidden
          className="relative -top-[0.14em] mr-[0.24em] inline-block h-[0.36em] w-[0.36em] bg-spot align-baseline"
          style={{ borderRadius: '50%' }}
        />
        Hors Antenne
      </>
    );
  }
  if (game.slug === 'hello-garden') {
    // the editor's cursor, as in the game's logo
    return (
      <>
        Hello, Garden<span className="text-spot">_</span>
      </>
    );
  }
  if (game.slug === 'feel') {
    // one star above the name, as on the game's title card (a square on its point: no round shape)
    return (
      <>
        Feel
        <span aria-hidden className="relative -top-[0.5em] inline-block h-[0.12em] w-[0.12em] rotate-45 bg-spot align-baseline" />
      </>
    );
  }
  return <>{game.title}</>;
}

export function useSpecs(game: Game): SpecRow[] {
  const { t } = useTranslation();
  const dash = '—';
  return [
    { label: t('cahier.specs.role'), value: game.role ? t(`games.${game.slug}.role`, { defaultValue: game.role }) : dash },
    { label: t('cahier.specs.team'), value: game.team ? String(game.team) : dash },
    { label: t('cahier.specs.engine'), value: game.engine },
    { label: t('cahier.specs.duration'), value: t(`games.${game.slug}.duration`, { defaultValue: dash }) },
    { label: t('cahier.specs.year'), value: game.year ?? dash },
    { label: t('cahier.specs.platforms'), value: game.platforms.map((p) => PLATFORM[p]).join(' · ') },
    ...(game.award ? [{ label: t('cahier.specs.award'), value: t(`games.${game.slug}.award`, { defaultValue: game.award }) }] : []),
    ...(game.status ? [{ label: t('cahier.specs.status'), value: t(`games.${game.slug}.status`, { defaultValue: t('cahier.wip') }) }] : []),
  ];
}

export function PlayButtons({ game, className = '' }: { game: Game; className?: string }) {
  const { t } = useTranslation();
  const { play } = usePlayer();
  const { trackPlay } = useAchievements();
  const inSite = !!game.build;
  return (
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${className}`}>
      {inSite ? (
        <button type="button" className="btn w-full md:w-auto" onClick={() => play(game)}>
          {t('cahier.play')} <Glyph name="play" />
        </button>
      ) : (
        game.itch && (
          // a download counts as playing: Color GAP has no build and is one of the "Fan" games
          <a
            href={game.itch}
            target="_blank"
            rel="noopener noreferrer"
            className="btn w-full md:w-auto"
            onClick={() => trackPlay(game.slug, !!game.featured)}
          >
            {t(`games.${game.slug}.cta`, { defaultValue: t('cahier.download') })} <Glyph name="out" />
          </a>
        )
      )}
      {inSite && game.itch && (
        <a href={game.itch} target="_blank" rel="noopener noreferrer" className="t-ui u-link">
          itch.io <Glyph name="out" />
        </a>
      )}
      {/* the devlogs are the main action of a game that cannot be played or downloaded yet */}
      {game.devlogs && (
        <a
          href={game.devlogs.playlist}
          target="_blank"
          rel="noopener noreferrer"
          className={inSite || game.itch ? 't-ui u-link' : 'btn w-full md:w-auto'}
        >
          {inSite || game.itch ? t('devlogs.title') : t('devlogs.watch')} <Glyph name="out" />
        </a>
      )}
    </div>
  );
}

/** The making-of videos of a game, one row per episode. */
export function Devlogs({ game, className = '' }: { game: Game; className?: string }) {
  const { t } = useTranslation();
  if (!game.devlogs) return null;
  const { playlist, videos } = game.devlogs;
  return (
    <div className={`border-t border-ink ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
        <h2 className="t-meta">
          {t('devlogs.title')} <span className="ink2">· {t('devlogs.count', { n: videos.length })}</span>
        </h2>
        <a href={playlist} target="_blank" rel="noopener noreferrer" className="t-ui u-link">
          {t('devlogs.playlist')} <Glyph name="out" />
        </a>
      </div>
      <ol className="t-cell">
        {videos.map((d) => (
          <li key={d.id} className="row-inv rule-in">
            <a href={devlogUrl(d)} target="_blank" rel="noopener noreferrer" lang="fr" className="flex min-h-[48px] items-center gap-4 px-1 py-3">
              <span className="t-meta ink2 w-6 shrink-0">{String(d.n).padStart(2, '0')}</span>
              <span className="flex-1">{d.title}</span>
              <span className="t-ui" aria-hidden>
                <Glyph name="out" />
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * One cahier on the home page: the game on its own paper, reduced to one idea.
 * A masthead, one capture, one sentence, one line of facts. Everything else
 * (text, specs, gallery, devlogs) is one click away in the dossier; the action is in the dock.
 */
export function Cahier({
  game,
  n,
  onOpenDossier,
}: {
  game: Game;
  n: number;
  onOpenDossier: (g: Game) => void;
}) {
  const { t } = useTranslation();
  const ref = useRef<HTMLElement>(null);
  const cahier = cahierOf(game);
  useCahierSection(ref, cahier);
  const captions = t(`games.${game.slug}.captions`, { returnObjects: true, defaultValue: [] }) as string[];
  const next = FEATURED[FEATURED.indexOf(game) + 1];
  const folio = `p. ${String(n).padStart(2, '0')}`;
  const shot = game.shots[0];
  const facts = [
    game.role,
    game.team && game.team > 1 ? t('quiet.team', { n: game.team }) : null,
    game.engine,
    game.year,
    game.platforms.map((p) => PLATFORM[p]).join(' · '),
  ].filter(Boolean);

  return (
    <section
      id={`cahier-${game.slug}`}
      ref={ref}
      style={cahierStyle(cahier) as CSSProperties}
      className="flex min-h-[100svh] flex-col border-t border-ink bg-paper pt-12 text-ink md:pt-14"
      aria-labelledby={`mast-${game.slug}`}
    >
      <div className="page flex flex-1 flex-col">
        <MetaRow left={`${t('cahier.label')} ${String(n).padStart(2, '0')} — ${game.title}`} center={game.genre} right={folio} />

        <div className="flex flex-1 flex-col items-center justify-center pb-24 pt-8 text-center md:pt-10">
          <div id={`mast-${game.slug}`} style={{ '--mast-size': `calc(${cahier.mast.size} * 0.55)` } as CSSProperties}>
            <Masthead lines={[<GameMast key="m" game={game} />]} />
          </div>

          <div className="relative mt-8 w-full md:mt-10" style={{ maxWidth: 'min(960px, calc(44svh * 16 / 9))' }}>
            {(game.award || game.status) && (
              <span className="t-meta absolute -left-3 -top-3 z-10 bg-spot px-3 py-2 text-onspot">
                {game.award ? t(`games.${game.slug}.award`, { defaultValue: game.award }) : t('cahier.wip')}
              </span>
            )}
            <button
              type="button"
              onClick={() => onOpenDossier(game)}
              className="block w-full border border-ink bg-ink"
              style={{ aspectRatio: `${shot.w} / ${shot.h}` }}
              aria-label={`${t('cahier.dossier')} : ${game.title}`}
            >
              <img
                src={shotSrc(game.slug, shot, 1600)}
                srcSet={`${shotSrc(game.slug, shot, 800)} 800w, ${shotSrc(game.slug, shot, 1600)} 1600w`}
                sizes="(min-width: 1024px) 960px, 100vw"
                width={shot.w}
                height={shot.h}
                alt={captions[0] ?? ''}
                loading={game.featured === 1 ? 'eager' : 'lazy'}
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          </div>

          <p className="t-deck-sm mt-7 max-w-[32ch]">{t(`games.${game.slug}.hook`)}</p>
          <p className="t-meta ink2 mt-4">{facts.join(' · ')}</p>
          <button type="button" onClick={() => onOpenDossier(game)} className="t-ui u-link mt-5">
            {t('cahier.dossier')} →
          </button>
        </div>

        <MetaRow
          rule="t"
          left={
            next ? (
              <a href={`#cahier-${next.slug}`} className="u-link">
                {t('cahier.next')} : {String(n + 1).padStart(2, '0')} — {next.title} ↓
              </a>
            ) : (
              <a href="#games" className="u-link">
                {t('cahier.next')} : {t('index.title')} ↓
              </a>
            )
          }
          right={folio}
          className="pb-6"
        />
      </div>
    </section>
  );
}

export function Sticker({ children }: { children: ReactNode }) {
  return <span className="t-meta bg-spot px-3 py-2 text-onspot">{children}</span>;
}
