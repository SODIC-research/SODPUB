import { ActorInput, useActorState, useAuthenticatedIdentity } from "../authentication.js";
import { useEffect, useRef, useState } from "react";
import { ARCHIVAL_RELEASE_LIMITS, type ArchivalRelease, type ArchivalReleaseHistory, type ArchivalReleasePreview, type ArchivalReleaseSummary } from "../../../../packages/core/src/archivalRelease.js";
import type { TFunction, TranslationKey } from "../i18n.js";
import { digestArchivalBytes, downloadArchivalVersion, saveArchivalBytes,downloadArchivalCase } from "./archivalDownload.js";
import {ARCHIVAL_CASE_LIMITS} from '../../../../packages/core/src/archivalCase.js';
import { enqueueLocalOperation } from './localOperationsClient.js';

type Attempt = { releaseId: string; revision: string; actor: string; rationale: string; confirmed: true };
type Props = { jobBase: string; headers: Record<string, string>; revision: string; dirty: boolean; busy: boolean; canCreate: boolean; t: TFunction;
  onDirtyChange: (value: boolean) => void; onBusyChange: (value: boolean) => void; onChanged: () => void };
const digest = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const uuid = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const reasons: Record<string, TranslationKey> = { "csv-review-required": "archive.block.csv", "metadata-official-validation-required": "archive.block.metadata",
  "current-role-approvals-required": "archive.block.approval", "dictionary-review-required": "archive.block.dictionary", "package-refresh-required": "archive.block.package",
  "fresh-package-validation-failed": "archive.block.validation", "archive-retention-limit": "archive.block.limit", "archive-history-damaged": "archive.damaged" };
function readAttempt(key: string): Attempt | null {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null") as Attempt | null;
    return value && uuid(value.releaseId) && digest(value.revision) && value.confirmed === true && typeof value.actor === "string" && value.actor.length <= 200
      && typeof value.rationale === "string" && value.rationale.length <= 2000 ? value : null;
  } catch { return null; }
}
function validSummary(value: ArchivalReleaseSummary) {
  return value && uuid(value.releaseId) && digest(value.receiptSha256) && digest(value.archive?.sha256) && Number.isSafeInteger(value.archive.bytes) && value.archive.bytes >= 0
    && value.archive.bytes <= ARCHIVAL_RELEASE_LIMITS.archiveBytes && typeof value.actor === "string" && typeof value.createdAt === "string";
}

export default function ArchivalReleasePanel({ jobBase, headers, revision, dirty, busy, canCreate, t, onDirtyChange, onBusyChange, onChanged }: Props) {
  const principal = useAuthenticatedIdentity();
  const key = "sodpub-archival-attempt:" + jobBase + (principal ? ":" + principal.principalId : "");
  const [attempt, setAttempt] = useState<Attempt | null>(() => readAttempt(key));
  const [actor, setActor, actorDirty] = useActorState(), [rationale, setRationale] = useState(""), [confirmed, setConfirmed] = useState(false);
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<ArchivalReleaseHistory | null>(null), [preview, setPreview] = useState<{ context: string; value: ArchivalReleasePreview } | null>(null);
  const [notice, setNotice] = useState<TranslationKey | null>(null), [working, setWorking] = useState(false);
  const [checked, setChecked] = useState<{ record: ArchivalRelease; receiptSha256: string } | null>(null);
  const [errorCode, setErrorCode] = useState("");
  const alive = useRef(false), pending = useRef(false);
  const context = JSON.stringify([jobBase, headers, revision]);
  const caseRequest=useRef<AbortController|null>(null),currentContext=useRef(context);currentContext.current=context;
  useEffect(()=>()=>{caseRequest.current?.abort();caseRequest.current=null;},[context]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { onDirtyChange(Boolean(actorDirty || rationale || confirmed)); return () => onDirtyChange(false); }, [actorDirty, rationale, confirmed, onDirtyChange]);
  useEffect(() => setConfirmed(false), [context, dirty]);
  const current = !dirty && preview?.context === context ? preview.value : null;
  const locked = busy || working;
  const loadHistory = async () => {
    const response = await fetch(jobBase + "/releases", { headers, cache: "no-store", signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error();
    const value = await response.json() as ArchivalReleaseHistory;
    if (value.schemaVersion !== "sodpub-archival-history-1" || value.jobId !== jobBase.split("/").at(-1) || !Array.isArray(value.releases) || !value.releases.every(validSummary)
      || !Array.isArray(value.unfinished) || !value.unfinished.every(item => uuid(item.releaseId) && ["incomplete", "commit-pending"].includes(item.state)) || !Array.isArray(value.issues)) throw new Error();
    if (alive.current) setHistory(value);
  };
  const runRead = async (operation: () => Promise<void>) => {
    if (pending.current || busy) return;
    const expectedContext=context;
    pending.current = true; setWorking(true); setNotice(null); setErrorCode("");
    try { await operation(); } catch { if (alive.current && currentContext.current===expectedContext) { setNotice("archive.error"); setChecked(null); } }
    finally { pending.current = false; if (alive.current) setWorking(false); }
  };
  useEffect(() => { if (open && !busy && !pending.current) void runRead(loadHistory); }, [open, context, busy]);
  const inspect = async () => {
    if (dirty) return;
    setPreview(null); setConfirmed(false);
    const response = await fetch(jobBase + "/releases/preview", { headers, cache: "no-store", signal: AbortSignal.timeout(180_000) });
    if (!response.ok) throw new Error();
    const value = await response.json() as ArchivalReleasePreview;
    if (value.schemaVersion !== "sodpub-archival-preview-1" || value.jobId !== jobBase.split('/').at(-1) || !Number.isFinite(Date.parse(value.observedAt))
      || !Number.isSafeInteger(value.fileCount) || value.fileCount < 0 || value.fileCount > ARCHIVAL_RELEASE_LIMITS.files
      || !Number.isSafeInteger(value.sourceBytes) || value.sourceBytes < 0 || value.sourceBytes > ARCHIVAL_RELEASE_LIMITS.sourceBytes
      || typeof value.ready !== "boolean" || !Array.isArray(value.blockingReasons)
      || !value.blockingReasons.every(item => typeof item === "string") || !(value.revision === null || digest(value.revision)) || (value.ready && (!digest(value.revision) || value.blockingReasons.length))) throw new Error();
    if (alive.current) setPreview({ context, value });
  };
  // Only requests retained by the earlier synchronous UI use this compatibility path.
  const sendLegacy = async (request: Attempt) => {
    if (pending.current || busy || dirty || !canCreate) return;
    pending.current = true; setWorking(true); onBusyChange(true); setNotice(null); setErrorCode("");
    try {
      const response = await fetch(jobBase + "/releases", { method: "POST", headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(request), signal: AbortSignal.timeout(300_000) });
      const body = await response.json().catch(() => null);
      if (!response.ok || !validSummary(body?.release) || body.release.releaseId !== request.releaseId || body.release.sourceRevision !== request.revision) {
        if (alive.current) { setNotice("archive.uncertain"); setErrorCode(typeof body?.error === "string" ? body.error : ""); }
      } else {
        try { localStorage.removeItem(key); } catch { /* History still contains the committed version. */ }
        if (alive.current) { setAttempt(null); setRationale(""); setNotice("archive.created"); setPreview(null); onChanged(); }
      }
      if (alive.current) await loadHistory().catch(() => undefined);
    } catch { if (alive.current) setNotice("archive.uncertain"); }
    finally { pending.current = false; onBusyChange(false); if (alive.current) { setWorking(false); setConfirmed(false); } }
  };
  const create = async () => {
    if (!current?.ready || !current.revision || !confirmed || !actor.trim() || !rationale.trim() || attempt || dirty || !canCreate || locked || pending.current) return;
    pending.current = true; setWorking(true); onBusyChange(true); setNotice(null); setErrorCode('');
    try {
      await enqueueLocalOperation(jobBase, headers, { kind: 'archive-create', actor, rationale, expectedArchivalRevision: current.revision }, principal?.principalId);
      if (alive.current) { setActor(''); setRationale(''); setPreview(null); setNotice('operations.accepted'); }
    } catch (failure) {
      if (alive.current) setNotice(failure instanceof Error && ['operations.conflict', 'operations.pendingExists', 'operations.notReady'].includes(failure.message) ? failure.message as TranslationKey : 'operations.failed');
    } finally {
      pending.current = false; onBusyChange(false);
      if (alive.current) { setWorking(false); setConfirmed(false); onChanged(); }
    }
  };
  const verify = async (release: ArchivalReleaseSummary) => {
    setChecked(null);
    const response = await fetch(`${jobBase}/releases/${release.releaseId}`, { headers, cache: "no-store", signal: AbortSignal.timeout(180_000) });
    if (!response.ok) throw new Error();
    const raw = await response.arrayBuffer(); if (raw.byteLength > 9 * 1024 * 1024) throw new Error();
    const body = JSON.parse(new TextDecoder().decode(raw)) as { record: ArchivalRelease; receiptSha256: string; verification: { files: string; archiveBytes: string } };
    const receipt = new TextEncoder().encode(JSON.stringify(body.record, null, 2));
    if (body.receiptSha256 !== release.receiptSha256 || body.record?.releaseId !== release.releaseId || body.verification?.files !== "checked" || body.verification.archiveBytes !== "checked"
      || await digestArchivalBytes(receipt) !== release.receiptSha256) throw new Error();
    if (alive.current) { setChecked(body); setNotice("archive.verified"); }
  };
  return <details className="workflowActionSection" id="workflow-archives" onToggle={event => { if (event.target === event.currentTarget) setOpen(event.currentTarget.open); }}>
    <summary>{t("archive.title")}</summary><p>{t("archive.scope")}</p><p>{t('archive.queueScope')}</p><p className="muted">{t("archive.identity")}</p>
    <div className="buttonRow"><button type="button" className="secondaryAction" disabled={locked} onClick={() => void runRead(loadHistory)}>{t("archive.refresh")}</button>
      <button type="button" className="secondaryAction" disabled={locked || dirty} onClick={() => void runRead(inspect)}>{t("archive.preview")}</button></div>
    {dirty && <p role="status">{t("archive.dirty")}</p>}{working && <p role="status">{t("archive.checking")}</p>}
    {notice && <p role="status">{t(notice)}</p>}{errorCode && <details><summary>{t("workflow.evidence")}</summary><code>{errorCode}</code></details>}
    {current && <><p>{t(current.ready ? "archive.ready" : "archive.blocked")}</p><p>{t("workflow.observed")}: <time dateTime={current.observedAt}>{new Date(current.observedAt).toLocaleString()}</time></p><p>{t("archive.files")}: {current.fileCount} · {t("archive.bytes")}: {current.sourceBytes.toLocaleString()}</p>
      <ul>{current.blockingReasons.map(reason => <li key={reason}>{reasons[reason] ? t(reasons[reason]) : reason}</li>)}</ul>
      {canCreate ? <div className="workflowForm">
        <label>{t("workflow.actor")}<ActorInput value={actor} maxLength={200} disabled={locked || Boolean(attempt)} onChange={event => { setActor(event.target.value); setConfirmed(false); }} /></label>
        <label>{t("workflow.rationale")}<textarea value={rationale} maxLength={2000} disabled={locked || Boolean(attempt)} onChange={event => { setRationale(event.target.value); setConfirmed(false); }} /></label>
        <label className="workflowConfirmation"><input type="checkbox" checked={confirmed} disabled={locked || !current.ready || Boolean(attempt)} onChange={event => setConfirmed(event.target.checked)} />{t("archive.confirm")}</label>
        <button type="button" className="primaryAction" disabled={locked || !current.ready || !confirmed || !actor.trim() || !rationale.trim() || Boolean(attempt)} onClick={() => void create()}>{t("archive.create")}</button>
      </div> : <p>{t("archive.noAccess")}</p>}
    </>}
    {(actorDirty || rationale || confirmed) && <button type="button" disabled={locked} onClick={() => { setActor(''); setRationale(''); setConfirmed(false); }}>{t('operations.dismiss')}</button>}
    {attempt && <section><h4>{t('archive.legacyPending')}</h4><code>{attempt.releaseId}</code><p>{t("archive.uncertain")}</p>
      <div className="buttonRow"><button type="button" className="secondaryAction" disabled={locked || dirty || !canCreate} onClick={() => void sendLegacy(attempt)}>{t("archive.retry")}</button>
        <button type="button" className="ghostAction" disabled={locked} onClick={() => {
          if (!window.confirm(t("archive.resetConfirm"))) return;
          try { localStorage.removeItem(key); } catch { setNotice("archive.error"); return; }
          setAttempt(null); setConfirmed(false); setPreview(null); setRationale(""); setNotice(null);
        }}>{t("archive.reset")}</button></div>
    </section>}
    {history && <><h4>{t("archive.history")}</h4>{history.issues.length > 0 && <p role="alert">{t("archive.damaged")}</p>}
      {!history.releases.length && <p>{t("archive.empty")}</p>}
      <ul className="workflowRoleRecords">{history.releases.map(release => <li key={release.releaseId}>
        <strong>{new Date(release.createdAt).toLocaleString()}</strong> · {release.verifiedActor?.displayName ?? release.actor}<p>{release.rationale}</p><code className="executionHash">{release.releaseId}</code>
        <p>{t("archive.files")}: {release.fileCount} · ZIP: {release.archive.bytes.toLocaleString()} B</p><p className="muted">{t("archive.receiptOnly")}</p>
        {current?.revision && <p>{t(release.sourceRevision === current.revision ? "archive.matches" : "archive.otherState")}</p>}
        <div className="buttonRow"><button type="button" className="secondaryAction" disabled={locked} onClick={() => void runRead(() => verify(release))}>{t("archive.verify")}</button>
          <button type="button" className="secondaryAction" disabled={locked || release.archive.bytes > ARCHIVAL_RELEASE_LIMITS.browserDownloadBytes} onClick={() => void runRead(async () => { await downloadArchivalVersion(jobBase, release, headers); if (alive.current) setNotice("archive.downloaded"); })}>{t("archive.download")}</button>
          <button type="button" className="ghostAction" disabled={locked} onClick={()=>{if(!window.confirm(t('archiveCase.private')))return;void runRead(async()=>{
            const controller=new AbortController();caseRequest.current=controller;
            try{const saved=await downloadArchivalCase(jobBase,release,headers,AbortSignal.any([controller.signal,AbortSignal.timeout(ARCHIVAL_CASE_LIMITS.deadlineMs)]),()=>alive.current&&currentContext.current===context&&!controller.signal.aborted);
              if(saved&&alive.current&&currentContext.current===context)setNotice('archiveCase.downloaded');
            }finally{if(caseRequest.current===controller)caseRequest.current=null;}
          });}}>{t('archiveCase.download')}</button></div>
        <p className="muted">{t('archiveCase.scope')}</p>
        {release.archive.bytes > ARCHIVAL_RELEASE_LIMITS.browserDownloadBytes && <p>{t("archive.large")}</p>}
      </li>)}</ul>
      {history.unfinished.length > 0 && <><h4>{t("archive.unfinished")}</h4><ul>{history.unfinished.map(item => <li key={item.releaseId}><code>{item.releaseId}</code> · {t(`archive.${item.state}`)}</li>)}</ul></>}
    </>}
    {checked && <button type="button" className="secondaryAction" onClick={() => saveArchivalBytes(new TextEncoder().encode(JSON.stringify(checked.record, null, 2)), `sodpub-archive-${checked.record.releaseId}-${checked.receiptSha256}.json`, "application/json")}>{t("archive.receipt")}</button>}
    <p className="muted">{t("archive.limit")}</p>
  </details>;
}
