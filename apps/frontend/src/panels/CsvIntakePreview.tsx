import type { useCsvIntakeInspection } from '../useCsvIntakeInspection.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { CSV_INTAKE_LIMITS, type CsvIntakeText } from '../../../../packages/core/src/csvIntake.js';
import { saveArchivalBytes } from './archivalDownload.js';
import '../csv-intake.css';

export default function CsvIntakePreview({ state, file, busy, t }: {
  state: ReturnType<typeof useCsvIntakeInspection>; file: File | null; busy: boolean; t: TFunction;
}) {
  const label = (key: string) => t(('csvIntake.' + key) as TranslationKey), result = state.result, structure = result?.status === 'valid' ? result.structure : null;
  const value = (text: CsvIntakeText) => <><span className="csvIntakeValue">{text.text || label('emptyValue')}</span>{text.shortened && <small>{label('shortened')} · {text.originalLength}</small>}</>;
  const delimiter = (selection: string) => selection === '\t' ? label('tab') : selection;
  const download = () => {
    if (!file || !result || !window.confirm(label('privateConfirm'))) return;
    const bytes = new TextEncoder().encode(JSON.stringify({ schemaVersion: 'sodpub-csv-intake-local-copy-1',
      originalFile: { name: file.name, size: file.size, lastModified: file.lastModified }, inspection: result,
      scope: 'local-input-structure-only-no-job-or-publication-approval' }, null, 2) + '\n');
    saveArchivalBytes(bytes, `sodpub-csv-intake-${result.source.sha256}.json`, 'application/json');
  };
  return <section className="csvIntakePreview" aria-label={label('title')}>
    <h3>{label('title')}</h3><p>{label('scope')}</p>
    <div className="buttonRow"><button type="button" className="secondaryAction" disabled={!file || busy || state.phase === 'running'} onClick={() => { void state.inspect(); }}>{label('inspect')}</button>
      {state.phase !== 'idle' && <button type="button" className="ghostAction" disabled={busy} onClick={state.clear}>{label(state.phase === 'running' ? 'cancel' : 'clear')}</button>}
      {result && <button type="button" className="ghostAction" disabled={busy} onClick={download}>{label('download')}</button>}</div>
    {state.phase === 'running' && <p role="status">{label('running')}</p>}
    {state.error && <p role="alert">{label('error.' + state.error)}</p>}
    {result && <>
      <p role={result.status === 'valid' ? 'status' : 'alert'}>{label('status.' + result.status)}</p>
      {result.status !== 'valid' && <><p>{label('failure.' + result.code)}</p><details><summary>{label('detail')}</summary><pre>{result.detail}</pre></details></>}
      <details><summary>{label('binding')}</summary><dl><dt>{label('sourceHash')}</dt><dd><code>{result.source.sha256}</code></dd>
        <dt>{label('bytes')}</dt><dd>{result.source.bytes}</dd><dt>{label('requested')}</dt><dd>{result.requestedDelimiter === 'auto' ? label('automatic') : delimiter(result.requestedDelimiter)}</dd>
        <dt>{label('observed')}</dt><dd><time dateTime={result.observedAt}>{new Date(result.observedAt).toLocaleString()}</time></dd></dl></details>
    </>}
    {structure && <>
      <dl className="csvIntakeSummary"><div><dt>{label('columns')}</dt><dd>{structure.columns}</dd></div><div><dt>{label('records')}</dt><dd>{structure.dataRecords}</dd></div>
        <div><dt>{label('detected')}</dt><dd>{delimiter(structure.delimiter)}</dd></div><div><dt>{label('encoding')}</dt><dd>{structure.encoding}{structure.hasBom ? ' + BOM' : ''}</dd></div></dl>
      {(structure.duplicateHeaders > 0 || structure.emptyHeaders > 0) && <p>{label('headerNotice')} {label('duplicates')}: {structure.duplicateHeaders} · {label('emptyHeaders')}: {structure.emptyHeaders}</p>}
      <p>{label('sample')} {structure.sampleRows.length} / {structure.dataRecords} · {label('shownColumns')} {structure.header.length} / {structure.columns}.</p>
      <div className="csvIntakeTableWrap"><table><caption>{label('sampleCaption')}</caption><thead><tr><th scope="col">#</th>{structure.header.map((text, index) => <th scope="col" key={index}>{value(text)}<small>{label('columnPosition')} {index + 1}</small></th>)}</tr></thead>
        <tbody>{structure.sampleRows.map((row, index) => <tr key={index}><th scope="row">{index + 1}</th>{row.map((text, column) => <td key={column}>{value(text)}</td>)}</tr>)}</tbody></table></div>
      <details><summary>{label('internalKeys')}</summary><ol>{structure.internalKeys.map((text, index) => <li key={index}>{value(text)}</li>)}</ol></details>
      <p className="muted">{label('limits')} {CSV_INTAKE_LIMITS.records.toLocaleString()} · {CSV_INTAKE_LIMITS.columns.toLocaleString()}.</p>
    </>}
  </section>;
}
