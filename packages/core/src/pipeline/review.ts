import { validateReviewDecisions } from '../reviewDecisions.js';
import { unattendedReviewDecision } from '../reviewPolicy.js';
import type { ChangeSuggestion, ReviewDecision } from '../types.js';

export const applyReviewDecisions = (suggestions: ChangeSuggestion[], decisions: ReviewDecision[] | null) => {
  if (!decisions) return suggestions.map((suggestion) => {
    const { accepted, rationale } = unattendedReviewDecision(suggestion, "automatic");
    return { ...suggestion, accepted, rationale };
  });
  const decisionMap = new Map(validateReviewDecisions(suggestions, decisions).map((decision) => [decision.suggestionId, decision]));
  return suggestions.map((suggestion) => {
    const decision = decisionMap.get(suggestion.id);
    if (!decision) return { ...suggestion, accepted: false, rationale: "No explicit approval" };
    const newValueEdited = typeof decision.newValue === "string" && decision.newValue !== suggestion.newValue;
    const rationale = [
      decision.rationale ?? "Reviewed through SODPUB review decision",
      newValueEdited ? "New value edited during review" : ""
    ].filter(Boolean).join("; ");
    return {
      ...suggestion,
      accepted: decision.accepted,
      newValue: typeof decision.newValue === "string" ? decision.newValue : suggestion.newValue,
      rationale
    };
  });
};
