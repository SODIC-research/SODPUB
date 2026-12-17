# Retained generation and first-package finalization

Unreleased source work after finalized software release 1.145.0. New managed API jobs now separate complete report/evidence generation from initial ZIP closure. A separate retained copy preserves the **first dataset evidence ZIP** even when later metadata work refreshes the ordinary working ZIP. This does not change the finalized 1.145.0 software source archive, publish a release, or approve data for a portal.

## Real execution

The existing facade still performs actual [completion computation](staged-completion.md) and all [seven evidence writers](pipeline-artifact-writers.md). It now passes that computation to a finalization driver:

```mermaid
flowchart LR
  C[Three sealed completion handoffs] --> G[Validation, reports and seven writers]
  G --> I[Commit complete output inventory and result]
  I --> H[Write inventory-bound checksums]
  H --> Z[Close working ZIP]
  Z --> S[Flush and preserve first ZIP]
  S --> P[Commit first-package receipt]
  P --> A[API terminal receipt]
```

The driver initializes its bound intent before generation. After computation, it retains the original completion result, execution context and a complete sorted inventory of regular output files and empty/nonempty directories. It hashes every included file with bounded streaming reads and verifies directory identity/listings around traversal. The inventory excludes only the root checksum file and that file's exact coordinator UUID temporary names. Nested ZIPs are included in the generation inventory. The checksum text retains its existing format and exclusion of nested ZIPs; it is generated directly from the committed inventory.

Generation commits only after result and inventory are available. The following archive phase verifies that inventory again, closes the normal ZIP through the existing atomic archive writer, verifies the complete inventory after ZIP creation, flushes a separately checked copy and commits its size/hash together with the checksum-file proof. A successfully closed ZIP is preserved before applying a late cooperative stop, consistent with the existing package-completion policy. Runtime behavior of these new boundaries still requires verification.

The original API terminal receipt remains the authority for initial job completion. `generated` means reports and supporting artifacts were committed; `packaged` means the original ZIP and its receipt were retained. Neither status establishes broker termination, metadata/privacy approval, package freeze or successful portal transfer.

## Binding, storage and reuse

New intents carry `finalizationProtocol: "sodpub-finalization-1"`. The binding derives from the exact managed completion binding, including original source/code/coordinator, complete preparation, submitted decisions, review mode, dialect and initial job title/description. The generation receipt additionally pins the complete three-task completion head; the package receipt pins that generation receipt. Each receipt retains its original producer attempt/intent and commit observation.

Files are fixed under the job root, outside the mutable output tree and outside the working ZIP:

```text
<jobId>/finalization/state.json          # intent, generation inventory, package receipt
<jobId>/finalization/result.json         # original private pipeline result
<jobId>/finalization/initial-package.zip # exact first dataset evidence ZIP
<jobId>/sodpub-output/                  # existing editable output tree
<jobId>/sodpub-output.zip               # existing refreshable working ZIP
```

There is deliberately no attempt to put a receipt containing the final ZIP hash inside that same ZIP. The first ZIP contains its ordinary checksums, preparation/completion evidence and generation execution context. External operating receipts bind those bytes. This is a local ownership/checksum protocol, not a signature, trusted timestamp or independent broker attestation.

Under the same exclusive API ownership and job lock, an authorized retry:

- recomputes generation only when it has no committed generation receipt;
- reuses a committed generation only after verifying the complete current output inventory and original result;
- rebuilds only checksum/ZIP closure if generation committed but the package did not;
- reuses a committed package only after checking original archive/result/receipts and the unchanged unfinished working tree/ZIP.

The API independently retains generation/package receipt hashes and passes them back as minimum anchors. Changed/missing observed receipts, removed managed markers, missing intents beside managed files, changed original archives and changed committed working output are refused. Exact restoration or a new job is required; there is no automatic repair or adoption of a loose archive. Interrupted uncommitted result/copy files may be replaced only by the owning continuation. Cleanup removes only exact declared-file `<UUIDv4>.tmp` regular files, never recursively or by adopting their contents. Read-only inspection performs no cleanup.

If generation stops before commit, unmarked jobs still repeat its report/writer section. New API jobs opt into [individual report/writer receipts](writer-checkpoints.md) and reuse only the verified committed prefix; the generation receipt additionally pins the final writer head. After a valid generation commit, retry does not rerun those helpers or invent new original report events. Reuse emits separate `finalization-generation-reuse` / `finalization-package-reuse` point observations; original producer records remain unchanged. Point events do not establish measured processing durations or reviewer effort.

Automatic review recovery now verifies preparation while the operation is still `prepare`; sealing the decisions publishes the transition to `complete`. This avoids demanding a not-yet-written review submission before that transition. Both local and Zeebe paths retain their existing queue, explicit retry/control rules and reviewed-message boundary. The new [version-2 adapter](eight-task-zeebe.md) invokes finalization in its report task after seven individually bound predecessor tasks; version 1 retains two sections. Distributed ownership and runtime/equivalence verification remain separate work.

## Inspection and original download

The workbench adds cached finalization status and an explicit bounded inspection:

```text
GET /api/jobs/:jobId/execution/finalization
GET /api/jobs/:jobId/execution/initial-package?sha256=<exact initialArchiveSha256>
```

Both require operator, data-steward or auditor access under the existing optional role policy, with normal admin access. Inspection takes the job lock and checks source, review, original completion snapshots, finalization receipt chain and retained result. If the package exists, it hashes the retained first ZIP. Before initial completion it also compares the entire current working tree, checksum text and working ZIP. After the API terminal receipt, current editable files and a subsequently refreshed working ZIP are deliberately outside inspection. `workingFilesVerified` states that distinction; the original inventory count is labelled as a recorded count in the browser. The API's `currentImplementation` comparison does not authorize replay with changed code.

The original-download endpoint requires a complete package receipt and an exact SHA-256 query pin from inspection. It selects only the fixed retained first ZIP, checks it and keeps the job lock through file delivery, including disconnected requests. It does not substitute the latest working package or accept arbitrary paths. Responses use no-store, exact length/SHA headers and no range delivery.

The German/English client checks observation shape/phase/hash relations within a 32 KiB streamed response limit. It can cancel inspection/download requests and export checked JSON. Before saving an archive, it checks the complete downloaded byte count and SHA-256 against the separately loaded inspection. Browser archives are bounded to **128 MiB**; a larger archive remains available through the authenticated endpoint. API/job/account changes cancel obsolete requests and prevent saving an obsolete response. The client request timeout is 120 seconds; cancelling it does not cancel a processing job or necessarily stop server-side verification waiting on the job lock.

For a larger archive, use an authenticated client with the exact inspection pin, for example on a local personal-key installation:

```powershell
curl.exe --fail --header "Authorization: Bearer $env:SODPUB_ACCESS_KEY" --output initial-package.zip "http://localhost:8080/api/jobs/JOB_UUID/execution/initial-package?sha256=INSPECTED_SHA256"
Get-FileHash -LiteralPath initial-package.zip -Algorithm SHA256
```

In this example `SODPUB_ACCESS_KEY` is a client-side environment variable containing your own access key, not a server configuration setting. Use the installation's configured authentication method; local mode does not require an Authorization header. Compare the local file hash with the inspected pin before using it. The endpoint serves private evidence including original CSV/review information, like the existing working evidence ZIP; it is not the filtered public-release bundle. Retention is job-local, not independent archival retention after deleting the job.

## Bounds and verification

- Journal: 8 MiB; private result JSON: 128 MiB.
- At most 10,000 files, 4,096 directories, 512 characters per relative path and 2 GiB total generated bytes.
- Each file and retained ZIP: 512 MiB. Combined limits may reject an inventory before any corresponding receipt commits; values are never silently truncated.
- Whole-file hashes use 64 KiB reads and path/held-file identity checks. Inspection checks original ZIP bytes, not a new extraction/per-member validation of that ZIP.

Individual report/writer checkpoints are now implemented for opted-in new API jobs, with verification deferred. Original data/device failure, arbitrary power loss, exhaustive interruption/concurrency paths and independent broker traces remain open. Build/type checks and generated API documentation are source evidence only. No functional, fixture, browser, recovery or live-portal tests were run or added for this increment; see the [implementation record](../research/finalization-implementation-2026-10-23.md).
