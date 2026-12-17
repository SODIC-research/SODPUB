import type { ParsedCsv } from './csv.js';
import { planSharedChildIdentity } from './sharedChildIdentity.js';
import { SHARED_CHILD_IDENTITY_VERSION, SHARED_SOURCE_OCCURRENCES_VERSION, SHARED_SOURCE_ROW_RELATION_VERSION, SHARED_SOURCE_TARGET_RELATION_VERSION } from './sharedChildIdentityProtocol.js';
import { normalizeTargetCardinality, assessTargetCardinality, type TargetCardinality } from './targetCardinality.js';
import { inspectReferenceCycles, inspectMultiReferenceCycles, type ReferenceEdges, type MultiReferenceEdge } from './referenceCycles.js';
import { decodeReferenceValues, createReferenceValueBudget, REFERENCE_VALUES_VERSION, type ReferenceValueIssue } from './referenceValues.js';
import type { inspectOntology } from './ontologyInspection.js';
import { NAMED_RDFS_LIMITS, ontologyClassMembership, ontologyReasoningObservation, type NamedRdfsContext, type ClassMembershipStatus } from './ontologyHierarchy.js';
import { hasExpressionClassRules, hasNumericClassRules, hasCompoundClassRules, previewRowSubjects, rowSubjectIRIFromRow, rowSubjectClasses, rowSubjectClassesForRow, type RowSubjectDefinition } from './rowSubjectModel.js';

export const ROW_RELATION_VERSION = 'sodpub-row-relation-check-1';
export const COMPOSITE_ROW_RELATION_VERSION = 'sodpub-row-relation-check-2';
export const TARGET_ROW_RELATION_VERSION = 'sodpub-target-row-relation-check-1';
export const MULTI_CLASS_ROW_RELATION_VERSION = 'sodpub-row-relation-check-3';
export const MULTI_CLASS_TARGET_RELATION_VERSION = 'sodpub-target-row-relation-check-2';
export const CONSTRAINED_ROW_RELATION_VERSION = 'sodpub-row-relation-check-4';
export const CONSTRAINED_TARGET_RELATION_VERSION = 'sodpub-target-row-relation-check-3';
export const UNIQUE_TARGET_ROW_RELATION_VERSION = 'sodpub-row-relation-check-5';
export const UNIQUE_TARGET_RELATION_VERSION = 'sodpub-target-row-relation-check-4';
export const CONDITIONAL_ROW_RELATION_VERSION = 'sodpub-row-relation-check-6';
export const COMPOUND_ROW_RELATION_VERSION = 'sodpub-row-relation-check-7';
export const COMPOUND_TARGET_RELATION_VERSION = 'sodpub-target-row-relation-check-6';
export const CONDITIONAL_TARGET_RELATION_VERSION = 'sodpub-target-row-relation-check-5';
export const ACYCLIC_ROW_RELATION_VERSION = 'sodpub-row-relation-check-8';
export const NUMERIC_ROW_RELATION_VERSION = 'sodpub-row-relation-check-9';
export const NUMERIC_TARGET_RELATION_VERSION = 'sodpub-target-row-relation-check-7';
export const COVERAGE_ROW_RELATION_VERSION = 'sodpub-row-relation-check-10';
export const COVERAGE_TARGET_RELATION_VERSION = 'sodpub-target-row-relation-check-8';
export const CARDINALITY_ROW_RELATION_VERSION = 'sodpub-row-relation-check-11';
export const CARDINALITY_TARGET_RELATION_VERSION = 'sodpub-target-row-relation-check-9';
export type ReferencePolicy = { required?: boolean; forbidSelfReferences?: boolean; uniqueTargets?: boolean; acyclic?: boolean; requireAllTargets?: boolean; targetCardinality?: TargetCardinality; referenceValues?: typeof REFERENCE_VALUES_VERSION };
export type ReferenceConstraintFinding = { row: number; reason: 'required-reference-missing' | 'self-reference-forbidden' | 'target-reused'; firstRow?: number; referenceIndex?: number };
/** Disabled rules are omitted so the default retains legacy reports and evidence. */
export function normalizeReferencePolicy(value: unknown): ReferencePolicy | undefined {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.entries(value).some(([key, flag]) => !['required', 'forbidSelfReferences', 'uniqueTargets', 'acyclic', 'requireAllTargets', 'targetCardinality', 'referenceValues'].includes(key) || (key === 'referenceValues' ? flag !== undefined && flag !== REFERENCE_VALUES_VERSION : key !== 'targetCardinality' && typeof flag !== 'boolean'))) throw new Error('Invalid reference policy');
  const input = value as ReferencePolicy;
  const targetCardinality = input.targetCardinality === undefined ? undefined : normalizeTargetCardinality(input.targetCardinality);
  return input.required || input.forbidSelfReferences || input.uniqueTargets || input.acyclic || input.requireAllTargets || targetCardinality || input.referenceValues ? { ...(input.required ? { required: true } : {}), ...(input.forbidSelfReferences ? { forbidSelfReferences: true } : {}), ...(input.uniqueTargets ? { uniqueTargets: true } : {}), ...(input.acyclic ? { acyclic: true } : {}), ...(input.requireAllTargets ? { requireAllTargets: true } : {}), ...(targetCardinality ? { targetCardinality } : {}), ...(input.referenceValues ? { referenceValues: input.referenceValues } : {}) } : undefined;
}
export function isCanonicalReferencePolicy(value: unknown) {
  try { return JSON.stringify(value) === JSON.stringify(normalizeReferencePolicy(value)); } catch { return false; }
}
export const rowRelationMethodVersion = (definition: RowSubjectDefinition, target?: RowSubjectDefinition, policy?: ReferencePolicy) =>
  policy?.referenceValues ? (target ? 'sodpub-target-row-relation-check-11' : 'sodpub-row-relation-check-13')
    : hasExpressionClassRules(definition.conditionalClasses) || hasExpressionClassRules(target?.conditionalClasses) ? (target ? 'sodpub-target-row-relation-check-10' : 'sodpub-row-relation-check-12')
    : policy?.targetCardinality ? (target ? CARDINALITY_TARGET_RELATION_VERSION : CARDINALITY_ROW_RELATION_VERSION)
    : policy?.requireAllTargets ? (target ? COVERAGE_TARGET_RELATION_VERSION : COVERAGE_ROW_RELATION_VERSION)
    : hasNumericClassRules(definition.conditionalClasses) || hasNumericClassRules(target?.conditionalClasses) ? (target ? NUMERIC_TARGET_RELATION_VERSION : NUMERIC_ROW_RELATION_VERSION)
    : policy?.acyclic && !target ? ACYCLIC_ROW_RELATION_VERSION
    : hasCompoundClassRules(definition.conditionalClasses) || hasCompoundClassRules(target?.conditionalClasses) ? (target ? COMPOUND_TARGET_RELATION_VERSION : COMPOUND_ROW_RELATION_VERSION)
    : definition.conditionalClasses || target?.conditionalClasses ? (target ? CONDITIONAL_TARGET_RELATION_VERSION : CONDITIONAL_ROW_RELATION_VERSION)
    : policy?.uniqueTargets ? (target ? UNIQUE_TARGET_RELATION_VERSION : UNIQUE_TARGET_ROW_RELATION_VERSION)
    : policy?.required || policy?.forbidSelfReferences ? (target ? CONSTRAINED_TARGET_RELATION_VERSION : CONSTRAINED_ROW_RELATION_VERSION)
    : target ? (definition.additionalClassIRIs || target.additionalClassIRIs ? MULTI_CLASS_TARGET_RELATION_VERSION : TARGET_ROW_RELATION_VERSION)
    : definition.additionalClassIRIs ? MULTI_CLASS_ROW_RELATION_VERSION : definition.columnIndices ? COMPOSITE_ROW_RELATION_VERSION : ROW_RELATION_VERSION;
export type RowReference = { columnIndex: number; columnIndices?: number[] };
export const rowRelationKey = (reference: RowReference) => JSON.stringify(reference.columnIndices ?? [reference.columnIndex]);
export const rowIdentifierKey = (values: string[], columns: number[]) => JSON.stringify(columns.map(index => values[index]));
export function rowReferenceColumns(csv: ParsedCsv, definition: RowSubjectDefinition, columnIndex: number, columnIndices?: unknown): number[] {
  if (!Number.isInteger(columnIndex) || columnIndex < 0 || columnIndex >= csv.header.length) throw new Error('Invalid reference column');
  const count = definition.columnIndices?.length ?? 1;
  if (columnIndices === undefined && count === 1) return [columnIndex];
  if (!Array.isArray(columnIndices) || columnIndices.length !== count || count < 2 || count > 4
    || columnIndices[0] !== columnIndex || new Set(columnIndices).size !== count
    || columnIndices.some(index => !Number.isInteger(index) || index < 0 || index >= csv.header.length)) throw new Error('Reference columns must match the ordered identifier components');
  return [...columnIndices];
}
type Property = ReturnType<typeof inspectOntology>['properties'][number];
const owl = 'http://www.w3.org/2002/07/owl#';

/** Inspect exact references in the same model or an explicitly supplied target model; no writes or RDF emission. */
export function inspectRowRelation(csv: ParsedCsv, definition: RowSubjectDefinition, columnIndex: number, property: Property, columnIndices?: unknown,
  target?: { csv: ParsedCsv; definition: RowSubjectDefinition }, policy?: unknown, reasoning?: { source?: NamedRdfsContext; target?: NamedRdfsContext }, sourceOccurrencePolicy?: typeof SHARED_SOURCE_OCCURRENCES_VERSION) {
  if (sourceOccurrencePolicy !== undefined && sourceOccurrencePolicy !== SHARED_SOURCE_OCCURRENCES_VERSION) throw new Error('Unsupported source occurrence policy');
  if (sourceOccurrencePolicy && (definition.additionalClassIRIs || definition.conditionalClasses)) throw new Error('Shared source occurrences require one fixed reviewed child class');
  const sourceColumns = definition.columnIndices ?? [definition.columnIndex];
  const sourcePlan = sourceOccurrencePolicy ? planSharedChildIdentity(csv, definition, { identity: { schemaVersion: SHARED_CHILD_IDENTITY_VERSION, columnIndices: sourceColumns, literalConflict: 'reject' },
    classIRI: definition.classIRI, iriPrefix: definition.iriPrefix, assignmentColumnIndices: sourceColumns }, csv.records.map((_, index) => index + 1)) : undefined;
  if (sourcePlan && !sourcePlan.report.identityValid) throw new Error('Valid shared source identities required');
  const referencePolicy = normalizeReferencePolicy(policy);
  if (target && referencePolicy?.acyclic) throw new Error('Acyclic references are supported only within one dataset');
  const targetDefinition = target?.definition ?? definition;
  const references = rowReferenceColumns(csv, targetDefinition, columnIndex, columnIndices);
  const model = previewRowSubjects(sourcePlan?.candidateCsv ?? csv, sourcePlan?.definition ?? definition, reasoning?.source);
  if (!model.valid) throw new Error('A valid row subject model is required');
  const targetModel = target ? previewRowSubjects(target.csv, target.definition, reasoning?.target) : model;
  if (!targetModel.valid) throw new Error('A valid target row subject model is required');
  const declaredObjectProperty = property.types.includes(owl + 'ObjectProperty');
  const conflictingType = property.types.includes(owl + 'DatatypeProperty') || property.types.includes(owl + 'AnnotationProperty');
  const sourceMembership = ontologyClassMembership(rowSubjectClasses(model.definition), property.domains, reasoning?.source);
  const targetMembership = ontologyClassMembership(rowSubjectClasses(targetModel.definition), property.ranges, reasoning?.target ?? (!target ? reasoning?.source : undefined));
  const classProofs = { source: [...sourceMembership.proofs], target: [...targetMembership.proofs] };
  const conditional = !!(model.definition.conditionalClasses || targetModel.definition.conditionalClasses);
  const named = (values: Property['domains']) => values.length > 0 && values.every(v => v.kind === 'NamedNode');
  let domain: ClassMembershipStatus = conditional ? named(property.domains) ? 'direct-match' : 'unproven' : sourceMembership.status;
  let range: ClassMembershipStatus = conditional ? named(property.ranges) ? 'direct-match' : 'unproven' : targetMembership.status;
  const typeFindings: Array<{ row: number; targetRow: number; side: 'source' | 'target'; missingClassIRIs: string[]; referenceIndex?: number }> = [];
  const typeMismatchCounts = { source: 0, target: 0 };
  const identifiers = targetDefinition.columnIndices ?? [targetDefinition.columnIndex];
  const rows = csv.rows.slice(1), targetRows = target?.csv.rows.slice(1) ?? sourcePlan?.candidateCsv.rows.slice(1) ?? rows;
  const originalTargetRow = (row: number) => sourcePlan && !target ? sourcePlan.representativeRows[row - 1] : row;
  const targets = new Map(targetRows.map((values, index) => [rowIdentifierKey(values, identifiers), index + 1]));
  const targetIRIs = target ? new Set(targetRows.map(values => rowSubjectIRIFromRow(targetModel.definition, values))) : null;
  const overlappingSubjects = targetIRIs ? rows.filter(values => targetIRIs.has(rowSubjectIRIFromRow(model.definition, values))).length : 0;
  const counts = { resolved: 0, empty: 0, unresolved: 0, selfReferences: 0 };
  const examples: Array<{ row: number; targetRow: number; sourceIRI: string; targetIRI: string; referenceIndex?: number }> = [];
  const findings: Array<{ row: number; value: string; reason: 'target-not-found' | 'whitespace-or-control' | 'incomplete-reference' | ReferenceValueIssue; referenceIndex?: number }> = [];
  const constraintFindings: ReferenceConstraintFinding[] = [];
  const firstReferences = new Map<string, number>(), reusedTargets = new Set<string>();
  const edges: ReferenceEdges = new Map();
  const multiEdges: MultiReferenceEdge[] = [], referenceBudget = createReferenceValueBudget();
  const referenceLists = referencePolicy?.referenceValues ? { encoding: REFERENCE_VALUES_VERSION, rowsWithReferences: 0, emptyRows: 0, invalidRows: 0, references: 0 } : undefined;
  const referencedTargetRows = new Set<number>();
  const targetReferenceCounts = new Map<string, number>();
  const targetSourceEntities = sourcePlan ? new Map<string, Set<string>>() : undefined;
  const sourceEntityRows = sourcePlan ? new Map<string, number>() : undefined;
  if (sourceEntityRows) rows.forEach((values, index) => { const iri = rowSubjectIRIFromRow(model.definition, values); if (!sourceEntityRows.has(iri)) sourceEntityRows.set(iri, index + 1); });
  const missingSourceEntities = sourceEntityRows ? new Set(sourceEntityRows.keys()) : undefined;
  let repeatedReferences = 0;
  rows.forEach((values, i) => {
    const decoded = decodeReferenceValues(values, references, referencePolicy, referenceBudget);
    if (decoded.issue) {
      referenceLists!.invalidRows++;
      if (findings.length < 20) findings.push({ row: i + 1, value: JSON.stringify(references.map(index => values[index].slice(0, 200))).slice(0, 200), reason: decoded.issue, ...(decoded.referenceIndex ? { referenceIndex: decoded.referenceIndex } : {}) });
      return;
    }
    if (!decoded.tuples.length) {
      counts.empty++;
      if (referenceLists) referenceLists.emptyRows++;
      if (referencePolicy?.required && !sourcePlan && constraintFindings.length < 20) constraintFindings.push({ row: i + 1, reason: 'required-reference-missing' });
      return;
    }
    if (referenceLists) { referenceLists.rowsWithReferences++; referenceLists.references += decoded.tuples.length; }
    if (missingSourceEntities) missingSourceEntities.delete(rowSubjectIRIFromRow(model.definition, values));
    decoded.tuples.forEach((components, ordinal) => {
      const item = referenceLists ? { referenceIndex: ordinal + 1 } : {};
      const value = references.length === 1 ? components[0] : JSON.stringify(components);
      const targetIndex = targets.get(JSON.stringify(components));
      const targetRow = targetIndex === undefined ? undefined : originalTargetRow(targetIndex);
      if (targetRow === undefined) {
        counts.unresolved++;
        if (findings.length < 20) findings.push({ row: i + 1, ...item, value: value.slice(0, 200), reason: components.some(v => v === '') ? 'incomplete-reference'
          : components.some(v => v !== v.trim() || /[\u0000-\u001f\u007f]/u.test(v)) ? 'whitespace-or-control' : 'target-not-found' });
        return;
      }
      counts.resolved++;
      if (referencePolicy?.requireAllTargets) referencedTargetRows.add(targetIndex!);
      const targetValues = targetRows[targetIndex! - 1];
      const sourceIRI = rowSubjectIRIFromRow(model.definition, values), targetIRI = rowSubjectIRIFromRow(targetModel.definition, targetValues);
      let repeatedSource = false;
      if (targetSourceEntities && (referencePolicy?.uniqueTargets || referencePolicy?.targetCardinality)) {
        let sources = targetSourceEntities.get(targetIRI);
        if (!sources) { sources = new Set(); targetSourceEntities.set(targetIRI, sources); }
        repeatedSource = sources.has(sourceIRI); sources.add(sourceIRI);
      }
      if (referencePolicy?.targetCardinality && !repeatedSource) targetReferenceCounts.set(targetIRI, (targetReferenceCounts.get(targetIRI) ?? 0) + 1);
      if (referencePolicy?.acyclic) {
        if (referenceLists || sourcePlan) multiEdges.push({ sourceIRI, targetIRI, row: i + 1, targetRow, ...item });
        else edges.set(sourceIRI, { targetIRI, row: i + 1 });
      }
      if (conditional) {
        const sourceTypes = rowSubjectClassesForRow(model.definition, values), targetTypes = rowSubjectClassesForRow(targetModel.definition, targetValues);
        const sourceCheck = ontologyClassMembership(sourceTypes, property.domains, reasoning?.source);
        const targetCheck = ontologyClassMembership(targetTypes, property.ranges, reasoning?.target ?? (!target ? reasoning?.source : undefined));
        for (const [side, checked] of [['source', sourceCheck], ['target', targetCheck]] as const) for (const proof of checked.proofs) {
          if (classProofs[side].length < NAMED_RDFS_LIMITS.proofs && !classProofs[side].some(entry => entry.declaredClassIRI === proof.declaredClassIRI && entry.requiredClassIRI === proof.requiredClassIRI)) classProofs[side].push(proof);
        }
        const missingSource = sourceCheck.missingClassIRIs, missingTarget = targetCheck.missingClassIRIs;
        if (domain !== 'unproven' && sourceCheck.status === 'hierarchy-match') domain = 'hierarchy-match';
        if (range !== 'unproven' && targetCheck.status === 'hierarchy-match') range = 'hierarchy-match';
        if (missingSource.length) { domain = 'unproven'; typeMismatchCounts.source++; }
        if (missingTarget.length) { range = 'unproven'; typeMismatchCounts.target++; }
        for (const [side, missingClassIRIs] of [['source', missingSource], ['target', missingTarget]] as const) {
          if (missingClassIRIs.length && typeFindings.length < 20) typeFindings.push({ row: i + 1, ...item, targetRow, side, missingClassIRIs });
        }
      }
      if (referencePolicy?.uniqueTargets && !repeatedSource) {
        const firstRow = firstReferences.get(targetIRI);
        if (firstRow !== undefined) {
          reusedTargets.add(targetIRI); repeatedReferences++;
          if (constraintFindings.length < 20) constraintFindings.push({ row: i + 1, ...item, reason: 'target-reused', firstRow });
        } else firstReferences.set(targetIRI, i + 1);
      }
      if (sourceIRI === targetIRI) {
        counts.selfReferences++;
        if (referencePolicy?.forbidSelfReferences && constraintFindings.length < 20) constraintFindings.push({ row: i + 1, ...item, reason: 'self-reference-forbidden' });
      }
      if (examples.length < 5) examples.push({ row: i + 1, targetRow, sourceIRI, targetIRI, ...item });
    });
  });
  if (referencePolicy?.required && missingSourceEntities && sourceEntityRows) for (const iri of missingSourceEntities) {
    if (constraintFindings.length < 20) constraintFindings.push({ row: sourceEntityRows.get(iri)!, reason: 'required-reference-missing' });
  }
  const targetCoverage = referencePolicy?.requireAllTargets ? {
    totalTargets: targetRows.length, referencedTargets: referencedTargetRows.size, unreferencedTargets: targetRows.length - referencedTargetRows.size,
    findings: [] as Array<{ targetRow: number; targetIRI: string }>
  } : undefined;
  if (targetCoverage) for (let i = 0; i < targetRows.length && targetCoverage.findings.length < 20; i++) {
    if (!referencedTargetRows.has(i + 1)) targetCoverage.findings.push({ targetRow: originalTargetRow(i + 1), targetIRI: rowSubjectIRIFromRow(targetModel.definition, targetRows[i]) });
  }
  const cycleReport = referencePolicy?.acyclic ? referenceLists || sourcePlan ? inspectMultiReferenceCycles(multiEdges) : inspectReferenceCycles(edges) : undefined;
  const targetCardinality = referencePolicy?.targetCardinality ? assessTargetCardinality(targetRows.map((values, i) => ({ targetRow: originalTargetRow(i + 1), targetIRI: rowSubjectIRIFromRow(targetModel.definition, values) })), targetReferenceCounts, referencePolicy.targetCardinality) : undefined;
  const reasons: string[] = [];
  if (!declaredObjectProperty || conflictingType) reasons.push('unsupported-property-type');
  if (property.hierarchyBlocked) reasons.push('unassessed-property-hierarchy');
  if (domain === 'unproven') reasons.push('domain-unproven');
  if (range === 'unproven') reasons.push('range-unproven');
  if (counts.unresolved) reasons.push('unresolved-targets');
  if (referenceLists?.invalidRows) reasons.push('invalid-reference-lists');
  if (!counts.resolved && !counts.unresolved && !referenceLists?.invalidRows) reasons.push('no-references');
  if (counts.empty && !referencePolicy?.required) reasons.push('empty-references');
  if (counts.selfReferences && !referencePolicy?.forbidSelfReferences && !referencePolicy?.acyclic) reasons.push('self-references');
  if (overlappingSubjects) reasons.push('overlapping-subjects');
  const violations = { missing: referencePolicy?.required ? missingSourceEntities?.size ?? counts.empty : 0, selfReferences: referencePolicy?.forbidSelfReferences ? counts.selfReferences : 0,
    ...(referencePolicy?.uniqueTargets ? { reusedTargets: reusedTargets.size, repeatedReferences } : {}),
    ...(targetCoverage ? { unreferencedTargets: targetCoverage.unreferencedTargets } : {}),
    ...(targetCardinality ? { targetsBelowMinimum: targetCardinality.belowMinimum, targetsAboveMaximum: targetCardinality.aboveMaximum } : {}),
    ...(cycleReport ? { cycles: cycleReport.cycles, cyclicReferences: cycleReport.cyclicReferences } : {}) };
  if (violations.missing) reasons.push('required-reference-missing');
  if (violations.selfReferences) reasons.push('self-reference-forbidden');
  if (repeatedReferences) reasons.push('target-reused');
  if (cycleReport?.cycles) reasons.push('reference-cycle');
  if (targetCoverage?.unreferencedTargets) reasons.push('unreferenced-targets');
  if (targetCardinality?.belowMinimum) reasons.push('targets-below-minimum');
  if (targetCardinality?.aboveMaximum) reasons.push('targets-above-maximum');
  const status = counts.unresolved ? 'unresolved-targets' as const : referenceLists?.invalidRows || violations.missing || violations.selfReferences || repeatedReferences || cycleReport?.cycles || targetCoverage?.unreferencedTargets || targetCardinality?.belowMinimum || targetCardinality?.aboveMaximum ? 'constraint-violations' as const : declaredObjectProperty && !conflictingType && !property.hierarchyBlocked && domain !== 'unproven' && range !== 'unproven' && counts.resolved > 0 && !overlappingSubjects
    ? 'compatible-within-scope' as const : 'needs-modeling' as const;
  return { methodVersion: sourcePlan ? target ? SHARED_SOURCE_TARGET_RELATION_VERSION : SHARED_SOURCE_ROW_RELATION_VERSION : rowRelationMethodVersion(model.definition, target ? targetModel.definition : undefined, referencePolicy), status, columnIndex, columnName: csv.header[columnIndex], identifierColumnIndex: targetDefinition.columnIndex,
    ...(sourcePlan ? { sourceOccurrenceScope: { schemaVersion: SHARED_SOURCE_OCCURRENCES_VERSION, sourceOccurrences: rows.length, sourceEntities: model.uniqueSubjects, targetEntities: targetRows.length,
      requiredUnit: 'source-entities' as const, targetUsageUnit: 'distinct-source-entities' as const, referenceCountUnit: 'occurrence-references' as const, emptyCountUnit: 'source-occurrences' as const } } : {}),
    ...(referenceLists ? { referenceLists } : {}),
    ...(reasoning?.source || reasoning?.target ? { ontologyReasoning: { source: ontologyReasoningObservation(reasoning.source), target: ontologyReasoningObservation(reasoning.target ?? (!target ? reasoning.source : undefined)) },
      classProofs } : {}),
    ...(targetCoverage ? { targetCoverage } : {}),
    ...(targetCardinality ? { targetCardinality } : {}),
    ...(conditional ? { typeFindings, typeMismatchCounts } : {}),
    ...(cycleReport ? { cycleFindings: cycleReport.findings } : {}),
    ...(referencePolicy ? { referencePolicy, constraintViolations: violations, constraintFindings } : {}),
    ...(definition.additionalClassIRIs || targetDefinition.additionalClassIRIs ? { classIRIs: rowSubjectClasses(model.definition), targetClassIRIs: rowSubjectClasses(targetModel.definition) } : {}),
    ...(references.length > 1 ? { columnIndices: references, identifierColumnIndices: identifiers } : {}),
    ...(target ? { targetClassIRI: targetDefinition.classIRI, targetRowCount: targetRows.length, overlappingSubjects } : {}),
    classIRI: definition.classIRI, propertyIRI: property.iri, domain, range, domains: property.domains, ranges: property.ranges,
    rowCount: rows.length, counts, examples, findings, reasons, assignmentsApplied: false as const, rdfGenerated: false as const };
}
