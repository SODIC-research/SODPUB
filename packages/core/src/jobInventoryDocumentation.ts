import { JOB_INVENTORY_FILTERS, JOB_INVENTORY_LIMITS as limits } from './jobInventoryProtocol.js';
import { JOB_MANIFEST_STATUSES } from './jobManifest.js';
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
const count = { type: 'integer', minimum: 0, maximum: limits.rootEntries };
export const jobInventorySchemas = {
  CurrentJobManifest: { type: 'object', additionalProperties: true,
    required: ['jobId', 'status', 'originalFileName', 'title', 'description', 'outputDir', 'createdAt', 'updatedAt'], properties: {
      jobId: { type: 'string', description: 'Must equal the requested job ID.' }, status: { enum: [...JOB_MANIFEST_STATUSES] },
      originalFileName: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' }, outputDir: { type: 'string' },
      createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' },
      csvDelimiter: { enum: [',', ';', '\t', '|'] }, packagePath: { type: 'string' }, error: { type: 'string' }
    }, description: 'Complete current structurally checked manifest; separate from indexed labels, source integrity, execution receipt and publication approval. At most 4 MiB file and response; unsafe paths are refused.'
  },
  JobInventoryQuery: { type: 'object', additionalProperties: false, required: ['text', 'status', 'limit'], properties: {
    text: { type: 'string', maxLength: limits.queryLength }, status: { enum: [...JOB_INVENTORY_FILTERS] }, limit: { type: 'integer', minimum: 1, maximum: limits.maximumPageSize }
  } },
  JobInventorySummary: { type: 'object', additionalProperties: false, required: ['title', 'originalFileName', 'status', 'createdAt', 'updatedAt', 'abbreviated'], properties: {
    title: { type: 'string', maxLength: 512 }, originalFileName: { type: 'string', maxLength: 256 }, status: { enum: [...JOB_MANIFEST_STATUSES] },
    createdAt: { type: 'string', format: 'date-time' }, updatedAt: { type: 'string', format: 'date-time' }, abbreviated: { type: 'boolean' }
  }, description: 'Operational indexed label only. Long labels are abbreviated; search uses the complete indexed title/filename and ID. Never initialize metadata or scientific decisions from this summary; explicitly read the full current job.' },
  JobInventoryRow: { type: 'object', additionalProperties: false, required: ['jobId', 'job', 'issue'], properties: {
    jobId: { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$' }, job: { anyOf: [ref('JobInventorySummary'), { type: 'null' }] },
    issue: { enum: [null, 'missing', 'unreadable', 'unsafe', 'too-large', 'invalid'] }
  }, allOf: [{ if: { properties: { job: { type: 'null' } } }, then: { properties: { issue: { type: 'string' } } }, else: { properties: { issue: { type: 'null' } } } }] },
  JobInventoryPage: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'indexedAt', 'observedAt', 'revision', 'scope', 'order', 'query', 'totalJobs', 'matchingJobs', 'unavailableJobs', 'offset', 'items', 'nextCursor'], properties: {
      schemaVersion: { const: 'sodpub-job-inventory-1' }, indexedAt: { type: 'string', format: 'date-time' }, observedAt: { type: 'string', format: 'date-time' },
      revision: { type: 'string', pattern: '^[a-f0-9]{64}$' }, scope: { const: 'indexed-job-summaries' }, order: { const: 'created-desc-id-asc' }, query: ref('JobInventoryQuery'),
      totalJobs: count, matchingJobs: count, unavailableJobs: count, offset: count,
      items: { type: 'array', maxItems: limits.maximumPageSize, items: ref('JobInventoryRow') }, nextCursor: { type: ['string', 'null'], maxLength: 512 }
    }, description: 'One complete slice of an in-memory discovery index, not a fresh complete job-file snapshot. indexedAt differs from response observedAt. Up to 20,000 root entries and 64 MiB of manifest discovery bytes; cache at most three minutes. Unsafe/missing/invalid UUID candidates remain explicit rows. Current selected jobs are read separately. No retained index, queue mutation, data repair, portal request or approval.'
  }
};
export function jobInventoryOperation(method: string, path: string) {
  if (method === 'GET' && path === '/api/job-inventory/:jobId') return {
    parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'string', format: 'uuid', pattern: '^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$' } }],
    responses: { '200': { description: 'Complete current bounded manifest. No query parameters; no index/approval/processing mutation.', content: { 'application/json': { schema: ref('CurrentJobManifest') } } },
      '400': { description: 'Invalid job ID or unexpected query.' }, '401': { description: 'Current API access required.' }, '403': { description: 'Current API access denied.' },
      '404': { description: 'Current job or manifest missing.' }, '409': { description: 'Manifest does not match its job ID or expected structure.' },
      '429': { description: 'Two inventory/current-job requests already active.' }, '503': { description: 'Unsafe, oversized or unavailable file/storage, shutdown or read deadline. Last-known client state is not fresh confirmation.' }
    }
  };
  if (method !== 'GET' || path !== '/api/job-inventory') return null;
  return { parameters: [
    { name: 'q', in: 'query', required: false, schema: { type: 'string', maxLength: limits.queryLength }, description: 'Case-insensitive substring of complete indexed job ID, title or filename. No description/full-artifact search.' },
    { name: 'status', in: 'query', required: false, schema: { enum: [...JOB_INVENTORY_FILTERS], default: 'all' } },
    { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: limits.maximumPageSize, default: limits.pageSize } },
    { name: 'cursor', in: 'query', required: false, schema: { type: 'string', maxLength: 512 }, description: 'Opaque cursor from nextCursor; binds exact query, limit and index revision. A changed index returns 409; explicitly restart the search.' },
    { name: 'refresh', in: 'query', required: false, schema: { enum: ['true'] }, description: 'Explicitly rebuild the discovery index. Omit for normal cached page reads; cursor can become stale after a changed rebuild.' }
  ], responses: {
    '200': { description: 'Complete bounded page from the stated index; selected-job availability remains separate.', content: { 'application/json': { schema: ref('JobInventoryPage') } } },
    '400': { description: 'Unknown, repeated, malformed or inconsistent query/cursor.' }, '401': { description: 'Current API access required.' }, '403': { description: 'Current API access denied.' },
    '409': { description: 'Namespace or index changed. No page is returned; preserve last-known display and explicitly restart.' },
    '429': { description: 'Two inventory requests already active in this API process.' },
    '503': { description: 'Complete bounded discovery unavailable, budget/capacity exceeded, API stopping or storage unsafe. No positive partial catalog.' }
  } };
}
