import {archivalCaseOperation,archivalCaseSchemas} from './archivalCaseDocumentation.js';
import { composedRdfBundleSchemas } from './composedRdfBundleDocumentation.js';
import { jobUploadOperation, jobUploadSchemas } from './jobUploadDocumentation.js';
import { jobInventoryOperation, jobInventorySchemas } from './jobInventoryDocumentation.js';
import { ontologySourceOperation, ontologySourceSchemas } from './ontologySourceDocumentation.js';
import { literalLanguageSchema } from './literalLanguage.js';
import { csvReviewWorkspaceOperation, csvReviewWorkspaceSchemas } from './csvReviewWorkspaceDocumentation.js';
import { csvReviewResumptionOperation, csvReviewResumptionSchemas } from './csvReviewResumptionDocumentation.js';
import { csvOriginalSourceOperation, csvOriginalSourceSchemas } from './csvOriginalSourceDocumentation.js';
import { datasetVersionOperation, datasetVersionSchemas } from './datasetVersionDocumentation.js';
import { portalRecordOperation, portalRecordSchemas } from './portalRecordDocumentation.js';
import { instanceShaclRequest, instanceShaclResponseContent } from './instanceShaclDocumentation.js';
import { rdfCollectionRequest, rdfCollectionSchemas } from './rdfCollectionDocumentation.js';
import { retainedCollectionRequest, retainedCollectionResponse, retainedCollectionSchemas } from './rdfCollectionRetentionDocumentation.js';
import { composedRdfDependencySchemas } from './composedRdfDependencyDocumentation.js';
import { createApiEndpointContract } from "./persistence.js";
import { SODPUB_VERSION } from "./version.js";
import { publicationMetadataUpdateRequest } from './metadataLanguageDocumentation.js';
import { preparationSchemas } from './preparationDocumentation.js';
import { completionSchemas } from './completionDocumentation.js';
import { finalizationSchemas } from './finalizationDocumentation.js';
import { writerCheckpointSchemas } from './writerCheckpointDocumentation.js';
import { processEventCollectionRequest, processEventCollectionContent, processEventCollectionSchemas, processEventXesContent } from './processEventCollectionDocumentation.js';
import { buildIdentitySchemas } from './buildIdentityDocumentation.js';
import { propertyRankingRequest, propertyRankingSchemas } from './propertyRankingDocumentation.js';
import { operationStopSchemas } from './localOperationStopDocumentation.js';
import { modelingOverviewSchemas } from './modelingOverviewDocumentation.js';
import { semanticWorkflowSchemas } from './semanticWorkflowDocumentation.js';
import { publicRdfDistributionSchemas } from './publicRdfDistributionDocumentation.js';
import { publicDistributionSchemas } from './publicDistributionDocumentation.js';
import { publicDistributionObservationSchemas } from './publicDistributionObservationDocumentation.js';
import { ckanObservationSchemas } from './ckanObservationDocumentation.js';
import { portalTargetSchemas, portalTargetChangeRequest } from './portalTargetsDocumentation.js';
import { portalStatusSchemas } from './portalStatusDocumentation.js';
import { publicationHandoffSchemas } from './publicationHandoffDocumentation.js';
import { initialExecutionSchemas } from './initialExecutionDocumentation.js';
import { INITIAL_EXECUTION_FILTERS } from './initialExecutionMonitoring.js';
import { SODPUB_ZEEBE_STEPS, SODPUB_ZEEBE_PROCESS_ID, SODPUB_ZEEBE_STAGED_PROCESS_ID, EXECUTION_QUIESCENCE_PROTOCOL } from './workflowExecution.js';
import { SEMANTIC_TERMS } from './semanticMapping.js';
import { SODPUB_ROLES } from './identity.js';
import { WORKBENCH_DRAFT_KINDS } from './workbenchDrafts.js';
import { LOCAL_OPERATION_KINDS, LOCAL_OPERATION_FILTERS } from './localOperations.js';
import { workbenchDraftRequest, workbenchDraftSchemas } from './workbenchDraftDocumentation.js';
import { composedRdfRequest, composedRdfSchemas } from './composedRdfDocumentation.js';
import { composedRdfRetentionRequest, composedRdfRetentionSchemas } from './composedRdfRetentionDocumentation.js';
import { localCompositionSchemas } from './localOperationCompositionDocumentation.js';

const operationId = (method: string, path: string) => `${method.toLowerCase()}_${path.replace(/[:/{}-]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "")}`;

const pathToOpenApiPath = (path: string) => path.replace(/:([A-Za-z0-9_]+)/g, "{$1}");

const referencePolicySchema = { type: 'object', additionalProperties: false,
  description: 'Optional rules for this exact relationship selection. Boolean rules default to false; omitted referenceValues retains one exact lexical tuple per source row. Preview and acceptance/rejection must use the same rules; removal retains the old rules. Explicit review rules, not inferred OWL constraints.',
  properties: { targetCardinality: { type: 'object', additionalProperties: false, anyOf: [{ required: ['min'] }, { required: ['max'] }], properties: { min: { type: 'integer', minimum: 0, maximum: 100000 }, max: { type: 'integer', minimum: 0, maximum: 100000 } }, description: 'Inclusive counts of resolved source rows per target row, for this exact selection only. Includes unused targets and targets outside conditional classes. At least one bound; min must not exceed max. Min zero is omitted canonically. Other rules also apply; no graph-wide or inferred OWL cardinality.' }, requireAllTargets: { type: 'boolean', default: false, description: 'Every row of the complete reviewed target dataset must be referenced at least once by this exact relationship selection. Other mappings do not count; targets are not filtered by conditional classes. Does not require every source row to have a reference. Cannot pass together with acyclic on a nonempty same-dataset graph.' },
    required: { type: 'boolean', default: false, description: 'Every source row must have a complete, resolvable reference.' },
    referenceValues: { const: 'json-arrays-1', description: 'Explicit multivalued encoding: each selected cell is a JSON array of nonempty strings. Ordered composite-component arrays are zipped, never multiplied, and must have equal lengths. All raw cells empty or all [] means no reference. No coercion or trimming. Numeric/null items, duplicates within a row, mixed raw blanks, malformed or mismatched arrays block the complete row. Maximum 64 items per row, 65536 UTF-16 units per cell, 4096 per component; 100000 references and 64 Mi UTF-16 input units per selection. Required means at least one resolvable item per source row; uniqueTargets/cardinality count distinct source rows. List reports separate row and item counts. Not available with same-row nested references. No CSV/CSVW mutation.' },
    forbidSelfReferences: { type: 'boolean', default: false, description: 'Source and target subject IRIs must differ.' },
    uniqueTargets: { type: 'boolean', default: false, description: 'Each resolved target IRI may be referenced by at most one source row within this exact relationship selection. Empty references and other relationships are excluded.' } } };

const localReferencePolicySchema = { ...referencePolicySchema, properties: { ...referencePolicySchema.properties,
  acyclic: { type: 'boolean', default: false, description: 'Reject cycles, including self references, within this same-dataset relationship selection. Does not combine other mappings or traverse separate datasets. Every finite acyclic chain needs an empty endpoint, so combining this with required references cannot pass.' } } };

const decimalBoundSchema = { type: 'string', minLength: 1, maxLength: 500, pattern: '^[+-]?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)$(?![\\s\\S])' };
const numericRangeSchema = { type: 'object', additionalProperties: false, anyOf: [{ required: ['min'] }, { required: ['max'] }],
  allOf: [{ anyOf: [{ not: { required: ['minInclusive'] } }, { required: ['min'] }] }, { anyOf: [{ not: { required: ['maxInclusive'] } }, { required: ['max'] }] }],
  description: 'At least one decimal-string bound. Exact digit comparison, no floating-point rounding. No whitespace, comma, exponent, NaN or infinity. Inclusive by default; flags require their associated bound. Reversed/empty intervals are rejected. Bounds are canonicalized. Empty or invalid cells never match and are reported; CSV values and identifiers stay unchanged.',
  properties: { min: decimalBoundSchema, max: decimalBoundSchema, minInclusive: { type: 'boolean', default: true }, maxInclusive: { type: 'boolean', default: true } } };
const literalValuePolicySchema = { type: 'object', additionalProperties: false,
  description: 'Explicit rules for this positional column across all data rows. Disabled flags are omitted. Check and decision must use the same rules; removal must use the active rules. Retained in review/export evidence, not inferred from OWL or written as CSVW constraints.',
  properties: { lexicalRules: { type: 'object', additionalProperties: false, anyOf: [{ required: ['characterSet'] }, { required: ['prefix'] }, { required: ['suffix'] }, { required: ['noOuterWhitespace'], properties: { noOuterWhitespace: { enum: [true] } } }], properties: { characterSet: { type: 'string', enum: ['ascii-digits', 'ascii-letters', 'ascii-alphanumeric'] }, prefix: { type: 'string', minLength: 1, maxLength: 500 }, suffix: { type: 'string', minLength: 1, maxLength: 500 }, noOuterWhitespace: { type: 'boolean', default: false } }, description: 'At least one enabled rule. Exact case-sensitive full-cell character set, literal prefix/suffix and/or absence of ECMAScript outer whitespace. Affixes limited to 500 UTF-16 units. Empty cells use required. All selected rules and datatypes must pass; no rewriting or ontology inference.' }, lengthRange: { type: 'object', additionalProperties: false, anyOf: [{ required: ['min'] }, { required: ['max'] }], properties: { min: { type: 'integer', minimum: 0, maximum: 1000000 }, max: { type: 'integer', minimum: 0, maximum: 1000000 } }, description: 'Inclusive Unicode code-point length of each nonempty unchanged lexical value, for any supported datatype. At least one bound; minimum must not exceed maximum. Empty cells use the required rule. No trimming, normalization or grapheme counting.' }, allowedValues: { type: 'array', minItems: 1, maxItems: 100, uniqueItems: true, items: { type: 'string', minLength: 1, maxLength: 500 }, description: 'Exact nonempty cell strings. Sorted canonically, no trimming or normalization. Empty cells use the required rule. All selected rules must pass; no ontology enumeration is inferred.' }, numericRange: numericRangeSchema, required: { type: 'boolean', default: false, description: 'Reject exactly empty cells in every data row.' },
    uniqueValues: { type: 'boolean', default: false, description: 'Nonempty cells must have distinct unchanged lexical strings. No trimming, Unicode normalization or datatype value equivalence; 001 and 1 differ.' } } };

const conditionProperties = { columnIndex: { type: 'integer', minimum: 0 }, equals: { type: 'string', maxLength: 500 }, numericRange: numericRangeSchema };
const conditionChoice = [{ required: ['equals'] }, { required: ['numericRange'] }];
const sourceCoveragePolicySchema = { type: 'boolean', default: false, description: 'Require at least one emitted outgoing object-property link per primary CSV row entity, jointly across all properties and ordinary/separate-target/hierarchy/additional-child mappings. Alternative relationship columns can each be optional. Literals, rdf:type and incoming-only links do not count. Children and separate target entities have no new outgoing-link obligation. Permitted self references count. Requires known nonempty primary source context; combine with all other selected policies. False is omitted canonically.' };
const combinedGraphPolicySchema = { type: 'object', additionalProperties: false, properties: { requireOutgoingReferences: sourceCoveragePolicySchema, connected: { type: 'boolean', default: false, description: 'Require exactly one weakly connected component including every source row and all referenced target IRIs. Ignore edge direction; unused separate targets and their relationships are excluded.' }, acyclic: { type: 'boolean', default: false }, maxIncomingSources: { type: 'integer', minimum: 0, maximum: 100000, description: 'Maximum distinct source subject IRIs per referenced target IRI across all exported object properties. Repeated properties from the same source count once. Zero forbids nonempty references. Unused targets and target graph traversal are excluded.' }, maxOutgoingTargets: { type: 'integer', minimum: 0, maximum: 100000, description: 'Maximum distinct target IRIs per source entity across all exported object properties, including hierarchy/additional child links and separate local targets. Repeated properties to the same target count once; self links count one target. Zero forbids all nonempty object links. Does not traverse target graphs or infer OWL restrictions.' } }, description: 'Optional joint source-graph constraints for this export. Must match the selected preview policy. Retained in the export receipt and rechecked at download. Does not traverse target graphs or create a persistent dataset-wide default.' };
const targetResourceKeySchema = { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$', description: 'Optional accepted named child/descendant model key in the selected target job. Omit for primary target entities; empty/null are invalid. Inherits the target primary identifier tuple and resolves only emitted children under own/ancestor presence. All active target child models must be current. Coverage/cardinality apply to emitted children, with original target-row findings. Exact child review and complete child-history SHA-256 bind retention/export; no target triples are copied. Required on removal of a child-target selection even when the target is unavailable.' };
const sourceResourceKeySchema = { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$', description: 'Optional accepted child/descendant model key in the source job. Omit for primary sources; empty/null are invalid. All active source child models must be current and use stable primary-review bindings. Only present source children emit links; required, uniqueness and target cardinality apply to their references. Any nonempty reference beneath an absent source child blocks acceptance/export. Retain exact child review and full source child-history hash, original source rows and source-owned removal by this exact key without current model/target availability. Does not copy target graphs.' };
const nestedPresenceConditionSchema = { oneOf: [
  { type: 'object', additionalProperties: false, required: ['columnIndex', 'equals'], properties: { columnIndex: { type: 'integer', minimum: 0 }, equals: { type: 'string', maxLength: 500, description: 'Exact case/whitespace-preserving match; empty matches an exact empty cell.' } } },
  { type: 'object', additionalProperties: false, required: ['columnIndex', 'numericRange'], properties: { columnIndex: { type: 'integer', minimum: 0 }, numericRange: numericRangeSchema } },
  { type: 'object', additionalProperties: false, required: ['columnIndex', 'nonempty'], properties: { columnIndex: { type: 'integer', minimum: 0 }, nonempty: { const: true } } }
] };
const nestedPresenceExpressionSchema = (depth = 1): Record<string, unknown> => ({ oneOf: [
  { type: 'object', additionalProperties: false, required: ['operator', 'condition'], properties: { operator: { const: 'condition' }, condition: nestedPresenceConditionSchema } },
  ...(depth < 4 ? [
    { type: 'object', additionalProperties: false, required: ['operator', 'operands'], properties: { operator: { enum: ['all', 'any'] }, operands: { type: 'array', minItems: 1, maxItems: 8, uniqueItems: true, items: nestedPresenceExpressionSchema(depth + 1) } } },
    { type: 'object', additionalProperties: false, required: ['operator', 'operand'], properties: { operator: { const: 'not' }, operand: nestedPresenceExpressionSchema(depth + 1) } }
  ] : [])
] });
const nestedResourceDefinitionSchema = { type: 'object', additionalProperties: false, required: ['key', 'propertyIRI', 'classIRI', 'iriPrefix', 'assignments'],
  description: 'Named children under the retained ontology. Omit identity to inherit unique primary row identifiers; an explicit versioned own tuple groups included occurrences into shared entities and rejects every conflicting mapped literal cell. Actual ancestor identities and original review hashes bind confirmation. Up to three child levels and four models. Own and every ancestor presence remain occurrence-based; excluded populated literals and zero-child selections stay blocked. Backend support is separate from frontend/template/recovery activation.',
  properties: { key: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$' }, propertyIRI: { type: 'string' }, classIRI: { type: 'string' }, iriPrefix: { type: 'string', maxLength: 2000, description: 'HTTP(S) prefix ending in / without query, fragment or credentials. Child IRIs must not overlap source/siblings/known targets.' },
    identity: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'columnIndices', 'literalConflict'], description: 'Explicit own/shared identity only. Exact ordered lexical values preserve leading zeros. One tuple per included occurrence; no list splitting, inference, cross-model merging or automatic acceptance. Literal rules use distinct consistent entities. Omission inherits primary columns, including below an own-identity ancestor.',
      properties: { schemaVersion: { const: 'sodpub-shared-child-identity-1' }, columnIndices: { type: 'array', minItems: 1, maxItems: 4, uniqueItems: true, items: { type: 'integer', minimum: 0, maximum: 19999 } }, literalConflict: { const: 'reject' } } },
    parentKey: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$', description: 'Optional distinct active parent child-model key. Method 4 with legacy presence, or method 6 with expression presence; no self/cyclic/missing parents or more than three child levels. Changes may not push existing descendants beyond the depth bound. Ancestors must pass current source/ontology/value/review checks. Omit for a primary row parent (original methods 1/2/3, or expression method 5).' },
    presence: { description: 'Omit for every-row children. Nonempty modes retain method 2; flat AND/OR conditions use method 3. Expression mode uses method 5, or 6 with parentKey; legacy hierarchical definitions retain method 4. Exact lexical text, explicit decimal ranges or nonempty criteria; no source rewriting. Empty numeric cells fail the leaf criterion, so NOT can match them; require nonempty explicitly where intended. Every invalid nonempty numeric condition value blocks acceptance/export, including negated and short-circuited branches. Child rules apply only to emitted rows; findings retain original source rows. Excluded nonempty mapped child values and zero-child selections remain blocked. Statement bounds count all source rows conservatively.', oneOf: [
      { type: 'object', additionalProperties: false, required: ['mode', 'columnIndices'], properties: { mode: { enum: ['any-nonempty', 'all-nonempty'] }, columnIndices: { type: 'array', minItems: 1, maxItems: 8, uniqueItems: true, items: { type: 'integer', minimum: 0 } } } },
      { type: 'object', additionalProperties: false, required: ['mode', 'conditions'], properties: { mode: { enum: ['all-conditions', 'any-conditions'] }, conditions: { type: 'array', minItems: 1, maxItems: 4, uniqueItems: true, items: nestedPresenceConditionSchema, description: 'Canonical sort by positional column/criterion. Different criteria may share a column. Equivalent duplicates, including equivalent numeric bounds, are refused.' } } },
      { type: 'object', additionalProperties: false, required: ['mode', 'expression'], properties: { mode: { const: 'expression' }, expression: { ...nestedPresenceExpressionSchema(), description: 'At most four node levels including the root, eight leaf-condition occurrences, 24 total nodes and eight operands per group. Canonically sort AND/OR operands; refuse duplicate canonical siblings. NOT has exactly one operand. Repeated criteria in different branches remain separate occurrences. Canonical zero-based node paths bind counts and exclusion findings.' } } }
    ] },
    assignments: { type: 'array', minItems: 1, maxItems: 8, items: { type: 'object', additionalProperties: false, required: ['columnIndex', 'propertyIRI'], properties: { columnIndex: { type: 'integer', minimum: 0 }, propertyIRI: { type: 'string' }, language: literalLanguageSchema, valuePolicy: { ...literalValuePolicySchema, description: 'Explicit rules on emitted child rows only, including required values and lexical uniqueness. Retained with the presence definition in review/export evidence; no CSVW change.' } } }, description: 'Distinct positional columns; datatype derives from the directly checked child property range. rdf:langString requires an explicit fixed language.' } } };

const nestedRelationDefinitionSchema = { type: 'object', additionalProperties: false, required: ['key', 'propertyIRI', 'reference'], anyOf: [{ required: ['sourceKey'] }, { required: ['targetKey'] }],
  description: 'Separately reviewed links between emitted primary/child entities in the same dataset. At least one endpoint must be a child; use row relationships for primary-to-primary links. Up to eight active relationships. No new entities, cross-dataset targets or source rewrites. Identical selections under another key are refused. Unknown/absent targets and populated reference columns beneath absent source children block acceptance/export.',
  properties: { key: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$' }, sourceKey: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$', description: 'Current child source; omit for primary row entities, requiring targetKey. Child-source definitions retain assessment method 1; primary-source definitions use method 2. Missing keys mean the primary model; empty strings/null are invalid.' }, targetKey: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$', description: 'Current child target; omit for primary row entities, requiring sourceKey. Primary sources can reference children in the same or other rows.' }, propertyIRI: { type: 'string', maxLength: 4096 },
    reference: { oneOf: [
      { type: 'object', additionalProperties: false, required: ['mode'], properties: { mode: { enum: ['same-row'] } }, description: 'Target of the same original source row. Target must actually be present; absence is unresolved, not optional omission.' },
      { type: 'object', additionalProperties: false, required: ['mode', 'columnIndices'], properties: { mode: { enum: ['columns'] }, columnIndices: { type: 'array', minItems: 1, maxItems: 4, uniqueItems: true, items: { type: 'integer', minimum: 0 }, description: 'Ordered positions, exactly one per selected target identifier component, which may differ from the primary tuple in explicit own/shared mode. Preserve lexical spelling and tuple order. Only an entirely empty tuple may be optional.' } } }
    ] },
    referencePolicy: { ...localReferencePolicySchema, description: 'Rules for emitted source and target entities only. All primary rows are source entities when sourceKey is omitted, even rows without children. Actual primary row types, including conditional classes, govern domain/range checks on resolved references. Per-selection acyclic requires the same nonempty sourceKey and targetKey. Joint RDF export policies combine all properties and hierarchy links.', properties: { ...localReferencePolicySchema.properties,
      required: { type: 'boolean', description: 'Every emitted source entity needs a resolved reference. For primary sources this includes every source data row.' },
      requireAllTargets: { type: 'boolean', description: 'Every emitted target entity, including unused ones, must be referenced by this selection.' },
      targetCardinality: { ...referencePolicySchema.properties.targetCardinality, description: 'Inclusive reference counts over actually emitted target entities, including unused targets. Original source target-row numbers are retained.' },
      acyclic: { type: 'boolean', description: 'Allowed only when source and target are the same child model. Inspect this selection only; other properties and hierarchy links are checked by joint export policies.' }
    } }
  } };
  const requestBodyFor = (method: string, path: string) => {
    const instanceShacl = instanceShaclRequest(method, path); if (instanceShacl) return instanceShacl;
    if (method === 'POST' && path === '/api/ops/portal-status/check') return { required: false, content: { 'application/json': { schema: { type: 'object', additionalProperties: false, maxProperties: 0 } } } };
    if (method === 'POST' && path === '/api/jobs/:jobId/portal-targets') return portalTargetChangeRequest();
    if (method === 'POST' && path === '/api/jobs/:jobId/row-subject-model/rank-properties') return propertyRankingRequest(literalValuePolicySchema);
    if (method === 'POST' && path === '/api/ops/audit/process-log/collection') return processEventCollectionRequest();
    if (method === 'POST' && path === '/api/jobs/:jobId/publication-metadata/update') return publicationMetadataUpdateRequest();
    if (method === 'POST' && path.startsWith('/api/rdf-collections')) return retainedCollectionRequest(path);
    if (method === 'POST' && path === '/api/jobs/:jobId/composed-rdf/collection') return rdfCollectionRequest();
    if (method === 'POST' && path === '/api/composed-rdf/collection') return rdfCollectionRequest(true);
    if (method === 'POST' && path === '/api/jobs/:jobId/composed-rdf/exports') return composedRdfRetentionRequest();
    if (method === 'POST' && ['/api/jobs/:jobId/composed-rdf/preview', '/api/jobs/:jobId/composed-rdf/download'].includes(path)) return composedRdfRequest(path.endsWith('/download'));
    if (path === '/api/jobs/:jobId/drafts/:kind' && ['PUT', 'DELETE'].includes(method)) return workbenchDraftRequest(method);
    if (method === 'POST' && path === '/api/jobs/:jobId/operations') return { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['operationId', 'kind', 'revision', 'actor', 'rationale', 'confirmed'], properties: {
        operationId: { type: 'string', format: 'uuid', description: 'Lowercase UUID v4. Retain and reuse the exact request to reconcile a lost response. An existing operation is not executed twice, including failed/interrupted outcomes.' },
        kind: { enum: [...LOCAL_OPERATION_KINDS] }, revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact preview revision binds all current output file bytes, profile lock, implementation, identity policy and the applicable portal, archival or RDF snapshot/policy. Checked again under the job lock or ordered source/target locks before effects.' },
        actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true },
        draftRevision: { type: 'string', pattern: '^[a-f0-9]{64}$' },
        publicationRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Required for publication kinds: exact CKAN/piveau/public CSV distribution preflight revision displayed to the operator. Distinct from the whole-input operation revision. Reconciliation must retain it unchanged.' },
        archivalRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Required for archive-create: exact archival candidate revision displayed to the operator. The operation UUID is the archive UUID. Acceptance does not confirm a committed archive; reconcile the operation rather than silently requesting another version.' },
        rdfRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Required for instance-rdf-export: exact semantic preview revision. Bind the same optional graphPolicy; distinct from the complete operation-input revision.' },
        publicRdf: { $ref: '#/components/schemas/PublicRdfSelection' },
        compositionRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Required for composed-rdf-retain: exact displayed composition preview revision, separate from whole operation input revision. Bind the same explicit composition selection/policy.' },
        composition: { $ref: '#/components/schemas/LocalCompositionSelection' },
        graphPolicy: { ...combinedGraphPolicySchema, description: 'Instance-rdf-export only. Same normalized policy as preview; retained on exact request reconciliation and explicit fresh retry. Unknown keys, malformed or non-RDF policies are refused.' },
        retryOf: { type: 'string', format: 'uuid', description: 'Failed/interrupted prior operation of the same kind/job, or a returned rejected/uncertain piveau attempt. New UUID and current preview required. Unknown remote effects require separate inspection first; a known rejection does not. RDF retries must retain the original normalized graph policy; intentionally changed rules require a separate new operation. Composition retries retain the same explicit dataset selection and joint rules, using a fresh current context.' },
        acknowledgeUncertain: { type: 'boolean', description: 'Must be true for every publication retry or a local retry whose prior execution may have changed files. Does not replace explicit inspection of unknown remote effects.' }
      }, allOf: [
        { if: { properties: { kind: { enum: ['ckan-publication', 'piveau-publication', 'distribution-upload'] } }, required: ['kind'] }, then: { required: ['publicationRevision'] } },
        { if: { properties: { kind: { const: 'archive-create' } }, required: ['kind'] }, then: { required: ['archivalRevision'] } },
        { if: { properties: { kind: { const: 'distribution-upload' } }, required: ['kind'] }, else: { not: { required: ['publicRdf'] } } },
        { if: { properties: { kind: { const: 'instance-rdf-export' } }, required: ['kind'] }, then: { required: ['rdfRevision'] }, else: { not: { required: ['graphPolicy'] } } },
        { if: { properties: { kind: { const: 'composed-rdf-retain' } }, required: ['kind'] }, then: { required: ['compositionRevision', 'composition'] },
          else: { not: { anyOf: [{ required: ['composition'] }, { required: ['compositionRevision'] }] } } }
      ]
    } } } };
    if (method === 'POST' && path === '/api/jobs/:jobId/operations/:operationId/stop') return { required: true, content: { 'application/json': { schema: {
      type: 'object', additionalProperties: false, required: ['controlId', 'requestSha256', 'actor', 'rationale', 'confirmed'], properties: {
        controlId: { type: 'string', format: 'uuid', description: 'Lowercase UUID v4, retained before POST. Exact same ID/intent reconciles an unknown response without another execution. A different stop for this operation conflicts.' },
        requestSha256: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Stable accepted operation intent hash from current authorized observation. Avoids binding cancellation to rapidly changing progress revisions. The exact job/operation URL remains required.' },
        actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true }
      }, description: 'Cooperative stop at the next checkpoint before the persisted commit fence. No preemption or rollback. Queued stop is immediately terminal; running acceptance is HTTP 202, not proof of cancellation. Preserve actual late success/failure and interrupted requests. Possible partial effects require documented inspection before new queued work. Current authorization applies to every request and reconciliation.'
    } } } };
    if (method === 'POST' && /^\/api\/jobs\/:jobId\/operations\/:operationId\/(cancel|acknowledge)$/.test(path)) return { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['revision', 'actor', 'rationale', ...(path.endsWith('/acknowledge') ? ['confirmed'] : [])], properties: {
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true }
      }
    } } } };
    if (method === 'POST' && path === '/api/jobs/:jobId/releases') return { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['releaseId', 'revision', 'actor', 'rationale', 'confirmed'], properties: {
        releaseId: { type: 'string', format: 'uuid', description: 'Caller-generated lowercase UUID v4. Reuse the exact ID and body to reconcile a lost response; changing the intent under an existing ID returns 409. No automatic retries.' },
        reconcileOnly: { type: 'boolean', default: false, description: 'When true, only verify an existing version or finalize a complete checked pending receipt using the original ID/revision/actor/rationale. A missing attempt returns 404; an incomplete attempt remains unchanged. Never enters the new-copy/ZIP construction path. Retained queue recovery preserves the earlier operation phase.' },
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact current /releases/preview revision, binding all source file bytes and current metadata/role/dictionary evidence.' },
        actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true }
      }
    } } } };
    if (method === 'POST' && path === '/api/jobs/:jobId/data-dictionary/update') return { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['column', 'actor', 'rationale'], properties: {
        column: { type: 'string' }, columnIndex: { type: 'integer', minimum: 0, description: 'Zero-based position, checked against the exact column name. Required for ambiguous duplicate names; always sent by the new workbench editor.' },
        draftRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Optional for old clients; the workbench always sends it. Refuse changed dictionary bytes with 409 before mutation.' },
        description: { type: 'string' }, datatype: { type: 'string', description: 'Dictionary documentation; does not transform CSV or mapping literal datatypes.' },
        unit: { type: ['string', 'null'] }, controlledVocabulary: { type: ['string', 'null'] }, stewardNote: { type: 'string' }, reviewed: { type: 'boolean' }, actor: { type: 'string' }, rationale: { type: 'string' }
      }
    } } } };
    if (method === 'POST' && path === '/api/jobs/:jobId/approval/signoff') return { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['role', 'actor', 'decision', 'rationale'], properties: {
        role: { type: 'string', description: 'Required ledger role, or admin; with auth enabled use a caller role unless admin.' },
        actor: { type: 'string', minLength: 1 }, rationale: { type: 'string', minLength: 1 }, decision: { enum: ['approved', 'rejected', 'requires-changes'] },
        draftRevision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, reviewRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Recommended; always supplied by the workbench. Exact revision from signoffs or workflow approval; binds ledger bytes, draft, current validated metadata and identity policy. Stale token returns 409 before writing. Personal mode binds actor and structured identity on the server; local/shared mode names remain assertions.' }
      }
    } } } };
    if (/\/execution\/(pause|cancel|resume)$/.test(path)) return { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['confirmed', 'epoch', 'controlRevision', 'actor', 'rationale', ...(path.endsWith('/resume') ? ['revision'] : [])],
      properties: { confirmed: { const: true }, epoch: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Stable intent epoch from execution.control; progress writes do not invalidate it.' },
        controlRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact control-history revision; conflicts return 409.' }, revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact paused execution revision, required for resume.' },
        actor: { type: 'string', minLength: 1, maxLength: 256 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 } }
    } } } };
    if (path.endsWith('/cancellation') && path.startsWith('/internal/sodpub/zeebe/')) return { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['requestId', 'processInstanceKey', 'correlationToken', 'outcome'], properties: {
        requestId: { type: 'string', format: 'uuid' }, processInstanceKey: { type: 'string', pattern: '^[1-9][0-9]{0,18}$' }, correlationToken: { type: 'string', format: 'uuid' }, outcome: { enum: ['cancelled', 'not_found'] }
      }
    } } } };
    if (path === '/internal/sodpub/zeebe/heartbeat') return { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['broker', 'control'], properties: { broker: { enum: ['up', 'down'], description: 'Whether topology succeeded during this control cycle.' }, control: { enum: ['ready', 'error'], description: 'Whether the complete command-delivery cycle succeeded, including expected buffered duplicates. Neither value proves task success.' } }
    } } } };
    if (path.startsWith('/internal/sodpub/zeebe/jobs/')) return { required: true, content: { 'application/json': { schema: {
      type: 'object', required: ['operation', 'correlationToken', 'processInstanceKey', 'jobKey', 'bpmnProcessId'],
      properties: { operation: { enum: ['prepare', 'complete'] }, correlationToken: { type: 'string', format: 'uuid' },
        processInstanceKey: { type: 'string', pattern: '^[1-9][0-9]{0,18}$' }, jobKey: { type: 'string', pattern: '^[1-9][0-9]{0,18}$' },
        bpmnProcessId: { enum: [SODPUB_ZEEBE_PROCESS_ID, SODPUB_ZEEBE_STAGED_PROCESS_ID] }, task: { enum: [...SODPUB_ZEEBE_STEPS] } },
      oneOf: [
        { properties: { bpmnProcessId: { const: SODPUB_ZEEBE_PROCESS_ID } }, not: { required: ['task'] } },
        { required: ['task'], properties: { bpmnProcessId: { const: SODPUB_ZEEBE_STAGED_PROCESS_ID }, operation: { const: 'prepare' }, task: { enum: [...SODPUB_ZEEBE_STEPS.slice(0, 4)] } } },
        { required: ['task'], properties: { bpmnProcessId: { const: SODPUB_ZEEBE_STAGED_PROCESS_ID }, operation: { const: 'complete' }, task: { enum: [...SODPUB_ZEEBE_STEPS.slice(4)] } } }
      ], description: 'Version 1 retains two sections. Version 2 requires one exact logical task, a stable task key and committed predecessor receipt. Machine-only authentication; no source paths or CSV payload are accepted.'
    } } } };
    const nestedRelation = path.startsWith('/api/jobs/:jobId/nested-relations/');
    if (path === '/api/jobs/:jobId/target-relations/explain-row') return { required: true, content: { 'application/json': { schema: {
      type: 'object', additionalProperties: false, required: ['targetJobId', 'revision', 'assessmentRevision', 'columnIndex', 'propertyIRI', 'row'], anyOf: [{ required: ['sourceResourceKey'] }, { required: ['targetResourceKey'] }], properties: {
        targetJobId: { type: 'string', format: 'uuid' }, targetResourceKey: targetResourceKeySchema, sourceResourceKey: sourceResourceKeySchema,
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, assessmentRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact current child-target relationship preview. Unresolved or failing previews can also be explained.' },
        columnIndex: { type: 'integer', minimum: 0 }, columnIndices: { type: 'array', minItems: 2, maxItems: 4, uniqueItems: true, items: { type: 'integer', minimum: 0 } },
        propertyIRI: { type: 'string' }, referencePolicy: referencePolicySchema,
        referenceIndex: { type: 'integer', minimum: 1, maximum: 64, description: 'Only for explicit json-arrays-1 mode: existing one-based zipped reference item (default 1). Empty or invalid array rows require item 1. Schema 3 returns list count/issue, selected decoded component excerpts and ordinary exact-item target/type/presence evidence. It remains bound to the complete current relationship preview.' },
        row: { type: 'integer', minimum: 1, maximum: 100000, description: 'Existing original source data row, excluding header, including absent source children. Response bounded to 64 KiB with 200 UTF-16-unit cell excerpts. Ordinary child sources use schema 2, primary-to-child schema 1, explicit lists schema 3. Own/shared contexts use schema 4: identity interpretation, required satisfaction across source-entity occurrences, distinct-source-entity targetReferenceUse.references and separate referenceOccurrences. Actual types and own/ancestor presence remain observations, never approval.' }
      }
    } } } };
    if (path === '/api/jobs/:jobId/nested-resources/explain-row') return { required: true, content: { 'application/json': { schema: {
      type: 'object', additionalProperties: false, required: ['revision', 'assessmentRevision', 'definition', 'row'], properties: {
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, assessmentRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact recomputed full preview assessment; a failing preview can still be explained.' },
        definition: nestedResourceDefinitionSchema, row: { type: 'integer', minimum: 1, maximum: 100000, description: 'Existing original data row, excluding header. Read-only explanation bounded to 64 KiB, lexical excerpts to 200 UTF-16 units. Own/ancestor-bound identity uses schema 2 with actual subject definition, identity cells and separate entity/occurrence/conflict counts; ordinary presence keeps schema 1. A failing preview remains explainable. Does not confirm validity or save a decision.' }
      }
    } } } };
    if (path === '/api/jobs/:jobId/nested-resources/preview' || path === '/api/jobs/:jobId/nested-relations/preview') return { required: true, content: { 'application/json': { schema: {
      type: 'object', additionalProperties: false, required: ['revision', 'definition'], properties: { revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, definition: nestedRelation ? nestedRelationDefinitionSchema : nestedResourceDefinitionSchema }
    } } } };
    if (path === '/api/jobs/:jobId/nested-resources/review' || path === '/api/jobs/:jobId/nested-relations/review') return { required: true, content: { 'application/json': { schema: {
      type: 'object', additionalProperties: false, required: ['revision', 'action', 'actor', 'rationale', 'confirmed'],
      anyOf: [{ required: ['definition', 'assessmentRevision'], properties: { action: { enum: ['accepted', 'rejected'] } }, not: { required: ['key'] } }, { required: ['key'], properties: { action: { enum: ['removed'] } }, not: { anyOf: [{ required: ['definition'] }, { required: ['assessmentRevision'] }] } }],
      properties: { revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Preview revision for acceptance/rejection; historyRevision for source-owned removal.' },
        definition: nestedRelation ? nestedRelationDefinitionSchema : nestedResourceDefinitionSchema, assessmentRevision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, key: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,31}$', description: nestedRelation ? 'Retained relationship key for source-owned removal; no current child/model/ontology context required.' : 'Retained key for removal. Active direct children must be removed or explicitly reparented/reviewed first. Leaf removal needs no current model/ontology context.' }, action: { enum: ['accepted', 'rejected', 'removed'] },
        actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true } }
    } } } };
    if (method === 'POST' && path === '/api/jobs/:jobId/row-subject-model/compare-properties') return {
      required: true, content: { 'application/json': { schema: { type: 'object', additionalProperties: false, required: ['revision', 'columnIndex', 'propertyIRIs'], properties: {
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, columnIndex: { type: 'integer', minimum: 0 },
        propertyIRIs: { type: 'array', minItems: 1, maxItems: 10, uniqueItems: true, items: { type: 'string' }, description: 'Explicit current ontology properties, returned in the supplied order. No recommendation score. At most 100000 rows and 8 MiB CSV.' }, language: literalLanguageSchema, valuePolicy: literalValuePolicySchema
      } } } }
    };
    if (method === 'POST' && path === '/api/jobs/:jobId/row-subject-model/profile-column') return {
      required: true, content: { 'application/json': { schema: { type: 'object', additionalProperties: false, required: ['revision', 'columnIndex'], properties: {
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact current property-options revision. Changed source/model/ontology/review context returns 409.' },
        columnIndex: { type: 'integer', minimum: 0, description: 'Zero-based positional column. Profiles at most 100000 data rows and 8 Mi UTF-16 code units; no writes or automatic constraints.' }
      } } } }
    };
    if (!["POST", "PUT", "PATCH"].includes(method)) return undefined;
    if (path === '/api/ops/audit/delivery') return {
      required: true, content: { 'application/json': { schema: { type: 'object', required: ['revision', 'confirmed', 'mode', 'actor', 'rationale'],
        properties: { revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact local.revision from GET audit status. New records or delivery progress can require renewed confirmation.' }, confirmed: { const: true },
          mode: { enum: ['pending', 'all'], description: 'pending retains the previously handled prefix; it does not copy that prefix to a changed destination. all starts from the complete retained local history; SQL receipts prevent reapplying committed records.' },
          actor: { type: 'string', minLength: 1, maxLength: 200, description: 'Local/shared modes: asserted confirming operator. Personal mode: replaced by the authenticated principal ID; the receipt retains server-derived verifiedActor.' }, rationale: { type: 'string', minLength: 1, maxLength: 2000 } }
      } } }
    };
    if (path === '/api/jobs/:jobId/execution/retry') return {
      required: true, content: { 'application/json': { schema: {
        type: 'object', required: ['revision', 'confirmed'], additionalProperties: false,
        properties: { revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact revision from GET execution. Changed state returns 409.' }, confirmed: { const: true } }
      } } }
    };
    if (path === '/api/jobs/:jobId/review') return {
      required: true, content: { 'application/json': { schema: {
        oneOf: [
          { type: 'object', required: ['acceptAll'], properties: { acceptAll: { const: true } }, not: { required: ['decisions'] } },
          { type: 'object', required: ['decisions'], properties: { acceptAll: { const: false }, decisions: { type: 'array', items: {
            type: 'object', required: ['suggestionId', 'accepted'], properties: { suggestionId: { type: 'string' }, accepted: { type: 'boolean' }, rationale: { type: 'string' }, newValue: { type: 'string' } }
          } } } }
        ], description: 'The server validates original values, target/header collisions and edited-value rationales before committing decisions. Bulk acceptance retains loss-prevention rejections. Acknowledgment means the review is persisted; async acceptance does not mean packaging has completed.'
      } } }
    };
    if (path === '/api/jobs/:jobId/target-relations/review') return {
      required: true, content: { 'application/json': { schema: { type: 'object', required: ['targetJobId', 'revision', 'columnIndex', 'propertyIRI', 'action', 'actor', 'rationale', 'confirmed'], properties: {
        targetJobId: { type: 'string', format: 'uuid', description: 'Canonical lowercase UUID of the retained target job.' },
        targetResourceKey: targetResourceKeySchema,
        sourceResourceKey: sourceResourceKeySchema,
        referencePolicy: referencePolicySchema,
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Options revision for acceptance/rejection. For removal use the source history revision; target availability is not required.' },
        assessmentRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Required for acceptance/rejection: exact token from target-relations/check.' },
        columnIndex: { type: 'integer', minimum: 0 },
        columnIndices: { type: 'array', minItems: 2, maxItems: 4, uniqueItems: true, items: { type: 'integer', minimum: 0 }, description: 'Exact ordered reference tuple; first component equals columnIndex.' },
        propertyIRI: { type: 'string' }, action: { enum: ['accepted', 'rejected', 'removed'] },
        actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true }
      } } } }
    };
    if (path === '/api/jobs/:jobId/target-relations/options' || path === '/api/jobs/:jobId/target-relations/check') return {
      required: true, content: { 'application/json': { schema: { type: 'object', required: ['targetJobId', ...(path.endsWith('/check') ? ['revision', 'columnIndex', 'propertyIRI'] : [])], properties: {
        targetJobId: { type: 'string', format: 'uuid', description: 'Canonical lowercase UUID of a different completed local job with a current reviewed row model. No external URLs.' },
        targetResourceKey: targetResourceKeySchema,
        sourceResourceKey: sourceResourceKeySchema,
        ...(path.endsWith('/check') ? { referencePolicy: referencePolicySchema } : {}),
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact options revision binding both model contexts. Source or target changes return 409.' },
        columnIndex: { type: 'integer', minimum: 0, description: 'First source reference column, matching the first target identifier component.' },
        columnIndices: { type: 'array', minItems: 2, maxItems: 4, uniqueItems: true, items: { type: 'integer', minimum: 0 }, description: 'Required for composite targets, in target-key order and starting with columnIndex.' },
        propertyIRI: { type: 'string', description: 'Object property from the source model ontology. Domain is checked against source class; range against target class. Preview only.' }
      } } } }
    };
    if (path === '/api/jobs/:jobId/row-subject-model/review-relation') return {
      required: true, content: { 'application/json': { schema: { type: 'object', required: ['revision', 'columnIndex', 'propertyIRI', 'action', 'actor', 'rationale', 'confirmed'], properties: {
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Current relations context revision, including decision history.' },
        referencePolicy: localReferencePolicySchema,
        assessmentRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Required for accepted/rejected: exact check-relation assessment. Removal needs only a current context and matching active assignment.' },
        columnIndex: { type: 'integer', minimum: 0 }, propertyIRI: { type: 'string' }, action: { enum: ['accepted', 'rejected', 'removed'] },
        columnIndices: { type: 'array', minItems: 2, maxItems: 4, uniqueItems: true, items: { type: 'integer', minimum: 0 }, description: 'Exact ordered reference columns from the assessment, starting with columnIndex. Required for composite targets. Removal must identify the complete old selection even if the model changed.' },
        actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true }
      } } } }
    };
    if (path === '/api/jobs/:jobId/row-subject-model/check-relation') return {
      required: true, content: { 'application/json': { schema: { type: 'object', required: ['revision', 'columnIndex', 'propertyIRI'], properties: {
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact revision from row-subject-model/relations. Missing/stale model or context returns 409.' },
        referencePolicy: localReferencePolicySchema,
        columnIndex: { type: 'integer', minimum: 0, description: 'First reference column. For single-key models omit columnIndices.' },
        columnIndices: { type: 'array', minItems: 2, maxItems: 4, uniqueItems: true, items: { type: 'integer', minimum: 0 }, description: 'Required for composite targets: one reference column per identifier component in matching order, starting with columnIndex. All-empty tuples mean no reference; partly empty tuples are unresolved.' },
        propertyIRI: { type: 'string', description: 'Explicit owl:ObjectProperty from the retained row model ontology. Preview does not apply it.' }
      } } } }
    };
    if (path === '/api/jobs/:jobId/instance-rdf/export') return {
      required: true, content: { 'application/json': { schema: { type: 'object', required: ['revision', 'actor', 'confirmed'], properties: {
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact current instance-rdf/preview revision.' }, actor: { type: 'string', minLength: 1, maxLength: 200 }, confirmed: { const: true },
        graphPolicy: combinedGraphPolicySchema
      } } } }
    };
    if (path === '/api/jobs/:jobId/row-subject-model/review-property') return {
      required: true, content: { 'application/json': { schema: { type: 'object', required: ['assessmentRevision', 'columnIndex', 'propertyIRI', 'action', 'actor', 'rationale', 'confirmed'], properties: {
        assessmentRevision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'From check-property; binds the exact property, positional column, optional language/value policy and current context.' }, language: literalLanguageSchema,
        valuePolicy: literalValuePolicySchema,
        columnIndex: { type: 'integer', minimum: 0 }, propertyIRI: { type: 'string' }, action: { enum: ['accepted', 'rejected', 'removed'] },
        actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true }
      } } } }
    };
    if (path === '/api/jobs/:jobId/row-subject-model/check-property') return {
      required: true, content: { 'application/json': { schema: { type: 'object', required: ['revision', 'columnIndex', 'propertyIRI'], properties: {
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Current revision from row-subject-model/properties. Stale or missing reviewed model returns 409.' }, language: literalLanguageSchema,
        valuePolicy: literalValuePolicySchema,
        columnIndex: { type: 'integer', minimum: 0 }, propertyIRI: { type: 'string', description: 'Property declared in the saved row model ontology. Assessment does not assign it.' }
      } } } }
    };
    if (path === '/api/jobs/:jobId/row-subject-model/preview' || path === '/api/jobs/:jobId/row-subject-model/save') return {
      required: true, content: { 'application/json': { schema: { type: 'object',
        required: ['columnIndex', 'iriPrefix', 'ontologyImportId', 'classIRI', ...(path.endsWith('/save') ? ['revision', 'actor', 'rationale', 'confirmed'] : [])],
        properties: {
          columnIndex: { type: 'integer', minimum: 0, description: 'Zero-based identifier column; first component when columnIndices is supplied.' },
          columnIndices: { type: 'array', minItems: 2, maxItems: 4, uniqueItems: true, items: { type: 'integer', minimum: 0 }, description: 'Optional ordered composite identifier columns. First item must equal columnIndex. Every component must be nonempty; the entire tuple must be unique. Omit for the unchanged single-column policy.' },
          iriPrefix: { type: 'string', maxLength: 2000, description: 'Absolute HTTP(S) prefix ending in / without credentials, query or fragment. Each exact identifier component becomes a separate percent-encoded path segment in the reviewed order.' },
          ontologyImportId: { type: 'string', pattern: '^[a-f0-9]{64}$' }, classIRI: { type: 'string', description: 'The primary explicitly declared named class from this retained ontology import.' },
          additionalClassIRIs: { type: 'array', minItems: 1, maxItems: 3, uniqueItems: true, items: { type: 'string', format: 'uri' }, description: 'Additional declared classes from the same import, excluding classIRI. All selected classes apply to every row. Canonically sorted; omit for the legacy single-class model. No inheritance or class consistency checking.' },
          conditionalClasses: { type: 'array', minItems: 1, maxItems: 8, uniqueItems: true,
            description: 'Add declared classes from the same import using either legacy exact/numeric conditions with optional AND, or a bounded AND/OR/NOT expression. Up to eight rules and four distinct uniform/conditional classes in total, combined across both forms. No duplicate canonical rules or classes already applied uniformly. Canonically sorted; omit when unused. No trimming or inference. Expressions select row-model method 7; earlier forms retain methods 1–6.',
            items: { oneOf: [{ type: 'object', additionalProperties: false, required: ['columnIndex', 'classIRI'], oneOf: conditionChoice, properties: {
              ...conditionProperties, classIRI: { type: 'string', format: 'uri' },
              and: { type: 'array', minItems: 1, maxItems: 3, description: 'Additional text or numeric conditions; all must match. Use distinct column positions across the entire rule. Canonically sorted by position including the first condition. Omit when unused.',
                items: { type: 'object', additionalProperties: false, required: ['columnIndex'], oneOf: conditionChoice, properties: conditionProperties } }
            } }, { type: 'object', additionalProperties: false, required: ['classIRI', 'expression'], properties: {
              classIRI: { type: 'string', format: 'uri' }, expression: { ...nestedPresenceExpressionSchema(), description: 'Up to four levels including root, eight condition occurrences, 24 nodes, eight operands per group. Exact text, decimal ranges and nonempty cells; NOT reverses one operand including groups. Canonically sorted groups reject duplicate siblings. Empty numeric cells fail the leaf and may match NOT; add nonempty with AND when required. Invalid nonempty numeric cells in every branch block model saving and independent RDF generation, even in skipped branches; they never produce a class match. Full node/condition counts and bounded numeric findings are returned in conditionalClassMatches. Legacy numeric rules keep their earlier missing/invalid-value semantics.' }
            } }] } },
          revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact preview revision bound to data, CSVW, imports, model history and definition.' },
          actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true }
        }
      } } }
    };
    if (path === '/api/jobs/:jobId/ontologies/bundles/preview' || path === '/api/jobs/:jobId/ontologies/bundles/import') return {
      required: true, content: { 'application/json': { schema: { type: 'object', additionalProperties: false,
        required: path.endsWith('/import') ? ['sources', 'hierarchyMode', 'importId', 'sourceName', 'actor', 'confirmed'] : ['sources', 'hierarchyMode'],
        properties: {
          sources: { type: 'array', minItems: 2, maxItems: 4, description: 'Distinct original single-source imports from this completed job, pinned to complete original record bytes observed by GET ontologies. No nested bundles or repeated identical source/base under different modes. Combined original records <=2 MiB, parsed statements <=10000, original bases/expanded named and datatype IRIs <=2000 characters; complete prefix-free derived Turtle <=1 MiB, inspection/provenance <=1 MiB, retained bundle <=4 MiB. Limits refuse complete oversized inputs rather than truncate.', items: { type: 'object', additionalProperties: false, required: ['importId', 'recordSha256'], properties: {
            importId: { type: 'string', pattern: '^[a-f0-9]{64}$' }, recordSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }
          } } },
          hierarchyMode: { enum: ['direct', 'named-rdfs', 'named-equivalence', 'named-disjointness'], description: 'Explicit interpretation of the merged source; original sources retain their original policies. Relative IRIs are resolved under each original base; blank nodes remain separate. Named positive/reverse paths and disjointness examples retain original source IDs. No external imports, automatic mapping, RDF closure, full OWL consistency or independent alignment judgment.' },
          importId: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact preview identity binding original record pins, selected policy and derived bytes.' },
          sourceName: { type: 'string', minLength: 1, maxLength: 200 }, actor: { type: 'string', minLength: 1, maxLength: 200 }, confirmed: { const: true }
        }
      } } }
    };
    if (path === '/api/jobs/:jobId/ontologies/preview' || path === '/api/jobs/:jobId/ontologies/import') return {
      required: true, content: { 'application/json': { schema: { type: 'object',
        required: path.endsWith('/import') ? ['turtle', 'baseIRI', 'importId', 'sourceName', 'actor', 'confirmed'] : ['turtle', 'baseIRI'],
        properties: {
          turtle: { type: 'string', minLength: 1, description: 'UTF-8 Turtle, at most 262144 bytes, 10000 statements and 200 named classes/properties each. No remote imports.' },
          baseIRI: { type: 'string', format: 'uri', description: 'Absolute HTTP(S) base IRI without credentials or fragment; used only for local resolution.' },
          hierarchyMode: { type: 'string', enum: ['direct', 'named-rdfs', 'named-equivalence', 'named-disjointness'], default: 'direct', description: 'Explicit local policy bound to a separate source/policy ID. Direct, named-rdfs and named-equivalence retain their policies. Named-equivalence follows named owl:equivalentClass/equivalentProperty with path-edge provenance. Named-disjointness additionally checks actual row-class sets against named owl:disjointWith axioms, including subclass/equivalence paths; positive conflict findings block reviewed primary/child models and literal applicability. This is not complete OWL consistency or proof of consistency when no conflict is found. No complex expressions, AllDisjointClasses expansion, sameAs, external imports, mapping assignments or extra RDF statements. Bounds: 400 class nodes including disjoint endpoints, 200 property nodes, 1000 directed edges of each kind including reverse equivalences, 1000 disjoint source axioms, 32 links per shortest path, 200 effective terms, 2000 characters per IRI, 1 MiB inspection. Class checks retain complete row/conflict counts, at most 16 actual class sets, 20 row examples and 256 KiB illustrative proofs within 512 KiB.' },
          importId: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact preview identifier bound to source bytes, normalized base IRI and the explicitly selected nondefault interpretation policy.' },
          sourceName: { type: 'string', minLength: 1, maxLength: 200 },
          actor: { type: 'string', minLength: 1, maxLength: 200 }, confirmed: { const: true }
        }
      } } }
    };
    if (path === '/api/jobs/:jobId/object-storage/export-reviewed') return {
      required: true, content: { 'application/json': { schema: { type: 'object', required: ['revision', 'actor', 'confirmed'], properties: {
        revision: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Exact content and target revision returned by the export preview.' },
        actor: { type: 'string', minLength: 1, maxLength: 200 }, confirmed: { const: true }
      } } } }
    };
  if (path === '/api/jobs/:jobId/piveau/publish') return {
    required: false, content: { 'application/json': { schema: { type: 'object', properties: {
      revision: { type: 'string', description: 'Exact current piveau preview revision; required for dryRun=false.' },
      actor: { type: 'string', maxLength: 200 }, confirmed: { type: 'boolean', description: 'Must be true for live metadata transfer. No CSV upload.' }
    } } } }
  };
  if (path === '/api/jobs/:jobId/ckan/publish') return {
    required: false, content: { 'application/json': { schema: { type: 'object', properties: {
      revision: { type: 'string', description: 'Required for dryRun=false. Exact revision returned by /ckan/preview; stale metadata, files, signoffs or target return 409.' },
      actor: { type: 'string' }
    } } } }
  };
  if (path === '/api/jobs/:jobId/semantic-mappings') return {
    required: true,
    content: { 'application/json': { schema: {
      type: 'object', required: ['revision', 'confirmed', 'actor', 'rationale', 'decisions'],
      properties: {
        datatypeOverrides: { type: 'array', description: 'Optional positional array with one choice per column: null uses inference, string forces text. Omission preserves current choices. No CSV value conversion. Accepted properties are checked against the selected types.', items: { type: 'string', nullable: true, enum: ['string', null] } },
        revision: { type: 'string', description: 'Exact revision returned by GET; changed source, metadata, CSVW, catalog or review returns 409.' },
        confirmed: { const: true }, actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 },
        decisions: { type: 'array', description: 'Exactly one decision per zero-based column index. Accepted terms must be eligible for that column; other decisions require termId: null.', items: {
          type: 'object', required: ['columnIndex', 'decision', 'termId'], properties: {
            columnIndex: { type: 'integer', minimum: 0 }, decision: { enum: ['pending', 'rejected', 'accepted'] },
            termId: { enum: [...SEMANTIC_TERMS.map((term) => term.id), null] }
          }
        } }
      }
    } } }
  };
  if (path === "/api/user-statistics/events") {
    return {
      required: true,
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/FrontendUserStatisticsEvent" }
        }
      }
    };
  }
  if (path === "/api/jobs") {
    return {
      required: true,
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            required: ["file"],
            properties: {
              file: { type: "string", format: "binary" },
              title: { type: "string" },
              description: { type: "string" },
              delimiter: { type: "string", enum: ["auto", ";", ",", "\t", "|"], default: "auto",
                description: "CSV delimiter for the entire job. Omit or use auto for detection; tab is a literal tab character." }
            }
          }
        }
      }
    };
  }
  return {
    required: false,
    content: {
      "application/json": {
        schema: {
          type: "object",
          additionalProperties: true
        }
      }
    }
  };
};

export const createOpenApiSpec = () => {
  const endpointContract = createApiEndpointContract();
  const paths: Record<string, Record<string, unknown>> = {};

  for (const endpoint of endpointContract.endpoints) {
    const openPath = pathToOpenApiPath(endpoint.path);
    const method = endpoint.method.toLowerCase();
    paths[openPath] = paths[openPath] ?? {};
    const ontologyInputOperation = ontologySourceOperation(endpoint.method, endpoint.path);
    if (ontologyInputOperation) {
      paths[openPath][method] = { operationId: operationId(endpoint.method, endpoint.path), summary: endpoint.purpose, tags: ['ontology-sources'], ...ontologyInputOperation };
      continue;
    }
    const caseOperation=archivalCaseOperation(endpoint.method,endpoint.path);
    if(caseOperation){paths[openPath][method]={operationId:operationId(endpoint.method,endpoint.path),summary:endpoint.purpose,tags:['archival-cases'],...caseOperation};continue;}
    const originalSourceOperation = csvOriginalSourceOperation(endpoint.method, endpoint.path);
    const versionOperation = datasetVersionOperation(endpoint.method, endpoint.path);
    const recordOperation = portalRecordOperation(endpoint.method, endpoint.path);
    if (recordOperation) {
      paths[openPath][method] = { operationId: operationId(endpoint.method, endpoint.path), summary: endpoint.purpose, tags: ['portal-records'], ...recordOperation };
      continue;
    }
    if (versionOperation) {
      paths[openPath][method] = { operationId: operationId(endpoint.method, endpoint.path), summary: endpoint.purpose, tags: ['dataset-versions'], ...versionOperation };
      continue;
    }
    if (originalSourceOperation) {
      paths[openPath][method] = { operationId: operationId(endpoint.method, endpoint.path), summary: endpoint.purpose, tags: ['csv-intake'], ...originalSourceOperation };
      continue;
    }
    const reviewWorkspaceOperation = csvReviewResumptionOperation(endpoint.method, endpoint.path) ?? csvReviewWorkspaceOperation(endpoint.method, endpoint.path);
    if (reviewWorkspaceOperation) {
      paths[openPath][method] = { operationId: operationId(endpoint.method, endpoint.path), summary: endpoint.purpose, tags: ['csv-review'], ...reviewWorkspaceOperation };
      continue;
    }
    const inventoryOperation = jobInventoryOperation(endpoint.method, endpoint.path);
    if (inventoryOperation) {
      paths[openPath][method] = { operationId: operationId(endpoint.method, endpoint.path), summary: endpoint.purpose, tags: ['job-inventory'], ...inventoryOperation };
      continue;
    }
    const uploadOperation = jobUploadOperation(endpoint.method, endpoint.path);
    if (uploadOperation) {
      paths[openPath][method] = { operationId: operationId(endpoint.method, endpoint.path), summary: endpoint.purpose, tags: ['job-uploads'], ...uploadOperation };
      continue;
    }
    const parameters: { name: string; in: string; required: boolean; schema: Record<string, unknown>; description?: string }[] = Array.from(endpoint.path.matchAll(/:([A-Za-z0-9_]+)/g)).map((match) => ({
      name: match[1],
      in: "path",
      required: true,
      schema: { type: "string" }
    }));
    const requestBody = requestBodyFor(endpoint.method, endpoint.path);
    if (endpoint.path === '/api/jobs/:jobId/instance-shacl/assessments/:attemptId/:artifact') parameters.push({ name: 'receiptSha256', in: 'query', required: true,
      schema: { type: 'string', pattern: '^[a-f0-9]{64}$' }, description: 'Exact selected receipt pin. A changed/incomplete/damaged artifact is refused before download.' });
    const composedHistoricalFile = endpoint.path.startsWith('/api/jobs/:jobId/composed-rdf/exports/:revision/');
    const composedBundle = composedHistoricalFile && endpoint.path.endsWith('/bundle');
    const rdfCollection = ['/api/jobs/:jobId/composed-rdf/collection', '/api/composed-rdf/collection'].includes(endpoint.path);
    const retainedDownload = endpoint.path === '/api/rdf-collections/:collectionId/download';
    const retainedSchema = retainedCollectionResponse(endpoint.method, endpoint.path);
    if (endpoint.path.startsWith('/api/rdf-collections/:collectionId')) parameters.find(parameter => parameter.name === 'collectionId')!.schema = { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
    if (retainedDownload || endpoint.path === '/api/rdf-collections/:collectionId/receipt') parameters.push({ name: 'receiptSha256', in: 'query', required: true,
      schema: { type: 'string', pattern: '^[a-f0-9]{64}$' }, description: 'Exact original collection retention receipt hash from checked history/detail. Full ZIP and nested originals are checked before serving. No source job directory is required.' });
    const composedDownload = endpoint.path === '/api/jobs/:jobId/composed-rdf/download' || composedHistoricalFile && endpoint.path.endsWith('/download');
    const composedPreview = endpoint.path === '/api/jobs/:jobId/composed-rdf/preview';
    const composedDependencies = endpoint.path === '/api/jobs/:jobId/composed-rdf/dependencies';
    if (composedDependencies) parameters.push({ name: 'jobIds', in: 'query', required: false,
      schema: { type: 'string', maxLength: 1024 }, description: 'URI-encoded JSON array of 1–12 distinct lowercase job UUIDs including the path job; default is the path job alone. Recursively inspect active accepted local target histories, at most 36 jobs; no partial truncation or automatic application.' });
    const composedSchema = endpoint.path === '/api/jobs/:jobId/composed-rdf/exports' ? endpoint.method === 'GET' ? 'ComposedRdfHistory' : 'ComposedRdfRetainedResult'
      : composedDependencies ? 'ComposedRdfDependencies' : composedHistoricalFile && endpoint.path.endsWith('/receipt') ? 'ComposedRdfReceipt' : composedHistoricalFile && endpoint.path.endsWith('/observation') ? 'ComposedRdfPreview' : undefined;
    if (composedHistoricalFile) {
      parameters.find(parameter => parameter.name === 'revision')!.schema = { type: 'string', pattern: '^[a-f0-9]{64}$' };
      parameters.push({ name: 'receiptSha256', in: 'query', required: true, schema: { type: 'string', pattern: '^[a-f0-9]{64}$' }, description: 'Exact original receipt hash from checked history. Every download verifies all retained files; current source/target models are not assessed or required. No substitute or regeneration.' });
    }
    const workbenchDraft = endpoint.path === '/api/jobs/:jobId/drafts/:kind';
    const workbenchInventory = endpoint.path === '/api/jobs/:jobId/drafts';
    const workbenchSaved = endpoint.path === '/api/jobs/:jobId/drafts/:kind/saved';
    if (workbenchSaved) {
      parameters.find(parameter => parameter.name === 'kind')!.schema = { type: 'string', enum: [...WORKBENCH_DRAFT_KINDS] };
      parameters.push({ name: 'version', in: 'query', required: true, schema: { type: 'string', format: 'uuid' }, description: 'Exact saved version from inventory. Not a context token or restore permission; a changed version returns 409. No automatic substitution.' });
    }
    if (workbenchDraft) {
      parameters.find(parameter => parameter.name === 'kind')!.schema = { type: 'string', enum: [...WORKBENCH_DRAFT_KINDS] };
      if (endpoint.method !== 'GET') parameters.push({ name: 'If-Match', in: 'header', required: true, schema: { type: 'string', pattern: '^"[a-f0-9]{64}"$' }, description: 'Quoted exact observation revision from GET or the preceding write. Concurrent checkpoint OR source-context changes require refresh and a new explicit decision; no wildcard or unconditional overwrite.' });
    }
    const asynchronousWorkflow = endpoint.method === 'POST' && ['/api/jobs', '/api/jobs/:jobId/review'].includes(endpoint.path);
    const initialExecutionPage = endpoint.path === '/api/execution/jobs';
    const propertyRanking = endpoint.path === '/api/jobs/:jobId/row-subject-model/rank-properties';
    const modelingOverview = endpoint.path === '/api/jobs/:jobId/modeling/overview';
    const semanticWorkflow = endpoint.path === '/api/jobs/:jobId/workflow/semantic';
    const publicationHandoff = endpoint.path === '/api/jobs/:jobId/workflow/publication';
    const publicDistribution = endpoint.path === '/api/jobs/:jobId/distribution/preview';
    const publicDistributionObservation = endpoint.path === '/api/jobs/:jobId/distribution/status';
    if (publicDistributionObservation) parameters.push({ name: 'distributionId', in: 'query', required: false, schema: { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' }, description: 'Saved additional representation ID; omission selects the primary CSV. Other query parameters, URLs and client-supplied expected hashes are refused. Explicit manual network observation, never an upload.' });
    const publicRdfDistribution = endpoint.path === '/api/jobs/:jobId/distribution/rdf/preview';
    if (publicRdfDistribution) parameters.push({ name: 'selection', in: 'query', required: true, schema: { type: 'string', maxLength: 1024 }, description: 'URI-encoded JSON PublicRdfSelection. Exactly four fields; unknown fields and other query parameters are refused. No remote request.' });
    const ckanObservation = endpoint.path === '/api/jobs/:jobId/ckan/status';
    const portalTargets = endpoint.path === '/api/jobs/:jobId/portal-targets';
    const portalStatus = endpoint.path === '/api/ops/portal-status' || endpoint.path === '/api/ops/portal-status/check';
    if (ckanObservation) parameters.push({ name: 'verifyCsv', in: 'query', required: false, schema: { type: 'boolean', default: false },
      description: 'Explicitly authorize one unauthenticated origin-allowed CSV GET after package/resource identity checks. Default compares metadata only. No redirect/retry/credential forwarding; exact length/SHA against saved local snapshot, max 64 MiB and 60 seconds.' });
    const executionRead = initialExecutionPage || endpoint.path === '/internal/sodpub/zeebe/jobs/:jobId/activate' || endpoint.path === '/api/jobs/:jobId/execution' || /\/execution\/(preparation|completion|finalization|writers|pause|cancel|resume)$/.test(endpoint.path);
    const executionSchema = initialExecutionPage ? 'InitialExecutionPage' : endpoint.path.endsWith('/execution/writers') ? 'WriterCheckpointInspection' : endpoint.path === '/internal/sodpub/zeebe/jobs/:jobId/activate' ? 'ZeebeStageObservation' : endpoint.path.endsWith('/execution/preparation') ? 'PreparationInspection' : endpoint.path.endsWith('/execution/completion') ? 'CompletionInspection' : endpoint.path.endsWith('/execution/finalization') ? 'FinalizationInspection' : 'JobExecution';
    if (initialExecutionPage) parameters.push(
      { name: 'filter', in: 'query', required: false, schema: { enum: [...INITIAL_EXECUTION_FILTERS], default: 'all' }, description: 'Filter the complete selected scope before paging. Counters describe the complete selected scope before filtering.' },
      { name: 'jobId', in: 'query', required: false, schema: { type: 'string', format: 'uuid' }, description: 'One exact lowercase job UUID, or omit for the complete retained namespace.' },
      { name: 'before', in: 'query', required: false, schema: { type: 'string', format: 'uuid' }, description: 'Exclusive job UUID from nextBefore. Cursor must exist in the selected scope; unknown creation date first, then createdAt descending and UUID ascending. Changing job state does not invalidate the cursor. Pages are independent cache observations.' }
    );
    const localSubmission = endpoint.method === 'POST' && endpoint.path === '/api/jobs/:jobId/operations';
    const localStopSubmission = endpoint.method === 'POST' && endpoint.path === '/api/jobs/:jobId/operations/:operationId/stop';
    const localOperationSchema = endpoint.path === '/api/operations' || (endpoint.method === 'GET' && endpoint.path === '/api/jobs/:jobId/operations') ? 'LocalOperationPage'
      : endpoint.path === '/api/jobs/:jobId/operations/preview' ? 'LocalOperationPreview'
      : localSubmission || endpoint.path.startsWith('/api/jobs/:jobId/operations/') ? 'LocalOperationObservation' : null;
    if (endpoint.path === '/api/jobs/:jobId/operations/preview') parameters.push({ name: 'publicRdf', in: 'query', required: false, schema: { type: 'string', maxLength: 1024 }, description: 'distribution-upload only: URI-encoded JSON PublicRdfSelection for original retained Turtle. Omit for original CSV behavior; echo exactly on submission. Foreign targets are server-derived.' });
    if (endpoint.path === '/api/jobs/:jobId/operations/preview') parameters.push({ name: 'kind', in: 'query', required: true, schema: { enum: [...LOCAL_OPERATION_KINDS] } });
    if (endpoint.path === '/api/jobs/:jobId/operations/preview') parameters.push({ name: 'graphPolicy', in: 'query', required: false, schema: { type: 'string', maxLength: 1024 }, description: 'Instance-rdf-export only: one JSON-encoded combined graph policy object; URI-encode the JSON. Omit for no additional policy. Normalized before binding; arrays, unknown keys and malformed values are refused.' });
    if (endpoint.path === '/api/jobs/:jobId/operations/preview') parameters.push({ name: 'composition', in: 'query', required: false, schema: { type: 'string', maxLength: 1024 }, description: 'Required for composed-rdf-retain, forbidden for other kinds: URI-encoded JSON LocalCompositionSelection with 2-12 explicit jobIds including current job, and optional joint policy. Preview computes current composition under globally ordered selected/direct-target locks. No files are stored by preview.' });
    if (localOperationSchema === 'LocalOperationPage') parameters.push(
      { name: 'filter', in: 'query', required: false, schema: { enum: [...LOCAL_OPERATION_FILTERS], default: 'all' }, description: 'Apply to the complete retained job/global selection before taking the page. needs-inspection includes unacknowledged interruptions and unknown portal outcomes without double-counting overlap. Returned queue/inspection counters remain independent of this history filter.' },
      { name: 'before', in: 'query', required: false, schema: { type: 'string', format: 'uuid' }, description: 'Exclusive retained operation UUID from selection.nextBefore. Order is createdAt descending then UUID descending. Cursor remains valid when its phase/inspection changes; it must exist in this job scope. Pages are fresh observations, not a frozen snapshot.' }
    );
    const workerEndpoint = endpoint.path.startsWith('/internal/sodpub/zeebe/');
    const emptySuccess = workerEndpoint && (endpoint.path.endsWith('/heartbeat') || endpoint.path.endsWith('/acknowledge') || endpoint.path.endsWith('/cancellation'));
    const processCollection = endpoint.path === '/api/ops/audit/process-log/collection';
    const processLog = endpoint.path === '/api/ops/audit/process-log' || processCollection;
    const buildIdentity = endpoint.path === '/api/ops/build-identity';
    const serviceStatus = endpoint.path === '/api/ops/services';
    const workingRevisionSchema = endpoint.path === '/api/jobs/:jobId/working-revisions' ? 'WorkingRevisionPage' : endpoint.path === '/api/jobs/:jobId/working-revisions/:attemptId' ? 'WorkingRevisionInspection' : undefined;
    if (buildIdentity) parameters.push({ name: 'verify', in: 'query', required: false, schema: { enum: ['files'] }, description: 'Omit to read only recorded metadata. files explicitly verifies complete selected on-disk source/output inventories, up to 120 seconds; no automatic retry. One active verification per API process. Observations are not an atomic filesystem snapshot or proof of loaded code/container image.' });
    const initialPackageDownload = endpoint.path === '/api/jobs/:jobId/execution/initial-package';
    const archiveDownload = endpoint.path === '/api/jobs/:jobId/releases/:releaseId/download' || initialPackageDownload;
    if (initialPackageDownload) parameters.push({ name: 'sha256', in: 'query', required: true, schema: { type: 'string', pattern: '^[a-f0-9]{64}$' }, description: 'Exact initialArchiveSha256 from finalization inspection. Always the separately retained first archive, never a refreshed working ZIP. Operator/steward/auditor access, fixed-file checks and job lock through delivery.' });
    const archiveSchema = endpoint.method === 'GET' ? endpoint.path === '/api/jobs/:jobId/releases' ? 'ArchivalHistory' : endpoint.path === '/api/jobs/:jobId/releases/preview' ? 'ArchivalPreview' : endpoint.path === '/api/jobs/:jobId/releases/:releaseId' ? 'ArchivalObservation' : undefined : undefined;
    if (processLog && !processCollection) parameters.push(
      { name: 'jobId', in: 'query', required: true, schema: { type: 'string', format: 'uuid' }, description: 'One exact lowercase retained job UUID; no non-job scopes or multi-case export.' },
      { name: 'format', in: 'query', required: false, schema: { enum: ['json', 'csv', 'xes'], default: 'json' } },
      { name: 'through', in: 'query', required: false, schema: { type: 'integer', minimum: 0 }, description: 'Retained head sequence, inclusive. Defaults to the current head. Pin this value for repeatable JSON/CSV snapshots.' }
    );
    if (endpoint.path === '/internal/sodpub/zeebe/commands') parameters.push({ name: 'after', in: 'query', required: false, schema: { type: 'string', format: 'uuid' }, description: 'Exclusive job cursor from nextCursor; at most 100 jobs per page. Restart at the first page after nextCursor=null.' });
    const auditReadSchema = endpoint.method === 'GET' ? endpoint.path === '/api/ops/audit' ? 'OperationalAudit' : endpoint.path === '/api/ops/audit/entries' ? 'AuditRecordPage' : endpoint.path === '/api/ops/audit/entries/:recordId' ? 'AuditRecordObservation' : undefined : undefined;
    if (endpoint.path === '/api/ops/audit/entries') parameters.push(
      { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: 500, default: 100 } },
      { name: 'before', in: 'query', required: false, schema: { type: 'integer', minimum: 1 }, description: 'Exclusive local sequence cursor; use nextBefore from the preceding page.' },
      { name: 'jobId', in: 'query', required: false, schema: { type: 'string', maxLength: 2000 }, description: 'Exact job ID or non-job scope, for example evaluation.' },
      { name: 'kind', in: 'query', required: false, schema: { enum: ['job', 'event', 'review'] } }
    );
    if (asynchronousWorkflow) parameters.push({ name: 'Prefer', in: 'header', required: false, schema: { type: 'string', enum: ['respond-async'] }, description: 'Persist and queue work without keeping the HTTP request open until completion. Local default callers retain synchronous response semantics. Zeebe-managed jobs always respond asynchronously.' });
    if (['/api/jobs/:jobId/ckan/publish', '/api/jobs/:jobId/piveau/publish'].includes(endpoint.path)) parameters.push({ name: 'dryRun', in: 'query', required: false, schema: { type: 'boolean' } });
    if (endpoint.path === '/api/jobs/:jobId/instance-rdf/download') parameters.push({ name: 'revision', in: 'query', required: true, schema: { type: 'string' } });
    if (endpoint.path === '/api/jobs/:jobId/instance-rdf/preview') parameters.push({ name: 'acyclic', in: 'query', required: false, schema: { type: 'boolean' } });
    if (endpoint.path === '/api/jobs/:jobId/instance-rdf/preview') parameters.push({ name: 'connected', in: 'query', required: false, schema: { type: 'boolean' }, description: 'Require one weakly connected source export graph, including isolated source rows.' });
    if (endpoint.path === '/api/jobs/:jobId/instance-rdf/preview') parameters.push({ name: 'maxIncomingSources', in: 'query', required: false, schema: { type: 'integer', minimum: 0, maximum: 100000 }, description: 'Maximum distinct source subjects per referenced target IRI across all exported object properties. Omit to disable.' });
    if (endpoint.path === '/api/jobs/:jobId/instance-rdf/preview') parameters.push({ name: 'maxOutgoingTargets', in: 'query', required: false, schema: { type: 'integer', minimum: 0, maximum: 100000 }, description: 'Maximum distinct target IRIs per source entity across all exported object properties. Omit to disable; zero forbids nonempty links. Canonical unsigned integer query; repeated/malformed values are refused.' });
    if (endpoint.path === '/api/jobs/:jobId/instance-rdf/preview') parameters.push({ name: 'requireOutgoingReferences', in: 'query', required: false, schema: sourceCoveragePolicySchema, description: 'Only a single literal true/false query value is accepted. True requires at least one outgoing object-property link per primary source row across all active mappings. Omit or false to disable. Repeated/array/object/malformed values are refused. Returns full primary coverage counts and bounded original-row findings; failed coverage remains inspectable with exportable false.' });
    paths[openPath][method] = {
      operationId: operationId(endpoint.method, endpoint.path),
      summary: endpoint.purpose,
      ...(endpoint.path === '/api/auth/config' ? { security: [] } : {}),
      ...(workerEndpoint ? { security: [{ workerBearer: [] }] } : {}),
      tags: [endpoint.path.split("/").filter(Boolean)[1] ?? "system"],
      parameters,
      ...(requestBody ? { requestBody } : {}),
      responses: {
        [emptySuccess ? '204' : localSubmission || localStopSubmission ? '202' : endpoint.method === 'POST' && ['/api/jobs', '/api/jobs/:jobId/releases'].includes(endpoint.path) ? '201' : /\/execution\/(retry|pause|cancel|resume)$/.test(endpoint.path) || (endpoint.method === 'POST' && endpoint.path.startsWith('/api/ops/audit/delivery')) ? '202' : '200']: {
          description: "Successful response",
          ...(retainedDownload ? { headers: { 'Content-Length': { schema: { type: 'integer', minimum: 1, maximum: 32 * 1024 * 1024 } },
            'X-SODPUB-Collection-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } },
            'X-SODPUB-Collection-Manifest-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } },
            'X-SODPUB-Collection-Receipt-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } },
            'X-SODPUB-Collection-Id': { schema: { type: 'string', format: 'uuid' } },
            'X-SODPUB-Collection-Version': { schema: { enum: ['sodpub-rdf-collection-1', 'sodpub-rdf-multi-anchor-collection-1'] } },
            'X-SODPUB-Composition-Source-Status': { schema: { const: 'historical-not-revalidated' } } } } : {}),
          ...(rdfCollection ? { headers: { 'Content-Length': { schema: { type: 'integer', minimum: 1, maximum: 32 * 1024 * 1024 } },
            'X-SODPUB-Collection-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } },
            'X-SODPUB-Collection-Manifest-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } },
            'X-SODPUB-Collection-Version': { schema: { const: endpoint.path === '/api/composed-rdf/collection' ? 'sodpub-rdf-multi-anchor-collection-1' : 'sodpub-rdf-collection-1' } },
            'X-SODPUB-Composition-Source-Status': { schema: { const: 'historical-not-revalidated' } } } } : {}),
          ...(workbenchDraft ? { headers: { ETag: { schema: { type: 'string' }, description: 'Quoted opaque revision of record plus current source context. Responses use Cache-Control: no-store and Vary: Authorization.' } } } : {}),
          ...(workbenchInventory ? { headers: { ETag: { schema: { type: 'string' }, description: 'Weak metadata-only observation tag, excluding observation time. Not valid for checkpoint writes. No-store, Vary Authorization.' } } } : {}),
          ...(workbenchSaved ? { headers: { 'X-SODPUB-Draft-Version': { schema: { type: 'string', format: 'uuid' } }, 'X-SODPUB-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' }, description: 'SHA-256 of exact portable JSON response bytes. Browser checks bounded bytes and schema before saving.' }, 'Content-Length': { schema: { type: 'integer', minimum: 1, maximum: 8 * 1024 * 1024 } } } } : {}),
          ...(initialPackageDownload ? { headers: { 'X-SODPUB-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' }, description: 'Exact retained first-archive SHA-256. Browser also checks complete bounded response bytes against its separately loaded inspection pin.' }, 'Content-Length': { schema: { type: 'integer', minimum: 1, maximum: 512 * 1024 * 1024 } } } } : {}),
          ...(processLog ? { headers: { 'X-SODPUB-Export-SHA256': { schema: { type: 'string' }, description: 'SHA-256 of exact UTF-8 response bytes, including line endings.' }, 'X-SODPUB-Audit-Head-Sequence': { schema: { type: 'integer' } }, 'X-SODPUB-Audit-Head-SHA256': { schema: { type: 'string', pattern: '^(none|[a-f0-9]{64})$' }, description: 'Exact pinned retained head hash, or none for sequence zero.' }, ...(!processCollection ? { 'X-SODPUB-Process-Schema': { schema: { enum: ['sodpub-process-event-log-1', 'sodpub-process-xes-1'] } }, 'X-SODPUB-Process-Case': { schema: { type: 'string', format: 'uuid' }, description: 'Exact requested case UUID. Required by the XES download client before saving.' } } : {}), ...(processCollection ? { 'X-SODPUB-Selection-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } }, 'X-SODPUB-Process-Schema': { schema: { enum: ['sodpub-process-event-collection-1', 'sodpub-process-xes-1'] } }, 'Content-Length': { schema: { type: 'integer', minimum: 1, maximum: 16 * 1024 * 1024 } } } : {}), 'X-SODPUB-Audit-Store': { schema: { type: 'string', format: 'uuid' } } } } : {}),
          ...(endpoint.path === '/api/jobs/:jobId/instance-rdf/download' ? { headers: { 'X-SODPUB-RDF-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' }, description: 'SHA-256 of currently revalidated exact Turtle bytes. Browser verifies retained expectations when available and hashes the bounded response before saving.' }, 'X-SODPUB-RDF-Revision': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } }, 'Content-Length': { schema: { type: 'integer', minimum: 0, maximum: 16 * 1024 * 1024 } } } } : {}),
          ...(endpoint.path === '/api/jobs/:jobId/instance-shacl/assessments/:attemptId/:artifact' ? { headers: {
            'X-SODPUB-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' }, description: 'SHA-256 of exact retained artifact bytes; receipt pin required.' },
            'Content-Length': { schema: { type: 'integer', minimum: 0, maximum: 16 * 1024 * 1024 } } } } : {}),
          ...(composedDownload ? { headers: { 'X-SODPUB-Composition-Revision': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } }, 'X-SODPUB-Composition-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } }, 'Content-Length': { schema: { type: 'integer', minimum: 0, maximum: 16 * 1024 * 1024 } } } } : {}),
          ...(composedHistoricalFile ? { headers: { 'X-SODPUB-Composition-Revision': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } },
            'X-SODPUB-Composition-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' }, description: 'SHA-256 of exact response bytes. Individual file hashes are in the retained entry; bundle responses bind the complete derived ZIP.' },
            'X-SODPUB-Composition-Receipt-SHA256': { schema: { type: 'string', pattern: '^[a-f0-9]{64}$' } },
            'X-SODPUB-Composition-Source-Status': { schema: { const: 'historical-not-revalidated' } },
            ...(composedBundle ? { 'X-SODPUB-Composition-Bundle-Version': { schema: { const: 'sodpub-composed-rdf-bundle-1' } } } : {}),
            'Content-Length': { schema: { type: 'integer', minimum: 0, maximum: composedBundle ? 18 * 1024 * 1024 : endpoint.path.endsWith('/download') ? 16 * 1024 * 1024 : endpoint.path.endsWith('/receipt') ? 512 * 1024 : 256 * 1024 } } } } : {}),
          ...(archiveDownload ? { headers: { 'X-SODPUB-Archive-SHA256': { schema: { type: 'string' }, description: 'Exact verified ZIP byte checksum.' }, 'X-SODPUB-Receipt-SHA256': { schema: { type: 'string' }, description: 'Checked retained receipt hash; pin the value from history.' } } } : {}),
          ...(emptySuccess ? {} : { content: processCollection ? processEventCollectionContent : retainedDownload ? { 'application/zip': { schema: { type: 'string', format: 'binary', description: 'Exact retained versioned collection ZIP, fully rechecked and receipt-pinned. At most 32 MiB; independently readable after original job directories are unavailable.' } } } : rdfCollection ? { 'application/zip': { schema: { type: 'string', format: 'binary', description: 'Deterministic stored ZIP containing the versioned single-anchor or multi-anchor collection manifest, README and two to eight unchanged original composition ZIPs. At most 32 MiB, checked in full; no partial success, graph merge, retained collection file, source revalidation or approval.' } } } : composedBundle ? { 'application/zip': { schema: { type: 'string', format: 'binary', description: 'Derived fixed five-file stored ZIP, at most 18 MiB, after checking all original retained files and the offline package contract. Includes ComposedRdfBundleManifest; independently inspectable as ComposedRdfBundleInspection. Receipt-pinned historical bytes, no additional server retention, source freshness or approval.' } } } : composedDownload ? { 'application/n-quads': { schema: { type: 'string', description: composedHistoricalFile ? 'Original retained N-Quads, pinned to the checked receipt. Historical integrity only; current sources are not revalidated.' : 'Checked selected datasets in source-owned named graphs; exact SHA-256/length/revision bound to the preview. No server retention or publication approval.' } } } : archiveDownload ? { 'application/zip': { schema: { type: 'string', format: 'binary' } } } : processLog ? { 'application/xml': processEventXesContent, 'application/json': { schema: { type: 'object', additionalProperties: true, description: 'sodpub-process-event-log-1: checked source head, requested case ID, selected source count/bytes, explicit point-event/ingestion semantics, event count, clock regressions, exact activity counts and at most 10000 events. Refuses oversized complete cases instead of silently truncating.' } }, 'text/csv': { schema: { type: 'string', description: 'Quoted UTF-8 CSV with CRLF, one row per event; source store/head/schema and timestamp semantics repeated on each row. Empty cases contain only the header; use JSON for the complete empty-case receipt.' } } } : endpoint.path === '/api/jobs/:jobId/instance-rdf/download' ? { 'text/turtle': { schema: { type: 'string' } } } : {
            "application/json": {
              schema: workingRevisionSchema ? { $ref: '#/components/schemas/' + workingRevisionSchema } : serviceStatus ? { type: 'object', required: ['schemaVersion','checkedAt','services'], additionalProperties: true, properties: { schemaVersion: { const: 1 }, checkedAt: { type: 'string', format: 'date-time' }, services: { type: 'array', items: { type: 'object', additionalProperties: true } }, computation: { $ref: '#/components/schemas/SemanticComputationQueue' } }, description: 'Existing auditor service status with optional separately observed semantic admission metadata. Probe/source availability is not dataset conformance or OS process attestation.' } : publicationHandoff ? { $ref: '#/components/schemas/PublicationHandoff' } : portalStatus ? { $ref: '#/components/schemas/PortalStatusObservation' } : portalTargets ? { $ref: '#/components/schemas/PortalTargetsObservation' } : ckanObservation ? { $ref: '#/components/schemas/CkanObservation' } : publicRdfDistribution ? { $ref: '#/components/schemas/PublicRdfDistributionPreview' } : publicDistributionObservation ? { $ref: '#/components/schemas/PublicDistributionObservation' }: publicDistribution ? { $ref: '#/components/schemas/PublicDistributionPreview' } : semanticWorkflow ? { $ref: '#/components/schemas/SemanticWorkflow' } : buildIdentity ? { $ref: '#/components/schemas/BuildObservation' } : modelingOverview ? { $ref: '#/components/schemas/ModelingOverview' } : propertyRanking ? { '$ref': '#/components/schemas/PropertyRankingObservation' } : retainedSchema ? { $ref: '#/components/schemas/' + retainedSchema } : composedSchema ? { $ref: '#/components/schemas/' + composedSchema } : composedPreview ? { $ref: '#/components/schemas/ComposedRdfPreview' } : endpoint.path === '/api/ops/data-ownership' ? { $ref: '#/components/schemas/ApiDataOwnershipObservation' } : workbenchInventory ? { $ref: '#/components/schemas/WorkbenchDraftInventory' } : workbenchSaved ? { $ref: '#/components/schemas/WorkbenchDraftDownload' } : workbenchDraft ? { $ref: '#/components/schemas/WorkbenchDraftObservation' } : localOperationSchema ? { $ref: `#/components/schemas/${localOperationSchema}` } : endpoint.path === '/api/auth/session' ? { $ref: '#/components/schemas/AuthenticationSession' } : archiveSchema ? { $ref: `#/components/schemas/${archiveSchema}` } : endpoint.path === '/api/jobs/:jobId/workflow' ? { $ref: '#/components/schemas/PublicationWorkflow' } : auditReadSchema ? { $ref: `#/components/schemas/${auditReadSchema}` } : executionRead ? { $ref: '#/components/schemas/' + executionSchema } : {
                type: "object",
                additionalProperties: true
              }
            }
          } })
        },
        ...(asynchronousWorkflow && endpoint.path !== '/api/jobs' ? { '202': { description: 'Review submission saved and package generation queued. Poll the execution URL from Location.', content: { 'application/json': { schema: { $ref: '#/components/schemas/JobManifest' } } } } } : {}),
        ...(endpoint.method === 'POST' && endpoint.path === '/api/jobs/:jobId/releases' ? { '200': { description: 'Same archive intent already committed, or complete pending receipt verified and committed. The release ID/body must match. auditRecorded explicitly reports the separate audit observation.', content: { 'application/json': { schema: { type: 'object', additionalProperties: true } } } } } : {}),
        ...(localSubmission || localStopSubmission ? { '200': { description: localStopSubmission ? 'Exact stop reconciled or queued operation stopped before start. No repeated execution.' : 'Exact retained operation request reconciled; no repeated execution.', content: { 'application/json': { schema: { $ref: '#/components/schemas/LocalOperationObservation' } } } } } : {}),
        "400": { description: "Bad request" },
        "401": { description: "Unauthorized" },
        "403": { description: "Forbidden" },
        "404": { description: "Not found" },
        "409": { description: "Conflict" },
        ...(semanticWorkflow ? { '429': { description: 'Another semantic handoff check occupies the job or global two-request limit.' }, '503': { description: 'Complete semantic observation unavailable or deadline reached; no positive prefix is returned.' } } : {}),
        ...(publicDistribution || publicRdfDistribution ? { '429': { description: 'A public CSV preview already occupies the job or global two-reader limit.' } } : {}),
        ...(ckanObservation ? { '429': { description: 'The source job or two-reader global limit is occupied by another explicit CKAN observation.' } } : {}),
        ...(workbenchDraft ? { '412': { description: 'Stored checkpoint or source context changed since the supplied comparison token.' }, '428': { description: 'Missing or malformed quoted If-Match revision.' } } : {}),
        "413": { description: "Request, retained review submission or complete process-event export exceeds its limit" },
        "422": { description: processLog ? 'A retained value cannot be represented losslessly in XML 1.0. No XES file was exported; JSON can preserve the original text.' : workbenchDraft ? 'Draft payload is invalid or does not match current suggestions/columns/eligible mapping terms.' : "CSV input cannot be processed" },
        "503": { description: "API stopping, retained storage unavailable/capacity exhausted, or execution persisted for restart" },
        "500": { description: "Internal server error" }
      }
    };
    const shaclContent = instanceShaclResponseContent(endpoint.method, endpoint.path);
    if (shaclContent) {
      const operation = paths[openPath][method] as { responses: Record<string, { content?: Record<string, unknown> }> };
      operation.responses['200'].content = shaclContent;
    }
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "SODPUB API",
      version: SODPUB_VERSION,
      description: "OpenAPI documentation for the Semantic Open Data Publishing Framework."
    },
    servers: [
      { url: "http://localhost:8080", description: "Local development server" }
    ],
    security: [{ bearerAuth: [] }],
    paths,
    components: {
      securitySchemes: {
        workerBearer: { type: 'http', scheme: 'bearer', description: 'Separate SODPUB_WORKER_TOKEN, required even when user authentication is disabled. Never expose to browser clients.' },
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "Personal mode accepts individual keys and assigns roles from the server store, ignoring role headers. Legacy shared-token mode retains caller role headers; local mode does not require authentication. The worker uses a separate machine credential."
        }
      },
      schemas: {
        ...jobUploadSchemas,
        ...jobInventorySchemas,
        ...ontologySourceSchemas,
        ...csvReviewWorkspaceSchemas,
        ...csvReviewResumptionSchemas,
        ...csvOriginalSourceSchemas,
        ...datasetVersionSchemas,
        ...portalRecordSchemas,
        ...archivalCaseSchemas,
        ApiDataOwnerRecord: { type: 'object', required: ['schemaVersion', 'id', 'startedAt', 'pid', 'hostname', 'version'], additionalProperties: false, properties: {
          schemaVersion: { const: 'sodpub-api-data-owner-1' }, id: { type: 'string', format: 'uuid' }, startedAt: { type: 'string', format: 'date-time' },
          pid: { type: 'integer', minimum: 1 }, hostname: { type: 'string', maxLength: 255 }, version: { type: 'string' }
        } },
        ApiDataOwnershipObservation: { type: 'object', required: ['schemaVersion', 'state', 'owner', 'checkedAt', 'error', 'semantics'], properties: {
          schemaVersion: { const: 'sodpub-api-data-ownership-observation-1' }, state: { enum: ['held', 'closing', 'lost', 'released'] }, owner: { $ref: '#/components/schemas/ApiDataOwnerRecord' },
          checkedAt: { type: 'string', format: 'date-time' }, error: { type: ['string', 'null'] }, semantics: { type: 'object', properties: {
            coordination: { const: 'cooperating-single-api' }, automaticTakeover: { const: false }, distributedFencing: { const: false }
          } }
        }, description: 'Current process observation of an immutable-by-convention filesystem claim. Rechecked on ordinary requests and a two-second timer; loss latches until restart and stops new domain handlers/queue dispatch. It does not fence external filesystem writers or establish a distributed lease. No credentials or absolute data paths.' },
        ...workbenchDraftSchemas,
        ...preparationSchemas,
        ...completionSchemas,
        ...finalizationSchemas,
        ...writerCheckpointSchemas,
        ...processEventCollectionSchemas, ...buildIdentitySchemas,
        ...propertyRankingSchemas(literalValuePolicySchema),
        ...modelingOverviewSchemas(localReferencePolicySchema),
        ...semanticWorkflowSchemas,
        ...publicDistributionSchemas,
        ...publicDistributionObservationSchemas,
        ...publicRdfDistributionSchemas,
        ...ckanObservationSchemas,
        ...portalTargetSchemas,
        ...portalStatusSchemas,
        ...publicationHandoffSchemas,
        ...initialExecutionSchemas,
        ...composedRdfSchemas,
        ...composedRdfRetentionSchemas,
        ...composedRdfBundleSchemas,
        ...rdfCollectionSchemas,
        ...retainedCollectionSchemas,
        ...composedRdfDependencySchemas,
        ...localCompositionSchemas,
        LocalOperation: { type: 'object', required: ['schemaVersion', 'operationId', 'jobId', 'kind', 'revision', 'implementation', 'requestSha256', 'actor', 'rationale', 'input', 'uncertaintyAcknowledged', 'phase', 'createdAt', 'updatedAt', 'history'], properties: {
          schemaVersion: { const: 'sodpub-local-operation-1' }, operationId: { type: 'string', format: 'uuid' }, jobId: { type: 'string', format: 'uuid' }, kind: { enum: [...LOCAL_OPERATION_KINDS] },
          phase: { enum: ['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'] }, revision: { type: 'string' }, implementation: { type: 'string' }, requestSha256: { type: 'string' },
          actor: { type: 'string' }, rationale: { type: 'string' }, input: { $ref: '#/components/schemas/LocalOperationPreview' }, verifiedActor: { $ref: '#/components/schemas/VerifiedActor' }, createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' },
          retryOf: { type: ['string', 'null'] }, uncertaintyAcknowledged: { type: 'boolean', description: 'Explicit acceptance of possible previous effects when creating a new retry. Retained in the request-intent hash.' }, history: { type: 'array', maxItems: 32, items: { type: 'object', properties: { at: { type: 'string', format: 'date-time' }, event: { type: 'string' } } } },
          remoteEffects: { enum: ['not-started', 'possible'], description: 'Publication kinds only. The possible checkpoint is persisted before the first mutating remote request; this is not proof the remote system applied it.' },
          result: { type: 'object', properties: { metadataConforms: { type: 'boolean' }, packageValid: { type: 'boolean' }, checkedArtifacts: { type: 'integer' }, verifiedChecksums: { type: 'integer' }, assessmentPath: { type: 'string' }, publication: { $ref: '#/components/schemas/LocalPublicationResult' }, archive: { $ref: '#/components/schemas/LocalArchiveResult' }, rdf: { $ref: '#/components/schemas/LocalRdfResult' }, composition: { $ref: '#/components/schemas/LocalCompositionResult' } } },
          error: { type: 'object', properties: { code: { type: 'string' }, effects: { enum: ['none', 'possible'] } } },
          recoveryAcknowledgement: { $ref: '#/components/schemas/LocalOperationInspection' }, publicationInspection: { $ref: '#/components/schemas/LocalOperationInspection' }, cancellation: { type: 'object', additionalProperties: true }, auditRecorded: { type: 'boolean' },
          stop: { $ref: '#/components/schemas/LocalOperationStop' }, commitFence: { $ref: '#/components/schemas/LocalOperationCommitFence' }
        }, additionalProperties: true, description: 'Mutable checksum-checked operational journal outside scientific output. Succeeded means execution returned; piveau may still report rejected or uncertain. Unknown remote outcomes block new queued publication to the same job/target until explicit inspection. Legacy direct publication APIs retain separate contracts.' },
        ...operationStopSchemas,
        LocalOperationInspection: { type: 'object', required: ['at', 'actor', 'rationale'], properties: { at: { type: 'string', format: 'date-time' }, actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, verifiedActor: { $ref: '#/components/schemas/VerifiedActor' } }, description: 'Explicit revision-bound inspection observation. Preserves original phase and result; neither changes the portal nor triggers execution or declares success.' },
        LocalRdfResult: { type: 'object', required: ['revision', 'turtleSha256', 'evidenceSha256', 'bytes', 'triples', 'alreadyExported', 'auditRecorded'], properties: {
          revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, turtleSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, evidenceSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, bytes: { type: 'integer', minimum: 0, maximum: 16 * 1024 * 1024 }, triples: { type: 'integer', minimum: 0 }, alreadyExported: { type: 'boolean' }, auditRecorded: { type: 'boolean', description: 'Separate instance_rdf.exported event observation; parent auditRecorded refers to operation completion.' }
        }, description: 'Compact reference checked at execution completion. Existing valid semantic revisions are reused without rewriting the original producer or receipt. Current downloads revalidate model/target/policy and hash bytes in the browser; historical completion alone does not establish current validity.' },
        LocalRdfInput: { type: 'object', additionalProperties: false, required: ['revision', 'turtleSha256', 'targetJobIds'], properties: {
          revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, turtleSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, graphPolicy: combinedGraphPolicySchema,
          targetJobIds: { type: 'array', maxItems: 1000, uniqueItems: true, items: { type: 'string', format: 'uuid' }, description: 'Sorted distinct lowercase UUID v4 target IDs, excluding source. Pending observations, not leases. Source and targets are locked in global order and revalidated at execution.' }
        } },
        LocalArchiveResult: { type: 'object', required: ['releaseId', 'sourceRevision', 'receiptSha256', 'archiveSha256', 'archiveBytes', 'fileCount', 'reused', 'auditRecorded'], properties: {
          releaseId: { type: 'string', format: 'uuid', description: 'Identical to the operation UUID.' }, sourceRevision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, receiptSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, archiveSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, archiveBytes: { type: 'integer', minimum: 1, maximum: 512 * 1024 * 1024 }, fileCount: { type: 'integer', minimum: 1, maximum: 10000 }, reused: { type: 'boolean' }, auditRecorded: { type: 'boolean', description: 'Separate archive.created/archive.creation.replayed audit delivery; parent auditRecorded describes the operation completion event.' }
        }, description: 'Compact reference to the archive observed after checked creation/reuse. Full inventory/receipt and checked downloads use the existing release endpoints. Later file integrity and remote publication are not asserted. Journal, archive rename and audit commits remain separate.' },
        LocalPublicationResult: { type: 'object', required: ['target', 'attemptId', 'outcome', 'remoteId'], properties: {
          target: { enum: ['ckan', 'piveau', 'distribution'] }, attemptId: { type: 'string', format: 'uuid', description: 'Equals the retained operation ID. Connector files may be absent if preparation failed before attempt creation.' }, outcome: { enum: ['completed', 'accepted', 'rejected', 'uncertain'] }, remoteId: { type: ['string', 'null'], maxLength: 2000 }, resourcesUploaded: { type: 'integer', minimum: 0, maximum: 10000 }, httpStatus: { type: ['integer', 'null'], minimum: 100, maximum: 599 },
          publicVerification: { enum: ['matched', 'different', 'unavailable'], description: 'Distribution only: separate public GET result. Matched requires the complete exact selected file bytes/hash; a rejected/uncertain PUT remains rejected/uncertain.' }, publicCsvSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, publicCsvBytes: { type: 'integer', minimum: 0, maximum: 64 * 1024 * 1024 }, publicRdfSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, publicRdfBytes: { type: 'integer', minimum: 0, maximum: 16 * 1024 * 1024 }
        }, description: 'CKAN completed means selected publisher actions returned. Piveau accepted means HTTP acceptance, not indexing/graph equality. Distribution accepted means a conditional selected CSV or retained Turtle PUT returned success; its separately reported publicVerification describes one subsequent bounded public GET, and remoteId is the configured public URL. Matched is a timestamped byte observation, not lasting availability. HTTP 412 stays a rejected PUT and alone never establishes object equality. Domain outcome and queue execution phase remain separate.' },
        LocalOperationObservation: { type: 'object', required: ['record', 'revision'], properties: { record: { $ref: '#/components/schemas/LocalOperation' }, revision: { type: 'string', description: 'Current journal state revision for cancellation/inspection; separate from the original input revision.' }, reused: { type: 'boolean' } } },
        LocalOperationPage: { type: 'object', required: ['schemaVersion', 'observedAt', 'accepting', 'healthy', 'queued', 'running', 'interrupted', 'retained', 'items', 'issues', 'limits'], properties: {
          schemaVersion: { const: 'sodpub-local-operation-page-1' }, observedAt: { type: 'string', format: 'date-time' }, accepting: { type: 'boolean' }, healthy: { type: 'boolean' },
          queued: { type: 'integer' }, running: { type: 'integer' }, interrupted: { type: 'integer', description: 'Interrupted operations whose outcome inspection has not been acknowledged.' }, retained: { type: 'integer' },
          inspectionRequired: { type: 'integer', minimum: 0, description: 'Queued publication outcomes with unknown remote effects and no explicit inspection. May overlap the interrupted count.' },
          stopRequested: { type: 'integer', minimum: 0, description: 'Complete selected-scope queued/running operations with a retained unresolved stop request.' },
          stoppedInspectionRequired: { type: 'integer', minimum: 0, description: 'Complete selected-scope stopped operations whose possible partial effects have not been explicitly inspected. Distinct from unknown portal outcomes.' },
          selection: { type: 'object', required: ['filter', 'matching', 'hasMore', 'nextBefore'], properties: { filter: { enum: [...LOCAL_OPERATION_FILTERS] }, matching: { type: 'integer', minimum: 0, maximum: 2000 }, hasMore: { type: 'boolean' }, nextBefore: { type: ['string', 'null'], format: 'uuid' } }, description: 'Current complete matching count and bounded page continuation. nextBefore is the last returned operation UUID only when more entries remain. Historical failures are not automatically classified as unresolved inspections.' },
          dependencies: { type: 'array', maxItems: 2000, items: { type: 'object', required: ['operationId', 'jobId', 'kind', 'phase'], properties: { operationId: { type: 'string', format: 'uuid' }, jobId: { type: 'string', format: 'uuid' }, kind: { enum: ['instance-rdf-export', 'composed-rdf-retain', 'distribution-upload'] }, phase: { enum: ['queued', 'running'] } } }, description: 'Foreign pending instance-RDF or RDF-hosting targets, or composition selected/direct-target participants, include this job. Derived from the entire store, independent of pages/filters. Empty for global scope. Does not change own-job counters or reserve files before execution.' },
          items: { type: 'array', maxItems: 100, items: { $ref: '#/components/schemas/LocalOperationObservation' } }, issues: { type: 'array', maxItems: 100, items: { type: 'object', additionalProperties: true } }, limits: { type: 'object', additionalProperties: true }
        } },
        LocalOperationPreview: { type: 'object', required: ['schemaVersion', 'jobId', 'kind', 'revision', 'draftRevision', 'ready', 'reasons', 'fileCount', 'sourceBytes', 'inventorySha256', 'implementation', 'profileLockSha256', 'identityPolicy'], properties: {
          schemaVersion: { const: 'sodpub-local-operation-preview-1' }, jobId: { type: 'string', format: 'uuid' }, kind: { enum: [...LOCAL_OPERATION_KINDS] },
          publication: { type: 'object', required: ['target', 'revision'], properties: { target: { enum: ['ckan', 'piveau', 'distribution'] }, revision: { type: 'string', pattern: '^[a-f0-9]{64}$' } }, description: 'Publication kinds only: exact target preflight binding, including current target configuration without credentials. Distribution uploads transfer the reviewed result CSV by default or explicitly pinned retained Turtle through publicRdf; no portal metadata or private evidence.' },
          rdf: { $ref: '#/components/schemas/LocalRdfInput' },
          composition: { $ref: '#/components/schemas/LocalCompositionInput' },
          publicRdf: { $ref: '#/components/schemas/PublicRdfOperationInput' },
          archival: { type: 'object', required: ['revision'], properties: { revision: { type: 'string', pattern: '^[a-f0-9]{64}$' } }, description: 'Archive-create only: exact current candidate binds source inventory, validated metadata/profile, current role review and dictionary. Readiness/capacity are rechecked under the job lock before execution.' },
          revision: { type: 'string' }, draftRevision: { type: 'string' }, implementation: { type: 'string' }, profileLockSha256: { type: 'string' }, identityPolicy: { type: 'object', properties: { requireVerified: { type: 'boolean' }, distinctReviewers: { type: 'boolean' } } }, ready: { type: 'boolean' }, reasons: { type: 'array', items: { type: 'string' } }, fileCount: { type: 'integer' }, sourceBytes: { type: 'integer' }, inventorySha256: { type: 'string' }, observedAt: { type: 'string', format: 'date-time' }
        } },
        VerifiedActor: { type: 'object', required: ['schemaVersion', 'principalId', 'displayName', 'roles', 'credentialId', 'authenticatedAt'], properties: {
          schemaVersion: { const: 'sodpub-verified-actor-1' }, principalId: { type: 'string', format: 'uuid' }, displayName: { type: 'string', minLength: 1, maxLength: 200 },
          roles: { type: 'array', minItems: 1, maxItems: 5, uniqueItems: true, items: { enum: [...SODPUB_ROLES] } }, credentialId: { type: 'string', format: 'uuid' }, authenticatedAt: { type: 'string', format: 'date-time' }
        }, description: 'Server-derived local account observation at request authentication. No key/digest, external human-identity attestation or digital signature. A caller-supplied object does not establish authority.' },
        AuthenticationSession: { type: 'object', required: ['schemaVersion', 'mode', 'principal', 'roles', 'reviewerPolicy'], properties: {
          schemaVersion: { const: 'sodpub-auth-session-1' }, mode: { enum: ['local', 'shared-token', 'principals'] }, roles: { type: 'array', items: { type: 'string' } },
          principal: { oneOf: [{ $ref: '#/components/schemas/VerifiedActor' }, { type: 'null' }], description: 'Authenticated account in personal mode; null in local/shared modes. This is an observation at request time.' },
          reviewerPolicy: { type: 'object', properties: { requireVerified: { type: 'boolean' }, distinctReviewers: { type: 'boolean' } } }
        } },
        OperationalAudit: {
          type: 'object', description: 'Local retained operational audit plus asynchronous optional PostgreSQL mirror. enabled means PostgreSQL is configured; local retention also works when false. No claim of a transaction across domain artifacts and the audit ledger.',
          required: ['schemaVersion', 'enabled', 'localEnabled', 'local', 'destination', 'delivery'],
          properties: { schemaVersion: { const: 'sodpub-operational-audit-1' }, enabled: { type: 'boolean' }, localEnabled: { const: true },
            local: { type: 'object', properties: { healthy: { type: 'boolean' }, error: { type: 'string' }, retainedCount: { type: 'integer' }, retainedBytes: { type: 'integer' }, capacityBytes: { type: 'integer' }, pendingCount: { type: 'integer' }, deliveredThrough: { type: 'integer' }, headSequence: { type: 'integer' }, headSha256: { type: ['string', 'null'] }, revision: { type: 'string' }, storeId: { type: 'string', format: 'uuid' }, bindingHistory: { type: 'array', maxItems: 20, items: { type: 'object', additionalProperties: true } } }, additionalProperties: true },
            destination: { oneOf: [{ type: 'null' }, { type: 'object', properties: { label: { type: 'string' }, fingerprint: { type: 'string' } }, description: 'Normalized host/port/database/user identity. Passwords, DSNs and SSL material are not exposed.' }] },
            delivery: { type: 'object', properties: { mode: { enum: ['blocked', 'local_only', 'confirmation_required', 'retrying', 'enabled'] }, active: { type: 'boolean' }, targetMatches: { type: 'boolean' }, error: { type: 'string' } }, additionalProperties: true }
          }, additionalProperties: true
        },
        AuditRecordHeader: { type: 'object', required: ['id', 'sequence', 'sha256', 'recordedAt', 'kind'], properties: { id: { type: 'string', format: 'uuid' }, sequence: { type: 'integer', minimum: 1 }, sha256: { type: 'string' }, recordedAt: { type: 'string', format: 'date-time' }, kind: { enum: ['job', 'event', 'review'] }, jobId: { type: 'string' }, eventType: { type: 'string' }, bytes: { type: 'integer' } } },
        AuditRecordPage: { type: 'object', required: ['items', 'hasMore', 'nextBefore'], properties: { items: { type: 'array', maxItems: 500, items: { $ref: '#/components/schemas/AuditRecordHeader' } }, hasMore: { type: 'boolean' }, nextBefore: { type: ['integer', 'null'] } } },
        AuditRecordObservation: { type: 'object', required: ['record', 'sha256'], description: 'Exact locally retained record, checked against its filename/index checksum before output. A hash chain detects retained-history damage; it is not a digital signature.', properties: { sha256: { type: 'string' }, record: { type: 'object', required: ['schemaVersion', 'storeId', 'id', 'sequence', 'recordedAt', 'previousSha256', 'body'], properties: { schemaVersion: { const: 'sodpub-audit-record-1' }, storeId: { type: 'string', format: 'uuid' }, id: { type: 'string', format: 'uuid' }, sequence: { type: 'integer', minimum: 1 }, recordedAt: { type: 'string', format: 'date-time' }, previousSha256: { type: ['string', 'null'] }, body: { type: 'object', description: 'kind=job contains a manifest snapshot, kind=event an operational event, kind=review the retained decisions. May contain edited values or rationales.', properties: { kind: { enum: ['job', 'event', 'review'] } }, additionalProperties: true } } } } },
        ArchivalHistory: { type: 'object', required: ['schemaVersion', 'jobId', 'releases', 'unfinished', 'issues', 'retainedBytes', 'limits'], properties: {
          schemaVersion: { const: 'sodpub-archival-history-1' }, jobId: { type: 'string', format: 'uuid' }, releases: { type: 'array', maxItems: 50, items: { type: 'object', description: 'Receipt-checked summary including original actor/rationale, candidate/inventory/receipt hashes, file count and ZIP size/hash. Full retained bytes have not been rehashed by this listing.', additionalProperties: true } },
          unfinished: { type: 'array', maxItems: 50, items: { type: 'object', properties: { releaseId: { type: 'string', format: 'uuid' }, state: { enum: ['incomplete', 'commit-pending'] } } } }, issues: { type: 'array', items: { type: 'object', additionalProperties: true } }, retainedBytes: { type: 'integer', minimum: 0 }, limits: { type: 'object', additionalProperties: true }
        } },
        ArchivalPreview: { type: 'object', required: ['schemaVersion', 'jobId', 'observedAt', 'revision', 'ready', 'blockingReasons', 'fileCount', 'sourceBytes', 'inventorySha256', 'validation', 'limits'], properties: {
          schemaVersion: { const: 'sodpub-archival-preview-1' }, jobId: { type: 'string', format: 'uuid' }, observedAt: { type: 'string', format: 'date-time' }, revision: { type: ['string', 'null'] }, ready: { type: 'boolean' },
          blockingReasons: { type: 'array', items: { type: 'string' } }, fileCount: { type: 'integer', minimum: 0, maximum: 10000 }, sourceBytes: { type: 'integer', minimum: 0, maximum: 536870912 }, inventorySha256: { type: ['string', 'null'] }, validation: { type: ['object', 'null'], additionalProperties: true }, limits: { type: 'object', additionalProperties: true }
        }, description: 'Fresh read-only directory assessment plus all regular file hashes and current metadata/signoff/dictionary bindings. Distinct from the mutable ZIP and the legacy intended-freeze descriptor.' },
        ArchivalObservation: { type: 'object', required: ['schemaVersion', 'record', 'receiptSha256', 'verification'], properties: {
          schemaVersion: { const: 'sodpub-archival-observation-1' }, receiptSha256: { type: 'string' },
          record: { type: 'object', required: ['schemaVersion', 'jobId', 'releaseId', 'createdAt', 'actor', 'rationale', 'sourceRevision', 'source', 'inventory', 'inventorySha256', 'sourceBytes', 'archive', 'validation', 'semantics'], properties: {
            schemaVersion: { const: 'sodpub-archival-release-1' }, verifiedActor: { $ref: '#/components/schemas/VerifiedActor' }, semantics: { type: 'object', properties: { retention: { const: 'application-append-only' }, identity: { enum: ['asserted-actor', 'authenticated-principal'] }, ownership: { const: 'single-api-process' }, remotePublication: { const: 'not-asserted' } } }, inventory: { type: 'array', maxItems: 10000, items: { type: 'object', required: ['path', 'bytes', 'sha256'], properties: { path: { type: 'string', maxLength: 512 }, bytes: { type: 'integer', minimum: 0 }, sha256: { type: 'string' } } } }
          }, additionalProperties: true }, verification: { type: 'object', description: 'Checked retained inventory/report and exact ZIP byte checksum at checkedAt. No repeated ZIP-entry decoding or independently authenticated signature.', additionalProperties: true }
        } },
        PublicationWorkflow: {
          type: 'object', required: ['schemaVersion', 'jobId', 'jobStatus', 'observedAt', 'revision', 'stages', 'targets', 'approval', 'package', 'access', 'limitations'],
          description: 'Read-only local workflow observation. Non-completed jobs return lifecycle and waiting gates without reading partial output. Pending retained operations return activity without waiting behind their job lock; dependent gates are unknown. Otherwise completed jobs use one local metadata lock and actual connector preflights. Per-target retained attempts expose local outcomes and inspection needs, not live portal status. Revision excludes observation times and does not authorize mutations. No remote query, archive rehash or automatic approval/publication.',
          properties: {
            schemaVersion: { const: 'sodpub-publication-workflow-1' }, jobId: { type: 'string', format: 'uuid' }, jobStatus: { type: 'string' },
            observedAt: { type: 'string', format: 'date-time' }, operationsObservedAt: { type: 'string', format: 'date-time', description: 'Time of the separate in-memory journal observation; not a distributed atomic snapshot with the metadata read.' }, revision: { type: 'string', pattern: '^[a-f0-9]{64}$' },
            archival: { type: 'object', required: ['operationId', 'phase', 'releaseId', 'receiptSha256', 'archiveSha256'], properties: {
              operationId: { type: 'string', format: 'uuid' }, phase: { enum: ['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'] }, releaseId: { type: 'string', format: 'uuid' }, receiptSha256: { type: ['string', 'null'] }, archiveSha256: { type: ['string', 'null'] }
            }, description: 'Latest retained archive-create operation, not a fresh check of archive files. Pending creation uses the package activity stage and archives navigation; archives remain separate from portal readiness.' },
            rdf: { type: 'object', required: ['operationId', 'phase', 'revision', 'turtleSha256', 'evidenceSha256'], properties: { operationId: { type: 'string', format: 'uuid' }, phase: { enum: ['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'] }, revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, turtleSha256: { type: ['string', 'null'] }, evidenceSha256: { type: ['string', 'null'] } }, description: 'Latest own retained RDF operation, not a fresh file verification. Pending work activates metadata with rdf navigation. Foreign RDF dependencies yield unknown gates with operations navigation without waiting behind target locks. No additional portal requirement or stage.' },
            composition: { type: 'object', required: ['operationId', 'phase', 'revision', 'nquadsSha256', 'receiptSha256'], properties: { operationId: { type: 'string', format: 'uuid' }, phase: { enum: ['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'] }, revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, nquadsSha256: { type: ['string', 'null'] }, receiptSha256: { type: ['string', 'null'] } }, description: 'Latest own composition operation; historical completion references, not fresh file/source checks. Pending work activates metadata and composition navigation. Foreign selected/direct-target participants return unknown gates without waiting behind locks. No portal prerequisite or extra stage.' },
            stages: { type: 'array', minItems: 7, maxItems: 7, items: { type: 'object', required: ['id', 'status', 'dependsOn', 'reasons', 'destination', 'evidence'], properties: {
              id: { enum: ['processing', 'review', 'metadata', 'privacy', 'approval', 'package', 'publication'] },
              status: { enum: ['complete', 'action-required', 'blocked', 'active', 'waiting', 'unknown', 'stopped', 'not-required'] },
              dependsOn: { type: 'array', items: { type: 'string' } }, reasons: { type: 'array', items: { type: 'string' } }, destination: { enum: ['execution', 'review', 'metadata', 'approvals', 'package', 'archives', 'rdf', 'composition', 'operations', 'ckan', 'piveau', 'distribution', 'portal-targets'] }, evidence: { type: 'array', items: { type: 'string' } }
            } } },
            targets: { type: 'array', minItems: 2, maxItems: 2, items: { type: 'object', properties: { id: { enum: ['ckan', 'piveau'] }, status: { enum: ['ready', 'blocked', 'unknown', 'waiting'] }, revision: { type: ['string', 'null'] }, reasons: { type: 'array', items: { type: 'string' } }, operation: { type: 'object', required: ['operationId', 'phase', 'outcome', 'sourceCurrent', 'inspectionRequired'], properties: {
              operationId: { type: 'string', format: 'uuid' }, phase: { enum: ['queued', 'running', 'succeeded', 'failed', 'interrupted', 'cancelled'] }, outcome: { enum: ['completed', 'accepted', 'rejected', 'uncertain', null] }, sourceCurrent: { type: ['boolean', 'null'], description: 'Comparison of current target preflight with the accepted attempt preflight; null when unavailable. Not a remote contents comparison or whole-output rehash.' }, inspectionRequired: { type: 'boolean' }
            } } } } },
            next: { enum: ['execution', 'review', 'metadata', 'approvals', 'package', 'archives', 'rdf', 'composition', 'operations', 'ckan', 'piveau', 'distribution', 'portal-targets', null] }, approval: { type: ['object', 'null'], description: 'Current recomputed signoffs, required roles, identity policy, validity and draft/review revisions. Contains rationales and optional structured authenticated account observations; legacy asserted names remain distinct.', additionalProperties: true },
            package: { type: ['object', 'null'], description: 'Retained stale/integrity assessment only; no rehash of current archive bytes.', additionalProperties: true },
            access: { type: 'object', properties: { enforced: { type: 'boolean' }, roles: { type: 'array', items: { type: 'string' } }, signoffRoles: { type: 'array', items: { type: 'string' } }, refreshPackage: { type: 'boolean' }, publishTargets: { type: 'boolean' } } },
            limitations: { type: 'object', additionalProperties: true }
          }
        },
        ZeebeStageObservation: { type: 'object', required: ['jobId', 'operation', 'status', 'phase', 'sourceSha256'], properties: {
          jobId: { type: 'string', format: 'uuid' }, operation: { enum: ['prepare', 'complete'] }, task: { enum: [...SODPUB_ZEEBE_STEPS], description: 'Required for the eight-task adapter; absent for retained version-1 sections.' },
          status: { enum: ['running', 'ready', 'failed', 'paused', 'cancelled'] }, phase: { type: 'string' }, sourceSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' },
          receiptSha256: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Ready version-2 task receipt: preparation/completion step hash or final first-package receipt for report. Not a broker acknowledgement.' },
          submissionSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, packageSha256: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Initial ZIP only, returned on ready report/version-1 complete.' }
        }, description: 'Atomic API-owned task/section observation. Worker completes its broker job only after ready with required hashes. Polling and broker retries do not authorize a new attempt after a failed API state.' },
        ZeebeTaskObservation: { type: 'object', required: ['task', 'jobKey', 'receiptSha256', 'acknowledgedAt'], properties: {
          task: { enum: [...SODPUB_ZEEBE_STEPS] }, jobKey: { type: ['string', 'null'], pattern: '^[1-9][0-9]{0,18}$' }, receiptSha256: { type: ['string', 'null'], pattern: '^[a-f0-9]{64}$' }, acknowledgedAt: { type: ['string', 'null'], format: 'date-time' }
        }, description: 'One of exactly eight ordered observations. Bound keys form a prefix and are unique; predecessor results must be retained before a successor binds. Missing worker acknowledgement remains unknown, not failed.' },
        WorkingRevisionIntent: {
          type:'object',additionalProperties:false,required:['schemaVersion','jobId','attemptId','action','createdAt','operationId','expectedRevision','expectation','software'],
          properties:{schemaVersion:{const:'sodpub-working-revision-intent-1'},jobId:{type:'string',format:'uuid'},attemptId:{type:'string',format:'uuid'},
            action:{const:'metadata-materialization'},createdAt:{type:'string',format:'date-time'},operationId:{type:['string','null'],format:'uuid'},
            expectedRevision:{type:['string','null'],pattern:'^[a-f0-9]{64}$'},expectation:{enum:['absent','sha256','invalid']},
            software:{type:'object',additionalProperties:false,required:['version','coreSha256','controllerId','parentPid','node','platform','arch'],properties:{
              version:{type:'string',minLength:1,maxLength:64},coreSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},controllerId:{type:'string',format:'uuid'},parentPid:{type:'integer',minimum:1},
              node:{type:'string',minLength:1,maxLength:64},platform:{type:'string',minLength:1,maxLength:64},arch:{type:'string',minLength:1,maxLength:64}}}},
          description:'Private action and runtime observations. Core digest is the owning API calculation snapshot, not attestation of loaded API/dependencies or complete environment preservation.'
        },
        WorkingRevisionSummary:{type:'object',additionalProperties:false,required:['snapshotSha256','inventorySha256','files','bytes','observedAt'],properties:{
          snapshotSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},inventorySha256:{type:'string',pattern:'^[a-f0-9]{64}$'},files:{type:'integer',minimum:0,maximum:WORKING_REVISION_LIMITS.files},
          bytes:{type:'integer',minimum:0,maximum:WORKING_REVISION_LIMITS.snapshotBytes},observedAt:{type:'string',format:'date-time'}}},
        WorkingRevisionRecord:{type:'object',additionalProperties:false,required:['schemaVersion','intent','phase','effects'],properties:{
          schemaVersion:{const:'sodpub-working-revision-1'},intent:{$ref:'#/components/schemas/WorkingRevisionIntent'},phase:{enum:['incomplete','succeeded','failed']},effects:{enum:['not-started','possible']},
          before:{$ref:'#/components/schemas/WorkingRevisionSummary'},after:{$ref:'#/components/schemas/WorkingRevisionSummary'},finishedAt:{type:'string',format:'date-time'},
          changes:{type:'object',additionalProperties:false,required:['added','changed','removed'],properties:Object.fromEntries(['added','changed','removed'].map(key=>[key,{type:'integer',minimum:0,maximum:WORKING_REVISION_LIMITS.files}]))}},
          allOf:[{if:{properties:{phase:{enum:['succeeded','failed']}}},then:{required:['before','after','finishedAt','changes']}},
            {if:{properties:{phase:{const:'incomplete'}}},then:{properties:{after:false,finishedAt:false,changes:false}}}],
          description:'succeeded means the materialization function returned and its local after-state was retained, not portal acceptance or scientific approval. Incomplete attempts are not automatically repeated.'},
        WorkingRevisionFile:{type:'object',additionalProperties:false,required:['path','bytes','sha256'],properties:{path:{type:'string',minLength:1,maxLength:512},
          bytes:{type:'integer',minimum:0,maximum:WORKING_REVISION_LIMITS.snapshotBytes},sha256:{type:'string',pattern:'^[a-f0-9]{64}$'}},description:'Sorted unique safe relative regular-file path. No symlinks, traversal, devices or truncated prefix inventories.'},
        WorkingRevisionSnapshot:{type:'object',additionalProperties:false,required:['schemaVersion','jobId','attemptId','phase','observedAt','files','bytes','inventorySha256'],properties:{
          schemaVersion:{const:'sodpub-working-snapshot-1'},jobId:{type:'string',format:'uuid'},attemptId:{type:'string',format:'uuid'},phase:{enum:['before','after']},observedAt:{type:'string',format:'date-time'},
          files:{type:'array',maxItems:WORKING_REVISION_LIMITS.files,items:{$ref:'#/components/schemas/WorkingRevisionFile'}},bytes:{type:'integer',minimum:0,maximum:WORKING_REVISION_LIMITS.snapshotBytes},inventorySha256:{type:'string',pattern:'^[a-f0-9]{64}$'}},
          description:'Complete regular-file inventory of this local output directory within bounds; original bytes are retained in private hash-addressed blobs. External jobs, original ZIP, secrets, global audit and software closure remain separate.'},
        WorkingRevisionPage:{type:'object',additionalProperties:false,required:['schemaVersion','jobId','observedAt','items','issues','verification','limits'],properties:{
          schemaVersion:{const:'sodpub-working-revision-page-1'},jobId:{type:'string',format:'uuid'},observedAt:{type:'string',format:'date-time'},
          items:{type:'array',maxItems:WORKING_REVISION_LIMITS.attempts,items:{$ref:'#/components/schemas/WorkingRevisionRecord'}},
          issues:{type:'array',maxItems:WORKING_REVISION_LIMITS.attempts,items:{type:'object',additionalProperties:false,required:['attemptId','code'],properties:{attemptId:{type:'string',format:'uuid'},code:{const:'record-unavailable'}}}},
          verification:{const:'records-only'},limits:{type:'object',additionalProperties:false,required:Object.keys(WORKING_REVISION_LIMITS),properties:Object.fromEntries(Object.entries(WORKING_REVISION_LIMITS).map(([key,value])=>[key,{const:value}]))}},
          description:'Auditor-protected, no-store retained metadata listing. Does not hash referenced snapshots/blobs. Unreadable attempts remain issues rather than a falsely empty history.'},
        WorkingRevisionInspection:{type:'object',additionalProperties:false,required:['schemaVersion','observedAt','record','snapshots','verification'],properties:{
          schemaVersion:{const:'sodpub-working-revision-inspection-1'},observedAt:{type:'string',format:'date-time'},record:{$ref:'#/components/schemas/WorkingRevisionRecord'},
          snapshots:{type:'array',maxItems:2,items:{$ref:'#/components/schemas/WorkingRevisionSnapshot'}},
          verification:{type:'object',additionalProperties:false,required:['scope','checkedBlobs','currentJob','restored'],properties:{scope:{const:'retained-snapshots-and-blobs'},checkedBlobs:{type:'integer',minimum:0,maximum:WORKING_REVISION_LIMITS.blobEntries},currentJob:{const:'not-compared'},restored:{const:false}}}},
          description:'Explicit read-only checking of referenced snapshot bytes/digests, retained blobs and completed change counts. Whole-file reads are bounded but cancellation is observed between blobs. No current-source comparison, automatic restoration, publication or scientific approval.'},
        SemanticComputationProcess: {
          type: 'object', additionalProperties: false, required: ['requestId', 'pid', 'phase', 'startedAt'],
          properties: { requestId: { type: 'string', format: 'uuid' }, pid: { type: 'integer', minimum: 1 }, phase: { enum: ['spawned','running','exited'] },
            startedAt: { type: 'string', format: 'date-time' }, readyAt: { type: 'string', format: 'date-time' }, exitedAt: { type: 'string', format: 'date-time' },
            exitCode: { type: ['integer','null'] }, signal: { type: ['string','null'], pattern: '^[A-Z0-9]{1,32}$' } },
          allOf: [ { if: { properties: { phase: { const: 'running' } } }, then: { required: ['readyAt'] } },
            { if: { properties: { phase: { const: 'exited' } } }, then: { required: ['exitedAt','exitCode','signal'] } } ],
          description: 'Last parent-retained process observation; not an OS liveness probe or dataset completion. No stderr, argument, environment or dataset data.'
        },
        SemanticComputationQueue: {
          type: 'object', additionalProperties: false,
          required: ['schemaVersion','observedAt','controllerId','coreSha256','parentPid','limits','queued','oldestQueuedAt','active','counters','lastCompletion','lastRejection'],
          properties: {
            schemaVersion: { const: 'sodpub-semantic-admission-1' }, observedAt: { type: 'string', format: 'date-time' },
            controllerId: { type: 'string', format: 'uuid' }, coreSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, parentPid: { type: 'integer', minimum: 1 },
            limits: { type: 'object', additionalProperties: false, required: ['active','waiting','waitingMs','heapMb'], properties: {
              active: { const: SEMANTIC_ADMISSION_LIMITS.active }, waiting: { const: SEMANTIC_ADMISSION_LIMITS.waiting }, waitingMs: { const: SEMANTIC_ADMISSION_LIMITS.waitingMs }, heapMb: { const: SEMANTIC_ADMISSION_LIMITS.heapMb } } },
            queued: { type: 'integer', minimum: 0, maximum: SEMANTIC_ADMISSION_LIMITS.waiting }, oldestQueuedAt: { type: ['string','null'], format: 'date-time' },
            active: { type: ['object','null'], additionalProperties: false, required: ['id','method','enqueuedAt','startedAt','process'], properties: {
              id: { type: 'string', format: 'uuid' }, method: { enum: [...SEMANTIC_COMPUTATION_METHODS] }, enqueuedAt: { type: 'string', format: 'date-time' }, startedAt: { type: 'string', format: 'date-time' },
              process: { anyOf: [{ type: 'null' },{ $ref: '#/components/schemas/SemanticComputationProcess' }] } } },
            counters: { type: 'object', additionalProperties: false, required: ['submitted','started','succeeded','failed','rejected'], properties: {
              submitted: { type: 'integer', minimum: 0 }, started: { type: 'integer', minimum: 0 }, succeeded: { type: 'integer', minimum: 0 }, failed: { type: 'integer', minimum: 0 }, rejected: { type: 'integer', minimum: 0 } } },
            lastCompletion: { type: ['object','null'], additionalProperties: false, required: ['id','method','finishedAt','outcome','process'], properties: {
              id: { type: 'string', format: 'uuid' }, method: { enum: [...SEMANTIC_COMPUTATION_METHODS] }, finishedAt: { type: 'string', format: 'date-time' }, outcome: { enum: ['succeeded','failed'] },
              process: { anyOf: [{ type: 'null' },{ $ref: '#/components/schemas/SemanticComputationProcess' }] } } },
            lastRejection: { type: ['object','null'], additionalProperties: false, required: ['method','at','code'], properties: {
              method: { enum: [...SEMANTIC_COMPUTATION_METHODS] }, at: { type: 'string', format: 'date-time' }, code: { enum: ['semantic-computation-queue-full','semantic-computation-queue-timeout'] } } }
          },
          description: 'Process-local semantic calculation admission; one active task, eight waiting and a 30-second monotonic waiting limit. Started includes preparation before fork. Counters reset per controller; submitted = started + queued + rejected, started = succeeded + failed + active. No whole-API/RSS quota, active-task deadline, automatic action retry or publication approval. Separate observation from cached service probes.'
        },
        ExecutionQuiescence: {
          type: 'object', additionalProperties: false,
          required: ['schemaVersion', 'jobId', 'operation', 'implementation', 'sourceSha256', 'attempt', 'quiescedAttempts', 'stoppedAt'],
          properties: {
            schemaVersion: { const: EXECUTION_QUIESCENCE_PROTOCOL }, jobId: { type: 'string', format: 'uuid' }, operation: { enum: ['prepare', 'complete'] },
            implementation: { type: 'string', pattern: '^[a-f0-9]{64}$' }, sourceSha256: { type: 'string', pattern: '^[a-f0-9]{64}$' },
            attempt: { type: 'integer', minimum: 0 }, stoppedAt: { type: 'string', format: 'date-time' }, computationRequestId: { type: 'string', format: 'uuid' },
            quiescedAttempts: { type: 'integer', minimum: 0, description: 'Confirmed orderly-stop credits in this section/task; no greater than attempt.' }
          },
          description: 'Retained queued execution boundary after cooperative API shutdown and return from active computation. A referenced child must have its matching close observation. Not a user pause/cancellation, fresh liveness proof or job completion. Consumed when the next attempt starts; unchanged inputs/code and existing receipt checks remain required. The matching orderly stop does not consume the crash recovery limit.'
        },
        InitialComputationStatus: {
          type: 'object', additionalProperties: false,
          required: ['protocol', 'requestId', 'controllerId', 'coreSha256', 'jobId', 'operation', 'pid', 'parentPid', 'heapMb', 'phase', 'startedAt'],
          properties: {
            protocol: { const: INITIAL_COMPUTATION_PROTOCOL }, requestId: { type: 'string', format: 'uuid' },
            controllerId: { type: 'string', format: 'uuid' }, jobId: { type: 'string', format: 'uuid' },
            coreSha256: { type: 'string', pattern: '^[a-f0-9]{64}$', description: 'Expected on-disk compiled core snapshot captured by the API; child compares it before and after computation. Not loaded-code or dependency attestation.' },
            operation: { enum: ['prepare', 'complete'] }, task: { enum: [...SODPUB_ZEEBE_STEPS] },
            pid: { type: 'integer', minimum: 1 }, parentPid: { type: 'integer', minimum: 1 }, heapMb: { const: INITIAL_COMPUTATION_LIMITS.heapMb },
            phase: { enum: ['spawned', 'running', 'exited'] }, startedAt: { type: 'string', format: 'date-time' },
            readyAt: { type: 'string', format: 'date-time' }, exitedAt: { type: 'string', format: 'date-time' },
            exitCode: { type: ['integer', 'null'] }, signal: { type: ['string', 'null'], pattern: '^[A-Z0-9]{1,32}$' },
            stderr: { type: 'object', additionalProperties: false, required: ['bytes', 'sha256', 'truncated'], properties: {
              bytes: { type: 'integer', minimum: 0 }, sha256: { type: 'string', pattern: '^[a-f0-9]{64}$' }, truncated: { type: 'boolean' }
            } }
          },
          allOf: [
            { if: { properties: { phase: { const: 'running' } } }, then: { required: ['readyAt'] } },
            { if: { properties: { phase: { const: 'exited' } } }, then: { required: ['exitedAt', 'exitCode', 'signal', 'stderr'] } }
          ],
          description: 'Last retained API-owned child-process observation, not a fresh OS liveness probe or job/approval success. heapMb is the requested V8 old-space setting, not measured RSS or a complete process/container quota. Captured private stderr tail bytes are excluded.'
        },
        JobExecution: {
          type: 'object', required: ['schemaVersion', 'jobId', 'managed', 'phase', 'retryable'],
          description: 'Real API-owned analysis/initial-packaging journal with local or optional Zeebe coordination. Legacy jobs return managed=false. Retry eligibility is provisional until exact input verification under lock. Completed records describe the initial package, not later metadata/publication state. No saved decisions, CSV cells or private correlation tokens are returned.',
          properties: {
            schemaVersion: { const: 'sodpub-local-execution-1' }, jobId: { type: 'string', format: 'uuid' }, managed: { type: 'boolean' },
            engine: { enum: ['local', 'zeebe'] },
            computationProtocol: { const: INITIAL_COMPUTATION_PROTOCOL }, computationObservation: { $ref: '#/components/schemas/InitialComputationStatus' },
            quiescence: { $ref: '#/components/schemas/ExecutionQuiescence' },
            quiescedAttempts: { type: 'integer', minimum: 0, description: 'Confirmed orderly-stop credits, absent means zero. Actual attempt remains visible; restart limit uses attempt minus these credits. Reset with the existing operation/task, explicit retry or explicit resume reset.' },
            preparationProtocol: { const: 'sodpub-preparation-stages-1' }, preparationObservation: { $ref: '#/components/schemas/PreparationObservation' },
            completionProtocol: { const: 'sodpub-completion-stages-1' }, completionObservation: { $ref: '#/components/schemas/CompletionObservation' },
            finalizationProtocol: { const: 'sodpub-finalization-1' }, finalizationObservation: { $ref: '#/components/schemas/FinalizationObservation' },
            writerProtocol: { const: 'sodpub-evidence-writers-1' }, writerObservation: { $ref: '#/components/schemas/WriterCheckpointObservation' },
            control: { type: 'object', description: 'Stable intent epoch, separate control-file revision, requested/applied outcome and provisional available actions. Personal requests bind actor to the account; legacy names and rationale remain assertions. No external signature. At most the latest ten request records are returned.',
              properties: { epoch: { type: 'string' }, revision: { type: 'string' }, pending: { type: 'boolean' }, canPause: { type: 'boolean' }, canCancel: { type: 'boolean' }, canResume: { type: 'boolean' }, latest: { type: ['object', 'null'], additionalProperties: true }, history: { type: 'array', maxItems: 10, items: { type: 'object', additionalProperties: true } } } },
            orchestration: { type: 'object', properties: { protocol: { enum: ['sodpub-zeebe-1', 'sodpub-zeebe-2'] }, processId: { enum: [SODPUB_ZEEBE_PROCESS_ID, SODPUB_ZEEBE_STAGED_PROCESS_ID] }, activeTask: { type: ['string', 'null'], enum: [...SODPUB_ZEEBE_STEPS, null] }, tasks: { type: 'array', minItems: 8, maxItems: 8, items: { $ref: '#/components/schemas/ZeebeTaskObservation' }, description: 'Version 2 only. Exact ordered list including explicit nulls for unbound tasks.' }, processInstanceKey: { type: ['string', 'null'] }, prepareJobKey: { type: ['string', 'null'] }, completeJobKey: { type: ['string', 'null'] }, prepareAcknowledgedAt: { type: ['string', 'null'], format: 'date-time' }, completeAcknowledgedAt: { type: ['string', 'null'], format: 'date-time' }, waitingForBroker: { type: 'boolean' }, worker: { type: 'object', additionalProperties: true } }, description: 'Machine-reported broker acknowledgements are observations. Missing reports do not establish failure; broker process termination is not independently queried.' },
            phase: { type: 'string' }, operation: { enum: ['prepare', 'complete'] },
            revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, implementation: { type: 'string' },
            sourceSha256: { type: 'string' }, preparedFiles: { type: 'object', additionalProperties: { type: 'string' } },
            submissionSha256: { type: 'string' }, decisionCount: { type: 'integer', minimum: 0 },
            attempt: { type: 'integer', minimum: 0 }, queuePosition: { type: 'integer', minimum: 0 },
            retryable: { type: 'boolean' }, retryBlockedReason: { type: 'string' }, error: { type: 'string' }, storageError: { type: 'string' },
            progress: { type: 'object', properties: { step: { type: 'string' }, status: { enum: ['started', 'completed', 'failed'] }, timestamp: { type: 'string', format: 'date-time' },
              details: { type: 'object', properties: { artifactGroup: { type: 'object', required: ['id', 'position', 'total'], properties: { id: { type: 'string' }, position: { type: 'integer', minimum: 1 }, total: { type: 'integer', minimum: 1 } }, description: 'Actual ordered evidence-writer group within API computation. Ordinal position, not elapsed-time or byte progress; no independent broker task is asserted.' } } } } },
            history: { type: 'array', maxItems: 100, items: { type: 'object', properties: { timestamp: { type: 'string', format: 'date-time' }, event: { type: 'string' }, attempt: { type: 'integer' } } } },
            legacyPreparation: { type: 'boolean' }, updatedAt: { type: 'string', format: 'date-time' }
          }, additionalProperties: true
        },
        JobManifest: {
          type: "object",
          properties: {
            jobId: { type: "string" },
            status: { enum: ['created', 'preparing', 'awaiting_review', 'running', 'completed', 'failed', 'paused', 'cancelled'] },
            title: { type: "string" },
            description: { type: "string" },
            evidenceProfile: { enum: ['dataset', 'full'], description: 'Immutable optional evidence scope. Absent uses the legacy full profile; dataset omits registered development references without changing CSV review or publication approval.' },
            packagePath: { type: ["string", "null"] }
          },
          additionalProperties: true
        },
        EvidenceValidationResult: {
          type: "object",
          properties: {
            valid: { type: "boolean" },
            checkedArtifacts: { type: "number" },
            verifiedChecksums: { type: "number" },
            issues: { type: "array", items: { type: "string" } }
          },
          additionalProperties: true
        },
        FrontendUserStatisticsEvent: {
          type: "object",
          required: ["sessionId", "eventName", "eventCategory"],
          properties: {
            sessionId: { type: "string" },
            eventName: { type: "string" },
            eventCategory: { type: "string" },
            eventAction: { type: ["string", "null"] },
            eventLabel: { type: ["string", "null"] },
            jobId: { type: ["string", "null"] },
            routePath: { type: ["string", "null"] },
            elementId: { type: ["string", "null"] },
            elementText: { type: ["string", "null"] },
            durationMs: { type: ["integer", "null"], minimum: 0 },
            viewportWidth: { type: ["integer", "null"], minimum: 0 },
            viewportHeight: { type: ["integer", "null"], minimum: 0 },
            deviceType: { type: "string", enum: ["mobile", "tablet", "desktop", "unknown"] },
            userAgent: { type: ["string", "null"] },
            clickX: { type: ["integer", "null"] },
            clickY: { type: ["integer", "null"] },
            metadata: { type: "object", additionalProperties: true }
          },
          additionalProperties: true
        }
      }
    }
  };
};

export const createOpenApiEndpointIndex = () => {
  const endpointContract = createApiEndpointContract();
  const grouped = new Map<string, Array<{ method: string; path: string; purpose: string }>>();
  for (const endpoint of endpointContract.endpoints) {
    const group = endpoint.path.split("/").filter(Boolean)[1] ?? "system";
    grouped.set(group, [...(grouped.get(group) ?? []), endpoint]);
  }
  return {
    schemaVersion: "sodpub-openapi-endpoint-index-1.141.0",
    generatedAt: new Date().toISOString(),
    groupCount: grouped.size,
    endpointCount: endpointContract.endpoints.length,
    groups: Array.from(grouped.entries()).map(([group, endpoints]) => ({
      group,
      endpoints
    }))
  };
};

export const createApiClientGenerationPlan = () => ({
  schemaVersion: "sodpub-api-client-generation-plan-1.141.0",
  generatedAt: new Date().toISOString(),
  openApiSource: "api/openapi.json",
  recommendedGenerators: [
    { language: "typescript-fetch", command: "npx @openapitools/openapi-generator-cli generate -i api/openapi.json -g typescript-fetch -o generated/sodpub-api-client" },
    { language: "python", command: "npx @openapitools/openapi-generator-cli generate -i api/openapi.json -g python -o generated/sodpub-python-client" }
  ],
  rule: "Generated clients are derived artifacts and should not replace the canonical API endpoint contract."
});

export const createApiDocumentationPortalSpec = () => ({
  schemaVersion: "sodpub-api-documentation-portal-spec-1.141.0",
  generatedAt: new Date().toISOString(),
  pages: [
    { page: "Overview", source: "README.md" },
    { page: "OpenAPI", source: "api/openapi.json" },
    { page: "Endpoint Index", source: "api/openapi-endpoint-index.json" },
    { page: "Authentication", source: "persistence/api-endpoint-contract.json" },
    { page: "Evidence Artifacts", source: "manifest.json" },
    { page: "Evaluation Exports", source: "evaluation/evaluation-export-api-contract.json" },
    { page: "Operations", source: "ops/ops-api-contract.json" }
  ],
  recommendation: "Publish these pages as GitHub Pages or a static documentation site for external reuse."
});

export const createApiExampleRequests = () => ({
  schemaVersion: "sodpub-api-example-requests-1.49.0",
  generatedAt: new Date().toISOString(),
  examples: [
    {
      id: "upload-csv",
      curl: "curl -F file=@examples/datasets/accidents-sample.csv -F title='Accidents sample' http://localhost:8080/api/jobs"
    },
    {
      id: "submit-review",
      curl: "curl -X POST http://localhost:8080/api/jobs/<jobId>/review -H 'Content-Type: application/json' -d '{\"decisions\":[]}'"
    },
    {
      id: "download-package",
      curl: "curl -L http://localhost:8080/api/jobs/<jobId>/download -o sodpub-output.zip"
    },
    {
      id: "validate-package",
      curl: "curl http://localhost:8080/api/jobs/<jobId>/validation"
    },
    {
      id: "evaluation-dashboard",
      curl: "curl http://localhost:8080/api/evaluation/dashboard"
    }
  ]
});

export const createPostmanCollection = () => ({
  info: {
    name: "SODPUB API",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    description: "Postman collection generated from SODPUB endpoint contract."
  },
  item: createApiEndpointContract().endpoints.map((endpoint) => ({
    name: `${endpoint.method} ${endpoint.path}`,
    request: {
      method: endpoint.method,
      header: endpoint.method === "GET" ? [] : [{ key: "Content-Type", value: "application/json" }],
      url: {
        raw: `{{baseUrl}}${endpoint.path}`,
        host: ["{{baseUrl}}"],
        path: endpoint.path.split("/").filter(Boolean)
      },
      description: endpoint.purpose
    }
  })),
  variable: [
    { key: "baseUrl", value: "http://localhost:8080" }
  ]
});

export const createApiDocsReadinessGate = () => {
  const spec = createOpenApiSpec();
  const endpointIndex = createOpenApiEndpointIndex();
  const checks = [
    { check: "openapi-version-present", passed: spec.openapi === "3.1.0" },
    { check: "info-version-present", passed: spec.info.version === SODPUB_VERSION },
    { check: "paths-generated", passed: Object.keys(spec.paths).length > 0 },
    { check: "endpoint-index-non-empty", passed: endpointIndex.endpointCount > 0 },
    { check: "security-scheme-present", passed: Boolean(spec.components.securitySchemes.bearerAuth) }
  ];
  return {
    schemaVersion: "sodpub-api-docs-readiness-gate-1.141.0",
    generatedAt: new Date().toISOString(),
    passed: checks.every((check) => check.passed),
    checks
  };
};

export const createOpenApiApiContract = () => ({
  schemaVersion: "sodpub-openapi-api-contract-1.141.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    { method: "GET", path: "/api/docs/openapi.json", purpose: "Read generated OpenAPI 3.1 specification." },
    { method: "GET", path: "/api/docs/swagger", purpose: "Open Swagger UI for the generated OpenAPI document." },
    { method: "GET", path: "/api/docs/postman.json", purpose: "Read generated Postman collection." },
    { method: "GET", path: "/api/docs/index", purpose: "Read OpenAPI endpoint index, client generation plan, portal spec, example requests, readiness gate, and API contract." },
    { method: "GET", path: "/api/user-statistics/schema", purpose: "Read frontend user statistics schema." },
    { method: "POST", path: "/api/user-statistics/events", purpose: "Record an anonymous frontend interaction event." }
  ]
});
import { INITIAL_COMPUTATION_PROTOCOL, INITIAL_COMPUTATION_LIMITS } from './initialComputationProtocol.js';

import { SEMANTIC_ADMISSION_LIMITS, SEMANTIC_COMPUTATION_METHODS } from './semanticComputationProtocol.js';
import { WORKING_REVISION_LIMITS } from './workingRevisions.js';
