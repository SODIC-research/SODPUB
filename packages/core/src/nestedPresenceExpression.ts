import { normalizeNestedPresenceCondition, nestedPresenceConditionMatches, type NestedPresenceCondition } from './nestedPresenceCondition.js';

export const NESTED_PRESENCE_EXPRESSION_LIMITS = { maxDepth: 4, maxLeaves: 8, maxNodes: 24, maxOperands: 8 } as const;
export type NestedPresenceExpression =
  | { operator: 'condition'; condition: NestedPresenceCondition }
  | { operator: 'all' | 'any'; operands: NestedPresenceExpression[] }
  | { operator: 'not'; operand: NestedPresenceExpression };
export type NestedExpressionResult = { path: number[]; operator: NestedPresenceExpression['operator']; matched: boolean };
export function normalizeNestedPresenceExpression(value: unknown, columns: number): NestedPresenceExpression {
  let nodes = 0, leaves = 0;
  const normalize = (value: unknown, depth: number): NestedPresenceExpression => {
    if (++nodes > NESTED_PRESENCE_EXPRESSION_LIMITS.maxNodes || depth > NESTED_PRESENCE_EXPRESSION_LIMITS.maxDepth) throw new Error('Child presence expression exceeds node or depth limit');
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid child presence expression');
    const input = value as Record<string, unknown>;
    if (input.operator === 'condition' && Object.keys(input).every(key => ['operator', 'condition'].includes(key))) {
      if (++leaves > NESTED_PRESENCE_EXPRESSION_LIMITS.maxLeaves) throw new Error('At most eight expression conditions');
      return { operator: 'condition', condition: normalizeNestedPresenceCondition(input.condition, columns) };
    }
    if (input.operator === 'not' && Object.keys(input).every(key => ['operator', 'operand'].includes(key))) return { operator: 'not', operand: normalize(input.operand, depth + 1) };
    if ((input.operator === 'all' || input.operator === 'any') && Object.keys(input).every(key => ['operator', 'operands'].includes(key))
      && Array.isArray(input.operands) && input.operands.length >= 1 && input.operands.length <= NESTED_PRESENCE_EXPRESSION_LIMITS.maxOperands) {
      const operands = Array.from(input.operands, operand => normalize(operand, depth + 1)).sort((a, b) => {
        const left = JSON.stringify(a), right = JSON.stringify(b); return left < right ? -1 : left > right ? 1 : 0;
      });
      if (new Set(operands.map(operand => JSON.stringify(operand))).size !== operands.length) throw new Error('Do not repeat equivalent operands in an expression group');
      return { operator: input.operator, operands };
    }
    throw new Error('Choose a condition, AND/OR group or one negated operand');
  };
  return normalize(value, 1);
}
/** Stable canonical preorder; paths are zero-based operand positions, NOT uses 0. */
export function nestedPresenceExpressionNodes(expression: NestedPresenceExpression) {
  const nodes: { path: number[]; expression: NestedPresenceExpression }[] = [];
  const visit = (node: NestedPresenceExpression, path: number[]) => {
    if (nodes.length >= NESTED_PRESENCE_EXPRESSION_LIMITS.maxNodes || path.length >= NESTED_PRESENCE_EXPRESSION_LIMITS.maxDepth) throw new Error('Child expression traversal exceeds limits');
    nodes.push({ path, expression: node });
    if (node.operator === 'not') visit(node.operand, [...path, 0]);
    else if (node.operator !== 'condition') node.operands.forEach((operand, index) => visit(operand, [...path, index]));
  };
  visit(expression, []); return nodes;
}
/** Operates on normalized expressions. Numeric validity is checked separately across all leaves. */
export function nestedPresenceExpressionMatches(expression: NestedPresenceExpression, row: string[]): boolean {
  if (expression.operator === 'condition') return nestedPresenceConditionMatches(expression.condition, row);
  if (expression.operator === 'not') return !nestedPresenceExpressionMatches(expression.operand, row);
  return expression.operator === 'all' ? expression.operands.every(operand => nestedPresenceExpressionMatches(operand, row)) : expression.operands.some(operand => nestedPresenceExpressionMatches(operand, row));
}
/** Evaluate every node for explainable results, including short-circuited branches. */
export function nestedPresenceExpressionResults(expression: NestedPresenceExpression, row: string[]): NestedExpressionResult[] {
  const results: NestedExpressionResult[] = [];
  const evaluate = (node: NestedPresenceExpression, path: number[]): boolean => {
    if (results.length >= NESTED_PRESENCE_EXPRESSION_LIMITS.maxNodes || path.length >= NESTED_PRESENCE_EXPRESSION_LIMITS.maxDepth) throw new Error('Child expression evaluation exceeds limits');
    const index = results.length; results.push({ path, operator: node.operator, matched: false });
    const operands = node.operator === 'condition' ? [] : node.operator === 'not' ? [evaluate(node.operand, [...path, 0])] : node.operands.map((operand, i) => evaluate(operand, [...path, i]));
    const matched = node.operator === 'condition' ? nestedPresenceConditionMatches(node.condition, row) : node.operator === 'not' ? !operands[0] : node.operator === 'all' ? operands.every(Boolean) : operands.some(Boolean);
    results[index].matched = matched; return matched;
  };
  evaluate(expression, []); return results;
}
