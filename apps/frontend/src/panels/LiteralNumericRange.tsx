import type { NumericRange } from '../../../../packages/core/src/numericRange.js';
import type { TFunction } from '../i18n.js';

export function LiteralNumericRange({ range, onChange, t }: { range?: NumericRange; onChange: (range: NumericRange | undefined) => void; t: TFunction }) {
  const setBound = (key: 'min' | 'max', value: string) => {
    const next = { ...range };
    if (value === '') { delete next[key]; delete next[key === 'min' ? 'minInclusive' : 'maxInclusive']; }
    else next[key] = value;
    onChange(next);
  };
  return <>
    <label><input type="checkbox" role="switch" checked={range !== undefined} onChange={e => onChange(e.target.checked ? {} : undefined)} />{t('propertyCheck.numericRange')}</label>
    {range && <>
      <p>{t('propertyCheck.numericRangeHelp')}</p>
      <label>{t('propertyCheck.minimum')}<input type="text" maxLength={500} value={range.min ?? ''} onChange={e => setBound('min', e.target.value)} /></label>
      <label>{t('propertyCheck.minimumMode')}<select disabled={range.min === undefined} value={range.minInclusive === false ? 'exclusive' : 'inclusive'} onChange={e => onChange({ ...range, minInclusive: e.target.value === 'inclusive' })}>
        <option value="inclusive">{t('rowModel.inclusive')}</option><option value="exclusive">{t('rowModel.exclusive')}</option>
      </select></label>
      <label>{t('propertyCheck.maximum')}<input type="text" maxLength={500} value={range.max ?? ''} onChange={e => setBound('max', e.target.value)} /></label>
      <label>{t('propertyCheck.maximumMode')}<select disabled={range.max === undefined} value={range.maxInclusive === false ? 'exclusive' : 'inclusive'} onChange={e => onChange({ ...range, maxInclusive: e.target.value === 'inclusive' })}>
        <option value="inclusive">{t('rowModel.inclusive')}</option><option value="exclusive">{t('rowModel.exclusive')}</option>
      </select></label>
    </>}
  </>;
}
