import { ChangeSuggestion, DatasetProfile } from "./types.js";
import { ParsedCsv } from "./csv.js";
import { normalizeHeaderName, uniqueNames } from "./naming.js";

const nextId = (index: number) => `chg_${String(index + 1).padStart(6, "0")}`;

const normalizeBoolean = (value: string) => {
  const trimmed = value.trim().toLowerCase();
  if (["true", "yes", "ja", "j", "1"].includes(trimmed)) return "true";
  if (["false", "no", "nein", "n", "0"].includes(trimmed)) return "false";
  return value;
};

const normalizeDate = (value: string) => {
  const trimmed = value.trim();
  const german = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(trimmed);
  if (german) return `${german[3]}-${german[2]}-${german[1]}`;
  const slash = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (slash) return `${slash[3]}-${slash[2]}-${slash[1]}`;
  return value;
};

const normalizeDecimal = (value: string) => {
  const trimmed = value.trim();
  if (/^[-+]?\d+,\d+$/.test(trimmed)) return trimmed.replace(",", ".");
  return value;
};

const normalizeMissingValue = (value: string) => {
  const trimmed = value.trim().toLowerCase();
  if (["n/a", "na", "null", "none", "-", "--", "keine angabe", "unbekannt"].includes(trimmed)) return "";
  return value;
};

const normalizeGermanThousandsDecimal = (value: string) => {
  const trimmed = value.trim();
  if (/^[-+]?\d{1,3}(\.\d{3})+,\d+$/.test(trimmed)) return trimmed.replace(/\./g, "").replace(",", ".");
  return value;
};

const normalizeIsoDateTimeToDate = (value: string) => {
  const trimmed = value.trim();
  const match = /^(\d{4}-\d{2}-\d{2})[T\s]\d{2}:\d{2}(:\d{2})?/.exec(trimmed);
  return match ? match[1] : value;
};

const normalizeAgsCode = (value: string) => {
  const trimmed = value.trim();
  if (/^\d{1,7}$/.test(trimmed)) return trimmed.padStart(8, "0");
  return value;
};

const looksLikeAgsColumn = (column: string) => /(^|_)(ags|gemeindeschluessel|gemeindeschlüssel|municipality_code|regionalschluessel|regionalschlüssel)($|_)/i.test(column);


export const generateSuggestions = (parsed: ParsedCsv, profile: DatasetProfile): ChangeSuggestion[] => {
  const suggestions: ChangeSuggestion[] = [];
  const sourceHeader = parsed.sourceHeader ?? parsed.header;
  const normalizedHeaders = uniqueNames(sourceHeader.map(normalizeHeaderName));

  parsed.header.forEach((column, index) => {
    const newValue = normalizedHeaders[index];
    if (sourceHeader[index] !== newValue) {
      suggestions.push({
        id: nextId(suggestions.length),
        rowIndex: null,
        column,
        oldValue: sourceHeader[index],
        newValue,
        rule: "header.normalized_snake_case",
        confidence: 0.98,
        accepted: true
      });
    }
  });

  parsed.records.forEach((record, rowIndex) => {
    for (const column of parsed.header) {
      const original = record[column] ?? "";
      const trimmed = original.trim();
      if (original !== trimmed) {
        suggestions.push({
          id: nextId(suggestions.length),
          rowIndex,
          column,
          oldValue: original,
          newValue: trimmed,
          rule: "value.trim_whitespace",
          confidence: 0.99,
          accepted: true
        });
      }
    }
  });

  const columnTypes = new Map(profile.columns.map((column) => [column.name, column.datatype]));
  parsed.records.forEach((record, rowIndex) => {
    for (const column of parsed.header) {
      const datatype = columnTypes.get(column);
      const original = record[column] ?? "";
      let normalized = original;
      let rule = "";
      let confidence = 0.8;
      if (datatype === "boolean") {
        normalized = normalizeBoolean(original);
        rule = "value.normalize_boolean";
        confidence = 0.95;
      }
      if (datatype === "date") {
        normalized = normalizeDate(original);
        rule = "value.normalize_iso_date";
        confidence = 0.9;
      }
      if (datatype === "decimal") {
        normalized = normalizeDecimal(original);
        rule = "value.normalize_decimal_separator";
        confidence = 0.9;
      }
      if (rule && normalized !== original) {
        suggestions.push({
          id: nextId(suggestions.length),
          rowIndex,
          column,
          oldValue: original,
          newValue: normalized,
          rule,
          confidence,
          accepted: true
        });
      }
    }
  });


  parsed.records.forEach((record, rowIndex) => {
    for (const column of parsed.header) {
      const original = record[column] ?? "";
      const missingNormalized = normalizeMissingValue(original);
      if (missingNormalized !== original) {
        suggestions.push({
          id: nextId(suggestions.length),
          rowIndex,
          column,
          oldValue: original,
          newValue: missingNormalized,
          rule: "value.normalize_missing_marker",
          confidence: 0.88,
          accepted: true
        });
      }

      const germanDecimal = normalizeGermanThousandsDecimal(original);
      if (germanDecimal !== original) {
        suggestions.push({
          id: nextId(suggestions.length),
          rowIndex,
          column,
          oldValue: original,
          newValue: germanDecimal,
          rule: "value.normalize_german_thousands_decimal",
          confidence: 0.86,
          accepted: true
        });
      }

      const dateOnly = normalizeIsoDateTimeToDate(original);
      if (dateOnly !== original) {
        suggestions.push({
          id: nextId(suggestions.length),
          rowIndex,
          column,
          oldValue: original,
          newValue: dateOnly,
          rule: "value.normalize_datetime_to_date",
          confidence: 0.84,
          accepted: true
        });
      }

      if (looksLikeAgsColumn(column)) {
        const ags = normalizeAgsCode(original);
        if (ags !== original) {
          suggestions.push({
            id: nextId(suggestions.length),
            rowIndex,
            column,
            oldValue: original,
            newValue: ags,
            rule: "value.normalize_ags_code",
            confidence: 0.82,
            accepted: true
          });
        }
      }
    }
  });

  // One explicit before/after proposal per target. Reviewers approve the whole
  // visible change; no accepted transformation can be silently shadowed.
  const transforms: Record<string, (value: string) => string> = {
    "value.trim_whitespace": (value) => value.trim(),
    "value.normalize_boolean": normalizeBoolean,
    "value.normalize_iso_date": normalizeDate,
    "value.normalize_decimal_separator": normalizeDecimal,
    "value.normalize_missing_marker": normalizeMissingValue,
    "value.normalize_german_thousands_decimal": normalizeGermanThousandsDecimal,
    "value.normalize_datetime_to_date": normalizeIsoDateTimeToDate,
    "value.normalize_ags_code": normalizeAgsCode
  };
  const groups = new Map<string, ChangeSuggestion[]>();
  for (const suggestion of suggestions) {
    const key = JSON.stringify([suggestion.rowIndex, suggestion.column]);
    groups.set(key, [...(groups.get(key) ?? []), suggestion]);
  }
  return [...groups.values()].map((group, index) => {
    const first = group[0];
    let newValue = first.oldValue;
    const rules: string[] = [];
    for (const suggestion of group) {
      const next = first.rowIndex === null ? suggestion.newValue : transforms[suggestion.rule](newValue);
      if (next !== newValue) rules.push(suggestion.rule);
      newValue = next;
    }
    const columnIndex = parsed.header.indexOf(first.column);
    return {
      ...first, id: nextId(index), columnIndex, columnTitle: sourceHeader[columnIndex],
      newValue, rule: rules[rules.length - 1] ?? first.rule, rules,
      confidence: Math.min(...group.map((suggestion) => suggestion.confidence)),
      accepted: false,
      rationale: `Proposed rules: ${rules.join(", ")}`
    };
  });
};
