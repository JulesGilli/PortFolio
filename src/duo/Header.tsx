import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Mark } from './Mark';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { TrophyButton, useAchievements } from '../components/ui/Achievements';
import { useScrollLock } from '../lib/useScrollLock';
import { useDialogFocus } from '../lib/useDialogFocus';
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const BASE = import.meta.env.BASE_URL;
const EMAIL = 'jules.gilli@live.fr';

/** Each anchor, and the picture of its subject shown beside the list while it is hovered. */
const MENU: { key: 'musee' | 'games' | 'tools' | 'about' | 'contact'; href: string; img?: string; fit?: 'contain' }[] = [
  { key: 'musee', href: '#musee', img: 'images/menu/musee.webp' },
  { key: 'games', href: '#games', img: 'videos/hero/feel.webp' },
  { key: 'tools', href: '#tools', img: 'images/menu/outils.webp', fit: 'contain' },
  { key: 'about', href: '#about', img: 'images/menu/apropos.webp', fit: 'contain' },
  { key: 'contact', href: '#contact' },
];

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  // the menu drops from the top, and goes back up before it is removed
  const [state, setState] = useState<'closed' | 'open' | 'closing'>('closed');
  const open = state !== 'closed';
  const setOpen = (v: boolean) => {
    if (v) setState('open');
    else if (reduced()) setState('closed');
    else {
      setState('closing');
      window.setTimeout(() => setState('closed'), 480);
    }
  };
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

  const item = MENU[hover];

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
        <div
          ref={menu}
          id="d-menu"
          role="dialog"
          aria-modal="true"
          aria-label={t('duo.menu')}
          tabIndex={-1}
          className={`fixed inset-0 z-[60] flex outline-none ${state === 'closing' ? 'd-lift' : 'd-drop'}`}
        >
          <div className="relative hidden w-1/2 overflow-hidden bg-[#121212] md:block" aria-hidden>
            {item.img ? (
              <img
                key={item.key}
                src={`${BASE}${item.img}`}
                alt=""
                className={`d-focus absolute inset-0 h-full w-full ${item.fit === 'contain' ? 'object-contain p-[8%]' : 'object-cover'}`}
              />
            ) : (
              <div key={item.key} className="d-focus absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center text-[#f2efe6]">
                <p className="d-small max-w-[30ch]">{t('contact.subtitle')}</p>
                <p className="d-display text-[clamp(32px,4.4vw,72px)] leading-none text-[var(--d-red)]">{EMAIL}</p>
              </div>
            )}
            <span className="d-display absolute left-4 top-4 text-[24px] text-[#f2efe6]">Jules Gilli</span>
          </div>
          <div className="flex w-full flex-col bg-[var(--d-red)] text-[#121212] md:w-1/2">
            <div className="d-pad flex h-14 items-start justify-between gap-6 pt-4 md:h-auto md:pt-4">
              <Mark className="h-9 w-9 shrink-0" />
              <p className="d-label hidden max-w-[34ch] md:block">{t('duo.menuLead')}</p>
              <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] text-[19px]">
                {t('duo.close')} ✕
              </button>
            </div>
            <nav aria-label={t('nav.label')} className="d-menu-nav d-pad flex flex-1 flex-col justify-center gap-1 md:gap-1.5">
              {MENU.map((m, i) => (
                <a
                  key={m.key}
                  href={m.href}
                  onClick={() => setOpen(false)}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  className="d-menu-item flex items-baseline justify-between"
                >
                  <span className="d-display text-[36px] md:text-[clamp(40px,4.8vw,84px)]">[{ROMAN[i]}]</span>
                  <span className="d-display text-[54px] md:text-[clamp(56px,7vw,124px)]">{t(`duo.menuItems.${m.key}`)}</span>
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
