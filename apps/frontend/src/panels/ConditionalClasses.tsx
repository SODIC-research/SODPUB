import type { TFunction } from '../i18n.js';
import type { ClassCondition, ConditionalClassRule, LegacyConditionalClassRule, conditionalClassMatchReport } from '../../../../packages/core/src/rowSubjectModel.js';
import { normalizeNumericRange } from '../../../../packages/core/src/numericRange.js';
import { normalizeNestedPresenceExpression } from '../../../../packages/core/src/nestedPresenceExpression.js';
import { ExpressionInlineSummary, NestedPresenceExpressionEditor, presenceNodePath } from './NestedPresenceExpression.js';
import { NestedConditionSummary } from './NestedPresenceCondition.js';
import { ReferenceItem } from './ReferencePolicy.js';

import type { ClassConditionDraft, ClassRuleDraft } from '../../../../packages/core/src/modelingDrafts.js';
export type ClassConditionInput = ClassConditionDraft;
type LegacyRuleInput = ClassConditionInput & { classIRI: string; and?: ClassConditionInput[]; expression?: never };
export type ClassRuleInput = ClassRuleDraft;
export const classRuleInput = (rule: ConditionalClassRule): ClassRuleInput => rule.expression !== undefined ? { classIRI: rule.classIRI, expression: rule.expression }
  : { ...rule, columnIndex: String(rule.columnIndex), and: rule.and?.map(condition => ({ ...condition, columnIndex: String(condition.columnIndex) })) };
export const classRuleDefinition = (rule: ClassRuleInput): ConditionalClassRule => rule.expression !== undefined ? { classIRI: rule.classIRI, expression: rule.expression }
  : { ...rule, columnIndex: Number(rule.columnIndex), and: rule.and?.map(condition => ({ ...condition, columnIndex: Number(condition.columnIndex) })) } as LegacyConditionalClassRule;
export function invalidClassRule(rule: ClassRuleInput, columns: number): boolean {
  if (!rule.classIRI) return true;
  if (rule.expression !== undefined) {
    try { normalizeNestedPresenceExpression(rule.expression, columns); return false; } catch { return true; }
  }
  return invalidClassCondition(rule) || !!rule.and?.some(invalidClassCondition);
}
export function invalidClassCondition(condition: ClassConditionInput): boolean {
  if (condition.columnIndex === '') return true;
  if (condition.numericRange !== undefined) {
    try { normalizeNumericRange(condition.numericRange); } catch { return true; }
  }
  return false;
}
export function ClassRuleDescription({ rule, t }: { rule: ConditionalClassRule; t: TFunction }) {
  if (rule.expression !== undefined) return <ExpressionInlineSummary expression={rule.expression} t={t} />;
  const describe = (c: ClassCondition) => c.numericRange ? <>
    {c.numericRange.min !== undefined && <>{c.numericRange.minInclusive === false ? '>' : '≥'} {c.numericRange.min}</>}
    {c.numericRange.min !== undefined && c.numericRange.max !== undefined && <> {t('rowModel.and')} </>}
    {c.numericRange.max !== undefined && <>{c.numericRange.maxInclusive === false ? '<' : '≤'} {c.numericRange.max}</>}
  </> : JSON.stringify(c.equals);
  return <>{[rule, ...(rule.and ?? [])].map((c, i) => <span key={i}>{i > 0 && <> {t('rowModel.and')} </>}{c.columnIndex + 1}: <code>{describe(c)}</code></span>)}</>;
}
export function ClassRuleReport({ rule, t }: { rule: ReturnType<typeof conditionalClassMatchReport>; t: TFunction }) {
  const expressionReport = 'expressionReport' in rule ? rule.expressionReport : undefined;
  return <div><p><ClassRuleDescription rule={rule} t={t} /> → <code>{rule.classIRI}</code>: {rule.matchedRows}</p>
    {rule.numericInvalidRows !== undefined && <p>{t(expressionReport ? 'classExpression.invalidNumbers' : 'rowModel.numericInvalidRows')}: {rule.numericInvalidRows}</p>}
    {expressionReport && <>
      <p>{t('classExpression.emptyNumbers')}: {'numericEmptyValues' in rule ? rule.numericEmptyValues : 0}</p>
      <details><summary>{t('nested.expression.nodeMatches')}</summary><p>{t('classExpression.countsHelp')}</p><ul>{expressionReport.nodes.map(node => <li key={node.path.join('.')}>
        {presenceNodePath(node.path, t)} · {t(`nested.expression.${node.operator}`)}: {node.matchedRows}
      </li>)}</ul><ul>{expressionReport.conditions.map((condition, index) => <li key={index}>
        {presenceNodePath(condition.expressionPath!, t)} · <NestedConditionSummary condition={condition} t={t} />: {condition.matchedRows}
      </li>)}</ul></details>
    </>}
    {!!rule.numericFindings?.length && <details><summary>{t('rowModel.numericFindings')}</summary><ul>{rule.numericFindings.map((f, i) => <li key={i}>{t('rowModel.row')} {f.row}, {t('rowModel.conditionColumn')} {f.columnIndex + 1}{'expressionPath' in f && Array.isArray(f.expressionPath) && <> · {presenceNodePath(f.expressionPath, t)}</>}: <code>{JSON.stringify(f.value)}</code></li>)}</ul></details>}
  </div>;
}
function ConditionValue({ condition, label, valueLabel, onChange, t }: { condition: ClassConditionInput; label: string; valueLabel: string; onChange: (condition: ClassConditionInput) => void; t: TFunction }) {
  const range = condition.numericRange;
  const setBound = (bound: 'min' | 'max', value: string) => {
    const next = { ...range };
    if (value === '') { delete next[bound]; delete next[bound === 'min' ? 'minInclusive' : 'maxInclusive']; }
    else next[bound] = value;
    onChange({ ...condition, numericRange: next });
  };
  let invalidRange = false;
  if (range) { try { normalizeNumericRange(range); } catch { invalidRange = true; } }
  return <>
    <label>{t('rowModel.conditionMode')} {label}<select value={range ? 'numeric' : 'exact'} onChange={e => onChange(e.target.value === 'numeric' ? { columnIndex: condition.columnIndex, numericRange: {} } : { columnIndex: condition.columnIndex, equals: '' })}>
      <option value="exact">{t('rowModel.exactMode')}</option><option value="numeric">{t('rowModel.numericMode')}</option>
    </select></label>
    {range ? <>
      <p>{t('rowModel.numericHelp')}</p>
      <label>{t('rowModel.minimum')} {label}<input type="text" maxLength={500} value={range.min ?? ''} onChange={e => setBound('min', e.target.value)} /></label>
      <label>{t('rowModel.minimumMode')} {label}<select disabled={range.min === undefined} value={range.minInclusive === false ? 'exclusive' : 'inclusive'} onChange={e => onChange({ ...condition, numericRange: { ...range, minInclusive: e.target.value === 'inclusive' } })}>
        <option value="inclusive">{t('rowModel.inclusive')}</option><option value="exclusive">{t('rowModel.exclusive')}</option>
      </select></label>
      <label>{t('rowModel.maximum')} {label}<input type="text" maxLength={500} value={range.max ?? ''} onChange={e => setBound('max', e.target.value)} /></label>
      <label>{t('rowModel.maximumMode')} {label}<select disabled={range.max === undefined} value={range.maxInclusive === false ? 'exclusive' : 'inclusive'} onChange={e => onChange({ ...condition, numericRange: { ...range, maxInclusive: e.target.value === 'inclusive' } })}>
        <option value="inclusive">{t('rowModel.inclusive')}</option><option value="exclusive">{t('rowModel.exclusive')}</option>
      </select></label>
      {invalidRange && <p role="alert">{t('rowModel.numericError')}</p>}
    </> : <label>{valueLabel}<input maxLength={500} value={condition.equals ?? ''} onChange={e => onChange({ ...condition, equals: e.target.value })} /></label>}
  </>;
}
export function ConditionalClasses({ rules, onChange, columns, classes, uniform, t }: {
  rules: ClassRuleInput[]; onChange: (rules: ClassRuleInput[]) => void;
  columns: Array<{ columnIndex: number; name: string }>; classes: Array<{ iri: string }>;
  uniform: string[]; t: TFunction;
}) {
  return <section aria-label={t('rowModel.conditionalHeading')}>
    <h4>{t('rowModel.conditionalHeading')}</h4><p>{t('rowModel.conditionalHelp')}</p>
    {rules.map((rule, index) => {
      const otherClasses = new Set([...uniform, ...rules.filter((_, i) => i !== index).map(r => r.classIRI)].filter(Boolean));
      const replace = (next: ClassRuleInput) => onChange(rules.map((r, i) => i === index ? next : r));
      const update = (change: Partial<LegacyRuleInput>) => { if (rule.expression === undefined) replace({ ...rule, ...change }); };
      return <div key={index}>
        <label>{t('classExpression.mode')} {index + 1}<select value={rule.expression !== undefined ? 'expression' : 'simple'} onChange={event => {
          if (event.target.value === 'simple') replace({ classIRI: rule.classIRI, columnIndex: '', equals: '' });
          else if (rule.expression === undefined) {
            const conditions = [rule, ...(rule.and ?? [])].map(condition => ({ operator: 'condition' as const, condition: condition.numericRange !== undefined
              ? { columnIndex: condition.columnIndex === '' ? -1 : Number(condition.columnIndex), numericRange: condition.numericRange }
              : { columnIndex: condition.columnIndex === '' ? -1 : Number(condition.columnIndex), equals: condition.equals ?? '' } }));
            replace({ classIRI: rule.classIRI, expression: conditions.length === 1 ? conditions[0] : { operator: 'all', operands: conditions } });
          }
        }}><option value="simple">{t('classExpression.simple')}</option><option value="expression">{t('classExpression.grouped')}</option></select></label>
        {rule.expression !== undefined ? <NestedPresenceExpressionEditor expression={rule.expression} onChange={expression => replace({ classIRI: rule.classIRI, expression })} columns={columns} t={t} help={t('classExpression.help')} /> : <>
        <label>{t('rowModel.conditionColumn')} {index + 1}<select value={rule.columnIndex} onChange={e => update({ columnIndex: e.target.value })}>
          <option value="">—</option>{columns.map(c => <option key={c.columnIndex} value={c.columnIndex} disabled={rule.and?.some(a => a.columnIndex === String(c.columnIndex))}>{c.columnIndex + 1}: {c.name}</option>)}
        </select></label>
        <ConditionValue condition={rule} label={String(index + 1)} valueLabel={t('rowModel.conditionValue') + ' ' + (index + 1)} onChange={c => update({ equals: undefined, numericRange: undefined, ...c })} t={t} />
        {(rule.and ?? []).map((condition, j) => <div key={j}>
          <label>{t('rowModel.andColumn')} {index + 1}.{j + 2}<select value={condition.columnIndex} onChange={e => update({ and: rule.and!.map((c, k) => k === j ? { ...c, columnIndex: e.target.value } : c) })}>
            <option value="">—</option>{columns.map(c => <option key={c.columnIndex} value={c.columnIndex} disabled={rule.columnIndex === String(c.columnIndex) || rule.and!.some((a, k) => k !== j && a.columnIndex === String(c.columnIndex))}>{c.columnIndex + 1}: {c.name}</option>)}
          </select></label>
          <ConditionValue condition={condition} label={(index + 1) + '.' + (j + 2)} valueLabel={t('rowModel.andValue') + ' ' + (index + 1) + '.' + (j + 2)} onChange={condition => update({ and: rule.and!.map((c, k) => k === j ? condition : c) })} t={t} />
          <button type="button" onClick={() => { const next = rule.and!.filter((_, k) => k !== j); update({ and: next.length ? next : undefined }); }}>{t('rowModel.removeAnd')} {index + 1}.{j + 2}</button>
        </div>)}
        <button type="button" disabled={(rule.and?.length ?? 0) >= 3 || (rule.and?.length ?? 0) + 1 >= columns.length} onClick={() => update({ and: [...(rule.and ?? []), { columnIndex: '', equals: '' }] })}>{t('rowModel.addAnd')} {index + 1}</button>
        </>}
        <label>{t('rowModel.conditionClass')} {index + 1}<select value={rule.classIRI} onChange={e => replace({ ...rule, classIRI: e.target.value })}>
          <option value="">—</option>{classes.filter(c => !uniform.includes(c.iri)).map(c => <option key={c.iri} value={c.iri} disabled={otherClasses.size >= 4 && !otherClasses.has(c.iri)}>{c.iri}</option>)}
        </select></label>
        <button type="button" onClick={() => onChange(rules.filter((_, i) => i !== index))}>{t('rowModel.removeCondition')} {index + 1}</button>
      </div>;
    })}
    <button type="button" disabled={rules.length >= 8 || !classes.some(c => !uniform.includes(c.iri))} onClick={() => onChange([...rules, { columnIndex: '', equals: '', classIRI: '' }])}>{t('rowModel.addCondition')}</button>
  </section>;
}

export function TypeFindings({ findings, counts, t }: { findings?: Array<{ row: number; targetRow?: number; side?: 'source' | 'target'; missingClassIRIs: string[]; referenceIndex?: number }>; counts?: { source: number; target: number }; t: TFunction }) {
  return <>
    {counts && <p>{t('rowModel.sourceTypeFailures')}: {counts.source} · {t('rowModel.targetTypeFailures')}: {counts.target}</p>}
    {!!findings?.length && <table><caption>{t('rowModel.typeFindings')}</caption><thead><tr><th>{t('rowModel.row')}</th><th>{t('rowModel.missingTypes')}</th></tr></thead>
      <tbody>{findings.map((f, i) => <tr key={i}><td>{f.row}<ReferenceItem index={f.referenceIndex} t={t} />{f.targetRow !== undefined && <> → {f.targetRow}</>}</td><td>{f.side && <>{t(f.side === 'source' ? 'rowModel.sourceTypes' : 'rowModel.targetTypes')}: </>}<code>{f.missingClassIRIs.join(', ')}</code></td></tr>)}</tbody></table>}
  </>;
}
