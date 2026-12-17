import { useEffect, useRef, useState } from 'react';
import { PORTAL_TARGET_LIMITS as limits, isPortalTargetsObservation, isPortalTargetChange, portalTargetsContent, portalTargetChangeContent, portalProfileContent, portalCatalogContent, portalLegacyId,
  type PortalKind, type PortalTargetsObservation, type PortalTargetChange } from '../../../../packages/core/src/portalTargets.js';
import { ActorInput, useActorState, useAuthenticatedIdentity, useStewardAccess } from '../authentication.js';
import type { TFunction, TranslationKey } from '../i18n.js';
import { readWorkbenchDraftBytes } from './workbenchDraftClient.js';
import { downloadMappingSnapshot } from './downloadMappingSnapshot.js';
const digest = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))).map(v => v.toString(16).padStart(2, '0')).join('');
export default function PortalTargets({ jobBase, headers, refreshKey, disabled, t, onDirtyChange, onBusyChange, onChanged }: {
  jobBase: string; headers: Record<string, string>; refreshKey: string; disabled: boolean; t: TFunction;
  onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void; onChanged: () => void;
}) {
  const principal = useAuthenticatedIdentity(), allowed = useStewardAccess(), [actor, setActor] = useActorState();
  const [kind, setKind] = useState<PortalKind>('ckan'), [profileId, setProfileId] = useState(''), [rationale, setRationale] = useState(''), [confirmed, setConfirmed] = useState(false);
  const [loaded, setLoaded] = useState<{ key: string; value: PortalTargetsObservation } | null>(null), [loading, setLoading] = useState(false), [sending, setSending] = useState(false);
  const [pending, setPending] = useState<PortalTargetChange | null>(null), [pendingInvalid, setPendingInvalid] = useState(false);
  const [notice, setNotice] = useState<{ scope: string; key: TranslationKey; id?: string } | null>(null);
  const scope = JSON.stringify([jobBase, headers, principal?.principalId ?? 'asserted']), key = JSON.stringify([scope, refreshKey]);
  const storageKey = 'sodpub-portal-target-intent-1:' + JSON.stringify([jobBase, principal?.principalId ?? 'asserted']);
  const context = useRef({ scope, key }); context.current = { scope, key };
  const alive = useRef(false), generation = useRef(0), reader = useRef<AbortController | null>(null), request = useRef(false);
  const callbacks = useRef({ onBusyChange, onChanged }); callbacks.current = { onBusyChange, onChanged };
  const report = loaded?.key === key && !disabled && allowed ? loaded.value : null;
  const selected = report?.profiles.find(p => p.id === profileId && p.kind === kind), current = report?.choices[kind];
  const selectionDirty = !!report && !!profileId && (profileId !== (current?.profileId ?? portalLegacyId(kind)) || current !== null && current !== undefined && selected?.configurationSha256 !== current.configurationSha256);
  useEffect(() => { alive.current = true; return () => { alive.current = false; generation.current++; reader.current?.abort(); }; }, []);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey); if (raw === null) { setPending(null); setPendingInvalid(false); return; }
      if (raw.length > 32 * 1024) throw new Error(); const value: unknown = JSON.parse(raw); if (!isPortalTargetChange(value)) throw new Error();
      setPending(value); setPendingInvalid(false);
    } catch { setPending(null); setPendingInvalid(true); }
  }, [storageKey]);
  useEffect(() => { onDirtyChange(Boolean(selectionDirty || rationale || confirmed || pending || pendingInvalid)); return () => onDirtyChange(false); }, [selectionDirty, rationale, confirmed, pending, pendingInvalid, onDirtyChange]);
  useEffect(() => { generation.current++; reader.current?.abort(); setLoaded(null); setLoading(false); setConfirmed(false); }, [key]);
  useEffect(() => { if (disabled || !allowed) { generation.current++; reader.current?.abort(); setLoaded(null); setLoading(false); setConfirmed(false); } }, [disabled, allowed]);
  const setMessage = (message: TranslationKey, id?: string) => setNotice({ scope, key: message, id });
  const checked = async (response: Response, signal: AbortSignal) => {
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, limits.responseBytes, signal)));
    if (!isPortalTargetsObservation(value) || value.jobId !== jobBase.split('/').at(-1) || await digest(portalTargetsContent(value)) !== value.revision
      || await digest(portalCatalogContent(value.profiles)) !== value.catalogRevision) throw new Error('portalTargets.failed');
    for (const p of value.profiles) if (await digest(portalProfileContent(p)) !== p.configurationSha256) throw new Error('portalTargets.failed');
    return value;
  };
  const load = async () => {
    if (disabled || !allowed || loading || request.current) return;
    const id = ++generation.current, controller = new AbortController(); reader.current?.abort(); reader.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]);
    setLoading(true); setLoaded(null); setConfirmed(false); setNotice(null);
    try {
      const response = await fetch(jobBase + '/portal-targets', { headers, cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) { await response.body?.cancel().catch(() => undefined); throw new Error([401, 403].includes(response.status) ? 'portalTargets.denied' : 'portalTargets.failed'); }
      const value = await checked(response, signal); signal.throwIfAborted();
      if (alive.current && generation.current === id && context.current.key === key) { setLoaded({ key, value }); setProfileId(value.choices[kind]?.profileId ?? portalLegacyId(kind)); }
    } catch (failure) {
      if (alive.current && generation.current === id && context.current.key === key) setMessage(signal.aborted ? 'portalTargets.cancelled' : failure instanceof Error && failure.message === 'portalTargets.denied' ? 'portalTargets.denied' : 'portalTargets.failed');
    } finally { if (alive.current && generation.current === id) setLoading(false); }
  };
  const send = async (body: PortalTargetChange) => {
    if (request.current || disabled || !allowed) return;
    request.current = true; setSending(true); setNotice(null); callbacks.current.onBusyChange(true);
    let retained = false;
    try {
      const requestSha256 = await digest(portalTargetChangeContent(body));
      sessionStorage.setItem(storageKey, JSON.stringify(body)); retained = true;
      if (alive.current && context.current.scope === scope) setPending(body);
      const signal = AbortSignal.timeout(120_000), response = await fetch(jobBase + '/portal-targets', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        cache: 'no-store', redirect: 'error', signal, body: JSON.stringify(body) });
      if (!response.ok) {
        const failure = await (async () => { try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readWorkbenchDraftBytes(response, 4096, signal, true))); } catch { return null; } })();
        if ([400, 409, 413].includes(response.status)) { sessionStorage.removeItem(storageKey); if (alive.current && context.current.scope === scope) setPending(null); }
        throw new Error([401, 403].includes(response.status) ? 'portalTargets.denied' : failure?.error === 'portal-target-inspection-required' ? 'portalTargets.inspectionRequired'
          : failure?.error === 'portal-target-operation-pending' ? 'portalTargets.operationPending' : response.status === 409 ? 'portalTargets.conflict' : 'portalTargets.unknown');
      }
      const value = await checked(response, signal), result = value.result;
      if (!result || result.changeId !== body.changeId || result.requestSha256 !== requestSha256 || !result.reused && (value.choices[body.kind]?.profileId !== body.profileId
        || value.choices[body.kind]?.configurationSha256 !== body.configurationSha256 || value.recent[0]?.changeId !== body.changeId)) throw new Error('portalTargets.unknown');
      sessionStorage.removeItem(storageKey);
      if (alive.current && context.current.scope === scope) { setPending(null); setRationale(''); setConfirmed(false); setMessage(result.auditRecorded === false ? 'portalTargets.savedAuditMissing' : result.reused ? 'portalTargets.reconciled' : 'portalTargets.saved', body.changeId); }
    } catch (failure) {
      if (alive.current && context.current.scope === scope) setMessage(!retained ? 'portalTargets.storageFailed' : failure instanceof Error && ['portalTargets.denied', 'portalTargets.inspectionRequired', 'portalTargets.operationPending', 'portalTargets.conflict'].includes(failure.message) ? failure.message as TranslationKey : 'portalTargets.unknown', body.changeId);
    } finally {
      request.current = false; callbacks.current.onBusyChange(false);
      if (alive.current && context.current.scope === scope) { setSending(false); setConfirmed(false); setLoaded(null); callbacks.current.onChanged(); }
    }
  };
  const label = (suffix: string) => t(('portalTargets.' + suffix) as TranslationKey);
  return <article className="insightCard publicationEditor portalTargets" aria-labelledby="portal-targets-title">
    <h3 id="portal-targets-title">{label('title')}</h3><p>{label('scope')}</p><p className="muted">{label('monitorScope')}</p>
    <div className="portalTargetsActions"><button type="button" className="secondaryAction" disabled={disabled || !allowed || loading || sending} onClick={() => { void load(); }}>{label('load')}</button>
      <button type="button" className="ghostAction" disabled={sending} onClick={() => { setRationale(''); setConfirmed(false); setProfileId(report?.choices[kind]?.profileId ?? portalLegacyId(kind)); }}>{label('dismiss')}</button>
      {loading && <button type="button" className="ghostAction" onClick={() => { generation.current++; reader.current?.abort(); setLoading(false); setMessage('portalTargets.cancelled'); }}>{label('cancel')}</button>}
      {report && <button type="button" className="ghostAction" disabled={sending} onClick={() => { try { downloadMappingSnapshot(report, `sodpub-portal-targets-${report.jobId}.json`); } catch { setMessage('portalTargets.failed'); } }}>{label('download')}</button>}
    </div>
    {!allowed && <p>{label('denied')}</p>}{loading && <p role="status">{label('loading')}</p>}
    {notice?.scope === scope && <p role="status">{t(notice.key)}{notice.id && <><br /><code>{notice.id}</code></>}</p>}
    {(pending || pendingInvalid) && <section className="portalTargetPending"><p role="alert">{label(pendingInvalid ? 'pendingInvalid' : 'pending')}</p>
      {pending && <><code>{pending.changeId}</code><p>{pending.kind} · {pending.profileId}</p><p>{pending.actor} · {pending.rationale}</p>
        <button type="button" className="secondaryAction" disabled={disabled || !allowed || sending} onClick={() => { if (window.confirm(label('reconcileConfirm'))) void send(pending); }}>{label('reconcile')}</button>
        <button type="button" className="ghostAction" disabled={sending} onClick={() => { try { downloadMappingSnapshot(pending, `sodpub-portal-target-intent-${pending.changeId}.json`); } catch { setMessage('portalTargets.failed'); } }}>{label('rescue')}</button></>}
      <button type="button" className="ghostAction" disabled={sending} onClick={() => { if (window.confirm(label('forgetConfirm'))) { try { sessionStorage.removeItem(storageKey); setPending(null); setPendingInvalid(false); } catch { setMessage('portalTargets.storageFailed'); } } }}>{label('forget')}</button>
    </section>}
    {report && <>
      <p className="muted">{label('observed')}: <time dateTime={report.observedAt}>{new Date(report.observedAt).toLocaleString()}</time></p>
      <div className="portalTargetCards">{(['ckan', 'piveau'] as const).map(target => {
        const choice = report.choices[target], item = report.profiles.find(p => p.id === (choice?.profileId ?? portalLegacyId(target)) && p.kind === target);
        const stale = !!choice && (!item?.complete || item.configurationSha256 !== choice.configurationSha256);
        return <section key={target}><h4>{target === 'ckan' ? 'CKAN' : 'piveau'}</h4><p>{item?.label ?? choice?.profileId ?? '—'}</p>
          <p>{label(stale ? 'stale' : choice ? 'bound' : 'implicit')}</p><code>{item?.target ?? label('unconfigured')}</code>
          <p>{target === 'ckan' ? label('organization') : label('catalogue')}: {item?.ownerOrg ?? item?.catalogue ?? '—'}</p></section>;
      })}</div>
      {!pending && !pendingInvalid && <fieldset disabled={disabled || !allowed || sending}>
        <label>{label('kind')}<select value={kind} onChange={event => { const next = event.target.value as PortalKind; setKind(next); setProfileId(report.choices[next]?.profileId ?? portalLegacyId(next)); setConfirmed(false); }}><option value="ckan">CKAN</option><option value="piveau">piveau</option></select></label>
        <label>{label('profile')}<select value={profileId} onChange={event => { setProfileId(event.target.value); setConfirmed(false); }}>
          {!report.profiles.some(p => p.id === profileId && p.kind === kind) && <option value={profileId} disabled>{profileId} · {label('unavailable')}</option>}
          {report.profiles.filter(p => p.kind === kind).map(p => <option key={p.id} value={p.id} disabled={!p.complete}>{p.label} · {p.id}{p.complete ? '' : ' · ' + label('unavailable')}</option>)}</select></label>
        {selected && <><p><strong>{selected.label}</strong> · <code>{selected.target ?? '—'}</code></p><p>{label(selected.keyConfigured ? 'keyConfigured' : 'keyMissing')}</p>
          <details><summary>{label('configDetails')}</summary><code>{selected.configurationSha256}</code>
            {selected.licenseMappings.length > 0 && <ul>{selected.licenseMappings.map(m => <li key={m.uri}><code>{m.uri}</code> → <code>{m.id}</code></li>)}</ul>}
            {selected.downloadOrigins.length > 0 && <ul>{selected.downloadOrigins.map(origin => <li key={origin}><code>{origin}</code></li>)}</ul>}
          </details></>}
        <label>{label('actor')}<ActorInput value={actor} maxLength={200} onChange={event => { setActor(event.target.value); setConfirmed(false); }} /></label>
        <label>{label('rationale')}<textarea value={rationale} maxLength={2000} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
        <label className="workflowConfirmation"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />{label('confirm')}</label>
        <button type="button" className="primaryAction" disabled={!selected?.complete || !actor.trim() || !rationale.trim() || !confirmed || report.changes >= limits.changes} onClick={() => {
          if (selected) void send({ changeId: crypto.randomUUID(), expectedRevision: report.selectionRevision, catalogRevision: report.catalogRevision, kind, profileId,
            configurationSha256: selected.configurationSha256, actor: actor.trim(), rationale: rationale.trim(), confirmed: true });
        }}>{label('save')}</button>
      </fieldset>}
      <details><summary>{label('history')} ({report.changes}/{limits.changes})</summary><p>{label('historyScope')}</p>
        <ol>{report.recent.map(c => <li key={c.changeId}><time dateTime={c.at}>{new Date(c.at).toLocaleString()}</time> · {c.kind} · <code>{c.profileId}</code><p>{c.label} · <code>{c.target ?? '—'}</code></p><p>{c.actor}: {c.rationale}</p><code>{c.changeId}</code></li>)}</ol>
        <p>{label('limits')}</p><code>{report.selectionRevision}</code>
      </details>
    </>}
  </article>;
}
