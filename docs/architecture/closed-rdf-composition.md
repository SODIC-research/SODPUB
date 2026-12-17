# Closed local RDF compositions

Implemented under **Unreleased**, after the final local 1.145.0 source archive. The finalized archive remains unchanged. This extends the existing [composition workflow](composed-rdf.md), [dependency planner](composed-rdf-dependencies.md), [queued retention](queued-composed-rdf.md) and [portable packages](composed-rdf-bundles.md).

[Portable revision collections](rdf-revision-collections.md) now preserve two to eight already retained revisions of one anchor, including their unchanged individual packages. This is separate from graph merging, current-source validation and publication approval.

## Complete local graph scope

Select **Include every recursively linked local dataset / Alle rekursiv verknüpften lokalen Datensätze müssen enthalten sein** in the composition workbench. The optional `policy.closedLocalTargets` rule requires the selected jobs to contain every active accepted cross-dataset relationship target of every selected source. Primary and child sources/targets use the same retained relationship history.

For example, A → B → C requires A, B and C when A and B are selected. Previewing only A and B produces a blocked observation that identifies C among the validation jobs outside the selection. Use the dependency planner and explicitly apply its complete proposal, then inspect again. The server does not add jobs or weaken the rule automatically.

Let S be the selected jobs and D(S) their direct active local relationship targets. The existing locked observation supplies `validationJobIds = S ∪ D(S)`. Requiring this set to equal S guarantees that every recursively reachable local target is also selected. This holds for job-level cycles without an unbounded recursive export algorithm. Joint resource acyclicity and connectivity remain independent optional policies.

The rule concerns **reviewed local job relationships**, not every named RDF object. Ontology class IRIs and other external resources do not imply missing local jobs. Conversely, an active accepted local relationship requires its target job even if its current rows emit no reference statements. The ordinary component preparation still checks current source data, models, ontology imports and retained evidence.

## Revalidation and retained evidence

The API discovers selected sources and their direct targets, acquires the complete set of metadata locks in global order, rereads discovered histories and prepares every component under that boundary. `closedLocalTargets` participates in the existing exact composition revision together with the selected/validation job IDs, component revisions, output and report.

An incomplete scope has `report.policyPassed = false` and `report.exportable = false`. Checked download and synchronous retention reject it; the queued operation preview is not ready. Queue admission and execution revalidate current inputs, so a new relationship target invalidates earlier intent. Retrying retains the exact selection and all three policy flags; dropping closure changes the requested operation.

The rule remains visible in retained history, provenance, portable package inspection and checked receipt/observation downloads. A historical package records that closure was required and satisfied at creation. Its later availability does not assert that today's relationship histories still match. Adding a new target does not rewrite old snapshots.

## Scope and compatibility

- Explicit selections now contain **2–12 jobs**, including the anchor. Dependency planning accepts 1–12 seeds and can observe up to 36 jobs; proposals exceeding twelve remain visible and cannot be partially applied.
- Aggregate limits remain **100,000 statements, 16 MiB component input, 16 MiB N-Quads output and 36 locked jobs**. Preview/receipt/history/package bounds remain unchanged. Selection or byte overflow is refused rather than truncated.
- The policy defaults to disabled. Omitting it preserves existing open-selection semantics and canonical policy bytes; existing 1.145.0 observations and retained packages remain readable by the updated implementation. Older applications do not support the new flag or expanded selection limit.
- Selection/rule changes invalidate loaded previews, confirmations and pending inspection results. Applying a plan preserves the chosen rule but requires another preview and explicit download/retention confirmation.
- Local snapshots grant no publication approval and do not transfer compositions to CKAN or piveau. Multi-anchor collections, larger graphs, broader graph constraints and source/environment preservation remain separate work.

## Verification

On 2026-10-21, nine targeted core tests and eight functional composition tests passed, followed by all three targeted Chromium scenarios against the production frontend build. Coverage includes incomplete closure rejection, unchanged optional-selection semantics, twelve owned graphs, independent package inspection, a new thirteenth target invalidating fresh queue intent, oversized planning and historical bytes surviving changed sources. Browser coverage includes explicit closure selection, five-source planning/application, checked download, queued retention, checked historical download, local worker inspection and preview/confirmation invalidation after rule changes.

These are bounded local checks. They do not establish performance at the byte/statement ceilings, external filesystem fencing, exhaustive concurrency/recovery correctness or live portal compatibility.

The later revision-collection increment passed the expanded checks: 1,295 full core/repository tests, eleven final targeted core tests, fifteen functional API/workbench tests and four Chromium scenarios. See the [combined verification record](../research/rdf-composition-expansion-verification-2026-10-21.md), including original-package and finalized-archive preservation.
