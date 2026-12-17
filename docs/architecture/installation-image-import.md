# Controlled import of selected image contents

Unreleased after finalized **1.145.0**. A Node operator CLI now connects a pinned [prepared installation](installation-materialization.md) to explicit image import on a selected Docker daemon, with before-write records, per-image outcomes and separate read-only observation. **Source implementation and compilation are separate from runtime verification.** The agent has not run this importer, converter, journal inspector, new daemon probes or observation command; no image was loaded/tagged/started for this increment. See the [implementation record](../research/image-import-implementation-2026-10-25.md).

This step registers selected image configuration/filesystem contents. It does not start services, create volumes, resolve runnable configuration or establish a recovered installation. Original gaps remain visible even if every available recorded image is present. Actual Docker/format/interruption behavior remains unverified until the planned final-week checks.

## Selection and explicit preconditions

Use the trusted compiled working tree with Node.js 22 or later and the operator's configured Docker CLI/context. The API/frontend receive no daemon socket or image-import web endpoint.

Adapt the [request template](../../examples/deployment/image-import-request.json): select the prepared directory and exact `installation.json` SHA-256, the Docker context and expected daemon ID, plus actor/rationale. Paths resolve relative to the request file. Replace every placeholder. The expected daemon ID can be observed explicitly with the operator's ordinary Docker tooling:

```sh
docker --context CHOSEN_CONTEXT info --format '{{json .ID}}'
```

This example was not run by the agent. Keep the materialized target offline, including its API/watcher/maintenance processes, and stop other image writers for the selected daemon for the import window. The CLI requires both explicit declarations. They express operator preconditions, not a distributed daemon lock or evidence that uncooperative external writers are fenced.

Initial validation reuses the complete pre-start installation/preservation checks. With retained API data this can temporarily acquire/release the existing data ownership metadata; it is not entirely write-free filesystem inspection. Original source paths inside saved requests are never replayed. Every available unique image in the selected original is included. Missing/unavailable images and other original gaps are retained rather than converted into successful imports.

## Import, inspect and observe

Prepare a private request and a new journal output whose parent exists:

```powershell
$imageImportPin = (Get-FileHash -LiteralPath data/image-import-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageInstallationImages.js import --request data/image-import-request.json --request-sha256 $imageImportPin --output data/image-import-2026-11-23 --all-processes-stopped true --exclusive-image-writer true
```

The first JSON output line identifies the **attempt SHA-256 before any load**. The final line, when available, identifies the independent **result SHA-256**, per-image outcomes and original gaps. Preserve both pins separately. Output paths must be new, outside source/input/claimed trees; no output is overwritten, merged or cleaned automatically.

Inspect retained records without contacting Docker:

```sh
node services/api/dist/manageInstallationImages.js inspect --directory data/image-import-2026-11-23 --attempt-sha256 LOWERCASE_ATTEMPT_SHA256 --result-sha256 LOWERCASE_RESULT_SHA256
```

If interruption prevented a final result, omit `--result-sha256`. A missing final result stays unknown; malformed/unreadable records are not silently treated as absence. Without an external final pin, a present result is reported as recorded/unpinned rather than independently pin-confirmed. Step envelopes/proofs are checked where available; a recorded complete result requires consistent step evidence.

To collect **fresh current image responses** after an incomplete attempt:

```sh
node services/api/dist/manageInstallationImages.js observe --directory data/image-import-2026-11-23 --attempt-sha256 LOWERCASE_ATTEMPT_SHA256 --output data/image-import-observation-2026-11-24
```

Observation uses the original explicit context/daemon/image plan. It performs read-only Docker queries and writes a new private receipt directory. It neither loads images nor rewrites an earlier unknown result. Current matching IDs do not prove a past failed command completed successfully. An unavailable observation stays unavailable. These examples were not executed.

## Import representation and content identity

Docker's [load command](https://docs.docker.com/reference/cli/docker/image/load/) normally restores repository tags too. The importer therefore derives a single-image stream containing original configuration bytes and the same ordered uncompressed filesystem changesets, with **`RepoTags: null`** and no legacy repository/OCI reference metadata. It preserves the input archive; no extraction or saved-code execution occurs in Node.

The [Docker image specification](https://github.com/moby/docker-image-spec/blob/main/spec.md) defines configuration-based image IDs, uncompressed layer identities and manifest paths. The converter uses those content relationships, not source repository aliases. Existing supported Docker/hybrid and single-image OCI inputs pass the same bounded configuration/layer checks before streaming. Gzip layers are decoded to their checked original changeset bytes. Repeated identical DiffIDs share one emitted file while the manifest retains their ordered references.

The derived TAR uses fixed paths, zero timestamps, fixed metadata, USTAR headers and bounded local PAX size records when needed. It carries a separate method identifier, exact streamed byte count and SHA-256. It is sent directly to the fixed Docker load command, with backpressure; the full derived stream is not buffered in RAM or retained as a second archive. Its proof identifies derived bytes, while the original archive SHA identifies retained inputs. Other metadata/referrer/signature/repository state is not restored by this content-only step.

Before any write, the exact context must identify the requested daemon. Existing matching immutable IDs are observed again and skipped. Exact image responses establish observed presence; a bounded successful ID listing is used after unavailable exact inspection. Not-listed means the ID was not seen in those daemon responses, not a proof about filtered/compromised/unreachable services. Ambiguous or invalid responses are unavailable and do not establish success.

After a load, the CLI must complete and the target must report the expected ID/platform/ordered layer identities. Daemon identity/context is checked again. Repository digests, reported sizes and local cache metadata can differ independently; native service execution remains a separate check. This source implementation has not established real loader compatibility, including the derived stream's extended-size boundary.

## Journals and outcomes

| Record | Meaning |
|---|---|
| `request.json`, `attempt.json`, `attempt.sha256` | Exact private request, fixed operation ID, original installation pin, target/context/operator declarations, selected available images and original gaps. |
| `steps/<index>-start.json` | Synced write boundary before creating the owned load client; includes original archive pin and expected stream size. It is an intention/possible-effect boundary, not a success receipt. |
| `steps/<index>-end.json` | Recorded per-image response/outcome when writing that receipt succeeded. |
| `result.json`, `result.sha256` | Final outcome with attempt binding, per-image before/after responses, derived stream proofs and hashes of successfully written step records. |
| Separate `observation.json` | Fresh selected daemon responses; original attempt/result remain unchanged. |

Per-image states are **already-present**, **loaded-confirmed**, **effect-unconfirmed** and **not-attempted**. Complete concerns available selected identities observed in sequence; it does not mean all installation dependencies exist or all images were simultaneously observed at one atomic instant. A failure after the write boundary stays effect-unconfirmed, even when subsequent inspection might find the image. The loop stops and does not retry, retag, delete cache layers/images or roll back daemon state.

Import exits 0 for its complete selected-image scope, 2 for a retained incomplete result and 1 for an error preventing a valid result. Observation exits 2 when selected current responses are incomplete/different/not-listed. Offline journal inspection checks recorded integrity, not current daemon availability; a missing final result is explicitly reported. Partial files and unknown effects remain for diagnosis, with no automatic repair/removal.

## Limits and remaining deployment work

The input retains the existing 8 GiB/archive, 8 GiB total expanded layers, bounded metadata/entry/path/index rules and supported plain/gzip formats. The derived stream permits 9 GiB for uncompressed content plus deterministic framing/configuration. Requests allow 256 KiB, private records 8 MiB, 16 images, bounded image listings and 64 KiB per CLI output channel. Input conversion has a ten-minute cooperative scope, the owned load client five minutes and the overall operation one hour. Large selections can hit these bounds depending on storage/transport; no throughput guarantee is claimed.

Cancellation terminates and awaits only the owned Docker CLI process, escalating if necessary; it does not terminate a container/API or undo daemon effects. Daemon output is bounded/discarded rather than copied into shared logs. Exclusive private file creation/sync does not establish atomicity, secure Windows ACLs, signed origin/custody or power-loss durability. The collector records version/Node/platform/execution context; exact host binaries/source still need separate preservation.

Keep journals/materialized inputs private: images and original configurations can contain credentials/data. A daemon's responses are trusted observations, not cryptographic attestation. Concurrent/uncooperative writers, source changes, remote transport behavior, unsupported engines/platforms and unexpected loader semantics remain explicit verification risks. Run final before-start materialization verification again when needed, prepare explicit runnable configuration using the selected immutable image IDs, then collect real post-start service/portal evidence. None of those service-start or runtime-verification actions has been performed here.
