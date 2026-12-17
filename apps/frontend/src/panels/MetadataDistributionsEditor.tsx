import type { TFunction } from '../i18n.js';
import { METADATA_DISTRIBUTION_FORMATS, METADATA_DISTRIBUTION_LIMITS as limits, type MetadataDistributionForm } from '../../../../packages/core/src/metadataDistributions.js';
export default function MetadataDistributionsEditor({ value, onChange, error, t }: { value: MetadataDistributionForm[]; onChange: (value: MetadataDistributionForm[]) => void; error: string | null; t: TFunction }) {
  const change = (id: string, field: keyof MetadataDistributionForm, text: string) => onChange(value.map(e => e.id === id ? { ...e, [field]: text } : e));
  return <section aria-label={t('metadataDistributions.heading')}>
    <h4>{t('metadataDistributions.heading')}</h4><p>{t('metadataDistributions.scope')}</p><p className="muted">{t('metadataDistributions.retention')}</p>
    {value.map(entry => <fieldset key={entry.id}><legend>{entry.title || t('metadataDistributions.new')}</legend>
      <div className="publicationFields">
        <label>{t('metadataDistributions.title')}<input maxLength={limits.title} value={entry.title} onChange={e => change(entry.id, 'title', e.target.value)} /></label>
        <label>{t('metadataDistributions.url')}<input type="url" maxLength={limits.url} value={entry.url} onChange={e => change(entry.id, 'url', e.target.value)} /></label>
        <label>{t('metadataDistributions.format')}<select value={entry.format} onChange={e => change(entry.id, 'format', e.target.value)}><option value="">—</option>
          {Object.entries(METADATA_DISTRIBUTION_FORMATS).map(([format,mime]) => <option key={format} value={format}>{format} ({mime})</option>)}
        </select></label>
        <label>{t('metadataDistributions.description')}<textarea maxLength={limits.description} value={entry.description} onChange={e => change(entry.id, 'description', e.target.value)} /></label>
      </div>
      <button type="button" className="ghostAction" onClick={() => onChange(value.filter(e => e.id !== entry.id))}>{t('metadataDistributions.remove')}</button>
    </fieldset>)}
    <button type="button" className="secondaryAction" disabled={value.length >= limits.entries} onClick={() => onChange([...value, { id: crypto.randomUUID(), title: '', description: '', url: '', format: '' }])}>{t('metadataDistributions.add')}</button>
    {error && <p role="alert">{t(error as Parameters<TFunction>[0])}</p>}
  </section>;
}
