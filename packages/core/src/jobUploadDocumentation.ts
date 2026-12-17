import { JOB_UPLOAD_LIMITS } from './jobUploadProtocol.js';

const sha = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const uuid = { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' };
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const nullable = (name: string) => ({ anyOf: [ref(name), { type: 'null' }] });
const phase = { enum: ['queued', 'executing', 'awaiting_review', 'completed', 'failed', 'paused', 'cancelled'] };

export const jobUploadSchemas = {
  JobUploadSource: { type: 'object', additionalProperties: false, required: ['bytes', 'sha256'], properties: {
    bytes: { type: 'integer', minimum: 0, maximum: JOB_UPLOAD_LIMITS.sourceBytes }, sha256: sha
  } },
  JobUploadRequest: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'requestId', 'originalFileName', 'title', 'description', 'delimiter', 'source'], properties: {
      schemaVersion: { const: 'sodpub-job-upload-request-1' }, requestId: uuid,
      originalFileName: { type: 'string', minLength: 1, maxLength: 1024, pattern: '^[^\\u0000]*$' },
      title: { type: 'string', maxLength: 4096, pattern: '^[^\\u0000]*$' },
      description: { type: 'string', maxLength: 32768, pattern: '^[^\\u0000]*$' },
      evidenceProfile: {enum:['dataset','full'],description:'Optional explicit evidence breadth. Absent retains legacy full packages. This never alters CSV review, quality or publication approval.'}, delimiter: { enum: ['auto', ',', ';', '\t', '|'] }, source: ref('JobUploadSource')
    }, description: 'Keep this exact semantic request before dispatch. requestId is also the job UUID. requestSha256 is SHA-256 of UTF-8 JSON.stringify([schemaVersion,requestId,originalFileName,title,description,delimiter,[source.bytes,source.sha256]]). If evidenceProfile is present, append {methodVersion:"sodpub-evidence-profile-1",evidenceProfile} to that array before hashing; absence preserves every legacy hash byte. Original JSON field bytes are retained separately; CSV bytes and lexical metadata are unchanged.'
  },
  JobUploadExecution: { type: 'object', additionalProperties: false, required: ['phase', 'operation', 'revision', 'implementation'], properties: {
    phase, operation: { enum: ['prepare', 'complete'] }, revision: sha, implementation: sha
  }, description: 'A fresh matching durable execution observation, separate from the retained intake/controller result. Queued is not proof that a worker ran.' },
  JobUploadJobManifest: { type: 'object', additionalProperties: true,
    required: ['jobId', 'status', 'originalFileName', 'title', 'description', 'outputDir', 'createdAt', 'updatedAt'], properties: {
      jobId: { type: 'string', description: 'Must equal this observation requestId.' },
      status: { enum: ['created', 'preparing', 'awaiting_review', 'running', 'completed', 'failed', 'paused', 'cancelled'] },
      originalFileName: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' }, outputDir: { type: 'string' },
      createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' },
      evidenceProfile:{enum:['dataset','full'],description:'Absent retains the legacy full profile.'}, csvDelimiter: { enum: [',', ';', '\t', '|'] }, packagePath: { type: 'string' }, error: { type: 'string' }
    }, description: 'Current structural job observation. Full manifest fields are required here; unavailable or malformed current manifests are null, independently of historical admission.'
  },
  JobUploadObservation: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'requestId', 'requestSha256', 'observedAt', 'state', 'binding', 'ownerMatches', 'source', 'job', 'execution', 'admission', 'continuation', 'reason'], properties: {
      schemaVersion: { const: 'sodpub-job-upload-observation-1' }, requestId: uuid, requestSha256: sha,
      observedAt: { type: 'string', format: 'date-time' }, state: { enum: ['absent', 'reserved', 'source-retained', 'accepted', 'unconfirmed'] },
      binding: { enum: ['absent', 'matched', 'unconfirmed'] }, ownerMatches: { type: ['boolean', 'null'] },
      source: nullable('JobUploadSource'), job: nullable('JobUploadJobManifest'), execution: nullable('JobUploadExecution'),
      admission: { enum: ['not-observed', 'controller-return-retained', 'durable-execution-observed'] },
      continuation: { enum: ['resend-same-request', 'inspect-only', 'none'] },
      reason: { enum: [null, 'prefix-incomplete', 'current-job-unavailable', 'execution-unconfirmed', 'policy-changed', 'owner-mismatch'] }
    }, allOf: [
      { if: { properties: { state: { const: 'absent' } } }, then: { properties: {
        binding: { const: 'absent' }, ownerMatches: { type: 'null' }, source: { type: 'null' }, job: { type: 'null' }, execution: { type: 'null' },
        admission: { const: 'not-observed' }, continuation: { const: 'resend-same-request' }, reason: { type: 'null' }
      } }, else: { properties: { binding: { enum: ['matched', 'unconfirmed'] } } } },
      { if: { properties: { state: { enum: ['reserved', 'source-retained', 'accepted'] } } }, then: { properties: { binding: { const: 'matched' }, ownerMatches: { type: 'boolean' } } } },
      { if: { properties: { state: { const: 'accepted' } } }, then: { properties: {
        source: ref('JobUploadSource'), admission: { enum: ['controller-return-retained', 'durable-execution-observed'] }, continuation: { const: 'none' }
      } }, else: { properties: { admission: { const: 'not-observed' } } } },
      { if: { properties: { state: { enum: ['reserved', 'source-retained', 'unconfirmed'] }, continuation: { const: 'resend-same-request' } } },
        then: { properties: { binding: { const: 'matched' }, ownerMatches: { const: true } } } }
    ], description: 'Historical intake evidence and current job availability are separate. GET never hashes the current CSV, requeues work, repairs partial files or proves a completed analysis/publication. Before dispatch, explicit continuation rechecks the exact complete source and current policy. An existing dispatch marker forbids another enqueue, including after a crash. Accepted admission can remain historical even when current job/execution is unavailable.'
  },
  JobUploadError: { type: 'object', required: ['error'], properties: { error: { type: 'string' } } }
};

export function jobUploadOperation(method: string, path: string) {
  if (path !== '/api/job-uploads/:requestId' || !['GET', 'POST'].includes(method)) return null;
  const post = method === 'POST', json = (schema: unknown) => ({ 'application/json': { schema } });
  const error = (description: string) => ({ description, content: json(ref('JobUploadError')) });
  return {
    parameters: [
      { name: 'requestId', in: 'path', required: true, schema: uuid },
      ...(!post ? [{ name: 'requestSha256', in: 'query', required: true, schema: sha, description: 'The exact retained semantic request pin; no other query fields are accepted.' }] : [])
    ],
    ...(post ? { requestBody: { required: true, content: { 'multipart/form-data': { schema: {
      type: 'object', additionalProperties: false, required: ['file', 'request', 'requestSha256'], properties: {
        file: { type: 'string', format: 'binary', description: 'Original unchanged CSV, at most 64 MiB. Hash and length must equal request.source, including on an explicit repeat.' },
        request: { type: 'string', contentMediaType: 'application/json', contentSchema: ref('JobUploadRequest'), description: 'JSON string, at most 65,536 UTF-8 bytes. The filename/title/description/delimiter belong to this fixed request, not additional multipart fields.' },
        requestSha256: sha
      }
    } } } } } : {}),
    responses: {
      [post ? '201' : '200']: { description: post ? 'Source-bound admission observed; initial analysis proceeds independently. Same-request reconciliation does not enqueue again.' : 'Read-only pinned observation, including absent or unconfirmed evidence.',
        ...(post ? { headers: { Location: { schema: { type: 'string' }, description: 'The existing job execution observation URL.' } } } : {}), content: json(ref('JobUploadObservation')) },
      '400': error('Invalid fixed ID, pin or multipart request.'), '401': error('Authentication required.'),
      '403': error('Current role is denied, or POST owner differs from the original account/shared scope.'),
      '409': { description: 'Conflicting binding, policy, existing job or unconfirmed intake/dispatch. Inspect the original request; no automatic repair or replay.', content: json({ anyOf: [ref('JobUploadError'), ref('JobUploadObservation')] }) },
      ...(post ? { '413': error('File, fields or part count exceeds bounded parser limits.'), '422': error('Original CSV length or SHA-256 differs from the retained request.'), '429': error('Two multipart parsers or two intake operations already active in this API process.') } : {}),
      '503': error('Storage, ownership, execution or complete observation is unavailable. Effects may already be retained; reconcile the original ID.')
    }
  };
}
