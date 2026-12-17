import type { LiteralLengthRange as Range } from '../../../../packages/core/src/literalLength.js';
import type { TFunction } from '../i18n.js';

export function LiteralLengthRange({ range, onChange, t }: { range?: Range; onChange: (range: Range | undefined) => void; t: TFunction }) {
  const setBound = (key: 'min' | 'max', value: string) => {
    const next = { ...range }; if (value === '') delete next[key]; else next[key] = Number(value); onChange(next);
  };
  return <>
    <label><input type="checkbox" role="switch" checked={range !== undefined} onChange={e => onChange(e.target.checked ? {} : undefined)} />{t('propertyCheck.lengthRange')}</label>
    {range && <>
      <p>{t('propertyCheck.lengthHelp')}</p>
      <label>{t('propertyCheck.lengthMinimum')}<input type="number" min={0} max={1000000} step={1} value={range.min ?? ''} onChange={e => setBound('min', e.target.value)} /></label>
      <label>{t('propertyCheck.lengthMaximum')}<input type="number" min={0} max={1000000} step={1} value={range.max ?? ''} onChange={e => setBound('max', e.target.value)} /></label>
    </>}
  </>;
}
