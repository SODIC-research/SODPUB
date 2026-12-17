import { useId } from 'react';
import { METADATA_LANGUAGE_LIMITS as limits, type MetadataLanguageForm } from '../../../../packages/core/src/metadataLanguages.js';
import type { TFunction } from '../i18n.js';

export default function MetadataLanguagesEditor({ value, onChange, error, t }: { value: MetadataLanguageForm; onChange: (next: MetadataLanguageForm) => void; error: string | null; t: TFunction }) {
  const listId = useId();
  const update = (index: number, field: keyof MetadataLanguageForm['translations'][number], text: string) => onChange({ ...value,
    translations: value.translations.map((entry, i) => i === index ? { ...entry, [field]: text } : entry) });
  return <><details className="metadataLanguagesEditor"><summary>{t('metadataLanguages.heading')} · {value.primaryLanguage || '—'} · {value.translations.length}</summary>
    <p>{t('metadataLanguages.scope')}</p>
    <datalist id={listId}>{['de', 'en', 'de-DE', 'en-GB', 'fr', 'es', 'it', 'nl', 'pl', 'uk', 'ar', 'zh-Hant'].map(tag => <option key={tag} value={tag} />)}</datalist>
    <label>{t('metadataLanguages.primary')}<input type="text" maxLength={limits.tag} list={listId} autoCapitalize="none" autoComplete="off" spellCheck={false}
      value={value.primaryLanguage} onChange={event => onChange({ ...value, primaryLanguage: event.target.value })} /></label>
    <p className="muted">{t('metadataLanguages.primaryHint')}</p>
    {value.translations.map((entry, index) => <fieldset key={index} className="metadataLanguageVariant"><legend>{t('metadataLanguages.variant')} {index + 1}</legend>
      <label>{t('metadataLanguages.language')}<input type="text" maxLength={limits.tag} list={listId} autoCapitalize="none" autoComplete="off" spellCheck={false}
        value={entry.language} onChange={event => update(index, 'language', event.target.value)} /></label>
      <label>{t('metadataLanguages.title')}<input value={entry.title} maxLength={limits.title} onChange={event => update(index, 'title', event.target.value)} /></label>
      <label>{t('metadataLanguages.description')}<textarea rows={4} value={entry.description} maxLength={limits.description} onChange={event => update(index, 'description', event.target.value)} /></label>
      <label>{t('metadataLanguages.keywords')}<textarea rows={3} value={entry.keywords} maxLength={limits.keywords * (limits.keyword + 2)} onChange={event => update(index, 'keywords', event.target.value)} /></label>
      <button type="button" className="ghostAction" onClick={() => onChange({ ...value, translations: value.translations.filter((_, i) => i !== index) })}>{t('metadataLanguages.remove')}</button>
    </fieldset>)}
    <button type="button" className="secondaryAction" disabled={value.translations.length >= limits.translations} onClick={() => onChange({ ...value,
      translations: [...value.translations, { language: '', title: '', description: '', keywords: '' }] })}>{t('metadataLanguages.add')}</button>
    <p className="muted">{t('metadataLanguages.limits')}</p><p className="muted">{t('metadataLanguages.portalHint')}</p>
  </details>{error && <p role="alert">{t(error as Parameters<TFunction>[0])}</p>}</>;
}
