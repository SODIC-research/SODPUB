# Retained own and ancestor child identities

Unreleased after finalized **1.145.0**. This extends the [shared-child core](shared-child-identity.md) with canonical subject derivation, a versioned identity binding and retained source/target readers. [Backend consumers](shared-child-consumers.md) and the [editor, drafts/templates and row explorers](shared-child-editor.md) are connected. **Functional/API/browser/RDF/recovery verification remains deferred.** No such review, snapshot, model or RDF scenario has been executed. See the [binding implementation record](../research/shared-child-bindings-implementation-2026-10-24.md).

## What is bound

`sodpub-shared-child-identity-binding-1` is an assessment field named `identityBinding`. It contains the child's actual `RowSubjectDefinition`, its optional explicit identity policy and a root-first list of at most two actual ancestors. Each ancestor records its model key, optional direct parent key, original review index, SHA-256 identity, actual subject definition and optional own identity policy. The explicit scope is included source occurrences; cross-model merging remains false.

The binding contains no CSV cell values, actor/rationale text or new decision. The source review continues to bind CSV/CSVW hashes, the exact primary model and the original primary-review index/hash. The assessment, including the identity binding, is part of the existing checked assessment hash and retained review object. It does not replace source evidence or approve an editor draft.

The root-first chain must agree with the selected child's direct parent. Keys, review indices and hashes are distinct and bounded. Identifier columns remain ordered and bounded to the supported 20,000-column source scope; an explicit policy still has one to four components. Ancestor subject definitions must use their own tuple when explicitly selected, otherwise the primary tuple. A descendant without an own policy inherits the primary tuple, not the direct parent's own tuple. The canonical subject serialization matches the core assessment that is being bound, including the existing inherited-child representation.

`isSharedChildIdentityBinding` checks the complete structure against the primary and child definitions. It does **not** establish that supplied review hashes identify genuine original decisions. `createSharedChildIdentityBinding` captures already selected evidence facts; callers must supply actual original review objects/indices rather than imported draft claims.

## Source history and target snapshots

The API's retained-history reader can recognize the new policy separately from the unchanged ordinary input parser. It reconstructs canonical definitions and actual ancestors, compares the identity binding with the original active ancestor decisions at that point in history and checks its agreement with the existing ancestor-review facts. Ancestor hashes use the same `SHA256(JSON.stringify(originalReview))` representation as the existing protocol; the whole review file has its separate retained byte hash.

New-mode assessments must have the shared method version, stable primary-review binding, matching child and ancestor subject definitions, compatible own-plan identity/count facts and, for accepted decisions, valid consistent identity. Ordinary retained assessments retain their original methods and cannot carry a shared binding or shared ancestor/identity observations. Removals continue to copy the exact earlier source/definition context and require children to be removed first. Rechecking a retained assessment uses the matching core interpretation without enabling a new HTTP write path.

`targetSnapshotDefinition` now derives child identifiers through the same canonical helper as the core identity planner. It no longer always substitutes primary columns. A retained target snapshot checks its child's normalized definition, versioned binding, ancestor hash/index facts and exact actual child definition. Relationship histories referencing such a bound source or target require the new shared relationship method; an old inherited-row method cannot stand in for it.

The combined model overview projects actual retained child subject columns through the binding or inherited definition; ordinary nodes keep their interpretation. The workbench, foreign-review and RDF views show separate entity/occurrence units. Overview counts remain counts of models, not source instances.

A standalone target snapshot cannot prove the contents of unseen ancestor decisions or the current contents of a target job. Its validation is structural and internally bound. Existing source/target revalidation under ordered locks, source hashes and retained evidence comparisons remain required for export.

## Activation boundary

The [backend consumer increment](shared-child-consumers.md) uses the canonical own/inherited adapter for child HTTP preview, explanation and review. Original source/ancestor evidence and confirmation gates remain required. Validated shared contexts enter matching relationship/RDF consumers. The workbench chooser now allows current shared contexts under existing all-current and stable-review requirements. No shared definition, review or RDF output was actually created during implementation.

The [workbench increment](shared-child-editor.md) connects templates/drafts/restoration, bilingual controls, entity/reference count presentation and new row schemas. Source implementation is connected; browser behavior and functional verification remain unproven and deferred.

Compilation and static source observations are separate from deferred functional/API/browser/CSV/RDF/recovery verification. Automatic semantic identity inference, cross-job merging and general OWL modeling remain outside this increment.
