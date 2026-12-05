import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentCahier } from './Header';
import { usePlayer } from './ui/Player';
import { useAchievements } from './ui/Achievements';
import { FEATURED, bySlug } from '../data/games';
import { Glyph } from './ui/Glyph';

const EMAIL = 'jules.gilli@live.fr';

/** A label that shortens on a phone: the game is on screen, its name is not needed twice. */
function Label({ short, full, mark }: { short: string; full: string; mark: ReactNode }) {
  return (
    <>
      <span className="md:hidden">{short}</span>
      <span className="hidden md:inline">{full}</span>
      <span aria-hidden>{mark}</span>
    </>
  );
}

/**
 * The actions that matter, always under the thumb. The first one follows the game on screen:
 * play it here, download it, or watch its devlogs. It is printed in the inks of that game.
 */
export function Dock() {
  const { t } = useTranslation();
  const { play } = usePlayer();
  const { trackPlay } = useAchievements();
  const id = useCurrentCahier();
  const game = id !== 'base' ? bySlug(id) : undefined;

  let main: ReactNode;
  if (game?.build) {
    main = (
      <button type="button" className="dock-main" onClick={() => play(game)}>
        <Label short={t('dock.playShort')} full={t('dock.play', { title: game.title })} mark={<Glyph name="play" />} />
      </button>
    );
  } else if (game?.itch) {
    main = (
      <a
        className="dock-main"
        href={game.itch}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackPlay(game.slug, !!game.featured)}
      >
        <Label short={t('dock.downloadShort')} full={t('dock.download', { title: game.title })} mark={<Glyph name="out" />} />
      </a>
    );
  } else if (game?.devlogs) {
    main = (
      <a className="dock-main" href={game.devlogs.playlist} target="_blank" rel="noopener noreferrer">
        <Label short={t('devlogs.title')} full={t('devlogs.watch')} mark={<Glyph name="out" />} />
      </a>
    );
  } else {
    main = (
      <a className="dock-main" href={`#cahier-${FEATURED[0].slug}`}>
        <Label short={t('dock.games')} full={t('dock.games')} mark="↓" />
      </a>
    );
  }

  return (
    <nav className="dock chrome-fade" aria-label={t('dock.label')}>
      {main}
      <a href={`mailto:${EMAIL}`}>{t('dock.write')}</a>
      <a href="https://www.linkedin.com/in/jules-gilli/" target="_blank" rel="noopener noreferrer" className="dock-extra">
        LinkedIn <Glyph name="out" />
      </a>
    </nav>
  );
}
