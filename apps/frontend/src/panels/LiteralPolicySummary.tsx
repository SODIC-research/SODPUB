import type { LiteralValuePolicy } from '../../../../packages/core/src/literalConstraints.js';
import type { TFunction } from '../i18n.js';

/** Read-only view of the policy returned by the server, shared by history and export. */
export function LiteralPolicySummary({ policy, t }: { policy?: LiteralValuePolicy; t: TFunction }) {
  if (!policy || !Object.values(policy).some(Boolean)) return <span>{t('propertyCheck.noValueRules')}</span>;
  const range = policy.numericRange;
  return <div className="literalPolicySummary">
    {(policy.required || policy.uniqueValues || range || policy.lengthRange || policy.lexicalRules) && <ul>
      {policy.required && <li>{t('propertyCheck.required')}</li>}
      {policy.uniqueValues && <li>{t('propertyCheck.uniqueValues')}</li>}
      {policy.lengthRange && <li>{t('propertyCheck.reviewedLength')}: {policy.lengthRange.min ?? 0} … {policy.lengthRange.max ?? '∞'}</li>}
      {policy.lexicalRules?.characterSet && <li>{t('propertyCheck.characterSet')}: {t(`propertyCheck.characterSet.${policy.lexicalRules.characterSet}`)}</li>}
      {policy.lexicalRules?.prefix !== undefined && <li>{t('propertyCheck.prefix')}: <code>{JSON.stringify(policy.lexicalRules.prefix)}</code></li>}
      {policy.lexicalRules?.suffix !== undefined && <li>{t('propertyCheck.suffix')}: <code>{JSON.stringify(policy.lexicalRules.suffix)}</code></li>}
      {policy.lexicalRules?.noOuterWhitespace && <li>{t('propertyCheck.noOuterWhitespace')}</li>}
      {range && <li>{t('propertyCheck.reviewedRange')}: <code>
        {range.min === undefined || range.minInclusive === false ? '(' : '['}{range.min ?? '−∞'} … {range.max ?? '+∞'}{range.max === undefined || range.maxInclusive === false ? ')' : ']'}
      </code></li>}
    </ul>}
    {policy.allowedValues && <details>
      <summary>{t('propertyCheck.reviewedAllowedValues')} ({policy.allowedValues.length})</summary>
      <ul>{policy.allowedValues.map(value => <li key={value}><code>{JSON.stringify(value)}</code></li>)}</ul>
    </details>}
  </div>;
}
