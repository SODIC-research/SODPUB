import { useEffect, useRef, useState } from 'react';
import { createConditionalClassTemplate, parseConditionalClassTemplate, CONDITIONAL_CLASS_TEMPLATE_MAXIMUM } from '../../../../packages/core/src/conditionalClassTemplate.js';
import type { ConditionalClassRule } from '../../../../packages/core/src/rowSubjectModel.js';
import type { TFunction } from '../i18n.js';

export function ClassRuleTransfer({ rules, columns, uniform, classes, context, disabled, invalid, onChoose, onLoadingChange, t }: {
  rules: ConditionalClassRule[]; columns: string[]; uniform: string[]; classes: string[]; context: string; disabled: boolean; invalid: boolean;
  onChoose: (rules: ConditionalClassRule[]) => void; onLoadingChange: (loading: boolean) => void; t: TFunction;
}) {
  const [loading, setLoading] = useState(false), [error, setError] = useState(false);
  const active = useRef(true), generation = useRef(0), reading = useRef(false);
  const contextKey = JSON.stringify([context, columns, uniform, classes, rules, disabled]);
  const currentContext = useRef(contextKey); currentContext.current = contextKey;
  useEffect(() => { generation.current++; reading.current = false; setLoading(false); setError(false); onLoadingChange(false); }, [contextKey, onLoadingChange]);
  useEffect(() => { active.current = true; return () => { active.current = false; generation.current++; reading.current = false; onLoadingChange(false); }; }, [onLoadingChange]);
  const download = () => {
    if (disabled || invalid || reading.current || !rules.length) return;
    try {
      const text = JSON.stringify(createConditionalClassTemplate(rules, columns, uniform), null, 2);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'sodpub-conditional-classes.json';
      try { anchor.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
      setError(false);
    } catch { setError(true); }
  };
  const upload = async (file: File) => {
    if (disabled || reading.current) return;
    const id = ++generation.current, startContext = contextKey;
    reading.current = true; setLoading(true); onLoadingChange(true); setError(false);
    const current = () => active.current && generation.current === id && currentContext.current === startContext;
    try {
      if (file.size > CONDITIONAL_CLASS_TEMPLATE_MAXIMUM) throw new Error();
      const bytes = await file.arrayBuffer();
      if (!current()) return;
      const next = parseConditionalClassTemplate(new TextDecoder('utf-8', { fatal: true }).decode(bytes), columns, uniform);
      if (next.some(rule => !classes.includes(rule.classIRI))) throw new Error('Class not declared in the selected ontology');
      if (current()) onChoose(next);
    } catch { if (current()) setError(true); }
    finally { if (active.current && generation.current === id) { reading.current = false; setLoading(false); onLoadingChange(false); } }
  };
  return <details>
    <summary>{t('classExpression.transferHeading')}</summary><p>{t('classExpression.transferHelp')}</p>
    <button type="button" disabled={disabled || loading || invalid || !rules.length} onClick={download}>{t('classExpression.download')}</button>
    <label>{t('classExpression.upload')}<input type="file" accept=".json,application/json" disabled={disabled || loading} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void upload(file); }} /></label>
    {loading && <p role="status">{t('classExpression.loading')}</p>}
    {error && <p role="alert">{t('classExpression.transferError')}</p>}
  </details>;
}
