import { INSTANCE_SHACL_VERSION } from './instanceShaclProtocol.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' }, uuid = { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$', description: 'Fixed new lowercase UUID v4; repeat only the exact original intent. A retained started state does not establish current liveness.' };
const review = { actor: { type: 'string', minLength: 1, maxLength: 200 }, rationale: { type: 'string', minLength: 1, maxLength: 2000 }, confirmed: { const: true } };
export function instanceShaclRequest(method: string, path: string) {
  if (method !== 'POST' || !path.includes('/instance-shacl/')) return null;
  const profile = path.includes('/profiles/'), save = path.endsWith('/import'), replay = path.endsWith('/replay');
  const properties = profile ? { turtle: { type: 'string', description: 'Complete local Turtle <=128 KiB, 4000 triples, 128 shapes. Bounded SHACL core parameters/paths/lists; no imports, custom components, SPARQL, JS or recursive shapes.' }, baseIRI: { type: 'string', format: 'uri' },
    profileId: hash, name: { type: 'string', minLength: 1, maxLength: 200 }, actor: review.actor, confirmed: review.confirmed }
    : { attemptId: uuid, ...review, ...(replay ? { sourceAttemptId: uuid, sourceReceiptSha256: hash } : { profileId: hash, profileRecordSha256: hash, revision: hash, turtleSha256: hash, evidenceSha256: hash }) };
  const required = profile ? ['turtle', 'baseIRI', ...(save ? ['profileId', 'name', 'actor', 'confirmed'] : [])]
    : ['attemptId', 'actor', 'rationale', 'confirmed', ...(replay ? ['sourceAttemptId', 'sourceReceiptSha256'] : ['profileId', 'profileRecordSha256', 'revision', 'turtleSha256', 'evidenceSha256'])];
  return { required: true, content: { 'application/json': { schema: { type: 'object', additionalProperties: false, properties, required,
    description: profile ? 'Retain a separate instance validation profile; no model or publication decision changes.' : `Method ${INSTANCE_SHACL_VERSION}: explicit retained-export assessment, or current-tool replay from captured inputs. Bound worker lifetime/heap/results and complete artifact checks; no current-model, portal or whole normative-conformance approval. No automatic retry.` } } } };
}
export function instanceShaclResponseContent(method: string, path: string): Record<string, unknown> | null {
  const base = '/api/jobs/:jobId/instance-shacl';
  if (path !== base && !path.startsWith(base + '/')) return null;
  if (method === 'GET' && path.endsWith('/:artifact')) return {
    'text/turtle': { schema: { type: 'string', format: 'binary', description: 'Exact checked data, original/effective shapes or report bytes. Receipt SHA-256 required; no regeneration.' } },
    'application/json': { schema: { type: 'string', format: 'binary', description: 'Exact checked original state/request/profile/export/software/summary JSON bytes. State may describe an incomplete historical attempt, never current liveness.' } }
  };
  const number = { type: 'integer', minimum: 0 }, version = { const: INSTANCE_SHACL_VERSION };
  const inspection = { type: 'object', required: ['schemaVersion', 'profileId', 'sourceSha256', 'baseIRI', 'bytes', 'statements', 'shapeNodes', 'constraints', 'explicitTargets', 'scope'],
    properties: { schemaVersion: version, profileId: hash, sourceSha256: hash, baseIRI: { type: 'string', format: 'uri', maxLength: 2000 },
      bytes: { ...number, maximum: 128 * 1024 }, statements: { ...number, maximum: 4000 }, shapeNodes: { ...number, maximum: 128 }, constraints: number, explicitTargets: number,
      scope: { const: 'bounded-local-core-profile-no-imports-sparql-js-recursive-shapes' } } };
  const summary = { type: ['object', 'null'], description: 'Structured preview of engine results for captured inputs. complete means the main engine did not reach its result limit; it is not a whole normative-conformance assertion.',
    properties: { schemaVersion: version, status: { const: 'completed' }, dataSha256: hash, shapesSha256: hash, effectiveShapesSha256: hash,
      engine: { type: 'object', properties: { name: { const: 'rdf-validate-shacl' }, version: { type: 'string' } } }, runtime: { type: 'object', description: 'Actual computation worker Node/platform/arch/timezone/locale; distinct from API software observations.' },
      outcome: { enum: ['conforming', 'violations', 'result-limit', 'no-data-focus'] }, complete: { type: 'boolean' }, engineConforms: { type: 'boolean' },
      resultCount: number, previewTruncated: { type: 'boolean' }, results: { type: 'array', maxItems: 20, items: { type: 'object' } }, coverage: { type: 'object',
        properties: { activeTargetShapes: number, targetPairs: { ...number, maximum: 200000 }, distinctFocusNodes: number, focusNodesInData: number } } } };
  const detail = { type: 'object', required: ['schemaVersion', 'attemptId', 'status', 'receiptSha256', 'request', 'summary', 'files'],
    properties: { schemaVersion: version, attemptId: uuid, status: { enum: ['started', 'completed', 'failed'] }, receiptSha256: hash,
      request: { type: 'object', description: 'Original fixed request with actor, rationale, time, exact profile/export/source hashes and optional pinned predecessor.' },
      finishedAt: { type: ['string', 'null'] }, error: { type: ['string', 'null'], maxLength: 200 }, summary,
      comparison: { type: ['object', 'null'], description: 'For completed replay: original attempt/receipt pin and separate summaryEqual, reportBytesEqual and softwareEqual booleans. No RDF canonicalization or dependency-byte equivalence claim.' },
      files: { type: 'array', maxItems: 10, items: { type: 'object', required: ['file', 'bytes', 'sha256'], properties: {
        file: { enum: ['state.json', 'request.json', 'data.ttl', 'shapes.ttl', 'effective-shapes.ttl', 'profile-record.json', 'export-evidence.json', 'software.json', 'summary.json', 'report.ttl'] }, bytes: number, sha256: hash } } } } };
  const schema = path.endsWith('/profiles/preview') ? inspection : path.endsWith('/profiles/import') ? { type: 'object', required: ['inspection', 'alreadyImported'], properties: { inspection, alreadyImported: { type: 'boolean' } } }
    : path === base ? { type: 'object', required: ['schemaVersion', 'profiles', 'exports', 'assessments', 'scope'], properties: { schemaVersion: version,
      profiles: { type: 'array', maxItems: 20, items: { type: 'object', description: 'Available profile with exact record hash/inspection, or explicitly damaged record.' } },
      exports: { type: 'array', maxItems: 20, items: { type: 'object', description: 'Verified retained RDF export with revision, evidence/Turtle hashes, size and timestamp; no current model reassessment.' } },
      assessments: { type: 'array', maxItems: 20, items: { type: 'object', description: 'Checked original assessment with outcome preview, or explicitly damaged attempt.' } },
      scope: { const: 'retained-export-snapshots-not-current-model-or-portal-approval' } } } : detail;
  return { 'application/json': { schema } };
}
