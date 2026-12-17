import { useState } from 'react';
import type { useCsvChangeComparison } from '../useCsvChangeComparison.js';
import { useAuthenticatedIdentity } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { CSV_CHANGE_LIMITS } from '../../../../packages/core/src/csvChangeProtocol.js';
import { saveArchivalBytes } from './archivalDownload.js';
import '../csv-change.css';

export default function CsvChangeComparison({ state, baseline, file, busy, t }: { state: ReturnType<typeof useCsvChangeComparison>;
  baseline: { jobId: string; title: string; status: string } | null; file: File | null; busy: boolean; t: TFunction }) {
  const label = (name: string) => t(('csvChange.' + name) as TranslationKey), [expanded, setExpanded] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const principal = useAuthenticatedIdentity(), allowed = !principal || principal.roles.some(role => role === 'data-steward' || role === 'admin');
  const running = state.phase === 'running', saved = state.saved, report = saved?.report, header = state.headersReport;
  const eligible = !!baseline && ['awaiting_review', 'completed'].includes(baseline.status);
  const number = (value: number | null) => value === null ? '—' : value.toLocaleString();
  const download = () => {
    if (!saved || !window.confirm(label('privateConfirm'))) return;
    // Project only portable report data. Internal scope keys can contain authentication headers.
    const bytes = new TextEncoder().encode(JSON.stringify({ schemaVersion: 'sodpub-csv-change-local-copy-1', report: saved.report, candidateFile: saved.file, observedUpload: saved.admission }, null, 2) + '\n');
    if (bytes.length > CSV_CHANGE_LIMITS.copyBytes) { setCopyError(true); return; } setCopyError(false);
    saveArchivalBytes(bytes, `sodpub-csv-change-${saved.report.revision}.json`, 'application/json');
  };
  return <details className="csvChangePanel" open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary>{label('title')}{running && <span role="status"> · {label('running')}</span>}</summary>
    <p>{label('scope')}</p><p>{label('baseline')}: <strong>{baseline?.title || label('noBaseline')}</strong></p>
    <p>{label('candidate')}: <strong>{file?.name || label('noFile')}</strong></p><p className="muted">{label('selectBaseline')}</p>
    {!allowed && <p>{label('denied')}</p>}{baseline && !eligible && <p>{label('preparationRequired')}</p>}
    <div className="buttonRow"><button type="button" className="secondaryAction" disabled={busy || running || !file || !eligible || !allowed || !state.keysValid} onClick={() => { void state.compare(); }}>{label('compare')}</button>
      {running && <button type="button" className="ghostAction" disabled={busy} onClick={state.cancel}>{label('cancel')}</button>}
      {saved && <><button type="button" className="ghostAction" disabled={busy || running} onClick={download}>{label('download')}</button>
        <button type="button" className="ghostAction" disabled={busy || running} onClick={state.clear}>{label('clear')}</button></>}</div>
    {state.error && <p role="alert">{label('error.' + state.error)}</p>}{state.detail && <details><summary>{label('detail')}</summary><pre>{state.detail}</pre></details>}
    {copyError && <p role="alert">{label('error.limit')}</p>}
    {header && <section><h4>{label('keysTitle')}</h4><p>{label('keysScope')}</p>
      {state.drafts.map((row, index) => <div className="csvChangeKeyRow" key={index}>
        <label>{label('baselineColumn')}<select value={row.baseline ?? ''} disabled={busy || running} onChange={event => state.updateKey(index, 'baseline', event.target.value === '' ? null : Number(event.target.value))}>
          <option value="">{label('choose')}</option>{header.baselineColumns.map(column => <option key={column.index} value={column.index}>{column.index + 1}: {column.label || label('unnamed')}</option>)}</select></label>
        <label>{label('candidateColumn')}<select value={row.candidate ?? ''} disabled={busy || running} onChange={event => state.updateKey(index, 'candidate', event.target.value === '' ? null : Number(event.target.value))}>
          <option value="">{label('choose')}</option>{header.candidateColumns.map(column => <option key={column.index} value={column.index}>{column.index + 1}: {column.label || label('unnamed')}</option>)}</select></label>
        <button type="button" className="ghostAction" disabled={busy || running} onClick={() => state.removeKey(index)}>{label('removeKey')}</button>
      </div>)}
      <button type="button" className="ghostAction" disabled={busy || running || state.drafts.length >= CSV_CHANGE_LIMITS.keys} onClick={state.addKey}>{label('addKey')}</button>
      {!state.keysValid && <p role="alert">{label('incompleteKeys')}</p>}</section>}
    {report && saved && <section className="csvChangeResult">
      <p role="status">{label(state.currentReport ? 'current' : 'historical')}</p>
      <p><strong>{saved.file.name}</strong> · {label('observed')}: <time dateTime={report.observedAt}>{new Date(report.observedAt).toLocaleString()}</time></p>
      <p>{label('baseline')}: <strong>{report.baseline.job.title}</strong> · <code>{report.baseline.jobId}</code></p>
      <dl className="csvChangeSummary"><div><dt>{label('baselineRows')}</dt><dd>{number(report.rows.baseline)}</dd></div><div><dt>{label('candidateRows')}</dt><dd>{number(report.rows.candidate)}</dd></div>
        <div><dt>{label('commonColumns')}</dt><dd>{report.schema.matched.length}</dd></div><div><dt>{label('newLabels')}</dt><dd>{report.schema.candidateOnly.length}</dd></div>
        <div><dt>{label('missingLabels')}</dt><dd>{report.schema.baselineOnly.length}</dd></div><div><dt>{label('moved')}</dt><dd>{report.schema.matched.filter(column => column.moved).length}</dd></div>
        <div><dt>{label('ambiguousColumns')}</dt><dd>{report.schema.baselineAmbiguous.length} / {report.schema.candidateAmbiguous.length}</dd></div>
        <div><dt>{label('unnamedColumns')}</dt><dd>{report.schema.baselineUnnamed.length} / {report.schema.candidateUnnamed.length}</dd></div></dl>
      <h4>{label('projectionTitle')}</h4><p>{label('projectionScope')}</p>
      <dl className="csvChangeSummary"><div><dt>{label('sameTuples')}</dt><dd>{number(report.rows.projection.matched)}</dd></div>
        <div><dt>{label('baselineOnlyTuples')}</dt><dd>{number(report.rows.projection.baselineOnly)}</dd></div><div><dt>{label('candidateOnlyTuples')}</dt><dd>{number(report.rows.projection.candidateOnly)}</dd></div></dl>
      <h4>{label('keyResults')}</h4><p>{label('keys.' + report.rows.keys.status)}</p>
      {report.rows.keys.selection.length > 0 && <><p>{label('emptyKeys')}: {number(report.rows.keys.baselineEmpty)} / {number(report.rows.keys.candidateEmpty)} · {label('duplicateKeys')}: {number(report.rows.keys.baselineDuplicates)} / {number(report.rows.keys.candidateDuplicates)}</p>
        <dl className="csvChangeSummary"><div><dt>{label('addedRows')}</dt><dd>{number(report.rows.keys.added)}</dd></div><div><dt>{label('removedRows')}</dt><dd>{number(report.rows.keys.removed)}</dd></div>
          <div><dt>{label('changedRows')}</dt><dd>{number(report.rows.keys.changed)}</dd></div><div><dt>{label('unchangedRows')}</dt><dd>{number(report.rows.keys.unchanged)}</dd></div></dl></>}
      <details><summary>{label('columns')}</summary><div className="csvChangeTable"><table><thead><tr><th>{label('label')}</th><th>{label('baselineColumn')}</th><th>{label('candidateColumn')}</th><th>{label('emptyValues')}</th><th>{label('changedValues')}</th></tr></thead>
        <tbody>{report.schema.matched.map((column, index) => <tr key={column.baselineIndex}><th>{column.label}</th><td>{column.baselineIndex + 1}</td><td>{column.candidateIndex + 1}</td>
          <td>{report.baselineColumns[column.baselineIndex].empty} / {report.candidateColumns[column.candidateIndex].empty}</td><td>{report.rows.keys.status === 'compared' ? report.rows.keys.changedByColumn[index] : '—'}</td></tr>)}</tbody></table></div>
        <p>{label('missingLabels')}: {report.schema.baselineOnly.map(index => `${index + 1}: ${report.baselineColumns[index].label}`).join(' · ') || '—'}</p>
        <p>{label('newLabels')}: {report.schema.candidateOnly.map(index => `${index + 1}: ${report.candidateColumns[index].label}`).join(' · ') || '—'}</p></details>
      <details><summary>{label('binding')}</summary><p>{label('baseline')}: <code>{report.baseline.jobId}</code></p><p>SHA-256: <code>{report.baseline.csv.sha256}</code></p>
        <p>{label('candidate')}: <code>{report.candidate.source.sha256}</code></p><p>{label('revision')}: <code>{report.revision}</code></p></details>
      {saved.admission && <p role="status">{label('admission')} <code>{saved.admission.jobId}</code></p>}
      <p className="muted">{label('resultScope')}</p>
    </section>}
  </details>;
}
