import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MetaRow } from './ui/MetaRow';
import { BASE_CAHIER, FEATURED, GAMES, PLAYABLE_HERE, bySlug, shotSrc } from '../data/games';
import { cahierStyle, useCahierSection } from '../issue';
import { toolsData } from '../data/toolsData';

/**
 * The statement carries `[slug]` tokens: each becomes a small capture of that game,
 * set inside the sentence and linked to its cahier.
 */
function Statement({ text }: { text: string }) {
  const chunks = text.split(/\s*\[([a-z-]+)\]/);
  const parts: ReactNode[] = [];
  for (let i = 0; i < chunks.length; i += 2) {
    let words = chunks[i];
    const game = i + 1 < chunks.length ? bySlug(chunks[i + 1]) : undefined;
    if (!game || !game.shots[0]) {
      if (words) parts.push(words);
      continue;
    }
    // the capture stays glued to the word before it and to the punctuation after it: it never starts a line
    const cut = words.lastIndexOf(' ') + 1;
    const lastWord = words.slice(cut);
    words = words.slice(0, cut);
    const after = (chunks[i + 2] ?? '').match(/^[,.;:!?]+/)?.[0] ?? '';
    if (after) chunks[i + 2] = chunks[i + 2].slice(after.length);
    if (words) parts.push(words);
    parts.push(
      <span key={game.slug} className="whitespace-nowrap">
        {lastWord}
        <a href={`#cahier-${game.slug}`} className="inline-shot" aria-label={game.title} title={game.title}>
          <img src={shotSrc(game.slug, game.shots[0], 400)} alt="" width={160} height={90} decoding="async" />
        </a>
        {after}
      </span>,
    );
  }
  return <>{parts}</>;
}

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

        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <h1 className="t-meta">Jules Gilli</h1>
          <p id="cover-title" className="t-statement mt-8">
            <Statement text={t('cover.statement')} />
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
