import { nestedPresenceExpressionNodes, NESTED_PRESENCE_EXPRESSION_LIMITS, type NestedPresenceExpression } from '../../../../packages/core/src/nestedPresenceExpression.js';
import { NestedConditionSummary, NestedPresenceConditionEditor, type PresenceColumns } from './NestedPresenceCondition.js';
import type { TFunction } from '../i18n.js';
import type { ReactElement } from 'react';

export const presenceNodePath = (path: number[], t: TFunction) => path.length ? path.map(index => index + 1).join('.') : t('nested.expression.root');
export function ExpressionInlineSummary({ expression, t }: { expression: NestedPresenceExpression; t: TFunction }): ReactElement {
  if (expression.operator === 'condition') return <span><NestedConditionSummary condition={expression.condition} t={t} /></span>;
  if (expression.operator === 'not') return <span>{t('nested.expression.not')} (<ExpressionInlineSummary expression={expression.operand} t={t} />)</span>;
  return <span>({expression.operands.map((operand, index) => <span key={index}>{index > 0 && <> {t(expression.operator === 'all' ? 'rowModel.and' : 'classExpression.or')} </>}<ExpressionInlineSummary expression={operand} t={t} /></span>)})</span>;
}
export function NestedExpressionSummary({ expression, path = [], t }: { expression: NestedPresenceExpression; path?: number[]; t: TFunction }) {
  return <div><p>{presenceNodePath(path, t)} · {t(`nested.expression.${expression.operator}`)}{expression.operator === 'condition' && <>: <NestedConditionSummary condition={expression.condition} t={t} /></>}</p>
    {expression.operator === 'not' ? <NestedExpressionSummary expression={expression.operand} path={[...path, 0]} t={t} /> : expression.operator !== 'condition' && <ul>{expression.operands.map((operand, index) => <li key={index}><NestedExpressionSummary expression={operand} path={[...path, index]} t={t} /></li>)}</ul>}
  </div>;
}
const leaf = (): NestedPresenceExpression => ({ operator: 'condition', condition: { columnIndex: -1, equals: '' } });
function replaceNode(node: NestedPresenceExpression, path: number[], next: NestedPresenceExpression): NestedPresenceExpression {
  if (!path.length) return next;
  if (node.operator === 'not') return { ...node, operand: replaceNode(node.operand, path.slice(1), next) };
  if (node.operator === 'condition') throw new Error('Invalid expression edit path');
  return { ...node, operands: node.operands.map((operand, index) => index === path[0] ? replaceNode(operand, path.slice(1), next) : operand) };
}
function convert(node: NestedPresenceExpression, operator: NestedPresenceExpression['operator']): NestedPresenceExpression {
  if (node.operator === operator) return node;
  if (operator === 'condition') return node.operator === 'not' && node.operand.operator === 'condition' ? node.operand : leaf();
  if (operator === 'not') return { operator, operand: node };
  return { operator, operands: node.operator === 'all' || node.operator === 'any' ? node.operands : node.operator === 'not' ? [node.operand] : [node] };
}
export function NestedPresenceExpressionEditor({ expression, columns, onChange, t, help }: { expression: NestedPresenceExpression; columns: PresenceColumns; onChange: (expression: NestedPresenceExpression) => void; t: TFunction; help?: string }) {
  const nodes = nestedPresenceExpressionNodes(expression), leaves = nodes.filter(entry => entry.expression.operator === 'condition').length;
  const allowed = (path: number[], next: NestedPresenceExpression) => {
    try {
      const candidate = nestedPresenceExpressionNodes(replaceNode(expression, path, next));
      return candidate.filter(entry => entry.expression.operator === 'condition').length <= NESTED_PRESENCE_EXPRESSION_LIMITS.maxLeaves
        && candidate.every(entry => entry.expression.operator !== 'all' && entry.expression.operator !== 'any' || entry.expression.operands.length >= 1 && entry.expression.operands.length <= NESTED_PRESENCE_EXPRESSION_LIMITS.maxOperands);
    } catch { return false; }
  };
  const update = (path: number[], next: NestedPresenceExpression) => { if (allowed(path, next)) onChange(replaceNode(expression, path, next)); };
  const render = (node: NestedPresenceExpression, path: number[]): ReactElement => <fieldset key={path.join('.')}><legend>{t('nested.expression.node')} {presenceNodePath(path, t)}</legend>
    <label>{t('nested.expression.kind')}<select value={node.operator} onChange={event => update(path, convert(node, event.target.value as NestedPresenceExpression['operator']))}>
      {(['condition', 'all', 'any', 'not'] as const).map(operator => <option key={operator} value={operator} disabled={!allowed(path, convert(node, operator))}>{t(`nested.expression.${operator}`)}</option>)}
    </select></label>
    {node.operator === 'condition' ? <NestedPresenceConditionEditor condition={node.condition} columns={columns} onChange={condition => update(path, { operator: 'condition', condition })} t={t} />
      : node.operator === 'not' ? <>{render(node.operand, [...path, 0])}<button type="button" onClick={() => update(path, node.operand)}>{t('nested.expression.unwrap')}</button></>
        : <>{node.operands.map((operand, index) => <div key={index}>{render(operand, [...path, index])}<button type="button" disabled={node.operands.length === 1} onClick={() => update(path, { ...node, operands: node.operands.filter((_, i) => i !== index) })}>{t('nested.expression.remove')}</button></div>)}
          <button type="button" disabled={!allowed(path, { ...node, operands: [...node.operands, leaf()] })} onClick={() => update(path, { ...node, operands: [...node.operands, leaf()] })}>{t('nested.expression.add')}</button>
        </>}
  </fieldset>;
  return <div><p>{help ?? t('nested.expression.help')}</p><p>{t('nested.expression.budget')}: {nodes.length}/{NESTED_PRESENCE_EXPRESSION_LIMITS.maxNodes} · {t('nested.expression.leaves')}: {leaves}/{NESTED_PRESENCE_EXPRESSION_LIMITS.maxLeaves}</p>{render(expression, [])}</div>;
}
