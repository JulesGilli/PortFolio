import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Mark } from './Mark';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { TrophyButton, useAchievements } from '../components/ui/Achievements';
import { useScrollLock } from '../lib/useScrollLock';
import { useDialogFocus } from '../lib/useDialogFocus';
import { bySlug, shotSrc, type Slug } from '../data/games';

const ROMAN = ['I', 'II', 'III', 'IV'];
const MENU: { key: 'games' | 'tools' | 'about' | 'contact'; href: string; shot: [Slug, number] }[] = [
  { key: 'games', href: '#games', shot: ['hello-garden', 0] },
  { key: 'tools', href: '#tools', shot: ['eco', 1] },
  { key: 'about', href: '#about', shot: ['color-gap', 0] },
  { key: 'contact', href: '#contact', shot: ['hors-antenne', 0] },
];

/** France's time, with day or night lit: the studio clock, for a one-person studio. */
function Clock() {
  const { t } = useTranslation();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);
  let time = '--:--';
  let zone = 'CET';
  let day = true;
  if (now) {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' }).formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    time = `${get('hour')}:${get('minute')}`;
    zone = get('timeZoneName').replace('GMT+1', 'CET').replace('GMT+2', 'CEST');
    const h = Number(get('hour'));
    day = h >= 7 && h < 20;
  }
  return (
    <p className="flex items-baseline gap-2 whitespace-nowrap" aria-label={`${time} ${zone}`}>
      <span className={day ? '' : 'opacity-40'}>{t('duo.day')}</span>
      <span className="opacity-40">/</span>
      <span className={day ? 'opacity-40' : ''}>{t('duo.night')}</span>
      <span className="ml-2 tabular-nums opacity-60">
        {time} {zone}
      </span>
    </p>
  );
}

export function Header() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(0);
  const { unlock } = useAchievements();
  const clicks = useRef(0);
  const menu = useRef<HTMLDivElement>(null);
  useScrollLock(open);
  useDialogFocus(menu, open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const [slug, n] = MENU[hover].shot;
  const g = bySlug(slug);
  const shot = g?.shots[n] ?? g?.shots[0];

  return (
    <>
      <header className="d-header">
        <div className="d-pad grid h-14 grid-cols-[1fr_auto_1fr] items-center md:h-16 md:grid-cols-[1fr_1fr_auto_1fr_1fr]">
          <a
            href="#hero"
            className="d-display justify-self-start text-[22px] md:text-[24px]"
            onClick={() => {
              clicks.current += 1;
              if (clicks.current >= 5) unlock('insistent');
            }}
          >
            Jules Gilli
          </a>
          <a href="#games" className="hidden justify-self-start md:block">
            + {t('duo.games')}
          </a>
          <a href="#hero" aria-label="Jules Gilli" className="justify-self-center">
            <Mark className="h-8 w-8 md:h-9 md:w-9" />
          </a>
          <div className="hidden justify-self-end md:block">
            <Clock />
          </div>
          <div className="flex items-center gap-5 justify-self-end">
            <a href="#contact" className="hidden md:block">
              {t('duo.contact')}
            </a>
            <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="d-menu" className="min-h-[44px]">
              {t('duo.menu')}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div ref={menu} id="d-menu" role="dialog" aria-modal="true" aria-label={t('duo.menu')} tabIndex={-1} className="fixed inset-0 z-[60] flex outline-none">
          <div className="relative hidden w-1/2 overflow-hidden bg-[#121212] md:block">
            {g && shot && (
              <img key={`${slug}-${n}`} src={shotSrc(g.slug, shot, 1600)} alt="" className="d-focus absolute inset-0 h-full w-full object-cover" />
            )}
            <span className="d-display absolute left-4 top-4 text-[24px] text-[#f2efe6]">Jules Gilli</span>
          </div>
          <div className="d-menu-in flex w-full flex-col bg-[var(--d-red)] text-[#121212] md:w-1/2">
            <div className="d-pad flex h-14 items-start justify-between gap-6 pt-4 md:h-auto md:pt-4">
              <Mark className="h-9 w-9 shrink-0" />
              <p className="d-label hidden max-w-[34ch] md:block">{t('duo.menuLead')}</p>
              <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] text-[19px]">
                {t('duo.close')} ✕
              </button>
            </div>
            <nav aria-label={t('nav.label')} className="d-pad flex flex-1 flex-col justify-center gap-1 md:gap-2">
              {MENU.map((m, i) => (
                <a
                  key={m.key}
                  href={m.href}
                  onClick={() => setOpen(false)}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  className="d-menu-item flex items-baseline justify-between"
                >
                  <span className="d-display text-[44px] md:text-[clamp(48px,6.4vw,104px)]">{ROMAN[i]}</span>
                  <span className="d-display text-[64px] md:text-[clamp(64px,8.4vw,150px)]">{t(`duo.menuItems.${m.key}`)}</span>
                </a>
              ))}
            </nav>
            <div
              className="d-pad flex flex-wrap items-center justify-between gap-4 pb-5"
              style={{ '--ink': '#121212', '--paper': 'var(--d-red)' } as CSSProperties}
            >
              <LanguageSelector />
              <TrophyButton />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
