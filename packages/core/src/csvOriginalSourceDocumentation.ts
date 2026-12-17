import { CSV_CHANGE_LIMITS as limits } from './csvChangeProtocol.js';
const sha = { type: 'string', pattern: '^[a-f0-9]{64}$' }, ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
export const csvOriginalSourceSchemas = {
  CsvOriginalSourceProof: { type: 'object', additionalProperties: false, required: ['bytes', 'sha256'], properties: { bytes: { type: 'integer', minimum: 0, maximum: limits.sourceBytes }, sha256: sha } },
  CsvOriginalSource: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'observedAt', 'revision', 'jobId', 'job', 'csv', 'manifest', 'dialect', 'scope'], properties: {
    schemaVersion: { const: 'sodpub-csv-original-source-1' }, observedAt: { type: 'string', format: 'date-time' }, revision: sha, jobId: { type: 'string', format: 'uuid' },
    job: { type: 'object', additionalProperties: false, required: ['title', 'originalFileName', 'status'], properties: { title: { type: 'string', maxLength: 4096 }, originalFileName: { type: 'string', maxLength: 1024 }, status: { enum: ['awaiting_review', 'completed'] } } },
    csv: ref('CsvOriginalSourceProof'), manifest: { allOf: [ref('CsvOriginalSourceProof'), { properties: { bytes: { maximum: 4 * 1024 * 1024 } } }] }, dialect: { type: 'object', additionalProperties: false, required: ['delimiter', 'selection', 'proof'], properties: {
      delimiter: { enum: [';', ',', '\t', '|'] }, selection: { enum: ['automatic', 'explicit'] }, proof: { allOf: [ref('CsvOriginalSourceProof'), { properties: { bytes: { maximum: 65536 } } }] } } },
    scope: { const: 'retained-original-upload-only-no-output-or-approval-assessment' }
  }, description: 'Current source/dialect/manifest bytes read under the job lock and bracketed metadata proofs. Original input only; current file equality, historical preparation, output validity, logical dataset identity and publication approval remain separate. Metadata <=64 KiB; original CSV <=64 MiB.' }
};
export function csvOriginalSourceOperation(method: string, path: string) {
  if (method !== 'GET' || !['/api/jobs/:jobId/comparison-source', '/api/jobs/:jobId/comparison-source/csv'].includes(path)) return null;
  const bytes = path.endsWith('/csv');
  return { parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
    ...(bytes ? [{ name: 'revision', in: 'query', required: true, schema: sha }] : [])], responses: {
    '200': { description: bytes ? 'Complete original CSV bytes matching the exact descriptor revision. No normalization or improvement.' : 'Complete bound original source descriptor; read-only observation.',
      ...(bytes ? { headers: Object.fromEntries(['Content-Length', 'X-SODPUB-CSV-Source', 'X-SODPUB-CSV-Job', 'X-SODPUB-CSV-Revision', 'X-SODPUB-CSV-SHA256'].map(name => [name, { schema: { type: 'string' } }])) } : {}),
      content: bytes ? { 'text/csv': { schema: { type: 'string', contentMediaType: 'text/csv' } } } : { 'application/json': { schema: ref('CsvOriginalSource') } } },
    '400': { description: 'Invalid fixed job ID, query or missing revision.' }, '401': { description: 'Configured access required.' }, '403': { description: 'Current steward/admin role required.' },
    '404': { description: 'Job, original source or prepared dialect evidence missing.' }, '409': { description: 'Preparation not complete, metadata changed while reading or source revision changed; no fallback source or retry.' },
    '429': { description: 'Two source readers/transfers already admitted. Reservation lasts until computation and HTTP response both settle.' },
    '503': { description: 'Unsafe, oversized, invalid or unavailable original metadata/file, cancellation or deadline. No partial source is acknowledged.' }
  } };
}
