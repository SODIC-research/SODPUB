# Public result-CSV hosting

Unreleased after finalized **1.145.0**. A separate S3-compatible hosting path now connects the approved result CSV to a prospective public URL, a retained transfer operation and the existing piveau metadata publisher. **The agent has not called the new preview, uploader, public reader, receipt assessment or browser controls, and has not contacted storage or a portal.** Builds/type checks and static source/artifact inspection are separate from the functional, browser, provider and interruption checks deferred to 23–30 November. See the [implementation record](../research/public-distribution-implementation-2026-10-26.md).

## Configure an explicit public destination

Use the existing S3 endpoint/credentials plus an explicitly separate publication bucket:

```dotenv
S3_ENDPOINT=https://storage.example.org
S3_REGION=us-east-1
S3_ACCESS_KEY_ID=publication-writer
S3_SECRET_ACCESS_KEY=configure-privately
S3_FORCE_PATH_STYLE=true
S3_DISTRIBUTION_BUCKET=sodpub-public-data
S3_DISTRIBUTION_PUBLIC_BASE_URL=https://data.example.org/sodpub-public-data
S3_DISTRIBUTION_PREFIX=sodpub
```

`S3_DISTRIBUTION_PUBLIC_BASE_URL` must map to the **root of that publication bucket**. It may contain a deployment/CDN path. The object key is appended exactly once; do not include the configured prefix in the base URL again. Credentials, query strings and fragments are refused in endpoint/base URLs. Only explicit HTTP(S) URLs are supported; use HTTPS for the intended real installation. Configuration is operator input, never a user-supplied probe destination.

The new opt-in [Compose override](../../infra/docker/compose.distribution.yml) passes these variables to the API. It creates no storage server, bucket, credentials, DNS/CDN mapping or public policy. Configure those externally, then combine with the normal deployment and, when wanted, the piveau connector:

```sh
docker compose -f docker-compose.yml -f infra/docker/compose.distribution.yml -f infra/docker/compose.piveau.yml up -d --build api frontend
```

This is an operator command for later use; the agent did not execute it. Existing Docker setup/profile requirements still apply. Restart the API after changing configuration or credentials.

There is **no fallback to `S3_BUCKET`**. When both bucket names are configured, equal names are refused. The existing [object-storage evidence backup](object-storage-export.md) can include originals, drafts and reports; it is not the public hosting workflow. This hosting path sends only `improved/dataset_improved.csv`. It never changes bucket policy/ACLs or copies the original/evidence package to the public destination. Actual external policy isolation still requires operator verification.

## Workbench sequence

1. Complete initial CSV review. In metadata, open **Host reviewed CSV for the portal / Geprüfte CSV für das Portal hosten** and explicitly load the local preview.
2. Inspect the result CSV byte count/hash, target bucket/key and prospective URL. The key is `<prefix>/<job UUID>/<exact CSV SHA-256>/dataset.csv`; an empty prefix is permitted. Copy the URL and deliberately save it as the distribution URL in the existing metadata editor.
3. Run official metadata validation and renew all required role signoffs. The hosting path reuses the existing final-publication decision and its metadata/role/current-assessment requirements. It never edits or approves metadata automatically.
4. Reload the preview. The saved URL must exactly equal the prospective URL. Enter actor/rationale and explicitly confirm **one conditional upload and one subsequent public byte check**.
5. Submission uses the existing retained background queue. HTTP 202 is acceptance for execution. Inspect the exact operation ID, original PUT outcome and separate public verification under Background operations. A missing response is reconciled by the existing account-scoped retained request; no automatic resubmission occurs.
6. When public bytes match, reload the piveau preview and explicitly publish metadata through its normal gates. CKAN remains a separate publisher that uploads its own fixed resource list. No metadata transfer follows the hosting operation automatically.

The form participates in workbench busy/unsaved-change protection. Loading is explicit, bounded and cancellable from the browser; cancelling the wait does not preempt an in-progress server read. Selection/access/workbench changes fence old responses and reset confirmation. The browser checks complete response shape, requested job and exact content SHA-256. Loaded-preview JSON contains bindings, not credentials or CSV cell values. Copying a URL does not save it in metadata.

## Exact source, intent and effects

`GET /api/jobs/:jobId/distribution/preview` requires Data Steward/Admin, a completed job and no query parameters. It performs local reads only under the existing metadata lock. The observation binds exact CSV/CSVW bytes, current draft revision/bytes, signoff bytes, nonsecret S3 destination and prospective URL. Invalid/partial target configuration remains a blocker; missing/oversized/unsafe evidence refuses a successful preview. Linked ancestors/files, hard-linked selected files and changed held file observations are refused.

Transfer uses `POST /api/jobs/:jobId/operations` with `kind: "distribution-upload"`, the complete operation revision and exact `publicationRevision` from this preview. Existing actor/rationale/UUID/confirmation, implementation/profile/full-output/identity bindings, same-ID reconciliation, one-job admission and serial dispatch apply. Execution rechecks the current complete input and hosting preview under the source lock before effects.

The operation UUID is the exclusive attempt directory:

```text
sodpub-output/connectors/distribution-publications/<operation UUID>/request.json
sodpub-output/connectors/distribution-publications/<operation UUID>/result.json
```

The private request is written exclusively and synced before remote work. Durable result updates preserve `sending`, original PUT outcome and the separately observed public check. Recording attempts first marks the mutable evidence ZIP stale. Retained archives are not rewritten. API ownership/drain, persisted operation commit fences, possible remote-effect boundary and existing audit/inspection rules remain authoritative. The protected `publishing-distribution` boundary lets an in-progress remote operation finish rather than pretending it was rolled back.

The uploader sends one `PutObject` with exact CSV bytes/length, `text/csv`, SHA-256 checksum and `If-None-Match: *`. SDK retries are disabled; no delete, tag, ACL change, bucket creation or multipart recovery is added. AWS documents conditional creation and existing-object refusal in [PutObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_PutObject.html) and [conditional writes](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html). Compatibility with the operator's S3 provider is unverified; refusal never causes an unconditional fallback.

After durably recording the PUT outcome, the confirmed operation performs **one unauthenticated GET** of the derived public URL, with no redirect or retry. It requires HTTP 200 and compares the complete retrieved body length and SHA-256 to the selected CSV. Reads exceeding the expected length are refused without consuming an arbitrary response. It sends no S3/API credentials to the public URL. Returned content values are not retained; timestamp/status/byte/hash observations are retained separately. A successful GET describes that observation, not continuing availability, remote storage identity, public policy correctness or semantic correctness.

| Observation | Meaning |
|---|---|
| PUT `accepted` | A 2xx S3 response was observed. This alone does not establish public access. |
| PUT `rejected` | A known 4xx response refused this attempt. HTTP 412 stays a rejected upload and alone proves no byte equality. |
| PUT `uncertain` | Missing response/5xx/transport failure does not establish whether the write was applied. |
| Public `matched` | One complete unauthenticated HTTP 200 body matched the selected CSV bytes/hash. It may confirm an existing object after a rejected/uncertain PUT, without rewriting that outcome. |
| Public `different` | Retrieved bytes differ or exceed the selected CSV length. No matching-public-data claim is made. |
| Public `unavailable` | Complete comparison could not finish, including denial, redirects, non-200 response or timeout. Absence is not inferred. |

Queue `succeeded` means the domain call returned its observations; it does not merge PUT acceptance and public matching into one invented success. Interrupted/storage failures can leave only the earlier receipt. Original incomplete/uncertain outcomes are not replayed on API restart. Unknown PUT effects require documented inspection before another hosting operation. Generic retry is disabled for this new kind: return to its current target preview and explicitly confirm a fresh request. An existing matching object can be checked after another conditional refusal without overwriting it.

## piveau handoff and bounds

For URLs inside the **currently configured publication prefix**, the piveau preflight checks retained local public-byte evidence under its existing source lock. The URL must belong to the **exact selected job namespace**; another job's managed URL is stale, never an external-hosting bypass. It requires a complete checked request/revision, current result-CSV hash/length, same nonsecret target and matching public-GET receipt. Up to 100 attempt directories are inspected; damaged/missing/over-limit evidence remains unavailable/missing. Another managed CSV hash is stale. The preview returns `distributionHosting` as `external`, `public-verified-retained`, `missing`, `unavailable` or `stale-url`; the last three block that piveau transfer with readable workbench explanations.

External hosting URLs retain their existing manual-hosting contract. piveau preview/publication never starts a new storage/public URL probe or upload. A retained matching GET is historical evidence; later remote changes and portal indexing remain outside that check. Existing current metadata/RDF/signoff and retained piveau-operation gates still apply.

| Bound | Scope |
|---|---|
| CSV | One file, at most 64 MiB; source is held in memory for its exact PUT. |
| Preview response | At most 32 KiB; complete browser shape/job/content checks. |
| Manual preview admission | Two concurrent readers globally, one per job; excess gets HTTP 429. |
| Remote operation | One conditional PUT up to 120 seconds, then one public GET up to 60 seconds; filesystem/lock/SDK cleanup may take longer. |
| Public response | Streamed hash; at most the exact selected CSV length, itself at most 64 MiB. |
| Queue/attempts | Existing retained-store/per-job quotas and inspection rules; same ID never triggers another execution. |

Single-process locks coordinate cooperating writers, not external administrators or multiple APIs sharing data. Build/static observations do not establish provider enforcement, real public routing, source/role races, cancellation/recovery, drain behavior or browser correctness. Those remain final-window verification work; finalized 1.145.0 and its archived bytes are unchanged.

## Recheck the public file

The publication work area provides a separate manual [current public-file observation](public-distribution-observation.md) for the saved primary/additional CSV and retained Turtle representations. It uses the checked historical hosting proof, one bounded public GET and a local context recheck. It does not replace the original PUT outcome or its post-upload evidence, change signoffs or retry a transfer. The returned observation can be downloaded as private JSON; actual provider/browser acceptance remains deferred.
