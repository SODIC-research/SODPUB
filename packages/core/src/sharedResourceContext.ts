import type { ParsedCsv } from './csv.js';
import { nestedResourceAncestorKeys } from './nestedResourceHierarchy.js';
import { nestedResourcePresent } from './nestedResourceDefinition.js';
import { inspectSharedNestedResource, normalizeSharedNestedResourceDefinition, type SharedNestedResourceInput } from './sharedNestedResources.js';
import { rowSubjectDeclaredClasses, rowSubjectIRIFromRow, previewRowSubjects, type RowSubjectDefinition } from './rowSubjectModel.js';
import { rowIdentifierKey } from './rowRelations.js';
import { SHARED_CHILD_IDENTITY_LIMITS } from './sharedChildIdentityProtocol.js';

export const SHARED_RESOURCE_VIEW_VERSION = 'sodpub-shared-resource-view-1' as const;
export type SharedResourceSummary = { key: string; classIRI: string; iriPrefix: string; parentKey?: string; depth: number;
  originalRows: number; emittedRows: number; omittedRows: number; emittedEntities: number; sharedOccurrences: number };
function project(csv: ParsedCsv, rows: number[]): ParsedCsv {
  return { ...csv, raw: '', rows: [csv.rows[0], ...rows.map(row => csv.rows[row])], records: rows.map(row => csv.records[row - 1]) };
}
export type SharedResourceView = { definition: RowSubjectDefinition; rowNumbers: number[]; occurrenceRowNumbers: number[];
  csv: ParsedCsv; occurrenceCsv: ParsedCsv; shared: boolean; entityIRIs: Set<string>; summary?: SharedResourceSummary;
  identityRows: Map<string, number>; emittedIdentityRows: Map<string, number>; occurrenceRowSet: Set<number>; entityOccurrenceCounts: Map<string, number> };
function identityRows(csv: ParsedCsv, definition: RowSubjectDefinition, rows: number[]) {
  const result = new Map<string, number>(), columns = definition.columnIndices ?? [definition.columnIndex];
  let units = 0;
  for (const row of rows) {
    const key = rowIdentifierKey(csv.rows[row], columns); units += key.length;
    if (units > SHARED_CHILD_IDENTITY_LIMITS.keyCodeUnits) throw new Error('Shared model lookup exceeds 16 Mi UTF-16 units of encoded identity keys');
    if (!result.has(key)) result.set(key, row);
  }
  return result;
}

/** Call-local complete model context. Target lookup uses one representative per
 * entity; source evaluation keeps every included original-row occurrence.
 * Collision ownership is per model, never inferred from equal IRI prefixes. */
export function createSharedResourceContext(csv: ParsedCsv, rootInput: RowSubjectDefinition, inputs: SharedNestedResourceInput[]) {
  if (!Array.isArray(inputs) || inputs.length > 4 || csv.records.length > 100000 || csv.header.length > 20000) throw new Error('Shared context exceeds its model/row/column limits');
  const root = previewRowSubjects(csv, rootInput);
  if (!root.valid) throw new Error('Valid unique primary row identities required');
  const models = inputs.map(input => ({ ...input, definition: normalizeSharedNestedResourceDefinition(input.definition, csv.header.length) }));
  if (new Set(models.map(input => input.definition.key)).size !== models.length) throw new Error('Distinct shared child model keys required');
  const ontology = models[0]?.ontology;
  if (ontology && (models.some(input => input.ontology.sourceSha256 !== ontology.sourceSha256 || input.ontology.baseIRI !== ontology.baseIRI || input.ontology.hierarchy?.methodVersion !== ontology.hierarchy?.methodVersion)
    || rowSubjectDeclaredClasses(root.definition).some(iri => !ontology.classes.some(entry => entry.iri === iri)))) throw new Error('Shared child context requires one retained primary ontology and interpretation');
  const ordered = models.map(input => ({ input, depth: nestedResourceAncestorKeys(input.definition, models.map(entry => entry.definition)).length }))
    .sort((a, b) => a.depth - b.depth).map(entry => entry.input);
  const rows = csv.records.map((_, index) => index + 1), primaryIRIs = new Set(rows.map(row => rowSubjectIRIFromRow(root.definition, csv.rows[row])));
  const primaryKeys = identityRows(csv, root.definition, rows);
  const primary: SharedResourceView = { definition: root.definition, rowNumbers: rows, occurrenceRowNumbers: rows, csv, occurrenceCsv: csv, shared: false, entityIRIs: primaryIRIs,
    identityRows: primaryKeys, emittedIdentityRows: primaryKeys, occurrenceRowSet: new Set(rows), entityOccurrenceCounts: new Map([...primaryIRIs].map(iri => [iri, 1])) };
  const knownIRIs = new Set(primaryIRIs), children = new Map<string, SharedResourceView>();
  for (const input of ordered) {
    const checked = inspectSharedNestedResource(csv, root.definition, input.ontology, input.definition, ordered);
    if (checked.status !== 'compatible-within-scope') throw new Error('Shared-context child model no longer passes: ' + input.definition.key);
    const ancestors = nestedResourceAncestorKeys(input.definition, ordered.map(entry => entry.definition)).map(key => ordered.find(entry => entry.definition.key === key)!.definition);
    const occurrenceRows = rows.filter(row => nestedResourcePresent(input.definition, csv.rows[row]) && ancestors.every(entry => nestedResourcePresent(entry, csv.rows[row])));
    const entityIRIs = new Set<string>(), representativeRows: number[] = [], entityOccurrenceCounts = new Map<string, number>();
    for (const row of occurrenceRows) {
      const iri = rowSubjectIRIFromRow(checked.childDefinition, csv.rows[row]);
      if (knownIRIs.has(iri)) throw new Error('Child IRI overlaps a primary, ancestor or sibling entity');
      entityOccurrenceCounts.set(iri, (entityOccurrenceCounts.get(iri) ?? 0) + 1);
      if (entityIRIs.has(iri)) {
        if (!input.definition.identity) throw new Error('Repeated child IRI requires an explicit shared identity policy');
      } else { entityIRIs.add(iri); representativeRows.push(row); }
    }
    for (const iri of entityIRIs) knownIRIs.add(iri);
    children.set(input.definition.key, { definition: checked.childDefinition, rowNumbers: representativeRows, occurrenceRowNumbers: occurrenceRows,
      csv: project(csv, representativeRows), occurrenceCsv: project(csv, occurrenceRows), shared: !!input.definition.identity, entityIRIs,
      identityRows: identityRows(csv, checked.childDefinition, rows), emittedIdentityRows: identityRows(csv, checked.childDefinition, representativeRows),
      occurrenceRowSet: new Set(occurrenceRows), entityOccurrenceCounts,
      summary: { key: input.definition.key, classIRI: input.definition.classIRI, iriPrefix: input.definition.iriPrefix,
        ...(input.definition.parentKey ? { parentKey: input.definition.parentKey } : {}), depth: ancestors.length + 1,
        originalRows: rows.length, emittedRows: occurrenceRows.length, omittedRows: rows.length - occurrenceRows.length,
        emittedEntities: representativeRows.length, sharedOccurrences: occurrenceRows.length - representativeRows.length } });
  }
  const model = (key?: string): SharedResourceView => {
    if (key === undefined) return primary;
    const view = children.get(key); if (!view) throw new Error('Shared-context child model unavailable: ' + key); return view;
  };
  return { schemaVersion: SHARED_RESOURCE_VIEW_VERSION, csv, root: root.definition, models: ordered, primary, children, knownIRIs, model };
}
export type SharedResourceContext = ReturnType<typeof createSharedResourceContext>;

/** A key in an excluded row is absent only if no included occurrence emits it. */
export function resolveSharedResourceRow(view: SharedResourceView, tuple: string[]) {
  const key = JSON.stringify(tuple), emittedRow = view.emittedIdentityRows.get(key);
  if (emittedRow !== undefined) return { targetRow: emittedRow, emitted: true as const };
  const originalRow = view.identityRows.get(key);
  return originalRow === undefined ? undefined : { targetRow: originalRow, emitted: false as const };
}
