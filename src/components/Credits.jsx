import { useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { GUNS } from '../data/catalog';
import { CREDITS, FIGURE_CREDIT, TOOLS } from '../data/credits';
import { FIGURE } from '../three/figure';
import { Thumb } from './ui';

// guns can share a category
const PARTS = [...new Set(GUNS.flatMap((g) => g.categories))].flatMap((def) => def.parts.filter((x) => x.id !== 'none').map((part) => ({ def, part })));

const Out = ({ href, children }) =>
  href ? <a href={href} target="_blank" rel="noreferrer">{children}</a> : children;

function Entry({ t, lang, credit, parts }) {
  return (
    <li>
      <h3><Out href={credit.url}>{credit.title}</Out></h3>
      <p>
        {t('madeBy')} {credit.author ? <b><Out href={credit.authorUrl}>{credit.author}</Out></b> : <em>{t('unknownAuthor')}</em>}
        {credit.source && <> · {credit.source}</>}
        {credit.license && <> · <Out href={credit.license.url}>{credit.license.label}</Out></>}
      </p>
      {credit.character && <p><Out href={credit.character.url}>{credit.character.label}</Out></p>}
      {parts ? (
        <>
          <ul className="used">
            {parts.map(({ def, part }) => (
              <li key={`${def.id}/${part.id}`}><Thumb def={def} part={part} color="black" />{part[lang]}</li>
            ))}
          </ul>
          <p className="note">{t('changesMade')} {credit.changes[lang]}</p>
        </>
      ) : (
        <p className="note">{credit.about[lang]}</p>
      )}
    </li>
  );
}

export default function Credits({ t, lang, onClose }) {
  const el = useRef(null);
  useEffect(() => {
    el.current.focus();
  }, []);
  const entries = Object.entries(CREDITS).map(([key, credit]) => ({ key, credit, parts: PARTS.filter((x) => x.part.credit === key) }));
  const live = entries.filter((e) => e.parts.length);
  const planned = entries.filter((e) => !e.parts.length && e.credit.about);
  const own = PARTS.filter((x) => !x.part.credit).length;
  return (
    <section className="credits" aria-labelledby="credits-title" tabIndex={-1} ref={el}>
      <div>
        <button type="button" onClick={onClose}><ArrowLeft size={18} />{t('backToBuilder')}</button>
        <h1 id="credits-title">{t('credits')}</h1>
        <p>{t('creditsIntro')}</p>

        <h2>{t('creditsLive')}</h2>
        <ul className="entries">
          {live.map((e) => <Entry key={e.key} t={t} lang={lang} credit={e.credit} parts={e.parts} />)}
          <li>
            <h3>{t('creditsOwn')}</h3>
            <p>{t('creditsOwnNote').replace('{n}', own)}</p>
          </li>
        </ul>

        {FIGURE && (
          <>
            <h2>{t('creditsFigure')}</h2>
            <ul className="entries"><Entry t={t} lang={lang} credit={FIGURE_CREDIT} /></ul>
          </>
        )}

        {planned.length > 0 && (
          <>
            <h2>{t('creditsPlanned')}</h2>
            <p className="note">{t('creditsPlannedNote')}</p>
            <ul className="entries">
              {planned.map((e) => <Entry key={e.key} t={t} lang={lang} credit={e.credit} />)}
            </ul>
          </>
        )}

        <h2>{t('creditsTools')}</h2>
        <ul className="toolsused">
          {TOOLS.map(([name, url, license]) => <li key={name}><Out href={url}>{name}</Out> <small>{license}</small></li>)}
        </ul>
        <p className="note">{t('creditsMarks')}</p>
      </div>
    </section>
  );
}
