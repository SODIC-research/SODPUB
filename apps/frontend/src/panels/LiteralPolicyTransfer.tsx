import { useEffect, useRef, useState } from 'react';
import { createLiteralRuleTemplate, parseLiteralRuleTemplate, LITERAL_RULE_TEMPLATE_MAXIMUM } from '../../../../packages/core/src/literalPolicyTemplate.js';
import type { LiteralValuePolicy } from '../../../../packages/core/src/literalConstraints.js';
import type { TFunction } from '../i18n.js';

export function LiteralPolicyTransfer({ policy, invalid, onChoose, onLoadingChange, t }: { policy?: LiteralValuePolicy; invalid: boolean; onChoose: (policy: LiteralValuePolicy) => void; onLoadingChange: (loading: boolean) => void; t: TFunction }) {
  const [loading, setLoading] = useState(false), [error, setError] = useState(false);
  const generation = useRef(0), active = useRef(true);
  useEffect(() => { generation.current++; setLoading(false); setError(false); onLoadingChange(false); }, [policy, onLoadingChange]);
  useEffect(() => { active.current = true; return () => { active.current = false; generation.current++; onLoadingChange(false); }; }, [onLoadingChange]);
  const download = () => {
    if (invalid || loading) return;
    try {
      const text = JSON.stringify(createLiteralRuleTemplate(policy), null, 2);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'sodpub-literal-rules.json'; anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000); setError(false);
    } catch { setError(true); }
  };
  const upload = async (file: File) => {
    const id = ++generation.current; setLoading(true); onLoadingChange(true); setError(false);
    try {
      if (file.size > LITERAL_RULE_TEMPLATE_MAXIMUM) throw new Error();
      const policy = parseLiteralRuleTemplate(await file.text());
      if (active.current && generation.current === id) onChoose(policy);
    } catch { if (active.current && generation.current === id) setError(true); }
    finally { if (active.current && generation.current === id) { setLoading(false); onLoadingChange(false); } }
  };
  return <details>
    <summary>{t('propertyCheck.transferHeading')}</summary>
    <p>{t('propertyCheck.transferHelp')}</p>
    <button type="button" disabled={invalid || loading} onClick={download}>{t('propertyCheck.transferDownload')}</button>
    <label>{t('propertyCheck.transferUpload')}<input type="file" accept=".json,application/json" disabled={loading} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void upload(file); }} /></label>
    {loading && <p role="status">{t('propertyCheck.transferLoading')}</p>}
    {error && <p role="alert">{t('propertyCheck.transferError')}</p>}
  </details>;
}
