# Reusable metadata and curated mapping input

Status: **Unreleased implementation, 5 November 2026; new template, merge, context-read, browser, inspection and Node/Docker behavior unverified.** Compilation is separate from functional acceptance. Verification remains scheduled for 23–30 November.

## Repeat a dataset workflow explicitly

After [comparing an incoming CSV with an earlier original](csv-change-comparison.md), the next job still needs its own reviewed metadata and semantic decisions. Both the normal metadata editor and curated column-mapping editor now offer a separate **Reuse as a template** section. Export current editor input from the earlier job, open the new job after normal CSV processing/review, select that template and explicitly choose the fields or column pairs to adopt. Same-job, exact-revision [draft recovery](editor-draft-recovery.md) keeps its existing rules; a cross-job template does not bypass them.

Templates are **current editor input**, including unsaved or unfinished choices. They are not exports of authenticated historical decisions or approval. Format `sodpub-authoring-template-1` retains kind, creation time, claimed original job/editor revision and narrowly projected input. Actor names, rationales, confirmation flags, assessments, signoffs, queue intent, credentials and API headers are excluded. Templates can come from another installation; their origin fields are claims, not live observations or confirmed logical dataset lineage.

Loading/adoption makes no HTTP mutation. A fresh read of the target's existing draft-context endpoint must confirm the same job, kind, revision, editable/available context and current personal/shared owner before changing editor input. Existing local tab recovery retains the explicitly adopted draft. The user must inspect it, supply a current rationale/confirmation and use normal save. Existing revision, eligibility, validation, package-refresh, signoff-invalidation and portal gates remain authoritative.

## Load saved input from another job

**12 November source addition; functional/browser verification deferred.** The same template panel now offers a direct source-job selector. It opens the existing paginated inventory with completed jobs preselected. The reader checks the selected job's current completed status and reads its existing shared publication-metadata or curated semantic-mapping endpoint with the current access headers, cancellation and a bounded JSON response. Source and target must be different jobs.

Metadata is projected to the same editor fields/language/representation input as a portable template. Curated mapping input requires supported method/catalog/datatype versions, current source decisions and no active imported property mappings. Column positions, labels, keys, decisions and explicit text declarations are retained. Unsupported, stale, oversized or inaccessible source input is refused; the existing JSON-file path remains available.

Loading creates a local template snapshot and enters the existing preview with no fields or column pairs selected. It makes no server mutation. The origin job/revision describes the saved input read; subsequent source edits do not update that snapshot. Private editor checkpoints, unsaved source-editor changes, actors/rationales, confirmations, approvals, portal configuration and authenticated lineage are not transferred. Existing target-context/owner checks, explicit selection, adoption note, draft recovery and normal save/validation gates remain. The adoption note embeds the generated template bytes, not the original API response.

The inventory reader's optional initial status retains `all` for existing callers; only this selector initially requests completed jobs. Browsing does not change the active workbench job. The selector is mounted only after an explicit click and is discarded on access/job/editor-context changes.

## Metadata selection

Templates contain every known string-valued form field: title, description, publisher, licence, primary distribution URL, landing page, keywords, themes, contact fields, temporal fields and spatial coverage. Optional language/translation input and additional representation declarations are separate whole groups. Their selectors appear only when present in the template.

No field is selected automatically. Expand a field to see complete existing/proposed text or JSON. Selected fields/groups replace corresponding current input; unselected input stays unchanged. Empty strings can deliberately replace nonempty values. Adoption neither trims nor normalizes input. Unfinished metadata can remain an unfinished draft and must pass normal checks before saving/materialization/publication.

Language variants, licences, dates, contacts and primary/additional distribution URLs need renewed review for the new dataset. Additional representations retain their declarations and IDs; copying them does not upload bytes or prove that an old URL describes new content. There is no automatic URL rewrite or equivalence assertion. Adoption clears the metadata reviewed flag and any earlier proposed-URL success indication.

## Curated mapping pairs

The mapping format pins `sodpub-semantic-mapping-2`, `sodpub-column-properties-1` and `sodpub-column-datatypes-1`. Every source column carries its index, exact displayed source label, unique internal key, pending/rejected/accepted input choice, catalog term ID and automatic/text declaration choice. These remain proposed inputs, including choices called accepted.

Only **nonempty exact labels unique on both sides** suggest pairs. No normalization, positional fallback, inferred rename or datatype inference establishes correspondence. Duplicate/empty/changed labels require explicit manual pairing. Suggested pairs are initially unchecked. Select individual pairs or explicitly select all currently paired eligible columns; selection persists across pages. Each source/target position can participate at most once. Repeated source use refuses complete adoption rather than choosing an occurrence.

Accepted property eligibility comes from the target's current automatic/text alternatives, computed by the existing mapper against its full column values. Ineligible terms or unavailable alternatives cannot be adopted. Automatic means the **new target's inference**, not an earlier inferred datatype. Text changes a declaration choice, not data bytes, and cannot restore lost leading zeros. Pending/rejected choices can also replace selected target choices. Unselected decisions/type choices stay unchanged.

This curated path is disabled while imported ontology-property mappings are active. It moves no ontology, entity subject/class, literal policy, relationship or RDF evidence. Those retain separate reviewed drafts/checks. After adoption the mapping editor is dirty and unconfirmed; a normal save is still required before CSVW changes.

The UI shows **25 target columns per page**, with at most **50 matching source options plus the currently assigned source** per selector. Search by label substring or exact displayed number. Search does not change exact-label matching semantics. All selected positions remain counted and are checked together, independently of the visible page.

## Private transition observation

An explicit download after successful adoption offers `sodpub-authoring-adoption-local-copy-1`, containing complete original template bytes as base64 with length/SHA-256 and parsed content; target job/editor revision and retained mapping eligibility context where applicable; exact selected fields/pairs; complete projected before/after editor input; observation time and editor-only scope. Actor/rationale/confirmation/approval and internal access keys are excluded.

The filename carries the complete note's SHA-256. Exact source bytes remain embedded because reformatting JSON changes its byte proof. A checked bounded note is prepared before the editor callback; an excessive note or refused callback does not produce successful adoption evidence. Offering a download does not confirm browser file storage.

This is **local historical editor-input evidence**. It does not independently prove a browser action, authenticated creator, later saving, current API state, semantic correctness, validation, approval, portal transfer or lineage. Later edits do not update it. Another file, target revision/job, access-context change or unmount discards relevant in-memory state. Both downloads require explicit private-file confirmation because files can contain contact details, URLs, texts and labels.

## Offline current-code inspection

Preserve the private note and its external SHA-256, then use the current trusted compiled Node tool:

```powershell
node packages/core/dist/authoringTemplateCli.js inspect --note ./private-adoption.json --sha256 <external-note-sha256>
```

The read-only inspector checks the exact pin, complete embedded bytes/hash/canonical base64, parsed template equality, supported versions, target snapshot and selection. It reconstructs the before-to-after transition with the shared merge rules and reports matched/different canonical input hashes. It rechecks the actual note and current trusted software inventory afterward. Output includes input/template proofs, origin/target claims, selected count and current software/runtime evidence without repeating metadata text. Exit codes: 0 matching transition, 2 different recomputed input, 1 refusal/error.

The retained target is a snapshot claim, not a live query or independent eligibility recomputation from actual CSV. The command makes no HTTP request, restore/import/save, semantic validation, approval, CSV application, portal action or preserved-code execution. Current-code equality does not reproduce every earlier software/environment version; preserve complete original software/runtime/configuration evidence separately.

A separate [modeling-template workflow](modeling-templates.md) now supplies candidate input reuse across all six semantic editors, with complete explicit column correspondence, renewed class-import/identity bindings and private transition reconstruction. It transfers neither ontology bytes nor accepted models/approvals. The curated metadata/mapping format described here remains separate.

## Bounds and lifecycle

| Boundary | Implemented bound |
|---|---|
| Complete template file/export | 1 MiB UTF-8 JSON |
| Mapping source/target | 20,000 columns, matching the existing draft-decision bound |
| Mapping label/internal key | 4,096 / 4,112 UTF-16 units |
| Resulting editor draft | Existing 1 MiB data bound |
| Complete adoption note | 8 MiB, including embedded exact source bytes |
| Fresh target context | Existing bounded JSON reader; 2 MiB response |
| Browser file/context operation | 30-second cooperative deadline and explicit abort |
| Offline inspection | 120-second cooperative deadline and existing software-capture bounds |

File/access/revision/input/selection guards discard obsolete callbacks. Existing busy propagation blocks editor/normal workbench mutations during an operation. Cancellation aborts HTTP reads and releases local admission; `File.arrayBuffer`, WebCrypto and synchronous JSON/merge stages are not forcibly interruptible. Input bounds are not measured total-memory, CPU, maximum-column-usability or cancellation guarantees.

No new API endpoint/schema, dependency, workspace, root alias, environment field, Docker policy or version is added. Reusable input is neither automatic version migration nor a general ontology model template. New behavior remains unexecuted. See the [implementation record](../research/authoring-templates-implementation-2026-11-05.md).
