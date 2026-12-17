import type { NestedPresenceCondition } from '../../../../packages/core/src/nestedPresenceCondition.js';
import type { NumericRange } from '../../../../packages/core/src/numericRange.js';
import type { TFunction } from '../i18n.js';

export type PresenceColumns = { columnIndex: number; name: string }[];
export function NestedConditionSummary({ condition, t }: { condition: NestedPresenceCondition; t: TFunction }) {
  const range = condition.numericRange;
  return <>{t('instanceRdf.column')} {condition.columnIndex + 1}: {range ? <code>
    {range.min !== undefined && <>{range.minInclusive === false ? '>' : '≥'} {range.min}</>}
    {range.min !== undefined && range.max !== undefined && <> {t('rowModel.and')} </>}
    {range.max !== undefined && <>{range.maxInclusive === false ? '<' : '≤'} {range.max}</>}
  </code> : condition.nonempty ? t('nested.condition.nonempty') : <>{t('nested.condition.equals')} <code>{JSON.stringify(condition.equals)}</code></>}</>;
}
function NumericConditionRange({ range, onChange, t }: { range: NumericRange; onChange: (range: NumericRange) => void; t: TFunction }) {
  const setBound = (key: 'min' | 'max', value: string) => {
    const next = { ...range };
    if (value === '') { delete next[key]; delete next[key === 'min' ? 'minInclusive' : 'maxInclusive']; }
    else next[key] = value;
    onChange(next);
  };
  return <>
    <p>{t('nested.condition.numericHelp')}</p>
    <label>{t('rowModel.minimum')}<input type="text" maxLength={500} value={range.min ?? ''} onChange={event => setBound('min', event.target.value)} /></label>
    <label>{t('rowModel.minimumMode')}<select disabled={range.min === undefined} value={range.minInclusive === false ? 'exclusive' : 'inclusive'} onChange={event => onChange({ ...range, minInclusive: event.target.value === 'inclusive' })}><option value="inclusive">{t('rowModel.inclusive')}</option><option value="exclusive">{t('rowModel.exclusive')}</option></select></label>
    <label>{t('rowModel.maximum')}<input type="text" maxLength={500} value={range.max ?? ''} onChange={event => setBound('max', event.target.value)} /></label>
    <label>{t('rowModel.maximumMode')}<select disabled={range.max === undefined} value={range.maxInclusive === false ? 'exclusive' : 'inclusive'} onChange={event => onChange({ ...range, maxInclusive: event.target.value === 'inclusive' })}><option value="inclusive">{t('rowModel.inclusive')}</option><option value="exclusive">{t('rowModel.exclusive')}</option></select></label>
  </>;
}
export function NestedPresenceConditionEditor({ condition, columns, onChange, t }: { condition: NestedPresenceCondition; columns: PresenceColumns; onChange: (condition: NestedPresenceCondition) => void; t: TFunction }) {
  return <>
    <label>{t('instanceRdf.column')}<select value={condition.columnIndex < 0 ? '' : condition.columnIndex} onChange={event => onChange({ ...condition, columnIndex: event.target.value === '' ? -1 : Number(event.target.value) })}>
      <option value="">—</option>{condition.columnIndex >= 0 && !columns.some(column => column.columnIndex === condition.columnIndex) && <option value={condition.columnIndex}>{condition.columnIndex + 1}: {t('nested.notAvailable')}</option>}{columns.map(column => <option key={column.columnIndex} value={column.columnIndex}>{column.columnIndex + 1}: {column.name}</option>)}
    </select></label>
    <label>{t('nested.condition.kind')}<select value={condition.numericRange !== undefined ? 'numeric' : condition.nonempty ? 'nonempty' : 'equals'} onChange={event => onChange(event.target.value === 'numeric' ? { columnIndex: condition.columnIndex, numericRange: {} } : event.target.value === 'nonempty' ? { columnIndex: condition.columnIndex, nonempty: true } : { columnIndex: condition.columnIndex, equals: '' })}>
      <option value="equals">{t('nested.condition.equals')}</option><option value="numeric">{t('nested.condition.numeric')}</option><option value="nonempty">{t('nested.condition.nonempty')}</option>
    </select></label>
    {condition.numericRange !== undefined ? <NumericConditionRange range={condition.numericRange} onChange={numericRange => onChange({ columnIndex: condition.columnIndex, numericRange })} t={t} />
      : condition.nonempty ? null : <label>{t('nested.condition.value')}<input type="text" maxLength={500} value={condition.equals} onChange={event => onChange({ columnIndex: condition.columnIndex, equals: event.target.value })} /></label>}
  </>;
}
