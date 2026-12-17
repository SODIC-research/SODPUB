import { parse } from 'csv-parse/browser/esm/sync';
import { compareCsvChange, type CsvChangeDigest } from './csvChange.js';
export const compareBrowserCsvChange = (input: Parameters<typeof compareCsvChange>[0], digest: CsvChangeDigest) => compareCsvChange(input, parse, digest);
