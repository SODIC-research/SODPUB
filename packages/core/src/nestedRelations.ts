import { DataFactory } from 'n3';
import type { ParsedCsv } from './csv.js';
import { decodeReferenceValues, createReferenceValueBudget } from './referenceValues.js';
import { inspectRowRelation, rowIdentifierKey } from './rowRelations.js';
import { previewRowSubjects, rowSubjectIRIFromRow, type RowSubjectDefinition } from './rowSubjectModel.js';
import { inspectNestedResource, type NestedResourceInput } from './nestedResources.js';
import { nestedResourceAncestors } from './nestedResourceHierarchy.js';
import { nestedResourcePresent } from './nestedResourceDefinition.js';
import { nestedRelationMethodVersion, normalizeNestedRelationDefinition, nestedRelationSelectionKey, type NestedRelationDefinition } from './nestedRelationDefinition.js';
import type { CombinedRelationEdge } from './combinedRelationGraph.js';

function context(csv: ParsedCsv, rootInput: RowSubjectDefinition, models: NestedResourceInput[]) {
  const root = previewRowSubjects(csv, rootInput);
  if (!root.valid || models.length > 4 || new Set(models.map(entry => entry.definition.key)).size !== models.length) throw new Error('Current primary row model and distinct child models required');
  const identifiers = root.definition.columnIndices ?? [root.definition.columnIndex];
  const project = (rowNumbers: number[]): ParsedCsv => ({ ...csv, raw: '', rows: [csv.rows[0], ...rowNumbers.map(row => csv.rows[row])], records: rowNumbers.map(row => csv.records[row - 1]) });
  const primary = { definition: root.definition, rowNumbers: csv.records.map((_, index) => index + 1), csv };
  const cache = new Map<string, typeof primary>();
  const model = (key?: string) => {
    if (key === undefined) return primary;
    if (cache.has(key)) return cache.get(key)!;
    const selected = models.find(entry => entry.definition.key === key);
    if (!selected) throw new Error('Nested relationship model unavailable: ' + key);
    const checked = inspectNestedResource(csv, root.definition, selected.ontology, selected.definition, models);
    if (checked.status !== 'compatible-within-scope') throw new Error('Nested relationship model no longer passes: ' + key);
    const ancestors = nestedResourceAncestors(checked.definition, models.map(entry => entry.definition), csv.header.length);
    const rowNumbers = csv.rows.slice(1).flatMap((row, index) => nestedResourcePresent(checked.definition, row) && ancestors.every(entry => nestedResourcePresent(entry, row)) ? [index + 1] : []);
    const result = { definition: checked.childDefinition, rowNumbers, csv: project(rowNumbers) }; cache.set(key, result); return result;
  };
  return { csv, root: root.definition, identifiers, model, models };
}
function inspect(ctx: ReturnType<typeof context>, input: unknown) {
  const definition = normalizeNestedRelationDefinition(input, ctx.csv.header.length, ctx.identifiers.length);
  const source = ctx.model(definition.sourceKey), target = ctx.model(definition.targetKey);
  const sourceOntology = ctx.models.find(entry => entry.definition.key === definition.sourceKey)?.ontology;
  const targetOntology = ctx.models.find(entry => entry.definition.key === definition.targetKey)?.ontology;
  // At least one endpoint is a checked child. Its retained ontology supplies the
  // property for both directions; primary row types come from the root model.
  const ontology = sourceOntology ?? targetOntology;
  if (!ontology) throw new Error('A current child source or target model is required');
  if (sourceOntology && targetOntology && (targetOntology.sourceSha256 !== sourceOntology.sourceSha256 || targetOntology.baseIRI !== sourceOntology.baseIRI || targetOntology.hierarchy?.methodVersion !== sourceOntology.hierarchy?.methodVersion)) throw new Error('Nested relationship models require the same retained ontology and reasoning policy');
  const property = ontology.properties.find(entry => entry.iri === definition.propertyIRI);
  if (!property) throw new Error('Choose an object property from the retained ontology');
  let sourceCsv = source.csv;
  let referenceColumns: number[];
  if (definition.reference.mode === 'columns') referenceColumns = definition.reference.columnIndices;
  else {
    // Derive positional references only in memory. These columns are never
    // persisted, returned as user mappings or added to the source CSV/CSVW.
    const names = new Set(source.csv.header), header = [...source.csv.header];
    referenceColumns = ctx.identifiers.map((_, index) => {
      let name = '__sodpub_reference_' + index; while (names.has(name)) name += '_'; names.add(name); header.push(name); return header.length - 1;
    });
    const rows = source.csv.rows.slice(1).map(row => [...row, ...ctx.identifiers.map(index => row[index])]);
    sourceCsv = { ...source.csv, header, sourceHeader: header, raw: '', rows: [header, ...rows], records: rows.map(row => Object.fromEntries(header.map((name, index) => [name, row[index]]))) };
  }
  const sameModel = definition.sourceKey === definition.targetKey;
  const checked = inspectRowRelation(sourceCsv, source.definition, referenceColumns[0], property, referenceColumns.length > 1 ? referenceColumns : undefined,
    sameModel ? undefined : { csv: target.csv, definition: target.definition }, definition.referencePolicy, { source: ontology.hierarchy, target: ontology.hierarchy });
  const sourceRow = (row: number) => source.rowNumbers[row - 1], targetRow = (row: number) => target.rowNumbers[row - 1];
  const sourceFindings = <T extends { row: number; firstRow?: number }>(entries: T[]) => entries.map(entry => ({ ...entry, row: sourceRow(entry.row), ...(entry.firstRow === undefined ? {} : { firstRow: sourceRow(entry.firstRow) }) }));
  const sourceRows = new Set(source.rowNumbers);
  let absentSourceReferences = 0;
  const absentSourceFindings: { row: number; nonemptyColumnIndices: number[] }[] = [];
  if (definition.reference.mode === 'columns') {
    const columns = definition.reference.columnIndices;
    ctx.csv.rows.slice(1).forEach((row, index) => {
      if (sourceRows.has(index + 1)) return;
      const nonemptyColumnIndices = columns.filter(column => row[column] !== '');
      if (nonemptyColumnIndices.length) { absentSourceReferences++; if (absentSourceFindings.length < 20) absentSourceFindings.push({ row: index + 1, nonemptyColumnIndices }); }
    });
  }
  const targets = new Map(target.rowNumbers.map(row => [rowIdentifierKey(ctx.csv.rows[row], ctx.identifiers), row]));
  const edges: CombinedRelationEdge[] = [];
  const referenceBudget = createReferenceValueBudget();
  sourceCsv.rows.slice(1).forEach((row, index) => {
    const decoded = decodeReferenceValues(row, referenceColumns, definition.referencePolicy, referenceBudget);
    if (decoded.issue) return; // The complete assessment blocks materialization.
    decoded.tuples.forEach((tuple, ordinal) => {
      const resolved = targets.get(JSON.stringify(tuple)); if (resolved === undefined) return;
      edges.push({ sourceIRI: rowSubjectIRIFromRow(source.definition, row), targetIRI: rowSubjectIRIFromRow(target.definition, ctx.csv.rows[resolved]), propertyIRI: definition.propertyIRI, row: sourceRow(index + 1),
        ...(definition.referencePolicy?.referenceValues ? { referenceIndex: ordinal + 1 } : {}),
        columnIndices: definition.reference.mode === 'columns' ? [...referenceColumns] : [...ctx.identifiers], nestedRelationKey: definition.key,
        ...(definition.sourceKey ? { sourceNestedResourceKey: definition.sourceKey } : {}), ...(definition.targetKey ? { targetNestedResourceKey: definition.targetKey } : {}) });
    });
  });
  const assessment = { methodVersion: nestedRelationMethodVersion(definition), applicabilityMethodVersion: checked.methodVersion, definition,
    ...(checked.ontologyReasoning ? { ontologyReasoning: checked.ontologyReasoning, classProofs: checked.classProofs } : {}),
    status: absentSourceReferences ? 'constraint-violations' as const : checked.status,
    sourceModel: { ...(definition.sourceKey ? { key: definition.sourceKey } : {}), definition: source.definition }, targetModel: { ...(definition.targetKey ? { key: definition.targetKey } : {}), definition: target.definition },
    rowCount: ctx.csv.records.length, sourceRows: source.rowNumbers.length, targetRows: target.rowNumbers.length, absentSourceRows: ctx.csv.records.length - source.rowNumbers.length, absentSourceReferences, absentSourceFindings,
    domain: checked.domain, range: checked.range, domains: checked.domains, ranges: checked.ranges, counts: checked.counts,
    ...(checked.referenceLists ? { referenceLists: checked.referenceLists } : {}),
    examples: checked.examples.map(entry => ({ ...entry, row: sourceRow(entry.row), targetRow: targetRow(entry.targetRow) })), findings: sourceFindings(checked.findings),
    reasons: [...checked.reasons, ...(absentSourceReferences ? ['absent-source-with-reference' as const] : [])],
    ...(checked.constraintViolations ? { constraintViolations: checked.constraintViolations, constraintFindings: sourceFindings(checked.constraintFindings ?? []) } : {}),
    ...(checked.typeFindings ? { typeMismatchCounts: checked.typeMismatchCounts, typeFindings: checked.typeFindings.map(entry => ({ ...entry, row: sourceRow(entry.row), targetRow: targetRow(entry.targetRow) })) } : {}),
    ...(checked.cycleFindings ? { cycleFindings: checked.cycleFindings.map(entry => ({ ...entry, row: sourceRow(entry.row), targetRow: targetRow(entry.targetRow) })) } : {}),
    ...(checked.targetCoverage ? { targetCoverage: { ...checked.targetCoverage, findings: checked.targetCoverage.findings.map(entry => ({ ...entry, targetRow: targetRow(entry.targetRow) })) } } : {}),
    ...(checked.targetCardinality ? { targetCardinality: { ...checked.targetCardinality, findings: checked.targetCardinality.findings.map(entry => ({ ...entry, targetRow: targetRow(entry.targetRow) })) } } : {}) };
  return { assessment, edges };
}
export function inspectNestedRelation(csv: ParsedCsv, root: RowSubjectDefinition, models: NestedResourceInput[], input: unknown) {
  return inspect(context(csv, root, models), input).assessment;
}
export function materializeNestedRelations(csv: ParsedCsv, root: RowSubjectDefinition, models: NestedResourceInput[], definitions: NestedRelationDefinition[]) {
  if (!Array.isArray(definitions) || definitions.length > 8) throw new Error('At most eight active nested relationships');
  if (!definitions.length) return [];
  const normalized = definitions.map(entry => normalizeNestedRelationDefinition(entry, csv.header.length, root.columnIndices?.length ?? 1)).sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  if (new Set(normalized.map(entry => entry.key)).size !== normalized.length || new Set(normalized.map(nestedRelationSelectionKey)).size !== normalized.length) throw new Error('Distinct nested relationship keys and selections required');
  const ctx = context(csv, root, models);
  let totalEdges = 0;
  return normalized.map(definition => {
    const result = inspect(ctx, definition);
    if (result.assessment.status !== 'compatible-within-scope') throw new Error('Nested relationship no longer passes: ' + definition.key);
    totalEdges += result.edges.length;
    if (totalEdges > 100000) throw new Error('Nested relationships exceed 100000 references');
    return { ...result, quads: result.edges.map(edge => DataFactory.quad(DataFactory.namedNode(edge.sourceIRI), DataFactory.namedNode(edge.propertyIRI), DataFactory.namedNode(edge.targetIRI))) };
  });
}
