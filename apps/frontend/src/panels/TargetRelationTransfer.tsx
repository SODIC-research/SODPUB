import { useEffect, useRef, useState } from 'react';
import { createTargetRelationTemplate, parseTargetRelationTemplate, TARGET_RELATION_TEMPLATE_MAXIMUM, type TargetRelationDraft, type TargetRelationTemplateContext } from '../../../../packages/core/src/targetRelationTemplate.js';
import type { TFunction } from '../i18n.js';

export function TargetRelationTransfer({ draft, context, revision, propertyIRIs, disabled, onChoose, onLoadingChange, t }: {
  draft: TargetRelationDraft | null; context: TargetRelationTemplateContext; revision: string; propertyIRIs: string[]; disabled: boolean;
  onChoose: (draft: TargetRelationDraft) => void; onLoadingChange: (loading: boolean) => void; t: TFunction;
}) {
  const [loading, setLoading] = useState(false), [error, setError] = useState(false);
  const active = useRef(true), reading = useRef(false), generation = useRef(0);
  const contextKey = JSON.stringify([context, revision, propertyIRIs, disabled, draft]), latest = useRef(contextKey); latest.current = contextKey;
  useEffect(() => { generation.current++; reading.current = false; setLoading(false); setError(false); onLoadingChange(false); }, [contextKey, onLoadingChange]);
  useEffect(() => { active.current = true; return () => { active.current = false; generation.current++; reading.current = false; onLoadingChange(false); }; }, [onLoadingChange]);
  const download = () => {
    if (disabled || reading.current || !draft) return;
    try {
      const text = JSON.stringify(createTargetRelationTemplate(draft, context), null, 2);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'sodpub-target-relationship-' + (context.sourceModel?.resourceKey ?? 'primary') + '-to-' + (context.targetResourceKey ?? 'primary') + '.json';
      try { anchor.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
      setError(false);
    } catch { setError(true); }
  };
  const upload = async (file: File) => {
    if (disabled || reading.current) return;
    const id = ++generation.current, startContext = contextKey;
    reading.current = true; setLoading(true); setError(false); onLoadingChange(true);
    const current = () => active.current && generation.current === id && latest.current === startContext;
    try {
      if (file.size > TARGET_RELATION_TEMPLATE_MAXIMUM) throw new Error();
      const bytes = await file.arrayBuffer(); if (!current()) return;
      const next = parseTargetRelationTemplate(new TextDecoder('utf-8', { fatal: true }).decode(bytes), context);
      if (!propertyIRIs.includes(next.propertyIRI)) throw new Error('Property is unavailable in the selected source ontology');
      if (current()) onChoose(next);
    } catch { if (current()) setError(true); }
    finally { if (active.current && generation.current === id) { reading.current = false; setLoading(false); onLoadingChange(false); } }
  };
  return <details><summary>{t('targetChild.transferHeading')}</summary><p>{t('targetChild.transferHelp')}</p>
    <button type="button" disabled={disabled || loading || !draft} onClick={download}>{t('targetChild.transferDownload')}</button>
    <label>{t('targetChild.transferUpload')}<input type="file" accept=".json,application/json" disabled={disabled || loading} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void upload(file); }} /></label>
    {loading && <p role="status">{t('targetChild.transferLoading')}</p>}{error && <p role="alert">{t('targetChild.transferError')}</p>}
  </details>;
}
