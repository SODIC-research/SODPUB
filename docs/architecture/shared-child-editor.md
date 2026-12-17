# Own child identifiers in the workbench

Unreleased after finalized **1.145.0**. This connects the [identity-aware backend](shared-child-consumers.md) to bilingual child controls, portable templates, account-scoped modeling drafts, local/separate relationship editors, row explorers and RDF presentation. **Source implementation is connected; functional/API/browser/RDF/recovery verification remains deferred.** No example, draft, review, relationship or RDF workflow was executed during implementation. See the [implementation record](../research/shared-child-editor-implementation-2026-10-24.md).

## Choose identity explicitly

In the named-child editor, choose either inherited primary identity or an own ordered tuple of one to four columns. The inherited mode always uses the primary row columns, including below an ancestor with own identity. An own tuple groups exactly equal included lexical keys within this named model. Leading zeros stay intact; the tool does not infer identity, merge different models/jobs or rewrite CSV/CSVW.

Each position has an explicit column choice. Adding/removing positions changes that ordered tuple. An unfinished selection or temporary duplicate is preserved as draft input; the normalizer refuses preview until all positions are current and distinct. Identity changes clear the earlier preview/confirmation through the same editing path as class, prefix and literal changes.

The preview separates included source occurrences, distinct candidate entities, entities with multiple occurrences and additional occurrences. Conflicting mapped literal values block approval and show original row/first-row/column findings, capped at twenty with complete counts. Empty and nonempty literal cells still conflict. Literal required/unique rules use distinct consistent entities. Different direct parent links remain in RDF.

Accepted model summaries and RDF previews retain the identity choice and separate entity/occurrence counts. Child-review evidence for foreign endpoints also shows actual child and ancestor identifier columns. The combined model overview already projects actual identifier positions; it counts models rather than claiming instance counts.

## Drafts, templates and continuation

The shared child-model draft guard now preserves the explicit versioned identity policy. It allows unselected `-1` positions and temporary duplicates within a bounded one-to-four-position tuple. These are draft states only; review inputs remain stricter. Existing account/source-bound server/browser draft storage, explicit restore, stale-context handling, dirty/busy/navigation guards and fresh confirmation remain in force. This increment does not infer approval from a saved draft or execute a recovery scenario.

Portable child templates select a schema according to their content:

| Format | Identity interpretation |
|---|---|
| `sodpub-nested-resource-template-1` | Existing inherited primary identifier; its parser rejects an added own policy |
| `sodpub-nested-resource-template-2` | Explicit own identity required, with a complete valid ordered tuple |

Both formats retain the existing 1 MiB UTF-8 cap and strict definition envelope. Old version-1 clients reject version 2 rather than silently discard its policy. Default inherited export keeps its version-1 representation. An import is only a positional draft: retained keys, current columns, ontology/class/properties/prefix/presence/rules must be checked, and a new preview and explicit decision are required. Actor/rationale and earlier confirmation are not adopted from a template.

Local relationship templates retain their existing draft format and exact column-name/position bindings. The selected target model now supplies the identifier tuple. On import, the definition's explicit target key selects the correct current tuple before its bindings are checked; an unavailable target is refused. No column remapping or model creation is inferred.

## Relationships and row explanations

The local editor derives reference arity from the actual selected target. Changing to a target with a different number of components clears the reference selections so the operator must choose them explicitly. Same-row mode still requires a target occurrence in that original row, even when the same shared entity exists elsewhere. New findings explain this distinction and preserve original rows.

Local/separate preview guards recognize the current legacy scalar/list and own-identity methods, bind the exact selected definition/reference/property/policy and current revision, and require the shared interpretation when the selected context uses it. Shared target choices are now available under the same current-model and stable-primary-review constraints as existing choices; no stale model becomes selectable through this change.

Child row explorers accept identity-bound schema 2 and verify the exact preview binding/actual identifier definition before displaying bounded identifier excerpts and counts. Shared separate-endpoint explorers accept schema 4, check interpretation and entity/reference count agreement, and label distinct referencing source entities separately from source occurrences. Entity-level required satisfaction remains distinct from the selected row's target resolution and whole-assessment status. Existing scalar schemas 1/2 and list schema 3 retain their interpretation.

Child editor reads have a 120-second combined cancellation/deadline, fatal UTF-8 decoding and complete byte limits: 16 MiB for options, 1 MiB for ordinary replies and 64 KiB for row explanations. Context/job/account changes retain existing abort behavior. Existing separate-endpoint row reads retain their 64 KiB cap and captured context guard. Oversized or obsolete replies are refused rather than shown as partial success.

## Verification and limits

The limits and semantic scope of [core grouping](shared-child-identity.md), [original review bindings](shared-child-bindings.md) and [backend generation](shared-child-consumers.md) remain unchanged: four child models, three levels, explicit exact keys, conflict refusal, complete current review ownership and bounded RDF. No automatic semantic alignment or broader cross-source identity inference is claimed.

Compilation does not establish that editing, checkpoint restore, templates, new row schemas, queue execution or generated RDF behave correctly in a browser. Those checks remain deferred at the user's request, including unchanged legacy behavior and malformed/stale/concurrent input handling.
