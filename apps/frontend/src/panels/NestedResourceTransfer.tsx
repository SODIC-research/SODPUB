import { useEffect, useRef, useState } from 'react';
import { createNestedResourceTemplate, parseNestedResourceTemplate, NESTED_RESOURCE_TEMPLATE_MAXIMUM } from '../../../../packages/core/src/nestedResourceTemplate.js';
import type { SharedNestedResourceDefinition as NestedResourceDefinition } from '../../../../packages/core/src/sharedChildDefinition.js';
import type { TFunction } from '../i18n.js';

export function NestedResourceTransfer({ definition, columns, retainedKey, disabled, onChoose, onLoadingChange, t }: {
  definition: NestedResourceDefinition | null; columns: number; retainedKey: string; disabled: boolean;
  onChoose: (definition: NestedResourceDefinition) => void; onLoadingChange: (loading: boolean) => void; t: TFunction;
}) {
  const [loading, setLoading] = useState(false), [error, setError] = useState(false);
  const generation = useRef(0), active = useRef(true);
  useEffect(() => { generation.current++; setLoading(false); setError(false); onLoadingChange(false); }, [definition, columns, retainedKey, disabled, onLoadingChange]);
  useEffect(() => { active.current = true; return () => { active.current = false; generation.current++; onLoadingChange(false); }; }, [onLoadingChange]);
  const download = () => {
    if (disabled || loading || !definition) return;
    try {
      const content = JSON.stringify(createNestedResourceTemplate(definition, columns), null, 2);
      const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'sodpub-child-' + definition.key + '.json'; anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000); setError(false);
    } catch { setError(true); }
  };
  const upload = async (file: File) => {
    if (disabled || loading) return;
    const id = ++generation.current; setLoading(true); onLoadingChange(true); setError(false);
    try {
      if (file.size > NESTED_RESOURCE_TEMPLATE_MAXIMUM) throw new Error();
      const next = parseNestedResourceTemplate(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()), columns);
      if (retainedKey && next.key !== retainedKey) throw new Error('Retained model key cannot be changed by a template');
      if (active.current && generation.current === id) onChoose(next);
    } catch { if (active.current && generation.current === id) setError(true); }
    finally { if (active.current && generation.current === id) { setLoading(false); onLoadingChange(false); } }
  };
  return <details>
    <summary>{t('nested.template.heading')}</summary><p>{t('nested.template.help')}</p>
    <button type="button" disabled={disabled || loading || !definition} onClick={download}>{t('nested.template.download')}</button>
    <label>{t('nested.template.upload')}<input type="file" accept=".json,application/json" disabled={disabled || loading} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void upload(file); }} /></label>
    {loading && <p role="status">{t('nested.template.loading')}</p>}
    {error && <p role="alert">{t('nested.template.error')}</p>}
  </details>;
}
