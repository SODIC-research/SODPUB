import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

const hash = value => createHash('sha256').update(value).digest('hex');
const seed = 'sodpub-corpus-pilot-v1';
const fields = ['ULAND', 'UMONAT', 'USTUNDE', 'UWOCHENTAG', 'UKATEGORIE', 'UART'];
const ensure = (condition, message) => { if (!condition) throw new Error(message); };

/** Fixed K5 cohort/selection; values and their possible defects are never repaired or ranked. */
export function prepareAccidentSample(bytes) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const records = parse(text, { delimiter: ';', bom: true, skip_empty_lines: false });
  ensure(records.length > 1, 'Missing accident observations');
  const [header, ...rows] = records;
  const indexOf = field => {
    const positions = header.map((name, index) => name === field ? index : -1).filter(index => index >= 0);
    ensure(positions.length === 1, 'Missing or duplicate field: ' + field);
    return positions[0];
  };
  const indices = fields.map(indexOf), yearIndex = indexOf('UJAHR'), recordIdIndex = indexOf('UIDENTSTLAE');
  const sourceSha256 = hash(bytes);
  const eligible = [];
  rows.forEach((row, index) => {
    if (row[indices[0]].trim() !== '14' || row[yearIndex].trim() !== '2024') return;
    const originalDataRow = index + 1;
    eligible.push({ originalDataRow, originalRecordId: row[recordIdIndex],
      selectionHash: hash(JSON.stringify([seed, sourceSha256, originalDataRow])), values: indices.map(column => row[column]) });
  });
  ensure(eligible.length > 0, 'No Saxony observations in 2024');
  const selected = [...eligible].sort((a, b) => a.selectionHash < b.selectionHash ? -1 : a.selectionHash > b.selectionHash ? 1 : a.originalDataRow - b.originalDataRow)
    .slice(0, 20).sort((a, b) => a.originalDataRow - b.originalDataRow);
  const outputRows = selected.map(row => ['K5-SN-2024-' + row.originalDataRow, ...row.values]);
  const outputHeader = ['study_row_id', ...indices.map(index => header[index])];
  const csv = stringify([outputHeader, ...outputRows], { delimiter: ';', record_delimiter: '\n' });
  ensure(JSON.stringify(parse(csv, { delimiter: ';' })) === JSON.stringify([outputHeader, ...outputRows]), 'Serialization changed values');
  return { csv, manifest: { schemaVersion: 'sodpub-accident-sample-1', status: 'candidate-awaiting-independent-assessment',
    datasetId: 'K5-unfallatlas-sachsen-2024', sourceSha256, outputSha256: hash(csv), seed,
    algorithm: 'SHA256(UTF8(JSON.stringify([seed, sourceSha256, originalDataRowNumber]))); lowest 20 hashes; restore source order',
    sourceEncoding: 'UTF-8 strictly decoded', sourceDelimiter: ';', sourceRows: rows.length,
    filter: { ULAND: '14', UJAHR: '2024' }, eligibleRows: eligible.length, selectedRows: selected.length,
    columns: fields.map((field, i) => ({ field, sourceIndex: indices[i], preservedHeader: header[indices[i]] })),
    transformations: ['Select ULAND=14 and UJAHR=2024', 'Select six planned categorical fields', 'Deterministic row selection',
      'Prepend immutable study_row_id from original data row number', 'Serialize UTF-8 semicolon CSV with LF; preserve selected field strings and headers'],
    rows: selected.map((row, index) => ({ outputRow: index + 1, studyRowId: outputRows[index][0], originalDataRow: row.originalDataRow,
      originalRecordId: row.originalRecordId, selectionHash: row.selectionHash })), independentReferences: null, injectedDefects: false } };
}

async function main() {
  const args = process.argv.slice(2);
  ensure(args.length === 2, 'Usage: node scripts/prepareAccidentCorpus.mjs <original.csv> <new-output-directory>');
  const result = prepareAccidentSample(await readFile(args[0]));
  const manifest = { ...result.manifest, sourceFile: path.basename(args[0]), implementation: {
    scriptSha256: hash(await readFile(fileURLToPath(import.meta.url))),
    dependencyLockSha256: hash(await readFile(new URL('../package-lock.json', import.meta.url))), node: process.version } };
  await mkdir(args[1]);
  await writeFile(path.join(args[1], 'source.csv'), result.csv, { encoding: 'utf8', flag: 'wx' });
  await writeFile(path.join(args[1], 'selection.json'), JSON.stringify(manifest, null, 2) + '\n', { encoding: 'utf8', flag: 'wx' });
  console.log(JSON.stringify({ status: manifest.status, datasetId: manifest.datasetId, sourceRows: manifest.sourceRows,
    eligibleRows: manifest.eligibleRows, selectedRows: manifest.selectedRows, outputSha256: manifest.outputSha256 }, null, 2));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 2; });
}
