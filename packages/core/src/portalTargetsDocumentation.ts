import { PORTAL_TARGETS_VERSION as version, PORTAL_TARGET_LIMITS as limits } from './portalTargets.js';
const sha = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const profileId = { type: 'string', pattern: '^[a-z][a-z0-9-]{0,79}$' };
const timestamp = { type: 'string', format: 'date-time' };
const text = (maxLength: number) => ({ type: 'string', minLength: 1, maxLength });
const object = (properties: Record<string, unknown>) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const nullable = (schema: Record<string, unknown>) => ({ oneOf: [{ type: 'null' }, schema] });
const ref = (name: string) => ({ $ref: '#/components/schemas/' + name });
export const portalTargetSchemas = {
  PortalTargetBinding: { ...object({ profileId, configurationSha256: sha, selectionRevision: sha, label: text(200) }),
    description: 'Explicit job choice bound to exact nonsecret configuration and complete selection/history revision. Included in selected publisher previews/receipts and status observations. Missing/changed named profiles fail closed; no fallback to another target. Credentials remain runtime inputs, not part of a response or retained secret hash.' },
  PortalChoice: object({ profileId, configurationSha256: sha }),
  PortalProfile: { ...object({ id: profileId, label: text(200), kind: { enum: ['ckan', 'piveau'] }, target: { type: ['string', 'null'], maxLength: 2000 },
    ownerOrg: { type: ['string', 'null'], maxLength: 200 }, catalogue: { type: ['string', 'null'], maxLength: 128 },
    licenseMappings: { type: 'array', maxItems: limits.licenseMappings, items: object({ uri: { ...text(2000), format: 'uri' }, id: text(200) }) },
    downloadOrigins: { type: 'array', maxItems: limits.origins, uniqueItems: true, items: { ...text(2000), format: 'uri' } }, credentialReferenceSha256: sha,
    keyConfigured: { type: 'boolean' }, complete: { type: 'boolean' }, configurationSha256: sha, source: { enum: ['environment', 'operator-file'] } }),
    description: 'Public nonsecret configuration only. complete/keyConfigured describe structural configuration/present credential, never live authorization or availability. configurationSha256 hashes the shared projection excluding only itself; credentialReferenceSha256 hashes the environment variable name, never its value. Legacy environment defaults remain explicit; named definitions are operator-owned file inputs only.' },
  PortalTargetChangeSummary: object({ changeId: { type: 'string', format: 'uuid' }, at: timestamp, kind: { enum: ['ckan', 'piveau'] }, profileId,
    configurationSha256: sha, label: text(200), target: { type: ['string', 'null'], maxLength: 2000 }, actor: text(200), rationale: text(2000), requestSha256: sha }),
  PortalTargetsObservation: { ...object({ schemaVersion: { const: version }, jobId: { type: 'string', format: 'uuid' }, observedAt: timestamp, revision: sha,
    catalogRevision: sha, profiles: { type: 'array', minItems: 2, maxItems: limits.profiles + 2, items: ref('PortalProfile') }, selectionRevision: sha,
    choices: object({ ckan: nullable(ref('PortalChoice')), piveau: nullable(ref('PortalChoice')) }), changes: { type: 'integer', minimum: 0, maximum: limits.changes },
    recent: { type: 'array', maxItems: limits.visibleChanges, items: ref('PortalTargetChangeSummary') },
    result: nullable(object({ changeId: { type: 'string', format: 'uuid' }, requestSha256: sha, reused: { type: 'boolean' }, auditRecorded: { type: ['boolean', 'null'] } })),
    scope: object({ portalRequests: { const: false }, credentialsIncluded: { const: false }, metadataEdited: { const: false }, approvalsGranted: { const: false }, monitoring: { const: 'default-environment-only' } })
  }), description: 'Manual completed-job target/configuration observation, at most 256 KiB, Data Steward/Admin. GET writes nothing and contacts no portal. Null choices keep legacy environment behavior without an implicit named-profile switch. POST records one explicit exact configuration choice with retained ID/actor/rationale/personal identity and original nonsecret profile snapshot; it never publishes, edits metadata or grants approval. Atomic state/history replacement, complete checked replay of up to 50 entries/1 MiB, same-ID/intent reconciliation without restoring an old choice, current catalog/state/configuration pins and pending/unknown-publication barriers. Separate post-commit audit false/null never causes repeated selection. Five recent summaries are returned; complete original snapshots remain in the private working selection file. Browser validates job/shape and report/catalog/every-profile SHA; revision excludes top observedAt/revision and is not a mutation token. catalogRevision binds public profiles, selectionRevision the complete retained state/history. Default service monitors remain scoped to environment defaults; named profile availability is not inferred.' }
};
export function portalTargetChangeRequest() {
  return { required: true, content: { 'application/json': { schema: { ...object({ changeId: { type: 'string', format: 'uuid' }, expectedRevision: sha, catalogRevision: sha,
    kind: { enum: ['ckan', 'piveau'] }, profileId, configurationSha256: sha, actor: text(200), rationale: text(2000), confirmed: { const: true } }),
    description: 'Retain the exact lowercase UUID-v4 intent before POST. expectedRevision is selectionRevision from GET; catalogRevision and selected configurationSha256 must also match. New requests need a complete profile of the same kind. Identical ID/intent returns original acceptance observation plus current selection and never restores an earlier target; changed intent conflicts. If not previously saved and original comparisons still match, explicit same-ID POST can perform the first save. No automatic retry. Personal mode requires the current principal actor. Pending work/dependencies or unresolved publication effects for this portal block a new selection; old receipt reconciliation does not repeat it.' } } } };
}
