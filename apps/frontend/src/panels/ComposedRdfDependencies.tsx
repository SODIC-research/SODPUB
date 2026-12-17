import { useEffect, useRef, useState } from 'react';
import { COMPOSED_RDF_DEPENDENCIES_LIMITS as limits, normalizeComposedRdfDependencySeeds, isComposedRdfDependencies, composedRdfDependenciesRevisionInput, type ComposedRdfDependencies as Observation } from '../../../../packages/core/src/composedRdfDependencies.js';
import { workbenchDraftJson } from '../../../../packages/core/src/workbenchDrafts.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';

export default function ComposedRdfDependencies({ jobBase, headers, selected, scopeKey, disabled, onBusyChange, onApply, t }: {
  jobBase: string; headers: Record<string, string>; selected: string[]; scopeKey: string; disabled: boolean;
  onBusyChange: (busy: boolean) => void; onApply: (jobIds: string[]) => void; t: TFunction;
}) {
  const anchor = jobBase.split('/').pop()!, scope = JSON.stringify([jobBase, headers, selected, scopeKey]);
  const currentScope = useRef(scope); currentScope.current = scope;
  const [snapshot, setSnapshot] = useState<{ scope: string; value: Observation } | null>(null), [feedback, setFeedback] = useState<{ scope: string; key: TranslationKey } | null>(null);
  const activity = useModelingDraftActivity(onBusyChange), request = useRef<AbortController | null>(null);
  let seeds: string[] | null = null;
  try { seeds = normalizeComposedRdfDependencySeeds(anchor, [anchor, ...selected.filter(value => value !== '')]); } catch { /* Preserve partial selections without dropping invalid identifiers. */ }
  const observation = snapshot?.scope === scope ? snapshot.value : null;
  useEffect(() => {
    request.current?.abort(); request.current = null; activity.onRequestChange(false); setSnapshot(null); setFeedback(null);
    return () => { request.current?.abort(); request.current = null; activity.onRequestChange(false); };
  }, [scope]);
  const inspect = async () => {
    if (!seeds || disabled || request.current) return;
    const sourceScope = scope, ids = seeds, controller = new AbortController(); request.current = controller;
    activity.onRequestChange(true); setSnapshot(null); setFeedback(null);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)]);
      const response = await fetch(jobBase + '/composed-rdf/dependencies?jobIds=' + encodeURIComponent(JSON.stringify(ids)), { headers, cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw new Error(response.status === 409 ? 'dependency.conflict' : response.status === 413 ? 'dependency.limit' : response.status === 401 || response.status === 403 ? 'dependency.denied' : 'dependency.error');
      }
      if (response.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') { await response.body?.cancel().catch(() => undefined); throw new Error(); }
      const bytes = await readWorkbenchDraftBytes(response, limits.responseBytes, signal), value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!isComposedRdfDependencies(value) || value.jobId !== anchor || JSON.stringify(value.seedJobIds) !== JSON.stringify(ids)
        || await digestArchivalBytes(new TextEncoder().encode(workbenchDraftJson(composedRdfDependenciesRevisionInput(value)))) !== value.revision) throw new Error();
      if (!signal.aborted && currentScope.current === sourceScope) setSnapshot({ scope: sourceScope, value });
    } catch (failure) {
      if (!controller.signal.aborted && currentScope.current === sourceScope) setFeedback({ scope: sourceScope, key: failure instanceof Error && ['dependency.conflict', 'dependency.limit', 'dependency.denied'].includes(failure.message) ? failure.message as TranslationKey : 'dependency.error' });
    } finally { if (request.current === controller) { request.current = null; activity.onRequestChange(false); } }
  };
  const cancel = () => { request.current?.abort(); request.current = null; activity.onRequestChange(false); setSnapshot(null); setFeedback(null); };
  const download = () => {
    if (!observation || disabled || activity.busy) return;
    const bytes = new TextEncoder().encode(JSON.stringify(observation, null, 2) + '\n');
    if (bytes.length > 2 * limits.responseBytes) { setFeedback({ scope, key: 'dependency.limit' }); return; }
    saveArchivalBytes(bytes, 'sodpub-dependencies-' + observation.revision.slice(0, 12) + '.json', 'application/json');
  };
  return <section aria-label={t('dependency.title')}>
    <h4>{t('dependency.title')}</h4><p>{t('dependency.scope')}</p>
    <p>{t('dependency.seedHelp')}</p>{seeds && <p>{t('dependency.seeds')}: {seeds.join(', ')}</p>}
    <button type="button" disabled={disabled || activity.busy || !seeds} onClick={() => void inspect()}>{t('dependency.inspect')}</button>
    {activity.busy && <><button type="button" onClick={cancel}>{t('dependency.cancel')}</button><p role="status">{t('dependency.busy')}</p></>}
    {feedback?.scope === scope && <p role="alert">{t(feedback.key)}</p>}
    {observation && <>
      <p>{t('dependency.observed')}: <time dateTime={observation.observedAt}>{observation.observedAt}</time><br /><code>{observation.revision}</code></p>
      <p role="status">{t(observation.summary.complete ? 'dependency.complete' : 'dependency.incomplete')}</p>
      {!observation.summary.withinCompositionLimit && <p>{t('dependency.tooLarge')}</p>}
      {observation.closureJobIds.length === 1 && <p>{t('dependency.oneJob')}</p>}
      {observation.summary.closedSelection && <p>{t('dependency.closed')}</p>}
      {!!observation.additionalJobIds.length && <p>{t('dependency.additional')}: {observation.additionalJobIds.join(', ')}</p>}
      <details open><summary>{t('dependency.nodes')} ({observation.nodes.length})</summary><ul>{observation.nodes.map(node => <li key={node.jobId}>
        <code>{node.jobId}</code> · {t(('dependency.state.' + node.status) as TranslationKey)}<br />
        {t('dependency.depth')}: {node.depth} · {t('dependency.relations')}: {node.relations}
        {node.historyRevision && <><br />{t('dependency.historyRevision')}: <code>{node.historyRevision}</code></>}
      </li>)}</ul></details>
      {!!observation.edges.length && <details><summary>{t('dependency.edges')} ({observation.edges.length})</summary><ul>{observation.edges.map(edge => <li key={edge.sourceJobId + ':' + edge.targetJobId}>
        <code>{edge.sourceJobId}</code> → <code>{edge.targetJobId}</code><br />{t('dependency.relations')}: {edge.relations} · {t('dependency.childSources')}: {edge.childSourceRelations} · {t('dependency.childTargets')}: {edge.childTargetRelations}
      </li>)}</ul></details>}
      {!!observation.cyclicJobIds.length && <p>{t('dependency.cycles')}: {observation.cyclicJobIds.join(', ')}<br />{t('dependency.cycleScope')}</p>}
      <p>{t('dependency.applyHelp')}</p>
      <button type="button" disabled={disabled || activity.busy || !observation.summary.canApply} onClick={() => { if (currentScope.current === scope && !disabled && !activity.busy && observation.summary.canApply) onApply([...observation.closureJobIds]); }}>{t('dependency.apply')}</button>
      <button type="button" disabled={disabled || activity.busy} onClick={download}>{t('dependency.download')}</button>
    </>}
  </section>;
}
