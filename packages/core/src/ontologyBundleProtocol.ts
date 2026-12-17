import type { OntologyHierarchyMode } from './ontologyHierarchy.js';

export const ONTOLOGY_BUNDLE_VERSION = 'sodpub-ontology-bundle-1' as const;
export const ONTOLOGY_BUNDLE_BASE = 'https://sodpub.invalid/ontology-bundle/';
export const ONTOLOGY_BUNDLE_LIMITS = { sources: 4, sourceRecordBytes: 2 * 1024 * 1024, totalSourceRecordBytes: 2 * 1024 * 1024,
  recordBytes: 4 * 1024 * 1024, sourceTurtleBytes: 256 * 1024, derivedTurtleBytes: 1024 * 1024, statements: 10000, inspectionBytes: 1024 * 1024, imports: 20 } as const;
export type OntologySourcePin = { importId: string; recordSha256: string };
export type RetainedOntologySource = OntologySourcePin & { recordBase64: string };
export type OntologyBundleManifest = {
  methodVersion: typeof ONTOLOGY_BUNDLE_VERSION; sourceSetSha256: string; derivedSha256: string;
  hierarchyMode: OntologyHierarchyMode; policyVersion: string; parsedStatements: number; distinctStatements: number; duplicateStatements: number;
  namedOriginsSha256: string; blankNodePolicy: 'separate-per-original-source'; externalImports: false;
  sources: Array<OntologySourcePin & { sourceSha256: string; baseIRI: string; hierarchyMode: OntologyHierarchyMode; sourceName: string | null; parsedStatements: number; blankNodes: number }>;
};
export type OntologyNamedOrigin = { subjectIRI: string; predicateIRI: string; objectIRI: string; sourceImportIds: string[] };
export type OntologyBundleContext = { manifest: OntologyBundleManifest; origins: OntologyNamedOrigin[] };

/** Public shape/bounds only; original bytes and derivation are checked by the retained-record reader. */
export function isOntologyBundleManifest(value: unknown): value is OntologyBundleManifest {
  const object = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
  const sha = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
  const count = (v: unknown, max = 10000) => Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= max;
  const modes = ['direct', 'named-rdfs', 'named-equivalence', 'named-disjointness'];
  if (!object(value) || value.methodVersion !== ONTOLOGY_BUNDLE_VERSION || ![value.sourceSetSha256, value.derivedSha256, value.namedOriginsSha256].every(sha)
    || !modes.includes(value.hierarchyMode) || typeof value.policyVersion !== 'string' || value.policyVersion.length > 100
    || ![value.parsedStatements, value.distinctStatements, value.duplicateStatements].every(n => count(n))
    || value.parsedStatements !== value.distinctStatements + value.duplicateStatements || value.blankNodePolicy !== 'separate-per-original-source' || value.externalImports !== false
    || !Array.isArray(value.sources) || value.sources.length < 2 || value.sources.length > ONTOLOGY_BUNDLE_LIMITS.sources) return false;
  let previous = '', statements = 0; const identities = new Set<string>();
  for (const source of value.sources) {
    if (!object(source) || ![source.importId, source.recordSha256, source.sourceSha256].every(sha) || source.importId <= previous
      || typeof source.baseIRI !== 'string' || source.baseIRI.length > 2000 || !modes.includes(source.hierarchyMode)
      || !(source.sourceName === null || typeof source.sourceName === 'string' && source.sourceName.length <= 200)
      || !count(source.parsedStatements) || !count(source.blankNodes, 20000)) return false;
    const identity = JSON.stringify([source.sourceSha256, source.baseIRI]); if (identities.has(identity)) return false;
    identities.add(identity); previous = source.importId; statements += source.parsedStatements;
  }
  return statements === value.parsedStatements;
}
