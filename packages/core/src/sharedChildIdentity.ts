import type { ParsedCsv } from './csv.js';
import { previewRowSubjects, type RowSubjectDefinition } from './rowSubjectModel.js';
import { normalizeSharedChildIdentity, SHARED_CHILD_IDENTITY_LIMITS as limits, SHARED_CHILD_IDENTITY_PLAN_VERSION, type SharedChildIdentity } from './sharedChildIdentityProtocol.js';
import { deriveNamedChildSubject } from './sharedChildDefinition.js';

export type SharedChildIdentityInput = { identity: SharedChildIdentity; classIRI: string; iriPrefix: string; assignmentColumnIndices: number[] };
export type SharedChildIdentityGroup = { representativeRow: number; rows: number[] };
export type SharedChildValueConflict = { row: number; firstRow: number; columnIndices: number[] };

function project(csv: ParsedCsv, rows: readonly number[]): ParsedCsv {
  return { ...csv, raw: '', rows: [csv.rows[0], ...rows.map(row => csv.rows[row])], records: rows.map(row => csv.records[row - 1]) };
}
function selectedRows(csv: ParsedCsv, includedRows: readonly number[]) {
  if (!Array.isArray(csv.rows) || !Array.isArray(csv.records) || csv.rows.length !== csv.records.length + 1 || csv.records.length > limits.rows
    || !Array.isArray(includedRows) || includedRows.length > csv.records.length || !Array.from(includedRows).every((row, index) => Number.isSafeInteger(row) && row >= 1 && row <= csv.records.length && (index === 0 || includedRows[index - 1] < row))) throw new Error('Shared identity requires at most 100000 original source rows and distinct ascending included row numbers');
}

/** Plan identity for explicit included occurrences only. This does not validate
 * presence, ontology, domain/range, literal datatypes/rules or a review decision.
 * Approval and original review binding remain responsibilities of API callers. */
export function planSharedChildIdentity(csv: ParsedCsv, rootDefinition: RowSubjectDefinition, input: SharedChildIdentityInput, includedRows: readonly number[]) {
  selectedRows(csv, includedRows);
  const identity = normalizeSharedChildIdentity(input.identity, csv.header.length);
  const assignments = input.assignmentColumnIndices;
  if (!Array.isArray(assignments) || !assignments.length || assignments.length > limits.assignments || new Set(assignments).size !== assignments.length
    || !Array.from(assignments).every(index => Number.isSafeInteger(index) && index >= 0 && index < csv.header.length)) throw new Error('Choose one to eight distinct mapped value columns for shared-entity consistency');
  const definition = deriveNamedChildSubject(rootDefinition, { identity, classIRI: input.classIRI, iriPrefix: input.iriPrefix });
  const selectedColumns = [...new Set([...identity.columnIndices, ...assignments])];
  const grouped = new Map<string, SharedChildIdentityGroup>();
  const conflictGroups = new Set<number>(), conflictFindings: SharedChildValueConflict[] = [];
  let selectedCodeUnits = 0, keyCodeUnits = 0, conflictingOccurrences = 0, conflictingCells = 0;
  for (const rowNumber of includedRows) {
    const values = csv.rows[rowNumber];
    if (!Array.isArray(values) || values.length !== csv.header.length || selectedColumns.some(index => typeof values[index] !== 'string')) throw new Error('Invalid source occurrence for shared child identity');
    for (const column of selectedColumns) {
      selectedCodeUnits += values[column].length;
      if (selectedCodeUnits > limits.selectedCodeUnits) throw new Error('Shared identity exceeds 64 Mi UTF-16 units of selected identity/value cells');
    }
    if (identity.columnIndices.some(index => values[index].length > limits.identifierCellCodeUnits)) throw new Error('Shared identity component exceeds 4096 UTF-16 units');
    const key = JSON.stringify(identity.columnIndices.map(index => values[index]));
    keyCodeUnits += key.length;
    if (keyCodeUnits > limits.keyCodeUnits) throw new Error('Shared identity exceeds 16 Mi UTF-16 units of encoded occurrence keys');
    let group = grouped.get(key);
    if (!group) {
      if (grouped.size >= limits.entities) throw new Error('Shared identity exceeds 100000 candidate entities');
      group = { representativeRow: rowNumber, rows: [rowNumber] }; grouped.set(key, group);
      continue;
    }
    group.rows.push(rowNumber);
    const differing = assignments.filter(index => values[index] !== csv.rows[group!.representativeRow][index]);
    if (differing.length) {
      conflictingOccurrences++; conflictingCells += differing.length; conflictGroups.add(group.representativeRow);
      if (conflictFindings.length < limits.findings) conflictFindings.push({ row: rowNumber, firstRow: group.representativeRow, columnIndices: differing });
    }
  }
  const groups = [...grouped.values()], representativeRows = groups.map(group => group.representativeRow);
  const occurrenceCsv = project(csv, includedRows), candidateCsv = project(csv, representativeRows);
  // Reuse the actual row-identifier validator for both units. Repeated valid
  // occurrences are expected; unexpected collisions between distinct tuples are not.
  const entityPreview = previewRowSubjects(candidateCsv, definition);
  const occurrencePreview = previewRowSubjects(occurrenceCsv, entityPreview.definition);
  const occurrenceIdentifierCounts = { empty: occurrencePreview.counts.empty, whitespace: occurrencePreview.counts.whitespace,
    'dot-segment': occurrencePreview.counts['dot-segment'], 'too-long': occurrencePreview.counts['too-long'] };
  const invalidIdentityOccurrences = Object.values(occurrenceIdentifierCounts).reduce((sum, value) => sum + value, 0);
  const originalEntityRow = (row: number) => representativeRows[row - 1];
  const identityIssues = entityPreview.issues.map(issue => ({ ...issue, row: originalEntityRow(issue.row), ...(issue.firstRow === undefined ? {} : { firstRow: originalEntityRow(issue.firstRow) }) }));
  const examples = entityPreview.examples.map(example => ({ ...example, row: originalEntityRow(example.row), occurrences: groups[example.row - 1].rows.length }));
  const report = { schemaVersion: SHARED_CHILD_IDENTITY_PLAN_VERSION, identity, subjectDefinition: entityPreview.definition,
    occurrences: includedRows.length, candidateEntities: groups.length, validEntities: entityPreview.uniqueSubjects,
    sharedEntities: groups.filter(group => group.rows.length > 1).length, repeatedOccurrences: includedRows.length - groups.length,
    invalidIdentityOccurrences, occurrenceIdentifierCounts, entityIdentityCounts: entityPreview.counts, identityIssues, examples,
    conflictingEntities: conflictGroups.size, conflictingOccurrences, conflictingCells, conflictFindings,
    identityValid: entityPreview.valid && invalidIdentityOccurrences === 0, valuesConsistent: conflictingOccurrences === 0,
    scope: { includedOccurrencesOnly: true as const, presenceAssessed: false as const, domainRangeAssessed: false as const, literalRulesAssessed: false as const, approvalGranted: false as const, rdfGenerated: false as const } };
  if (new TextEncoder().encode(JSON.stringify(report)).length > limits.reportBytes) throw new Error('Shared identity planning report exceeds 128 KiB');
  return { report, definition: entityPreview.definition, entityPreview, candidateCsv, occurrenceCsv, representativeRows, occurrenceRows: [...includedRows], groups };
}
export type SharedChildIdentityPlan = ReturnType<typeof planSharedChildIdentity>;
