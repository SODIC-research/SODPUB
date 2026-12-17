import { isConditionalNestedPresence, isExpressionNestedPresence, normalizeNestedResourcePresence, type NestedResourcePresence, type NestedPresenceCondition } from '../../../../packages/core/src/nestedPresence.js';
import { NestedConditionSummary, NestedPresenceConditionEditor, type PresenceColumns } from './NestedPresenceCondition.js';
import { NestedExpressionSummary, NestedPresenceExpressionEditor } from './NestedPresenceExpression.js';
export { NestedConditionSummary } from './NestedPresenceCondition.js';
import type { TFunction } from '../i18n.js';

export function NestedPresenceSummary({ presence, inherited, t }: { presence?: NestedResourcePresence; inherited?: boolean; t: TFunction }) {
  return <div><p>{t('nested.presence')}: {t(presence ? `nested.presence.${presence.mode}` : inherited ? 'nested.hierarchy.parentRows' : 'nested.presence.always')}</p>
    {isExpressionNestedPresence(presence) ? <NestedExpressionSummary expression={presence.expression} t={t} /> : isConditionalNestedPresence(presence) ? <ul>{presence.conditions.map((condition, index) => <li key={index}><NestedConditionSummary condition={condition} t={t} /></li>)}</ul>
      : presence && <p>{t('nested.presence.columns')}: {presence.columnIndices.map(index => index + 1).join(', ')}</p>}
  </div>;
}
export function NestedPresenceRule({ presence, inherited, columns, onChange, t }: { presence?: NestedResourcePresence; inherited?: boolean; columns: PresenceColumns; onChange: (presence?: NestedResourcePresence) => void; t: TFunction }) {
  const chooseMode = (mode: string) => {
    if (mode === 'always') { onChange(undefined); return; }
    if (mode === 'expression') {
      if (isExpressionNestedPresence(presence)) return;
      if (isConditionalNestedPresence(presence)) onChange({ mode, expression: { operator: presence.mode === 'all-conditions' ? 'all' : 'any', operands: presence.conditions.map(condition => ({ operator: 'condition', condition })) } });
      else if (presence && presence.columnIndices.length) onChange({ mode, expression: { operator: presence.mode === 'all-nonempty' ? 'all' : 'any', operands: presence.columnIndices.map(columnIndex => ({ operator: 'condition', condition: { columnIndex, nonempty: true } })) } });
      else onChange({ mode, expression: { operator: 'condition', condition: { columnIndex: -1, equals: '' } } });
      return;
    }
    if (mode === 'all-conditions' || mode === 'any-conditions') {
      onChange({ mode, conditions: isConditionalNestedPresence(presence) ? presence.conditions : [{ columnIndex: -1, equals: '' }] }); return;
    }
    onChange({ mode: mode as 'any-nonempty' | 'all-nonempty', columnIndices: presence && 'columnIndices' in presence ? presence.columnIndices : [] });
  };
  const updateCondition = (index: number, condition: NestedPresenceCondition) => {
    if (isConditionalNestedPresence(presence)) onChange({ ...presence, conditions: presence.conditions.map((entry, i) => index === i ? condition : entry) });
  };
  let invalid = false;
  try { normalizeNestedResourcePresence(presence, columns.length); } catch { invalid = true; }
  return <fieldset><legend>{t('nested.presence')}</legend>
    <label>{t('nested.presence.mode')}<select value={presence?.mode ?? 'always'} onChange={event => chooseMode(event.target.value)}>
      <option value="always">{t(inherited ? 'nested.hierarchy.parentRows' : 'nested.presence.always')}</option><option value="any-nonempty">{t('nested.presence.any-nonempty')}</option><option value="all-nonempty">{t('nested.presence.all-nonempty')}</option>
      <option value="all-conditions">{t('nested.presence.all-conditions')}</option><option value="any-conditions">{t('nested.presence.any-conditions')}</option>
      <option value="expression">{t('nested.presence.expression')}</option>
    </select></label>
    <p>{t('nested.presence.help')}</p>
    {isExpressionNestedPresence(presence) && <NestedPresenceExpressionEditor expression={presence.expression} columns={columns} onChange={expression => onChange({ mode: 'expression', expression })} t={t} />}
    {presence && 'columnIndices' in presence && <><p>{t('nested.presence.columns')}</p>{columns.map(column => <label key={column.columnIndex}>
      <input type="checkbox" checked={presence.columnIndices.includes(column.columnIndex)} disabled={presence.columnIndices.length >= 8 && !presence.columnIndices.includes(column.columnIndex)} onChange={event => onChange({ ...presence, columnIndices: event.target.checked ? [...presence.columnIndices, column.columnIndex] : presence.columnIndices.filter(index => index !== column.columnIndex) })} />{column.columnIndex + 1}: {column.name}
    </label>)}
      {presence.columnIndices.filter(index => !columns.some(column => column.columnIndex === index)).map(index => <p key={index}>{t('instanceRdf.column')} {index + 1}: {t('nested.notAvailable')} <button type="button" onClick={() => onChange({ ...presence, columnIndices: presence.columnIndices.filter(entry => entry !== index) })}>{t('nested.condition.remove')}</button></p>)}
      {!presence.columnIndices.length && <p role="alert">{t('nested.presence.requiredColumns')}</p>}
    </>}
    {isConditionalNestedPresence(presence) && <>
      <p>{t('nested.condition.help')}</p>
      {presence.conditions.map((condition, index) => <fieldset key={index}><legend>{t('nested.condition.heading')} {index + 1}</legend>
        <NestedPresenceConditionEditor condition={condition} columns={columns} onChange={next => updateCondition(index, next)} t={t} />
        <button type="button" disabled={presence.conditions.length === 1} onClick={() => onChange({ ...presence, conditions: presence.conditions.filter((_, i) => i !== index) })}>{t('nested.condition.remove')}</button>
      </fieldset>)}
      <button type="button" disabled={presence.conditions.length >= 4} onClick={() => onChange({ ...presence, conditions: [...presence.conditions, { columnIndex: -1, equals: '' }] })}>{t('nested.condition.add')}</button>
    </>}
    {invalid && <p role="alert">{t('nested.presence.invalid')}</p>}
  </fieldset>;
}
