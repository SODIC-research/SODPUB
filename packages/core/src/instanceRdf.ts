import { assessTargetCardinality } from './targetCardinality.js';
import { materializeNestedResource, type NestedResourceInput } from './nestedResources.js';
import { normalizeNestedResourceDefinition } from './nestedResourceDefinition.js';
import { orderNestedResourceDefinitions } from './nestedResourceHierarchy.js';
import { materializeNestedRelations } from './nestedRelations.js';
import type { NestedRelationDefinition } from './nestedRelationDefinition.js';
import { nestedResourceTargetView } from './nestedResourceTarget.js';
import { inspectCombinedRelationGraph, type CombinedRelationEdge } from './combinedRelationGraph.js';
import { normalizeCombinedGraphPolicy, assessCombinedGraphPolicy, enforceCombinedGraphPolicy, type CombinedGraphPolicy } from './combinedGraphPolicy.js';
import { isRestrictedIntegerRange } from './integerLiteral.js';
import { LITERAL_LANGUAGE_VERSION, literalDatatypeIRI, normalizeLiteralLanguage } from './literalLanguage.js';
import { hasLiteralConstraintViolations, normalizeLiteralValuePolicy, inspectLiteralConstraints, type LiteralValuePolicy } from './literalConstraints.js';
import { DataFactory, Store, Writer } from 'n3';
import { inspectReferenceCycles, inspectMultiReferenceCycles, type ReferenceEdges, type MultiReferenceEdge } from './referenceCycles.js';
import { decodeReferenceValues, createReferenceValueBudget } from './referenceValues.js';
import type { ParsedCsv } from './csv.js';
import { previewRowSubjects, rowSubjectIRIFromRow, rowSubjectDeclaredClasses, rowSubjectClassesForRow, type RowSubjectDefinition } from './rowSubjectModel.js';
import { rowReferenceColumns, rowIdentifierKey, rowRelationKey, normalizeReferencePolicy, type ReferencePolicy } from './rowRelations.js';
import { checkOntologyLiteral } from './ontologyApplicability.js';
import { createSharedResourceContext } from './sharedResourceContext.js';
import { materializeSharedNestedResource, type SharedNestedResourceInput } from './sharedNestedResources.js';
import { materializeSharedNestedRelations } from './sharedResourceRelations.js';
import { SHARED_CHILD_IDENTITY_LIMITS } from './sharedChildIdentityProtocol.js';

export const INSTANCE_RDF_VERSION = 'sodpub-instance-rdf-37';
export const SHARED_INSTANCE_RDF_VERSION = 'sodpub-shared-instance-rdf-1';
export const LANGUAGE_INSTANCE_RDF_VERSION = 'sodpub-instance-rdf-38';
export const SHARED_LANGUAGE_INSTANCE_RDF_VERSION = 'sodpub-shared-instance-rdf-2';
export type InstanceAssignment = { columnIndex: number; propertyIRI: string; datatype: string; language?: string; valuePolicy?: LiteralValuePolicy };
export type InstanceRelation = { columnIndex: number; columnIndices?: number[]; propertyIRI: string; referencePolicy?: ReferencePolicy; sourceResourceKey?: string;
  target?: { jobId: string; csv: ParsedCsv; definition: RowSubjectDefinition; nestedResource?: { key: string; models: NestedResourceInput[] } } };
export type SharedInstanceRelation = Omit<InstanceRelation, 'target'> & {
  target?: { jobId: string; csv: ParsedCsv; definition: RowSubjectDefinition; nestedResource?: { key: string; models: SharedNestedResourceInput[] } } };
const xsd = 'http://www.w3.org/2001/XMLSchema#';
function absoluteIRI(value: string) {
  if (typeof value !== 'string' || /[\u0000-\u0020<>"{}|^`\\]/u.test(value)) throw new Error('Invalid RDF IRI');
  new URL(value);
  return DataFactory.namedNode(value);
}
/** Existing API/export path. Its definition parser still rejects shared identity. */
export async function createInstanceRdf(csv: ParsedCsv, definition: RowSubjectDefinition, assignments: InstanceAssignment[], relations: InstanceRelation[] = [], graphPolicyInput?: CombinedGraphPolicy, nestedResources: NestedResourceInput[] = [], nestedRelationDefinitions: NestedRelationDefinition[] = []) {
  return createInstanceRdfImplementation(csv, definition, assignments, relations, graphPolicyInput, nestedResources, nestedRelationDefinitions, false);
}
/** Core integration entry point only. API review/history/template activation is
 * deliberately separate; this function cannot approve or publish a model. */
export async function createSharedInstanceRdf(csv: ParsedCsv, definition: RowSubjectDefinition, assignments: InstanceAssignment[], relations: SharedInstanceRelation[] = [], graphPolicyInput?: CombinedGraphPolicy, nestedResources: SharedNestedResourceInput[] = [], nestedRelationDefinitions: NestedRelationDefinition[] = []) {
  return createInstanceRdfImplementation(csv, definition, assignments, relations, graphPolicyInput, nestedResources, nestedRelationDefinitions, true);
}
async function createInstanceRdfImplementation(csv: ParsedCsv, definition: RowSubjectDefinition, assignments: InstanceAssignment[], relations: SharedInstanceRelation[], graphPolicyInput: CombinedGraphPolicy | undefined, nestedResources: SharedNestedResourceInput[], nestedRelationDefinitions: NestedRelationDefinition[], sharedIdentity: boolean) {
  const graphPolicy = normalizeCombinedGraphPolicy(graphPolicyInput);
  const model = previewRowSubjects(csv, definition);
  if (!Array.isArray(nestedResources) || nestedResources.length > 4) throw new Error('At most four nested resource models');
  if (!Array.isArray(nestedRelationDefinitions) || nestedRelationDefinitions.length > 8) throw new Error('At most eight nested relationships');
  const sharedContext = sharedIdentity ? createSharedResourceContext(csv, definition, nestedResources) : undefined;
  const normalizedModels = sharedContext?.models ?? nestedResources.map(entry => ({ ...entry, definition: normalizeNestedResourceDefinition(entry.definition, csv.header.length) }));
  const nestedModels = sharedContext?.models ?? orderNestedResourceDefinitions(normalizedModels.map(entry => entry.definition), csv.header.length).map(definition => ({ ...normalizedModels.find(entry => entry.definition.key === definition.key)!, definition }));
  if (new Set(nestedModels.map(entry => entry.definition.key)).size !== nestedModels.length) throw new Error('Distinct nested resource keys required');
  if (!model.valid || (!assignments.length && !relations.length && !nestedModels.length)) throw new Error('A valid row model and imported assignments are required');
  const classIRIs = rowSubjectDeclaredClasses(model.definition);
  const typeStatements = csv.rows.slice(1).reduce((sum, row) => sum + rowSubjectClassesForRow(model.definition, row).length, 0);
  const nestedPotential = sharedContext ? nestedModels.reduce((sum, entry) => {
    const view = sharedContext.model(entry.definition.key);
    return sum + view.occurrenceRowNumbers.length + view.rowNumbers.length * (1 + entry.definition.assignments.length);
  }, 0) : nestedModels.reduce((sum, entry) => sum + 2 + entry.definition.assignments.length, 0) * csv.records.length;
  if (typeStatements + csv.records.length * (assignments.length + relations.length + nestedRelationDefinitions.length) + nestedPotential > 100000) throw new Error('Instance export exceeds 100000 potential statements');
  const seen = new Set<number>();
  const properties = [...assignments].sort((a, b) => a.columnIndex - b.columnIndex).map(a => {
    if (!Number.isInteger(a.columnIndex) || a.columnIndex < 0 || a.columnIndex >= csv.header.length || seen.has(a.columnIndex) || (!['string', 'integer', 'decimal', 'boolean', 'date', 'dateTime', 'time'].includes(a.datatype) && !isRestrictedIntegerRange(xsd + a.datatype))) throw new Error('Invalid instance assignment');
    seen.add(a.columnIndex);
    const valuePolicy = normalizeLiteralValuePolicy(a.valuePolicy);
    const language = normalizeLiteralLanguage(a.language);
    const constraints = valuePolicy ? inspectLiteralConstraints(csv, a.columnIndex, valuePolicy) : undefined;
    if (hasLiteralConstraintViolations(constraints)) throw new Error('Column violates the reviewed literal value constraints');
    return { ...a, ...(language ? { language } : {}), valuePolicy, predicate: absoluteIRI(a.propertyIRI), range: DataFactory.namedNode(literalDatatypeIRI(a.datatype, language)) };
  });
  const relationColumns = new Set<string>();
  // Call-local caches only. Source models are fixed for this export; a target
  // view is reusable only for the same CSV/model-array/root-definition objects
  // and exact child key. Job IDs or claimed ontology hashes are insufficient.
  const resourceView = (sourceCsv: ParsedCsv, root: RowSubjectDefinition, models: SharedNestedResourceInput[], key: string) => {
    if (sharedIdentity) {
      const context = sourceCsv === csv && models === nestedModels ? sharedContext! : createSharedResourceContext(sourceCsv, root, models);
      const view = context.model(key);
      return { ...view, summary: view.summary!, knownIRIs: context.knownIRIs };
    }
    const view = nestedResourceTargetView(sourceCsv, root, models, key);
    return { ...view, occurrenceRowNumbers: view.rowNumbers, shared: false };
  };
  const sourceViews = new Map<string, ReturnType<typeof resourceView>>();
  const targetViews: { csv: ParsedCsv; models: NestedResourceInput[]; root: RowSubjectDefinition; key: string; view: ReturnType<typeof resourceView> }[] = [];
  const sourceView = (key: string) => {
    let view = sourceViews.get(key);
    if (!view) { view = resourceView(csv, model.definition, nestedModels, key); sourceViews.set(key, view); }
    return view;
  };
  const targetView = (target: NonNullable<InstanceRelation['target']>) => {
    const resource = target.nestedResource;
    if (!resource) return undefined;
    const root = target.definition;
    const retained = targetViews.find(entry => entry.csv === target.csv && entry.models === resource.models && entry.root === root && entry.key === resource.key);
    if (retained) return retained.view;
    const view = resourceView(target.csv, target.definition, resource.models, resource.key);
    targetViews.push({ csv: target.csv, models: resource.models, root, key: resource.key, view }); return view;
  };
  const links = [...relations].sort((a, b) => a.columnIndex - b.columnIndex).map(a => {
    const referencePolicy = normalizeReferencePolicy(a.referencePolicy);
    if (a.target && referencePolicy?.acyclic) throw new Error('Acyclic references are supported only within one dataset');
    if (a.sourceResourceKey !== undefined && !a.target) throw new Error('Cross-dataset child sources require a separate target');
    const sourceChild = a.sourceResourceKey !== undefined ? sourceView(a.sourceResourceKey) : undefined;
    const childTarget = a.target ? targetView(a.target) : undefined;
    const targetCsv = childTarget?.csv ?? a.target?.csv ?? csv, targetModel = previewRowSubjects(targetCsv, childTarget?.definition ?? a.target?.definition ?? model.definition);
    if (!targetModel.valid || (a.target && !a.target.jobId)) throw new Error('Invalid target model');
    const targetDefinition = targetModel.definition;
    const columns = rowReferenceColumns(csv, targetDefinition, a.columnIndex, a.columnIndices);
    const key = JSON.stringify([a.target?.jobId ?? null, rowRelationKey(a), ...(childTarget ? [childTarget.summary.key] : []), ...(sourceChild ? [{ sourceResourceKey: sourceChild.summary.key }] : [])]);
    if (relationColumns.has(key)) throw new Error('Invalid instance relation');
    relationColumns.add(key); columns.forEach(index => seen.add(index));
    const identifiers = new Map(targetCsv.rows.slice(1).map(row => [rowIdentifierKey(row, targetDefinition.columnIndices ?? [targetDefinition.columnIndex]), row]));
    if (a.target) {
      const targetIRIs = childTarget?.knownIRIs ?? new Set(targetCsv.rows.slice(1).map(row => rowSubjectIRIFromRow(targetDefinition, row)));
      if (sourceChild ? [...sourceChild.knownIRIs].some(iri => targetIRIs.has(iri)) : csv.rows.slice(1).some(row => targetIRIs.has(rowSubjectIRIFromRow(model.definition, row)))) throw new Error('Overlapping source and target subjects');
    }
    const referenceLists = referencePolicy?.referenceValues ? { encoding: referencePolicy.referenceValues, rowsWithReferences: 0, emptyRows: 0, invalidRows: 0, references: 0 } : undefined;
    const missingSources = sourceChild?.shared ? new Set(sourceChild.csv.rows.slice(1).map(row => rowSubjectIRIFromRow(sourceChild.definition, row))) : undefined;
    return { ...a, childTarget, sourceChild, sourceRows: sourceChild ? new Set(sourceChild.occurrenceRowNumbers) : undefined, referencePolicy, referenceLists, edges: new Map() as ReferenceEdges, multiEdges: [] as MultiReferenceEdge[], referenceBudget: createReferenceValueBudget(), usedTargets: new Set<string>(), targetCounts: new Map<string, number>(), targetSources: new Map<string, Set<string>>(), missingSources, targetCardinality: undefined as ReturnType<typeof assessTargetCardinality> | undefined, columns, identifiers, targetDefinition, predicate: absoluteIRI(a.propertyIRI) };
  });
  const graph = new Store(), rdfType = DataFactory.namedNode('http://www.w3.org/1999/02/22-rdf-syntax-ns#type');
  const types = new Map(classIRIs.map(iri => [iri, absoluteIRI(iri)]));
  let omittedEmptyValues = 0, emittedCells = 0, emittedRelations = 0, omittedEmptyReferences = 0;
  const combinedEdges: CombinedRelationEdge[] = [];
  // Charge actual decoded list items, rather than assuming one link per row or
  // reserving 64 links for every cell. The old conservative baseline remains.
  let extraListStatements = 0;
  const baselineStatements = typeStatements + csv.records.length * (assignments.length + relations.length + nestedRelationDefinitions.length) + nestedPotential;
  const reserveAdditionalStatements = (count: number) => {
    extraListStatements += count;
    if (baselineStatements + extraListStatements > 100000) throw new Error('Instance export exceeds 100000 potential statements');
  };
  for (const [rowIndex, row] of csv.rows.slice(1).entries()) {
    const subject = absoluteIRI(rowSubjectIRIFromRow(model.definition, row));
    for (const iri of rowSubjectClassesForRow(model.definition, row)) graph.addQuad(subject, rdfType, types.get(iri)!);
    for (const a of properties) {
      const value = row[a.columnIndex];
      if (value === '') { omittedEmptyValues++; continue; }
      if (checkOntologyLiteral(value, a.range.value) !== 'valid') throw new Error('Column no longer satisfies the literal policy');
      graph.addQuad(subject, a.predicate, DataFactory.literal(value, a.language ?? a.range)); emittedCells++;
    }
    for (const a of links) {
      if (a.sourceRows && !a.sourceRows.has(rowIndex + 1)) {
        if (a.columns.some(index => row[index] !== '')) throw new Error('Nonempty reference under an absent source child');
        continue;
      }
      const relationSubject = a.sourceChild ? absoluteIRI(rowSubjectIRIFromRow(a.sourceChild.definition, row)) : subject;
      const decoded = decodeReferenceValues(row, a.columns, a.referencePolicy, a.referenceBudget);
      if (decoded.issue) throw new Error('Invalid relationship reference list: ' + decoded.issue);
      if (a.referenceLists) {
        reserveAdditionalStatements(Math.max(0, decoded.tuples.length - 1));
        a.referenceLists.references += decoded.tuples.length;
        if (decoded.tuples.length) a.referenceLists.rowsWithReferences++; else a.referenceLists.emptyRows++;
      }
      if (!decoded.tuples.length) {
        if (a.referencePolicy?.required && !a.missingSources) throw new Error('Required relationship reference is missing');
        omittedEmptyReferences++; continue;
      }
      for (const [ordinal, components] of decoded.tuples.entries()) {
        const target = a.identifiers.get(JSON.stringify(components));
        if (!target) throw new Error('Unresolved relationship target');
        const object = absoluteIRI(rowSubjectIRIFromRow(a.targetDefinition, target));
        a.missingSources?.delete(relationSubject.value);
        let repeatedSource = false;
        if (a.sourceChild?.shared && (a.referencePolicy?.targetCardinality || a.referencePolicy?.uniqueTargets)) {
          let sources = a.targetSources.get(object.value);
          if (!sources) { sources = new Set(); a.targetSources.set(object.value, sources); }
          repeatedSource = sources.has(relationSubject.value); sources.add(relationSubject.value);
        }
        if (a.referencePolicy?.targetCardinality && !repeatedSource) a.targetCounts.set(object.value, (a.targetCounts.get(object.value) ?? 0) + 1);
        if (a.referencePolicy?.acyclic) {
          if (a.referencePolicy.referenceValues || a.sourceChild?.shared) a.multiEdges.push({ sourceIRI: relationSubject.value, targetIRI: object.value, row: rowIndex + 1, ...(a.referencePolicy.referenceValues ? { referenceIndex: ordinal + 1 } : {}) });
          else a.edges.set(relationSubject.value, { targetIRI: object.value, row: rowIndex + 1 });
        }
        if (a.referencePolicy?.uniqueTargets || a.referencePolicy?.requireAllTargets) {
          if (a.referencePolicy?.uniqueTargets && a.usedTargets.has(object.value) && !repeatedSource) throw new Error('Relationship target is referenced more than once');
          a.usedTargets.add(object.value);
        }
        if (a.referencePolicy?.forbidSelfReferences && relationSubject.value === object.value) throw new Error('Forbidden relationship self reference');
        graph.addQuad(relationSubject, a.predicate, object); emittedRelations++;
        combinedEdges.push({ sourceIRI: relationSubject.value, targetIRI: object.value, propertyIRI: a.propertyIRI, row: rowIndex + 1,
          ...(a.referencePolicy?.referenceValues ? { referenceIndex: ordinal + 1 } : {}),
          columnIndices: [...a.columns], ...(a.sourceChild ? { sourceNestedResourceKey: a.sourceChild.summary.key } : {}), ...(a.target ? { targetJobId: a.target.jobId } : {}), ...(a.childTarget ? { targetNestedResourceKey: a.childTarget.summary.key } : {}) });
      }
    }
  }
  if (links.some(a => a.referencePolicy?.required && a.missingSources?.size)) throw new Error('Required relationship is missing for a shared source entity');
  if (links.some(a => a.referencePolicy?.acyclic && (a.referencePolicy.referenceValues || a.sourceChild?.shared ? inspectMultiReferenceCycles(a.multiEdges) : inspectReferenceCycles(a.edges)).cycles > 0)) throw new Error('Relationship contains a forbidden cycle');
  if (links.some(a => a.referencePolicy?.requireAllTargets && a.usedTargets.size !== a.identifiers.size)) throw new Error('Relationship leaves unreferenced target entities');
  for (const link of links) if (link.referencePolicy?.targetCardinality) {
    link.targetCardinality = assessTargetCardinality([...link.identifiers.values()].map((row, i) => ({ targetRow: link.childTarget?.rowNumbers[i] ?? i + 1, targetIRI: rowSubjectIRIFromRow(link.targetDefinition, row) })), link.targetCounts, link.referencePolicy.targetCardinality);
    if (link.targetCardinality.belowMinimum || link.targetCardinality.aboveMaximum) throw new Error('Relationship violates target cardinality bounds');
  }
  const reservedIRIs = new Set(csv.rows.slice(1).map(row => rowSubjectIRIFromRow(model.definition, row)));
  const foreignOwners = sharedIdentity ? new Map<string, string>() : undefined;
  for (const link of links) if (link.target) {
    const reserveTarget = (iri: string) => {
      if (foreignOwners) {
        const owner = foreignOwners.get(iri);
        if (owner !== undefined && owner !== link.target!.jobId) throw new Error('Shared export cannot merge the same IRI from distinct target jobs');
        foreignOwners.set(iri, link.target!.jobId);
        if (foreignOwners.size > SHARED_CHILD_IDENTITY_LIMITS.knownForeignEntities) throw new Error('Shared export exceeds 100000 known foreign entities');
      }
      reservedIRIs.add(iri);
    };
    if (link.childTarget) for (const iri of link.childTarget.knownIRIs) reserveTarget(iri);
    else for (const row of link.identifiers.values()) reserveTarget(rowSubjectIRIFromRow(link.targetDefinition, row));
  }
  const nestedResourceModels = nestedModels.map(entry => {
    const generated = sharedIdentity ? materializeSharedNestedResource(csv, model.definition, entry, nestedModels) : materializeNestedResource(csv, model.definition, entry, nestedModels);
    const ownSubjects = new Set<string>();
    for (const edge of generated.edges) {
      if (!sharedIdentity || !ownSubjects.has(edge.targetIRI)) {
        if (reservedIRIs.has(edge.targetIRI)) throw new Error('Nested resource IRI overlaps a source, sibling or known target entity');
        reservedIRIs.add(edge.targetIRI); ownSubjects.add(edge.targetIRI);
      }
      combinedEdges.push(edge);
    }
    graph.addQuads(generated.quads); emittedCells += generated.emittedValues; omittedEmptyValues += generated.omittedEmptyValues; emittedRelations += generated.edges.length;
    entry.definition.assignments.forEach(assignment => seen.add(assignment.columnIndex));
    return { definition: generated.assessment.definition, subjects: sharedIdentity ? ownSubjects.size : generated.edges.length, emittedValues: generated.emittedValues, omittedEmptyValues: generated.omittedEmptyValues,
      ...(sharedIdentity ? { sourceOccurrences: sharedContext!.model(entry.definition.key).occurrenceRowNumbers.length, distinctHierarchyLinks: generated.edges.length,
        ...(generated.assessment.sharedIdentity ? { sharedIdentity: generated.assessment.sharedIdentity } : {}) } : {}),
      ...(generated.assessment.hierarchy ? { hierarchy: generated.assessment.hierarchy } : {}),
      ...(generated.assessment.presenceReport ? { presenceReport: generated.assessment.presenceReport } : {}),
      literalColumns: generated.assessment.literals.map(literal => {
        const range = literal.literalDatatype ?? literal.range!;
        return { columnIndex: literal.columnIndex, propertyIRI: literal.propertyIRI, datatype: range.startsWith(xsd) ? range.slice(xsd.length) : range,
          ...(literal.language ? { language: literal.language } : {}), ...(literal.valuePolicy ? { valuePolicy: literal.valuePolicy } : {}) };
      }), examples: generated.assessment.examples };
  });
  const nestedSubjects = nestedResourceModels.reduce((sum, entry) => sum + entry.subjects, 0);
  const nestedRelations = (sharedIdentity ? materializeSharedNestedRelations(csv, model.definition, nestedModels, nestedRelationDefinitions) : materializeNestedRelations(csv, model.definition, nestedModels, nestedRelationDefinitions)).map(entry => {
    if (entry.assessment.definition.referencePolicy?.referenceValues) reserveAdditionalStatements(Math.max(0, entry.edges.length - csv.records.length));
    graph.addQuads(entry.quads); combinedEdges.push(...entry.edges); emittedRelations += entry.edges.length; omittedEmptyReferences += entry.assessment.counts.empty;
    if (entry.assessment.definition.reference.mode === 'columns') entry.assessment.definition.reference.columnIndices.forEach(column => seen.add(column));
    return entry.assessment;
  });
  if (graph.size > 100000 || combinedEdges.length > 100000) throw new Error('Instance export exceeds 100000 statements or references');
  const combinedRelations = inspectCombinedRelationGraph(combinedEdges, csv.rows.slice(1).map(row => rowSubjectIRIFromRow(model.definition, row)));
  enforceCombinedGraphPolicy(combinedRelations, graphPolicy);
  // N-Triples is a Turtle subset. Explicit literals avoid numeric shorthand changes.
  const writer = new Writer({ format: 'N-Triples' }); writer.addQuads(graph.getQuads(null, null, null, null));
  const turtle = await new Promise<string>((resolve, reject) => writer.end((error, value) => error ? reject(error) : resolve(value)));
  if (Buffer.byteLength(turtle) > 16 * 1024 * 1024) throw new Error('Instance RDF exceeds 16 MiB');
  const languageApplied = properties.some(property => property.language !== undefined) || nestedModels.some(entry => entry.definition.assignments.some(assignment => assignment.language !== undefined));
  return { methodVersion: sharedIdentity ? languageApplied ? SHARED_LANGUAGE_INSTANCE_RDF_VERSION : SHARED_INSTANCE_RDF_VERSION : languageApplied ? LANGUAGE_INSTANCE_RDF_VERSION : INSTANCE_RDF_VERSION,
    ...(languageApplied ? { literalLanguageVersion: LITERAL_LANGUAGE_VERSION } : {}), turtle, classIRIs, subjects: csv.records.length, triples: graph.size, emittedCells, omittedEmptyValues,
    ...(sharedIdentity ? { identityScope: { schemaVersion: 'sodpub-shared-instance-identity-scope-1' as const, primaryIdentity: 'unique-source-rows' as const,
      childIdentity: 'explicit-per-model-or-inherited-source-rows' as const, literals: 'consistent-distinct-child-entities' as const,
      hierarchyLinks: 'distinct-parent-child-pairs' as const, relationshipCounts: 'occurrence-references' as const,
      targetCardinality: 'distinct-source-entities' as const, knownForeignEntities: foreignOwners!.size,
      acrossModelMerging: false as const, acrossJobMerging: false as const, approvalGranted: false as const } } : {}),
    ...(nestedResourceModels.length ? { nestedResourceModels, nestedSubjects, allSubjects: csv.records.length + nestedSubjects } : {}),
    ...(nestedRelations.length ? { nestedRelations } : {}),
    combinedRelations,
    ...(graphPolicy ? { graphPolicy, graphPolicyAssessment: assessCombinedGraphPolicy(combinedRelations, graphPolicy) } : {}),
    ...(model.conditionalClassMatches ? { conditionalClassMatches: model.conditionalClassMatches } : {}),
    emittedRelations, omittedEmptyReferences, relationColumns: links.map(({ columnIndex, columnIndices, propertyIRI, target, targetDefinition, childTarget, sourceChild, referencePolicy, referenceLists, identifiers, usedTargets, targetCardinality }) => ({ columnIndex, ...(columnIndices ? { columnIndices } : {}), propertyIRI, ...(referenceLists ? { referenceLists } : {}), ...(targetCardinality ? { targetCardinality } : {}), ...(referencePolicy?.requireAllTargets ? { targetCoverage: { totalTargets: identifiers.size, referencedTargets: usedTargets.size, unreferencedTargets: identifiers.size - usedTargets.size } } : {}), ...(referencePolicy ? { referencePolicy } : {}), ...(target ? { targetJobId: target.jobId, targetClassIRI: targetDefinition.classIRI } : {}), ...(childTarget ? { targetResource: childTarget.summary } : {}), ...(sourceChild ? { sourceResource: sourceChild.summary } : {}) })),
    mappedColumns: properties.map(({ columnIndex, propertyIRI, datatype, language, valuePolicy }) => ({ columnIndex, propertyIRI, datatype,
      ...(language ? { language, literalDatatype: literalDatatypeIRI(datatype, language) } : {}), ...(valuePolicy ? { valuePolicy } : {}) })),
    excludedColumns: csv.header.flatMap((name, columnIndex) => seen.has(columnIndex) ? [] : [{ columnIndex, name }]) };
}
