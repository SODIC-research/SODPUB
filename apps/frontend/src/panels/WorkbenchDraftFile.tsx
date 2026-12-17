import { useEffect, useRef, useState } from 'react';
import { isWorkbenchDraftDownload, WORKBENCH_DRAFT_LIMITS, type WorkbenchDraftData, type WorkbenchDraftDownload, type WorkbenchDraftKind, type WorkbenchDraftObservation } from '../../../../packages/core/src/workbenchDrafts.js';
import type { TFunction, TranslationKey } from '../i18n.js';

/** Files supply unfinished input. Read current server context again before changing the editor. */
export default function WorkbenchDraftFile<T extends WorkbenchDraftData>({ jobId, kind, contextRevision, inputVersion, validate, onRestore, readLatest, onObservation, disabled, onBusyChange, t }: {
  jobId: string; kind: WorkbenchDraftKind; contextRevision: string | undefined; inputVersion: string; validate: (value: unknown) => value is T;
  onRestore: (value: T) => void | boolean; readLatest: () => Promise<WorkbenchDraftObservation>; onObservation: (value: WorkbenchDraftObservation) => void;
  disabled: boolean; onBusyChange: (value: boolean) => void; t: TFunction;
}) {
  const [candidate, setCandidate] = useState<{ name: string; record: WorkbenchDraftDownload } | null>(null);
  const [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false), [notice, setNotice] = useState<TranslationKey | null>(null);
  const alive = useRef(false), sending = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setCandidate(null); setConfirmed(false); setNotice(null); }, [jobId, kind]);
  useEffect(() => { setConfirmed(false); }, [inputVersion, contextRevision]);
  const compatible = Boolean(candidate && contextRevision && candidate.record.contextRevision === contextRevision);
  const choose = async (file: File) => {
    if (disabled || sending.current) return;
    setCandidate(null); setConfirmed(false); setNotice(null);
    if (file.size > WORKBENCH_DRAFT_LIMITS.downloadBytes) { setNotice('serverDraft.fileTooLarge'); return; }
    sending.current = true; setBusy(true); onBusyChange(true);
    try {
      const bytes = await file.arrayBuffer();
      if (bytes.byteLength > WORKBENCH_DRAFT_LIMITS.downloadBytes) throw new Error();
      const record: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!isWorkbenchDraftDownload(record)) throw new Error();
      if (!alive.current) return;
      if (record.jobId !== jobId || record.kind !== kind) { setNotice('serverDraft.fileWrongJob'); return; }
      setCandidate({ name: file.name, record });
    } catch { if (alive.current) setNotice('serverDraft.fileInvalid'); }
    finally { sending.current = false; onBusyChange(false); if (alive.current) setBusy(false); }
  };
  const restore = async () => {
    if (!candidate || !compatible || !confirmed || disabled || sending.current) return;
    const copy = candidate.record;
    sending.current = true; setBusy(true); onBusyChange(true); setNotice(null); setConfirmed(false);
    try {
      const latest = await readLatest();
      if (!alive.current) return;
      onObservation(latest);
      if (!latest.context.available || !latest.context.editable || latest.context.revision !== contextRevision || copy.contextRevision !== latest.context.revision) {
        setNotice('serverDraft.fileContextChanged'); return;
      }
      if (!validate(copy.data) || onRestore(structuredClone(copy.data)) === false) { setNotice('serverDraft.fileInvalid'); return; }
      setCandidate(null); setNotice('serverDraft.fileRestored');
    } catch { if (alive.current) setNotice('serverDraft.fileFailed'); }
    finally { sending.current = false; onBusyChange(false); if (alive.current) setBusy(false); }
  };
  return <details className="workbenchDraftFile"><summary>{t('serverDraft.fileTitle')}</summary>
    <p>{t('serverDraft.fileScope')}</p>
    <label>{t('serverDraft.fileChoose')}<input type="file" accept="application/json,.json" disabled={disabled || busy} onChange={event => {
      const file = event.target.files?.[0]; event.target.value = ''; if (file) void choose(file);
    }} /></label>
    {notice && <p role="status">{t(notice)}</p>}
    {candidate && <><p>{t('serverDraft.fileSelected')}: <b>{candidate.name}</b></p>
      {candidate.record.savedAt && <p>{t('serverDraft.updated')}: <time dateTime={candidate.record.savedAt}>{new Date(candidate.record.savedAt).toLocaleString()}</time></p>}
      {!compatible && <p>{t('serverDraft.fileContextChanged')}</p>}
      <label><input type="checkbox" checked={confirmed} disabled={disabled || busy || !compatible} onChange={event => setConfirmed(event.target.checked)} />{t('serverDraft.fileConfirm')}</label>
      <button type="button" className="primaryAction" disabled={disabled || busy || !compatible || !confirmed} onClick={() => void restore()}>{t('serverDraft.fileRestore')}</button>
      <button type="button" className="ghostAction" disabled={busy} onClick={() => { setCandidate(null); setConfirmed(false); setNotice(null); }}>{t('serverDraft.fileClear')}</button>
    </>}
  </details>;
}
