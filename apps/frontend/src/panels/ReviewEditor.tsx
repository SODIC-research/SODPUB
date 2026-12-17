import React from "react";
import { requiresIndividualReview } from "../../../../packages/core/src/reviewPolicy.js";
import type { TFunction } from "../i18n.js";
import type { ReviewDecision, ReviewDraft, ReviewDrafts, ReviewSuggestion } from "../review.js";

type Props = {
  suggestions: ReviewSuggestion[];
  drafts: ReviewDrafts;
  onChange: (id: string, patch: Partial<ReviewDraft>) => void;
  onSetAll: (accepted: boolean) => void;
  onSubmit: (decisions: ReviewDecision[]) => Promise<void>;
  canReview: boolean;
  completed: boolean;
  busy: boolean;
  blocked?: boolean;
  loading: boolean;
  error: string | null;
  t: TFunction;
};

export default function ReviewEditor({ suggestions, drafts, onChange, onSetAll, onSubmit, canReview, completed, busy, blocked, loading, error, t }: Props) {
  const pending = suggestions.filter((suggestion) => drafts[suggestion.id]?.accepted == null).length;
  const missingRationale = suggestions.some((suggestion) => {
    const draft = drafts[suggestion.id];
    return draft?.accepted === true && draft.newValue !== suggestion.newValue && !draft.rationale.trim();
  });
  const disabled = !canReview || busy || Boolean(blocked) || loading || Boolean(error);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (disabled || pending || missingRationale) return;
    // The parent reports submission failures and keeps this draft intact.
    await onSubmit(suggestions.map((suggestion) => {
      const draft = drafts[suggestion.id];
      return { suggestionId: suggestion.id, accepted: draft.accepted === true, rationale: draft.rationale,
        ...(draft.accepted && draft.newValue !== suggestion.newValue ? { newValue: draft.newValue } : {}) };
    }));
  };
  return (
    <form className="reviewEditor" onSubmit={submit} aria-label={t("review.form")}>
      {loading && <p role="status">{t("review.loading")}</p>}
      {error && <p role="alert">{error}</p>}
      {completed && <p className="reviewSaved" role="status">{t("review.saved")}</p>}
      {!loading && !error && canReview && <>
        <p>{t("review.instructions")}</p>
        {suggestions.some(requiresIndividualReview) && <p>{t("review.individualBulkHint")}</p>}
        <div className="buttonRow">
          <button type="button" disabled={disabled || !suggestions.length} onClick={() => onSetAll(true)}>{t("review.selectAll")}</button>
          <button type="button" disabled={disabled || !suggestions.length} onClick={() => onSetAll(false)}>{t("review.rejectAll")}</button>
        </div>
        <p role="status" aria-live="polite">{pending} {t("review.pending")}</p>
      </>}
      {!loading && !error && !suggestions.length && <p>{t("review.empty")}</p>}
      {!loading && !error && suggestions.map((suggestion) => {
        const draft = drafts[suggestion.id] ?? { accepted: null, rationale: "", newValue: suggestion.newValue };
        const needsNote = draft.accepted === true && draft.newValue !== suggestion.newValue && !draft.rationale.trim();
        return <fieldset key={suggestion.id} className="reviewSuggestion" data-suggestion-id={suggestion.id} disabled={disabled}>
          <legend>{suggestion.columnTitle || suggestion.column || t("review.unnamedColumn")} · {t("review.column")} {(suggestion.columnIndex ?? 0) + 1} · {suggestion.rowIndex === null ? t("review.header") : `${t("review.record")} ${suggestion.rowIndex + 1}`}</legend>
          <div className="reviewValueGrid">
            <div><span>{t("review.original")}</span><pre className="reviewOriginal">{suggestion.oldValue || t("review.emptyValue")}</pre></div>
            <label>{t("review.proposed")}<textarea value={draft.newValue} rows={2} onChange={(event) => onChange(suggestion.id, { newValue: event.target.value })} /></label>
          </div>
          <small>{t("review.rules")}: {(suggestion.rules ?? [suggestion.rule]).join(", ")}</small>
          {requiresIndividualReview(suggestion) && <p className="reviewError">{t("review.timestampReduction")}</p>}
          <div className="reviewDecisionRow">
            <button type="button" aria-pressed={draft.accepted === true} onClick={() => onChange(suggestion.id, { accepted: true })}>{t("review.accept")}</button>
            <button type="button" aria-pressed={draft.accepted === false} onClick={() => onChange(suggestion.id, { accepted: false })}>{t("review.reject")}</button>
          </div>
          <label>{t("review.note")}<textarea value={draft.rationale} rows={2} aria-invalid={needsNote} onChange={(event) => onChange(suggestion.id, { rationale: event.target.value })} /></label>
          {needsNote && <p className="reviewError">{t("review.noteRequired")}</p>}
          {completed && <p>{draft.accepted ? t("review.accepted") : t("review.rejected")}{suggestion.reviewDecision?.applied === false && draft.accepted ? ` · ${t("review.noChange")}` : ""}</p>}
        </fieldset>;
      })}
      {canReview && <button type="submit" className="primaryAction" disabled={disabled || pending > 0 || missingRationale}>{busy ? t("review.submitting") : t("review.submit")}</button>}
    </form>
  );
}
