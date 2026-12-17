import { studyAssert, studyHash, studyTable, studyText } from './studyBundle.js';

/** Unrated source coordinates, deliberately not a StudyReference or inferred ground truth. */
export function createStudyRatingSheet(bytes: Uint8Array, datasetId: string, rowIdColumn: number) {
  const source = studyTable(bytes);
  studyAssert(studyText(datasetId), 'a dataset ID is required');
  studyAssert(Number.isInteger(rowIdColumn) && rowIdColumn >= 0 && rowIdColumn < source.header.length, 'invalid row ID column');
  studyAssert(source.rows.length > 0, 'rating sheets require at least one data row');
  const ids = source.rows.map(row => row[rowIdColumn]);
  studyAssert(ids.every(studyText) && new Set(ids).size === ids.length, 'row IDs must be non-empty and unique');
  const blank = () => ({ classification: null, acceptedValues: null, origin: null, evidence: null });
  return {
    schemaVersion: 'sodpub-study-rating-sheet-1',
    status: 'unrated', datasetId, sourceSha256: studyHash(bytes), rowIdColumn,
    assessorId: null, completedAt: null, sourceEvidence: [],
    independenceDeclaration: null,
    targets: [
      ...source.header.map((before, columnIndex) => ({ kind: 'header' as const, columnIndex, before, ...blank() })),
      ...source.rows.flatMap(row => row.map((before, columnIndex) => ({ kind: 'cell' as const, rowId: row[rowIdColumn], columnIndex, before, ...blank() })))
    ]
  };
}
