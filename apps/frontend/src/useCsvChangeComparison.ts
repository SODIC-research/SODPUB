import { useEffect, useRef, useState } from 'react';
import { CSV_CHANGE_LIMITS as limits, isCsvChangeKeys, type CsvChangeReport, type CsvChangeKey } from '../../../packages/core/src/csvChangeProtocol.js';
import { isJobUploadObservation, type JobUploadRequest, type JobUploadObservation } from '../../../packages/core/src/jobUploadProtocol.js';
import { compareSelectedCsv, csvChangeFailure, CsvChangeReadError, type CsvChangeReadFailure } from './csvChangeClient.js';
type KeyDraft = { baseline: number | null; candidate: number | null };
type Stored = { scope: string; baseKey: string; fullKey: string; report: CsvChangeReport; file: { name: string; size: number; lastModified: number };
  admission: null | { jobId: string; requestId: string; requestSha256: string; observedAt: string; scope: 'browser-observed-byte-equal-upload-admission-not-server-lineage' } };
type Phase = { fullKey: string; phase: 'running' | 'ready' | 'failed'; code?: CsvChangeReadFailure; detail?: string };
export function useCsvChangeComparison(apiBase: string, jobId: string | null, file: File | null, delimiter: string, headers: Record<string, string>, scope: string) {
  const identities = useRef(new WeakMap<File, number>()), nextIdentity = useRef(0);
  if (file && !identities.current.has(file)) identities.current.set(file, ++nextIdentity.current);
  const baseKey = JSON.stringify([scope, jobId, file ? identities.current.get(file) : 0, delimiter]), headersKey = JSON.stringify(headers);
  const [draftState, setDraftState] = useState<{ baseKey: string; rows: KeyDraft[] }>({ baseKey, rows: [] });
  const drafts = draftState.baseKey === baseKey ? draftState.rows : [];
  const fullKey = JSON.stringify([baseKey, drafts]), live = useRef(fullKey); live.current = fullKey;
  const access = useRef(scope); access.current = scope;
  const [stored, setStored] = useState<Stored | null>(null), last = useRef<Stored | null>(null);
  const [phase, setPhase] = useState<Phase | null>(null), pending = useRef<AbortController | null>(null), mounted = useRef(false);
  const saved = stored?.scope === scope ? stored : null, headersReport = saved?.baseKey === baseKey ? saved.report : null;
  const selected: CsvChangeKey[] = headersReport ? drafts.flatMap(row => row.baseline === null || row.candidate === null ? [] : [{
    baseline: { index: row.baseline, label: headersReport.baselineColumns[row.baseline]?.label ?? '' }, candidate: { index: row.candidate, label: headersReport.candidateColumns[row.candidate]?.label ?? '' }
  }]) : [];
  const keysValid = selected.length === drafts.length && isCsvChangeKeys(selected);
  const currentPhase = phase?.fullKey === fullKey ? phase : null;
  const currentReport = currentPhase?.phase === 'ready' && saved?.fullKey === fullKey ? saved.report : null;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; pending.current?.abort(); }; }, []);
  useEffect(() => { pending.current?.abort(); pending.current = null; setPhase(null); setDraftState({ baseKey, rows: [] }); }, [baseKey]);
  useEffect(() => { pending.current?.abort(); pending.current = null; setPhase(null); }, [fullKey]);
  useEffect(() => { if (last.current?.scope !== scope) { last.current = null; setStored(null); } }, [scope]);
  const clear = () => { pending.current?.abort(); pending.current = null; setPhase(null); setDraftState({ baseKey, rows: [] }); last.current = null; setStored(null); };
  const cancel = () => { pending.current?.abort(); pending.current = null; setPhase(null); };
  const compare = async () => {
    if (!file || !jobId || pending.current || !keysValid) return;
    const controller = new AbortController(); pending.current = controller; const selectedKey = fullKey;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(limits.transferMs + limits.workerMs)]);
    setPhase({ fullKey, phase: 'running' });
    try {
      const report = await compareSelectedCsv(apiBase, jobId, file, delimiter, selected, JSON.parse(headersKey), signal);
      if (!mounted.current || controller.signal.aborted || live.current !== selectedKey) return;
      const value: Stored = { scope, baseKey, fullKey: selectedKey, report, file: { name: file.name, size: file.size, lastModified: file.lastModified }, admission: null };
      last.current = value; setStored(value); setPhase({ fullKey: selectedKey, phase: 'ready' });
    } catch (error) {
      if (mounted.current && !controller.signal.aborted && live.current === selectedKey) setPhase({ fullKey: selectedKey, phase: 'failed', code: signal.aborted ? 'timeout' : csvChangeFailure(error), detail: error instanceof CsvChangeReadError ? error.detail : '' });
    } finally { if (pending.current === controller) pending.current = null; }
  };
  const noteAccepted = (request: JobUploadRequest, requestSha256: string, admission: JobUploadObservation) => {
    const before = last.current;
    if (!mounted.current || !before || before.scope !== access.current || !isJobUploadObservation(admission) || admission.state !== 'accepted' || admission.ownerMatches !== true
      || admission.requestId !== request.requestId || admission.requestSha256 !== requestSha256 || !admission.job || admission.job.jobId !== request.requestId || !admission.source
      || admission.source.bytes !== request.source.bytes || admission.source.sha256 !== request.source.sha256 || request.delimiter !== before.report.candidate.requestedDelimiter
      || before.report.candidate.source.bytes !== request.source.bytes || before.report.candidate.source.sha256 !== request.source.sha256) return;
    const next: Stored = { ...before, admission: { jobId: admission.job.jobId, requestId: request.requestId, requestSha256, observedAt: admission.observedAt,
      scope: 'browser-observed-byte-equal-upload-admission-not-server-lineage' } }; last.current = next; setStored(next);
  };
  return { saved, currentReport, headersReport, drafts, keysValid, phase: currentPhase?.phase ?? 'idle', error: currentPhase?.code, detail: currentPhase?.detail,
    compare, clear, cancel, noteAccepted, addKey: () => { if (headersReport && drafts.length < limits.keys) setDraftState({ baseKey, rows: [...drafts, { baseline: null, candidate: null }] }); },
    removeKey: (index: number) => setDraftState({ baseKey, rows: drafts.filter((_, i) => i !== index) }),
    updateKey: (index: number, side: 'baseline' | 'candidate', value: number | null) => setDraftState({ baseKey, rows: drafts.map((row, i) => i === index ? { ...row, [side]: value } : row) }) };
}
