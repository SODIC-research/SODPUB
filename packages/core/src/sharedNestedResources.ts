import { DataFactory } from 'n3';
import { RDF_LANG_STRING, literalLanguageStatus } from './literalLanguage.js';
import type { ParsedCsv } from './csv.js';
import { inspectNestedResourceModel, type NestedResourceInput } from './nestedResources.js';
import { nestedResourcePresent, type NestedResourceDefinition } from './nestedResourceDefinition.js';
import { nestedResourceAncestorKeys } from './nestedResourceHierarchy.js';
import { SHARED_NESTED_RESOURCE_VERSION, SHARED_CHILD_IDENTITY_LIMITS } from './sharedChildIdentityProtocol.js';
import { normalizeSharedNestedResourceDefinition, type SharedNestedResourceDefinition } from './sharedChildDefinition.js';
import { checkOntologyLiteral } from './ontologyApplicability.js';
import { previewRowSubjects, rowSubjectIRIFromRow, type RowSubjectDefinition } from './rowSubjectModel.js';
import type { CombinedRelationEdge } from './combinedRelationGraph.js';

/** Explicit identity-aware contract used by the reviewed API adapter. */
export { SHARED_NESTED_RESOURCE_VERSION } from './sharedChildIdentityProtocol.js';
export { normalizeSharedNestedResourceDefinition } from './sharedChildDefinition.js';
export type { SharedNestedResourceDefinition } from './sharedChildDefinition.js';
export type SharedNestedResourceInput = { definition: SharedNestedResourceDefinition; ontology: NestedResourceInput['ontology'] };
/** Assess actual ancestor identities before a shared or ordinary descendant;
 * API callers additionally bind original reviews and source ownership. */
export function inspectSharedNestedResource(csv: ParsedCsv, root: RowSubjectDefinition, ontology: NestedResourceInput['ontology'], input: unknown, models: SharedNestedResourceInput[] = []) {
  const definition = normalizeSharedNestedResourceDefinition(input, csv.header.length);
  const ancestorKeys = nestedResourceAncestorKeys(definition, models.map(entry => entry.definition));
  const ancestors = ancestorKeys.map(key => normalizeSharedNestedResourceDefinition(models.find(entry => entry.definition.key === key)!.definition, csv.header.length));
  const ordinary = (value: SharedNestedResourceDefinition): NestedResourceDefinition => { const { identity: _identity, ...base } = value; return base; };
  const actualAncestors: RowSubjectDefinition[] = [];
  for (let index = 0; index < ancestors.length; index++) {
    const ancestor = ancestors[index], source = models.find(entry => entry.definition.key === ancestor.key)!;
    if (source.ontology.sourceSha256 !== ontology.sourceSha256 || source.ontology.baseIRI !== ontology.baseIRI || source.ontology.hierarchy?.methodVersion !== ontology.hierarchy?.methodVersion) throw new Error('Shared hierarchy requires the same retained ontology and interpretation');
    const checked = inspectNestedResourceModel(csv, root, source.ontology, ordinary(ancestor), ancestors.slice(0, index).map(ordinary), actualAncestors.at(-1),
      { ...(ancestor.identity ? { identity: ancestor.identity } : {}), ancestorDefinitions: [...actualAncestors] });
    if (checked.status !== 'compatible-within-scope') throw new Error('Shared/ordinary ancestor no longer passes: ' + ancestor.key);
    actualAncestors.push(checked.childDefinition);
  }
  const checked = inspectNestedResourceModel(csv, root, ontology, ordinary(definition), ancestors.map(ordinary), actualAncestors.at(-1),
    { ...(definition.identity ? { identity: definition.identity } : {}), ancestorDefinitions: actualAncestors });
  const assessment = { ...checked, methodVersion: SHARED_NESTED_RESOURCE_VERSION, definition,
    ...(ancestors.length ? { sharedAncestorIdentities: ancestors.map((entry, index) => ({ key: entry.key, definition: actualAncestors[index], ...(entry.identity ? { identity: entry.identity } : {}) })) } : {}) };
  if (Buffer.byteLength(JSON.stringify(assessment)) > SHARED_CHILD_IDENTITY_LIMITS.childAssessmentBytes) throw new Error('Shared child assessment exceeds 1 MiB');
  return assessment;
}

/** Independently recheck before emitting a child model. The complete context and
 * shared instance generator additionally enforce whole-job collision ownership;
 * authorization and retained review binding remain caller responsibilities. */
export function materializeSharedNestedResource(csv: ParsedCsv, root: RowSubjectDefinition, input: SharedNestedResourceInput, models: SharedNestedResourceInput[] = []) {
  const primary = previewRowSubjects(csv, root);
  if (!primary.valid) throw new Error('Valid unique primary model required');
  const assessment = inspectSharedNestedResource(csv, primary.definition, input.ontology, input.definition, models);
  if (assessment.status !== 'compatible-within-scope') throw new Error('Shared child does not pass its checked scope');
  const keys = nestedResourceAncestorKeys(assessment.definition, models.map(entry => entry.definition));
  const ancestors = keys.map(key => models.find(entry => entry.definition.key === key)!.definition);
  const named = DataFactory.namedNode, xsd = 'http://www.w3.org/2001/XMLSchema#';
  const quads = [], edges: CombinedRelationEdge[] = [], subjects = new Set<string>(), hierarchyPairs = new Set<string>();
  let emittedValues = 0, omittedEmptyValues = 0, sourceOccurrences = 0;
  for (const [index, row] of csv.rows.slice(1).entries()) {
    if (!nestedResourcePresent(assessment.definition, row) || !ancestors.every(entry => nestedResourcePresent(entry, row))) continue;
    sourceOccurrences++;
    const sourceIRI = rowSubjectIRIFromRow(assessment.hierarchy?.parentDefinition ?? primary.definition, row), childIRI = rowSubjectIRIFromRow(assessment.childDefinition, row);
    const pair = JSON.stringify([sourceIRI, childIRI]);
    if (!hierarchyPairs.has(pair)) {
      hierarchyPairs.add(pair); quads.push(DataFactory.quad(named(sourceIRI), named(assessment.definition.propertyIRI), named(childIRI)));
      edges.push({ sourceIRI, targetIRI: childIRI, propertyIRI: assessment.definition.propertyIRI, row: index + 1, columnIndices: assessment.definition.assignments.map(entry => entry.columnIndex), nestedResourceKey: assessment.definition.key });
    }
    if (subjects.has(childIRI)) continue;
    subjects.add(childIRI); quads.push(DataFactory.quad(named(childIRI), named('http://www.w3.org/1999/02/22-rdf-syntax-ns#type'), named(assessment.definition.classIRI)));
    for (const literal of assessment.literals) {
      const value = row[literal.columnIndex];
      if (value === '') { omittedEmptyValues++; continue; }
      const range = literal.literalDatatype ?? literal.range;
      if (!range || (!range.startsWith(xsd) && range !== RDF_LANG_STRING)
        || !['not-applied', 'specified'].includes(literalLanguageStatus(range, literal.language))
        || checkOntologyLiteral(value, range) !== 'valid') throw new Error('Shared literal no longer satisfies its checked datatype/language');
      quads.push(DataFactory.quad(named(childIRI), named(literal.propertyIRI), DataFactory.literal(value, literal.language ?? named(range)))); emittedValues++;
    }
  }
  if (quads.length > 100000 || edges.length > 100000) throw new Error('Shared child model exceeds 100000 statements/references');
  return { assessment, quads, edges, subjects: subjects.size, sourceOccurrences, hierarchyLinkOccurrences: sourceOccurrences,
    distinctHierarchyLinks: edges.length, emittedValues, omittedEmptyValues };
}
