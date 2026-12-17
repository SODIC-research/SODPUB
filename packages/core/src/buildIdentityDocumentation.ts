import { BUILD_LIMITS as limits } from './buildIdentityProtocol.js';
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const integer = (maximum: number) => ({ type: 'integer', minimum: 0, maximum });
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
export const buildIdentitySchemas = {
  BuildGroupSummary: object({ sha256: hash, fileCount: { ...integer(limits.files), minimum: 1 }, bytes: integer(limits.bytes) }),
  BuildRuntime: object({ node: { type: 'string', maxLength: 40, pattern: '^v[0-9]+\\.[0-9]+\\.[0-9]+$' },
    platform: { type: 'string', minLength: 1, maxLength: 32 }, arch: { type: 'string', minLength: 1, maxLength: 32 } }),
  BuildSummary: object({ schemaVersion: { const: 'sodpub-build-summary-1' }, component: { enum: ['api', 'worker', 'frontend', 'monitor'] },
    version: { type: 'string', maxLength: 40, pattern: '^[0-9]+\\.[0-9]+\\.[0-9]+$' }, mode: { enum: ['local', 'docker'] },
    builder: { $ref: '#/components/schemas/BuildRuntime' }, source: { $ref: '#/components/schemas/BuildGroupSummary' }, output: { $ref: '#/components/schemas/BuildGroupSummary' },
    baseImages: { type: 'array', minItems: 1, maxItems: 8, uniqueItems: true, items: { type: 'string', maxLength: 300, pattern: '^[a-zA-Z0-9./:_-]+@sha256:[a-f0-9]{64}$' } },
    identitySha256: hash, scope: object({ inputs: { const: 'selected-docker-context-files' }, dependencies: { const: 'lockfile-only' }, imageDigest: { const: 'not-observed' }, signature: { const: 'none' } }) }),
  BuildVerification: { ...object({ state: { enum: ['not-requested', 'matched', 'different', 'unavailable'] }, checkedFiles: integer(limits.files * 2),
    changed: integer(limits.files * 2), missing: integer(limits.files * 2), unexpected: integer(limits.files * 2), findingsTruncated: { type: 'boolean' },
    findings: { type: 'array', maxItems: limits.findings, items: object({ path: { type: 'string', minLength: 1, maxLength: 512 }, reason: { enum: ['changed', 'missing', 'unexpected'] } }) } }),
    description: 'Explicit bounded read-only file/inventory observations. matched requires every selected source/output file to match, no missing/changed/additional entry, and complete counts. unavailable means counters may be partial; not-requested means no file verification. Findings are bounded, counts retain full selected scope when complete. Not an atomic filesystem snapshot, loaded-module proof, signed attestation or Docker image digest.' },
  BuildObservation: { ...object({ schemaVersion: { const: 'sodpub-build-observation-1' }, observedAt: { type: 'string', format: 'date-time', maxLength: 40 },
    applicationVersion: { type: 'string', maxLength: 40 }, executionMode: { enum: ['typescript-source', 'compiled-js'] }, runtime: { $ref: '#/components/schemas/BuildRuntime' },
    recordState: { enum: ['absent', 'valid', 'invalid', 'unavailable'] }, record: { anyOf: [{ $ref: '#/components/schemas/BuildSummary' }, { type: 'null' }] }, verification: { $ref: '#/components/schemas/BuildVerification' } }),
    description: 'Auditor read, at most 64 KiB. Returns a validated build-file summary and actual Node runtime. Only valid records include a summary; source inventory remains on disk. Build metadata is distinct from explicit current-file verification, real image/container identity, installed dependency bytes, external configuration and availability. No job, environment dump, Docker socket or remote action.' }
};
