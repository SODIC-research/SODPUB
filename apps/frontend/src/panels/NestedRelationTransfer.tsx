import { useEffect, useRef, useState } from 'react';
import { createNestedRelationTemplate, parseNestedRelationTemplate, NESTED_RELATION_TEMPLATE_MAXIMUM } from '../../../../packages/core/src/nestedRelationTemplate.js';
import type { NestedRelationDefinition } from '../../../../packages/core/src/nestedRelationDefinition.js';
import type { TFunction } from '../i18n.js';

type TransferError = 'file' | 'key' | 'existing' | 'model' | 'property';
export function NestedRelationTransfer({ definition, columns, identifiers, identifierOptions, modelKeys, propertyIRIs, activeKeys, retainedKey, disabled, onChoose, onLoadingChange, t }: {
  definition: NestedRelationDefinition | null; columns: string[]; identifiers: number[]; identifierOptions?: Record<string, number[]>; modelKeys: string[]; propertyIRIs: string[]; activeKeys: string[]; retainedKey: string; disabled: boolean;
  onChoose: (definition: NestedRelationDefinition) => void; onLoadingChange: (loading: boolean) => void; t: TFunction;
}) {
  const [loading, setLoading] = useState(false), [error, setError] = useState<TransferError | null>(null);
  const active = useRef(true), generation = useRef(0), reading = useRef(false);
  const contextKey = JSON.stringify([columns, identifiers, identifierOptions, modelKeys, propertyIRIs, activeKeys, retainedKey, disabled]);
  useEffect(() => { generation.current++; reading.current = false; setLoading(false); setError(null); onLoadingChange(false); }, [definition, contextKey, onLoadingChange]);
  useEffect(() => { active.current = true; return () => { active.current = false; generation.current++; reading.current = false; onLoadingChange(false); }; }, [onLoadingChange]);
  const download = () => {
    if (disabled || reading.current || !definition) return;
    try {
      const content = JSON.stringify(createNestedRelationTemplate(definition, columns, identifiers), null, 2);
      const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'sodpub-relationship-' + definition.key + '.json';
      try { anchor.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
      setError(null);
    } catch { setError('file'); }
  };
  const upload = async (file: File) => {
    if (disabled || reading.current) return;
    const id = ++generation.current; reading.current = true; setLoading(true); onLoadingChange(true); setError(null);
    try {
      if (file.size > NESTED_RELATION_TEMPLATE_MAXIMUM) throw new Error();
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      const selection = identifierOptions ? JSON.parse(text.replace(/^\uFEFF/u, '')) : undefined;
      const targetKey = selection?.definition?.targetKey ?? '';
      if (identifierOptions && (typeof targetKey !== 'string' || !Object.prototype.hasOwnProperty.call(identifierOptions, targetKey))) { setError('model'); return; }
      const next = parseNestedRelationTemplate(text, columns, identifierOptions ? identifierOptions[targetKey] : identifiers);
      if (!active.current || generation.current !== id) return;
      if (retainedKey && next.key !== retainedKey) { setError('key'); return; }
      if (!retainedKey && activeKeys.includes(next.key)) { setError('existing'); return; }
      if ([next.sourceKey, next.targetKey].some(key => key !== undefined && !modelKeys.includes(key))) { setError('model'); return; }
      if (!propertyIRIs.includes(next.propertyIRI)) { setError('property'); return; }
      onChoose(next);
    } catch { if (active.current && generation.current === id) setError('file'); }
    finally { if (active.current && generation.current === id) { reading.current = false; setLoading(false); onLoadingChange(false); } }
  };
  return <details>
    <summary>{t('nr.template.heading')}</summary><p>{t('nr.template.help')}</p>
    <button type="button" disabled={disabled || loading || !definition} onClick={download}>{t('nr.template.download')}</button>
    <label>{t('nr.template.upload')}<input type="file" accept=".json,application/json" disabled={disabled || loading} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void upload(file); }} /></label>
    {loading && <p role="status">{t('nr.template.loading')}</p>}
    {error && <p role="alert">{t(`nr.template.error.${error}`)}</p>}
  </details>;
}
