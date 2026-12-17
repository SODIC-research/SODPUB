import { createNamedEquivalenceContext, type NamedEquivalenceContext } from './ontologyEquivalence.js';
import { NAMED_RDFS_LIMITS, ontologyClassMembership, type ClassMembershipProof, type NamedRdfsContext } from './ontologyHierarchy.js';
import type { OntologyBundleManifest } from './ontologyBundleProtocol.js';

export const NAMED_DISJOINTNESS_VERSION = 'sodpub-named-disjointness-1' as const;
export type NamedDisjointnessContext = Omit<NamedEquivalenceContext, 'methodVersion' | 'semantics'> & {
  methodVersion: typeof NAMED_DISJOINTNESS_VERSION;
  disjointness: { classAxioms: [string, string][]; unsupportedClassDeclarations: number };
  semantics: { scope: 'one-retained-local-source'; owlInference: 'named-equivalence-and-class-disjointness-only'; externalImports: false; emittedTypes: 'reviewed-only' };
};
export type NamedClassConflictProof = { axiom: [string, string]; predicateIRI: 'http://www.w3.org/2002/07/owl#disjointWith'; left: ClassMembershipProof; right: ClassMembershipProof; sourceImportIds?: string[] };
export type NamedClassAssignmentReport = {
  methodVersion: typeof NAMED_DISJOINTNESS_VERSION; sourceSha256: string; scope: 'named-local-class-disjointness-only';
  rowCount: number; conflictingRows: number; unsupportedClassDeclarations: number;
  assessments: Array<{ classIRIs: string[]; rows: number; conflictCount: number; proofs: NamedClassConflictProof[]; proofsTruncated: boolean }>;
  findings: Array<{ row: number; classSet: number }>; findingsTruncated: boolean;
  sourceBundle?: OntologyBundleManifest;
};

/** A separate opt-in policy. Disjoint pairs constrain membership; they are never positive reachability edges. */
export function createNamedDisjointnessContext(...input: [...Parameters<typeof createNamedEquivalenceContext>, [string, string][], number]): NamedDisjointnessContext {
  const [source, classes, properties, unsupportedClasses, unsupportedProperties, equivalentClasses, equivalentProperties, unsupportedEquivalences, disjoint, unsupportedClassDeclarations] = input;
  const base = createNamedEquivalenceContext(source, classes, properties, unsupportedClasses, unsupportedProperties, equivalentClasses, equivalentProperties, unsupportedEquivalences);
  const classAxioms = [...new Map(disjoint.map(pair => [JSON.stringify(pair), pair])).values()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);
  const nodes = new Set([...base.classEdges.flat(), ...base.equivalences.classAxioms.flat(), ...classAxioms.flat()]);
  if (classAxioms.length > NAMED_RDFS_LIMITS.edges || nodes.size > NAMED_RDFS_LIMITS.classNodes) throw new Error('Named disjointness exceeds class-node or axiom bounds');
  return { ...base, methodVersion: NAMED_DISJOINTNESS_VERSION, disjointness: { classAxioms, unsupportedClassDeclarations },
    semantics: { scope: 'one-retained-local-source', owlInference: 'named-equivalence-and-class-disjointness-only', externalImports: false, emittedTypes: 'reviewed-only' } };
}

/** Complete row counts; bounded illustrative proofs. Absence of a found conflict is not full consistency. */
export function inspectNamedClassAssignments(rows: Iterable<{ row: number; classIRIs: string[] }>, context?: NamedRdfsContext): NamedClassAssignmentReport | undefined {
  if (!context || !('disjointness' in context)) return undefined;
  const report: NamedClassAssignmentReport = { methodVersion: NAMED_DISJOINTNESS_VERSION, sourceSha256: context.sourceSha256,
    scope: 'named-local-class-disjointness-only', rowCount: 0, conflictingRows: 0, unsupportedClassDeclarations: context.disjointness.unsupportedClassDeclarations,
    assessments: [], findings: [], findingsTruncated: false,
    ...(context.sourceBundle ? { sourceBundle: context.sourceBundle.manifest } : {}) };
  const sets = new Map<string, number>(); let proofBytes = 0, proofBudgetClosed = false;
  for (const entry of rows) {
    const classIRIs = [...new Set(entry.classIRIs)].sort(), key = JSON.stringify(classIRIs);
    if (!classIRIs.length || classIRIs.length > 4 || !Number.isSafeInteger(entry.row) || entry.row < 1) throw new Error('Invalid named class-assignment input');
    let index = sets.get(key);
    if (index === undefined) {
      if (sets.size >= 16) throw new Error('Named class-assignment sets exceed the four-class bound');
      index = report.assessments.length; sets.set(key, index);
      const assessment: NamedClassAssignmentReport['assessments'][number] = { classIRIs, rows: 0, conflictCount: 0, proofs: [], proofsTruncated: false };
      const seen = new Set<string>();
      for (const axiom of context.disjointness.classAxioms) {
        // Reverse declarations denote the same constraint, but the retained explanation uses an actual source axiom.
        const pairKey = JSON.stringify([...axiom].sort()); if (seen.has(pairKey)) continue; seen.add(pairKey);
        const retainProof = !proofBudgetClosed && assessment.proofs.length < 4;
        const left = ontologyClassMembership(classIRIs, [{ kind: 'NamedNode', value: axiom[0] }], context, retainProof);
        if (left.status === 'unproven') continue;
        const right = ontologyClassMembership(classIRIs, [{ kind: 'NamedNode', value: axiom[1] }], context, retainProof);
        if (right.status === 'unproven') continue;
        assessment.conflictCount++;
        if (!retainProof) { assessment.proofsTruncated = true; continue; }
        if (!left.proofs[0] || !right.proofs[0]) throw new Error('Missing named disjointness membership proof');
        const proof: NamedClassConflictProof = { axiom: [...axiom], predicateIRI: 'http://www.w3.org/2002/07/owl#disjointWith', left: left.proofs[0], right: right.proofs[0] };
        if (context.sourceBundle) {
          const origin = context.sourceBundle.origins.find(item => item.subjectIRI === axiom[0] && item.predicateIRI === proof.predicateIRI && item.objectIRI === axiom[1]);
          if (!origin?.sourceImportIds.length) throw new Error('Missing original bundle disjointness provenance');
          proof.sourceImportIds = [...origin.sourceImportIds];
        }
        const bytes = Buffer.byteLength(JSON.stringify(proof));
        if (proofBytes + bytes <= 256 * 1024) { assessment.proofs.push(proof); proofBytes += bytes; }
        else { proofBudgetClosed = true; assessment.proofsTruncated = true; }
      }
      report.assessments.push(assessment);
    }
    const assessment = report.assessments[index]; assessment.rows++; report.rowCount++;
    if (assessment.conflictCount) {
      report.conflictingRows++;
      if (report.findings.length < 20) report.findings.push({ row: entry.row, classSet: index }); else report.findingsTruncated = true;
    }
  }
  if (Buffer.byteLength(JSON.stringify(report)) > 512 * 1024) throw new Error('Named class-assignment report exceeds 512 KiB');
  return report;
}
