export type ReviewDecision = {
  suggestionId: string;
  accepted: boolean;
  rationale?: string;
  newValue?: string;
  applied?: boolean;
};

export type ReviewSuggestion = {
  id: string;
  column: string;
  columnIndex?: number;
  columnTitle?: string;
  rowIndex: number | null;
  oldValue: string;
  newValue: string;
  rule: string;
  rules?: string[];
  rationale?: string;
  confidence: number;
  reviewDecision?: ReviewDecision;
};

export type ReviewDraft = { accepted: boolean | null; rationale: string; newValue: string };
export type ReviewDrafts = Record<string, ReviewDraft>;

export const initialReviewDrafts = (suggestions: ReviewSuggestion[]): ReviewDrafts => Object.fromEntries(suggestions.map((suggestion) => [suggestion.id, {
  accepted: suggestion.reviewDecision?.accepted ?? null,
  rationale: suggestion.reviewDecision?.rationale ?? "",
  newValue: suggestion.reviewDecision?.newValue ?? suggestion.newValue
}]));
