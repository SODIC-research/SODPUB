# Dataset work areas: metadata, semantics and publication

Later Unreleased work additionally [separates the actual editor code into deferred domain modules](../research/workbench-modules-implementation-2026-11-06.md). The area/navigation behavior below remains; code loading, local loading/error presentation and their unverified browser boundary are described at the end of this guide.

**Unreleased after 1.145.0; source implementation, browser acceptance deferred.** The selected-dataset workbench now connects its existing editors through three explicit areas. Functional/browser/auth/resource/continuity checks remain scheduled for 23–30 November 2026. No new frontend navigation hook, component or workflow was exercised as verification.

Previously, the metadata section also contained ontology import, column mapping, entity/relationship modeling, RDF export/SHACL/composition, object storage and both portal publishers. In steward mode this entire section was visible after CSV completion. The new structure makes those tasks independently reachable while preserving their separate decisions and server gates.

| Area | Existing functions |
|---|---|
| Metadata | Reviewed title/description/licence/themes, language variants, additional representations and metadata assessment |
| Semantics & RDF | Ontology sources, column/datatype mappings, entity identities/classes/relationships, instance export, separate local SHACL assessment and explicit graph composition |
| Hosting & portals | Private object-storage package backup, public CSV/RDF hosting, named target selection and separate CKAN/piveau transfers |

The metadata editor remains the default completed-job area in steward mode. A bilingual three-area navigator is visible near the dataset heading, with corresponding expert-view tabs and return links between areas. It explains the scope of each area without a completion percentage, automatic semantic requirement, inferred publication approval or scientific quality score. Before initial CSV processing/review/package completion, area controls explain the prerequisite and stay disabled. Existing review/execution/approval/package/archive destinations keep their separate locations.

## Navigation and retained input

The shared frontend destination resolver maps saved metadata drafts to metadata; mapping/entity/relationship drafts and RDF/composition actions to semantics; and hosting/profile/CKAN/piveau actions to publication. Existing semantic-status and publication-handoff actions use the same resolver. A bounded DOM observer waits for the selected area/editor, reveals its enclosing details, focuses its heading/control and scrolls with the existing reduced-motion preference. Unknown or unavailable targets remain unsuccessful navigation, not a completed workflow step. Explicit area links use that same focus/scroll mechanism.

Optional semantic and publication editor groups mount on their first actual entry for a completed dataset. Merely selecting a dataset or reading its existing workflow status does not mount those groups. Metadata retains its existing initial load. The existing general workbench/summary hooks are unchanged; this is not a claim that every optional request in the whole frontend is deferred.

After first entry, an optional group remains mounted and hidden on area/mode changes. This retains its current component inputs and existing background reads rather than discarding them on every tab switch. The `hidden` selector is explicit so the grid layout cannot override browser hiding. It is not a new autosave, server draft, durable transaction or promise of recovery after reload/browser closure. Existing local/server draft and interruption rules remain separate.

The memory context contains dataset/API-base and request-header identity. Changing dataset or access context discards visited-area selection and remounts editors under the new context; prior input is not displayed under another account. The existing global unsaved-input guard still protects dataset/access changes, and each editor retains its normal saved draft and confirmation behavior. No new area state or header value is written to local storage, logs, JSON downloads or an API request by this navigation implementation. Normal request headers still go to their existing authorized API calls.

Unsaved badges report the editors' existing dirty callbacks. They are not a complete discovery of every possible text field or proof that a draft was saved. Navigation is local and does not save/discard input, choose an ontology/profile, approve a model or start a queue operation. CKAN/piveau unsaved-input state now participates in source/semantic/dictionary/operation/backup guards, and each publisher also respects the other publisher's unsaved form. Its own editor can still finish its current draft. Existing server locks, queue admission, exact revisions and explicit confirmations remain authoritative.

The ordinary workflow observation stays available while a publisher edits its own form, preserving its original role/capability input. Portal dirty state guards actions and other editors rather than clearing that observation and consequently disabling the publisher's own save/submit controls. This distinction was reviewed in source; actual input and mutation behavior still needs browser acceptance.

The existing explicit public-RDF URL proposal opens the normal metadata editor through its existing callback, now resolving to the metadata area. The proposal still obeys original dataset/access/draft bindings and unsaved-input checks; navigation grants no metadata write or publication approval.

## Deferred domain modules

The later [actionable publication prerequisite](#actionable-publication-prerequisites) increment adds optional navigation callbacks to the two portal preview editors, using the existing root workflow router. Existing input, readiness and publication properties remain authoritative.

The later [selected-language loader](locale-loading.md) preloads the chosen catalog before application entry and keeps the application mounted during later language changes. Existing editor translation properties remain synchronous once that language is loaded. Module loading, language selection, input persistence and business approval remain distinct; their combined browser behavior is still unverified.

The workbench shell now uses four dynamically imported groups, re-exporting the original components without new component wrappers or changed editor properties:

| Group | Original editors |
|---|---|
| Review | Paged CSV review and the classic complete review editor |
| Metadata | Publication metadata editor and local catalog dashboard |
| Semantics | Ontology import, curated mapping, row/entity model, instance RDF export, instance SHACL and graph composition |
| Publication | Dataset predecessor links, private object-storage backup, public CSV/RDF hosting, portal profiles/record selection, CKAN and piveau |

The JavaScript module loader caches these code modules for the page. It is not a cache of job inputs, account headers, validation or portal outcomes. Creating a lazy element does not itself mount that editor. Existing review/completed-job conditions still determine render eligibility; optional semantic/publication areas retain first-entry mounting and later hidden retention. Metadata keeps its normal completed-job entry. Original editor keys, state callbacks, disabled/dirty conditions, context resets and server gates remain in the workbench shell.

Local boundaries show a translated loading message in the affected region while its code loads. The workbench shell, navigation and other areas remain outside that pending fallback. Original workflow/draft target wrappers are inside their relevant loading boundary, so a pending placeholder is not treated as the loaded target. The existing bounded mutation observer still resolves real mounted targets or reports unavailable navigation. A slow load beyond that navigation deadline can finish later; navigation is not silently declared successful.

An import/render failure shows a local message rather than reloading the page, retrying an operation or restoring a form automatically. The failed subtree can be unmounted, so its unsaved input is not promised recoverable. Save other remaining inputs before a manual page reload and reopen existing saved drafts afterwards. An error does not become a workflow completion, approval or portal response. Existing deployment handling of old page/chunk URLs remains necessary during upgrades.

This scopes code loading and failure presentation. It does not bound all browser requests/memory or establish measured performance. Static source comparisons and compiler bundle sizes are recorded separately from the deferred browser acceptance, including cold/warm modules, pending/failing loads, job/account changes, dirty form continuity, draft/workflow navigation and actual Node/Docker serving.

## Actionable publication prerequisites

Unreleased source implementation, **12 November 2026**. The global workflow summary, approval/package workflow and CKAN/piveau previews now share one [prerequisite presenter](../../apps/frontend/src/panels/WorkflowIssues.tsx). Known server reason codes are displayed as bilingual explanations with the corresponding existing work-area link. Missing metadata fields and signoff roles use their normal editor labels. Equal explanations with the same destination/detail are combined; complete original messages remain, in order, under expandable technical diagnostics. Unknown codes receive an explicit unclassified-message explanation and remain inspectable.

Links open the relevant metadata, review, approvals, package, semantic/RDF, hosting, portal profile, portal preview or background-operation area through existing navigation. They perform no mutation, save, approval, configuration selection or publication. Account/job context, mounted-editor retention and actual server gates remain unchanged. Existing caller busy/completed-job rules still govern hint links. The separate publication-history operations button remains available for read-only inspection and now uses the same root area router instead of a direct DOM scroll that could miss a hidden work area.

No hint grants readiness or implies that a portal was queried. In particular, a local publication preview does not establish a remote publication outcome; users are directed to current target previews/history and explicit operation inspection. Portal preview data, signoff revisions, queued publication requests and backend readiness calculations are unchanged by this presentation increment. Browser/navigation/role/dirty-input acceptance remains part of the final verification window; static source observations and compilation do not prove those runtime behaviors.

## Evidence and limits

The original seven-stage publication workflow, semantic/RDF validation and approval policies, CKAN/piveau/hosting queues, backend routes and public API schemas are unchanged. No new dependency, root script, environment field, Compose/Docker/Nginx configuration or version is introduced. The finalized 1.145.0 ZIP is immutable; this is Unreleased work.

Compilation/type checks and raw source/output observations can establish emitted-code/source consistency. They do not establish keyboard/screen-reader behavior, actual lazy loading, focus timing, retained editor state, cross-account isolation, mutation barriers or end-to-end Node/Docker/portal operation. Those remain explicit final-window acceptance obligations. See the [dated implementation record](../research/workbench-areas-implementation-2026-10-31.md).
