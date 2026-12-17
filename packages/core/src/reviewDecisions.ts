import type { ChangeSuggestion, ReviewDecision } from "./types.js";

export class ReviewValidationError extends Error {
  constructor(message: string) { super(message); this.name = "ReviewValidationError"; }
}

/** Validate untrusted API input before it reaches the ledger or pipeline. */
export const validateReviewDecisions = (suggestions: ChangeSuggestion[], input: unknown): ReviewDecision[] => {
  if (!Array.isArray(input)) throw new ReviewValidationError("Provide a decisions array.");
  const known = new Map<string, ChangeSuggestion>();
  for (const suggestion of suggestions) if (!known.has(suggestion.id)) known.set(suggestion.id, suggestion);
  const seen = new Set<string>();
  return input.map((item: unknown) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new ReviewValidationError("Each decision must be an object.");
    const decision = item as Record<string, unknown>;
    if (typeof decision.suggestionId !== "string" || !known.has(decision.suggestionId)) throw new ReviewValidationError("Unknown suggestion ID. Reload the review.");
    if (seen.has(decision.suggestionId)) throw new ReviewValidationError(`Duplicate decision for ${decision.suggestionId}.`);
    seen.add(decision.suggestionId);
    if (typeof decision.accepted !== "boolean") throw new ReviewValidationError(`accepted must be true or false for ${decision.suggestionId}.`);
    if (decision.rationale !== undefined && typeof decision.rationale !== "string") throw new ReviewValidationError("A rationale must be text.");
    if (decision.newValue !== undefined && typeof decision.newValue !== "string") throw new ReviewValidationError("An edited value must be text, including an empty string when intended.");
    const suggestion = known.get(decision.suggestionId)!;
    if (decision.accepted && decision.newValue !== undefined && decision.newValue !== suggestion.newValue && !(typeof decision.rationale === "string" && decision.rationale.trim())) {
      throw new ReviewValidationError("Explain an edited proposed value in the rationale.");
    }
    return {
      suggestionId: decision.suggestionId, accepted: decision.accepted,
      ...(typeof decision.rationale === "string" ? { rationale: decision.rationale.trim() } : {}),
      ...(typeof decision.newValue === "string" ? { newValue: decision.newValue } : {})
    };
  });
};
