import { useRef, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { MetaRow } from './ui/MetaRow';
import { BASE_CAHIER, FEATURED, PLAYABLE_HERE } from '../data/games';
import { cahierStyle, useCahierSection } from '../issue';
import { toolsData } from '../data/toolsData';

interface Item {
  q: string;
  a: string;
}

/** Straight questions, straight answers, with the numbers. Every figure comes from the data. */
export function Faq() {
  const { t } = useTranslation();
  const ref = useRef<HTMLElement>(null);
  useCahierSection(ref, BASE_CAHIER);
  const n = FEATURED.length + 4;
  const downloads = Math.floor(toolsData.reduce((s, tool) => s + (parseInt(tool.downloads.replace(/[^\d]/g, ''), 10) || 0), 0) / 1000);
  const items = t('faq.items', { returnObjects: true, playable: PLAYABLE_HERE, tools: toolsData.length, downloads }) as Item[];

  return (
    <section
      ref={ref}
      style={cahierStyle(BASE_CAHIER) as CSSProperties}
      id="questions"
      className="border-t border-ink bg-paper pt-12 text-ink md:pt-14"
      aria-labelledby="faq-title"
    >
      <div className="page">
        <MetaRow left={`${String(n).padStart(2, '0')} — ${t('faq.label')}`} right={`p. ${String(n).padStart(2, '0')}`} />
        <div className="mx-auto max-w-[640px] py-16 md:py-24">
          <h2 id="faq-title" className="t-meta ink2">
            {t('faq.title')}
          </h2>
          <ol className="mt-10 space-y-12">
            {Array.isArray(items) &&
              items.map((item, i) => (
                <li key={item.q}>
                  <p className="t-meta ink2">{String(i + 1).padStart(2, '0')}.</p>
                  <h3 className="t-question mt-2">{item.q}</h3>
                  <p className="mt-3">{item.a}</p>
                </li>
              ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
