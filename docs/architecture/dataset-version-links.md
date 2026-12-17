# Explicit dataset predecessor declarations

Status: **Unreleased implementation, 5 November 2026. New declaration, history, reader, API, browser, inspection and Node/Docker behavior remains unverified.** Builds/static inspection are separate from functional acceptance; tests remain scheduled for 23–30 November.

## Connected dataset workflow

The Hosting & portals area of a completed job now offers **Link dataset versions and predecessors**. Read the current job, enter an optional completed predecessor job ID, read that selection, label this data version and explicitly confirm a reasoned declaration. The original CSV comparison and authoring templates remain separate preparatory actions; neither automatically creates this relationship.

Existing `release/dataset-version-manifest.json` and `dataset-version-diff.json` describe original-versus-improved observations **inside one job**. The new `release/dataset-version-links.json` retains deliberate associations **between jobs**. A declared predecessor is a human assertion, not inferred identity, proof of semantic equivalence, timestamp ordering, completed publication or an authenticated external statement. Labels are user text, not a sorting rule or automatic semantic-version scheme.

Both selected jobs must be completed. Original bytes/dialect are read through the existing bound original-source reader, with canonical directories, complete CSV hashes and bracketed manifest/dialect proofs. The child and selected parent's metadata locks are acquired in the same normalized order. Parent/source/history revisions from the preview must still match at admission. Unexpected changes to a job's recorded original bytes or delimiter refuse a new declaration rather than silently redefining its source.

## Retained snapshots and corrections

Every declaration contains a fixed request, exact original source point, actor/rationale/time, optional API account observation and optional predecessor history head/source point plus its **complete selected chain snapshot**. The snapshot is flat and ordered from immediate predecessor to its then-selected ancestors. It is not an open-ended recursive read of every ancestor's current files.

The current view starts with this job and the latest declaration's retained predecessor snapshot. With no declaration, the job is shown as an unlabelled independent observed source. A subsequent declaration can choose another predecessor, update its label or explicitly use an empty predecessor to declare independence. Earlier declarations remain in the file; already declared successors keep their original snapshots. No request rewrites a successor's past interpretation.

Job IDs cannot repeat within a selected chain. Self-links, a selected chain containing the child and deeper-than-bound chains refuse completely. Several children can name the same predecessor, so branches are possible. No directory order, timestamp or API response designates a global latest release. Parent creation time is not used to infer domain chronology.

Hashes protect the complete retained request/prefix/record structure. Each request pins the preceding history revision; each record hashes its full content and its request. The empty seed binds schema and job ID. Readers replay every local record and verify the original source remains consistent across its history. Recorded source timestamps and descriptor hashes remain point observations. Copied ancestor points and parent head pins do not independently revalidate all original files or complete ancestor histories.

## Existing publication boundaries

Declaring a predecessor changes the association history and marks the working evidence package stale. It does not rewrite CSV/CSVW/DCAT metadata, regenerate outputs, copy models or decisions, invalidate/grant semantic approval, submit a queue operation or contact CKAN/piveau. Refresh/package/archive workflows retain their existing rules. The history is an operational evidence file containing personal assertions; review the complete package before any separate public sharing.

**Updating an earlier portal record requires a separate explicit selection.** Default CKAN names and piveau origin IDs remain job-bound. The subsequent [existing-record workflow](portal-record-updates.md) now binds the selected original remote record, successful predecessor attempt, current target/configuration, actual ownership/content and explicit update intent while preserving original outcomes and uncertainty. The declaration itself does not redirect a publisher or permit cross-job overwrite. The separate publisher integration remains unverified and does not establish whole repeat-publication acceptance.

## API and retained intent

Steward/admin access is required:

```text
GET /api/jobs/:jobId/version-links[?parentJobId=<job-id>]
PUT /api/jobs/:jobId/version-links/:requestId
GET /api/jobs/:jobId/version-links/history?revision=<head>
GET /api/jobs/:jobId/version-links/requests/:requestId?requestSha256=<intent-hash>
```

PUT accepts `sodpub-dataset-version-link-request-1`: fixed UUID, expected own history head/source revision, optional exact parent job/history/source revisions, version label, actor, rationale and `confirmed=true`. In personal mode the asserted actor must match the current verified principal. Existing per-job operation summaries must be healthy/accepting with no pending work/dependencies for the selected jobs before mutation. The code rechecks that guard after complete reads and before writes.

One atomic history replacement appends the declaration after marking the package stale. Package status, declaration file and optional operational audit are separate effects, not one transaction. A failed audit projection leaves the declaration committed with an explicit warning. A late failure or lost response can leave the outcome unconfirmed. Reusing the same request ID/content returns historical reconciliation and never reinstates an old association; another content under that ID conflicts.

Historical request lookup reads complete checked history independently of current CSV availability. A found record confirms that intent's retained declaration, not its continued current selection. Absence is a point observation and does not cancel an in-flight request. Reads never replay writes. HTTP disconnects do not cancel an admitted mutation; bounded processing and its possible durable outcome still settle.

The server uses two feature-wide reservations across reads/writes, each held until **both computation and HTTP response settle**. Cooperative deadlines and response destruction do not prematurely free a running write/reader. This is local process admission, not a distributed lease or total-API resource guarantee.

## Browser lifecycle and private preservation

No new source read/poll runs automatically. Changing inputs clears confirmation; changed predecessor input needs another checked read. Input and unresolved-intent state join existing unsaved-work guards, and active operations use existing busy propagation. Job/access/revision checks suppress obsolete callbacks. The initial form and current chain are distinct from the selected parent's fresh preview.

Before PUT the browser retains the complete fixed intent and SHA-256 in tab session storage, using a job/API/account key without request headers. Inaccessible/invalid local notes block a new declaration until explicitly handled. Unknown responses keep the original note for explicit lookup or same-intent resend. Removing the local note requires confirmation and neither cancels a server operation nor reverses history. Browser storage is not encrypted, guaranteed after a crash or an installation backup.

The current view carries a checked content hash, complete own source descriptor, full current chain, count and last five declarations. A separate download reads **all local declarations** at the exact head. The browser checks MIME, complete length/hash/head headers, every original request/record/prefix and actual job binding before offering the private JSON bytes. Downloading no history does not fabricate a declaration. File names include the actual export hash; preserve that external pin.

The private file contains actor names/rationales and potentially account identifiers. Preserve original CSV files, full selected predecessor histories, relevant job/output/software/configuration evidence and installation backups separately. This export preserves copied chain snapshots and parent history pins, not every parent's complete historical record file or an executable environment. File hashes provide content binding, not an external signature or authenticated scientific truth.

## Read-only Node inspection

```powershell
node packages/core/dist/datasetVersionCli.js inspect --history ./private-version-history.json --sha256 <external-file-sha256>
```

Using current trusted compiled code, the inspector verifies the complete external file pin, strict structure, every fixed intent/prefix/record hash, source consistency and chain bounds. It reports the checked declaration prefix and latest locally declared chain, rechecks actual file/current software proofs and records runtime/software identities. It reads no original CSV or complete ancestor history, makes no API/portal request, does not independently authenticate authors and grants no approval or global-latest assertion. It executes no preserved software and changes no inputs. Exit 0 means the retained prefix passed this narrow inspection; errors return 1. No such inspection has been executed by the agent.

## Bounds and operational limits

| Boundary | Implemented bound |
|---|---|
| Original input per selected job | Existing source reader: 64 MiB CSV, 4 MiB manifest, 64 KiB dialect |
| Local history | 64 declarations; 8 MiB complete JSON including snapshots |
| Current chain | 64 distinct job nodes including this job |
| Version label / actor / rationale | 200 / 200 / 2,000 characters; nonempty without control characters |
| Request / observation | 16 KiB / 2 MiB |
| Recent declarations in view | Last 5, while all local history is checked |
| Computation/transfer | 120-second cooperative deadline; two admitted feature operations |
| Offline inspection | 120-second cooperative deadline; existing complete software-capture limits |

Full bytes/JSON/hash work requires memory and CPU beyond response sizes; bounds are not measured performance guarantees. External filesystem operators, old binaries and complete-file removal can bypass the local protocol. Histories are unsigned local files, not externally anchored immutable retention. No automatic purge, damaged-history reset, prefix truncation, source repair or ownership takeover is added. Interrupted writes/audit/package status and Node/Docker/filesystem/permission/concurrency/whole-flow behavior remain final-window acceptance obligations. See the [implementation record](../research/dataset-version-links-implementation-2026-11-05.md).
