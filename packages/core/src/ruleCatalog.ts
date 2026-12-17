import { ChangeSuggestion, QualityReport } from "./types.js";

export type RuleCatalogEntry = {
  id: string;
  layer: "technical" | "semantic" | "metadata" | "provenance";
  title: string;
  description: string;
  standardReference: string;
  automationLevel: "automatic" | "human-review" | "report-only";
  riskLevel: "low" | "medium" | "high";
};

export const ruleCatalog: RuleCatalogEntry[] = [
  {
    id: "header.normalized_snake_case",
    layer: "technical",
    title: "Normalize CSV header names",
    description: "Converts non-portable column names into stable snake_case identifiers while preserving the original names in the changeset.",
    standardReference: "CSV on the Web metadata model and general tabular data publishing practice",
    automationLevel: "human-review",
    riskLevel: "low"
  },
  {
    id: "value.trim_whitespace",
    layer: "technical",
    title: "Trim surrounding whitespace",
    description: "Removes leading and trailing whitespace from cell values without changing the semantic value.",
    standardReference: "CSV normalization best practice",
    automationLevel: "automatic",
    riskLevel: "low"
  },
  {
    id: "value.normalize_boolean",
    layer: "semantic",
    title: "Normalize boolean values",
    description: "Maps common yes/no variants to true and false values.",
    standardReference: "CSVW datatype normalization",
    automationLevel: "human-review",
    riskLevel: "medium"
  },
  {
    id: "metadata.csvw.generate",
    layer: "metadata",
    title: "Generate CSVW table metadata",
    description: "Creates machine-readable column metadata, datatype descriptions and table annotations.",
    standardReference: "W3C CSV on the Web",
    automationLevel: "automatic",
    riskLevel: "low"
  },
  {
    id: "metadata.dcat.generate",
    layer: "metadata",
    title: "Generate DCAT dataset metadata",
    description: "Creates RDF metadata for dataset catalogue interoperability.",
    standardReference: "W3C DCAT / DCAT-AP.de",
    automationLevel: "automatic",
    riskLevel: "low"
  },
  {
    id: "provenance.prov-o.generate",
    layer: "provenance",
    title: "Generate PROV-O evidence",
    description: "Documents the process execution, transformation activities and approved changes as RDF provenance.",
    standardReference: "W3C PROV-O",
    automationLevel: "automatic",
    riskLevel: "low"
  }
];

export const summarizeRuleResults = (suggestions: ChangeSuggestion[]) => {
  const byRule = new Map<string, { rule: string; suggested: number; accepted: number; rejected: number; averageConfidence: number }>();
  for (const suggestion of suggestions) {
    const current = byRule.get(suggestion.rule) ?? { rule: suggestion.rule, suggested: 0, accepted: 0, rejected: 0, averageConfidence: 0 };
    current.suggested += 1;
    current.accepted += suggestion.accepted ? 1 : 0;
    current.rejected += suggestion.accepted ? 0 : 1;
    current.averageConfidence += suggestion.confidence;
    byRule.set(suggestion.rule, current);
  }
  return Array.from(byRule.values()).map((entry) => ({
    ...entry,
    averageConfidence: entry.suggested === 0 ? 0 : Number((entry.averageConfidence / entry.suggested).toFixed(3))
  }));
};

export const createQualityDelta = (before: QualityReport, after: QualityReport) => ({
  overall: Number((after.overall - before.overall).toFixed(3)),
  technical: Number((after.technical - before.technical).toFixed(3)),
  completeness: Number((after.completeness - before.completeness).toFixed(3)),
  consistency: Number((after.consistency - before.consistency).toFixed(3)),
  metadata: Number((after.metadata - before.metadata).toFixed(3))
});
