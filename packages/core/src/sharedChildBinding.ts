import type { RowSubjectDefinition } from './rowSubjectModel.js';
import { deriveNamedChildSubject, normalizeSharedNestedResourceDefinition, type SharedNestedResourceDefinition } from './sharedChildDefinition.js';
import { normalizeSharedChildIdentity, type SharedChildIdentity } from './sharedChildIdentityProtocol.js';

export const SHARED_CHILD_BINDING_VERSION = 'sodpub-shared-child-identity-binding-1' as const;
export type SharedChildAncestorBinding = { key: string; parentKey?: string; reviewIndex: number; reviewSha256: string;
  definition: RowSubjectDefinition; identity?: SharedChildIdentity };
export type SharedChildIdentityBinding = { schemaVersion: typeof SHARED_CHILD_BINDING_VERSION; childDefinition: RowSubjectDefinition;
  identity?: SharedChildIdentity; ancestors: SharedChildAncestorBinding[]; scope: 'included-source-occurrences'; acrossModelMerging: false };
export type SharedChildAncestorEvidence = { definition: SharedNestedResourceDefinition; reviewIndex: number; reviewSha256: string };
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: string[]) => Object.keys(value).every(key => keys.includes(key));
const key = (value: unknown): value is string => typeof value === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(value);
const digest = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const identical = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
function rootIdentityValid(root: RowSubjectDefinition) {
  const columns = root.columnIndices ?? [root.columnIndex];
  return Number.isSafeInteger(root.columnIndex) && root.columnIndex >= 0 && root.columnIndex < 20000
    && (root.columnIndices === undefined || columns.length >= 2)
    && Array.isArray(columns) && columns.length >= 1 && columns.length <= 4 && columns[0] === root.columnIndex && new Set(columns).size === columns.length
    && columns.every(column => Number.isSafeInteger(column) && column >= 0 && column < 20000) && digest(root.ontologyImportId);
}
function descriptorValid(value: Record<string, unknown>) {
  if (typeof value.classIRI !== 'string' || !value.classIRI || value.classIRI.length > 4096 || /[\u0000-\u0020<>"{}|^`\\]/u.test(value.classIRI)
    || typeof value.iriPrefix !== 'string' || value.iriPrefix.length > 2000 || /[\s\\]/u.test(value.iriPrefix)) return false;
  try {
    new URL(value.classIRI);
    const prefix = new URL(value.iriPrefix);
    return ['http:', 'https:'].includes(prefix.protocol) && !prefix.username && !prefix.password && !prefix.search && !prefix.hash
      && value.iriPrefix.endsWith('/') && prefix.href === value.iriPrefix;
  } catch { return false; }
}

/** Structural retained contract only. Hashes are supplied evidence identities,
 * not verified review contents. API replay must independently compare them with
 * the actual original ancestor decisions and exact primary/source context. */
export function isSharedChildIdentityBinding(value: unknown, root: RowSubjectDefinition, childInput: unknown): value is SharedChildIdentityBinding {
  try {
    if (!object(value) || !exact(value, ['schemaVersion', 'childDefinition', 'identity', 'ancestors', 'scope', 'acrossModelMerging'])
      || value.schemaVersion !== SHARED_CHILD_BINDING_VERSION || value.scope !== 'included-source-occurrences' || value.acrossModelMerging !== false || !rootIdentityValid(root)
      || !Array.isArray(value.ancestors) || value.ancestors.length > 2) return false;
    const child = normalizeSharedNestedResourceDefinition(childInput, 20000);
    if (!identical(child.identity, value.identity) || !identical(deriveNamedChildSubject(root, child), value.childDefinition)) return false;
    const visited = new Set([child.key]), indices = new Set<number>(), hashes = new Set<string>();
    let previousKey: string | undefined;
    for (const ancestor of value.ancestors) {
      if (!object(ancestor) || !exact(ancestor, ['key', 'parentKey', 'reviewIndex', 'reviewSha256', 'definition', 'identity'])
        || !key(ancestor.key) || visited.has(ancestor.key) || ancestor.parentKey !== previousKey
        || !Number.isSafeInteger(ancestor.reviewIndex) || Number(ancestor.reviewIndex) < 1 || Number(ancestor.reviewIndex) > 50 || indices.has(Number(ancestor.reviewIndex))
        || !digest(ancestor.reviewSha256) || hashes.has(ancestor.reviewSha256) || !object(ancestor.definition) || !descriptorValid(ancestor.definition)) return false;
      const identity = ancestor.identity === undefined ? undefined : normalizeSharedChildIdentity(ancestor.identity, 20000);
      if (!identical(identity, ancestor.identity)) return false;
      const expected = deriveNamedChildSubject(root, { classIRI: ancestor.definition.classIRI as string, iriPrefix: ancestor.definition.iriPrefix as string, ...(identity ? { identity } : {}) });
      if (!identical(expected, ancestor.definition)) return false;
      previousKey = ancestor.key; visited.add(ancestor.key); indices.add(Number(ancestor.reviewIndex)); hashes.add(ancestor.reviewSha256);
    }
    return child.parentKey === previousKey && (!!child.identity || value.ancestors.some(ancestor => ancestor.identity !== undefined));
  } catch { return false; }
}

/** Capture root-first identities; review hashes/indices must come from the API's
 * original retained decision objects, never an imported editor draft. */
export function createSharedChildIdentityBinding(root: RowSubjectDefinition, childInput: unknown, ancestorInputs: SharedChildAncestorEvidence[]): SharedChildIdentityBinding {
  if (!Array.isArray(ancestorInputs) || ancestorInputs.length > 2) throw new Error('At most two actual ancestor reviews');
  const child = normalizeSharedNestedResourceDefinition(childInput, 20000);
  const ancestors = ancestorInputs.map(input => {
    const definition = normalizeSharedNestedResourceDefinition(input.definition, 20000);
    return { key: definition.key, ...(definition.parentKey ? { parentKey: definition.parentKey } : {}), reviewIndex: input.reviewIndex, reviewSha256: input.reviewSha256,
      definition: deriveNamedChildSubject(root, definition), ...(definition.identity ? { identity: definition.identity } : {}) };
  });
  const binding: SharedChildIdentityBinding = { schemaVersion: SHARED_CHILD_BINDING_VERSION, childDefinition: deriveNamedChildSubject(root, child),
    ...(child.identity ? { identity: child.identity } : {}), ancestors, scope: 'included-source-occurrences', acrossModelMerging: false };
  if (!isSharedChildIdentityBinding(binding, root, child)) throw new Error('Complete canonical own/ancestor identity evidence required');
  return binding;
}
