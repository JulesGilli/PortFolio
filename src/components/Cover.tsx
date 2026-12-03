import { useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { MetaRow } from './ui/MetaRow';
import { LangHint } from './ui/LangHint';
import { BASE_CAHIER, FEATURED, GAMES, PLAYABLE_HERE } from '../data/games';
import { cahierStyle, useCahierSection } from '../issue';
import { toolsData } from '../data/toolsData';

/** Page 01: one sentence, and nothing else to read before the games. */
export function Cover() {
  const { t } = useTranslation();
  const baseRef = useRef<HTMLElement>(null);
  useCahierSection(baseRef, BASE_CAHIER);
  const totalDownloads = toolsData.reduce((s, tool) => s + (parseInt(tool.downloads.replace(/[^\d]/g, ''), 10) || 0), 0);
  const first = FEATURED[0];

  return (
    <section
      ref={baseRef}
      style={cahierStyle(BASE_CAHIER) as CSSProperties}
      id="hero"
      className="flex min-h-[100svh] flex-col bg-paper pt-12 text-ink md:pt-14"
      aria-labelledby="cover-title"
    >
      <div className="page flex flex-1 flex-col">
        <MetaRow left={t('cover.kicker')} center={t('cover.role')} right="p. 01" />
        <LangHint />

        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <h1 className="t-meta">Jules Gilli</h1>
          <p id="cover-title" className="t-statement mt-8">
            {t('cover.statement')}
          </p>
          <p className="t-meta ink2 mt-10">
            {t('cover.stats', {
              games: GAMES.filter((g) => g.slug !== 'speed-typo').length,
              playable: PLAYABLE_HERE,
              tools: toolsData.length,
              downloads: Math.floor(totalDownloads / 1000),
            })}
          </p>
        </div>

        <MetaRow
          rule="t"
          left={
            <a href={`#cahier-${first.slug}`} className="u-link">
              {t('cahier.next')} : 02 — {first.title} ↓
            </a>
          }
          right={new Date().getFullYear()}
          className="pb-24"
        />
      </div>
    </section>
  );
}
