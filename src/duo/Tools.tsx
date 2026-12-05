import { useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { step, useScrollProgress, useTone } from './scroll';
import { useAchievements } from '../components/ui/Achievements';
import { toolsData } from '../data/toolsData';
import { Glyph } from '../components/ui/Glyph';

const count = (s: string) => parseInt(s.replace(/[^\d]/g, ''), 10) || 0;

/** The editor tools: a giant word that blurs as the cards slide over it. */
export function Tools() {
  const { t, i18n } = useTranslation();
  const { unlock } = useAchievements();
  const section = useRef<HTMLElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  useTone(section, 'light');
  const tools = [...toolsData].sort((a, b) => count(b.downloads) - count(a.downloads));
  const total = tools.reduce((s, tool) => s + count(tool.downloads), 0);
  const fmt = (v: number) => new Intl.NumberFormat(i18n.language).format(v);

  useScrollProgress(
    section,
    (p) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      word.current?.style.setProperty('filter', `blur(${(step(0.22, 0.5, p) * 14).toFixed(2)}px)`);
    },
    'pass',
  );

  return (
    <section ref={section} id="tools" className="relative pb-[16svh]" aria-labelledby="tools-title" onClickCapture={() => unlock('tools-peek')}>
      <div className="d-pad sticky top-14 z-0 md:top-16">
        <p ref={word} aria-hidden className="d-display d-giant -ml-[0.04em] will-change-[filter]">
          {t('duo.tools.word')}
        </p>
      </div>

      <div className="d-pad relative z-10 mt-8 grid gap-6 md:mt-12 md:grid-cols-[1fr_auto] md:items-end">
        <h2 id="tools-title" className="d-sub max-w-[22ch]">
          {t('duo.tools.lead')}
        </h2>
        <p className="d-label">{t('duo.tools.meta', { n: tools.length, downloads: fmt(Math.floor(total / 1000) * 1000) })}</p>
      </div>

      <ul className="d-pad relative z-10 mt-8 grid gap-3 md:grid-cols-3">
        {tools.map((tool, i) => {
          const c = count(tool.downloads);
          return (
            <li
              key={tool.id}
              className="flex min-h-[420px] flex-col bg-[var(--d-card)] p-4 text-[#121212] md:min-h-[480px] md:[transform:translateY(var(--y))]"
              style={{ '--y': `${(i % 3) * 48}px` } as CSSProperties}
            >
              <div className="d-label flex justify-between gap-4">
                <span className="tabular-nums">
                  ( {i + 1} – {tools.length} )
                </span>
                <span>{tool.category}</span>
              </div>
              <h3 className="d-sub mt-6">{tool.name}</h3>
              <p className="d-small mt-4 max-w-[36ch]">{t(`tools.descriptions.${tool.slug}`, { defaultValue: tool.summary })}</p>
              <div className="mt-auto pt-8">
                <p className="d-display text-[64px] leading-none">{c >= 100 ? `${fmt(c)}+` : t('tools.new')}</p>
                {c >= 100 && <p className="d-label mt-2">{t('duo.tools.downloads')}</p>}
                <p className="mt-5 flex gap-5 text-[17px]">
                  <a href={tool.link} target="_blank" rel="noopener noreferrer" className="d-link">
                    Asset Store <Glyph name="out" />
                  </a>
                  {tool.documentationLink && (
                    <a href={tool.documentationLink} target="_blank" rel="noopener noreferrer" className="d-link">
                      Doc <Glyph name="out" />
                    </a>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
