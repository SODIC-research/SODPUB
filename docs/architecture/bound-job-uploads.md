# Source-bound CSV upload admission

Later Unreleased [evidence profiles](evidence-profiles.md) add optional `evidenceProfile: "dataset" | "full"` to the original request. The frontend selects dataset scope for new requests. An absent choice remains full and is not inserted when restoring an old request. If present, canonical request hashing appends `{methodVersion:"sodpub-evidence-profile-1",evidenceProfile}` to the existing array; absence leaves its original prefix and complete array unchanged. The job and managed execution retain the same exact optional choice. A changed choice requires a new request, and old strict servers may reject this newly supplied field. The legacy multipart route is unchanged. Runtime compatibility/recovery verification remains deferred.

**Unreleased after 1.145.0; functional, recovery, browser and Docker checks deferred.** This extends the [job workspace](job-workspace.md) with fixed-ID upload admission. The same original request can be inspected after a lost response without creating another job. It does not replace execution checkpoints, review, validation, publication approval or [API data ownership](api-data-ownership.md).

## Normal frontend flow

Before POST, the browser hashes the selected original CSV and retains a UUID, original filename, title, description, delimiter, source byte length/SHA-256, creation time and semantic request hash. One localStorage entry belongs to each request, scoped by API base and personal principal ID, or the explicitly shared installation scope. CSV contents and credentials are not retained there. The file is still required for explicit resubmission. Private JSON export contains metadata and hashes; protect it as project data. This increment provides export, not cross-browser import or synchronization.

The normal upload uses the dedicated source-bound endpoint. A missing/older API produces an explicit unsupported/unconfirmed outcome; the frontend never silently switches to legacy upload. The accepted job enters the existing inventory and processing workspace. A later list refresh or local-note cleanup failure does not turn confirmed admission into a failed upload.

WebCrypto is required for the original file hash and request UUID. Use a current browser with HTTPS, or local development through localhost. Missing browser capability is explained before dispatch. Selecting a confirmed existing job clears the selected file; it does not send another upload.

After an unknown response or browser reload, select the retained request and choose **Read admission state / Annahmestand nachlesen**. This is a GET only. If the original account matches and a current job is available, **Select the confirmed job / Bestätigten Job übernehmen** explicitly selects it while honoring unsaved-input guards. Otherwise retain the request and inspect the reported state. No background POST, automatic retry, rollback or claim recovery occurs.

An explicit upload with a selected request must use the same original filename, title, description, delimiter and complete original source bytes. Loading the original inputs is an explicit UI action; the user must choose the matching CSV. To perform an independent run, explicitly select **Start a separate new upload**. Different UUIDs can intentionally create different jobs from the same CSV. Removing a local note does not delete, cancel or reset any API job; confirmation explains that a later independent upload may create another job.

## Public protocol

| Operation | Contract |
|---|---|
| `POST /api/job-uploads/:requestId` | Operator/steward/admin; multipart has exactly `file`, JSON-string `request` and `requestSha256`. Source hash/length checked before namespace creation and on every explicit repeat. Fixed lowercase UUID v4 is also the job ID. HTTP 201 returns a checked admission observation and existing execution Location; processing runs independently. |
| `GET /api/job-uploads/:requestId?requestSha256=…` | Operator/steward/auditor/admin; exactly one required query field. Read-only pinned observation, without rehashing current CSV contents or starting work. Current authorization applies. |
| Legacy `POST /api/jobs` | Retains its previous server-generated UUID and synchronous/Prefer behavior. It does not gain the new protocol's duplicate-dispatch protection. |

The versioned request contains `schemaVersion`, `requestId`, `originalFileName`, `title`, `description`, `delimiter` and `source:{bytes,sha256}`. Its semantic hash is SHA-256 of UTF-8 encoding of:

```text
JSON.stringify([schemaVersion, requestId, originalFileName, title,
  description, delimiter, [source.bytes, source.sha256]])
```

The API separately retains the UTF-8 bytes and hash of the initial JSON field string admitted by the multipart parser; this is not a capture of the multipart envelope or arbitrary wire encodings. Object key order is not a semantic change; filename, metadata spelling, delimiter, CSV bytes and ordered tuple values are not normalized. The server derives the original owner and verified actor from authentication, and records version, implementation identity, engine and auto-approval policy. These fields cannot be supplied by multipart metadata.

## Retained sequence and interruption boundary

The API stores private controls under `.job-uploads/<requestId>` in the owned data directory, outside scientific output. Immutable exclusive writes retain `request.json`, `intent.json`, `manifest-initial.json`, `source.json`, `dispatch-start.json` and `dispatch-result.json`. Each later record pins earlier bytes. The original source remains at the ordinary job's `sodpub-output/original/dataset.csv`. Existing full-data snapshot/preservation traversal includes this private subtree; it must be preserved together with jobs, not manually deleted to enable a retry. Restoration behavior for this new protocol is unexecuted.

Per-request serialization and a separate short namespace-reservation lock prevent cooperating in-process callers from creating competing prefixes. The API refuses a colliding existing job before reservation. Before dispatch, explicit same-request continuation can adopt only allowed preparation directories, the exact initial manifest and a **complete, exact** original CSV. A missing source can be copied exclusively; a torn, foreign or different existing file is never overwritten or removed. Torn request/intent controls are inspection barriers. Successful exclusive file writes synchronize their handles; no cross-platform power-loss transaction is claimed.

The API persists `dispatch-start.json` **before** invoking the existing initial executor. Once that marker exists it never calls initial enqueue again for this UUID, even if the original process or HTTP response disappeared. This intentionally leaves a narrow unconfirmed gap when a crash occurred after the marker but before any matching durable execution state. The operator must inspect it; creating another request or altering controls is not automatic recovery.

| Observation | Meaning |
|---|---|
| `absent` | No upload journal observed for this exact ID. This does not assert that no legacy job exists. |
| `reserved` | Original request/owner/policy retained; complete source intake not yet established. |
| `source-retained` | Original source and initial manifest were retained; no dispatch admission established. |
| `accepted` | Either the controller's successful enqueue return was retained, or a matching durable execution intent is freshly observed. These evidence classes are explicit and distinct. |
| `unconfirmed` | Missing, conflicting, damaged or insufficient controls/execution prevent confirmation. No positive partial conclusion or automatic enqueue follows. |

`ownerMatches`, `binding`, `admission`, `continuation` and `reason` are separate fields. `controller-return-retained` does not prove that the HTTP client received a response. `durable-execution-observed` does not prove the earlier controller call returned, a worker ran or processing completed. A current job/execution may later be unavailable while historical admission remains retained. GET reads historical source proofs, not current-source equivalence. The upload owner binds repeat admission; it does not introduce private ownership for existing globally readable jobs.

`resend-same-request` offers explicit pre-dispatch continuation subject to full POST rechecking; it is not permission to overwrite damaged remnants. Changed implementation/version/engine/auto-approval policy or another original account blocks continuation. `inspect-only` means inspect retained state; `none` means admission already established. Recovery of execution, API ownership and remote publication stays in its existing explicit workflow.

## Bounds and verification debt

- New multipart route: 64 MiB original file, 64 KiB per field, two fields, one file, bounded field names/parts; at most two parsers active per API process before parsing.
- Intake controller: two active admissions, 180-second cooperative deadline, 128 KiB control-file reads/writes and at most 10,000 complete/partial journal directories. Full-store admission fails visibly; there is no automatic purge.
- Browser: at most 20 retained requests per access/installation namespace and at most 4,096 localStorage keys inspected. Request JSON is at most 64 KiB. Initial WebCrypto hashing reads up to the whole 64 MiB file into memory; this is not streaming or a browser/process memory bound.

Bounds do not cover total disk usage, all API clients, legacy multipart uploads, all browser/network buffers or decoded-object overhead. localStorage is not a cross-tab compare-and-swap lock, independent archive or guaranteed power-loss store. Same-ID server controls prevent repeated dispatch; they do not deduplicate distinct IDs, fence external filesystem writers or authenticate locally modified evidence with an independent signature.

The [implementation record](../research/bound-job-uploads-implementation-2026-10-31.md) distinguishes compilation/static evidence from unexecuted new behavior. Final-window checks must cover normal CSV-to-review, lost response/reload, exact reuse/concurrency, identity/policy changes, original lexical preservation, malformed/missing/torn controls and source, disconnect/shutdown, executor/Zeebe admission, limits/storage failure and Node/Docker snapshot restoration. Publication and scientific effectiveness remain separate verification scopes.
