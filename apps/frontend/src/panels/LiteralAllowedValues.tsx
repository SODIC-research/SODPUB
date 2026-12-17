import type { TFunction } from '../i18n.js';

export function LiteralAllowedValues({ values, onChange, t }: { values?: string[]; onChange: (values: string[] | undefined) => void; t: TFunction }) {
  return <>
    <label><input type="checkbox" role="switch" checked={values !== undefined} onChange={e => onChange(e.target.checked ? [''] : undefined)} />{t('propertyCheck.allowedValues')}</label>
    {values && <>
      <p>{t('propertyCheck.allowedValuesHelp')}</p>
      {values.map((value, index) => <div key={index}>
        <label>{t('propertyCheck.allowedValue')} {index + 1}<textarea rows={1} maxLength={500} value={value} onChange={e => onChange(values.map((v, i) => i === index ? e.target.value : v))} /></label>
        <button type="button" aria-label={`${t('propertyCheck.removeAllowedValue')} ${index + 1}`} onClick={() => onChange(values.filter((_, i) => i !== index))}>{t('propertyCheck.removeAllowedValue')}</button>
      </div>)}
      <button type="button" disabled={values.length >= 100} onClick={() => onChange([...values, ''])}>{t('propertyCheck.addAllowedValue')}</button>
    </>}
  </>;
}
