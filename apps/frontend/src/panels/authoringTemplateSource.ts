import { AUTHORING_DATATYPE_POLICY, AUTHORING_TEMPLATE_LIMITS, createAuthoringTemplate, type AuthoringTemplate } from '../../../../packages/core/src/authoringTemplates.js';
import { METADATA_DRAFT_FIELDS, WORKBENCH_DRAFT_LIMITS } from '../../../../packages/core/src/workbenchDrafts.js';
import { METADATA_LANGUAGES_VERSION, metadataLanguagesToForm } from '../../../../packages/core/src/metadataLanguages.js';
import { METADATA_DISTRIBUTIONS_VERSION } from '../../../../packages/core/src/metadataDistributions.js';
import { SEMANTIC_MAPPING_VERSION, SEMANTIC_CATALOG_VERSION } from '../../../../packages/core/src/semanticMapping.js';
import { jobInventoryId } from '../../../../packages/core/src/jobInventoryProtocol.js';
import { fetchApiJson } from '../apiJsonRead.js';
import { fetchWorkspaceJob } from '../jobInventoryClient.js';
import type { PublicationMetadataResponse } from './PublicationMetadataEditor.js';

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const revision = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

/** Read shared saved inputs only. Private editor checkpoints and approvals are not copied. */
export async function readSavedAuthoringTemplate(apiBase: string, sourceJobId: string, targetJobId: string, kind: 'metadata' | 'mapping',
  headers: Record<string, string>, signal: AbortSignal): Promise<{ name: string; bytes: Uint8Array }> {
  if (!jobInventoryId(sourceJobId) || !jobInventoryId(targetJobId) || sourceJobId === targetJobId) throw new Error('authoring-source-invalid');
  const job = await fetchWorkspaceJob(apiBase, sourceJobId, headers, signal);
  if (job.status !== 'completed') throw new Error('authoring-source-not-completed');
  const value = await fetchApiJson(`${apiBase}/api/jobs/${sourceJobId}/${kind === 'metadata' ? 'publication-metadata' : 'semantic-mappings'}`,
    headers, signal, WORKBENCH_DRAFT_LIMITS.recordBytes);
  if (!object(value)) throw new Error('authoring-source-invalid');
  let template: AuthoringTemplate;
  if (kind === 'metadata') {
    if (!revision(value.draftRevision) || !object(value.draft) || value.draft.jobId !== sourceJobId) throw new Error('authoring-source-invalid');
    const draft = value.draft;
    const entries = METADATA_DRAFT_FIELDS.map(field => {
      const item = draft[field];
      if (item !== null && item !== undefined && typeof item !== 'string' && !(Array.isArray(item) && item.every(v => typeof v === 'string'))) throw new Error('authoring-source-invalid');
      return [field, Array.isArray(item) ? item.join(', ') : item ?? ''];
    });
    if (value.metadataLanguagePolicy !== undefined && (!object(value.metadataLanguagePolicy)
      || value.metadataLanguagePolicy.methodVersion !== METADATA_LANGUAGES_VERSION)) throw new Error('authoring-source-unsupported');
    if (draft.additionalDistributions !== undefined && (!object(value.metadataDistributionPolicy)
      || value.metadataDistributionPolicy.methodVersion !== METADATA_DISTRIBUTIONS_VERSION)) throw new Error('authoring-source-unsupported');
    const data = value as unknown as PublicationMetadataResponse;
    template = createAuthoringTemplate('metadata', { jobId: sourceJobId, contextRevision: value.draftRevision }, {
      form: Object.fromEntries(entries) as Record<typeof METADATA_DRAFT_FIELDS[number], string>,
      languageTexts: metadataLanguagesToForm(data.draft),
      ...(data.draft.additionalDistributions === undefined ? {} : { additionalDistributions: data.draft.additionalDistributions })
    });
  } else {
    if (!revision(value.revision) || value.stale !== false || value.importedMappingCount !== 0
      || value.datatypePolicyVersion !== AUTHORING_DATATYPE_POLICY || !object(value.suggestions)
      || value.suggestions.schemaVersion !== SEMANTIC_MAPPING_VERSION || value.suggestions.catalogVersion !== SEMANTIC_CATALOG_VERSION
      || !Array.isArray(value.suggestions.mappings) || !Array.isArray(value.decisions) || !Array.isArray(value.datatypeOverrides)) throw new Error('authoring-source-unsupported');
    const columns = value.suggestions.mappings, decisions = value.decisions, types = value.datatypeOverrides;
    if (!columns.length || columns.length > AUTHORING_TEMPLATE_LIMITS.columns || decisions.length !== columns.length || types.length !== columns.length) throw new Error('authoring-source-invalid');
    template = createAuthoringTemplate('mapping', { jobId: sourceJobId, contextRevision: value.revision }, {
      methodVersion: SEMANTIC_MAPPING_VERSION, catalogVersion: SEMANTIC_CATALOG_VERSION, datatypePolicyVersion: AUTHORING_DATATYPE_POLICY,
      columns: columns.map((column, index) => {
        const decision = decisions[index], datatype = types[index];
        if (!object(column) || column.columnIndex !== index || typeof column.sourceName !== 'string' || typeof column.column !== 'string'
          || !object(decision) || decision.columnIndex !== index || !['accepted', 'pending', 'rejected'].includes(String(decision.decision))
          || decision.termId !== null && typeof decision.termId !== 'string' || datatype !== null && datatype !== 'string') throw new Error('authoring-source-invalid');
        return { index, label: column.sourceName, key: column.column, decision: decision.decision as 'accepted' | 'pending' | 'rejected',
          termId: decision.termId as string | null, datatype: datatype as 'string' | null };
      })
    });
  }
  const bytes = new TextEncoder().encode(JSON.stringify(template, null, 2) + '\n');
  if (bytes.length > AUTHORING_TEMPLATE_LIMITS.bytes) throw new Error('authoring-source-too-large');
  signal.throwIfAborted();
  return { name: `${job.title || job.originalFileName || sourceJobId} (${sourceJobId})`, bytes };
}
