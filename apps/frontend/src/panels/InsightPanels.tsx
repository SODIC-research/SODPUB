

import type { MetadataDistributionProposal } from './PublicationMetadataEditor.js';

import { lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TFunction, TranslationKey } from "../i18n.js";

import type { PublicationMetadataResponse } from './PublicationMetadataEditor.js';

import PublicationWorkflowPanel from './PublicationWorkflowPanel.js';
import ArchivalReleasePanel from './ArchivalReleasePanel.js';
import AuthenticatedResourceLink from './AuthenticatedResourceLink.js';
import LocalOperationsPanel from './LocalOperationsPanel.js';
import ServerDraftPanel, { useReviewContextRevision } from './ServerDraftPanel.js';
import WorkbenchDraftOverview from './WorkbenchDraftOverview.js';
import WorkbenchAreaNavigation from './WorkbenchAreaNavigation.js';
import InsightReadStatus, { type InsightReadRow } from './InsightReadStatus.js';
import { InsightReadPool } from './insightResources.js';
import { useInsightResource } from './useInsightResource.js';
import type { EvidenceProfileId } from '../../../../packages/core/src/evidenceProfile.js';
import { readinessRoutes, researchRoutes, reportExcludedByProfile } from './workbenchReportRoutes.js';
import { useWorkbenchAreas, type EditableWorkbenchArea } from './useWorkbenchAreas.js';
import DataDictionaryEditor from './DataDictionaryEditor.js';
import { usePublicationWorkflow } from './usePublicationWorkflow.js';
import type { PublicationWorkflowDestination } from '../../../../packages/core/src/publicationWorkflow.js';
import { type ReviewDecision, type ReviewSuggestion } from "../review.js";
import { useReviewDraft } from "../useReviewDraft.js";
import { workbenchNavigationArea, type WorkbenchDraftDestination, type WorkbenchDraftNavigation } from './workbenchDraftNavigation.js';

import WorkbenchModuleBoundary from './WorkbenchModuleBoundary.js';

const ReviewEditor = lazy(() => import('./workbenchReviewModules.js').then(module => ({ default: module.ReviewEditor })));
const PagedCsvReview = lazy(() => import('./workbenchReviewModules.js').then(module => ({ default: module.PagedCsvReview })));

const PublicationMetadataEditor = lazy(() => import('./workbenchMetadataModules.js').then(module => ({ default: module.PublicationMetadataEditor })));
const MetadataDashboard = lazy(() => import('./workbenchMetadataModules.js').then(module => ({ default: module.MetadataDashboard })));

const OntologyImports = lazy(() => import('./workbenchSemanticModules.js').then(module => ({ default: module.OntologyImports })));
const SemanticMappingEditor = lazy(() => import('./workbenchSemanticModules.js').then(module => ({ default: module.SemanticMappingEditor })));
const RowSubjectModel = lazy(() => import('./workbenchSemanticModules.js').then(module => ({ default: module.RowSubjectModel })));
const InstanceRdfExport = lazy(() => import('./workbenchSemanticModules.js').then(module => ({ default: module.InstanceRdfExport })));
const InstanceShacl = lazy(() => import('./workbenchSemanticModules.js').then(module => ({ default: module.InstanceShacl })));
const ComposedRdfExport = lazy(() => import('./workbenchSemanticModules.js').then(module => ({ default: module.ComposedRdfExport })));

const DatasetVersionLinks = lazy(() => import('./workbenchPublicationModules.js').then(module => ({ default: module.DatasetVersionLinks })));
const ObjectStorageExport = lazy(() => import('./workbenchPublicationModules.js').then(module => ({ default: module.ObjectStorageExport })));
const PublicDistribution = lazy(() => import('./workbenchPublicationModules.js').then(module => ({ default: module.PublicDistribution })));
const PublicRdfDistribution = lazy(() => import('./workbenchPublicationModules.js').then(module => ({ default: module.PublicRdfDistribution })));
const PublicDistributionStatus = lazy(() => import('./workbenchPublicationModules.js').then(module => ({ default: module.PublicDistributionStatus })));
const PortalTargets = lazy(() => import('./workbenchPublicationModules.js').then(module => ({ default: module.PortalTargets })));
const PortalRecordTargets = lazy(() => import('./workbenchPublicationModules.js').then(module => ({ default: module.PortalRecordTargets })));
const CkanPreview = lazy(() => import('./workbenchPublicationModules.js').then(module => ({ default: module.CkanPreview })));
const PiveauPublication = lazy(() => import('./workbenchPublicationModules.js').then(module => ({ default: module.PiveauPublication })));

type Job = {
  evidenceProfile?: EvidenceProfileId;
  jobId: string;
  status: string;
  title: string;
  description: string;
  originalFileName?: string;
  packagePath?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

type Suggestion = ReviewSuggestion;
type SemanticReport = {
  status: "completed";
  conforms: boolean;
  profile: string;
  engine: { name: string; version: string };
  results: Array<{ artifact: string; severity: string; focusNode: { value: string } | null; path: { value: string } | null; messages: Array<{ value: string } | null> }>;
};

type InsightPanelsProps = {
  draftNavigation?: WorkbenchDraftNavigation | null;
  onDraftNavigationHandled?: (id: string, found: boolean) => void;
  apiBase: string;
  activeJob: Job | null;
  suggestions: Suggestion[];
  onSubmitReview: (decisions: ReviewDecision[]) => Promise<void>;
  reviewMode: 'paged' | 'classic';
  onReviewModeChange: (mode: 'paged' | 'classic') => void;
  onReviewJobAccepted: (job: Job) => void;
  suggestionsLoading: boolean;
  suggestionsError: string | null;
  onDownload: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
  busy: boolean;
  requestHeaders?: Record<string, string>;
  t: TFunction;
};

type TabKey = "overview" | "evidence" | "quality" | EditableWorkbenchArea | "review" | "graph" | "readiness" | "research" | "docs";
type WorkbenchMode = "steward" | "expert";

const tabs: Array<{ id: TabKey; labelKey: Parameters<TFunction>[0] }> = [
  { id: "overview", labelKey: "tabs.overview" },
  { id: "evidence", labelKey: "tabs.evidence" },
  { id: "quality", labelKey: "tabs.quality" },
  { id: "metadata", labelKey: "tabs.metadata" },
  { id: "semantic", labelKey: "tabs.semantic" },
  { id: "publication", labelKey: "tabs.publication" },
  { id: "review", labelKey: "tabs.review" },
  { id: "graph", labelKey: "tabs.graph" },
  { id: "readiness", labelKey: "tabs.readiness" },
  { id: "research", labelKey: "tabs.research" },
  { id: "docs", labelKey: "tabs.docs" }
];

const workflowSteps = [
  { id: "upload", label: "Upload", artifact: "original/dataset.csv" },
  { id: "profile", label: "Profiling", artifact: "preview/column-profile-index.json" },
  { id: "validation", label: "Validation", artifact: "validation/quality-before.json" },
  { id: "review", label: "Review", artifact: "provenance/changeset.json" },
  { id: "metadata", label: "Metadata", artifact: "metadata/csvw-metadata.json" },
  { id: "rdf", label: "RDF", artifact: "metadata/dcat.ttl" },
  { id: "package", label: "Package", artifact: "manifest.json" }
];

const artifactGroups = [
  { title: "Dataset", match: ["original/", "improved/", "redacted/"] },
  { title: "Metadata", match: ["metadata/", "publication/", "release/"] },
  { title: "Quality", match: ["validation/", "data-quality/", "privacy/"] },
  { title: "Provenance", match: ["provenance/", "evidence/", "manifest"] },
  { title: "Graph", match: ["graph/", "rdf-store/"] },
  { title: "Operations", match: ["frontend/", "ops/", "integration/", "security/", "api/", "docs/", "cli/"] }
];

const formatConfidence = (value: unknown) => typeof value === "number" ? `${Math.round(value * 100)} %` : "n/a";
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const asArray = (value: unknown) => Array.isArray(value) ? value : [];
const formatNumber = (value: unknown) => typeof value === "number" ? `${Math.round(value * 100)} %` : "n/a";
const getScoreLabel = (value: unknown) => typeof value === "number" ? `${Math.round(value * 100)}%` : "n/a";

const titleize = (value: string) => value
  .replace(/([a-z])([A-Z])/g, "$1 $2")
  .replace(/[-_./]+/g, " ")
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getArtifactEntries = (artifactIndex: unknown) => {
  if (!isRecord(artifactIndex)) return [] as Array<{ key: string; path: string; label: string }>;
  const entries = isRecord(artifactIndex.artifacts) ? Object.entries(artifactIndex.artifacts) : Object.entries(artifactIndex);
  return entries
    .filter(([, value]) => typeof value === "string")
    .map(([key, value]) => ({ key, path: String(value), label: titleize(key) }));
};

const compactObjectStats = (value: unknown) => {
  if (!isRecord(value)) return [];
  return Object.entries(value)
    .filter(([, item]) => typeof item === "number" || typeof item === "string" || typeof item === "boolean")
    .slice(0, 6);
};

const findStringValue = (source: unknown, keys: string[]) => {
  if (!isRecord(source)) return "";
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value) && value.length > 0) return value.map(String).join(", ");
  }
  return "";
};

const resolveGateState = (value: unknown) => {
  if (!isRecord(value)) return "unknown";
  const candidates = [value.ready, value.passed, value.readyForPublication, value.readyForPublicRelease, value.readyForDeployment, value.acceptedForRelease];
  if (candidates.some((item) => item === true)) return "ready";
  if (candidates.some((item) => item === false)) return "review";
  return "available";
};

const getPrimaryTask = (job: Job | null, suggestions: Suggestion[], t: TFunction) => {
  if (!job) return { title: t("task.select.title"), detail: t("task.select.detail") };
  if (job.status === "awaiting_review") {
    return { title: t("task.review.title"), detail: `${suggestions.length} ${t("task.review.detail")}` };
  }
  if (job.status === "completed") {
    return { title: t("task.release.title"), detail: t("task.release.detail") };
  }
  if (job.status === "failed") {
    return { title: t("task.failed.title"), detail: t("task.failed.detail") };
  }
  return { title: t("task.running.title"), detail: t("task.running.detail") };
};

function StatusBadge({ state }: { state: string }) {
  return <span className={`statusPill ${state === "ready" ? "success" : state === "review" ? "warning" : ""}`}>{state}</span>;
}

function EmptyState({ children }: { children: string }) {
  return <p className="muted emptyState">{children}</p>;
}

function JsonPreview({ value }: { value: unknown }) {
  return <pre className="jsonPreview">{JSON.stringify(value, null, 2).slice(0, 1200)}</pre>;
}

export default function InsightPanels({ apiBase, activeJob, suggestions, onSubmitReview, reviewMode, onReviewModeChange, onReviewJobAccepted, suggestionsLoading, suggestionsError, onDownload, onDirtyChange, onBusyChange, busy, requestHeaders = {}, t, draftNavigation, onDraftNavigationHandled }: InsightPanelsProps) {
  const localDraft = useReviewDraft(apiBase, reviewMode === 'classic' ? activeJob?.jobId : undefined, reviewMode === 'classic' ? activeJob?.status : undefined, suggestions, suggestionsLoading, suggestionsError);
  const { drafts } = localDraft;
  const pagedContext = JSON.stringify([apiBase, activeJob?.jobId, activeJob?.status, requestHeaders]);
  const [pagedDirty, setPagedDirty] = useState(false), [pagedCounts, setPagedCounts] = useState<{ key: string; total: number; remaining: number } | null>(null);
  const reportPagedCounts = useCallback((total: number, remaining: number) => setPagedCounts({ key: pagedContext, total, remaining }), [pagedContext]);
  useEffect(() => { setPagedDirty(false); }, [pagedContext, reviewMode]);
  const reviewContextRevision = useReviewContextRevision(JSON.stringify(suggestions));
  const classicReviewEditor = <>
    {activeJob && <ServerDraftPanel jobBase={`${apiBase}/api/jobs/${activeJob.jobId}`} headers={requestHeaders} kind="csv-review"
      contextRevision={!suggestionsLoading && !suggestionsError ? reviewContextRevision : undefined} data={drafts} validate={localDraft.validateServer} onRestore={localDraft.restoreServer}
      disabled={busy || localDraft.loading} canEdit={activeJob.status === 'awaiting_review' && !suggestionsLoading && !suggestionsError} onBusyChange={onBusyChange} t={t} />}
    {activeJob && localDraft.storageError && <p role="alert">{t("review.localDraftError")}</p>}
    {activeJob?.status === "awaiting_review" && !localDraft.loading && <div>
      <p>{t("review.localDraftInfo")}</p>
      {localDraft.incompatible && <p role="alert">{t("review.localDraftIncompatible")}</p>}
      {localDraft.recovery && <p role="status">{t("review.localDraftAvailable")}</p>}
      {localDraft.recovery && <button type="button" disabled={busy} onClick={localDraft.restore}>{t("review.restoreDraft")}</button>}
      <button type="button" disabled={busy} onClick={() => { if (window.confirm(t("review.deleteDraftConfirm"))) localDraft.discard(); }}>{t("review.deleteDraft")}</button>
    </div>}
    <ReviewEditor suggestions={suggestions} drafts={drafts} onChange={localDraft.change} onSetAll={localDraft.setAll} onSubmit={onSubmitReview} canReview={activeJob?.status === "awaiting_review"} completed={activeJob?.status === "completed"} busy={busy} blocked={localDraft.recovery || localDraft.incompatible} loading={localDraft.loading} error={suggestionsError} t={t} />
  </>;
  const reviewCompleted = activeJob?.status === "completed";
  const openSuggestions = reviewCompleted ? 0 : reviewMode === 'paged' ? pagedCounts?.key === pagedContext ? pagedCounts.remaining : '—' : suggestions.length;
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [mode, setMode] = useState<WorkbenchMode>(() => {
    const stored = window.localStorage.getItem("sodpub-workbench-mode");
    return stored === "expert" ? "expert" : "steward";
  });
  const jobId = activeJob?.jobId;
  const workbench = useRef<HTMLElement>(null);
  const [draftDestination, setDraftDestination] = useState<WorkbenchDraftNavigation | null>(null);
  const jobBase = jobId ? `${apiBase}/api/jobs/${jobId}` : null;
  const editorContext = JSON.stringify([jobBase, requestHeaders]);
  const activeEditorArea: EditableWorkbenchArea | null = mode === 'steward' ? 'metadata' : activeTab === 'metadata' || activeTab === 'semantic' || activeTab === 'publication' ? activeTab : null;
  const mountedAreas = useWorkbenchAreas(editorContext, reviewCompleted ? activeEditorArea : null);
  useEffect(() => { setDraftDestination(null); }, [editorContext]);
  const [metadataRevision, setMetadataRevision] = useState(0);
  const [resourcePool] = useState(() => new InsightReadPool());
  const [resourceRefresh, setResourceRefresh] = useState(0);
  const [metadataDirty, setMetadataDirty] = useState(false);
  const [mappingDirty, setMappingDirty] = useState(false);
  const [rowModelEditDirty, setRowModelDirty] = useState(false), [ontologyDirty, setOntologyDirty] = useState(false);
  const rowModelDirty = rowModelEditDirty || ontologyDirty;
  const [instanceRdfDirty, setRdfDirty] = useState(false), [compositionDirty, setCompositionDirty] = useState(false);
  const [instanceShaclDirty, setInstanceShaclDirty] = useState(false);
  const rdfDirty = instanceRdfDirty || compositionDirty || instanceShaclDirty;
  const [workflowDirty, setWorkflowDirty] = useState(false);
  const [ckanDirty, setCkanDirty] = useState(false), [piveauDirty, setPiveauDirty] = useState(false);
  const portalFormsDirty = ckanDirty || piveauDirty;
  const [csvDistributionDirty, setDistributionDirty] = useState(false), [rdfDistributionDirty, setRdfDistributionDirty] = useState(false);
  const distributionDirty = csvDistributionDirty || rdfDistributionDirty;
  const [distributionProposal, setDistributionProposal] = useState<MetadataDistributionProposal | null>(null);
  const [portalTargetsDirty, setPortalTargetsDirty] = useState(false);
  const [versionLinksDirty, setVersionLinksDirty] = useState(false);
  const [portalRecordsDirty, setPortalRecordsDirty] = useState(false);
  const declarationsDirty = portalTargetsDirty || versionLinksDirty || portalRecordsDirty;
  const [dictionaryDirty, setDictionaryDirty] = useState(false);
  const [archiveDirty, setArchiveDirty] = useState(false);
  const [operationsPending, setOperationsPending] = useState(false);
  const [operationsDirty, setOperationsDirty] = useState(false);
  useEffect(() => { if (!reviewCompleted) { setOperationsPending(false); setOperationsDirty(false); } }, [jobId, reviewCompleted]);
  const reviewDirty = reviewMode === 'paged' ? pagedDirty : activeJob?.status === "awaiting_review" && suggestions.some((suggestion) => {
    const draft = drafts[suggestion.id];
    return draft && (draft.accepted !== null || draft.rationale !== "" || draft.newValue !== suggestion.newValue);
  });
  const reviewEditor = <>
    <div className="reviewModeSwitch"><p>{t('csvPaged.modeScope')}</p><button type="button" className="ghostAction" disabled={busy} onClick={() => {
      if (!reviewDirty || window.confirm(t('review.discardWarning'))) onReviewModeChange(reviewMode === 'paged' ? 'classic' : 'paged');
    }}>{t(reviewMode === 'paged' ? 'csvPaged.classic' : 'csvPaged.paged')}</button></div>
    <WorkbenchModuleBoundary key={pagedContext + '-' + reviewMode} title={t('tabs.review')} loading={t('loading.module')} error={t('workAreas.loadError')}>
    {reviewMode === 'paged' && activeJob ? <PagedCsvReview key={pagedContext} apiBase={apiBase} jobId={activeJob.jobId} status={activeJob.status}
      headers={requestHeaders} busy={busy} onBusyChange={onBusyChange} onDirtyChange={setPagedDirty} onCounts={reportPagedCounts} onAccepted={onReviewJobAccepted} t={t} /> : classicReviewEditor}
    </WorkbenchModuleBoundary>
  </>;
  useEffect(() => {
    onDirtyChange(Boolean(reviewDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || dictionaryDirty || archiveDirty || operationsDirty || ckanDirty || piveauDirty || distributionDirty || declarationsDirty));
    return () => onDirtyChange(false);
  }, [reviewDirty, metadataDirty, mappingDirty, rowModelDirty, rdfDirty, workflowDirty, dictionaryDirty, archiveDirty, operationsDirty, ckanDirty, piveauDirty, distributionDirty, declarationsDirty, onDirtyChange]);
  useEffect(() => setMappingDirty(false), [jobId]);
  useEffect(() => setMetadataDirty(false), [jobId]);
  const evidenceRevision = `${activeJob?.status}:${metadataRevision}`;
  const resourceRevision = JSON.stringify([evidenceRevision, resourceRefresh]);
  // Keep the ordinary workflow observation available while a portal edits its own form; action guards below include the other dirty forms.
  const externalDirty = Boolean(reviewDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || dictionaryDirty || operationsDirty || distributionDirty || declarationsDirty);
  const workflow = usePublicationWorkflow(jobBase, activeJob?.status, requestHeaders, evidenceRevision, externalDirty, operationsPending);
  const navigateWorkflow = (destination: PublicationWorkflowDestination) => {
    cancelDraftNavigation();
    if (jobId) setDraftDestination({ id: crypto.randomUUID(), jobId, kind: 'workflow', workflow: destination });
  };
  const navigateDraft = (kind: WorkbenchDraftDestination) => {
    if (kind === 'csv-review' && reviewMode === 'paged') {
      if (pagedDirty && !window.confirm(t('review.discardWarning'))) return;
      onReviewModeChange('classic');
    }
    if (jobId) setDraftDestination({ id: crypto.randomUUID(), jobId, kind });
  };
  useEffect(() => {
    if (draftNavigation && draftNavigation.jobId === jobId) setDraftDestination(draftNavigation);
  }, [draftNavigation?.id, jobId]);
  useEffect(() => {
    if (!draftDestination || draftDestination.jobId !== jobId || !workbench.current) return;
    const root = workbench.current, request = draftDestination;
    const destination = request.kind === 'workflow' ? request.workflow : null;
    const area = workbenchNavigationArea(request);
    if (area && area !== 'review' && !reviewCompleted) { setDraftDestination(null); onDraftNavigationHandled?.(request.id, false); return; }
    if (area) { setMode('expert'); setActiveTab(area); }
    let finished = false;
    const finish = (found: boolean) => {
      if (finished) return; finished = true;
      observer.disconnect(); window.clearTimeout(timeout);
      setDraftDestination(null); onDraftNavigationHandled?.(request.id, found);
    };
    const reveal = () => {
      const element = destination === 'execution'
        ? root.closest('.mainContent')?.querySelector<HTMLElement>(`.executionPanel[data-job-id="${request.jobId}"]`)
        : destination ? root.querySelector<HTMLElement>(destination === 'review' ? '.reviewEditor'
          : destination === 'operations' ? '.localOperationsPanel'
          : ['approvals', 'package', 'archives'].includes(destination) ? '#workflow-' + destination : '#workflow-destination-' + destination)
        : request.kind === 'area' ? root.querySelector<HTMLElement>('#workbench-area-' + request.area)
        : request.kind === 'overview' ? root.querySelector<HTMLElement>('.draftOverview')
        : root.querySelector<HTMLElement>('#workbench-draft-' + request.kind);
      if (!element || element.closest('[hidden]')) return;
      for (let ancestor = element.parentElement; ancestor && root.contains(ancestor); ancestor = ancestor.parentElement) {
        if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
      }
      if (element instanceof HTMLDetailsElement) element.open = true;
      const focus = element instanceof HTMLDetailsElement ? element.querySelector<HTMLElement>(':scope > summary')
        : element.querySelector<HTMLElement>('h2, h3, h4') ?? element;
      if (focus) { if (!focus.hasAttribute('tabindex') && focus.tagName !== 'SUMMARY') focus.tabIndex = -1; focus.focus({ preventScroll: true }); }
      element.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
      finish(true);
    };
    const observer = new MutationObserver(reveal);
    const timeout = window.setTimeout(() => finish(false), 15_000);
    observer.observe(destination === 'execution' ? root.closest('.mainContent') ?? root : root,
      { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    const frame = window.requestAnimationFrame(reveal);
    return () => { finished = true; observer.disconnect(); window.clearTimeout(timeout); window.cancelAnimationFrame(frame); };
  }, [draftDestination, jobId, reviewCompleted, onDraftNavigationHandled]);
  const cancelDraftNavigation = () => {
    if (!draftDestination) return;
    setDraftDestination(null); onDraftNavigationHandled?.(draftDestination.id, true);
  };
  const openEditorArea = (area: EditableWorkbenchArea) => {
    cancelDraftNavigation(); if (jobId) setDraftDestination({ id: crypto.randomUUID(), jobId, kind: 'area', area });
  };

  const expertView = (tab: TabKey) => mode === 'expert' && activeTab === tab;
  const summaryView = mode === 'steward' || expertView('overview');
  const qualityView = summaryView || expertView('quality');
  const resourceUrl = (requested: boolean, suffix: string) => jobBase && requested ? jobBase + '/' + suffix : null;
  const artifactIndex = useInsightResource<unknown>(resourcePool, resourceUrl(summaryView || expertView('evidence'), 'artifacts'), requestHeaders, resourceRevision);
  const artifactAccess = useInsightResource<unknown>(resourcePool, resourceUrl(expertView('evidence'), 'artifacts/access'), requestHeaders, resourceRevision);
  const validation = useInsightResource<unknown>(resourcePool, resourceUrl(expertView('quality'), 'validation'), requestHeaders, resourceRevision);
  const preview = useInsightResource<unknown>(resourcePool, resourceUrl(expertView('graph'), 'preview'), requestHeaders, resourceRevision);
  const dictionary = useInsightResource<unknown>(resourcePool, resourceUrl(mode === 'steward' || expertView('review'), 'data-dictionary'), requestHeaders, resourceRevision);
  const metadata = useInsightResource<PublicationMetadataResponse>(resourcePool, resourceUrl(reviewCompleted, 'publication-metadata'), requestHeaders, resourceRevision);
  const steward = useInsightResource<unknown>(resourcePool, resourceUrl(expertView('review'), 'steward-workbench'), requestHeaders, resourceRevision);
  const graph = useInsightResource<unknown>(resourcePool, resourceUrl(expertView('graph'), 'neo4j'), requestHeaders, resourceRevision);
  const observability = useInsightResource<unknown>(resourcePool, resourceUrl(expertView('readiness'), 'observability'), requestHeaders, resourceRevision);
  const qualityBefore = useInsightResource<unknown>(resourcePool, resourceUrl(qualityView, 'artifact/validation/quality-before.json'), requestHeaders, resourceRevision);
  const qualityAfter = useInsightResource<unknown>(resourcePool, resourceUrl(qualityView, 'artifact/validation/quality-after.json'), requestHeaders, resourceRevision);
  const qualityDelta = useInsightResource<unknown>(resourcePool, resourceUrl(expertView('quality'), 'artifact/validation/quality-delta.json'), requestHeaders, resourceRevision);
  const semantic = useInsightResource<SemanticReport>(resourcePool, resourceUrl(reviewCompleted && expertView('quality'), 'artifact/validation/shacl-validation.json'), requestHeaders, resourceRevision);
  const runLog = useInsightResource<unknown>(resourcePool, resourceUrl(expertView('overview') || expertView('research'), 'artifact/provenance/bpmn-run-log.json'), requestHeaders, resourceRevision);
  // These fixed route inventories keep hook order stable; inactive views pass null instead of starting requests.
  // Keep fixed hook order even when the selected profile intentionally omits a report.
  const readiness = readinessRoutes.map(route => {
    const excluded = reportExcludedByProfile(activeJob?.evidenceProfile, route);
    return { ...route, excluded, state: useInsightResource<unknown>(resourcePool, resourceUrl(expertView('readiness') && !excluded, route.path), requestHeaders, resourceRevision) };
  });
  const research = researchRoutes.map(route => {
    const excluded = reportExcludedByProfile(activeJob?.evidenceProfile, route);
    return { ...route, excluded, state: useInsightResource<unknown>(resourcePool, resourceUrl(expertView('research') && !excluded, route.path), requestHeaders, resourceRevision) };
  });
  const resourceLabel = (name: string) => t(('insightReads.' + name) as TranslationKey);
  const resourceRows: InsightReadRow[] = [
    { label: resourceLabel('artifacts'), state: artifactIndex }, { label: resourceLabel('artifactAccess'), state: artifactAccess },
    { label: resourceLabel('validation'), state: validation }, { label: resourceLabel('preview'), state: preview }, { label: resourceLabel('dictionary'), state: dictionary },
    { label: resourceLabel('metadata'), state: metadata }, { label: resourceLabel('steward'), state: steward }, { label: resourceLabel('graph'), state: graph },
    { label: resourceLabel('observability'), state: observability }, { label: resourceLabel('qualityBefore'), state: qualityBefore }, { label: resourceLabel('qualityAfter'), state: qualityAfter },
    { label: resourceLabel('qualityDelta'), state: qualityDelta }, { label: resourceLabel('semantic'), state: semantic }, { label: resourceLabel('runLog'), state: runLog },
    ...readiness.map(row => ({ label: row.label, state: row.state })), ...research.map(row => ({ label: row.label, state: row.state }))
  ];
  const resourceRefreshBlocked = Boolean(busy || operationsPending || operationsDirty || reviewDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || dictionaryDirty || archiveDirty || portalFormsDirty || distributionDirty || declarationsDirty);

  const artifactEntries = useMemo(() => getArtifactEntries(artifactIndex.data), [artifactIndex.data]);
  const groupedArtifacts = artifactGroups.map((group) => ({
    ...group,
    entries: artifactEntries.filter((entry) => group.match.some((prefix) => entry.path.startsWith(prefix) || entry.path === prefix))
  }));

  const qualityMetrics = useMemo(() => {
    const beforeReport = isRecord(qualityBefore.data) ? qualityBefore.data : {};
    const afterReport = isRecord(qualityAfter.data) ? qualityAfter.data : {};
    const before: Record<string, unknown> = { ...beforeReport, dataQuality: isRecord(beforeReport.metrics) ? beforeReport.metrics.dataQuality : null };
    const after: Record<string, unknown> = { ...afterReport, dataQuality: isRecord(afterReport.metrics) ? afterReport.metrics.dataQuality : null };
    const keys = Array.from(new Set(["overall", "technical", "completeness", "consistency", "metadata", ...Object.keys(before), ...Object.keys(after)]));
    return keys
      .filter((key) => typeof before[key] === "number" || typeof after[key] === "number")
      .slice(0, 8)
      .map((key) => ({
        key,
        before: typeof before[key] === "number" ? before[key] as number : null,
        after: typeof after[key] === "number" ? after[key] as number : null
      }));
  }, [qualityBefore.data, qualityAfter.data]);

  const runSteps = useMemo(() => {
    if (!isRecord(runLog.data)) return [];
    const candidates = [runLog.data.steps, runLog.data.events, runLog.data.activities, runLog.data.log];
    return candidates.flatMap((item) => asArray(item)).filter(isRecord).slice(0, 8);
  }, [runLog.data]);

  useEffect(() => {
    window.localStorage.setItem("sodpub-workbench-mode", mode);
  }, [mode]);

  const primaryTask = activeJob?.status === "completed" ? {
    title: workflow.data?.next ? t(`workflow.destination.${workflow.data.next}`) : t("workflow.title"),
    detail: externalDirty ? t("workflow.dirty") : workflow.error ? t("workflow.error") : workflow.loading ? t("workflow.loading")
      : workflow.data?.next === "approvals" ? t("workflow.approval.scope") : workflow.data?.next === "package" ? t("workflow.package.scope")
        : workflow.data?.next === "metadata" ? t("workflow.reason.metadata") : t("workflow.portal.scope")
  } : getPrimaryTask(activeJob, suggestions, t);
  const afterScore = isRecord(qualityAfter.data) ? qualityAfter.data.overall : null;
  const beforeScore = isRecord(qualityBefore.data) ? qualityBefore.data.overall : null;
  const metadataReady = workflow.data?.stages.find(stage => stage.id === "metadata")?.status === "complete";
  const releaseReady = workflow.data?.targets.some(target => target.status === "ready") === true;
  const privacyStatus = workflow.data?.stages.find(stage => stage.id === "privacy")?.status;
  const privacyReady = privacyStatus === "complete" || privacyStatus === "not-required";
  const metadataStats = compactObjectStats(isRecord(metadata.data) ? metadata.data.completenessReport : null);
  const dictionaryStats = compactObjectStats(isRecord(dictionary.data) ? dictionary.data.completenessReport : null);
  const metadataDraft = isRecord(metadata.data) && isRecord(metadata.data.draft) ? metadata.data.draft : {};
  const portalTitle = findStringValue(metadataDraft, ["title", "name"]) || activeJob?.title || t("portal.missing");
  const portalDescription = findStringValue(metadataDraft, ["description", "abstract"]) || activeJob?.description || t("portal.missing");
  const portalPublisher = findStringValue(metadataDraft, ["publisher", "creator", "organization"]) || t("portal.missing");
  const portalLicense = findStringValue(metadataDraft, ["license", "rights"]) || t("portal.missing");
  const portalTags = findStringValue(metadataDraft, ["keywords", "tags", "themes"]) || "open-data, csv, sodpub";
  const portalDownload = activeJob?.originalFileName ?? "dataset_improved.csv";
  const approvalTone = activeJob?.status === "failed" ? "red" : releaseReady ? "green" : "yellow";
  const approvalLabel = approvalTone === "green" ? t("approval.green") : approvalTone === "red" ? t("approval.red") : t("approval.yellow");
  const wizardSteps = [
    { label: t("wizard.step.dataset"), done: Boolean(activeJob), current: !activeJob },
    { label: t("wizard.step.suggestions"), done: reviewCompleted, current: activeJob?.status === "awaiting_review" },
    { label: t("wizard.step.metadata"), done: metadataReady, current: reviewCompleted && !metadataReady },
    { label: t("wizard.step.privacy"), done: privacyReady, current: metadataReady && !privacyReady },
    { label: t("workflow.portalPrerequisites"), done: releaseReady, current: !releaseReady && metadataReady && privacyReady }
  ];
  const stewardChecks = [
    { label: t("check.quality"), value: getScoreLabel(afterScore), detail: beforeScore !== null ? `${getScoreLabel(beforeScore)} ${t("steward.before")}` : t("check.waitingAnalysis"), state: typeof afterScore === "number" && afterScore >= 0.8 ? "ready" : "review" },
    { label: t("check.suggestions"), value: `${openSuggestions}`, detail: reviewCompleted ? t("check.noOpenSuggestions") : t("check.reviewRequired"), state: reviewCompleted ? "ready" : "review" },
    { label: t("check.metadata"), value: metadataReady ? t("check.ready") : t("check.open"), detail: metadataStats[0] ? `${titleize(metadataStats[0][0])}: ${String(metadataStats[0][1])}` : t("check.waitingArtifacts"), state: metadataReady ? "ready" : "review" },
    { label: t("check.privacy"), value: privacyReady ? t("check.checked") : t("check.open"), detail: privacyStatus ? t(`workflow.status.${privacyStatus}`) : t("check.waitingReview"), state: privacyReady ? "ready" : "review" },
    { label: t("check.publication"), value: releaseReady ? t("check.ready") : t("check.open"), detail: activeJob?.status === "completed" ? t("check.packageAvailable") : t("check.pipelineIncomplete"), state: releaseReady ? "ready" : "review" }
  ];

  const downloadLink = (path: string) => jobBase ? `${jobBase}/artifacts/file?path=${encodeURIComponent(path)}` : "#";
  const artifactUrl = jobBase ? `${jobBase}/artifacts` : "#";
  const reportUrl = jobBase ? `${jobBase}/report` : "#";

  return (
    <section className="workbenchPanel glassPanel" aria-label="SODPUB Workbench" ref={workbench}>
      <div className="workbenchHeader">
        <div>
          <p className="eyebrow">{t("workbench.eyebrow")}</p>
          <h2>{mode === "steward" ? t("mode.steward") : t("workbench.expert")}</h2>
        </div>
        <div className="workbenchMeta">
          <StatusBadge state={activeJob?.status ?? "kein Job"} />
          <span>{activeJob?.originalFileName ?? t("workbench.noDataset")}</span>
        </div>
      </div>

      {jobBase && <WorkbenchAreaNavigation active={activeEditorArea} completed={reviewCompleted} t={t} onOpen={openEditorArea}
        dirty={{ metadata: metadataDirty, semantic: mappingDirty || rowModelDirty || rdfDirty, publication: portalFormsDirty || distributionDirty || declarationsDirty }} />}
      {jobBase && mode === 'expert' && ['evidence', 'readiness', 'research'].includes(activeTab) && (
        <p className="muted"><strong>{t('evidenceProfile.label')}: {t(activeJob?.evidenceProfile === 'dataset' ? 'evidenceProfile.dataset' : 'evidenceProfile.full')}.</strong>{' '}
          {activeJob?.evidenceProfile === 'dataset' && t('evidenceProfile.referenceScope')}</p>
      )}
      {jobBase && <InsightReadStatus rows={resourceRows} blocked={resourceRefreshBlocked} t={t} onRefresh={() => { if (!resourceRefreshBlocked) setResourceRefresh(value => value + 1); }} />}
      {jobBase && <WorkbenchDraftOverview key={'draft-overview-' + jobId} jobBase={jobBase} headers={requestHeaders} revision={evidenceRevision}
        completed={reviewCompleted} busy={busy} onNavigate={navigateDraft} t={t} />}
      {jobBase && reviewCompleted && <LocalOperationsPanel key={'operations-' + jobId} jobBase={jobBase} headers={requestHeaders} refreshKey={evidenceRevision} t={t}
        onOpenComposition={() => navigateWorkflow('composition')}
        onPendingChange={setOperationsPending} onBusyChange={onBusyChange} onDirtyChange={setOperationsDirty} onRefresh={() => setMetadataRevision(value => value + 1)}
        disabled={busy || reviewDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || declarationsDirty || distributionDirty || dictionaryDirty || archiveDirty || portalFormsDirty} />}
      {jobBase && <PublicationWorkflowPanel key={jobId} jobBase={jobBase} data={workflow.data} error={workflow.error} loading={workflow.loading}
        dirty={externalDirty || archiveDirty || ckanDirty || piveauDirty} busy={busy || operationsPending} headers={requestHeaders} t={t} onNavigate={navigateWorkflow} onBusyChange={onBusyChange}
        refreshKey={evidenceRevision} onOpenModeling={() => navigateDraft('row-model')}
        onDirtyChange={setWorkflowDirty} onRefresh={() => { workflow.refresh(); setMetadataRevision(value => value + 1); }} />}
      {jobBase && reviewCompleted && <>
        <DataDictionaryEditor key={'dictionary-editor-' + jobId} jobBase={jobBase} headers={requestHeaders} revision={evidenceRevision}
          disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || declarationsDirty || distributionDirty || archiveDirty || portalFormsDirty} t={t}
          onDirtyChange={setDictionaryDirty} onBusyChange={onBusyChange} onChanged={() => setMetadataRevision(value => value + 1)} />
        <ArchivalReleasePanel key={'archive-' + jobId} jobBase={jobBase} headers={requestHeaders} revision={evidenceRevision}
          dirty={externalDirty || workflowDirty || portalFormsDirty} busy={busy || operationsPending} canCreate={workflow.data?.access.refreshPackage === true} t={t}
          onDirtyChange={setArchiveDirty} onBusyChange={onBusyChange} onChanged={() => setMetadataRevision(value => value + 1)} />
      </>}

      <div className="modeSwitch" role="group" aria-label="Workbench Modus">
        <button type="button" className={mode === "steward" ? "active" : ""} onClick={() => { cancelDraftNavigation(); setMode("steward"); }}>
          {t("mode.steward")}
        </button>
        <button type="button" className={mode === "expert" ? "active" : ""} onClick={() => { cancelDraftNavigation(); setMode("expert"); }}>
          {t("mode.expert")}
        </button>
      </div>

      {mode === "expert" && (
        <div className="tabBar" role="tablist" aria-label="Workbench Bereiche">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              disabled={!reviewCompleted && ['metadata', 'semantic', 'publication'].includes(tab.id)}
              className={activeTab === tab.id ? "active" : ""}
              onClick={() => { cancelDraftNavigation(); setActiveTab(tab.id); }}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>
      )}

      {mode === "steward" && (
        <div className="stewardDashboard">
          <article className="stewardHero">
            <div>
              <p className="eyebrow">{t("steward.nextTask")}</p>
              <h3>{primaryTask.title}</h3>
              <p>{primaryTask.detail}</p>
            </div>
            <div className="stewardActions">
              {activeJob?.status === "awaiting_review" ? (
                <button type="button" className="primaryAction" onClick={() => document.querySelector(".reviewEditor")?.scrollIntoView({ behavior: "smooth", block: "start" })} disabled={busy}>
                  {t("review.open")}
                </button>
              ) : activeJob?.status === "completed" ? (
                <button type="button" className="primaryAction" disabled={!workflow.data?.next} onClick={() => { if (workflow.data?.next) navigateWorkflow(workflow.data.next); }}>
                  {t("workflow.next")}
                </button>
              ) : (
                <button type="button" className="secondaryAction" onClick={() => setMode("expert")}>
                  {t("steward.details")}
                </button>
              )}
              <button type="button" className="ghostAction" onClick={() => {
                setMode("expert");
                setActiveTab("review");
              }}>
                {t("steward.expertReview")}
              </button>
            </div>
          </article>

          <div className={`approvalSignal ${approvalTone}`}>
            <span>{t("approval.caption")}</span>
            <strong>{approvalLabel}</strong>
            <small>{primaryTask.detail}</small>
          </div>

          <article className="stewardWizard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">{t("study.path")}</p>
                <h3>{t("wizard.title")}</h3>
              </div>
            </div>
            <ol>
              {wizardSteps.map((step, index) => (
                <li key={step.label} className={step.done ? "done" : step.current ? "current" : ""}>
                  <span>{index + 1}</span>
                  <strong>{step.label}</strong>
                  <small>{step.done ? t("wizard.done") : step.current ? t("wizard.current") : t("wizard.open")}</small>
                </li>
              ))}
            </ol>
          </article>

          <div className="stewardCheckGrid">
            {stewardChecks.map((check) => (
              <article key={check.label} className={`stewardCheck ${check.state === "ready" ? "ready" : "review"}`}>
                <span>{check.label}</span>
                <strong>{check.value}</strong>
                <small>{check.detail}</small>
              </article>
            ))}
          </div>

          <p className="muted">{t("quality.methodNote")}</p>
          <div className="stewardColumns">
            <article className="insightCard">
              <div className="sectionHeader">
                <div>
                  <p className="eyebrow">{t("steward.review")}</p>
                  <h3>{t("steward.changes")}</h3>
                </div>
                <span className="statusPill">{openSuggestions} {t("steward.open")}</span>
              </div>
              {reviewEditor}
            </article>

            <article className="insightCard portalPreview">
              <div className="sectionHeader">
                <div>
                  <p className="eyebrow">Portal</p>
                  <h3>{t("portal.title")}</h3>
                </div>
              </div>
              <p className="muted">{t("portal.subtitle")}</p>
              <div className="portalCard">
                <strong>{portalTitle}</strong>
                <p>{portalDescription}</p>
                <dl>
                  <div><dt>{t("portal.publisher")}</dt><dd>{portalPublisher}</dd></div>
                  <div><dt>{t("portal.license")}</dt><dd>{portalLicense}</dd></div>
                  <div><dt>{t("portal.tags")}</dt><dd>{portalTags}</dd></div>
                  <div><dt>{t("portal.download")}</dt><dd>{portalDownload}</dd></div>
                </dl>
              </div>
            </article>

            <article className="insightCard">
              <div className="sectionHeader">
                <div>
                  <p className="eyebrow">{t("steward.release")}</p>
                  <h3>{t("steward.releaseStatus")}</h3>
                </div>
                <StatusBadge state={releaseReady ? "ready" : "review"} />
              </div>
              <div className="releaseSteps">
                <span className={activeJob ? "done" : ""}>{t("release.dataset")}</span>
                <span className={qualityAfter.status === "ready" ? "done" : ""}>{t("release.quality")}</span>
                <span className={metadataReady ? "done" : ""}>{t("release.metadata")}</span>
                <span className={activeJob?.status === "completed" ? "done" : ""}>{t("release.package")}</span>
              </div>
            </article>

            <article className="insightCard">
              <div className="sectionHeader">
                <div>
                  <p className="eyebrow">{t("steward.quality")}</p>
                  <h3>{t("steward.simpleOverview")}</h3>
                </div>
              </div>
              <div className="scoreGrid">
                <div className="scoreCard">
                  <span>{t("steward.current")}</span>
                  <strong>{getScoreLabel(afterScore)}</strong>
                  <small>{getScoreLabel(beforeScore)} {t("steward.before")}</small>
                </div>
                <div className="scoreCard">
                  <span>{t("steward.artifacts")}</span>
                  <strong>{artifactEntries.length}</strong>
                  <small>Evidence Package</small>
                </div>
              </div>
            </article>

            <article className="insightCard">
              <div className="sectionHeader">
                <div>
                  <p className="eyebrow">DCAT</p>
                  <h3>{t("metadata.title")}</h3>
                </div>
                <StatusBadge state={metadataReady ? "ready" : "review"} />
              </div>
              <p className="muted">{t("metadata.subtitle")}</p>
              <div className="metadataChecklist">
                <span><strong>{t("upload.datasetTitle")}</strong>{portalTitle}</span>
                <span><strong>{t("metadata.description")}</strong>{portalDescription}</span>
                <span><strong>{t("portal.license")}</strong>{portalLicense}</span>
                <span><strong>{t("metadata.contact")}</strong>{findStringValue(metadataDraft, ["contact", "contactPoint", "maintainer"]) || t("portal.missing")}</span>
              </div>
            </article>

            <article className="insightCard">
              <div className="sectionHeader">
                <div>
                  <p className="eyebrow">Privacy</p>
                  <h3>{t("privacy.title")}</h3>
                </div>
                <StatusBadge state={privacyReady ? "ready" : "review"} />
              </div>
              <p className="muted">{t("privacy.subtitle")}</p>
              <div className="privacySummary">
                <div><span>{t("privacy.status")}</span><strong>{privacyStatus ? t(`workflow.status.${privacyStatus}`) : t("check.waitingReview")}</strong></div>
                <div><span>{t("privacy.recommendation")}</span><strong>{t("privacy.recommendationText")}</strong></div>
              </div>
            </article>

            {activeJob?.status === "completed" && (
              <article className="insightCard completionCard">
                <div className="sectionHeader">
                  <div>
                    <p className="eyebrow">Complete</p>
                    <h3>{t("success.title")}</h3>
                  </div>
                  <StatusBadge state="ready" />
                </div>
                <p>{t("success.body")}</p>
                <div className="artifactActions">
                  <button type="button" className="primaryAction" onClick={onDownload}>{t("button.package")}</button>
                  <AuthenticatedResourceLink className="softLink" href={reportUrl} headers={requestHeaders} disabled={!jobId} t={t}>{t("steward.report")}</AuthenticatedResourceLink>
                </div>
              </article>
            )}

            <article className="insightCard userStudyCard">
              <div className="sectionHeader">
                <div>
                  <p className="eyebrow">Study</p>
                  <h3>{t("study.title")}</h3>
                </div>
              </div>
              <p>{t("study.body")}</p>
              <div className="releaseSteps">
                {wizardSteps.map((step) => <span key={step.label} className={step.done ? "done" : ""}>{step.label}</span>)}
              </div>
            </article>

            <article className="insightCard">
              <div className="sectionHeader">
                <div>
                  <p className="eyebrow">Details</p>
                  <h3>{t("steward.detailsEvidence")}</h3>
                </div>
              </div>
              <div className="artifactActions">
                <AuthenticatedResourceLink className="softLink" href={reportUrl} headers={requestHeaders} disabled={!jobId} t={t}>{t("steward.report")}</AuthenticatedResourceLink>
                <button type="button" className="secondaryAction" onClick={() => setMode("expert")}>{t("mode.expert")}</button>
              </div>
              <div className="compactStats">
                {dictionaryStats.slice(0, 2).map(([key, value]) => <span key={key}>{titleize(key)}: {String(value)}</span>)}
              </div>
            </article>
          </div>
        </div>
      )}

      {mode === "expert" && !jobId ? (
        <EmptyState>{t("workbench.empty")}</EmptyState>
      ) : null}

      {mode === "expert" && activeTab === "overview" && (
        <div className="dashboardGrid">
          <article className="insightCard panelSpan2">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Provenance</p>
                <h3>Workflow Timeline</h3>
              </div>
              <StatusBadge state={runLog.status === "ready" ? "ready" : "available"} />
            </div>
            <ol className="timeline">
              {workflowSteps.map((step, index) => {
                const hasArtifact = artifactEntries.some((entry) => entry.path === step.artifact);
                return (
                  <li key={step.id} className={hasArtifact || index === 0 ? "complete" : ""}>
                    <span>{index + 1}</span>
                    <strong>{step.label}</strong>
                    <small>{step.artifact}</small>
                  </li>
                );
              })}
            </ol>
          </article>

          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Quality</p>
                <h3>Before / After</h3>
              </div>
              <StatusBadge state={qualityAfter.status === "ready" ? "ready" : "pending"} />
            </div>
            {qualityMetrics.length === 0 ? <EmptyState>Qualitätswerte erscheinen nach abgeschlossener Pipeline.</EmptyState> : (
              <div className="scoreGrid">
                {qualityMetrics.map((metric) => (
                  <div key={metric.key} className="scoreCard">
                    <span>{titleize(metric.key)}</span>
                    <strong>{formatNumber(metric.after)}</strong>
                    <small>{formatNumber(metric.before)} vorher</small>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Docs</p>
                <h3>API Entry Points</h3>
              </div>
              <StatusBadge state="available" />
            </div>
            <div className="artifactActions">
              <AuthenticatedResourceLink className="softLink" href={`${apiBase}/api/docs/swagger`} headers={requestHeaders} t={t}>Swagger UI</AuthenticatedResourceLink>
              <AuthenticatedResourceLink className="softLink" href={`${apiBase}/api/docs/openapi.json`} headers={requestHeaders} t={t}>OpenAPI JSON</AuthenticatedResourceLink>
              <AuthenticatedResourceLink className="softLink" href={`${apiBase}/api/docs/postman.json`} headers={requestHeaders} t={t}>Postman</AuthenticatedResourceLink>
            </div>
          </article>
        </div>
      )}

      {mode === "expert" && activeTab === "evidence" && (
        <div className="dashboardGrid">
          <article className="insightCard panelSpan2">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Evidence Package</p>
                <h3>Artifact Explorer</h3>
              </div>
              <span className="statusPill">{artifactEntries.length} Artefakte</span>
            </div>
            {artifactEntries.length === 0 ? <EmptyState>Der Artifact Index ist noch nicht verfügbar.</EmptyState> : (
              <div className="artifactExplorer">
                {groupedArtifacts.map((group) => group.entries.length > 0 && (
                  <section key={group.title} className="artifactGroup">
                    <h4>{group.title}</h4>
                    <div className="artifactList">
                      {group.entries.slice(0, 10).map((entry) => (
                        <AuthenticatedResourceLink key={`${entry.key}-${entry.path}`} href={downloadLink(entry.path)} headers={requestHeaders} t={t}>
                          <strong>{entry.label}</strong>
                          <small>{entry.path}</small>
                        </AuthenticatedResourceLink>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Downloads</p>
                <h3>Reports & Bundle</h3>
              </div>
            </div>
            <div className="artifactActions">
              <AuthenticatedResourceLink className="softLink" href={artifactUrl} headers={requestHeaders} disabled={!jobId} t={t}>Artifact Index</AuthenticatedResourceLink>
              <AuthenticatedResourceLink className="softLink" href={reportUrl} headers={requestHeaders} disabled={!jobId} t={t}>HTML Report</AuthenticatedResourceLink>
              <button type="button" className="primaryAction" onClick={onDownload} disabled={!activeJob || activeJob.status !== "completed"}>Paket laden</button>
            </div>
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Access</p>
                <h3>Artifact Policy</h3>
              </div>
              <StatusBadge state={artifactAccess.status === "ready" ? "ready" : "pending"} />
            </div>
            {artifactAccess.data ? <JsonPreview value={artifactAccess.data} /> : <EmptyState>Access-Metadaten erscheinen nach Package-Erzeugung.</EmptyState>}
          </article>
        </div>
      )}

      {mode === "expert" && activeTab === "quality" && (
        <div className="dashboardGrid">
          <article className="insightCard panelSpan2">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Quality</p>
                <h3>Before / After Metrics</h3>
              </div>
              <StatusBadge state={qualityAfter.status === "ready" ? "ready" : "pending"} />
            </div>
            <p className="muted">{t("quality.methodNote")}</p>
            {qualityMetrics.length === 0 ? <EmptyState>Noch keine Before/After-Qualitätsartefakte verfügbar.</EmptyState> : (
              <div className="qualityTable">
                {qualityMetrics.map((metric) => (
                  <div key={metric.key} className="qualityRow">
                    <strong>{titleize(metric.key)}</strong>
                    <span>{formatNumber(metric.before)}</span>
                    <span>{formatNumber(metric.after)}</span>
                    <div className="miniBar"><i style={{ width: `${Math.max(0, Math.min(100, (metric.after ?? 0) * 100))}%` }} /></div>
                  </div>
                ))}
              </div>
            )}
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Delta</p>
                <h3>Change Evidence</h3>
              </div>
            </div>
            {qualityDelta.data ? <JsonPreview value={qualityDelta.data} /> : <EmptyState>Quality Delta wird geladen, sobald vorhanden.</EmptyState>}
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Validation</p>
                <h3>Package Check</h3>
              </div>
              <StatusBadge state={validation.status === "ready" ? "ready" : "pending"} />
            </div>
            {validation.data ? <JsonPreview value={validation.data} /> : <EmptyState>Validierungsreport ist noch nicht verfügbar.</EmptyState>}
          </article>
          <article className="insightCard panelSpan2" aria-label={t("semantic.heading")}>
            <h3>{t("semantic.heading")}</h3>
            <p>{semantic.data?.status === "completed" ? semantic.data.conforms ? t("semantic.passed") : t("semantic.failed") : t("semantic.notRun")}</p>
            <p className="muted">{t("semantic.scope")}</p>
            {semantic.data && <>
              <p>{semantic.data.profile} · {semantic.data.engine.name} {semantic.data.engine.version}</p>
              <ul>{semantic.data.results.map((result, index) => <li key={index}>
                <strong>{result.artifact}</strong>: {result.messages.map((message) => message?.value ?? "").join("; ")}
                <p className="muted">{t("semantic.focus")}: {result.focusNode?.value ?? "—"}<br />{t("semantic.path")}: {result.path?.value ?? "—"}</p>
              </li>)}</ul>
              <details><summary>{t("semantic.details")}</summary><JsonPreview value={semantic.data} /></details>
            </>}
          </article>
        </div>
      )}

      {jobBase && reviewCompleted && <section key={'metadata-area-' + editorContext} id="workbench-area-metadata" className="workbenchEditorArea" aria-label={t('workAreas.metadata.title')} hidden={mode === 'expert' && activeTab !== 'metadata'}>
        <WorkbenchModuleBoundary title={t('workAreas.metadata.title')} loading={t('loading.module')} error={t('workAreas.loadError')}>
        <div id="workflow-destination-metadata"><PublicationMetadataEditor key={jobId} jobBase={jobBase} state={metadata.data?.draft.jobId === jobId ? metadata.data : null}
          distributionProposal={distributionProposal} loading={metadata.status === "queued" || metadata.status === "loading"} disabled={busy || operationsPending || operationsDirty || mappingDirty || rowModelDirty || rdfDirty || dictionaryDirty || archiveDirty || workflowDirty || declarationsDirty || distributionDirty || portalFormsDirty} headers={requestHeaders} t={t} onDirtyChange={setMetadataDirty}
          onBusyChange={onBusyChange} onRefresh={() => setMetadataRevision((revision) => revision + 1)} /></div>
        </WorkbenchModuleBoundary>
      </section>}
      {jobBase && reviewCompleted && mountedAreas.semantic && <section key={'semantic-area-' + editorContext} id="workbench-area-semantic" className="workbenchEditorArea"
        aria-labelledby="workbench-semantic-title" hidden={mode !== 'expert' || activeTab !== 'semantic'}>
        <header className="workbenchAreaIntroduction"><h3 id="workbench-semantic-title">{t('workAreas.semantic.title')}</h3><p>{t('workAreas.semantic.intro')}</p></header>
        <WorkbenchModuleBoundary title={t('workAreas.semantic.title')} loading={t('loading.module')} error={t('workAreas.loadError')}>
        <OntologyImports key={'ontology-' + jobId} jobBase={jobBase} headers={requestHeaders} disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelEditDirty || rdfDirty || dictionaryDirty || archiveDirty || workflowDirty || declarationsDirty || distributionDirty || portalFormsDirty}
          onBusyChange={onBusyChange} onDirtyChange={setOntologyDirty} onChanged={() => setMetadataRevision(value => value + 1)} t={t} />
        <SemanticMappingEditor key={'mapping-' + jobId} jobBase={jobBase} headers={requestHeaders} t={t} revision={metadataRevision}
          onBusyChange={onBusyChange}
          metadataDirty={busy || operationsPending || operationsDirty || metadataDirty || rowModelDirty || rdfDirty || dictionaryDirty || archiveDirty || workflowDirty || declarationsDirty || distributionDirty || portalFormsDirty} onDirtyChange={setMappingDirty} onRefresh={() => setMetadataRevision((revision) => revision + 1)} />
        <RowSubjectModel key={'row-model-' + jobId} jobBase={jobBase} headers={requestHeaders} t={t} onBusyChange={onBusyChange} onDirtyChange={setRowModelDirty} externalDirty={busy || ontologyDirty || operationsPending || operationsDirty || metadataDirty || mappingDirty || rdfDirty || dictionaryDirty || archiveDirty || workflowDirty || declarationsDirty || distributionDirty || portalFormsDirty} onRefresh={() => setMetadataRevision(v => v + 1)} />
        <InstanceRdfExport key={'instance-rdf-' + jobId} jobBase={jobBase} headers={requestHeaders} t={t} disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || compositionDirty || instanceShaclDirty || dictionaryDirty || archiveDirty || workflowDirty || declarationsDirty || distributionDirty || portalFormsDirty} onDirtyChange={setRdfDirty} refreshKey={evidenceRevision} onBusyChange={onBusyChange} onChanged={() => setMetadataRevision(value => value + 1)} />
        <InstanceShacl key={'instance-shacl-' + jobId} jobBase={jobBase} headers={requestHeaders} t={t} disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || instanceRdfDirty || compositionDirty || dictionaryDirty || archiveDirty || workflowDirty || declarationsDirty || distributionDirty || portalFormsDirty} onDirtyChange={setInstanceShaclDirty} onBusyChange={onBusyChange} onChanged={() => setMetadataRevision(value => value + 1)} />
        <ComposedRdfExport key={'composed-rdf-' + jobId} jobBase={jobBase} headers={requestHeaders} t={t} refreshKey={evidenceRevision} historyDisabled={busy}
          disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || instanceRdfDirty || instanceShaclDirty || dictionaryDirty || archiveDirty || workflowDirty || declarationsDirty || distributionDirty || ckanDirty || piveauDirty}
          onDirtyChange={setCompositionDirty} onBusyChange={onBusyChange} onChanged={() => setMetadataRevision(value => value + 1)} />
        <div className="buttonRow"><button type="button" className="secondaryAction" onClick={() => openEditorArea('metadata')}>{t('workAreas.openMetadata')}</button>
          <button type="button" className="secondaryAction" onClick={() => openEditorArea('publication')}>{t('workAreas.openPublication')}</button></div>
        </WorkbenchModuleBoundary>
      </section>}
      {jobBase && reviewCompleted && mountedAreas.publication && <section key={'publication-area-' + editorContext} id="workbench-area-publication" className="workbenchEditorArea"
        aria-labelledby="workbench-publication-title" hidden={mode !== 'expert' || activeTab !== 'publication'}>
        <header className="workbenchAreaIntroduction"><h3 id="workbench-publication-title">{t('workAreas.publication.title')}</h3><p>{t('workAreas.publication.intro')}</p></header>
        <WorkbenchModuleBoundary title={t('workAreas.publication.title')} loading={t('loading.module')} error={t('workAreas.loadError')}>
        <DatasetVersionLinks jobBase={jobBase} headers={requestHeaders} refreshKey={evidenceRevision} t={t}
          disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || portalTargetsDirty || distributionDirty || dictionaryDirty || archiveDirty || ckanDirty || piveauDirty || portalRecordsDirty}
          onDirtyChange={setVersionLinksDirty} onBusyChange={onBusyChange} onChanged={() => setMetadataRevision(value => value + 1)} />
        <ObjectStorageExport key={'storage-' + jobId} jobBase={jobBase} headers={requestHeaders} revision={metadataRevision} hasUnsavedChanges={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || declarationsDirty || distributionDirty || dictionaryDirty || archiveDirty || portalFormsDirty} t={t} />
        <div id="workflow-destination-distribution"><PublicDistribution key={'distribution-' + jobId} jobBase={jobBase} headers={requestHeaders} refreshKey={evidenceRevision} t={t}
          disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || declarationsDirty || dictionaryDirty || archiveDirty || ckanDirty || piveauDirty || rdfDistributionDirty}
          onDirtyChange={setDistributionDirty} onBusyChange={onBusyChange}
          onChanged={() => setMetadataRevision(value => value + 1)} onOpenMetadata={() => navigateWorkflow('metadata')} onOpenOperations={() => navigateWorkflow('operations')} />
          <PublicRdfDistribution key={'rdf-distribution-' + jobId} jobBase={jobBase} headers={requestHeaders} refreshKey={evidenceRevision} t={t}
            metadata={metadata.data?.draft.jobId === jobId ? metadata.data : null}
            disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || declarationsDirty || dictionaryDirty || archiveDirty || ckanDirty || piveauDirty || csvDistributionDirty}
            onDirtyChange={setRdfDistributionDirty} onBusyChange={onBusyChange} onPropose={setDistributionProposal}
            onChanged={() => setMetadataRevision(value => value + 1)} onOpenMetadata={() => navigateWorkflow('metadata')} onOpenOperations={() => navigateWorkflow('operations')} />
          <PublicDistributionStatus key={'distribution-status-' + jobId} jobBase={jobBase} headers={requestHeaders} refreshKey={evidenceRevision} t={t}
            metadata={metadata.data?.draft.jobId === jobId ? metadata.data : null}
            disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || declarationsDirty || distributionDirty || dictionaryDirty || archiveDirty || ckanDirty || piveauDirty} /></div>
        <div id="workflow-destination-portal-targets"><PortalTargets key={'portal-targets-' + jobId} jobBase={jobBase} headers={requestHeaders} refreshKey={evidenceRevision} t={t}
          disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || distributionDirty || dictionaryDirty || archiveDirty || ckanDirty || piveauDirty || portalRecordsDirty || versionLinksDirty}
          onDirtyChange={setPortalTargetsDirty} onBusyChange={onBusyChange} onChanged={() => setMetadataRevision(value => value + 1)} /></div>
        <PortalRecordTargets jobBase={jobBase} headers={requestHeaders} refreshKey={evidenceRevision} t={t}
          disabled={busy || operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || portalTargetsDirty || versionLinksDirty || distributionDirty || dictionaryDirty || archiveDirty || ckanDirty || piveauDirty}
          onDirtyChange={setPortalRecordsDirty} onBusyChange={onBusyChange} onChanged={() => setMetadataRevision(value => value + 1)} />
        <div id="workflow-destination-ckan"><CkanPreview key={'ckan-' + jobId} jobBase={jobBase} headers={requestHeaders} revision={metadataRevision}
          hasUnsavedChanges={operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || declarationsDirty || distributionDirty || dictionaryDirty || archiveDirty || piveauDirty} t={t} busy={busy || operationsPending || operationsDirty || !workflow.data?.access.publishTargets} onBusyChange={onBusyChange}
          onDirtyChange={setCkanDirty} onChanged={() => setMetadataRevision(value => value + 1)} onNavigate={navigateWorkflow} /></div>
        <div id="workflow-destination-piveau"><PiveauPublication key={'piveau-' + jobId} jobBase={jobBase} headers={requestHeaders} revision={metadataRevision}
          hasUnsavedChanges={operationsPending || operationsDirty || metadataDirty || mappingDirty || rowModelDirty || rdfDirty || workflowDirty || declarationsDirty || distributionDirty || dictionaryDirty || archiveDirty || ckanDirty} t={t} onChanged={() => setMetadataRevision(value => value + 1)} onDirtyChange={setPiveauDirty}
          disabled={busy || operationsPending || operationsDirty || !workflow.data?.access.publishTargets} onBusyChange={onBusyChange} onNavigate={navigateWorkflow} /></div>
        <div className="buttonRow"><button type="button" className="secondaryAction" onClick={() => openEditorArea('metadata')}>{t('workAreas.openMetadata')}</button>
          <button type="button" className="secondaryAction" onClick={() => openEditorArea('semantic')}>{t('workAreas.openSemantic')}</button></div>
        </WorkbenchModuleBoundary>
      </section>}
      {mode === "expert" && activeTab === "metadata" && <details><summary>Local catalog draft / Lokaler Katalogentwurf</summary><WorkbenchModuleBoundary title={t('workAreas.metadata.title')} loading={t('loading.module')} error={t('workAreas.loadError')}><MetadataDashboard /></WorkbenchModuleBoundary></details>}

      {mode === "expert" && activeTab === "review" && (
        <div className="dashboardGrid">
          <article className="insightCard panelSpan2" id="review-panel">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Human Gateway</p>
                <h3>Suggestion Review</h3>
              </div>
              <div className="reviewHeaderActions">
                <span className="statusPill">{suggestions.length} Vorschläge</span>
              </div>
            </div>
            {reviewEditor}
            <div className="buttonRow">
              <button type="button" className="secondaryAction" onClick={onDownload} disabled={!activeJob || activeJob.status !== "completed"}>
                Paket laden
              </button>
            </div>
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Steward</p>
                <h3>Workbench State</h3>
              </div>
              <StatusBadge state={steward.status === "ready" ? "ready" : "pending"} />
            </div>
            {steward.data ? <JsonPreview value={steward.data} /> : <EmptyState>Stewardship-Artefakte sind noch nicht verfügbar.</EmptyState>}
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Metadata</p>
                <h3>Dictionary & DCAT</h3>
              </div>
            </div>
            <div className="compactStats">
              {compactObjectStats(isRecord(dictionary.data) ? dictionary.data.completenessReport : null).map(([key, value]) => <span key={key}>{titleize(key)}: {String(value)}</span>)}
              {compactObjectStats(isRecord(metadata.data) ? metadata.data.completenessReport : null).map(([key, value]) => <span key={key}>{titleize(key)}: {String(value)}</span>)}
            </div>
          </article>
        </div>
      )}

      {mode === "expert" && activeTab === "graph" && (
        <div className="dashboardGrid">
          <article className="insightCard panelSpan2">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Semantic Graph</p>
                <h3>Dataset, Metadata, Provenance, Evidence</h3>
              </div>
              <StatusBadge state={graph.status === "ready" ? "ready" : "available"} />
            </div>
            <div className="graphPreview" aria-hidden="true">
              <span className="node dataset">Dataset</span>
              <span className="node metadata">Metadata</span>
              <span className="node activity">Activity</span>
              <span className="node agent">Agent</span>
              <span className="node evidence">Evidence</span>
              <i className="edge one" />
              <i className="edge two" />
              <i className="edge three" />
              <i className="edge four" />
            </div>
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Neo4j</p>
                <h3>Import Metadata</h3>
              </div>
            </div>
            {graph.data ? <JsonPreview value={graph.data} /> : <EmptyState>Graph-Artefakte werden nach Package-Erzeugung sichtbar.</EmptyState>}
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Preview</p>
                <h3>Data Context</h3>
              </div>
            </div>
            {preview.data ? <JsonPreview value={preview.data} /> : <EmptyState>Preview-Artefakte sind noch nicht verfügbar.</EmptyState>}
          </article>
        </div>
      )}

      {mode === "expert" && activeTab === "readiness" && (
        <div className="dashboardGrid">
          <article className="insightCard panelSpan2">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Release Gates</p>
                <h3>Readiness Dashboard</h3>
              </div>
            </div>
            <div className="readinessGrid">
              {readiness.map((item) => (
                <div key={item.id} className="readinessCard">
                  <strong>{item.label}</strong>
                  {item.excluded ? <span className="statusPill">{t('evidenceProfile.excluded')}</span> : <StatusBadge state={item.state.status === "ready" ? resolveGateState(item.state.data) : item.state.status} />}
                  <small>/api/jobs/:jobId/{item.path}</small>
                </div>
              ))}
            </div>
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Diagnostics</p>
                <h3>Runtime Health</h3>
              </div>
              <StatusBadge state={observability.status === "ready" ? "ready" : "pending"} />
            </div>
            {observability.data ? <JsonPreview value={observability.data} /> : <EmptyState>Diagnoseartefakte sind noch nicht verfügbar.</EmptyState>}
          </article>
        </div>
      )}

      {mode === "expert" && activeTab === "research" && (
        <div className="dashboardGrid">
          <article className="insightCard panelSpan2">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Dissertation Mode</p>
                <h3>Research Core Artifacts</h3>
              </div>
            </div>
            <div className="readinessGrid">
              {research.map((item) => (
                <div key={item.path} className="readinessCard">
                  <strong>{item.label}</strong>
                  {item.excluded ? <span className="statusPill">{t('evidenceProfile.excluded')}</span> : <StatusBadge state={item.state.status === "ready" ? resolveGateState(item.state.data) : item.state.status} />}
                  <small>{item.path}</small>
                </div>
              ))}
            </div>
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Trace</p>
                <h3>Run Log</h3>
              </div>
            </div>
            {runSteps.length === 0 ? <EmptyState>Run-Log-Artefakte sind noch nicht verfügbar.</EmptyState> : (
              <div className="runLogList">
                {runSteps.map((step, index) => (
                  <div key={index}>
                    <strong>{String(step.name ?? step.activity ?? step.step ?? `Step ${index + 1}`)}</strong>
                    <small>{String(step.status ?? step.timestamp ?? step.worker ?? "recorded")}</small>
                  </div>
                ))}
              </div>
            )}
          </article>
        </div>
      )}

      {mode === "expert" && activeTab === "docs" && (
        <div className="dashboardGrid">
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">API</p>
                <h3>Swagger & Contracts</h3>
              </div>
            </div>
            <div className="artifactActions">
              <AuthenticatedResourceLink className="softLink" href={`${apiBase}/api/docs/swagger`} headers={requestHeaders} t={t}>Swagger UI</AuthenticatedResourceLink>
              <AuthenticatedResourceLink className="softLink" href={`${apiBase}/api/docs/openapi.json`} headers={requestHeaders} t={t}>OpenAPI JSON</AuthenticatedResourceLink>
              <AuthenticatedResourceLink className="softLink" href={`${apiBase}/api/docs/index`} headers={requestHeaders} t={t}>Docs Index</AuthenticatedResourceLink>
              <AuthenticatedResourceLink className="softLink" href={`${apiBase}/api/cli/commands`} headers={requestHeaders} t={t}>CLI Commands</AuthenticatedResourceLink>
            </div>
          </article>
          <article className="insightCard">
            <div className="sectionHeader">
              <div>
                <p className="eyebrow">Operational</p>
                <h3>API Surfaces</h3>
              </div>
            </div>
            <div className="endpointHints" aria-label="Weitere API-Flächen">
              <span>/data-dictionary</span>
              <span>/publication-metadata</span>
              <span>/approval</span>
              <span>/observability</span>
              <span>/frontend-readiness</span>
              <span>/artifacts/access</span>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
