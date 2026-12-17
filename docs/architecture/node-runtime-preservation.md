# Private observed Node-runtime preservation

Unreleased after finalized **1.145.0**. This operator workflow connects selected [build identities](build-deployment-identity.md) to the actual observed project files, installed dependency files, internal workspace links and the current Node executable. A separate preparation command copies those retained bytes and recreates internal links without installing packages, executing retained code or starting services. **Implementation/build observations are distinct from functional verification.** None of the new capture, inspection, preparation, verification or guard paths has been run by the agent. See the [implementation record](../research/node-runtime-implementation-2026-10-27.md) and [delivery plan](../technical-delivery-2026-11-30.md).

This addresses the gap between keeping a lockfile and keeping the locally installed bytes. It does not prove that installed packages match that lockfile, that the observed executable is the executable already loaded by another process, or that the prepared installation works on another machine. Local hashes provide content bindings, not signatures or evidence of scientific effectiveness.

## Inputs and offline boundary

Use a trusted compiled working tree produced by the existing `npm run build`. Select the component build records explicitly: `api`, `worker`, `frontend`, `monitor`, or a nonempty subset. The collector verifies every selected record, its complete selected source/output inventories and actual file hashes. The records must share one source identity. Selecting only `api`, for example, does not establish that any retained frontend or worker output has a matching build. Custom workspace declarations/layouts are not discovered or repaired.

Stop all services, development watchers, package installers, build commands and other consumers of this installation before inspection/capture. The maintenance command itself is the exception. `--all-processes-stopped true` records the operator's declaration; it is not a process enumerator or distributed lock. Existing API-owner, maintenance or restore claims on the installation, selected API data path or its ancestors cause refusal. No claim is deleted, recovered or overridden. Follow [normal coordinated shutdown](../operations/local-development.md#coordinated-development-start-and-stop) and the [ownership rules](api-data-ownership.md).

`--api-data-dir` must be the installation's actual API data directory, including an externally configured path when applicable. Its canonical selection is hash-bound to the plan. The default `services/api/data` and known workspace-root data directories are excluded too. The selected data directory cannot contain the project root or lie inside installed dependencies. An absent selected data directory is resolved through its existing canonical parent without creating it. This is explicit path exclusion, not discovery of every private state file. Preserve actual API data separately using [native snapshots](api-data-snapshots.md).

Root `node_modules`, installed dependency trees in declared workspaces, workspace source/output/support files, selected root manifests/notices, scripts, documentation, examples, infrastructure and build records are selected. Known VCS/agent/private-environment/report/log/cache paths outside `node_modules` are excluded; `.env.example` is public input. Dependency contents are retained as observed rather than filtered using project exclusions. Public-looking support directories and installed packages can still contain private bytes: capsules are **private and unredacted**, not public source archives.

The interpreter input is the actual file resolved from the current command's `process.execPath`. Its version/ABI/platform/architecture summary is retained alongside its file proof. Global npm, system executables, operating-system libraries, credential stores, arbitrary external configuration, portal/S3 contents and container volumes are not collected automatically.

## Commands

These commands describe the intended operator workflow; they were not run as verification. Replace every path, identity and SHA placeholder with actual retained observations. Existing parent directories must be canonical and regular; output directories must be new, disjoint from the project/selected data/input capsule and outside the existing protected trees. The collector never overwrites or automatically removes an attempt directory.

```sh
node services/api/dist/manageNodeRuntime.js inspect-current --components api,worker,frontend,monitor --api-data-dir /actual/api-data --all-processes-stopped true
```

Retain the returned plan and its exact `revision`. Inspection reads the selected installation; it does not reserve a capsule. Capture re-observes that installation, requires the same revision and repeats the source/dependency/interpreter inventory after copying:

```sh
node services/api/dist/manageNodeRuntime.js capture --components api,worker,frontend,monitor --api-data-dir /actual/api-data --all-processes-stopped true --revision PLAN_SHA256 --output /private/existing-parent/new-node-capsule --actor "Operator name" --rationale "Preserve selected candidate"
```

`actor` and `rationale` are local operator assertions, not authenticated signatures. A changed component selection, selected data path, file byte sequence, normal file mode, link spelling/target, build record or runtime summary changes the required plan. Counts/byte limits and an early serialized-manifest bound apply before output reservation. The attempt remains incomplete if a later check, cancellation or write fails.

Retain the actual returned `manifestSha256` independently. Full capsule inspection requires that pin, checks exact layout, every retained file byte proof, link descriptors, selected build bindings, attempt identity and manifest consistency:

```sh
node services/api/dist/manageNodeRuntime.js inspect --capsule /private/node-capsule --manifest-sha256 MANIFEST_SHA256
node services/api/dist/manageNodeRuntime.js prepare --capsule /private/node-capsule --manifest-sha256 MANIFEST_SHA256 --output /private/existing-parent/new-preparation --actor "Operator name" --rationale "Prepare preserved candidate without starting it"
```

Preparation requires matching `platform` and `arch`. It reads the complete capsule again, copies each file into the new output, applies recorded normal file permission bits, recreates internal links, checks the actual logical tree and rereads the complete original capsule before writing its final receipt. It never calls `npm ci`, build scripts, captured Node, package entry points, Docker or an application server. No environment variable is restored or configuration activated.

Retain the returned `receiptSha256` independently. In the following command, **`--data-dir` means the prepared installation root**, not the application's API data directory:

```sh
node services/api/dist/manageNodeRuntime.js verify-prepared --capsule /private/node-capsule --manifest-sha256 MANIFEST_SHA256 --data-dir /private/preparation --receipt-sha256 RECEIPT_SHA256
```

This checks the complete capsule, exact preparation layout, pinned receipt/attempt, every actual prepared file and the actual realized link targets/spelling. Its result is `recorded-preparation-bytes-matched`, with `servicesState: not-observed` and `osCompatibility: not-executed`. A past preparation receipt's `servicesStarted: false` does not prove that no services are running now. Subsequent installs/builds or application writes can change the prepared tree; they are not silently accepted as the original prepared bytes.

## Retained layout and link policy

The capsule has exactly three root entries:

```text
attempt.json
manifest.json
payload/
  project/   selected physical files and directories
  runtime/   node.exe on Windows, node otherwise
```

There are no physical links in `payload`. Logical links are retained separately in the manifest, with their path, canonical internal target, file/directory kind and original link-text SHA-256. The scanner does not recurse through links. External targets, missing/excluded targets, linked ancestors, unsupported file kinds and links directly into their own ancestors/descendants are refused. It does not download or substitute an external target.

Hardlinked source files are copied as independent byte files; inode sharing is not recreated. File reads stream in bounded chunks and check observed identity/size/timestamps/mode before and after reading. These checks plus full before/after inventories detect observed changes; they are not an atomic filesystem snapshot or protection against a hostile concurrently changing filesystem. Keep the installation quiescent.

Packed files use private normal permissions, while original normal `rwx` bits are metadata. The prepared root has exactly `project`, `runtime`, `prepare-attempt.json` and `materialized.json`. Preparation uses private directories and applies recorded normal file bits, without reproducing owners, ACLs, timestamps, special mode bits or original hardlink identities.

Links in the new preparation use relocated canonical targets, rather than the original raw link text. Windows directory links are junctions; other links use relative symlinks. Effective targets must remain in the selected `project` tree. The receipt retains each new link's representation and text hash. Platform permissions can prevent creation. Moving a preparation containing absolute Windows junctions can invalidate it; create and inspect a fresh preparation at the intended location instead of editing the receipt. Raw original spelling is not reconstructed from its hash.

Limits are **200,000 files, 100,000 directories, 10,000 links, 320,000 visited entries, depth 64, path length 768, 512 MiB per file and 16 GiB total logical file bytes**. The manifest is limited to **32 MiB**; attempt/preparation receipts to **2 MiB**, including an early link-receipt estimate. Serialized limits can be reached before count limits. Directory enumeration streams; hashing/copying is sequential and cancellation is cooperative. Late cancellation does not undo writes, and a metadata write already admitted can finish. An absent final manifest/receipt is not success; partial attempts are retained for explicit operator inspection, without automatic cleanup, retry or startup.

## Relation to whole-installation reproducibility

The new [combined native preparation](native-installation.md) now binds this capsule to selected original configuration/profiles/API-data materialization in one fresh private candidate. It retains an unchanged opaque capsule and separate prepared tree, compares available source/version evidence and verifies the existing child receipts. This is a separate opt-in workflow; capture/preparation here still does not automatically select data/configuration or start anything. All new joint paths remain unexecuted.

This capsule complements [Docker image/configuration/data preservation](installation-preservation.md) and [offline RDF replay](semantic-rdf-replay.md). It is a separate native artifact, not an automatically embedded installation-preservation request or an automatic startup option. Docker image/OS preservation, selected original configuration, locked validation profiles, API snapshots and opaque external backups retain their own pins and boundaries. The RDF replay software sidecar remains its original, narrower code/lock/runtime-summary observation; an independent Node capsule does not retroactively upgrade old export evidence.

Byte preservation and a matching logical tree are prerequisites, not proof of executable compatibility, native-addon/shared-library availability, package-vs-lock agreement, stable locale/timezone behavior or a successful scientific replay. Real capture/preparation/cancellation/link/permissions/Node/Docker/recovery checks remain scheduled for **23–30 November 2026**. Survey rankings compare SODPUB with other tools using separately bound criteria and evidence; this implementation produces no ranking or empirical result.
