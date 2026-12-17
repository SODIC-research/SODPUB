import { ChangeSuggestion, ReviewDecision } from "./types.js";
import { unattendedReviewDecision } from "./reviewPolicy.js";

export const createReviewDecisionLedger = (suggestions: ChangeSuggestion[], decisions: ReviewDecision[] | null, mode?: "automatic" | "human-review") => {
  const decisionMap = new Map((decisions ?? []).map((decision) => [decision.suggestionId, decision]));
  return {
    schemaVersion: "sodpub-review-decision-ledger-1.1.0",
    generatedAt: new Date().toISOString(),
    mode: mode ?? (decisions === null ? "automatic" : "human-review"),
    entries: suggestions.map((suggestion) => {
      const decision = decisions === null ? unattendedReviewDecision(suggestion, "automatic") : decisionMap.get(suggestion.id);
      const finalNewValue = decision?.newValue ?? suggestion.newValue;
      return {
        suggestionId: suggestion.id,
        rule: suggestion.rule,
        rowIndex: suggestion.rowIndex,
        column: suggestion.column,
        columnIndex: suggestion.columnIndex,
        columnTitle: suggestion.columnTitle,
        rules: suggestion.rules ?? [suggestion.rule],
        oldValue: suggestion.oldValue,
        proposedNewValue: suggestion.newValue,
        finalNewValue,
        accepted: decision?.accepted ?? false,
        rationale: decision?.rationale ?? "No explicit decision",
        confidence: suggestion.confidence,
        valueEditedDuringReview: finalNewValue !== suggestion.newValue
      };
    })
  };
};

export const createReviewSummary = (reviewedSuggestions: ChangeSuggestion[]) => {
  const accepted = reviewedSuggestions.filter((suggestion) => suggestion.accepted);
  const rejected = reviewedSuggestions.filter((suggestion) => !suggestion.accepted);
  const edited = reviewedSuggestions.filter((suggestion) => suggestion.rationale?.includes("New value edited during review"));
  const rationaleCoverage = reviewedSuggestions.length === 0
    ? 1
    : reviewedSuggestions.filter((suggestion) => Boolean(suggestion.rationale?.trim())).length / reviewedSuggestions.length;
  const lowConfidenceAccepted = accepted.filter((suggestion) => suggestion.confidence < 0.8);
  return {
    schemaVersion: "sodpub-review-summary-1.1.0",
    generatedAt: new Date().toISOString(),
    totalSuggestions: reviewedSuggestions.length,
    accepted: accepted.length,
    rejected: rejected.length,
    editedDuringReview: edited.length,
    rationaleCoverage: Number(rationaleCoverage.toFixed(3)),
    lowConfidenceAccepted: lowConfidenceAccepted.length,
    reviewRiskLevel: lowConfidenceAccepted.length > 0 || rationaleCoverage < 1 ? "medium" : "low",
    interpretation: "The review summary describes documented human decisions. It does not evaluate whether a decision was semantically correct."
  };
};

export const createManualReviewRequirements = () => ({
  schemaVersion: "sodpub-manual-review-requirements-1.1.0",
  generatedAt: new Date().toISOString(),
  policy: [
    {
      ruleType: "technical-normalization",
      examples: ["header-normalization", "encoding-fix", "delimiter-fix"],
      defaultMode: "automatic",
      rationaleRequired: false
    },
    {
      ruleType: "value-normalization",
      examples: ["boolean-normalization", "date-normalization", "decimal-normalization"],
      defaultMode: "human-review",
      rationaleRequired: true
    },
    {
      ruleType: "semantic-enrichment",
      examples: ["unit interpretation", "category mapping", "identifier selection"],
      defaultMode: "human-review",
      rationaleRequired: true
    },
    {
      ruleType: "metadata-generation",
      examples: ["license", "publisher", "spatial coverage", "temporal coverage"],
      defaultMode: "human-review",
      rationaleRequired: true
    }
  ]
});
