import { useEffect, useRef, useState } from 'react';
import { SEMANTIC_WORKFLOW_LIMITS as limits, isSemanticWorkflowObservation, semanticWorkflowContent, type SemanticWorkflowObservation } from '../../../../packages/core/src/semanticWorkflow.js';
import type { PublicationWorkflowDestination } from '../../../../packages/core/src/publicationWorkflow.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';

type Failure = 'failed' | 'denied' | 'busy' | 'cancelled' | 'changed';
export default function SemanticWorkflowPanel({ jobBase, headers, refreshKey, dirty, busy, allowed, completed, t, onOpenModeling, onNavigate }: {
  jobBase: string; headers: Record<string, string>; refreshKey: string; dirty: boolean; busy: boolean; allowed: boolean | null; completed: boolean;
  t: TFunction; onOpenModeling: () => void; onNavigate: (destination: PublicationWorkflowDestination) => void;
}) {
  const [loaded, setLoaded] = useState<{ key: string; report: SemanticWorkflowObservation } | null>(null), [loading, setLoading] = useState(false), [error, setError] = useState<Failure | null>(null);
  const controller = useRef<AbortController | null>(null), generation = useRef(0), mounted = useRef(false);
  const key = JSON.stringify([jobBase, refreshKey, headers]);
  const context = useRef(key); context.current = key;
  const report = loaded?.key === key && !dirty && !busy && allowed ? loaded.report : null;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; generation.current++; controller.current?.abort(); }; }, []);
  useEffect(() => { generation.current++; controller.current?.abort(); setLoaded(null); setError(null); setLoading(false); }, [key]);
  useEffect(() => { if (dirty || busy || !allowed) { generation.current++; controller.current?.abort(); setLoaded(null); setLoading(false); setError(dirty ? 'changed' : null); } }, [dirty, busy, allowed]);
  const disabled = busy || dirty || !allowed;
  const load = async () => {
    if (disabled || loading) return;
    const id = ++generation.current, scope = new AbortController(); controller.current?.abort(); controller.current = scope;
    const signal = AbortSignal.any([scope.signal, AbortSignal.timeout(limits.deadlineMs)]);
    setLoading(true); setLoaded(null); setError(null);
    try {
      const response = await fetch(jobBase + '/workflow/semantic', { headers, cache: 'no-store', redirect: 'error', signal });
      if ([401, 403, 429].includes(response.status)) { await response.body?.cancel().catch(() => undefined); throw new Error(response.status === 429 ? 'busy' : 'denied'); }
      const bytes = await readWorkbenchDraftBytes(response, limits.responseBytes, signal), value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!response.ok || !isSemanticWorkflowObservation(value) || value.jobId !== jobBase.split('/').at(-1)) throw new Error('failed');
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(semanticWorkflowContent(value))))).map(b => b.toString(16).padStart(2, '0')).join('');
      signal.throwIfAborted(); if (digest !== value.revision) throw new Error('failed');
      if (mounted.current && id === generation.current && context.current === key) setLoaded({ key, report: value });
    } catch (failure) {
      if (mounted.current && id === generation.current && context.current === key) setError(signal.aborted ? 'cancelled' : failure instanceof Error && ['denied', 'busy'].includes(failure.message) ? failure.message as Failure : 'failed');
    } finally { if (mounted.current && id === generation.current) setLoading(false); }
  };
  const label = (suffix: string) => t(('semanticWorkflow.' + suffix) as TranslationKey);
  return <section className="semanticWorkflowCard" aria-labelledby="semantic-workflow-title">
    <div className="sectionHeader"><h4 id="semantic-workflow-title">{label('title')}</h4><div className="semanticWorkflowActions">
      <button type="button" className="secondaryAction" disabled={disabled || loading} onClick={() => { void load(); }}>{label('load')}</button>
      {loading && <button type="button" className="ghostAction" onClick={() => { generation.current++; controller.current?.abort(); setLoading(false); setError('cancelled'); }}>{label('cancel')}</button>}
      {report && <button type="button" className="ghostAction" disabled={disabled || loading} onClick={() => { try { downloadMappingSnapshot(report, `sodpub-semantic-workflow-${report.jobId}.json`); } catch { setError('failed'); } }}>{label('download')}</button>}
    </div></div>
    <p>{label('scope')}</p>
    {allowed === false && <p>{label('denied')}</p>}
    {loading && <p role="status">{label('loading')}</p>}
    {error && <p role={error === 'failed' || error === 'denied' ? 'alert' : 'status'}>{label(error)}</p>}
    {report && <div data-state={report.state} className="semanticWorkflowReport">
      <p><strong>{label('state.' + report.state)}</strong><small>{label('observed')}: <time dateTime={report.observedAt}>{new Date(report.observedAt).toLocaleString()}</time></small></p>
      <ul>{report.reasons.map(reason => <li key={reason}>{label('reason.' + reason)}</li>)}</ul>
      <div className="semanticWorkflowMetrics">
        {report.model && <article><h5>{label('models')}</h5><dl>
          <div><dt>{label('currentModels')}</dt><dd>{report.model.entities.current}</dd></div><div><dt>{label('reviewModels')}</dt><dd>{report.model.entities.stale}</dd></div>
          <div><dt>{label('missingModels')}</dt><dd>{report.model.entities.missing}</dd></div><div><dt>{label('relationships')}</dt><dd>{report.model.relationships.current + report.model.relationships.stale + report.model.relationships.retained}</dd></div>
          <div><dt>{label('literals')}</dt><dd>{report.model.literals}</dd></div><div><dt>{label('targets')}</dt><dd>{report.model.foreignTargets}</dd></div>
        </dl></article>}
        {report.exports && <article><h5>{label('exports')}</h5><dl>{(['current', 'stale', 'unassessed', 'damaged'] as const).map(status => <div key={status}><dt>{label(status)}</dt><dd>{report.exports![status]}</dd></div>)}</dl>
          {report.exports.assessment === 'retained-only' && <p role="status">{label('retainedOnly')}</p>}</article>}
      </div>
      {report.model && <p className="muted">{label('modelScope')}</p>}
      {report.validation && <section aria-label={label('validation.title')}>
        <h5>{label('validation.title')}</h5><p>{label('validation.scope')}</p>
        {report.validation.status === 'unavailable' ? <p role="status">{label('validation.' + report.validation.reason)}</p> : <>
          <dl><dt>{label('validation.profiles')}</dt><dd>{report.validation.profiles!.available} / {report.validation.profiles!.damaged}</dd>
            <dt>{label('validation.attempts')}</dt><dd>{report.validation.attempts!.completed} / {report.validation.attempts!.started} / {report.validation.attempts!.failed} / {report.validation.attempts!.damaged}</dd>
            <dt>{label('validation.bound')}</dt><dd>{report.validation.attempts!.boundToCurrentExport}</dd></dl>
          <dl>{(['conforming', 'violations', 'result-limit', 'no-data-focus'] as const).map(outcome => <div key={outcome}>
            <dt>{label('validation.outcome.' + outcome)}</dt><dd>{report.validation!.attempts!.outcomes[outcome]}</dd></div>)}</dl>
          {report.validation.attempts!.total === 0 && <p>{label('validation.empty')}</p>}
          <details><summary>{label('validation.details')} ({report.validation.entries.length})</summary><ol>
            {report.validation.entries.map(entry => <li key={entry.attemptId}>
              <p><code>{entry.attemptId}</code> · {t(`instanceShacl.status.${entry.status}`)}{entry.recordedAt && <> · <time dateTime={entry.recordedAt}>{new Date(entry.recordedAt).toLocaleString()}</time></>}</p>
              {entry.result && <p>{t(`instanceShacl.outcome.${entry.result.outcome}`)} · {entry.result.resultCount}</p>}
              {entry.source && <><p>{label('validation.profile')}: <code>{entry.source.profileId}</code> · {label('validation.binding.' + entry.profileBinding)}</p>
                <p>{label('validation.export')}: <code>{entry.source.revision}</code> · {label('validation.export.' + entry.exportStatus)} · {label('validation.binding.' + entry.exportBinding)}</p></>}
              {entry.receiptSha256 && <p>{label('validation.receipt')}: <code>{entry.receiptSha256}</code></p>}
            </li>)}
          </ol></details>
        </>}
        <button type="button" className="secondaryAction" disabled={disabled || !completed} onClick={() => onNavigate('rdf')}>{label('validation.open')}</button>
      </section>}
      <div className="semanticWorkflowActions">{report.actions.map(action => <button type="button" className="secondaryAction" key={action}
        disabled={disabled || !completed && ['model', 'rdf'].includes(action)} onClick={() => { if (action === 'model') onOpenModeling(); else onNavigate(action); }}>{label('open.' + action)}</button>)}</div>
      <details><summary>{label('details')}</summary><p>{label('limits')}</p><code>{report.revision}</code>
        {report.model && <dl><dt>CSV SHA-256</dt><dd><code>{report.model.source.csvSha256}</code></dd><dt>CSVW SHA-256</dt><dd><code>{report.model.source.csvwSha256}</code></dd></dl>}
      </details>
    </div>}
  </section>;
}
