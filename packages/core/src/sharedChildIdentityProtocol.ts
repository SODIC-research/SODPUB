/** New explicit policy; absence must continue to mean inherited unique row identity. */
export const SHARED_CHILD_IDENTITY_VERSION = 'sodpub-shared-child-identity-1' as const;
export const SHARED_CHILD_IDENTITY_PLAN_VERSION = 'sodpub-shared-child-identity-plan-1' as const;
export const SHARED_NESTED_RESOURCE_VERSION = 'sodpub-shared-nested-resource-check-1' as const;
export const SHARED_SOURCE_OCCURRENCES_VERSION = 'sodpub-shared-source-occurrences-1' as const;
export const SHARED_SOURCE_ROW_RELATION_VERSION = 'sodpub-shared-source-row-relation-check-1' as const;
export const SHARED_SOURCE_TARGET_RELATION_VERSION = 'sodpub-shared-source-target-relation-check-1' as const;
export const SHARED_CHILD_IDENTITY_LIMITS = Object.freeze({ rows: 100000, entities: 100000, components: 4, assignments: 8,
  selectedCodeUnits: 64 * 1024 * 1024, keyCodeUnits: 16 * 1024 * 1024, identifierCellCodeUnits: 4096, findings: 20, reportBytes: 128 * 1024,
  childAssessmentBytes: 1024 * 1024, relationReportBytes: 512 * 1024, rowExplanationBytes: 64 * 1024, knownForeignEntities: 100000 });
export type SharedChildIdentity = { schemaVersion: typeof SHARED_CHILD_IDENTITY_VERSION; columnIndices: number[]; literalConflict: 'reject' };

export function normalizeSharedChildIdentity(value: unknown, columnCount: number): SharedChildIdentity {
  if (!Number.isSafeInteger(columnCount) || columnCount < 1 || columnCount > 20000 || !value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Explicit shared child identity and bounded source columns required');
  const input = value as Record<string, unknown>;
  if (Object.keys(input).some(key => !['schemaVersion', 'columnIndices', 'literalConflict'].includes(key)) || input.schemaVersion !== SHARED_CHILD_IDENTITY_VERSION || input.literalConflict !== 'reject'
    || !Array.isArray(input.columnIndices) || !input.columnIndices.length || input.columnIndices.length > SHARED_CHILD_IDENTITY_LIMITS.components || new Set(input.columnIndices).size !== input.columnIndices.length
    || !Array.from(input.columnIndices).every(index => Number.isSafeInteger(index) && index >= 0 && index < columnCount)) throw new Error('Choose one to four distinct ordered shared-identity columns with explicit rejection of value conflicts');
  return { schemaVersion: SHARED_CHILD_IDENTITY_VERSION, columnIndices: [...input.columnIndices], literalConflict: 'reject' };
}
