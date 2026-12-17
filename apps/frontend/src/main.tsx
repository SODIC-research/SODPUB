import LocaleBootstrap from './LocaleBootstrap.js';
import type { LocaleControl } from './useLocale.js';
import type {EvidenceProfileId} from '../../../packages/core/src/evidenceProfile.js';
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import SodpubLocalAssistant from "./components/assistant/SodpubLocalAssistant.js";
import { createTranslator, localeFlags, type Locale, type TranslationKey } from "./i18n.js";
import { useJobInventory, useJobReview } from './useJobWorkspace.js';
import { JOB_WORKSPACE_LIMITS, readAcceptedJob, newerWorkspaceJob, type WorkspaceJob } from './jobWorkspaceClient.js';
import { readApiJsonBody } from './apiJsonRead.js';
import "./style.css";
import "./review.css";
import "./publication.css";
import type { ReviewDecision, ReviewSuggestion } from "./review.js";
import { AuthenticationGate, authenticationHeaders, registerAuthenticationGuard, useAuthenticatedIdentity } from "./authentication.js";
import { useJobUploadRequests } from './useJobUploadRequests.js';
import { prepareJobUpload, readJobUploadResponse, BoundUploadClientError, type PendingJobUpload } from './jobUploadClient.js';
import JobUploadStatus from './panels/JobUploadStatus.js';
import JobInventoryBrowser from './panels/JobInventoryBrowser.js';
import { useCurrentJob } from './useCurrentJob.js';
import { useCsvIntakeInspection } from './useCsvIntakeInspection.js';
import CsvIntakePreview from './panels/CsvIntakePreview.js';
import { useCsvChangeComparison } from './useCsvChangeComparison.js';
import CsvChangeComparison from './panels/CsvChangeComparison.js';
import { useJobCatalogChoices } from './useJobCatalogChoices.js';
import { fetchWorkspaceJob } from './jobInventoryClient.js';
import { jobInventoryId } from '../../../packages/core/src/jobInventoryProtocol.js';
import type { WorkbenchDraftNavigation } from './panels/workbenchDraftNavigation.js';
import { frontendApiBase } from './runtimeConfig.js';
import { adoptCsvReviewWorkspace, csvReviewStorageKey } from './csvReviewWorkspaceClient.js';

const InsightPanels = lazy(() => import("./panels/InsightPanels.js"));
const JoyrideGuide = lazy(() => import("./panels/JoyrideGuide.js"));
const InteractiveJoyride = lazy(() => import("./panels/InteractiveJoyride.js"));
const JobExecutionPanel = lazy(() => import("./panels/JobExecutionPanel.js"));
const ComposedRdfBundleInspector = lazy(() => import("./panels/ComposedRdfBundleInspector.js"));
const ServiceStatusDashboard = lazy(() => import("./panels/ServiceStatusDashboard.js"));
const GlobalWorkbenchDrafts = lazy(() => import('./panels/GlobalWorkbenchDrafts.js'));
const CsvReviewWorkspaceLibrary = lazy(() => import('./panels/CsvReviewWorkspaceLibrary.js'));
const RdfMultiAnchorCollection = lazy(() => import('./panels/RdfMultiAnchorCollection.js'));
const RetainedRdfCollections = lazy(() => import('./panels/RetainedRdfCollections.js'));

type Job = WorkspaceJob;

type Suggestion = ReviewSuggestion;

type Toast = {
  id: string;
  tone: "success" | "info" | "warning" | "error";
  text: string;
};

const apiBase = frontendApiBase(import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080");

const smokeEndpointCoverage = [
  "/api/jobs",
  "/suggestions",
  "/review",
  "/artifacts",
  "/data-dictionary",
  "/publication-metadata",
  "/approval",
  "/observability",
  "/frontend-readiness"
];

const authHeaders = authenticationHeaders;
const requestRejected = (status: number) => [400, 401, 403, 404, 409, 413, 415, 422, 429].includes(status);
async function mutationFailure(response: Response, signal: AbortSignal, fallback: string) {
  try { const value = await readApiJsonBody<unknown>(response, signal, 64 * 1024, true);
    return value && typeof value === 'object' && 'error' in value && typeof value.error === 'string' && value.error.length <= 4000 ? value.error : fallback;
  } catch { return fallback; }
}

const getSessionId = () => {
  const key = "sodpub-session-id";
  const existing = window.localStorage.getItem(key);
  if (existing) return existing;
  const created = crypto.randomUUID();
  window.localStorage.setItem(key, created);
  return created;
};

const getDeviceType = () => {
  const width = window.innerWidth;
  if (width < 680) return "mobile";
  if (width < 1040) return "tablet";
  return "desktop";
};

const statusToProgress = (status?: string) => {
  if (!status) return 0;
  if (status === "preparing") return 20;
  if (status === "awaiting_review") return 50;
  if (status === "running") return 80;
  if (status === "completed") return 100;
  if (status === "failed" || status === "paused" || status === "cancelled") return 0;
  return 10;
};

const progressStepKeys = [
  { id: "upload", label: "Upload", description: "step.upload.description" },
  { id: "initial", label: "Analyse", description: "step.initial.description" },
  { id: "review", label: "Review", description: "step.review.description" },
  { id: "package", label: "Package", description: "step.package.description" }
] as const;

const jobStatusKeys = {
  queued: 'runtime.state.queued', preparing: 'runtime.state.preparing', awaiting_review: 'runtime.state.awaiting_review',
  running: 'runtime.state.running', completed: 'runtime.state.completed', failed: 'runtime.state.failed',
  paused: 'runtime.state.paused', cancelled: 'runtime.state.cancelled'
} as const;

const stepState = (status: string | undefined, index: number) => {
  if (!status || status === "failed" || status === "paused" || status === "cancelled") return "open";
  const activeIndex = status === "completed" ? 4 : status === "running" ? 3 : status === "awaiting_review" ? 2 : 1;
  return index < activeIndex ? "complete" : index === activeIndex ? "active" : "open";
};

function LoadingPanel({ text }: { text: string }) {
  return (
    <div className="glassPanel loadingPanel" role="status" aria-live="polite">
      <span className="loaderOrb" />
      <span>{text}</span>
    </div>
  );
}

function App({ language }: { language: LocaleControl }) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("Dataset processed by SODPUB");
  const [csvDelimiter, setCsvDelimiter] = useState("auto");
  const [evidenceProfile,setEvidenceProfile]=useState<EvidenceProfileId>('dataset');
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [reviewChoice, setReviewChoice] = useState<{ jobId: string | null; mode: 'paged' | 'classic' }>({ jobId: null, mode: 'paged' });
  const reviewMode = reviewChoice.jobId === activeJob?.jobId ? reviewChoice.mode : 'paged';
  const requestHeaders = authHeaders();
  const principal = useAuthenticatedIdentity();
  const intake = useCsvIntakeInspection(file, csvDelimiter, JSON.stringify([apiBase, requestHeaders, principal?.principalId, principal?.roles]));
  const changes = useCsvChangeComparison(apiBase, activeJob?.jobId ?? null, file, csvDelimiter, requestHeaders, JSON.stringify([apiBase, requestHeaders, principal?.principalId, principal?.roles]));
  const boundUpload = useJobUploadRequests(apiBase, principal?.principalId ?? null, requestHeaders);
  const inventory = useJobInventory(apiBase, requestHeaders);
  const currentJob = useCurrentJob(apiBase, activeJob?.jobId ?? null, requestHeaders);
  const selectionAbort = useRef<AbortController | null>(null), initialSelectionAttempted = useRef(false);
  const review = useJobReview(apiBase, activeJob, requestHeaders, reviewMode === 'classic');
  const suggestions = review.suggestions, suggestionsJobId = review.jobId, suggestionsLoading = review.loading;
  const alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; selectionAbort.current?.abort(); }; }, []);
  const unsavedEdits = useRef(false);
  const reportUnsavedEdits = useCallback((dirty: boolean) => { unsavedEdits.current = dirty; }, []);
  const collectionEdits = useRef({ selection: false, finalization: false });
  const reportCollectionSelection = useCallback((dirty: boolean) => { collectionEdits.current.selection = dirty; }, []);
  const reportCollectionFinalization = useCallback((dirty: boolean) => { collectionEdits.current.finalization = dirty; }, []);
  const [busy, setBusy] = useState(false);
  const mainWritePending = useRef(false);
  const { locale, setLocale, loading: localeLoading, error: localeError } = language;
  const t = useMemo(() => createTranslator(locale), [locale]);
  const suggestionsError = review.error ? t(('jobWorkspace.error.' + review.error) as TranslationKey) : null;
  const mayDiscardCollections = () => !Object.values(collectionEdits.current).some(Boolean) || window.confirm(t("review.discardWarning"));
  const mayDiscardEdits = () => !(unsavedEdits.current || Object.values(collectionEdits.current).some(Boolean)) || window.confirm(t("review.discardWarning"));
  useEffect(() => registerAuthenticationGuard(() => !busy && mayDiscardEdits()), [busy, t]);
  const [message, setMessage] = useState(() => t("message.ready"));
  const [dragActive, setDragActive] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const storedMode = window.localStorage.getItem("sodpub-color-mode");
    if (storedMode === "dark") return true;
    if (storedMode === "light") return false;
    const stored = window.localStorage.getItem("sodpub-dark-mode");
    return stored === null ? true : stored === "true";
  });
  const [tourOpen, setTourOpen] = useState(false);
  const [serviceStatusOpen, setServiceStatusOpen] = useState(false);
  const serviceStatusToggle = useRef<HTMLButtonElement>(null);
  const [globalDraftsOpen, setGlobalDraftsOpen] = useState(false);
  const globalDraftsToggle = useRef<HTMLButtonElement>(null);
  const [draftNavigation, setDraftNavigation] = useState<WorkbenchDraftNavigation | null>(null);
  const [bundleInspectorOpen, setBundleInspectorOpen] = useState(false);
  const [interactiveTourOpen, setInteractiveTourOpen] = useState(false);
  const catalogChoices = useJobCatalogChoices(apiBase, requestHeaders, globalDraftsOpen || bundleInspectorOpen);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [progressPulse, setProgressPulse] = useState(false);
  const viewStarted = useRef(performance.now());
  const sessionId = useMemo(getSessionId, []);

  const pushToast = useCallback((tone: Toast["tone"], text: string) => {
    const toast = { id: crypto.randomUUID(), tone, text };
    setToasts((current) => [...current, toast].slice(-4));
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== toast.id)), 4600);
  }, []);
  const draftNavigationHandled = useCallback((id: string, found: boolean) => {
    setDraftNavigation(current => current?.id === id ? null : current);
    if (!found) pushToast('warning', t('draftSearch.navigationFailed'));
  }, [pushToast, t]);

  const trackEvent = useCallback((eventName: string, metadata: Record<string, unknown> = {}) => {
    if (!alive.current) return;
    const payload = {
      sessionId,
      eventName,
      eventCategory: String(metadata.category ?? "frontend"),
      eventAction: typeof metadata.action === "string" ? metadata.action : undefined,
      eventLabel: typeof metadata.label === "string" ? metadata.label : undefined,
      jobId: typeof metadata.jobId === "string" ? metadata.jobId : activeJob?.jobId,
      routePath: window.location.pathname,
      durationMs: Math.round(performance.now() - viewStarted.current),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      deviceType: getDeviceType(),
      userAgent: navigator.userAgent,
      clickX: typeof metadata.clickX === "number" ? metadata.clickX : undefined,
      clickY: typeof metadata.clickY === "number" ? metadata.clickY : undefined,
      elementId: typeof metadata.elementId === "string" ? metadata.elementId : undefined,
      elementText: typeof metadata.elementText === "string" ? metadata.elementText.slice(0, 180) : undefined,
      metadata
    };

    fetch(`${apiBase}/api/user-statistics/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => undefined);
  }, [activeJob?.jobId, sessionId]);

  const selectJob = (job: Job) => {
    if (busy || (job.jobId !== activeJob?.jobId && !mayDiscardEdits())) return false;
    setDraftNavigation(null);
    setActiveJob(current => current ? newerWorkspaceJob(current, job) : job);
    trackEvent('job_selected', { category: 'runtime', jobId: job.jobId, label: job.status });
    return true;
  };

  const fetchJobs = useCallback(() => Promise.all([inventory.refresh(), currentJob.refresh()]).then(() => undefined), [inventory.refresh, currentJob.refresh]);
  const openJob = async (jobId: string, afterSelect?: () => void): Promise<'opened' | 'cancelled' | 'unavailable'> => {
    if (!alive.current || busy || mainWritePending.current || !jobInventoryId(jobId)) return 'cancelled';
    mainWritePending.current = true; setBusy(true); setMessage(t('jobCatalog.opening'));
    const local = new AbortController(); selectionAbort.current?.abort(); selectionAbort.current = local;
    try {
      const job = await fetchWorkspaceJob(apiBase, jobId, authHeaders(), AbortSignal.any([local.signal, AbortSignal.timeout(JOB_WORKSPACE_LIMITS.readDeadlineMs)]));
      if (!alive.current || local.signal.aborted || !selectJob(job)) return 'cancelled';
      setMessage(t('runtime.selected')); afterSelect?.(); return 'opened';
    } catch { if (alive.current && !local.signal.aborted) { setMessage(t('jobCatalog.openFailed')); pushToast('warning', t('jobCatalog.openFailed')); } return 'unavailable'; }
    finally { if (selectionAbort.current === local) selectionAbort.current = null; mainWritePending.current = false; if (alive.current) setBusy(false); }
  };
  useEffect(() => {
    const observed = currentJob.job;
    if (observed) setActiveJob(current => current?.jobId === observed.jobId ? newerWorkspaceJob(current, observed) : current);
  }, [currentJob.job]);
  useEffect(() => {
    if (activeJob || busy || initialSelectionAttempted.current || !inventory.confirmed) return;
    let saved: string | null = null; try { saved = window.localStorage.getItem('sodpub-active-job'); } catch { /* explicit selection remains available */ }
    const candidate = jobInventoryId(saved) ? saved : inventory.page?.items.find(row => row.job)?.jobId;
    if (candidate) { initialSelectionAttempted.current = true; void openJob(candidate); }
  }, [activeJob, busy, inventory.confirmed, inventory.page]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    window.localStorage.setItem("sodpub-dark-mode", String(darkMode));
    window.localStorage.setItem("sodpub-color-mode", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = locale;
    window.localStorage.setItem("sodpub-locale", locale);
    window.localStorage.setItem("sodpub-language", locale);
  }, [locale]);

  useEffect(() => {
    if (!review.loading) { setProgressPulse(false); return; }
    setProgressPulse(true); const timer = window.setTimeout(() => setProgressPulse(false), 900);
    return () => window.clearTimeout(timer);
  }, [review.loading]);

  useEffect(() => { if (activeJob) window.localStorage.setItem("sodpub-active-job", activeJob.jobId); }, [activeJob?.jobId]);
  useEffect(() => {
    if (draftNavigation && draftNavigation.jobId !== activeJob?.jobId) setDraftNavigation(null);
  }, [draftNavigation, activeJob?.jobId]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("[data-local-assistant]")) return;
      const target = event.target instanceof HTMLElement ? event.target.closest("button,a,input,label,select,textarea") : null;
      if (!target) return;
      trackEvent("ui_click", {
        category: "click",
        action: target.tagName.toLowerCase(),
        label: target.textContent?.trim() || target.getAttribute("aria-label") || target.getAttribute("name") || "unnamed",
        elementId: target.id || undefined,
        elementText: target.textContent?.trim() || undefined,
        clickX: event.clientX,
        clickY: event.clientY
      });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [trackEvent]);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      trackEvent("view_duration", { category: "session", action: "leave" });
      if (unsavedEdits.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    trackEvent("view_loaded", { category: "session", action: "load" });
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [trackEvent]);

  const selectFile = (selected: File | null) => {
    if (busy || mainWritePending.current) return;
    if (!selected) return;
    setFile(selected);
    if (!title) setTitle(selected.name.replace(/\.[^.]+$/, ""));
    setMessage(`${selected.name} ${t("message.selected")}`);
    pushToast("info", t("toast.fileSelected"));
    trackEvent("file_selected", { category: "upload", label: selected.name, size: selected.size });
  };

  const upload = async () => {
    if (!alive.current || busy || mainWritePending.current || boundUpload.loading || intake.blocked || changes.phase === 'running') return;
    if (!file) { pushToast('warning', t('toast.selectCsv')); return; }
    if (!mayDiscardEdits()) return;
    mainWritePending.current = true; setBusy(true); setMessage(t('message.uploadRunning'));
    trackEvent('job_upload_started', { category: 'upload', label: file.name });
    let dispatched = false, rejected = false; let record: PendingJobUpload | null = null;
    const resuming = !!boundUpload.selected;
    try {
      if (boundUpload.selectionMissing || boundUpload.error && ['storage', 'damaged', 'limit'].includes(boundUpload.error)) throw new BoundUploadClientError(boundUpload.selectionMissing ? 'changed' : boundUpload.error as 'storage' | 'damaged' | 'limit');
      const intakeSource = intake.result?.source, comparisonSource = changes.currentReport?.candidate.source;
      if (intakeSource && comparisonSource && (intakeSource.bytes !== comparisonSource.bytes || intakeSource.sha256 !== comparisonSource.sha256)) throw new BoundUploadClientError('inspection-changed');
      record = await prepareJobUpload(boundUpload.prefix, boundUpload.selected, file, { title: title || file.name, description, delimiter: csvDelimiter, evidenceProfile }, comparisonSource ?? intakeSource);
      if (!alive.current) return; await boundUpload.reload(record.request.requestId);
      const signal = AbortSignal.timeout(JOB_WORKSPACE_LIMITS.mutationDeadlineMs), body = new FormData();
      body.append('file', file); body.append('request', JSON.stringify(record.request)); body.append('requestSha256', record.requestSha256);
      dispatched = true;
      const response = await fetch(apiBase + '/api/job-uploads/' + record.request.requestId, { method: 'POST', headers: authHeaders(), body, signal, redirect: 'error' });
      if (!response.ok) { rejected = requestRejected(response.status) && !resuming; if (response.status === 404) throw new BoundUploadClientError('unsupported'); throw new Error(await mutationFailure(response, signal, t('error.uploadFailed'))); }
      const admission = await readJobUploadResponse(response, record, signal);
      if (admission.state !== 'accepted' || admission.ownerMatches !== true || !admission.job) throw new BoundUploadClientError('unconfirmed');
      changes.noteAccepted(record.request, record.requestSha256, admission);
      if (!alive.current) return; const job = admission.job;
      const reconcile = inventory.accept(job); setActiveJob(current => current ? newerWorkspaceJob(current, job) : job); setFile(null);
      setMessage(t('message.jobCreated')); pushToast('success', t('toast.jobCreated'));
      trackEvent('job_upload_completed', { category: 'upload', jobId: job.jobId, label: job.status, outcome: 'bound-admission-observed', uploadRequestId: record.request.requestId, requestSha256: record.requestSha256, responseStatus: response.status });
      void reconcile.catch(() => { if (alive.current) { setMessage(t('jobWorkspace.listAfterWrite')); pushToast('warning', t('jobWorkspace.listAfterWrite')); } });
      await boundUpload.forget(record).catch(() => { if (alive.current) pushToast('warning', t('boundUpload.acceptedLocalNote')); });
    } catch (error) {
      if (!alive.current) return;
      const text = error instanceof BoundUploadClientError ? t(('boundUpload.error.' + error.code) as TranslationKey)
        : (!dispatched || rejected) && error instanceof Error ? error.message : t('jobWorkspace.uploadUnconfirmed'); setMessage(text);
      pushToast(!dispatched || rejected ? 'error' : 'warning', text);
      trackEvent(!dispatched || rejected ? 'job_upload_failed' : 'job_upload_unconfirmed', { category: 'upload', label: text, outcome: !dispatched ? 'not-dispatched' : rejected ? 'request-refused' : 'unconfirmed', ...(record ? { uploadRequestId: record.request.requestId, requestSha256: record.requestSha256 } : {}) });
      if (dispatched && !rejected) void fetchJobs().catch(() => undefined);
    } finally { mainWritePending.current = false; if (alive.current) setBusy(false); }
  };

  const submitReview = async (decisions: ReviewDecision[]) => {
    if (!alive.current || !activeJob || activeJob.status !== 'awaiting_review' || busy || mainWritePending.current || review.loading || review.error || review.jobId !== activeJob.jobId) return;
    const selected = activeJob;
    mainWritePending.current = true; setBusy(true); setMessage(t('message.reviewSaving')); trackEvent('review_submit_started', { category: 'review', jobId: selected.jobId });
    const signal = AbortSignal.timeout(JOB_WORKSPACE_LIMITS.mutationDeadlineMs); let rejected = false;
    try {
      const response = await fetch(apiBase + '/api/jobs/' + selected.jobId + '/review', { method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders(), Prefer: 'respond-async' }, body: JSON.stringify({ decisions }), signal, redirect: 'error' });
      if (!response.ok) { rejected = requestRejected(response.status); throw new Error(await mutationFailure(response, signal, t('error.reviewFailed'))); }
      const job = await readAcceptedJob(response, signal, selected.jobId); if (!alive.current) return;
      const reconcile = inventory.accept(job); setActiveJob(current => current ? newerWorkspaceJob(current, job) : job);
      setMessage(t(response.status === 202 ? 'execution.reviewQueued' : 'message.reviewDone'));
      pushToast('success', t(response.status === 202 ? 'execution.reviewQueued' : 'toast.reviewDone'));
      trackEvent('review_submit_completed', { category: 'review', jobId: job.jobId, label: job.status, outcome: 'http-accepted', responseStatus: response.status });
      void reconcile.catch(() => { if (alive.current) { setMessage(t('jobWorkspace.listAfterWrite')); pushToast('warning', t('jobWorkspace.listAfterWrite')); } });
    } catch (error) {
      if (!alive.current) return;
      const text = rejected && error instanceof Error ? error.message : t('jobWorkspace.reviewUnconfirmed'); setMessage(text);
      pushToast(rejected ? 'error' : 'warning', rejected ? t('toast.reviewFailed') : text);
      trackEvent(rejected ? 'review_submit_failed' : 'review_submit_unconfirmed', { category: 'review', jobId: selected.jobId, label: text });
      if (!rejected) void fetchJobs().catch(() => undefined);
    } finally { mainWritePending.current = false; if (alive.current) setBusy(false); }
  };

  const acceptPagedReview = useCallback((job: WorkspaceJob) => {
    if (!alive.current) return;
    setActiveJob(current => current?.jobId === job.jobId ? newerWorkspaceJob(current, job) : current);
    setMessage(t('execution.reviewQueued')); pushToast('success', t('execution.reviewQueued'));
    void inventory.accept(job).catch(() => { if (alive.current) pushToast('warning', t('jobWorkspace.listAfterWrite')); });
    trackEvent('review_submit_completed', { category: 'review', jobId: job.jobId, label: job.status, outcome: 'bound-workspace-admission-observed' });
  }, [inventory.accept, pushToast, t, trackEvent]);

  const downloadPackage = async () => {
    if (!activeJob) return;
    trackEvent("package_download_clicked", { category: "artifact", jobId: activeJob.jobId });
    try {
      const response = await fetch(`${apiBase}/api/jobs/${activeJob.jobId}/download`, { headers: authHeaders() });
      if (!response.ok) throw new Error(t("error.downloadFailed"));
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `sodpub-${activeJob.jobId}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      const text = error instanceof Error ? error.message : t("error.downloadFailed");
      setMessage(text);
      pushToast("error", text);
    }
  };

  const progress = statusToProgress(activeJob?.status);
  const statusLabel = (status: string) => {
    const key = jobStatusKeys[status as keyof typeof jobStatusKeys];
    return key ? t(key) : status;
  };
  const closeServiceStatus = () => {
    setServiceStatusOpen(false);
    window.requestAnimationFrame(() => serviceStatusToggle.current?.focus());
  };

  return (
    <main>
      <a href="#workspace" className="skipLink">{t("skip.workspace")}</a>

      <section className="hero glassPanel" aria-labelledby="main-title" tabIndex={0}>
        <div>
          {activeJob && <a className="heroDatasetContext" href="#progress-panel" aria-label={t('runtime.currentDataset')}>
            <span>{t('runtime.currentDataset')}</span>
            <strong>{activeJob.originalFileName ?? activeJob.title}</strong>
            <span className="jobStatusBadge" data-status={activeJob.status}>{statusLabel(activeJob.status)}</span>
          </a>}
          <img className="brandLockup" src="/brand/logo-sodpub.svg" alt="SODPUB Semantic Open Data Publishing" />
          <p className="eyebrow">Semantic Open Data Publishing</p>
          <h1 id="main-title">{t("hero.title")}</h1>
          <p className="lead">
            {t("hero.lead")}
          </p>
          <div className="heroActions">
            <button type="button" className="primaryAction" onClick={() => document.getElementById("file-input")?.click()}>
              {t("hero.selectCsv")}
            </button>
            <button type="button" className="secondaryAction" onClick={() => setTourOpen(true)}>
              {t("hero.startTour")}
            </button>
            <button type="button" className="secondaryAction" onClick={() => setInteractiveTourOpen(true)}>
              Interaktives Erkunden
            </button>
            <div className="heroUtilityActions">
              <button type="button" ref={serviceStatusToggle} className="secondaryAction" aria-expanded={serviceStatusOpen} aria-controls="service-status" onClick={() => setServiceStatusOpen((open) => !open)}>{locale === "de" ? "Service-Status" : "Service status"}</button>
              <button type="button" ref={globalDraftsToggle} className="secondaryAction" aria-expanded={globalDraftsOpen} aria-controls="global-workbench-drafts" onClick={() => setGlobalDraftsOpen(open => !open)}>{t('draftSearch.action')}</button>
            </div>
            <button type="button" className="secondaryAction" disabled={busy} aria-expanded={bundleInspectorOpen} aria-controls="rdf-package-inspector" onClick={() => { if (!bundleInspectorOpen || mayDiscardCollections()) setBundleInspectorOpen(open => !open); }}>{t("bundle.title")}</button>
            <div className="themeSegmented" role="group" aria-label="Light Mode oder Dark Mode umschalten">
              {(["light", "dark"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={(mode === "dark") === darkMode ? "active" : ""}
                  aria-pressed={(mode === "dark") === darkMode}
                  onClick={() => setDarkMode(mode === "dark")}
                >
                  <span aria-hidden="true">{mode === "dark" ? "◐" : "☼"}</span>
                  <strong>{mode === "dark" ? "Dark" : "Light"}</strong>
                </button>
              ))}
            </div>
            <div className="languageSegmented" role="group" aria-label="Sprache umschalten" aria-busy={localeLoading}>
              {(["de", "en"] as Locale[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={locale === item ? "active" : ""}
                  aria-pressed={locale === item}
                  onClick={() => setLocale(item)}
                >
                  <span aria-hidden="true">{localeFlags[item]}</span>
                  <strong>{item.toUpperCase()}</strong>
                </button>
              ))}
            </div>
            {localeLoading && <p role="status">{t('locale.loading')}</p>}
            {localeError && <p role="alert">{t('locale.failed')}</p>}
          </div>
        </div>
        <div className="heroVisualColumn">
          <img className="heroCover" src="/brand/logo-cover.png" alt="" aria-hidden="true" />
          <div className="heroMetricGrid" aria-label="Systemstatus">
            <div className="metricCard">
              <span>{t("metric.jobs")}</span>
              <strong>{inventory.page?.totalJobs ?? '—'}</strong>
            </div>
            <div className="metricCard">
              <span>{t("metric.status")}</span>
              <strong>{activeJob ? statusLabel(activeJob.status) : t("status.ready")}</strong>
            </div>
            <div className="metricCard">
              <span>{t("metric.progress")}</span>
              <strong>{activeJob?.status === "failed" ? t("execution.phase.failed") : `${progress}%`}</strong>
            </div>
            <div className="metricCard">
              <span>{t("metric.device")}</span>
              <strong>{getDeviceType()}</strong>
            </div>
          </div>
        </div>
      </section>

      <div className="mainContent">
      {activeJob && <section className="glassPanel currentJobBanner" aria-label={t('runtime.currentDataset')}>
        <span className="currentJobFileIcon" aria-hidden="true">CSV</span>
        <div className="currentJobIdentity">
          <p className="eyebrow">{t('runtime.currentDataset')}</p>
          <h2>{activeJob.title || activeJob.originalFileName}</h2>
          <p className="currentJobFilename">{activeJob.originalFileName ?? activeJob.title}</p>
          <p className="currentJobFilename">{t('evidenceProfile.label')}: {t(activeJob.evidenceProfile==='dataset'?'evidenceProfile.dataset':'evidenceProfile.full')}</p>
          <p className="currentJobIdentifier">{t('runtime.jobId')}: <code>{activeJob.jobId}</code></p>
        </div>
        <span className="jobStatusBadge" data-status={activeJob.status} role="status">{statusLabel(activeJob.status)}</span>
      </section>}

      {(globalDraftsOpen || bundleInspectorOpen) && <section className="glassPanel jobCatalogChoiceStatus" role="status">
        {catalogChoices.loading && <p>{t('jobCatalog.choicesLoading')}</p>}
        {catalogChoices.error && <p>{t(('jobCatalog.error.' + catalogChoices.error) as TranslationKey)}</p>}
        {catalogChoices.indexedAt && <p>{t('jobCatalog.choicesScope')} <time dateTime={catalogChoices.indexedAt}>{new Date(catalogChoices.indexedAt).toLocaleString()}</time> · {catalogChoices.jobs.length} · {t('jobCatalog.unavailableCount')}: {catalogChoices.unavailable}</p>}
        <button type="button" className="secondaryAction" disabled={busy || catalogChoices.loading} onClick={() => { if (mayDiscardCollections()) catalogChoices.refresh(); }}>{t('runtime.refresh')}</button>
        <button type="button" className="ghostAction" disabled={busy} onClick={() => { if (mayDiscardCollections()) { setGlobalDraftsOpen(false); setBundleInspectorOpen(false); } }}>{t('jobCatalog.closeTools')}</button>
      </section>}
      {globalDraftsOpen && <Suspense fallback={<LoadingPanel text={t('loading.module')} />}>
        <CsvReviewWorkspaceLibrary apiBase={apiBase} headers={authHeaders()} busy={busy} t={t} onOpen={entry => {
          if (entry.jobId === activeJob?.jobId && !mayDiscardEdits()) return 'cancelled';
          return openJob(entry.jobId, () => {
            adoptCsvReviewWorkspace(csvReviewStorageKey(apiBase, principal?.principalId ?? null, entry.jobId), entry);
            setReviewChoice({ jobId: entry.jobId, mode: 'paged' }); setGlobalDraftsOpen(false);
            setDraftNavigation({ id: crypto.randomUUID(), jobId: entry.jobId, kind: 'workflow', workflow: 'review' });
          });
        }} />
      </Suspense>}
      {globalDraftsOpen && catalogChoices.confirmed && <Suspense fallback={<LoadingPanel text={t('loading.module')} />}>
        <GlobalWorkbenchDrafts apiBase={apiBase} jobs={catalogChoices.jobs} headers={authHeaders()} busy={busy} t={t}
          onClose={() => { setGlobalDraftsOpen(false); window.requestAnimationFrame(() => globalDraftsToggle.current?.focus()); }}
          onNavigate={async (jobId, kind) => {
            if (kind === 'csv-review' && jobId === activeJob?.jobId && reviewMode === 'paged' && !mayDiscardEdits()) return 'cancelled';
            return openJob(jobId, () => {
              if (kind === 'csv-review') setReviewChoice({ jobId, mode: 'classic' });
              setGlobalDraftsOpen(false); setDraftNavigation({ id: crypto.randomUUID(), jobId, kind });
            });
          }}
          onNavigateWorkflow={(jobId, destination) => openJob(jobId, () => {
            setGlobalDraftsOpen(false); setDraftNavigation({ id: crypto.randomUUID(), jobId, kind: 'workflow', workflow: destination });
          })} />
      </Suspense>}

      {bundleInspectorOpen && <Suspense fallback={<LoadingPanel text={t("loading.module")} />}><ComposedRdfBundleInspector disabled={busy} onBusyChange={setBusy} t={t}
        retainedCollections={<RetainedRdfCollections apiBase={apiBase} headers={authHeaders()} disabled={busy} onBusyChange={setBusy} onDirtyChange={reportCollectionFinalization} t={t} />}>
        {catalogChoices.confirmed && <RdfMultiAnchorCollection apiBase={apiBase} jobs={catalogChoices.jobs} headers={authHeaders()} disabled={busy} onBusyChange={setBusy} onDirtyChange={reportCollectionSelection} t={t} />}
      </ComposedRdfBundleInspector></Suspense>}

      {serviceStatusOpen && <Suspense fallback={<LoadingPanel text={t("loading.module")} />}>
        <ServiceStatusDashboard apiBase={apiBase} requestHeaders={authHeaders()} locale={locale} navigationBusy={busy} onClose={closeServiceStatus} onOpenJob={jobId => openJob(jobId, () => {
          window.requestAnimationFrame(() => document.getElementById('progress-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        })} />
      </Suspense>}

      <section className="glassPanel processPanel" id="progress-panel" aria-labelledby="progress-title">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">{t("progress.eyebrow")}</p>
            <h2 id="progress-title">{t("progress.title")}</h2>
            <p className="muted">{t("execution.pipelineHelp")}</p>
          </div>
          <span className="jobStatusBadge" data-status={activeJob?.status}>{activeJob ? statusLabel(activeJob.status) : t("status.noJob")}</span>
        </div>
        <div className={`progressTrack ${progressPulse ? "pulse" : ""}`} aria-label={`${t("progress.aria")} ${progress} Prozent`}>
          <div style={{ width: `${progress}%` }} />
        </div>
        <ol className="stepper" aria-label="Prozessschritte">
          {progressStepKeys.map((step, index) => (
            <li key={step.id} className={stepState(activeJob?.status, index)}>
              <span>{index + 1}</span>
              <strong>{step.label}</strong>
              <small>{t(step.description)}</small>
            </li>
          ))}
        </ol>
      </section>

      <section className="workspace" id="workspace">
        <article className="glassPanel uploadPanel" id="upload-panel" aria-labelledby="upload-title">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Upload</p>
              <h2 id="upload-title">{t("upload.title")}</h2>
            </div>
            {busy && <span className="busyBadge" role="status">{t("upload.running")}</span>}
          </div>

          <label
            className={`dropZone ${dragActive ? "dragActive" : ""}`}
            htmlFor="file-input"
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragActive(false);
              selectFile(event.dataTransfer.files.item(0));
            }}
          >
            <input
              id="file-input"
              type="file"
              accept=".csv,text/csv"
              disabled={busy}
              onChange={(event) => selectFile(event.target.files?.item(0) ?? null)}
            />
            <span className="dropIcon" aria-hidden="true">↥</span>
            <strong>{file ? file.name : t("upload.drop")}</strong>
            <small>{t("upload.dropHelp")}</small>
          </label>

          <div className="formGrid">
            <label>
              {t("upload.delimiter")}
              <select aria-label={t("upload.delimiter")} value={csvDelimiter} disabled={busy} onChange={(event) => setCsvDelimiter(event.target.value)}>
                <option value="auto">{t("upload.delimiterAuto")}</option>
                <option value=";">{t("upload.delimiterSemicolon")}</option>
                <option value=",">{t("upload.delimiterComma")}</option>
                <option value={"\t"}>{t("upload.delimiterTab")}</option>
                <option value="|">Pipe (|)</option>
              </select>
              <small>{t("upload.delimiterHelp")}</small>
            </label>
            <label>
              {t("evidenceProfile.label")}
              <select disabled={busy} value={evidenceProfile} onChange={event=>setEvidenceProfile(event.target.value as EvidenceProfileId)}><option value="dataset">{t('evidenceProfile.dataset')}</option><option value="full">{t('evidenceProfile.full')}</option></select><small>{t('evidenceProfile.scope')}</small>
            </label>
            <label>
              {t("upload.datasetTitle")}
              <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="z. B. Accident Atlas Sample" />
            </label>
            <label>
              {t("upload.description")}
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} />
            </label>
          </div>

          <CsvIntakePreview state={intake} file={file} busy={busy} t={t} />
          <CsvChangeComparison state={changes} baseline={activeJob} file={file} busy={busy} t={t} />
          <JobUploadStatus state={boundUpload} busy={busy} t={t} onRestore={request => {
            if (busy) return; setTitle(request.title); setDescription(request.description); setCsvDelimiter(request.delimiter); setEvidenceProfile(request.evidenceProfile??'full'); setMessage(t('boundUpload.restored'));
          }} onRecovered={job => {
            const selected = boundUpload.selected;
            if (!selected || job.jobId !== selected.request.requestId || boundUpload.observation?.state !== 'accepted' || boundUpload.observation.ownerMatches !== true || !selectJob(job)) return;
            setFile(null); setMessage(t('boundUpload.recovered')); pushToast('success', t('boundUpload.recovered'));
            void inventory.accept(job).catch(() => { if (alive.current) pushToast('warning', t('jobWorkspace.listAfterWrite')); });
            void boundUpload.forget(selected).catch(() => { if (alive.current) pushToast('warning', t('boundUpload.acceptedLocalNote')); });
          }} />
          <button type="button" className="primaryAction wideButton" onClick={upload} disabled={busy || !file || boundUpload.loading || boundUpload.selectionMissing || intake.blocked || changes.phase === 'running'}>
            {busy ? t("upload.processing") : t("upload.start")}
          </button>
        </article>

        <aside className="glassPanel jobPanel" aria-labelledby="jobs-title">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Runtime</p>
              <h2 id="jobs-title">{t("runtime.title")}</h2>
            </div>
            <button type="button" className="iconButton" disabled={busy || inventory.loading} aria-label={t("runtime.refresh")} onClick={() => fetchJobs().catch(() => { if (alive.current) pushToast("error", t("toast.jobsFailed")); })}>
              ↻
            </button>
          </div>
          {activeJob && <div className="runningDataset" aria-label={t('runtime.currentDataset')}>
            <span>{t('runtime.currentDataset')}</span><strong>{activeJob.originalFileName ?? activeJob.title}</strong>
            <span className="jobStatusBadge" data-status={activeJob.status}>{statusLabel(activeJob.status)}</span>
            {currentJob.observedAt && <small>{t('jobCatalog.selectedObserved')}: <time dateTime={currentJob.observedAt}>{new Date(currentJob.observedAt).toLocaleString()}</time></small>}
            {currentJob.error && <p role="status">{t('jobCatalog.selectedUnavailable')}</p>}
          </div>}
          <JobInventoryBrowser state={inventory} selectedId={activeJob?.jobId ?? null} busy={busy} onSelect={id => { void openJob(id); }} statusLabel={statusLabel} t={t} />
        </aside>
      </section>

      {activeJob && <Suspense fallback={<LoadingPanel text={t("loading.module")} />}><JobExecutionPanel
        key={activeJob.jobId} jobId={activeJob.jobId} status={activeJob.status} apiBase={apiBase}
        requestHeaders={authHeaders()} t={t} busy={busy} onBusyChange={setBusy}
        mayDiscardEdits={mayDiscardEdits} onChange={fetchJobs}
      /></Suspense>}

      {activeJob && (suggestionsLoading || suggestionsError) && <section className="glassPanel reviewLoadStatus" aria-label={t('jobWorkspace.reviewReload')}>
        {suggestionsLoading && <p role="status">{t('jobWorkspace.reviewLoading')}</p>}
        {suggestionsError && <><p role="alert">{suggestionsError}</p><p>{t('jobWorkspace.reviewRetryScope')}</p>
          <button type="button" className="secondaryAction" disabled={busy || unsavedEdits.current} onClick={() => {
            if (busy || unsavedEdits.current) { pushToast('warning', t('jobWorkspace.reviewRetryScope')); return; } review.reload();
          }}>{t('jobWorkspace.reviewReload')}</button></>}
      </section>}
      <Suspense fallback={<LoadingPanel text={t("loading.module")} />}>
        <InsightPanels
          key={activeJob?.jobId ?? "no-job"}
          draftNavigation={draftNavigation}
          onDraftNavigationHandled={draftNavigationHandled}
          apiBase={apiBase}
          activeJob={activeJob}
          suggestions={suggestionsJobId === activeJob?.jobId ? suggestions : []}
          onSubmitReview={submitReview}
          reviewMode={reviewMode}
          onReviewModeChange={mode => { if (!busy) setReviewChoice({ jobId: activeJob?.jobId ?? null, mode }); }}
          onReviewJobAccepted={acceptPagedReview}
          suggestionsLoading={suggestionsLoading || Boolean(activeJob && (activeJob.status === "awaiting_review" || activeJob.status === "completed") && suggestionsJobId !== activeJob.jobId && !suggestionsError)}
          suggestionsError={suggestionsError}
          onDownload={downloadPackage}
          onDirtyChange={reportUnsavedEdits}
          onBusyChange={setBusy}
          busy={busy}
          requestHeaders={authHeaders()}
          t={t}
        />
      </Suspense>

      <section className="glassPanel messagePanel" role="status" aria-live="polite">
        <span className="loaderDot" />
        <strong>{message}</strong>
      </section>

      </div>

      <div className="toastRegion" role="status" aria-live="polite" aria-label="Rückmeldungen">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.tone}`}>
            {toast.text}
          </div>
        ))}
      </div>

      <Suspense fallback={null}>
        <JoyrideGuide open={tourOpen} onClose={() => setTourOpen(false)} onTrack={trackEvent} />
      </Suspense>

      <Suspense fallback={null}>
        <InteractiveJoyride run={interactiveTourOpen} onClose={() => setInteractiveTourOpen(false)} onTrack={trackEvent} />
      </Suspense>

      <SodpubLocalAssistant initialContext="Dashboard" />

      <div className="srOnly">{smokeEndpointCoverage.join(" ")} SODPUB Upload Review Quality Artifact Preview Steward Approval Runtime Connector</div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LocaleBootstrap>{language => <AuthenticationGate apiBase={apiBase}><App language={language} /></AuthenticationGate>}</LocaleBootstrap>
  </React.StrictMode>
);
