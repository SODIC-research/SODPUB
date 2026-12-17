# Local publication handoff

Unreleased after finalized **1.145.0**. The selected dataset's workflow includes **Veröffentlichung gemeinsam vorbereiten / Prepare publication together**, joining [public CSV hosting](public-csv-distribution.md), [profile selection](named-portal-targets.md), existing CKAN/piveau preflights and retained API publication operations. It is a manual read and navigation aid, separate from the seven workflow stages and every publisher's mutation gates. The new reader/endpoint/client/guards remain unexecuted by the agent; see the [implementation record](../research/publication-handoff-implementation-2026-10-27.md).

## Separate publication paths and evidence

CKAN and piveau are **alternative destinations**; SODPUB CSV hosting is optional. The overview neither requires both portals nor replaces independently hosted data.

| Track | Existing authoritative local preview | Not established |
|---|---|---|
| Public CSV | Current result bytes, saved metadata/signoffs, configured public storage and exact metadata URL | Successful PUT, present public access or current byte equality |
| CKAN | Generated package/resources, approvals, organization/licence mapping and selected target | Current key permissions, resource upload or current package availability |
| piveau | Metadata RDF, approvals, Hub Repo/catalogue, URL/RDF agreement and existing managed-host receipt rule | Acceptance, indexing, CSV upload or current public accessibility |

The handoff calls the same preview preparation code as the publishers, with an optional shared bounded payload reader. Existing default readers and preview revision construction remain connected. The previous CSV-host strict file reader is extracted into the shared module with bounded chunks and optional cancellation. Runtime equivalence still requires verification. No new approval policy, remote request, queue operation, audit/history write, approval, working ZIP change or persistent file is introduced by this read.

`action-available` means **at least one local publisher preview** is ready. It does not mean all tracks are ready or publication is complete. Missing hosting configuration can coexist with ready CKAN or piveau using independent hosting.

## Selected-job API and consistency

```text
GET /api/jobs/:jobId/workflow/publication
```

Requires Data Steward or Admin when authentication is enabled, exact lowercase UUID4 and no query parameters. Responses use no-store and Vary:Authorization. The browser never automatically loads/polls this endpoint or adds it to cross-dataset discovery.

Before and inside the source metadata lock, inspect the coordinator's complete per-job selection: all filter, no cursor/truncation, at most the existing 100-operation quota. Missing/unhealthy/unavailable history is unknown. A nonaccepting coordinator is blocked. Incomplete CSV processing returns waiting. Queued/running work of any kind or foreign pending RDF dependencies returns pending without reading publisher files behind known active work. A read racing with newly admitted work checks again after obtaining the lock; the cooperative deadline never steals a lock.

Under that lock, bind saved draft and signoff-ledger job IDs to the requested dataset before producing ready previews. Missing/malformed/mismatched identity yields unknown preflights. Read the existing final decision and the actual previews. A failed publisher remains one unknown row instead of implying all other paths fail.

Read the complete nonsecret profile-selection/catalog content before and after previews. Matching observations expose both revisions; changed/unavailable configuration prevents overall action-available classification. Explicit preview bindings must match the initial choice and selection revision. Current preview cards show the original bound label/ID/configuration SHA and actual target/catalogue. Stale named choices are not replaced with defaults. Unselected jobs keep labeled environment-default behavior. Before/after equality does not prove the absence of transient operator edits.

After file reads, observe the complete selected queue again. New pending work, admission loss or unknown effects changes the summary/actions. The read reserves no future publication. Opening a publisher still requires its ordinary fresh validation and confirmation. The source lock protects cooperating API changes, not arbitrary external filesystem edits.

## Bounded shared payload snapshot

```text
improved/dataset_improved.csv
metadata/csvw-metadata.json
metadata/dcat.ttl
metadata/dcat-ap-de.ttl
provenance/prov-o.ttl
report/report.html
metadata-stewardship/publication-metadata-draft.json
approval/signoff-ledger.json
```

The cache admits these eight paths only. Its report partitions them into read files (length/SHA), unavailable requests and not-requested paths; not requested does not mean missing. Files use explicit code-point path ordering. Snapshot SHA hashes exact JSON `{files,unavailable,notRead,bytes}` in output order. No payload contents/CSV rows or signoff rationales are returned.

Limits: CSV 64 MiB; other generated files 16 MiB each; draft 256 KiB; ledger 1 MiB; aggregate admitted payload 128 MiB before allocation. Strict regular/unlinked single-link file reads, directory checks and before/after identity/size/time checks reuse the prior hosting reader. Repeated paths share one promise. All admitted cached sibling reads settle before lock/admission release, even after a failed parallel read or cancellation. Cancellation is cooperative between bounded chunks/checkpoints; nested existing policy readers retain their own behavior.

The eight-file snapshot is **not** the full queue input, all assessment/model evidence or an executable environment. Existing metadata/signoff/managed-host policy readers may read additional files; their allocations are outside the cache's byte bound. This report alone cannot replay publication. See [whole API data preservation](api-data-snapshots.md) and [installation preservation](installation-preservation.md) for their broader explicit scopes.

Admission is one handoff per job/two globally; response at most 128 KiB; cooperative deadline 180 seconds. Browser cancellation does not assert immediate server completion. Existing tracked request/ownership shutdown waits the admitted reader lifetime. There is no hard kill, automatic retry, claim recovery or lock removal.

## Historical operations and current previews

The view projects the complete retained per-job API publication-operation selection: IDs, target kind, phases/times, original outcomes and inspection flags. Raw remote IDs/errors/responses, personal rationales and keys are omitted. Older direct connector attempts outside this queue are not additionally enumerated; use their existing publisher histories.

`previewRelation` compares the retained publisher-preview digest with this read's preview: matches, differs or not-assessed. A match does **not** establish the complete original queued-input currency, including all code/profile/files/identity inputs. A difference does not identify which input changed. A missing preview establishes no currency. Profile/URL labels belong to current cards, not old operation rows; changed/unknown previews never attribute an old attempt to today's destination.

An unresolved attempt sends the overview to existing operation inspection. The read cannot acknowledge, replay, resolve or rewrite the result, and adds no mutation authorization gate to unrelated targets. A rejected PUT and matching historical public GET remain separate facts. Saved public bytes are not today's URL state or an independent reread of original receipt files. Completed/accepted portal transfer is not current availability/indexing. Use explicit CKAN/piveau inspection and [named availability monitoring](named-portal-monitoring.md) separately.

## Printable private handoff report

Unreleased addition, **12 November 2026**. After explicitly loading the handoff, choose **Download printable handoff report**. This creates a standalone UTF-8 HTML document in the currently selected interface language. It contains the job/observation revision and read time, local track/configuration states and pins, prerequisites, retained operation outcomes and preview relationships, selected publisher-file fingerprints, unreadable/not-requested paths and the complete loaded JSON representation. A retained attempt is not attributed to a current target merely because the target is shown elsewhere in the report.

The JSON representation uses the same two-space serialization, without a terminal newline, as the existing JSON download; its SHA-256 appears in the document. The HTML filename includes the SHA-256 of the complete downloaded HTML bytes. The exporter takes an owned in-memory copy, rechecks the existing shape and observation/payload revisions, and refuses a compact input beyond the existing 128 KiB response bound or complete HTML beyond 2 MiB. These hashes identify observed bytes, not authorship or a signature. No original CSV rows, personal review rationales or credentials are added by this renderer; its data is limited to the existing handoff projection.

The report uses escaped text, embedded styles and a restrictive document policy. It contains no scripts, external assets or active destination links. Open the downloaded file normally and use the browser's print command to print or save as PDF. No browser rendering, download or PDF result has yet been accepted; these remain final-window checks.

Construction makes no API/portal/source-file request, starts no queued operation, changes no retained evidence and does not update the observation time. It renders the explicitly loaded observation rather than a new current portal or filesystem assessment. Existing history, configuration, payload, current-URL and approval limitations above remain visible in the document. Keep original packages/records and installation preservation artifacts for the broader reproducibility chain.

The panel prevents concurrent reload/export and duplicate exports, uses a cooperative 30-second local export deadline and discards a pending download on close, job/account/evidence changes or loss of current eligibility. Failure preserves the already loaded observation. The ordinary JSON download and original source-read request remain separate; the source read keeps its existing deadline and consistency checks.

## Workbench continuity and deferred checks

The bilingual panel shows three preflight cards, target/configuration observations, understandable prerequisite groups, folded queue history and file checksums. Navigation opens existing metadata/approval/hosting/profile/operation/publisher areas through shared tab reveal, focus/scroll and translated destinations. Hosting/profile anchors are now explicit. No URL is automatically copied and no choice is applied.

Authenticated capability, dirty/busy guards, job/account/evidence invalidation and close/cancel protect the manual read. The containing workflow also respects unsaved CKAN/piveau forms. The client checks complete shared shape, job identity, report SHA and nested payload-report SHA before display/JSON download. Report SHA excludes root observedAt/revision; operation observation time remains part of its content. Hashes are content bindings, not provider signatures or independent truth verification. Query/fragment/userinfo-bearing distribution URLs are omitted from this view without changing publisher policy.

Functional/API/role/default-preview equivalence, lock/resource/cancellation, browser/accessibility and real Node/Docker/provider behavior remain for **23–30 November 2026**. Compilation/static observations do not establish those outcomes or any scientific survey ranking.
