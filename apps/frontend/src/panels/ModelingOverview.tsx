import { useEffect, useRef, useState } from 'react';
import { isModelingOverview, MODELING_OVERVIEW_LIMITS, type ModelingOverview as Overview, type ModelingOverviewEditor, type ModelingOverviewNode } from '../../../../packages/core/src/modelingOverview.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';
import { ReferencePolicySummary } from './ReferencePolicy.js';
import './modelingOverview.css';

export default function ModelingOverview({ jobBase, headers, contextKey, disabled, onBusyChange, t }: {
  jobBase: string; headers: Record<string, string>; contextKey: string; disabled: boolean; onBusyChange: (busy: boolean) => void; t: TFunction;
}) {
  const key = JSON.stringify([jobBase, headers, contextKey]), live = useRef(key); live.current = key;
  const [snapshot, setSnapshot] = useState<{ key: string; value: Overview } | null>(null), [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: string; code: 'failed' | 'denied' | 'conflict' } | null>(null), [selected, setSelected] = useState<string | null>('primary'), [query, setQuery] = useState('');
  const request = useRef<AbortController | null>(null), notify = useRef(onBusyChange); notify.current = onBusyChange;
  const report = snapshot?.key === key ? snapshot.value : null;
  useEffect(() => { setBusy(false); setSelected('primary'); setQuery(''); return () => { const active = request.current; request.current = null; active?.abort(); if (active) notify.current(false); }; }, [key]);
  const cancel = () => { const active = request.current; request.current = null; active?.abort(); if (active) notify.current(false); setBusy(false); };
  const load = async () => {
    if (disabled || request.current) return;
    const controller = new AbortController(), captured = key; request.current = controller; setBusy(true); notify.current(true); setSnapshot(null); setError(null);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]);
      const response = await fetch(jobBase + '/modeling/overview', { headers, signal, cache: 'no-store', redirect: 'error' });
      if (!response.ok) {
        await response.body?.cancel();
        if (live.current === captured && request.current === controller) setError({ key: captured, code: response.status === 409 ? 'conflict' : [401, 403].includes(response.status) ? 'denied' : 'failed' });
        return;
      }
      const bytes = await readWorkbenchDraftBytes(response, MODELING_OVERVIEW_LIMITS.responseBytes, signal, true);
      const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!isModelingOverview(value) || value.jobId !== jobBase.split('/').pop()) throw new Error();
      if (live.current === captured && request.current === controller && !controller.signal.aborted) { setSnapshot({ key: captured, value }); setSelected('primary'); setQuery(''); }
    } catch { if (live.current === captured && request.current === controller && !controller.signal.aborted) setError({ key: captured, code: 'failed' }); }
    finally { if (request.current === controller) { request.current = null; setBusy(false); notify.current(false); } }
  };
  const label = (node: ModelingOverviewNode) => node.kind === 'primary' ? t('modelOverview.primary') : node.kind === 'child' ? `${t('modelOverview.child')}: ${node.key}` : `${node.targetJobId} / ${node.key ?? t('modelOverview.primary')} / ${node.targetSnapshotSha256!.slice(0, 8)}`;
  const nodeLabel = (id: string) => { const node = report?.nodes.find(value => value.id === id); return node ? label(node) : id; };
  const navigate = (editor: ModelingOverviewEditor) => {
    if (disabled || request.current) return;
    const element = document.getElementById('modeling-editor-' + editor);
    if (element) { element.scrollIntoView({ behavior: 'smooth', block: 'start' }); element.focus({ preventScroll: true }); }
  };
  const column = (index: number) => {
    const name = report?.columns.find(value => value.columnIndex === index)?.name;
    return <span key={index}>{index + 1}: {name ? <>{name.text}{name.truncated && <> … ({t('modelOverview.shortened')})</>}</> : t('modelOverview.missingColumn')}</span>;
  };
  const chosen = report?.nodes.find(node => node.id === selected);
  const relationships = report?.relationships.filter(entry => selected === null || entry.source === selected || entry.target === selected) ?? [];
  const literals = report?.literals.filter(entry => selected === null || entry.source === selected) ?? [];
  const visibleNodes = report?.nodes.filter(node => [node.key ?? '', node.targetJobId ?? '', node.iriPrefix ?? '', ...node.classIRIs].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase())) ?? [];
  return <section className="modelingOverview" aria-label={t('modelOverview.title')}>
    <h4>{t('modelOverview.title')}</h4><p>{t('modelOverview.scope')}</p>
    <div className="publicationActions"><button type="button" className="secondaryAction" disabled={disabled || busy} onClick={() => void load()}>{t('modelOverview.load')}</button>
      {busy && <button type="button" className="ghostAction" onClick={cancel}>{t('modelOverview.cancel')}</button>}
      {report && <button type="button" className="ghostAction" disabled={disabled || busy} onClick={() => { try { downloadMappingSnapshot(report, `sodpub-modeling-overview-${report.jobId}.json`); } catch { setError({ key, code: 'failed' }); } }}>{t('modelOverview.download')}</button>}</div>
    {busy && <p role="status">{t('modelOverview.loading')}</p>}{error?.key === key && <p role="alert">{t(('modelOverview.' + error.code) as TranslationKey)}</p>}
    {report && <><p>{t('modelOverview.observed')}: <time dateTime={report.observedAt}>{new Date(report.observedAt).toLocaleString()}</time> · {t('modelOverview.rows')}: {report.source.rows} · {t('modelOverview.columns')}: {report.source.columns}</p>
      <div className="modelingOverviewCounts"><span>{t('modelOverview.nodes')}: {report.nodes.length}</span><span>{t('modelOverview.relationships')}: {report.relationships.length}</span><span>{t('modelOverview.literals')}: {report.literals.length}</span></div>
      <div className="modelingOverviewLayout"><nav aria-label={t('modelOverview.nodes')}><label>{t('modelOverview.search')}<input type="search" maxLength={200} value={query} onChange={event => setQuery(event.target.value)} /></label>
        <button type="button" className="ghostAction" aria-pressed={selected === null} onClick={() => setSelected(null)}>{t('modelOverview.all')}</button>
        <ul>{visibleNodes.map(node => <li key={node.id}><button type="button" className="modelingOverviewNode" aria-pressed={selected === node.id} onClick={() => setSelected(node.id)}>
          <strong>{label(node)}</strong><span>{t(`modelOverview.${node.status}`)}</span><code>{node.classIRIs.join(' + ') || '—'}</code>
        </button></li>)}</ul>{!visibleNodes.length && <p>{t('modelOverview.none')}</p>}</nav>
      <div className="modelingOverviewDetails">
        {chosen && <div><h5>{label(chosen)}</h5><p>{t(`modelOverview.${chosen.status}`)}</p>
          <p>{t('modelOverview.classes')}: <code>{chosen.classIRIs.join(' + ') || '—'}</code></p><p>{t('modelOverview.conditions')}: {chosen.conditionalRules}</p>
          <p>{t('modelOverview.prefix')}: <code>{chosen.iriPrefix ?? '—'}</code></p>
          <p>{t(chosen.kind === 'target' ? 'modelOverview.targetIdentity' : 'modelOverview.identifiers')}: {chosen.kind === 'target' ? chosen.identifierColumns.map(index => index + 1).join(' / ') : chosen.identifierColumns.map(index => column(index))}</p>
          {chosen.targetSnapshotSha256 && <p>{t('modelOverview.targetSnapshot')}: <code>{chosen.targetSnapshotSha256}</code></p>}
          <button type="button" className="secondaryAction" disabled={disabled || busy} onClick={() => navigate(chosen.editor)}>{t('modelOverview.open')}</button></div>}
        <p>{t('modelOverview.filtered')}: {relationships.length} / {report.relationships.length}</p>
        <div className="modelingOverviewTable"><table><thead><tr><th>{t('modelOverview.source')}</th><th>{t('modelOverview.property')}</th><th>{t('modelOverview.destination')}</th><th>{t('modelOverview.mapping')}</th><th>{t('modelOverview.status')}</th><th>{t('modelOverview.open')}</th></tr></thead>
          <tbody>{relationships.map(entry => <tr key={entry.id}><td>{nodeLabel(entry.source)}</td><td><code>{entry.propertyIRI}</code></td><td>{nodeLabel(entry.target)}</td>
            <td>{t(entry.mode === 'columns' ? 'modelOverview.columnReferences' : `modelOverview.${entry.mode}`)}<div className="modelingOverviewColumns">{entry.columnIndices.map(index => column(index))}</div>{entry.referencePolicy && <ReferencePolicySummary policy={entry.referencePolicy} t={t} />}</td>
            <td>{t(`modelOverview.${entry.status}`)}</td><td><button type="button" className="ghostAction" disabled={disabled || busy} onClick={() => navigate(entry.editor)}>{t('modelOverview.open')}</button></td></tr>)}</tbody></table></div>
        <p>{t('modelOverview.literalFiltered')}: {literals.length} / {report.literals.length}</p>
        <div className="modelingOverviewTable"><table><thead><tr><th>{t('modelOverview.source')}</th><th>{t('instanceRdf.column')}</th><th>{t('modelOverview.property')}</th><th>{t('modelOverview.datatype')}</th><th>{t('modelOverview.status')}</th><th>{t('modelOverview.open')}</th></tr></thead>
          <tbody>{literals.map(entry => <tr key={entry.id}><td>{nodeLabel(entry.source)}</td><td>{column(entry.columnIndex)}</td><td><code>{entry.propertyIRI}</code></td><td>{entry.datatype ?? '—'}{entry.language && <p>{t('literalLanguage.input')}: <code>{entry.language}</code></p>}<p>{t(entry.explicitRules ? 'modelOverview.rules' : 'modelOverview.noRules')}</p></td><td>{t('modelOverview.retained')}</td>
            <td><button type="button" className="ghostAction" disabled={disabled || busy} onClick={() => navigate(entry.editor)}>{t('modelOverview.open')}</button></td></tr>)}</tbody></table></div>
      </div></div></>}
    <p className="muted">{t('modelOverview.bounds')}</p>
  </section>;
}
