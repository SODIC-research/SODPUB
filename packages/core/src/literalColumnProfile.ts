import type { ParsedCsv } from './csv.js';
import { literalCodePointLength } from './literalLength.js';
import { inspectLiteralLexicalValue, type LiteralCharacterSet } from './literalLexical.js';

export const LITERAL_COLUMN_PROFILE_VERSION = 'sodpub-literal-column-profile-1';
function previewValue(value: string) {
  let preview = '', length = 0;
  for (const point of value) { if (length === 120) return { value: preview, truncated: true }; preview += point; length++; }
  return { value: preview, truncated: false };
}

/** Exact, bounded observations only. Suggestions do not define domain validity. */
export function profileLiteralColumn(csv: ParsedCsv, columnIndex: number) {
  if (!Number.isInteger(columnIndex) || columnIndex < 0 || columnIndex >= csv.header.length) throw new Error('Invalid column index');
  const rows = csv.rows.length - 1;
  if (rows > 100000) throw new Error('Column profile exceeds 100000 rows');
  const values = new Map<string, { count: number; firstRow: number }>();
  let empty = 0, codeUnits = 0, minimumLength: number | null = null, maximumLength: number | null = null;
  let asciiDigits = 0, asciiLetters = 0, asciiAlphanumeric = 0, outerWhitespace = 0, leadingZeroDigits = 0;
  for (let index = 1; index < csv.rows.length; index++) {
    const value = csv.rows[index][columnIndex];
    codeUnits += value.length;
    if (codeUnits > 8 * 1024 * 1024) throw new Error('Column profile exceeds 8 Mi UTF-16 code units');
    if (value === '') { empty++; continue; }
    const previous = values.get(value);
    if (previous) previous.count++; else values.set(value, { count: 1, firstRow: index });
    const length = literalCodePointLength(value);
    minimumLength = minimumLength === null ? length : Math.min(minimumLength, length);
    maximumLength = maximumLength === null ? length : Math.max(maximumLength, length);
    const digits = !inspectLiteralLexicalValue(value, { characterSet: 'ascii-digits' }).invalidCharacters;
    if (digits) { asciiDigits++; if (value.length > 1 && value.startsWith('0')) leadingZeroDigits++; }
    if (!inspectLiteralLexicalValue(value, { characterSet: 'ascii-letters' }).invalidCharacters) asciiLetters++;
    if (!inspectLiteralLexicalValue(value, { characterSet: 'ascii-alphanumeric' }).invalidCharacters) asciiAlphanumeric++;
    if (inspectLiteralLexicalValue(value, { noOuterWhitespace: true }).outerWhitespace) outerWhitespace++;
  }
  const ranked = [...values].sort(([a, ac], [b, bc]) => bc.count - ac.count || (a < b ? -1 : a > b ? 1 : 0));
  const nonempty = rows - empty;
  const characterSetDraft: LiteralCharacterSet | null = nonempty === 0 ? null : asciiDigits === nonempty ? 'ascii-digits'
    : asciiLetters === nonempty ? 'ascii-letters' : asciiAlphanumeric === nonempty ? 'ascii-alphanumeric' : null;
  const allowedValuesUnavailable = values.size === 0 ? 'no-nonempty-values' as const
    : values.size > 100 ? 'too-many-values' as const
    : [...values.keys()].some(value => value.length > 500) ? 'value-too-long' as const : null;
  return { methodVersion: LITERAL_COLUMN_PROFILE_VERSION, columnIndex, columnName: csv.header[columnIndex], rows, empty, nonempty,
    distinctNonempty: values.size, repeatedRows: nonempty - values.size,
    minimumLength, maximumLength, asciiDigits, asciiLetters, asciiAlphanumeric, outerWhitespace, leadingZeroDigits, characterSetDraft,
    frequentValues: ranked.slice(0, 20).map(([value, count]) => ({ ...previewValue(value), ...count })),
    allowedValuesDraft: allowedValuesUnavailable === null ? [...values.keys()].sort() : null, allowedValuesUnavailable };
}
