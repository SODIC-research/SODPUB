import type { ReferencePolicy, ReferenceConstraintFinding } from '@sodpub/core';
import { normalizeReferencePolicy } from '../../../../packages/core/src/rowRelations.js';
import type { assessTargetCardinality } from '../../../../packages/core/src/targetCardinality.js';
import type { TFunction } from '../i18n.js';

export const invalidReferencePolicy = (value: ReferencePolicy) => {
  try { normalizeReferencePolicy(value); return false; } catch { return true; }
};

export function ReferencePolicyControls({ value, onChange, t, allowAcyclic = true, allowLists = true }: { value: ReferencePolicy; onChange: (value: ReferencePolicy) => void; t: TFunction; allowAcyclic?: boolean; allowLists?: boolean }) {
  const setBound = (key: 'min' | 'max', text: string) => {
    const targetCardinality = { ...value.targetCardinality };
    if (text === '') delete targetCardinality[key]; else targetCardinality[key] = Number(text);
    onChange({ ...value, targetCardinality });
  };
  return <div>
    {allowLists && <label>{t('referenceList.mode')}<select value={value.referenceValues ?? ''} onChange={event => onChange({ ...value, referenceValues: event.target.value === 'json-arrays-1' ? 'json-arrays-1' : undefined })}>
      <option value="">{t('referenceList.single')}</option><option value="json-arrays-1">{t('referenceList.arrays')}</option>
    </select></label>}
    {value.referenceValues && <><p>{t('referenceList.help')}</p><p>{t('referenceList.bounds')}</p></>}
    <p>{t('relation.policyHelp')}</p>
    <label><input type="checkbox" role="switch" checked={!!value.required} onChange={e => onChange({ ...value, required: e.target.checked })} />{t('relation.requireReferences')}</label>
    <label><input type="checkbox" role="switch" checked={!!value.forbidSelfReferences} onChange={e => onChange({ ...value, forbidSelfReferences: e.target.checked })} />{t('relation.forbidSelfReferences')}</label>
    <label><input type="checkbox" role="switch" checked={!!value.uniqueTargets} onChange={e => onChange({ ...value, uniqueTargets: e.target.checked })} />{t('relation.uniqueTargets')}</label>
    <p>{t('relation.uniqueTargetsHelp')}</p>
    <label><input type="checkbox" role="switch" checked={!!value.requireAllTargets} onChange={e => onChange({ ...value, requireAllTargets: e.target.checked })} />{t('relation.requireAllTargets')}</label>
    <p>{t('relation.requireAllTargetsHelp')}</p>
    <label><input type="checkbox" role="switch" checked={value.targetCardinality !== undefined} onChange={e => onChange({ ...value, targetCardinality: e.target.checked ? { min: 1 } : undefined })} />{t('relation.targetCardinality')}</label>
    {value.targetCardinality && <>
      <p>{t('relation.targetCardinalityHelp')}</p>
      <label>{t('relation.minimumReferences')}<input type="number" min={0} max={100000} step={1} value={value.targetCardinality.min ?? ''} onChange={e => setBound('min', e.target.value)} /></label>
      <label>{t('relation.maximumReferences')}<input type="number" min={0} max={100000} step={1} value={value.targetCardinality.max ?? ''} onChange={e => setBound('max', e.target.value)} /></label>
      {invalidReferencePolicy(value) && <p role="alert">{t('relation.cardinalityError')}</p>}
    </>}
    {allowAcyclic && (value.requireAllTargets || (value.targetCardinality?.min ?? 0) > 0) && value.acyclic && <p role="alert">{t('relation.coverageCycleConflict')}</p>}
    {allowAcyclic && <><label><input type="checkbox" role="switch" checked={!!value.acyclic} onChange={e => onChange({ ...value, acyclic: e.target.checked })} />{t('relation.acyclic')}</label><p>{t('relation.acyclicHelp')}</p></>}
  </div>;
}

export function ReferencePolicySummary({ policy, t }: { policy?: ReferencePolicy; t: TFunction }) {
  return <span>{policy?.referenceValues && <>{t('referenceList.arrays')} · </>}{t('relation.policyLabel')}: {t(policy?.required ? 'relation.requireReferences' : 'relation.optionalReferences')} · {t(policy?.forbidSelfReferences || policy?.acyclic ? 'relation.forbidSelfReferences' : 'relation.allowSelfReferences')} · {t(policy?.uniqueTargets ? 'relation.uniqueTargets' : 'relation.allowRepeatedTargets')}{policy?.acyclic && <> · {t('relation.acyclic')}</>}{policy?.requireAllTargets && <> · {t('relation.requireAllTargets')}</>}{policy?.targetCardinality && <> · {t('relation.targetCardinality')}: {policy.targetCardinality.min ?? 0} … {policy.targetCardinality.max ?? '∞'}</>}</span>;
}

export function ReferenceListSummary({ report, t }: { report?: { rowsWithReferences: number; emptyRows: number; invalidRows: number; references: number }; t: TFunction }) {
  if (!report) return null;
  return <div><p>{t('referenceList.units')}</p><dl>
    <dt>{t('referenceList.rows')}</dt><dd>{report.rowsWithReferences}</dd><dt>{t('referenceList.empty')}</dt><dd>{report.emptyRows}</dd>
    <dt>{t('referenceList.invalid')}</dt><dd>{report.invalidRows}</dd><dt>{t('referenceList.references')}</dt><dd>{report.references}</dd>
  </dl></div>;
}

export function ReferenceItem({ index, t }: { index?: number; t: TFunction }) {
  return index === undefined ? null : <> · {t('referenceList.item')} {index}</>;
}

export function TargetCardinalityFindings({ report, t }: { report?: ReturnType<typeof assessTargetCardinality>; t: TFunction }) {
  if (!report) return null;
  return <div><p>{t('relation.targetsWithinBounds')}: {report.withinBounds} / {report.totalTargets} · {t('relation.targetsBelowMinimum')}: {report.belowMinimum} · {t('relation.targetsAboveMaximum')}: {report.aboveMaximum}</p>
    {!!report.findings.length && <table><caption>{t('relation.cardinalityFindings')}</caption><thead><tr><th>{t('relation.cycleTarget')}</th><th>{t('relation.targetIRI')}</th><th>{t('relation.referenceCount')}</th><th>{t('relation.reason')}</th></tr></thead>
      <tbody>{report.findings.map(f => <tr key={f.targetRow}><td>{f.targetRow}</td><td><code>{f.targetIRI}</code></td><td>{f.references}</td><td>{t(f.reason === 'below-minimum' ? 'relation.reason.targets-below-minimum' : 'relation.reason.targets-above-maximum')}</td></tr>)}</tbody></table>}
  </div>;
}

export function TargetCoverageFindings({ coverage, t }: { coverage?: { totalTargets: number; referencedTargets: number; unreferencedTargets: number; findings?: Array<{ targetRow: number; targetIRI: string }> }; t: TFunction }) {
  if (!coverage) return null;
  return <div><p>{t('relation.coveredTargets')}: {coverage.referencedTargets} / {coverage.totalTargets} · {t('relation.unreferencedTargets')}: {coverage.unreferencedTargets}</p>
    {!!coverage.findings?.length && <table><caption>{t('relation.coverageFindings')}</caption><thead><tr><th>{t('relation.cycleTarget')}</th><th>{t('relation.targetIRI')}</th></tr></thead>
      <tbody>{coverage.findings.map(f => <tr key={f.targetRow}><td>{f.targetRow}</td><td><code>{f.targetIRI}</code></td></tr>)}</tbody></table>}
  </div>;
}

export function ReferenceCycleFindings({ findings, violations, t }: { findings?: Array<{ row: number; targetRow: number; referenceIndex?: number }>; violations?: { cycles?: number; cyclicReferences?: number }; t: TFunction }) {
  if (violations?.cycles === undefined) return null;
  return <div><p>{t('relation.cycles')}: {violations.cycles} · {t('relation.cyclicReferences')}: {violations.cyclicReferences}</p>
    {!!findings?.length && <table><caption>{t('relation.cycleFindings')}</caption><thead><tr><th>{t('rowModel.row')}</th><th>{t('relation.cycleTarget')}</th></tr></thead>
      <tbody>{findings.map((f, i) => <tr key={i}><td>{f.row}<ReferenceItem index={f.referenceIndex} t={t} /></td><td>{f.targetRow}</td></tr>)}</tbody></table>}
  </div>;
}

export function ReferencePolicyFindings({ findings, violations, t }: { findings?: ReferenceConstraintFinding[]; violations?: { reusedTargets?: number; repeatedReferences?: number }; t: TFunction }) {
  return <>
    {violations?.reusedTargets !== undefined && <p>{t('relation.reusedTargets')}: {violations.reusedTargets} · {t('relation.repeatedReferences')}: {violations.repeatedReferences}</p>}
    {!!findings?.length && <table><caption>{t('relation.constraintFindings')}</caption><thead><tr><th>{t('rowModel.row')}</th><th>{t('relation.reason')}</th></tr></thead>
      <tbody>{findings.map((f, i) => <tr key={i}><td>{f.row}<ReferenceItem index={f.referenceIndex} t={t} /></td><td>{t(`relation.reason.${f.reason}`)}{f.firstRow !== undefined && <> {t('relation.firstReferenceRow')}: {f.firstRow}.</>}</td></tr>)}</tbody></table>}
  </>;
}
