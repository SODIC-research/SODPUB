import { normalizeNestedResourceDefinition, type NestedResourceDefinition } from './nestedResourceDefinition.js';
import { normalizeSharedChildIdentity, type SharedChildIdentity } from './sharedChildIdentityProtocol.js';
import type { RowSubjectDefinition } from './rowSubjectModel.js';

export type SharedNestedResourceDefinition = NestedResourceDefinition & { identity?: SharedChildIdentity };
/** Explicit own/inherited parser for the reviewed API and retained evidence.
 * The ordinary base normalizer and version-1 templates keep their old scope. */
export function normalizeSharedNestedResourceDefinition(value: unknown, columns: number): SharedNestedResourceDefinition {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Explicit shared child model required');
  const { identity, ...ordinary } = value as Record<string, unknown>;
  const base = normalizeNestedResourceDefinition(ordinary, columns);
  return { ...base, ...(identity === undefined ? {} : { identity: normalizeSharedChildIdentity(identity, columns) }) };
}

/** Canonical child identity only: omission inherits unique primary row columns,
 * never the direct parent's own tuple, extra types or conditional class rules.
 * Callers normalize model/identity fields and validate the primary model first. */
export function deriveNamedChildSubject(root: RowSubjectDefinition, child: Pick<SharedNestedResourceDefinition, 'classIRI' | 'iriPrefix' | 'identity'>): RowSubjectDefinition {
  const identity = child.identity;
  // Match the canonical row preview's property order for retained JSON hashes.
  if (identity) return { columnIndex: identity.columnIndices[0], iriPrefix: child.iriPrefix, ontologyImportId: root.ontologyImportId,
    classIRI: child.classIRI, ...(identity.columnIndices.length > 1 ? { columnIndices: [...identity.columnIndices] } : {}) };
  return { columnIndex: root.columnIndex, ...(root.columnIndices ? { columnIndices: [...root.columnIndices] } : {}),
    iriPrefix: child.iriPrefix, ontologyImportId: root.ontologyImportId, classIRI: child.classIRI };
}
