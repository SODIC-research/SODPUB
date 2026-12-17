import { useEffect, useRef, useState } from 'react';
import type { compareRowProperties } from '../../../../services/api/src/rowSubjectModels.js';
import type { LiteralValuePolicy } from '../../../../packages/core/src/literalConstraints.js';
import { LiteralPolicySummary } from './LiteralPolicySummary.js';
import type { TFunction } from '../i18n.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';

type Result = Awaited<ReturnType<typeof compareRowProperties>>;
export function PropertyCandidateComparison({ jobBase, headers, revision, columnIndex, propertyIRIs, policy, language, invalid, t }: {
  jobBase: string; headers: Record<string, string>; revision: string; columnIndex: number; propertyIRIs: string[];
  policy?: LiteralValuePolicy; language?: string; invalid: boolean; t: TFunction;
}) {
  const [result, setResult] = useState<Result | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<'error' | 'conflict' | 'download' | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  const load = async () => {
    if (invalid || !propertyIRIs.length || propertyIRIs.length > 10 || request.current) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setError(null); setResult(null);
    try {
      const response = await fetch(jobBase + '/row-subject-model/compare-properties', { method: 'POST', cache: 'no-store', signal: controller.signal,
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ revision, columnIndex, propertyIRIs, ...(language ? { language } : {}), ...(policy ? { valuePolicy: policy } : {}) }) });
      if (response.status === 409) { if (!controller.signal.aborted) setError('conflict'); return; }
      if (!response.ok) throw new Error();
      const value = await response.json(); if (controller.signal.aborted) return;
      if (value.schemaVersion !== 'sodpub-property-comparison-1' || value.revision !== revision || value.columnIndex !== columnIndex || value.language !== language
        || !Array.isArray(value.comparisons) || value.comparisons.length !== propertyIRIs.length
        || value.comparisons.some((entry: { propertyIRI: string }, index: number) => entry.propertyIRI !== propertyIRIs[index])) throw new Error();
      setResult(value);
    } catch { if (!controller.signal.aborted) setError('error'); }
    finally { if (request.current === controller) { request.current = null; setBusy(false); } }
  };
  return <section aria-label={t('propertyCheck.compareHeading')}>
    <h5>{t('propertyCheck.compareHeading')}</h5><p>{t('propertyCheck.compareScope')}</p>
    <button type="button" disabled={busy || invalid || !propertyIRIs.length} onClick={() => void load()}>{t('propertyCheck.compareLoad')} ({propertyIRIs.length})</button>
    {invalid && <p>{t('propertyCheck.compareInvalidRules')}</p>}
    {busy && <p role="status">{t('propertyCheck.compareBusy')}</p>}
    {error && <p role="alert">{t(error === 'download' ? 'propertyCheck.snapshotDownloadError' : error === 'conflict' ? 'propertyCheck.profileConflict' : 'propertyCheck.compareError')}</p>}
    {result && <>
      <p>{t('propertyCheck.snapshotObserved')}: <time dateTime={result.observedAt}>{result.observedAt}</time></p>
      <button type="button" onClick={() => { try { downloadMappingSnapshot(result, `sodpub-column-${columnIndex + 1}-property-comparison.json`); setError(null); } catch { setError('download'); } }}>{t('propertyCheck.compareDownload')}</button>
      <LiteralPolicySummary policy={result.valuePolicy} t={t} />
      <div className="literalExportTable"><table><caption>{t('propertyCheck.compareHeading')}</caption>
        <thead><tr><th scope="col">{t('propertyCheck.property')}</th><th scope="col">{t('propertyCheck.compareStatus')}</th><th scope="col">{t('propertyCheck.compareDomain')}</th><th scope="col">{t('propertyCheck.compareRange')}</th><th scope="col">{t('propertyCheck.compareValues')}</th><th scope="col">{t('propertyCheck.compareRules')}</th></tr></thead>
        <tbody>{result.comparisons.map(entry => <tr key={entry.propertyIRI}>
          <th scope="row"><code>{entry.propertyIRI}</code></th>
          <td>{t(`propertyCheck.status.${entry.status}`)}</td><td>{t(entry.domain === 'direct-match' ? 'propertyCheck.compareDirectDomain' : entry.domain === 'hierarchy-match' ? 'propertyCheck.compareHierarchyDomain' : 'propertyCheck.compareUnprovenDomain')}<br />{t('propertyCheck.compareTypeFailures')}: {entry.domainMismatchRows ?? '—'}</td>
          <td><code>{entry.range ?? '—'}</code></td><td>{t('propertyCheck.count.valid')}: {entry.counts.valid}<br />{t('propertyCheck.count.invalid')}: {entry.counts.invalid}<br />{t('propertyCheck.count.unassessed')}: {entry.counts.unassessed}<br />{t('propertyCheck.count.empty')}: {entry.counts.empty}</td>
          <td>{t(entry.valueRulesFailed ? 'propertyCheck.compareRulesFailed' : 'propertyCheck.compareRulesNotFailed')}</td>
        </tr>)}</tbody>
      </table></div>
    </>}
  </section>;
}
