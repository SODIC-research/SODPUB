import { useEffect, useRef, useState } from 'react';
import { isPropertyRankingObservation, PROPERTY_RANKING_LIMITS, type PropertyRankingObservation } from '../../../../packages/core/src/propertyRankingProtocol.js';
import type { LiteralValuePolicy } from '../../../../packages/core/src/literalConstraints.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';
import { LiteralPolicySummary } from './LiteralPolicySummary.js';

export default function ImportedPropertyRanking({ jobBase, headers, revision, ontologyImportId, columnIndex, policy, language, disabled, onBusyChange, onChoose, t }: {
  jobBase: string; headers: Record<string, string>; revision: string; ontologyImportId: string; columnIndex: number; policy?: LiteralValuePolicy; language?: string; disabled: boolean;
  onBusyChange: (busy: boolean) => void; onChoose: (propertyIRI: string) => void; t: TFunction;
}) {
  const [result, setResult] = useState<{ key: string; value: PropertyRankingObservation } | null>(null), [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: string; code: 'failed' | 'conflict' | 'denied' | 'downloadError' } | null>(null);
  const key = JSON.stringify([jobBase, headers, revision, ontologyImportId, columnIndex, policy ?? null, language ?? null]), live = useRef(key); live.current = key;
  const request = useRef<AbortController | null>(null), notify = useRef(onBusyChange); notify.current = onBusyChange;
  useEffect(() => { setBusy(false); setError(null); return () => { const active = request.current; request.current = null; active?.abort(); if (active) notify.current(false); }; }, [key]);
  const current = result?.key === key ? result.value : null;
  const cancel = () => { const active = request.current; request.current = null; active?.abort(); if (active) notify.current(false); setBusy(false); };
  const load = async () => {
    if (disabled || request.current) return;
    const controller = new AbortController(), captured = key; request.current = controller; notify.current(true); setBusy(true); setError(null); setResult(null);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]);
      const response = await fetch(jobBase + '/row-subject-model/rank-properties', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision, columnIndex, ...(language ? { language } : {}), ...(policy ? { valuePolicy: policy } : {}) }), cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) {
        await response.body?.cancel();
        if (request.current === controller && live.current === captured) setError({ key: captured, code: response.status === 409 ? 'conflict' : [401, 403].includes(response.status) ? 'denied' : 'failed' });
        return;
      }
      const bytes = await readWorkbenchDraftBytes(response, PROPERTY_RANKING_LIMITS.responseBytes, signal);
      const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!isPropertyRankingObservation(value) || value.revision !== revision || value.ontologyImportId !== ontologyImportId || value.columnIndex !== columnIndex
        || value.language !== language || JSON.stringify(value.valuePolicy) !== JSON.stringify(policy)) throw new Error();
      if (request.current === controller && live.current === captured && !controller.signal.aborted) setResult({ key: captured, value });
    } catch { if (request.current === controller && live.current === captured && !controller.signal.aborted) setError({ key: captured, code: 'failed' }); }
    finally { if (request.current === controller) { request.current = null; setBusy(false); notify.current(false); } }
  };
  return <section className="propertyRanking" aria-label={t('propertyRank.title')}>
    <h5>{t('propertyRank.title')}</h5><p>{t('propertyRank.scope')}</p>
    <div className="publicationActions"><button type="button" className="secondaryAction" disabled={disabled || busy} onClick={() => void load()}>{t('propertyRank.load')}</button>
      {busy && <button type="button" className="ghostAction" onClick={cancel}>{t('propertyRank.cancel')}</button>}
      {current && <button type="button" className="ghostAction" disabled={disabled || busy} onClick={() => { try { downloadMappingSnapshot(current, `sodpub-property-shortlist-column-${current.columnIndex + 1}.json`); } catch { setError({ key, code: 'downloadError' }); } }}>{t('propertyRank.download')}</button>}</div>
    {busy && <p role="status">{t('propertyRank.loading')}</p>}{error?.key === key && <p role="alert">{t(('propertyRank.' + error.code) as TranslationKey)}</p>}
    {current && <><p>{t('propertyRank.column')}: <code>{current.sourceColumnName}</code> · {t('propertyCheck.snapshotObserved')}: <time dateTime={current.observedAt}>{new Date(current.observedAt).toLocaleString()}</time></p>
      <p>{t('propertyRank.catalog')}: {current.catalogProperties} · {t('propertyRank.matches')}: {current.matchedProperties} · {t('propertyRank.checked')}: {current.candidates.length}</p>
      {!current.shortlistComplete && <p>{t('propertyRank.partial')}</p>}{!current.candidates.length && <p>{t('propertyRank.empty')}</p>}
      <LiteralPolicySummary policy={current.valuePolicy} t={t} />
      <ol tabIndex={0} aria-label={t('propertyRank.title')}>{current.candidates.map(candidate => <li key={candidate.propertyIRI}>
        <p><code>{candidate.propertyIRI}</code> · {t('propertyRank.score')}: {candidate.lexicalScore} / 100</p>
        <p>{t('propertyRank.term')}: {t(('propertyRank.' + candidate.match.source) as TranslationKey)}{candidate.match.language && <> ({candidate.match.language})</>} · <code>{JSON.stringify(candidate.match.term.text)}</code>{candidate.match.term.truncated && <> … ({t('propertyRank.shortened')})</>}</p>
        <p>{t(('propertyRank.' + candidate.match.kind) as TranslationKey)} · {t(`propertyCheck.status.${candidate.assessment.status}`)} · {t(candidate.assessment.domain === 'direct-match' ? 'propertyCheck.compareDirectDomain' : candidate.assessment.domain === 'hierarchy-match' ? 'propertyCheck.compareHierarchyDomain' : 'propertyCheck.compareUnprovenDomain')}</p>
        <p>{t('propertyCheck.compareRange')}: <code>{candidate.assessment.range ?? '—'}</code> · {t('propertyCheck.compareTypeFailures')}: {candidate.assessment.domainMismatchRows ?? '—'}</p>
        <p>{t('propertyCheck.count.valid')}: {candidate.assessment.counts.valid} · {t('propertyCheck.count.invalid')}: {candidate.assessment.counts.invalid} · {t('propertyCheck.count.unassessed')}: {candidate.assessment.counts.unassessed} · {t('propertyCheck.count.empty')}: {candidate.assessment.counts.empty}</p>
        <p>{t(candidate.assessment.valueRulesFailed ? 'propertyCheck.compareRulesFailed' : 'propertyCheck.compareRulesNotFailed')}</p>
        <details><summary>{t('propertyRank.evidence')}</summary><p>{t('propertyRank.tokens')}: {candidate.match.sharedTokens} / {candidate.match.headerTokens} / {candidate.match.termTokens}</p>
          <p>{t('propertyRank.trigrams')}: {candidate.match.sharedTrigrams} / {candidate.match.headerTrigrams} / {candidate.match.termTrigrams}</p>
          <ul>{candidate.assessment.reasons.map(reason => <li key={reason}>{t(('propertyCheck.reason.' + reason) as TranslationKey) ?? reason}</li>)}</ul></details>
        <button type="button" className="secondaryAction" disabled={disabled || busy} onClick={() => onChoose(candidate.propertyIRI)}>{t('propertyRank.choose')}</button>
      </li>)}</ol></>}
    <p className="muted">{t('propertyRank.manual')}</p><p className="muted">{t('propertyRank.bounds')}</p>
  </section>;
}
