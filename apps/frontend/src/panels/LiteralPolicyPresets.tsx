import type { LiteralValuePolicy } from '../../../../packages/core/src/literalConstraints.js';
import type { TFunction } from '../i18n.js';

export function LiteralPolicyPresets({ onChoose, t }: { onChoose: (policy: LiteralValuePolicy) => void; t: TFunction }) {
  return <details>
    <summary>{t('propertyCheck.presets')}</summary>
    <p>{t('propertyCheck.presetsHelp')}</p>
    <button type="button" onClick={() => onChoose({ lengthRange: { min: 5, max: 5 }, lexicalRules: { characterSet: 'ascii-digits' } })}>{t('propertyCheck.presetFiveDigits')}</button>
    <button type="button" onClick={() => onChoose({ required: true, uniqueValues: true, lexicalRules: { characterSet: 'ascii-alphanumeric', noOuterWhitespace: true } })}>{t('propertyCheck.presetIdentifier')}</button>
    <button type="button" onClick={() => onChoose({ lexicalRules: { noOuterWhitespace: true } })}>{t('propertyCheck.presetCleanText')}</button>
  </details>;
}
