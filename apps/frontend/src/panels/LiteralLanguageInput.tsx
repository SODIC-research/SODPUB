import { useId } from 'react';
import { normalizeLiteralLanguage } from '../../../../packages/core/src/literalLanguage.js';
import type { TFunction } from '../i18n.js';

export default function LiteralLanguageInput({ value, required, onChange, t }: {
  value: string; required: boolean; onChange: (value: string) => void; t: TFunction;
}) {
  const id = useId(); let invalid = false;
  try { if (value) normalizeLiteralLanguage(value); } catch { invalid = true; }
  return <div className="literalLanguageInput">
    <label htmlFor={id}>{t('literalLanguage.input')}<input id={id} type="text" list={id + '-choices'} maxLength={63}
      value={value} placeholder="de, en, fr, de-DE" aria-invalid={invalid} aria-required={required} aria-describedby={id + '-help'} onChange={event => onChange(event.target.value)} /></label>
    <datalist id={id + '-choices'}>{['de', 'en', 'fr', 'es', 'it', 'nl', 'pl', 'cs', 'pt', 'sv', 'da', 'fi'].map(language => <option key={language} value={language} />)}</datalist>
    <p id={id + '-help'}>{t('literalLanguage.scope')}</p>
    {required && !value && <p role="status">{t('literalLanguage.required')}</p>}
    {invalid && <p role="alert">{t('literalLanguage.invalid')}</p>}
  </div>;
}
