import type { VerifiedActor } from './identity.js';
import type { SemanticMappingDecision } from './semanticMapping.js';
import { MODELING_DRAFT_KINDS, isModelingDraftData, type ModelingDraftData, type ModelingDraftKind } from './modelingDrafts.js';
import { isMetadataLanguageForm, type MetadataLanguageForm } from './metadataLanguages.js';
import { isMetadataDistributionForm, type MetadataDistributionForm } from './metadataDistributions.js';

export const WORKBENCH_DRAFT_KINDS = ['csv-review', 'metadata', 'mapping', ...MODELING_DRAFT_KINDS] as const;
export type WorkbenchDraftKind = typeof WORKBENCH_DRAFT_KINDS[number];
export const METADATA_DRAFT_FIELDS = ['title', 'description', 'publisher', 'license', 'distributionUrl', 'landingPage', 'keywords', 'themes', 'contactPoint', 'contactEmail', 'contactUrl', 'contactTelephone', 'temporalStart', 'temporalEnd', 'temporalCoverage', 'spatialCoverage'] as const;
export const WORKBENCH_DRAFT_LIMITS = { dataBytes: 1024 * 1024, recordBytes: 2 * 1024 * 1024, jobBytes: 16 * 1024 * 1024, owners: 128, entries: 1024, decisions: 20000, downloadBytes: 8 * 1024 * 1024 } as const;
export type CsvReviewDraftData = Record<string, { accepted: boolean | null; newValue: string; rationale: string }>;
export type MetadataDraftData = { form: Record<typeof METADATA_DRAFT_FIELDS[number], string>; actor: string; rationale: string; languageTexts?: MetadataLanguageForm; additionalDistributions?: MetadataDistributionForm[] };
export type MappingDraftData = { decisions: SemanticMappingDecision[]; datatypeOverrides?: Array<'string' | null>; actor: string; rationale: string };
export type WorkbenchDraftData = CsvReviewDraftData | MetadataDraftData | MappingDraftData | ModelingDraftData;
export type WorkbenchDraftOwner = { scope: 'personal-account'; id: string } | { scope: 'installation-shared'; id: 'installation' };
export type WorkbenchDraftContext = { revision: string | null; available: boolean; editable: boolean; reason: string | null };
export type WorkbenchDraftRecord = {
  schemaVersion: 'sodpub-workbench-draft-1'; jobId: string; kind: WorkbenchDraftKind; owner: WorkbenchDraftOwner;
  version: string; updatedAt: string; contextRevision: string | null; data: WorkbenchDraftData | null;
  requestId: string; requestSha256: string; action: 'save' | 'delete'; verifiedActor?: VerifiedActor;
};
export type WorkbenchDraftObservation = {
  schemaVersion: 'sodpub-workbench-draft-observation-1'; jobId: string; kind: WorkbenchDraftKind; owner: WorkbenchDraftOwner;
  revision: string; record: WorkbenchDraftRecord | null; context: WorkbenchDraftContext; current: boolean;
  reused?: boolean; auditRecorded?: boolean; limits: typeof WORKBENCH_DRAFT_LIMITS;
};
export type WorkbenchDraftDownload = {
  schemaVersion: 'sodpub-workbench-draft-download-1'; jobId: string; kind: WorkbenchDraftKind;
  contextRevision: string | null; savedAt: string | null; data: WorkbenchDraftData;
};
/** Deterministic request intent, retaining array order and every unfinished string value. */
export function workbenchDraftJson(value: unknown): string {
  const ordered = (input: unknown): unknown => Array.isArray(input) ? input.map(ordered)
    : input && typeof input === 'object' ? Object.fromEntries(Object.entries(input).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, entry]) => [key, ordered(entry)])) : input;
  return JSON.stringify(ordered(value));
}
const object = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const keys = (v: Record<string, unknown>, allowed: readonly string[]) => Object.keys(v).every(key => allowed.includes(key));

/** Structural recovery format only. This does not approve metadata, mappings or CSV changes. */
export function isWorkbenchDraftData(kind: WorkbenchDraftKind, value: unknown): value is WorkbenchDraftData {
  if (!object(value)) return false;
  if (MODELING_DRAFT_KINDS.includes(kind as ModelingDraftKind)) return isModelingDraftData(kind as ModelingDraftKind, value);
  if (kind === 'csv-review') return Object.keys(value).length <= WORKBENCH_DRAFT_LIMITS.decisions && Object.entries(value).every(([id, entry]) =>
    id.length <= 200 && object(entry) && keys(entry, ['accepted', 'newValue', 'rationale']) && [true, false, null].includes(entry.accepted as boolean | null)
    && text(entry.newValue, 1000000) && text(entry.rationale, 1000000));
  if (!text(value.actor, 200) || !text(value.rationale, 2000)) return false;
  if (kind === 'metadata') return keys(value, ['form', 'actor', 'rationale', 'languageTexts', 'additionalDistributions']) && (value.languageTexts === undefined || isMetadataLanguageForm(value.languageTexts))
    && (value.additionalDistributions === undefined || isMetadataDistributionForm(value.additionalDistributions)) && object(value.form) && Object.keys(value.form).length === METADATA_DRAFT_FIELDS.length
    && METADATA_DRAFT_FIELDS.every(field => Object.hasOwn(value.form as object, field) && text((value.form as Record<string, unknown>)[field], 1000000));
  if (!keys(value, ['decisions', 'datatypeOverrides', 'actor', 'rationale']) || !Array.isArray(value.decisions) || value.decisions.length > WORKBENCH_DRAFT_LIMITS.decisions) return false;
  const indexes = new Set<number>();
  if (!value.decisions.every(entry => {
    if (!object(entry) || !keys(entry, ['columnIndex', 'decision', 'termId']) || !Number.isSafeInteger(entry.columnIndex) || Number(entry.columnIndex) < 0 || indexes.has(Number(entry.columnIndex))) return false;
    indexes.add(Number(entry.columnIndex));
    return entry.decision === 'accepted' ? typeof entry.termId === 'string' && entry.termId.length <= 200 : typeof entry.decision === 'string' && ['pending', 'rejected'].includes(entry.decision) && entry.termId === null;
  })) return false;
  return value.datatypeOverrides === undefined || (Array.isArray(value.datatypeOverrides) && value.datatypeOverrides.length === value.decisions.length && value.datatypeOverrides.every(v => v === null || v === 'string'));
}

/** Portable unfinished input only; neither an authenticated receipt nor a job import. */
export function isWorkbenchDraftDownload(value: unknown): value is WorkbenchDraftDownload {
  if (!object(value) || !keys(value, ['schemaVersion', 'jobId', 'kind', 'contextRevision', 'savedAt', 'data'])
    || value.schemaVersion !== 'sodpub-workbench-draft-download-1'
    || typeof value.jobId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value.jobId)
    || typeof value.kind !== 'string' || !WORKBENCH_DRAFT_KINDS.some(kind => kind === value.kind)
    || !(value.contextRevision === null || typeof value.contextRevision === 'string' && /^[a-f0-9]{64}$/.test(value.contextRevision))
    || !(value.savedAt === null || typeof value.savedAt === 'string' && Number.isFinite(Date.parse(value.savedAt)))) return false;
  return isWorkbenchDraftData(value.kind as WorkbenchDraftKind, value.data);
}
