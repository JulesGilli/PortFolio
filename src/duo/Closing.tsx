import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Mark } from './Mark';
import { useReveal, useTone } from './scroll';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { useAchievements } from '../components/ui/Achievements';
import { GAMES } from '../data/games';
import { toolsData } from '../data/toolsData';

const EMAIL = 'jules.gilli@live.fr';
const LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jules-gilli/' },
  { label: 'GitHub', href: 'https://github.com/JulesGilli' },
  { label: 'itch.io', href: 'https://jules-gilli.itch.io' },
];
const count = (s: string) => parseInt(s.replace(/[^\d]/g, ''), 10) || 0;

/** The page turns dark: the prizes, with an outlined mark that draws itself. */
function Awards() {
  const { t, i18n } = useTranslation();
  const ref = useRef<HTMLElement>(null);
  const mark = useRef<SVGSVGElement>(null);
  useTone(ref, 'dark');
  useReveal(mark, 0.2);
  const awarded = GAMES.filter((g) => g.award);
  const downloads = Math.floor(toolsData.reduce((s, tool) => s + count(tool.downloads), 0) / 1000) * 1000;
  const fmt = (v: number) => new Intl.NumberFormat(i18n.language).format(v);

  return (
    <section ref={ref} className="d-pad pb-[14svh] pt-[22svh]" aria-labelledby="awards-title">
      <div className="grid gap-10 md:grid-cols-[42%_1fr] md:gap-0">
        <h2 id="awards-title" className="d-sub whitespace-pre-line">
          {t('duo.awards.title')}
        </h2>
        <div className="grid gap-6 border-t border-current pt-5 md:grid-cols-2 md:gap-8">
          <p className="d-label d-square max-w-[36ch]">{t('duo.awards.noteA')}</p>
          <p className="d-label d-square max-w-[36ch]">{t('duo.awards.noteB')}</p>
        </div>
      </div>
      <div className="mt-12 grid gap-10 md:ml-[42%] md:grid-cols-[minmax(0,300px)_1fr] md:gap-12">
        <Mark ref={mark} outline className="d-draw aspect-square w-full max-w-[300px] text-[var(--d-red)]" />
        <ul className="self-end text-[clamp(20px,1.7vw,30px)] leading-[1.2] tracking-[-0.02em]">
          {awarded.map((g) => (
            <li key={g.slug} className="pb-4">
              {t(`games.${g.slug}.award`, { defaultValue: g.award })}
              <span className="d-label mt-1 block opacity-50">{g.title}</span>
            </li>
          ))}
          <li>
            {t('duo.awards.downloads', { downloads: fmt(downloads) })}
            <span className="d-label mt-1 block opacity-50">Unity Asset Store</span>
          </li>
        </ul>
      </div>
    </section>
  );
}

/** The giant name, a red band that is one big mailto, and the small print. */
function Footer() {
  const { t } = useTranslation();
  const { unlock } = useAchievements();
  const ref = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  useTone(ref, 'dark');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          unlock('scroll-end');
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [unlock]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* the mailto still works */
    }
  };

  const band = Array.from({ length: 6 });

  return (
    <footer ref={ref} id="contact" className="overflow-hidden" aria-labelledby="contact-title">
      <p aria-hidden className="d-display whitespace-nowrap text-center text-[23vw] leading-[0.8]">
        Jules Gilli
      </p>

      <div className="d-pad flex flex-col items-center py-[12svh] text-center">
        <Mark className="h-24 w-24 md:h-32 md:w-32" />
        <h2 id="contact-title" className="d-sub mt-8 max-w-[24ch]">
          {t('contact.subtitle')}
        </h2>
        <p className="d-label mt-5">
          {t('duo.footer.kicker')} —{' '}
          <button type="button" onClick={copy} className="underline underline-offset-4" aria-live="polite">
            {copied ? t('contact.copied') : t('duo.footer.copy')}
          </button>
        </p>
      </div>

      <a href={`mailto:${EMAIL}`} className="d-marquee-wrap block overflow-hidden bg-[var(--d-red)] py-3 text-[#121212]" aria-label={EMAIL}>
        <span className="d-marquee" style={{ '--d-dur': '40s' } as CSSProperties} aria-hidden>
          {[0, 1].map((half) => (
            <span key={half} className="flex shrink-0">
              {band.map((_, i) => (
                <span key={i} className="d-display flex shrink-0 items-center gap-[0.35em] pr-[0.35em] text-[clamp(44px,6vw,96px)] leading-none">
                  {EMAIL}
                  <Mark className="h-[0.7em] w-[0.7em]" />
                </span>
              ))}
            </span>
          ))}
        </span>
      </a>

      <div className="d-pad flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-5 text-[15px]">
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <span>{t('footer.rights', { year: new Date().getFullYear() })}</span>
          <div style={{ '--ink': '#f2efe6', '--paper': '#141414' } as CSSProperties}>
            <LanguageSelector />
          </div>
          <a href="#hero" className="hover:underline">
            {t('footer.top')} ↑
          </a>
        </div>
      </div>
    </footer>
  );
}

export function Closing() {
  return (
    <>
      <Awards />
      <Footer />
    </>
  );
}
