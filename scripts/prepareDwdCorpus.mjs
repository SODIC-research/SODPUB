import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

const hash = value => createHash('sha256').update(value).digest('hex');
const seed = 'sodpub-corpus-pilot-v1';
const fields = ['STATIONS_ID', 'MESS_DATUM', 'QN_3', 'FX', 'FM'];
const requireValue = (condition, message) => { if (!condition) throw new Error(message); };

/** Fixed K4 acquisition rule, not a general dataset cleaner or a reference generator. */
export function prepareDwdSample(bytes) {
  requireValue(bytes.every(byte => byte < 128), 'Expected ASCII DWD observation table; do not guess its encoding');
  const records = parse(bytes, { delimiter: ';', bom: false, skip_empty_lines: false });
  requireValue(records.length > 1, 'Missing observation rows');
  const [header, ...rows] = records;
  const indices = fields.map(field => {
    const matching = header.map((name, index) => name.trim() === field ? index : -1).filter(index => index >= 0);
    requireValue(matching.length === 1, 'Missing or duplicate field: ' + field);
    return matching[0];
  });
  const sourceSha256 = hash(bytes);
  const dates = new Set();
  const eligible = [];
  rows.forEach((row, index) => {
    requireValue(row[indices[0]].trim() === '11', 'Unexpected station ID');
    const date = row[indices[1]].trim();
    requireValue(/^\d{8}$/.test(date), 'Invalid date code');
    const iso = date.slice(0, 4) + '-' + date.slice(4, 6) + '-' + date.slice(6);
    requireValue(Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().slice(0, 10) === iso, 'Invalid calendar date');
    if (date < '20240101' || date > '20241231') return;
    requireValue(!dates.has(date), 'Duplicate eligible station/date'); dates.add(date);
    const rowNumber = index + 1;
    eligible.push({ rowNumber, date, rank: hash(JSON.stringify([seed, sourceSha256, rowNumber])), values: indices.map(column => row[column]) });
  });
  requireValue(eligible.length > 0, 'No observations for 2024');
  const selected = [...eligible].sort((a, b) => a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : a.rowNumber - b.rowNumber)
    .slice(0, 20).sort((a, b) => a.rowNumber - b.rowNumber);
  const outputRows = selected.map(row => ['K4-00011-' + row.rowNumber, ...row.values]);
  const outputHeader = ['study_row_id', ...indices.map(index => header[index])];
  const csv = stringify([outputHeader, ...outputRows], { delimiter: ';', record_delimiter: '\n' });
  requireValue(JSON.stringify(parse(csv, { delimiter: ';' })) === JSON.stringify([outputHeader, ...outputRows]), 'CSV serialization changed a value');
  return { csv, manifest: {
    schemaVersion: 'sodpub-dwd-sample-1', status: 'candidate-awaiting-independent-assessment',
    datasetId: 'K4-dwd-00011-wind-2024', sourceSha256, outputSha256: hash(csv), seed,
    algorithm: 'SHA256(UTF8(JSON.stringify([seed, sourceSha256, originalDataRowNumber]))); lowest 20 hashes; restore source order',
    sourceEncoding: 'ASCII verified; output UTF-8', sourceDelimiter: ';', sourceRows: rows.length,
    stationId: '00011', period: ['20240101', '20241231'], eligibleRows: eligible.length, selectedRows: selected.length,
    columns: fields.map((field, i) => ({ field, sourceIndex: indices[i], preservedHeader: header[indices[i]] })),
    transformations: ['Select station 11 rows in 2024', 'Select five documented wind fields', 'Deterministic row selection',
      'Prepend immutable study_row_id from original data row number', 'Serialize UTF-8 semicolon CSV with LF; preserve original field strings and headers'],
    rows: selected.map((row, index) => ({ outputRow: index + 1, studyRowId: outputRows[index][0], originalDataRow: row.rowNumber, date: row.date, selectionHash: row.rank })),
    independentReferences: null, injectedDefects: false
  } };
}

async function main() {
  const args = process.argv.slice(2);
  requireValue(args.length === 2, 'Usage: node scripts/prepareDwdCorpus.mjs <extracted-product.txt> <new-output-directory>');
  const bytes = await readFile(args[0]);
  const result = prepareDwdSample(bytes);
  const scriptSha256 = hash(await readFile(fileURLToPath(import.meta.url)));
  const dependencyLockSha256 = hash(await readFile(new URL('../package-lock.json', import.meta.url)));
  const manifest = { ...result.manifest, sourceFile: path.basename(args[0]), implementation: { scriptSha256, dependencyLockSha256, node: process.version } };
  // mkdir without recursive intentionally refuses an existing evidence directory.
  await mkdir(args[1]);
  await writeFile(path.join(args[1], 'source.csv'), result.csv, { encoding: 'utf8', flag: 'wx' });
  await writeFile(path.join(args[1], 'selection.json'), JSON.stringify(manifest, null, 2) + '\n', { encoding: 'utf8', flag: 'wx' });
  console.log(JSON.stringify({ status: manifest.status, datasetId: manifest.datasetId, eligibleRows: manifest.eligibleRows,
    selectedRows: manifest.selectedRows, outputSha256: manifest.outputSha256, outputDirectory: path.resolve(args[1]) }, null, 2));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 2; });
}
