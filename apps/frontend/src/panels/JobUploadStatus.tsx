import type { TFunction, TranslationKey } from '../i18n.js';
import type { useJobUploadRequests } from '../useJobUploadRequests.js';
import type { JobUploadRequest } from '../../../../packages/core/src/jobUploadProtocol.js';
import type { WorkspaceJob } from '../jobWorkspaceClient.js';

export default function JobUploadStatus({ state, busy, onRestore, onRecovered, t }: { state: ReturnType<typeof useJobUploadRequests>; busy: boolean;
  onRestore: (request: JobUploadRequest) => void; onRecovered: (job: WorkspaceJob) => void; t: TFunction }) {
  const label = (key: string) => t(('boundUpload.' + key) as TranslationKey), selected = state.selected, observation = state.observation;
  return <details className="boundUploadStatus" aria-label={label('title')} open={!!selected || !!state.error || state.records.length > 0 || undefined}>
    <summary>{label('title')}</summary><p>{label('scope')}</p>
    {state.loading && <p role="status">{label('loading')}</p>}
    {state.error && <p role="alert">{label('error.' + state.error)}</p>}
    {state.selectionMissing && <p role="alert">{label('error.changed')}</p>}
    {state.selectionMissing && <button type="button" className="secondaryAction" disabled={busy} onClick={() => state.choose(null)}>{label('new')}</button>}
    {state.records.length > 0 && <>
      <label>{label('selection')}<select disabled={busy || state.reading} value={selected?.request.requestId ?? ''} onChange={event => state.choose(event.target.value || null)}>
        <option value="">{label('new')}</option>{state.records.map(r => <option key={r.request.requestId} value={r.request.requestId}>{r.request.originalFileName} · {r.request.requestId}</option>)}
      </select></label>
    </>}
    {selected && <>
      <p><code>{selected.request.requestId}</code> · {selected.request.source.bytes.toLocaleString()} bytes</p>
      <details><summary>{label('details')}</summary><p>{selected.request.originalFileName}</p><p>{selected.request.title}</p><p>{t('evidenceProfile.label')}: {t(selected.request.evidenceProfile==='dataset'?'evidenceProfile.dataset':'evidenceProfile.full')}</p><code>{selected.request.source.sha256}</code></details>
      <div className="buttonRow"><button type="button" className="secondaryAction" disabled={busy || state.reading} onClick={() => { void state.inspect(); }}>{label('inspect')}</button>
        <button type="button" className="ghostAction" disabled={busy || state.reading} onClick={() => onRestore(selected.request)}>{label('restore')}</button></div>
      <div className="buttonRow"><button type="button" className="ghostAction" disabled={busy} onClick={() => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(selected, null, 2) + '\n'], { type: 'application/json' })), link = document.createElement('a');
        link.href = url; link.download = `sodpub-upload-${selected.request.requestId}.json`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}>{label('export')}</button><button type="button" className="ghostAction" disabled={busy || state.reading} onClick={() => {
        if (window.confirm(label('forgetConfirm'))) void state.forget(selected).catch(() => undefined);
      }}>{label('forget')}</button></div>
      {state.reading && <p role="status">{label('reading')}</p>}
      {observation && <div role="status"><strong>{label('state.' + observation.state)}</strong><p>{label('admission.' + observation.admission)}</p>
        {observation.reason && <p>{label('reason.' + observation.reason)}</p>}
        <p>{label('continuation.' + observation.continuation)}</p>
        {observation.state === 'accepted' && observation.ownerMatches === true && observation.job && <button type="button" className="secondaryAction" disabled={busy} onClick={() => onRecovered(observation.job!)}>{label('open')}</button>}
      </div>}
    </>}
    {!state.loading && !selected && <p>{label('newScope')}</p>}
  </details>;
}
