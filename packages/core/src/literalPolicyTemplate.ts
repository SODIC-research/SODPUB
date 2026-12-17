import { normalizeLiteralValuePolicy, type LiteralValuePolicy } from './literalConstraints.js';

export const LITERAL_RULE_TEMPLATE_SCHEMA = 'sodpub-literal-rule-template-1';
export const LITERAL_RULE_TEMPLATE_MAXIMUM = 1024 * 1024;
export function createLiteralRuleTemplate(policy?: LiteralValuePolicy) {
  return { schemaVersion: LITERAL_RULE_TEMPLATE_SCHEMA, valuePolicy: normalizeLiteralValuePolicy(policy) ?? {} };
}
/** A portable rule draft carries no assignments, actors, decisions or approval tokens. */
export function parseLiteralRuleTemplate(text: string): LiteralValuePolicy {
  if (text.length > LITERAL_RULE_TEMPLATE_MAXIMUM) throw new Error('Literal rule template exceeds 1 MiB');
  const value = JSON.parse(text);
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.schemaVersion !== LITERAL_RULE_TEMPLATE_SCHEMA
    || !Object.prototype.hasOwnProperty.call(value, 'valuePolicy')
    || Object.keys(value).some(key => !['schemaVersion', 'valuePolicy'].includes(key))
    || !value.valuePolicy || typeof value.valuePolicy !== 'object' || Array.isArray(value.valuePolicy)) throw new Error('Invalid literal rule template');
  return normalizeLiteralValuePolicy(value.valuePolicy) ?? {};
}
