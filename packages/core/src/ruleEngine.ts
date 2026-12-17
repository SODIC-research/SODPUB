import { ChangeSuggestion } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export type RuleDefinition = {
  ruleId: string;
  label: string;
  category: "technical" | "structural" | "value-normalization" | "semantic" | "metadata" | "governance";
  automationMode: "automatic" | "human-review" | "report-only";
  defaultSeverity: "low" | "medium" | "high";
  description: string;
  evidenceRequired: string[];
  examples: string[];
};

export const ruleDefinitions: RuleDefinition[] = [
  {
    ruleId: "header.normalized_snake_case",
    label: "Normalize headers to snake_case",
    category: "structural",
    automationMode: "human-review",
    defaultSeverity: "low",
    description: "Suggest stable machine-readable column names while preserving the original file as evidence.",
    evidenceRequired: ["original header", "proposed header", "review decision"],
    examples: ["Accident Date -> accident_date", "Municipality Code -> municipality_code"]
  },
  {
    ruleId: "value.trim_whitespace",
    label: "Trim surrounding whitespace",
    category: "technical",
    automationMode: "automatic",
    defaultSeverity: "low",
    description: "Remove leading and trailing whitespace from cell values.",
    evidenceRequired: ["old value", "new value", "row index"],
    examples: ["  Chemnitz  -> Chemnitz"]
  },
  {
    ruleId: "value.normalize_boolean",
    label: "Normalize boolean values",
    category: "value-normalization",
    automationMode: "human-review",
    defaultSeverity: "medium",
    description: "Map common multilingual boolean encodings to true/false.",
    evidenceRequired: ["old value", "new value", "datatype inference", "review decision"],
    examples: ["ja -> true", "nein -> false", "1 -> true"]
  },
  {
    ruleId: "value.normalize_iso_date",
    label: "Normalize dates to ISO 8601",
    category: "value-normalization",
    automationMode: "human-review",
    defaultSeverity: "medium",
    description: "Convert recognized date formats to ISO 8601 date strings.",
    evidenceRequired: ["old value", "new value", "datatype inference", "review decision"],
    examples: ["31.01.2026 -> 2026-01-31"]
  },
  {
    ruleId: "value.normalize_decimal_separator",
    label: "Normalize decimal separator",
    category: "value-normalization",
    automationMode: "human-review",
    defaultSeverity: "medium",
    description: "Convert comma decimals to dot decimals for machine-readable numerical processing.",
    evidenceRequired: ["old value", "new value", "datatype inference", "review decision"],
    examples: ["12,5 -> 12.5"]
  },
  {
    ruleId: "semantic.value_mapping",
    label: "Semantic value mapping",
    category: "semantic",
    automationMode: "human-review",
    defaultSeverity: "high",
    description: "Map values to controlled vocabularies or external identifiers only when domain evidence is available.",
    evidenceRequired: ["source value", "target value", "vocabulary reference", "review rationale"],
    examples: ["local category -> EU Data Theme"]
  }
];

export const createRuleRegistry = () => ({
  schemaVersion: "sodpub-rule-registry-1.10.0",
  generatedAt: new Date().toISOString(),
  ruleCount: ruleDefinitions.length,
  rules: ruleDefinitions
});

const definitionFor = (ruleId: string) => ruleDefinitions.find((rule) => rule.ruleId === ruleId) ?? {
  ruleId,
  label: ruleId,
  category: "governance" as const,
  automationMode: "human-review" as const,
  defaultSeverity: "medium" as const,
  description: "Rule was observed in suggestions but is not yet part of the static rule registry.",
  evidenceRequired: ["suggestion", "review decision"],
  examples: []
};

export const createRuleExecutionTrace = (suggestions: ChangeSuggestion[]) => ({
  schemaVersion: "sodpub-rule-execution-trace-1.10.0",
  generatedAt: new Date().toISOString(),
  suggestionCount: suggestions.length,
  executions: suggestions.map((suggestion, index) => {
    const definition = definitionFor(suggestion.rule);
    return {
      order: index + 1,
      suggestionId: suggestion.id,
      ruleId: suggestion.rule,
      category: definition.category,
      automationMode: definition.automationMode,
      severity: suggestion.confidence < 0.8 ? "high" : definition.defaultSeverity,
      rowIndex: suggestion.rowIndex,
      column: suggestion.column,
      oldValue: suggestion.oldValue,
      newValue: suggestion.newValue,
      confidence: suggestion.confidence,
      accepted: suggestion.accepted,
      rationale: suggestion.rationale ?? null
    };
  })
});

export const createRuleExplainabilityReport = (suggestions: ChangeSuggestion[]) => {
  const grouped = new Map<string, ChangeSuggestion[]>();
  for (const suggestion of suggestions) {
    grouped.set(suggestion.rule, [...(grouped.get(suggestion.rule) ?? []), suggestion]);
  }

  return {
    schemaVersion: "sodpub-rule-explainability-report-1.10.0",
    generatedAt: new Date().toISOString(),
    rules: Array.from(grouped.entries()).map(([ruleId, items]) => {
      const definition = definitionFor(ruleId);
      const accepted = items.filter((item) => item.accepted).length;
      const avgConfidence = items.length === 0 ? 0 : items.reduce((sum, item) => sum + item.confidence, 0) / items.length;
      return {
        ruleId,
        label: definition.label,
        category: definition.category,
        automationMode: definition.automationMode,
        description: definition.description,
        proposedChanges: items.length,
        acceptedChanges: accepted,
        rejectedChanges: items.length - accepted,
        averageConfidence: round(avgConfidence),
        evidenceRequired: definition.evidenceRequired,
        examples: definition.examples
      };
    })
  };
};

export const createAutomationDecisionMatrix = (suggestions: ChangeSuggestion[]) => {
  const rows = suggestions.map((suggestion) => {
    const definition = definitionFor(suggestion.rule);
    const humanReviewRequired = definition.automationMode === "human-review" || suggestion.confidence < 0.8 || definition.category === "semantic";
    return {
      suggestionId: suggestion.id,
      ruleId: suggestion.rule,
      category: definition.category,
      defaultAutomationMode: definition.automationMode,
      confidence: suggestion.confidence,
      accepted: suggestion.accepted,
      humanReviewRequired,
      reason: humanReviewRequired
        ? "Semantic, low-confidence, or review-controlled transformation."
        : "Technical high-confidence transformation."
    };
  });

  return {
    schemaVersion: "sodpub-automation-decision-matrix-1.10.0",
    generatedAt: new Date().toISOString(),
    totalSuggestions: suggestions.length,
    humanReviewRequired: rows.filter((row) => row.humanReviewRequired).length,
    automaticEligible: rows.filter((row) => !row.humanReviewRequired).length,
    rows
  };
};

export const createRulePluginContract = () => ({
  schemaVersion: "sodpub-rule-plugin-contract-1.10.0",
  generatedAt: new Date().toISOString(),
  pluginInterface: {
    name: "SodpubRulePlugin",
    requiredFields: [
      "ruleId",
      "label",
      "category",
      "automationMode",
      "defaultSeverity",
      "evaluate(parsedCsv, profile)"
    ],
    suggestionOutputContract: {
      id: "string",
      rowIndex: "number|null",
      column: "string",
      oldValue: "string",
      newValue: "string",
      rule: "string",
      confidence: "number between 0 and 1",
      accepted: "boolean default false until review"
    }
  },
  safetyRequirements: [
    "Rules must not mutate the original dataset directly.",
    "Rules must produce suggestions first.",
    "Semantic rules must default to human-review.",
    "Rules must include deterministic identifiers or deterministic ordering.",
    "Rules should include evidence explaining old and new values."
  ]
});
