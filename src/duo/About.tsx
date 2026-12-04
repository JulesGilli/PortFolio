import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Words } from './Mark';
import { useReveal, useTone } from './scroll';

const EMAIL = 'jules.gilli@live.fr';

/** What the games are built on, in one sentence; then what and with whom. */
export function About() {
  const { t } = useTranslation();
  const statement = useRef<HTMLParagraphElement>(null);
  const cols = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  useTone(section, 'light');
  useReveal(statement, 0.15);
  useReveal(cols, 0.3);

  return (
    <section ref={section} id="about" className="d-pad pb-[18svh] pt-[10svh]" aria-labelledby="about-title">
      <h2 id="about-title" className="sr-only">
        {t('duo.menuItems.about')}
      </h2>
      <p ref={statement} className="d-rise d-statement max-w-[24ch] md:max-w-none">
        <Words text={t('duo.about.statement')} />
      </p>

      <div ref={cols} className="d-rise mt-[12svh] grid gap-10 border-t border-current pt-5 md:ml-[42%] md:grid-cols-2 md:gap-8">
        <div>
          <h3 className="d-label d-square">{t('duo.about.whatLabel')}</h3>
          <p className="d-small mt-4 max-w-[34ch]">{t('duo.about.what')}</p>
        </div>
        <div>
          <h3 className="d-label d-square">{t('duo.about.whoLabel')}</h3>
          <p className="d-small mt-4 max-w-[34ch]">{t('duo.about.who')}</p>
        </div>
        <a href={`mailto:${EMAIL}`} className="d-link justify-self-start text-[19px]">
          {t('duo.about.write')}
        </a>
      </div>
    </section>
  );
}
