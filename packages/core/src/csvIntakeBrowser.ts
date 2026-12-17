import { parse } from 'csv-parse/browser/esm/sync';
import { inspectCsvIntakeStructure, type CsvIntakeDelimiter } from './csvIntake.js';
/** Core owns the existing csv-parse dependency; the frontend worker uses its browser distribution. */
export const inspectBrowserCsvIntake = (bytes: Uint8Array, delimiter: CsvIntakeDelimiter) => inspectCsvIntakeStructure(bytes, delimiter, parse);
