import { useEffect, useRef, useState } from 'react';
import type { explainNestedResourceRow } from '../../../../services/api/src/nestedResources.js';
import type { SharedNestedResourceDefinition as NestedResourceDefinition } from '../../../../packages/core/src/sharedChildDefinition.js';
import type { SharedChildIdentityBinding } from '../../../../packages/core/src/sharedChildBinding.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import type { explainNestedResourcePresenceRow } from '../../../../packages/core/src/nestedPresenceRow.js';
import { NestedConditionSummary } from './NestedPresenceCondition.js';
import { presenceNodePath } from './NestedPresenceExpression.js';
import { NestedPresenceSummary } from './NestedPresenceRule.js';
import type { TFunction } from '../i18n.js';

type Report = Awaited<ReturnType<typeof explainNestedResourceRow>>;
type PresenceReport = ReturnType<typeof explainNestedResourcePresenceRow>;
function Evaluation({ value, t }: { value: Report['own']; t: TFunction }) {
  return <div><NestedPresenceSummary presence={value.presence} t={t} /><p>{t('nested.explain.ownResult')}: {t(value.matched ? 'nested.yes' : 'nested.no')}</p>
    {!!value.nonemptyColumns?.length && <ul>{value.nonemptyColumns.map(cell => <li key={cell.columnIndex}>{cell.columnIndex + 1}: {cell.columnName} · <code>{JSON.stringify(cell.value)}</code>{cell.truncated && <> · {t('nested.condition.truncated')}</>} · {t(cell.nonempty ? 'nested.condition.nonempty' : 'nested.explain.empty')}</li>)}</ul>}
    {!!value.conditions.length && <ul>{value.conditions.map(condition => <li key={condition.conditionIndex}>{condition.expressionPath && <>{presenceNodePath(condition.expressionPath, t)} · </>}<NestedConditionSummary condition={condition.condition} t={t} /><br />{condition.columnName}: <code>{JSON.stringify(condition.value)}</code>{condition.truncated && <> · {t('nested.condition.truncated')}</>} · {t(condition.matched ? 'nested.yes' : 'nested.no')}{condition.numericStatus && <> · {t(`nested.explain.numeric.${condition.numericStatus}`)}</>}</li>)}</ul>}
    {!!value.expressionResults?.length && <details><summary>{t('nested.expression.rowResults')}</summary><ul>{value.expressionResults.map(node => <li key={node.path.join('.')}>{presenceNodePath(node.path, t)} · {t(`nested.expression.${node.operator}`)}: {t(node.matched ? 'nested.yes' : 'nested.no')}</li>)}</ul></details>}
  </div>;
}
export function NestedPresenceRowObservation({ report, t }: { report: PresenceReport; t: TFunction }) {
  return <div><p role="status">{t('rowModel.row')} {report.row} · {t(report.included ? 'nested.explain.included' : 'nested.explain.excluded')}</p>
    {report.numericInvalidValues > 0 && <p role="alert">{t('nested.condition.numericBlocked')} · {report.numericInvalidValues}</p>}
    <h6>{t('nested.explain.own')}</h6><Evaluation value={report.own} t={t} />
    {!!report.ancestors.length && <details><summary>{t('nested.explain.ancestors')}</summary>{report.ancestors.map(ancestor => <div key={ancestor.key}><p><strong>{ancestor.key}</strong> · {t('nested.explain.effective')}: {t(ancestor.effectivePresent ? 'nested.yes' : 'nested.no')}</p><Evaluation value={ancestor} t={t} /></div>)}</details>}
    {!!report.missingAncestorKeys.length && <p>{t('nested.hierarchy.missingAncestors')}: {report.missingAncestorKeys.join(', ')}</p>}
    {report.excludedNonemptyValues > 0 && <p role="alert">{t('nested.presence.valuesBlocked')} · {t('nested.presence.populatedValues')}: {report.excludedNonemptyValues}</p>}
    <table><caption>{t('nested.explain.literals')}</caption><thead><tr><th>{t('instanceRdf.column')}</th><th>{t('instanceRdf.property')}</th><th>{t('nested.explain.cell')}</th></tr></thead><tbody>{report.literalCells.map(cell => <tr key={cell.columnIndex}><td>{cell.columnIndex + 1}: {cell.columnName}</td><td><code>{cell.propertyIRI}</code></td><td><code>{JSON.stringify(cell.value)}</code>{cell.truncated && <> · {t('nested.condition.truncated')}</>}</td></tr>)}</tbody></table>
  </div>;
}
export function NestedPresenceRowExplorer({ jobBase, headers, revision, assessmentRevision, definition, identityBinding, rowCount, disabled, onBusyChange, onConflict, t }: {
  jobBase: string; headers: Record<string, string>; revision: string; assessmentRevision: string; definition: NestedResourceDefinition; identityBinding?: SharedChildIdentityBinding; rowCount: number; disabled: boolean;
  onBusyChange: (busy: boolean) => void; onConflict: () => void; t: TFunction;
}) {
  const [row, setRow] = useState('1'), [busy, setBusy] = useState(false), [report, setReport] = useState<Report | null>(null), [error, setError] = useState<'error' | 'conflict' | null>(null);
  const request = useRef<AbortController | null>(null), headersKey = JSON.stringify(headers);
  const valid = /^[1-9][0-9]{0,5}$/u.test(row) && Number(row) <= rowCount && Number(row) <= 100000;
  useEffect(() => { onBusyChange(busy); return () => onBusyChange(false); }, [busy, onBusyChange]);
  useEffect(() => {
    request.current?.abort(); request.current = null; setBusy(false); setReport(null); setError(null); setRow('1');
    return () => { request.current?.abort(); request.current = null; };
  }, [jobBase, headersKey, revision, assessmentRevision, disabled]);
  const load = async () => {
    if (disabled || request.current || !valid) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setReport(null); setError(null);
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]);
    try {
      const response = await fetch(jobBase + '/nested-resources/explain-row', { method: 'POST', cache: 'no-store', signal,
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ revision, assessmentRevision, definition, row: Number(row) }) });
      if (controller.signal.aborted) return;
      if (response.status === 409) { setError('conflict'); onConflict(); return; }
      if (!response.ok) throw new Error();
      const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, 64 * 1024, signal))); if (controller.signal.aborted) return;
      if (value.schemaVersion !== (identityBinding ? 'sodpub-nested-row-explanation-2' : 'sodpub-nested-row-explanation-1') || value.revision !== revision || value.assessmentRevision !== assessmentRevision || value.row !== Number(row) || value.key !== definition.key
        || typeof value.included !== 'boolean' || !Array.isArray(value.ancestors) || !Array.isArray(value.own?.conditions) || !Array.isArray(value.literalCells)) throw new Error();
      if (identityBinding && (JSON.stringify(value.identityBinding) !== JSON.stringify(identityBinding) || JSON.stringify(value.identityDefinition) !== JSON.stringify(identityBinding.childDefinition)
        || typeof value.identityValidAcrossIncludedOccurrences !== 'boolean' || !Array.isArray(value.identityColumnValues)
        || JSON.stringify(value.identityColumnValues.map((entry: { columnIndex: number }) => entry.columnIndex)) !== JSON.stringify(identityBinding.childDefinition.columnIndices ?? [identityBinding.childDefinition.columnIndex])
        || value.identityColumnValues.some((entry: { value: unknown }) => typeof entry.value !== 'string' || entry.value.length > 200))) throw new Error();
      setReport(value);
    } catch { if (!controller.signal.aborted) setError('error'); }
    finally { if (request.current === controller) { request.current = null; setBusy(false); } }
  };
  const download = () => {
    if (!report || disabled || request.current) return;
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'sodpub-child-' + report.key + '-row-' + report.row + '.json';
      try { anchor.click(); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    } catch { setError('error'); }
  };
  return <section aria-label={t('nested.explain.heading')}><h5>{t('nested.explain.heading')}</h5><p>{t('nested.explain.scope')}</p>
    <label>{t('nested.explain.row')} (1–{rowCount})<input type="text" inputMode="numeric" maxLength={6} value={row} disabled={disabled || busy} aria-invalid={!valid} onChange={event => { setRow(event.target.value); setReport(null); setError(null); }} /></label>
    {!valid && <p role="alert">{t('nested.explain.invalidRow')}</p>}
    <button type="button" disabled={disabled || busy || !valid} onClick={() => void load()}>{t('nested.explain.load')}</button>
    {busy && <p role="status">{t('nested.explain.busy')}</p>}{error && <p role="alert">{t(`nested.explain.${error}`)}</p>}
    {report && <>
      <button type="button" disabled={disabled || busy} onClick={download}>{t('nested.explain.download')}</button>
      <NestedPresenceRowObservation report={report} t={t} />
      {report.identityBinding && <div><p>{t('nested.own.rowIdentity')}</p><ul>{report.identityColumnValues?.map(entry => <li key={entry.columnIndex}>{entry.columnIndex + 1}: <code>{JSON.stringify(entry.value)}</code>{entry.truncated && <> · {t('nested.condition.truncated')}</>}</li>)}</ul>
        {report.subjectIRI && <p><code>{report.subjectIRI}</code></p>}
        {report.entityCounts && <p>{t('nested.own.occurrences')}: {report.entityCounts.occurrences} · {t('nested.own.entities')}: {report.entityCounts.candidateEntities} · {t('nested.own.conflictingEntities')}: {report.entityCounts.conflictingEntities}</p>}
      </div>}
    </>}
  </section>;
}
