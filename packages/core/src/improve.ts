import { ParsedCsv, writeCsvRows } from "./csv.js";
import { ChangeSuggestion } from "./types.js";
import { uniqueNames } from "./naming.js";
import { ReviewValidationError } from "./reviewDecisions.js";

/** Validate every approved target before writing any improved data. */
export const prepareImprovement = (parsed: ParsedCsv, suggestions: ChangeSuggestion[]) => {
  const sourceHeader = parsed.sourceHeader ?? parsed.header;
  const outputHeader = [...sourceHeader];
  const rows = parsed.records.map((record) => parsed.header.map((column) => record[column] ?? ""));
  const targets = new Set<string>();
  const appliedChanges: ChangeSuggestion[] = [];
  for (const suggestion of suggestions.filter((item) => item.accepted)) {
    const columnIndex = suggestion.columnIndex ?? parsed.header.indexOf(suggestion.column);
    if (!Number.isInteger(columnIndex) || columnIndex < 0 || parsed.header[columnIndex] !== suggestion.column) {
      throw new ReviewValidationError(`Unknown column in suggestion ${suggestion.id}. Reload the review.`);
    }
    const rowIndex = suggestion.rowIndex;
    if (rowIndex !== null && (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= rows.length)) {
      throw new ReviewValidationError(`Unknown row in suggestion ${suggestion.id}.`);
    }
    const target = JSON.stringify([rowIndex, columnIndex]);
    if (targets.has(target)) {
      throw new ReviewValidationError(`Conflicting approved suggestions for the same cell or header (${suggestion.id}). Approve only one proposed final value.`);
    }
    targets.add(target);
    const oldValue = rowIndex === null ? sourceHeader[columnIndex] : rows[rowIndex][columnIndex];
    if (oldValue !== suggestion.oldValue) throw new ReviewValidationError(`Stale source value in suggestion ${suggestion.id}. Reload the review.`);
    if (typeof suggestion.newValue !== "string") throw new ReviewValidationError(`A text value is required for suggestion ${suggestion.id}.`);
    if (suggestion.newValue === oldValue) continue;
    if (rowIndex === null) {
      if (!suggestion.newValue.trim()) throw new ReviewValidationError("An approved column name must not be empty.");
      outputHeader[columnIndex] = suggestion.newValue;
    } else rows[rowIndex][columnIndex] = suggestion.newValue;
    appliedChanges.push({ ...suggestion, columnIndex });
  }
  // Preserve existing duplicates when renaming was rejected. Never invent a
  // second, unapproved rename to resolve a collision caused by an edit.
  for (const change of appliedChanges.filter((item) => item.rowIndex === null)) {
    if (outputHeader.filter((name) => name === change.newValue).length > 1) {
      throw new ReviewValidationError(`Approved header '${change.newValue}' conflicts with another column. Review the column names together.`);
    }
  }
  const header = uniqueNames(outputHeader);
  const records = rows.map((row) => Object.fromEntries(header.map((column, index) => [column, row[index]])));
  return { header, sourceHeader: outputHeader, records, rows, appliedChanges };
};

export const applySuggestions = async (parsed: ParsedCsv, suggestions: ChangeSuggestion[], targetPath: string) => {
  const result = prepareImprovement(parsed, suggestions);
  await writeCsvRows(targetPath, result.sourceHeader, result.rows, parsed.delimiter);
  return result;
};
