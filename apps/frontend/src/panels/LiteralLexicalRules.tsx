import { LITERAL_CHARACTER_SETS, type LiteralLexicalRules as Rules, type LiteralCharacterSet } from '../../../../packages/core/src/literalLexical.js';
import type { TFunction } from '../i18n.js';

export function LiteralLexicalRules({ rules, onChange, t }: { rules?: Rules; onChange: (rules: Rules | undefined) => void; t: TFunction }) {
  const setAffix = (key: 'prefix' | 'suffix', value: string) => {
    const next = { ...rules }; if (value === '') delete next[key]; else next[key] = value; onChange(next);
  };
  return <>
    <label><input type="checkbox" role="switch" checked={rules !== undefined} onChange={e => onChange(e.target.checked ? {} : undefined)} />{t('propertyCheck.lexicalRules')}</label>
    {rules && <>
      <p>{t('propertyCheck.lexicalHelp')}</p>
      <label>{t('propertyCheck.characterSet')}<select value={rules.characterSet ?? ''} onChange={e => { const next = { ...rules }; if (e.target.value) next.characterSet = e.target.value as LiteralCharacterSet; else delete next.characterSet; onChange(next); }}>
        <option value="">{t('propertyCheck.anyCharacters')}</option>
        {LITERAL_CHARACTER_SETS.map(set => <option key={set} value={set}>{t(`propertyCheck.characterSet.${set}`)}</option>)}
      </select></label>
      <label>{t('propertyCheck.prefix')}<input type="text" maxLength={500} value={rules.prefix ?? ''} onChange={e => setAffix('prefix', e.target.value)} /></label>
      <label>{t('propertyCheck.suffix')}<input type="text" maxLength={500} value={rules.suffix ?? ''} onChange={e => setAffix('suffix', e.target.value)} /></label>
      <label><input type="checkbox" role="switch" checked={Boolean(rules.noOuterWhitespace)} onChange={e => { const next = { ...rules }; if (e.target.checked) next.noOuterWhitespace = true; else delete next.noOuterWhitespace; onChange(next); }} />{t('propertyCheck.noOuterWhitespace')}</label>
    </>}
  </>;
}
