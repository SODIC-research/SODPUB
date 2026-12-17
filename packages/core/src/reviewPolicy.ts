import type { ChangeSuggestion, ReviewDecision } from "./types.js";

/** Composed proposals are atomic: a lossy step protects the whole proposal. */
export const requiresIndividualReview = (suggestion: Pick<ChangeSuggestion, "rule" | "rules">): boolean =>
  suggestion.rule === "value.normalize_datetime_to_date"
  || Boolean(suggestion.rules?.includes("value.normalize_datetime_to_date"));

export const unattendedReviewDecision = (
  suggestion: Pick<ChangeSuggestion, "id" | "rule" | "rules">,
  mode: "automatic" | "bulk"
): ReviewDecision => ({
  suggestionId: suggestion.id,
  accepted: !requiresIndividualReview(suggestion),
  rationale: requiresIndividualReview(suggestion)
    ? "Original value preserved: datetime-to-date reduction requires an individual decision because it discards time and timezone information."
    : mode === "automatic" ? "Auto-approved by local SODPUB runner" : "Accepted through SODPUB review API"
});
