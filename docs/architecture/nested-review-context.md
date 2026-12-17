# Stable evidence scope for named child-model reviews

Implemented locally after archive 1.144.2. Functional/regression tests are deferred. This context protocol supports [cross-dataset child targets](cross-dataset-child-targets.md) and [child sources](cross-dataset-child-sources.md) while retaining existing review history. Child-source selection requires stable bindings for every active source child, including unselected siblings, before accepting relationships that would otherwise stale legacy source contexts.

## New review binding

New child-model reviews use `sodpub-nested-context-2`. Their source evidence retains:

- improved CSV and CSVW SHA-256 values;
- the canonical primary row definition and retained ontology import ID;
- `parentReviewSha256`: SHA-256 of the complete current primary-row review;
- `parentReviewIndex`: its one-based position in primary-row review history.

The context hash binds that complete source record. The index distinguishes separate confirmations even when their content and millisecond timestamps happen to be identical. Own child definitions/assessments and exact ancestor child reviews continue to bind the review decision separately. Model assessment methods 1–6 and presence semantics are unchanged.

Changing data, CSVW, the primary model, its current review position/content or the selected ontology invalidates the affected child context. Child values, types, identities and all ancestor/presence criteria are independently recomputed. Ancestor acceptance/removal/reconfirmation still invalidates dependent child bindings. Pure relationship decisions and unrelated imports do not redefine those intrinsic child facts.

This prevents a cycle of review dependencies when two jobs both have children and reference each other's child entities. Cross-dataset child links bind target child history but do not recursively bind target relationship histories. Accepting the opposite link therefore does not itself force another child-model confirmation under the new protocol. Data/model changes still require renewed review.

## Existing history

Earlier reviews have neither parent-review field and retain the original context calculation based on the complete row-model state revision. They remain replayable and retain their previous staleness behavior. No existing review, actor, timestamp or context hash is rewritten. Source-owned leaf removal copies its retained original context and remains possible without current source/model availability.

The UI distinguishes the earlier and new bindings. New hierarchy decisions require ancestors to use the same current stable context; mixed old/new ancestor evidence is refused. Existing legacy hierarchies can still be inspected/replayed under their original bindings until their normal evidence becomes stale.

## Migration workflow

1. Load the job's row model and check that it is current. A new primary confirmation is not needed solely to upgrade a child binding.
2. Recheck and explicitly accept the top-level child model with reviewer/rationale. The new record captures the current parent hash and index.
3. Recheck/reconfirm descendants from top to bottom. A changed ancestor review deliberately makes older descendants stale. Finish the complete child model set before refreshing incoming cross-dataset relationships.
4. Renew any additional child relationships whose retained child history changed. Recheck incoming cross-dataset child mappings and explicitly accept the final target state.
5. Generate new source RDF previews/confirmations. Earlier immutable export receipts remain retained.

For opposite-direction child links, upgrade child model sets in both jobs first. Legacy child reviews can still become stale after unrelated relationship decisions because preserving their earlier semantics is intentional. Source-owned relationship removal remains available when a target disappears or its models cannot currently be assessed.

This protocol changes evidence scope rather than granting approval. It saves no automatic decisions, changes no CSV/CSVW or publication signoffs and does not authenticate reviewer identities beyond the existing prototype controls. Related workbench and output limits continue to apply.
