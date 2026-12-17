# Build identities and current file observations

Unreleased after finalized **1.145.0**. Normal builds now identify selected source inputs, generated component files and the build's Node context separately from the application version. API, worker, frontend and independent monitor have their own build records. Local build/metadata generation and static inspection were observed; **API file-verification, browser, Docker and deployment behavior remain untested** until the planned verification window. See the [implementation record](../research/build-identity-implementation-2026-10-25.md) and [delivery plan](../technical-delivery-2026-11-30.md).

## Generate and preserve build records

To retain the actual observed installed package and Node executable bytes alongside selected records, use the separate [Node-runtime preservation workflow](node-runtime-preservation.md). Build records by themselves still describe their existing source/output/context scope; they do not attest installed dependencies, loaded process bytes or operating-system libraries. The new capsule/preparation paths are implemented but functionally unverified.

```sh
npm run build
```

After compiling all five workspaces, the existing build command invokes `scripts/buildIdentity.mjs all --mode local`. It writes `.sodpub-build/api.json`, `worker.json`, `frontend.json` and `monitor.json`. Frontend output additionally receives public **`sodpub-build.json`**, containing summary hashes/counts rather than the source file inventory. `npm run clean` removes the workspace outputs and this generated metadata cache; no job data is selected for deletion.

Component builds can explicitly refresh one record after compiling that component:

```sh
node scripts/buildIdentity.mjs api --mode local
```

`npm run dev` still builds core and starts coordinated API/frontend development. It does not silently replace a previous build record. Source or compiled-file changes can therefore be visible as differences from the last complete recorded build. An absent record is a supported diagnostic state and does not by itself prevent normal CSV work.

The generated directory is a **mutable build cache**, ignored by Git and source packaging. Preserve the chosen build records alongside source/archive/image verification evidence before another build or clean. Records inside a retained image travel with that image; keep the actual image identifiers separately. No automatic immutable build-history library or signature is claimed.

CI/release definitions additionally retain only the selected generated JSON build records as workflow artifacts for 90 days. The Node/OS lifecycle matrix records its API build; the full CI/release build retains all component records. Hidden-file inclusion is explicitly scoped to these paths using the existing [upload-artifact action](https://github.com/actions/upload-artifact/tree/v4#uploading-hidden-files). Those workflows have not been triggered here; archive selected final evidence separately for long-term journal/dissertation preservation.

## Docker integration

Each existing Dockerfile invokes the same standalone dependency-free Node generator with `--mode docker` after its relevant compilation. API/worker restore the original root lockfile before generating their final-stage record. The monitor's builder receives the same public source scope, while its final image still carries only its own runtime/configuration/assets/notices and build record, with no API/core runtime dependency.

| Image | Full recorded inventory |
|---|---|
| API | `/app/.sodpub-build/api.json` |
| Worker | `/app/.sodpub-build/worker.json` |
| Independent monitor | `/app/.sodpub-build/monitor.json` |
| Frontend | `/usr/share/doc/sodpub/build-identity.json` |

The frontend's public summary is served with its static assets. The other records are not made public file-serving routes. The root Docker ignore rules explicitly include the new build script and ignore generated build caches/coverage. Docker's [context and ignore rules](https://docs.docker.com/build/concepts/context/) determine which files can reach `COPY`; the generator uses the corresponding fixed source scope rather than scanning the whole host installation. No container/image was built, pulled or started to verify this increment.

Source inputs include the selected application/workspace trees, `infra`, public dataset examples, root package/lock/TypeScript manifests, LICENSE/NOTICE, `.dockerignore` and the three selected build/profile scripts. Dependency/build/report directories, `.env`/`.env.*`, logs and known workspace-root data directories are excluded. Runtime configuration, the root Compose deployment file, external volumes/services and uploaded job data are not added to the image record. Custom source/ignore/workspace layouts require an explicit collector update; changed workspace declarations already refuse generation.

## Recorded identity

Full records use `sodpub-build-identity-1`; public summaries use `sodpub-build-summary-1`. They contain component/version, declared `local`/`docker` generation mode, build Node/platform/architecture, source/output digest and counts, declared pinned Docker base references, an identity digest and explicit evidence scope. A mode flag or base reference does not establish the actual running container/image.

Every selected file has a relative path, exact byte count and SHA-256. Paths are ordered lexically. Each inventory digest hashes UTF-8:

```text
JSON.stringify(entries.map(({path, bytes, sha256}) => [path, bytes, sha256]))
```

The identity digest additionally binds the schema/component/version/mode, builder Node/platform/architecture, both inventory digest/count/byte triples and ordered declared base-image references. The source implementation is in the shared [protocol](../../packages/core/src/buildIdentityProtocol.ts) and standalone [generator](../../scripts/buildIdentity.mjs). Generated times/random IDs do not enter the identity. Actual source/output inventories are rechecked before records are written; a failed build is not a completed identity capture.

API/worker outputs include compiled core and their own compiled code. Frontend outputs include its static build files; the public summary itself is excluded to avoid a self-reference. Monitor outputs include its compiled code, public assets and bundled example configurations. Runtime mounts or extra selected configuration files are separate observations.

These hashes observe selected file bytes. They do not prove installed dependency bytes, loaded modules in memory, an actual OCI image ID/digest, a signed build origin, a bit-for-bit reproducible image, complete external configuration or scientific effectiveness. Lockfile consistency and declared pinned `FROM` references are narrower evidence. Real deployment verification must retain resolved image/configuration/service observations separately.

## API and operator view

Open **Service status → Software state and build identities**. Loading records and verifying actual files are separate actions. The panel distinguishes absent/invalid/unavailable records, unchecked/matched/different/incomplete file observations, current Node runtime and source-TypeScript versus compiled-JavaScript execution. It can download the loaded observation and frontend summary as JSON.

```text
GET /api/ops/build-identity
GET /api/ops/build-identity?verify=files
```

Auditor-or-higher access follows the existing authentication policy. The default read validates the record's bounded structure and internal checksums, then returns a summary. It does not rehash the selected source/output files. `verify=files` explicitly reads the complete bounded selected inventories and detects changed, missing and additional entries. Unknown query options are refused. One full verification runs per API process; another receives 409 and requires an explicit later request.

Responses use no-store and vary on authorization. Server/browser deadlines are 120 seconds; cancellation is cooperative between directory/file reads and hashing chunks. Source/data mutation, Docker-socket access, environment dumps, network probes, replay and job execution are not part of this endpoint. The browser clears previous data on account/API changes or denial, checks response schema/summary identity, and bounds reads before JSON export. A failed read leaves retained data explicitly historical.

The frontend separately reads its public summary from its own origin without forwarding API credentials. The panel reports whether the two recorded source identities/versions agree. This is a comparison of recorded declarations and does not fetch/hash every frontend asset or establish that two services use the same data installation. Missing frontend metadata remains unknown, including ordinary development servers without a prior frontend build.

## Limits and interpretation

Each source/output group permits 8,192 files, 32 MiB per file and 256 MiB total, with a bounded directory inventory. Full build documents permit 4 MiB; API/browser summaries permit 64 KiB. At most 20 difference paths are listed while complete counts are retained when verification completes. An unavailable verification exposes partial counters as partial, rather than a prefix success.

Reads verify held-handle/path identity, size and modification time, but this is not an atomic filesystem snapshot or protection against an external administrator rewriting files. `matched` means selected files matched when inspected, not continuous currency or service availability. API production images carry source inputs for existing research metrics; minimal worker/monitor/frontend runtime layouts do not promise all those source files remain present for an equivalent in-container scan.

The default API record location is `.sodpub-build/api.json` relative to the installation root. An operator can select another existing record with `SODPUB_BUILD_IDENTITY_FILE`; a relative value resolves against that root. No request can supply a record path or arbitrary file scope. The source-implemented [operator deployment collector](deployment-observations.md) separately connects embedded records to selected actual Docker/image/mount observations when explicitly invoked; its Docker/CLI behavior remains unverified. Build evidence also complements [review-bound CSV replay](reviewed-csv-replay.md), [exclusive API ownership](api-data-ownership.md), the [service dashboard](service-status-dashboard.md) and later final-week deployment/ranking evidence.
