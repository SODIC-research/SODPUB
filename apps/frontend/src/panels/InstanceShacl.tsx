import { useEffect, useRef, useState } from 'react';
import { ActorInput, useActorState, useAuthenticatedIdentity } from '../authentication.js';
import type { TFunction } from '../i18n.js';
import type { readInstanceShaclState, inspectInstanceShaclAssessment, previewInstanceShaclProfile } from '../../../../services/api/src/instanceShacl.js';
import { INSTANCE_SHACL_VERSION, INSTANCE_SHACL_LIMITS as limits, isInstanceShaclResult } from '../../../../packages/core/src/instanceShaclProtocol.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { digestArchivalBytes, saveArchivalBytes } from './archivalDownload.js';
import { useModelingDraftActivity } from './useModelingDraftActivity.js';

type State = Awaited<ReturnType<typeof readInstanceShaclState>>;
type Detail = Awaited<ReturnType<typeof inspectInstanceShaclAssessment>>;
type Profile = ReturnType<typeof previewInstanceShaclProfile>;
const sha = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
export default function InstanceShacl({ jobBase, headers, disabled, onBusyChange, onDirtyChange, onChanged, t }: {
  jobBase: string; headers: Record<string, string>; disabled: boolean; t: TFunction; onBusyChange: (busy: boolean) => void; onDirtyChange: (dirty: boolean) => void; onChanged: () => void;
}) {
  const principal = useAuthenticatedIdentity(), canWrite = !principal || principal.roles.some(role => ['admin', 'data-steward'].includes(role));
  const scope = JSON.stringify([jobBase, headers]), live = useRef(scope); live.current = scope;
  const [data, setData] = useState<State | null>(null), [detail, setDetail] = useState<Detail | null>(null), [mode, setMode] = useState<'assess' | 'import'>('assess');
  const [turtle, setTurtle] = useState(''), [baseIRI, setBaseIRI] = useState(''), [name, setName] = useState(''), [profilePreview, setProfilePreview] = useState<Profile | null>(null);
  const [profileId, setProfileId] = useState(''), [revision, setRevision] = useState(''), [actor, setActor, actorDirty] = useActorState(), [rationale, setRationale] = useState('');
  const [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false), [reading, setReading] = useState(false), [saved, setSaved] = useState(false);
  const [error, setError] = useState(false), [unclear, setUnclear] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null), sending = useRef(false), fileSequence = useRef(0), alive = useRef(true), activity = useModelingDraftActivity(onBusyChange);
  const dirty = busy || reading || !saved && Boolean(turtle || baseIRI || name || profileId || revision || actorDirty || rationale || confirmed || unclear);
  useEffect(() => { alive.current = true; return () => { alive.current = false; request.current?.abort(); fileSequence.current++; }; }, []);
  useEffect(() => { activity.onRequestChange(busy); activity.onTemplateChange(reading); }, [busy, reading, activity.onRequestChange, activity.onTemplateChange]);
  useEffect(() => { onDirtyChange(dirty); const leave = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload', leave);
    return () => { onDirtyChange(false); window.removeEventListener('beforeunload', leave); }; }, [dirty, onDirtyChange]);
  const clear = () => { fileSequence.current++; setTurtle(''); setBaseIRI(''); setName(''); setProfilePreview(null); setProfileId(''); setRevision(''); setActor(''); setRationale(''); setConfirmed(false); setSaved(false); setError(false); setErrorDetail(null); setUnclear(null); };
  useEffect(() => { request.current?.abort(); request.current = null; sending.current = false; clear(); setData(null); setDetail(null); setBusy(false); setReading(false); return () => request.current?.abort(); }, [scope]);
  const changed = () => { setConfirmed(false); setSaved(false); setError(false); setErrorDetail(null); };
  const perform = async (path: string, body: object | null, accept: (value: any) => (() => void) | Promise<() => void>) => {
    if (disabled || sending.current || reading || body && !canWrite) return;
    const controller = new AbortController(), sourceScope = scope; request.current = controller; sending.current = true; setBusy(true); setError(false); setErrorDetail(null);
    let inputDetail: string | null = null;
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180000)]);
      const response = await fetch(jobBase + '/instance-shacl' + path, { method: body ? 'POST' : 'GET', headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined, signal, cache: 'no-store', redirect: 'error' });
      const bytes = await readWorkbenchDraftBytes(response, 2 * limits.jsonBytes, signal, true);
      const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!response.ok) {
        if (path.startsWith('/profiles/') && value?.error === 'instance-shacl-profile-input' && typeof value.detail === 'string' && value.detail.length <= 300) inputDetail = value.detail;
        throw new Error();
      }
      const apply = await accept(value);
      if (alive.current && !signal.aborted && live.current === sourceScope) apply();
    } catch { if (alive.current && !controller.signal.aborted && live.current === sourceScope) { setError(true); setErrorDetail(inputDetail); if (body && 'attemptId' in body) setUnclear(String(body.attemptId)); } }
    finally { if (request.current === controller) { request.current = null; sending.current = false; if (alive.current) setBusy(false); } }
  };
  const load = () => void perform('', null, value => {
    if (value?.schemaVersion !== INSTANCE_SHACL_VERSION || !Array.isArray(value.profiles) || !Array.isArray(value.exports) || !Array.isArray(value.assessments)
      || value.profiles.length > limits.profiles || value.exports.length > 20 || value.assessments.length > limits.attempts) throw new Error();
    return () => { setData(value); if (unclear && value.assessments.some((a: any) => a.attemptId === unclear && ['completed', 'failed'].includes(a.status))) setUnclear(null); };
  });
  const acceptDetail = (value: any, expectedId: string, acknowledge = false) => {
    if (value?.schemaVersion !== INSTANCE_SHACL_VERSION || value.attemptId !== expectedId || !sha(value.receiptSha256) || !['started', 'completed', 'failed'].includes(value.status)
      || value.request?.attemptId !== expectedId || !Array.isArray(value.files) || value.status === 'completed' && !isInstanceShaclResult(value.summary)) throw new Error();
    return () => { setDetail(value); setConfirmed(false); setUnclear(value.status === 'started' ? expectedId : null); if (acknowledge) setSaved(true); };
  };
  const profile = data?.profiles.find(p => p.profileId === profileId && p.status === 'available');
  const graph = data?.exports.find(e => e.revision === revision);
  const run = (replay = false) => {
    if (!confirmed || !actor.trim() || !rationale.trim() || unclear || !replay && (!graph || !profile || profile.status !== 'available') || replay && detail?.status !== 'completed') return;
    const attemptId = crypto.randomUUID();
    const body = { attemptId, actor: actor.trim(), rationale: rationale.trim(), confirmed: true,
      ...(replay ? { sourceAttemptId: detail!.attemptId, sourceReceiptSha256: detail!.receiptSha256 } : { profileId, profileRecordSha256: profile!.status === 'available' ? profile!.recordSha256 : '',
        revision, turtleSha256: graph!.turtleSha256, evidenceSha256: graph!.evidenceSha256 }) };
    setDetail(null);
    void perform(replay ? '/assessments/replay' : '/assessments', body, value => { const apply = acceptDetail(value, attemptId, true); return () => { apply(); onChanged(); setData(null); }; });
  };
  const file = async (selected?: File) => {
    const sequence = ++fileSequence.current; setProfilePreview(null); setTurtle(''); setReading(false); changed(); if (!selected) return;
    setReading(true); try { if (!selected.size || selected.size > limits.shapesBytes) throw new Error(); const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await selected.arrayBuffer());
      if (alive.current && sequence === fileSequence.current) { setTurtle(text); setName(selected.name.slice(0, 200)); } }
    catch { if (sequence === fileSequence.current) setError(true); } finally { if (alive.current && sequence === fileSequence.current) setReading(false); }
  };
  const profileAction = (save: boolean) => {
    if (!turtle || !baseIRI || save && (!profilePreview || !name.trim() || !actor.trim() || !confirmed)) return;
    void perform('/profiles/' + (save ? 'import' : 'preview'), { turtle, baseIRI, ...(save ? { profileId: profilePreview!.profileId, name: name.trim(), actor: actor.trim(), confirmed: true } : {}) }, async value => {
    const shown = save ? value?.inspection : value, sourceSha256 = await digestArchivalBytes(new TextEncoder().encode(turtle)), normalizedBase = new URL(baseIRI).href;
    if (shown?.schemaVersion !== INSTANCE_SHACL_VERSION || shown.sourceSha256 !== sourceSha256 || shown.baseIRI !== normalizedBase
      || shown.profileId !== await digestArchivalBytes(new TextEncoder().encode(JSON.stringify([INSTANCE_SHACL_VERSION, sourceSha256, normalizedBase])))) throw new Error();
    return () => { setProfilePreview(shown); setConfirmed(false); if (save) { setSaved(true); setData(null); onChanged(); } };
    });
  };
  const download = async (artifact: NonNullable<Detail>['files'][number]) => {
    if (!detail || sending.current || disabled || reading) return;
    const controller = new AbortController(), sourceScope = scope; request.current = controller; sending.current = true; setBusy(true); setError(false);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180000)]), response = await fetch(`${jobBase}/instance-shacl/assessments/${detail.attemptId}/${artifact.file}?receiptSha256=${detail.receiptSha256}`, { headers, signal, cache: 'no-store', redirect: 'error' });
      if (!sha(artifact.sha256) || !Number.isSafeInteger(artifact.bytes) || artifact.bytes > limits.attemptBytes || response.headers.get('X-SODPUB-SHA256') !== artifact.sha256 || response.headers.get('Content-Length') !== String(artifact.bytes)) { await response.body?.cancel(); throw new Error(); }
      const bytes = await readWorkbenchDraftBytes(response, artifact.bytes, signal);
      if (bytes.length !== artifact.bytes || await digestArchivalBytes(bytes) !== artifact.sha256) throw new Error();
      if (alive.current && !signal.aborted && live.current === sourceScope) saveArchivalBytes(bytes, `sodpub-shacl-${detail.attemptId}-${artifact.file}`, artifact.file.endsWith('.ttl') ? 'text/turtle' : 'application/json');
    } catch { if (alive.current && !controller.signal.aborted && live.current === sourceScope) setError(true); }
    finally { if (request.current === controller) { request.current = null; sending.current = false; if (alive.current) setBusy(false); } }
  };
  return <article className="insightCard publicationEditor" aria-label={t('instanceShacl.heading')}>
    <h3>{t('instanceShacl.heading')}</h3><p>{t('instanceShacl.scope')}</p><p className="muted">{t('instanceShacl.limits')}</p>
    <button type="button" className="secondaryAction" disabled={disabled || busy || reading} onClick={load}>{t('instanceShacl.load')}</button>
    {dirty && <button type="button" className="ghostAction" disabled={busy || reading} onClick={() => { if (window.confirm(t('instanceShacl.discard'))) clear(); }}>{t('ontology.discard')}</button>}
    <button type="button" className="secondaryAction" disabled={disabled || busy || reading || !canWrite} onClick={() => { if (dirty && !window.confirm(t('instanceShacl.discard'))) return; clear(); setMode(mode === 'import' ? 'assess' : 'import'); }}>{t(mode === 'import' ? 'instanceShacl.assessMode' : 'instanceShacl.importMode')}</button>
    <fieldset disabled={disabled || busy || reading || !canWrite}>
      {mode === 'import' ? <>
        <label>{t('instanceShacl.file')}<input type="file" accept=".ttl,text/turtle" onChange={e => void file(e.target.files?.[0])} /></label>
        <label>{t('ontology.base')}<input type="url" value={baseIRI} onChange={e => { setBaseIRI(e.target.value); setProfilePreview(null); changed(); }} /></label>
        <label>{t('instanceShacl.profileName')}<input maxLength={200} value={name} onChange={e => { setName(e.target.value); changed(); }} /></label>
        <button type="button" className="secondaryAction" disabled={!turtle || !baseIRI} onClick={() => profileAction(false)}>{t('instanceShacl.preview')}</button>
        {profilePreview && <p>{t('instanceShacl.profileCounts')}: {profilePreview.shapeNodes} / {profilePreview.constraints} · SHA-256: <code>{profilePreview.sourceSha256}</code></p>}
      </> : <>
        <label>{t('instanceShacl.profile')}<select value={profileId} onChange={e => { setProfileId(e.target.value); changed(); }}><option value="">—</option>{data?.profiles.map(p => p.status === 'available' && <option key={p.profileId} value={p.profileId}>{p.name}</option>)}</select></label>
        <label>{t('instanceShacl.graph')}<select value={revision} onChange={e => { setRevision(e.target.value); changed(); }}><option value="">—</option>{data?.exports.map(e => <option key={e.revision} value={e.revision}>{e.timestamp} · {e.triples} · {e.revision}</option>)}</select></label>
        {!data && <p>{t('instanceShacl.loadFirst')}</p>}
        {profile?.status === 'available' && graph && <details><summary>{t('instanceShacl.binding')}</summary><p>{t('instanceShacl.profile')}: <code>{profile.profileId}</code></p><p>RDF SHA-256: <code>{graph.turtleSha256}</code></p><p>{graph.triples} · {graph.bytes} bytes</p></details>}
        <label>{t('instanceShacl.rationale')}<textarea maxLength={2000} value={rationale} onChange={e => { setRationale(e.target.value); changed(); }} /></label>
      </>}
      <label>{t('ontology.actor')}<ActorInput maxLength={200} value={actor} onChange={e => { setActor(e.target.value); changed(); }} /></label>
      <label><input type="checkbox" checked={confirmed} onChange={e => { setConfirmed(e.target.checked); setSaved(false); }} />{t('instanceShacl.confirm')}</label>
      {mode === 'import' ? <button type="button" disabled={!profilePreview || !name.trim() || !actor.trim() || !confirmed} onClick={() => profileAction(true)}>{t('instanceShacl.save')}</button>
        : <button type="button" disabled={!profile || !graph || !actor.trim() || !rationale.trim() || !confirmed || !!unclear} onClick={() => run()}>{t('instanceShacl.run')}</button>}
    </fieldset>
    {busy && <p role="status">{t('instanceShacl.busy')}</p>}{error && <p role="alert">{t('instanceShacl.error')}{errorDetail && <> {t('instanceShacl.inputError')}: <code>{errorDetail}</code></>}</p>}{unclear && <p role="alert">{t('instanceShacl.unclear')} <code>{unclear}</code></p>}
    {data && <><p>{t('instanceShacl.inventory')}: {data.profiles.length} / {data.exports.length} / {data.assessments.length}</p>
      {data.profiles.filter(p => p.status === 'damaged').map(p => <p role="alert" key={p.profileId}>{t('instanceShacl.status.damaged')}: <code>{p.profileId}</code></p>)}
      <details><summary>{t('instanceShacl.history')} ({data.assessments.length})</summary>{data.assessments.map(a => <p key={a.attemptId}><code>{a.attemptId}</code> · {t(`instanceShacl.status.${a.status}`)}
      {a.status !== 'damaged' && a.summary && <> · {t(`instanceShacl.outcome.${a.summary.outcome}`)}</>}
      {a.status !== 'damaged' && <button type="button" className="secondaryAction" disabled={disabled || busy || reading} onClick={() => void perform('/assessments/' + a.attemptId, null, value => acceptDetail(value, a.attemptId))}>{t('instanceShacl.inspect')}</button>}</p>)}</details>
    </>}
    {detail && <section aria-label={t('instanceShacl.result')}>
      <h4>{t('instanceShacl.result')}</h4><p><code>{detail.attemptId}</code> · {t(`instanceShacl.status.${detail.status}`)}</p>
      <details><summary>{t('instanceShacl.binding')}</summary><p>{t('instanceShacl.profile')}: <code>{detail.request.source.profileId}</code></p><p>{t('instanceShacl.graph')}: <code>{detail.request.source.revision}</code></p><p>RDF SHA-256: <code>{detail.request.source.turtleSha256}</code></p><p>SHACL SHA-256: <code>{detail.request.source.shapesSha256}</code></p></details>
      {detail.status === 'started' && <p>{t('instanceShacl.started')}</p>}
      {detail.status === 'failed' && <p role="alert">{t('instanceShacl.failed')} <code>{detail.error}</code></p>}
      {detail.summary && <><p role={detail.summary.outcome === 'conforming' ? 'status' : 'alert'}>{t(`instanceShacl.outcome.${detail.summary.outcome}`)}</p>
        <p>{t('instanceShacl.coverage')}: {detail.summary.coverage.activeTargetShapes} / {detail.summary.coverage.distinctFocusNodes} / {detail.summary.coverage.focusNodesInData}</p>
        <p>{t('instanceShacl.results')}: {detail.summary.resultCount} · {detail.summary.engine.name} {detail.summary.engine.version}</p>
        {detail.summary.previewTruncated && <p>{t('instanceShacl.previewLimit')}</p>}
        <ol>{detail.summary.results.map((r, i) => <li key={i}><code>{r.severity?.value}</code><p><code>{r.focusNode?.value}</code> · <code>{r.path?.value}</code></p><p>{r.messages.join(' / ')}</p><p><code>{r.value?.value}</code> · <code>{r.value?.datatype}</code></p><p><code>{r.component?.value}</code> · <code>{r.shape?.value}</code></p></li>)}</ol>
      </>}
      {detail.comparison && <p>{t('instanceShacl.comparison')}: {String(detail.comparison.summaryEqual)} / {String(detail.comparison.reportBytesEqual)} / {String(detail.comparison.softwareEqual)}</p>}
      <p className="muted">{t('instanceShacl.retainedOnly')}</p>
      {detail.files.map(f => <button type="button" className="secondaryAction" key={f.file} disabled={disabled || busy || reading} onClick={() => void download(f)}>{f.file}</button>)}
      {mode === 'assess' && detail.status === 'completed' && <><p>{t('instanceShacl.replayScope')}</p><button type="button" className="secondaryAction" disabled={disabled || busy || reading || !confirmed || !actor.trim() || !rationale.trim() || !!unclear || !canWrite} onClick={() => run(true)}>{t('instanceShacl.replay')}</button></>}
    </section>}
  </article>;
}
