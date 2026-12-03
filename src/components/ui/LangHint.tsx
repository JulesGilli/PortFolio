import { useSyncExternalStore, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { hasLanguageChoice, rememberLanguage } from '../../i18n';

/**
 * One discreet line for readers whose browser is not in French: the English edition exists.
 * The site never switches language on its own (each language keeps its own URL, which is
 * what search engines index); it only says so, once, until the reader answers.
 */

const DISMISSED_KEY = 'lang-hint';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

let dismissed = false;
const subs = new Set<() => void>();

function subscribe(notify: () => void) {
  subs.add(notify);
  window.addEventListener('languagechange', notify);
  return () => {
    subs.delete(notify);
    window.removeEventListener('languagechange', notify);
  };
}

/** True when the browser reads no French and the reader has neither picked a language nor closed the line. */
function offered(): boolean {
  if (dismissed || hasLanguageChoice()) return false;
  try {
    if (localStorage.getItem(DISMISSED_KEY)) return false;
  } catch {
    /* storage blocked: the line can still be shown, and closed for this visit */
  }
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
  return !langs.some((l) => l.toLowerCase().startsWith('fr'));
}

function dismiss() {
  dismissed = true;
  try {
    localStorage.setItem(DISMISSED_KEY, '1');
  } catch {
    /* storage blocked */
  }
  subs.forEach((notify) => notify());
}

export function LangHint() {
  const { i18n } = useTranslation();
  const show = useSyncExternalStore(subscribe, offered, () => false);
  const lng = (i18n.resolvedLanguage || i18n.language || 'fr').slice(0, 2);
  if (!show || lng !== 'fr') return null;

  const toEnglish = (e: MouseEvent) => {
    e.preventDefault();
    rememberLanguage('en');
    i18n.changeLanguage('en'); // the app then moves the URL to /en/…
  };

  return (
    <p lang="en" className="t-meta rule-in flex min-h-[40px] items-center justify-center gap-2 py-1">
      <a href={`${BASE}/en${window.location.pathname.replace(BASE, '')}`} onClick={toEnglish} className="u-link">
        This site is available in English <span aria-hidden>→</span>
      </a>
      <button type="button" onClick={dismiss} aria-label="Dismiss" className="ink2 grid h-10 w-10 place-items-center text-[16px] hover:text-ink">
        <span aria-hidden>×</span>
      </button>
    </p>
  );
}
