# Own child identity in review, relationships and RDF

Unreleased after finalized **1.145.0**. The [core identity model](shared-child-identity.md) and [retained own/ancestor bindings](shared-child-bindings.md) connect to backend child preview/decision, local/separate-dataset relationships and normal/queued RDF preparation. The later [workbench integration](shared-child-editor.md) connects controls, drafts/templates, row explorers and current shared target choices. **Functional/API/browser/RDF/recovery verification remains deferred.** No new identity/review/reference/RDF scenario or test was executed. See the [backend implementation record](../research/shared-child-consumers-implementation-2026-10-24.md).

## Reviewed inputs

The existing child preview/review/explanation API accepts the explicit `identity` policy documented in the core guide. Its schema/version, ordered one-to-four-column tuple and `literalConflict: reject` remain mandatory. Omission retains primary-row identifier semantics. Options advertise own-identity support and the component limit; the workbench now uses this same policy.

Review still requires the exact current source revision, recomputed assessment hash, explicit confirmation, actor/rationale and current original ancestor reviews. Accepted decisions include the actual child/ancestor identity binding. Old decisions keep their old methods and source context. No history migration, automatic confirmation or source rewriting occurs.

When an own identity participates, sibling collision checks compare actual included subject IRIs instead of rejecting equal prefixes alone. Sharing is allowed only within the explicit model. Complete export validation independently checks all current child models and primary/ancestor/sibling ownership through the complete core context. A stale or invalid sibling is not authorized by a collision-only observation.

Child row explanations use schema 2 for own/ancestor-bound identities. They retain existing presence and excluded-literal observations and add actual subject definition, bounded identifier-cell excerpts, identity validity and separate entity/occurrence/conflict counts where applicable. Presence can still be explained for a failing preview; showing an identifier does not approve literal consistency or ontology applicability. Old child explanations retain schema 1.

## One endpoint interpretation

`semanticIdentity.ts` selects the ordinary checker for existing models and the explicit identity-aware checker when selected child contexts contain own identities. Checked call-local contexts are reused for target lookup and row explanations. They are never accepted as serialized HTTP input, persisted as approval or reused across requests.

Local relationship sources bind `sodpub-shared-resource-view-1` in addition to the exact complete child-review file hash when their models use own identity. Local review replay requires the matching shared assessment method. The target's actual identifier tuple determines reference-column arity; same-row mode requires the target occurrence in that original source row. Unique targets and all included source occurrences remain separate views.

Separate-dataset child snapshots carry the same interpretation marker when their complete child context contains own identities, even if the selected child inherits primary columns. This avoids reconstructing a different interpretation from only the selected leaf definition. Existing exact source/target snapshot comparison and ordered locks remain required. A saved relationship with a shared-bound endpoint must use the shared relationship method.

Shared-source required references aggregate across included occurrences of that entity. Target uniqueness/cardinality count distinct source entities, while decoded reference and empty-cell counts retain occurrence units. Target/source summaries add `emittedEntities` and `sharedOccurrences`; existing `emittedRows + omittedRows = originalRows` remains an occurrence invariant. Standalone retained summaries use the bound assessment rather than inventing current target state.

Separate-dataset row explanations use schema 4 in shared contexts. The flat existing source/target/presence fields remain available, with explicit identity interpretation and entity-level required satisfaction. `targetReferenceUse.references` has distinct-source-entity units in this schema; `referenceOccurrences` separately records matching occurrences. Ordinary schemas 1/2 and list schema 3 retain their original units. No cross-dataset explanation can have a positional same-row resolution.

## Normal and queued RDF preparation

The existing preparation function chooses `createSharedInstanceRdf` only for own local children or own identity in selected foreign child contexts. All other exports retain generator 37. Revision hashing uses the actual result method, so the separately named shared generator cannot be represented as an old-generator revision. New receipts additionally retain child identity bindings; old producer evidence and retained exports are not rewritten.

Normal preview/export, queued preview/execution, checked downloads and local composition already share this preparation function and existing ordered source/target locks. They therefore use the same identity selection, reviewed models and graph policy. Complete current review validation precedes generation; the core independently resolves and enforces the selected reference constraints before committing output. Existing operation IDs, stop fences, write/verify/commit sequence, artifact limits and historical producer evidence remain in place.

This is connected source implementation, not evidence that queued work, downloads, recovery or composition have been exercised. No RDF file, export revision, review record, migration, queue item or portal request was created during implementation.

## Workbench and verification

The [workbench increment](shared-child-editor.md) adds bilingual own/inherited selection, ordered columns, conflicts/counts, drafts/templates/restoration, row schemas 2/4 and target-specific reference arity. Current shared target selection is enabled under the existing review constraints. Source implementation is connected; functional/API/browser/RDF-equivalence/recovery verification remains deferred at the user's request.
