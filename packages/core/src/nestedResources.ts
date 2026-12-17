import { DataFactory } from 'n3';
import { RDF_LANG_STRING, literalLanguageStatus } from './literalLanguage.js';
import type { ParsedCsv } from './csv.js';
import type { inspectOntology } from './ontologyInspection.js';
import { ontologyClassMembership, ontologyReasoningObservation } from './ontologyHierarchy.js';
import { checkOntologyProperty, checkOntologyLiteral } from './ontologyApplicability.js';
import { previewRowSubjects, rowSubjectClassesForRow, rowSubjectIRIFromRow, type RowSubjectDefinition } from './rowSubjectModel.js';
import { normalizeNestedResourceDefinition, nestedResourceMethodVersion, nestedResourcePresent, type NestedResourceDefinition } from './nestedResourceDefinition.js';
import { inspectNestedPresenceConditions, isExpressionNestedPresence, nestedPresenceConditionMatches } from './nestedPresence.js';
import { nestedPresenceExpressionResults, type NestedExpressionResult } from './nestedPresenceExpression.js';
import { nestedResourceAncestors } from './nestedResourceHierarchy.js';
import { planSharedChildIdentity } from './sharedChildIdentity.js';
import { SHARED_NESTED_RESOURCE_VERSION, type SharedChildIdentity } from './sharedChildIdentityProtocol.js';

type Ontology = ReturnType<typeof inspectOntology>;
const xsd = 'http://www.w3.org/2001/XMLSchema#';
export type NestedResourceInput = { definition: NestedResourceDefinition; ontology: Ontology };
/** Internal identity-aware assessment primitive; ordinary public child definitions remain unchanged. */
export function inspectNestedResourceModel(csv: ParsedCsv, parentDefinition: RowSubjectDefinition, ontology: Ontology, input: unknown, ancestors: NestedResourceDefinition[], actualParentInput?: RowSubjectDefinition,
  identityContext?: { identity?: SharedChildIdentity; ancestorDefinitions: RowSubjectDefinition[] }) {
  const definition = normalizeNestedResourceDefinition(input, csv.header.length), parent = previewRowSubjects(csv, parentDefinition, ontology.hierarchy);
  if (!parent.valid) throw new Error('A valid parent row model is required');
  const actualParent = actualParentInput ?? parent.definition;
  const ancestorsPresent = (row: string[]) => ancestors.every(entry => nestedResourcePresent(entry, row));
  const present = (row: string[]) => ancestorsPresent(row) && nestedResourcePresent(definition, row);
  if (!ontology.classes.some(entry => entry.iri === definition.classIRI)) throw new Error('Choose a named child class from the parent model ontology');
  if (!identityContext?.identity && csv.records.length * (2 + definition.assignments.length) > 100000) throw new Error('Nested model exceeds 100000 potential statements');
  const inheritedDefinition: RowSubjectDefinition = { columnIndex: parent.definition.columnIndex,
    ...(parent.definition.columnIndices ? { columnIndices: parent.definition.columnIndices } : {}),
    iriPrefix: definition.iriPrefix, ontologyImportId: parent.definition.ontologyImportId, classIRI: definition.classIRI };
  // Assess only rows that actually create children; translate every finding back
  // to the original data-row number before returning or retaining evidence.
  const rowNumbers = csv.rows.slice(1).flatMap((row, index) => present(row) ? [index + 1] : []);
  if (identityContext && identityContext.ancestorDefinitions.length !== ancestors.length) throw new Error('Complete actual ancestor identities required');
  const sharedPlan = identityContext?.identity ? planSharedChildIdentity(csv, parent.definition, { identity: identityContext.identity, classIRI: definition.classIRI,
    iriPrefix: definition.iriPrefix, assignmentColumnIndices: definition.assignments.map(entry => entry.columnIndex) }, rowNumbers) : undefined;
  if (sharedPlan && rowNumbers.length + sharedPlan.report.candidateEntities * (1 + definition.assignments.length) > 100000) throw new Error('Shared nested model exceeds 100000 potential statements');
  const childDefinition = sharedPlan?.definition ?? inheritedDefinition;
  const selectedCsv: ParsedCsv = definition.presence || ancestors.length ? { ...csv, raw: '', rows: [csv.rows[0], ...rowNumbers.map(row => csv.rows[row])], records: rowNumbers.map(row => csv.records[row - 1]) } : csv;
  const conditionReport = inspectNestedPresenceConditions(definition.presence, csv.rows.slice(1));
  const assessedRowNumbers = sharedPlan?.representativeRows ?? rowNumbers;
  const sourceRows = <T extends { row: number; firstRow?: number }>(entries: T[]): T[] => entries.map(entry => ({ ...entry, row: assessedRowNumbers[entry.row - 1], ...(entry.firstRow === undefined ? {} : { firstRow: assessedRowNumbers[entry.firstRow - 1] }) }));
  const childIdentity = sharedPlan?.entityPreview ?? previewRowSubjects(selectedCsv, childDefinition);
  const child = ontology.hierarchy && 'disjointness' in ontology.hierarchy ? previewRowSubjects(sharedPlan?.candidateCsv ?? selectedCsv, childDefinition, ontology.hierarchy) : childIdentity;
  let excludedRowsWithValues = 0, excludedNonemptyValues = 0;
  const excludedExamples: { row: number; nonemptyColumnIndices: number[]; conditionResults?: { conditionIndex: number; matched: boolean; expressionPath?: number[] }[]; expressionResults?: NestedExpressionResult[]; missingAncestorKeys?: string[] }[] = [], excludedValueFindings: typeof excludedExamples = [];
  if (definition.presence || ancestors.length) csv.rows.slice(1).forEach((row, index) => {
    if (present(row)) return;
    const nonemptyColumnIndices = definition.assignments.filter(entry => row[entry.columnIndex] !== '').map(entry => entry.columnIndex);
    const finding = { row: index + 1, nonemptyColumnIndices,
      ...(ancestors.length ? { missingAncestorKeys: ancestors.filter((_, i) => !ancestors.slice(0, i + 1).every(entry => nestedResourcePresent(entry, row))).map(entry => entry.key) } : {}),
      ...(conditionReport ? { conditionResults: conditionReport.conditions.map((condition, conditionIndex) => ({ conditionIndex, matched: nestedPresenceConditionMatches(condition, row), ...(condition.expressionPath ? { expressionPath: condition.expressionPath } : {}) })) } : {}),
      ...(isExpressionNestedPresence(definition.presence) ? { expressionResults: nestedPresenceExpressionResults(definition.presence.expression, row) } : {}) };
    if (excludedExamples.length < 20) excludedExamples.push(finding);
    if (nonemptyColumnIndices.length) {
      excludedRowsWithValues++; excludedNonemptyValues += nonemptyColumnIndices.length;
      if (excludedValueFindings.length < 20) excludedValueFindings.push(finding);
    }
  });
  const link = ontology.properties.find(entry => entry.iri === definition.propertyIRI);
  if (!link || !link.types.includes('http://www.w3.org/2002/07/owl#ObjectProperty') || link.types.some(type => ['http://www.w3.org/2002/07/owl#AnnotationProperty', 'http://www.w3.org/2002/07/owl#DatatypeProperty'].includes(type))) throw new Error('Choose an explicitly declared unambiguous object property for the parent-child link');
  const domainDeclared = link.domains.length > 0 && link.domains.every(entry => entry.kind === 'NamedNode');
  const rangeMembership = ontologyClassMembership([definition.classIRI], link.ranges, ontology.hierarchy);
  const rangeProven = !link.hierarchyBlocked && rangeMembership.status !== 'unproven';
  const domainFindings: { row: number; missingClassIRIs: string[] }[] = [];
  const iriCollisions: { row: number; childIRI: string }[] = [];
  const parentIRIs = new Set(csv.rows.slice(1).map(row => rowSubjectIRIFromRow(parent.definition, row)));
  for (let index = 0; index < ancestors.length; index++) {
    const ancestorDefinition = identityContext?.ancestorDefinitions[index] ?? { ...child.definition, classIRI: ancestors[index].classIRI, iriPrefix: ancestors[index].iriPrefix };
    for (const row of csv.rows.slice(1)) if (ancestors.slice(0, index + 1).every(entry => nestedResourcePresent(entry, row))) parentIRIs.add(rowSubjectIRIFromRow(ancestorDefinition, row));
  }
  let domainMismatchRows = 0, overlappingSubjects = 0;
  csv.rows.slice(1).forEach((row, index) => {
    if (!present(row)) return;
    const types = rowSubjectClassesForRow(actualParent, row);
    const missingClassIRIs = ontologyClassMembership(types, link.domains, ontology.hierarchy).missingClassIRIs;
    if (missingClassIRIs.length) { domainMismatchRows++; if (domainFindings.length < 20) domainFindings.push({ row: index + 1, missingClassIRIs }); }
    const childIRI = rowSubjectIRIFromRow(child.definition, row);
    if (parentIRIs.has(childIRI)) { overlappingSubjects++; if (iriCollisions.length < 20) iriCollisions.push({ row: index + 1, childIRI }); }
  });
  const literals = definition.assignments.map(entry => {
    const property = ontology.properties.find(property => property.iri === entry.propertyIRI);
    if (!property) throw new Error('Choose nested literal properties from the parent model ontology');
    const result = checkOntologyProperty(sharedPlan?.candidateCsv ?? selectedCsv, entry.columnIndex, definition.classIRI, property, undefined, undefined, entry.valuePolicy, ontology.hierarchy, entry.language);
    return { ...result, findings: sourceRows(result.findings),
      ...(result.classCheck ? { classCheck: { ...result.classCheck, findings: sourceRows(result.classCheck.findings) } } : {}),
      ...(result.constraints ? { constraints: { ...result.constraints, findings: sourceRows(result.constraints.findings) } } : {}) };
  });
  const status = literals.some(entry => entry.status === 'invalid-values') || (conditionReport?.numericInvalidRows ?? 0) > 0 ? 'invalid-values' as const
    : child.valid && (!sharedPlan || sharedPlan.report.valuesConsistent) && domainDeclared && !domainMismatchRows && rangeProven && !overlappingSubjects && !excludedRowsWithValues && literals.every(entry => entry.status === 'compatible-within-scope') ? 'compatible-within-scope' as const : 'needs-modeling' as const;
  return { methodVersion: identityContext ? SHARED_NESTED_RESOURCE_VERSION : nestedResourceMethodVersion(definition), definition, childDefinition, status, rowCount: csv.records.length,
    ...(sharedPlan ? { sharedIdentity: sharedPlan.report, literalAssessmentUnit: 'candidate-entities' as const } : {}),
    ...(ontology.hierarchy ? { ontologyReasoning: ontologyReasoningObservation(ontology.hierarchy), rangeProofs: rangeMembership.proofs } : {}),
    ...(ancestors.length ? { hierarchy: { depth: ancestors.length + 1, parentDefinition: actualParent,
      ancestors: ancestors.map(entry => ({ key: entry.key, classIRI: entry.classIRI, iriPrefix: entry.iriPrefix, ...(entry.parentKey ? { parentKey: entry.parentKey } : {}) })),
      ancestorAbsentRows: csv.rows.slice(1).filter(row => !ancestorsPresent(row)).length } } : {}),
    ...(definition.presence || ancestors.length ? { presenceReport: { includedRows: rowNumbers.length, excludedRows: csv.records.length - rowNumbers.length, excludedRowsWithValues, excludedNonemptyValues, excludedExamples, excludedValueFindings,
      ...(conditionReport ? { conditionReport } : {}) } } : {}),
    childIdentityValid: childIdentity.valid, childIdentityCounts: childIdentity.counts, childIdentityIssues: sourceRows(childIdentity.issues),
    ...(child.classCheck ? { childClassCheck: { ...child.classCheck, findings: sourceRows(child.classCheck.findings) } } : {}),
    linkDomainProven: domainDeclared && domainMismatchRows === 0, linkRangeProven: rangeProven, domainMismatchRows, domainFindings,
    overlappingSubjects, iriCollisions, literals, examples: sourceRows(child.examples).map(example => ({ ...example, parentIRI: rowSubjectIRIFromRow(actualParent, csv.rows[example.row]) })),
    scope: sharedPlan ? 'shared-named-child-over-included-source-occurrences' as const : ancestors.length ? 'one-named-descendant-per-present-parent-row' as const : definition.presence ? 'one-named-child-per-present-source-row' as const : 'one-named-child-per-source-row' as const };
}
export function inspectNestedResource(csv: ParsedCsv, parent: RowSubjectDefinition, ontology: Ontology, input: unknown, models: NestedResourceInput[] = []) {
  const definition = normalizeNestedResourceDefinition(input, csv.header.length);
  const ancestors = nestedResourceAncestors(definition, models.map(entry => entry.definition), csv.header.length);
  let actualParent: RowSubjectDefinition | undefined;
  ancestors.forEach((ancestor, index) => {
    const source = models.find(entry => entry.definition.key === ancestor.key)!;
    if (source.ontology.sourceSha256 !== ontology.sourceSha256 || source.ontology.baseIRI !== ontology.baseIRI || source.ontology.hierarchy?.methodVersion !== ontology.hierarchy?.methodVersion) throw new Error('Nested hierarchy must use the same retained ontology and reasoning policy');
    const checked = inspectNestedResourceModel(csv, parent, source.ontology, ancestor, ancestors.slice(0, index), actualParent);
    if (checked.status !== 'compatible-within-scope') throw new Error('Nested ancestor no longer passes its checked scope: ' + ancestor.key);
    actualParent = checked.childDefinition;
  });
  return inspectNestedResourceModel(csv, parent, ontology, definition, ancestors, actualParent);
}
export function materializeNestedResource(csv: ParsedCsv, parent: RowSubjectDefinition, input: NestedResourceInput, models: NestedResourceInput[] = []) {
  const assessment = inspectNestedResource(csv, parent, input.ontology, input.definition, models);
  if (assessment.status !== 'compatible-within-scope') throw new Error('Nested resource model no longer passes its checked scope');
  const ancestors = nestedResourceAncestors(assessment.definition, models.map(entry => entry.definition), csv.header.length);
  const named = DataFactory.namedNode, quads = [], edges = [];
  let emittedValues = 0, omittedEmptyValues = 0;
  for (const [index, row] of csv.rows.slice(1).entries()) {
    if (!nestedResourcePresent(assessment.definition, row) || !ancestors.every(entry => nestedResourcePresent(entry, row))) continue;
    const sourceIRI = rowSubjectIRIFromRow(assessment.hierarchy?.parentDefinition ?? parent, row), childIRI = rowSubjectIRIFromRow(assessment.childDefinition, row);
    quads.push(DataFactory.quad(named(sourceIRI), named(assessment.definition.propertyIRI), named(childIRI)));
    quads.push(DataFactory.quad(named(childIRI), named('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'), named(assessment.definition.classIRI)));
    edges.push({ sourceIRI, targetIRI: childIRI, propertyIRI: assessment.definition.propertyIRI, row: index + 1,
      columnIndices: assessment.definition.assignments.map(entry => entry.columnIndex), nestedResourceKey: assessment.definition.key });
    for (const literal of assessment.literals) {
      const value = row[literal.columnIndex];
      if (value === '') { omittedEmptyValues++; continue; }
      const range = literal.literalDatatype ?? literal.range;
      if (!range || (!range.startsWith(xsd) && range !== RDF_LANG_STRING)
        || !['not-applied', 'specified'].includes(literalLanguageStatus(range, literal.language))
        || checkOntologyLiteral(value, range) !== 'valid') throw new Error('Nested literal no longer satisfies its datatype/language');
      quads.push(DataFactory.quad(named(childIRI), named(literal.propertyIRI), DataFactory.literal(value, literal.language ?? named(range)))); emittedValues++;
    }
  }
  return { assessment, quads, edges, emittedValues, omittedEmptyValues };
}
