# Local Docker workflow

Version 1.145.0 enforces [exclusive API data-directory ownership](api-data-ownership.md) before job recovery or background writes. Stop older API instances before upgrading. Clean shutdown drains tracked requests/uploads/queues and releases the claim; the current Compose grants 35 seconds for the default 30-second server deadline. Release checks verify second-owner refusal, clean reacquisition and ordinary API-container recreation with retained jobs, metadata, profile assets and monitoring history. A forced stop/crash can retain an owner or maintenance claim. Follow the linked offline inspect/recover procedure against the same data volume before restarting; keep existing jobs and volumes. Controlled API process termination and exact offline recovery are verified on Windows/Linux; arbitrary interruption, forced-container shutdown deadlines and power-loss behavior remain separate checks. See the [recovery verification](../research/execution-recovery-verification-2026-10-21.md).

For optional real BPMN coordination, use the [version-2 eight-task guide](eight-task-zeebe.md); the [version-1 guide](zeebe-execution.md) remains for retained old bindings. The base `camunda` profile still uses contract-only worker inspection. The explicit overlay selects broker-controlled new uploads with a separate worker credential; it does not activate automatically in the default local workflow. Both models are available from the updated worker, with named-volume broker persistence. Live adapter/container/recovery verification is deferred.

Prepared source version 1.145.0 defaults to `sodpub-api:1.145.0` and `sodpub-frontend:1.145.0`, built from this source directory. The default Compose project runs the API's local orchestrator and a built React frontend served by unprivileged Nginx. PostgreSQL is optional. The frontend proxies `/api/` to the API on the Docker network; it does not use the Vite development server or a browser-side API token. This is a local research environment, with authentication disabled and published ports bound to loopback. Remote or multi-user operation needs separate authentication and TLS configuration.

## Start and stop

Run from the repository root with Docker Engine/Desktop running in Linux-container mode and Docker Compose v2 or later:

```sh
docker compose build api frontend
docker compose run --rm --no-deps profile-init
docker compose up -d --wait api frontend
```

Open <http://localhost:5173>. The API health endpoint is <http://localhost:8080/health>. No host Node installation or copied `.env` is needed for this path. `SODPUB_FRONTEND_PORT` and `SODPUB_API_PORT` can change the host ports through the shell or Compose's `.env` interpolation. Application `.env` files are neither copied into images nor loaded into containers.

Open **Service-Status** in the frontend's top action bar for the [service dashboard](service-status-dashboard.md). Compose supplies the frontend health URL automatically; PostgreSQL is probed when the audit override is enabled. The API samples even with the dashboard closed and saves its bounded history and confirmed incidents under `.monitoring` in the existing data volume. `SODPUB_MONITOR_INTERVAL_MS` controls the delay between background rounds (default 15000; `0` disables them). Unknown/unconfigured services remain explicit. Monitoring requires a running API process.

The explicit `profile-init` step installs and hash-checks the 26 assets in `infra/shacl/dcat-ap-de-3.0.lock.json`, including the 16 direct vocabulary imports. Eight EU graphs are bundled; eighteen other assets need network access on first use. Later calls verify the cache. The API mounts this separate profile volume read-only. Without these assets, CSV processing and review still run, but official metadata validation reports an error and cannot grant publication approval. Normal API requests do not download profiles. See [official DCAT validation](official-dcat-validation.md) for the assessment's scope.

Stop the core services while retaining jobs and profile assets:

```sh
docker compose down
```

The named `sodpub-data` volume stores uploads, job state and evidence. `sodpub-profiles` stores the validation assets. Their actual names include the Compose project name. Reusing the same project retains these volumes across container recreation; changing the project name creates a separate environment. **Adding `--volumes` deletes persisted data.** Back up existing volumes before any migration. Volumes created by older root-running images may require an explicit ownership migration to UID/GID 1000; the new images do not rewrite existing volume permissions automatically.

## Optional PostgreSQL audit

Use the override as well as the profile to configure the API and wait for a healthy database:

```sh
docker compose -f docker-compose.yml -f infra/docker/compose.audit.yml --profile audit up --build -d --wait api frontend postgres
```

PostgreSQL records job and audit rows; the job files remain in `sodpub-data`. The database has its own named volume and no published host port. Its fixed credentials belong to this local fixture. Enabling the `audit` profile alone starts PostgreSQL without wiring it into the API.

After enabling the overlay, open **Service-Status → Gespeicherter Audit-Verlauf → Ziel und Umfang der Übertragung**. Inspect the displayed destination, choose the pending part or the complete retained history, enter the confirming person and rationale, then confirm the destination and scope. Delivery starts only after that explicit confirmation; starting PostgreSQL alone does not authorize copying existing history. The API can continue local CSV work while database delivery is unavailable.

Stop this configuration with the same override and profile, retaining all volumes:

```sh
docker compose -f docker-compose.yml -f infra/docker/compose.audit.yml --profile audit down
```

## Build inputs and boundaries

Node, Nginx, PostgreSQL, Neo4j and Zeebe have exact image digest references. The local MinIO build pins its Alpine base digest and the SHA-256 checksums of the official release binaries and license files. Workspace dependencies are installed using `npm ci` and the committed lockfile, then development dependencies are pruned from the API/worker runtime. The original lockfile is retained for provenance. The build context allows only required source, configuration, profile scripts and example datasets; it excludes host dependencies, outputs, user data, environment files and repository/tool state. Source remains in the API image because existing architecture reports inspect it.

API and frontend run without root, with read-only root filesystems and temporary writable storage. Health checks gate frontend startup. These properties and the functional workflow have been [checked with real containers](../research/docker-verification.md). Pinned inputs do not imply byte-identical builds across architectures or timestamps, and pins need deliberate maintenance.

| Optional profile | Scope |
|---|---|
| `setup` | Explicit profile cache initialization; exits after verification |
| `audit` | PostgreSQL; use the override above to activate API persistence |
| `camunda` | Historical Zeebe fixture and worker scaffolding; worker defaults to `contract`, prints its contract and stays alive without a Zeebe connection. No real CSV task execution is established |
| `integrations` | Historical MinIO and Neo4j fixtures; API connectors are not enabled automatically and live integration has not been verified |

MinIO upstream is archived and no longer maintained; this historical release is retained only as an optional local fixture. On 2026-09-27 both Quay and Docker Hub rejected public pulls, and the former binary download host returned HTTP 410. The fixture therefore builds locally from the unmodified Linux amd64/arm64 binaries in the [official GitHub release](https://github.com/minio/minio/releases/tag/RELEASE.2025-01-20T14-49-07Z). The [Dockerfile](../../infra/docker/minio/Dockerfile) fixes their SHA-256 checksums, the Alpine base digest and upstream license/credits. A checksum mismatch stops the build. MinIO remains a separate AGPL-licensed component; the SODPUB license does not replace its license. The image contains the server and its bundled web console, without the separate mc client. Existing credentials and the sodpub-minio volume are retained. The local Linux/amd64 build, health endpoint, console, authenticated S3 upload/download and persistence after container recreation passed [seven fixture checks](../research/minio-fixture-verification.md); this does not establish SODPUB adapter integration.

## Start all optional services

After the profile-cache setup above, start all long-running services with the audit connection enabled:

```sh
docker compose -f docker-compose.yml -f infra/docker/compose.audit.yml --profile audit --profile integrations --profile camunda up -d --build
```

MinIO is built locally; it is not pulled from Quay or Docker Hub. Its console is at <http://localhost:9001> (sodpub / sodpub-secret), and Neo4j's browser is at <http://localhost:7474> (neo4j / sodpub-secret). Zeebe has no bundled web interface, and the worker remains in contract mode. Starting these services does not configure SODPUB's S3 or graph adapters automatically.

```sh
docker compose --profile "*" ps -a
docker compose --profile "*" logs -f --tail=100
```

Stop them while retaining data volumes with `docker compose --profile "*" down`. To pre-download registry images, explicitly name `postgres neo4j zeebe` in a Compose pull command; MinIO uses `docker compose build minio`. A blanket pull also tries locally built images.

The larger Docker diagram in the [root README](../../README.md) describes the target architecture. Operate, Tasklist, authentication services and a triplestore are not provided by this default workflow. Multiple API processes sharing a data directory are outside the current locking model.

## Startup troubleshooting

If an older checkout reports `401 UNAUTHORIZED` for `quay.io/minio/minio`, use the updated Compose file **and** `infra/docker/minio/Dockerfile`, then rerun the build/start command above. Anonymous registry requests also failed, and Docker Hub was not a working fallback; changing credentials or switching to `minio/minio:latest` is not the documented fix. The first local MinIO build needs access to GitHub release assets and the Alpine registry image; later builds can reuse Docker's cache.

Run `docker version` and confirm a server is available before building. On Windows, Docker Desktop must be running with its Linux engine. Check `docker compose config --quiet` for configuration errors, `docker compose ps` for health and `docker compose logs --tail=100 api frontend` for startup failures.

If port 5173 or 8080 is already occupied, stop the competing local process or use `SODPUB_FRONTEND_PORT` / `SODPUB_API_PORT`. For example, set them in a minimal Compose `.env` to `5174` / `8081`; then open `http://localhost:5174`. Do not copy all application placeholder settings just to change these ports. A host `.env` is used for Compose interpolation; only explicitly listed environment values enter the containers.

The Compose project name normally comes from the directory name. Before extracting a new version into a differently named directory, note the current project name with `docker compose ls`. Reuse it with `docker compose -p <existing-name> ...` for every subsequent command to preserve the existing volume namespace. Starting under a new project name intentionally creates a separate environment.

The default setup verifies and installs eight bundled EU vocabulary graphs, then retrieves eighteen other locked assets. Source attribution and normalization details accompany the graphs under `infra/shacl/eu-vocabularies-2026-09-17/`. Docker images and future source archives include that directory; no host cache is needed. The remaining downloads can take time on first setup. If `profile-init` fails because of network access or an integrity mismatch, inspect its error; do not bypass hash checks. Retrying cannot fix changed upstream contents. On 2026-10-05, a fresh setup rejected `vocab-10.rdf` because its normalized bytes no longer matched the lock. The API can still process/review CSV while the profile is unavailable, but metadata approval remains blocked.

### Import a retained profile snapshot

If you have a complete previously verified snapshot, import it explicitly. This uses the existing lock unchanged and requires all 26 already-normalized files, including the upstream license/readme files. It checks every source file and existing destination file before copying; it neither overwrites mismatched files nor downloads replacements. The complete snapshot is not included in the source archive; only its eight EU graphs are bundled.

PowerShell, from the repository root:

```powershell
$env:SODPUB_PROFILE_SOURCE_DIR = (Resolve-Path 'data/shacl-profiles/dcat-ap-de-3.0').Path
docker compose -f docker-compose.yml -f infra/docker/compose.profile-snapshot.yml run --rm --no-deps profile-init
docker compose up -d --wait api frontend
```

Use the actual snapshot directory if it is stored elsewhere. The additional bind mount is read-only and applies only to `profile-init`; the API continues to read the named profile volume. On POSIX shells, set `export SODPUB_PROFILE_SOURCE_DIR=/absolute/path/to/snapshot` before the same Compose command. A host-only import is also available:

```sh
node scripts/fetchDcatProfile.mjs data/shacl-profiles/dcat-ap-de-3.0 --from /absolute/path/to/snapshot
```

The default setup uses the eight bundled EU graphs and retrieves the other eighteen assets from their locked source URLs. A complete matching snapshot is needed only for fully offline setup. Missing or changed remaining downloads still stop setup; do not replace checksums merely to accept them.

## Repeat the verification

The test driver needs host Node/dependencies and Chromium in addition to Docker. It uses versioned `-test` image tags so testing does not replace the normal local images:

```sh
npm ci
npx playwright install chromium
npm run test:docker
```

On a minimal Linux host, use `npx playwright install --with-deps chromium`. The test builds the two images and creates a random `sodpub-smoke-*` project with fresh volumes and random loopback ports. It ignores the developer's Compose `.env`, performs browser/API/profile/replay/persistence/audit checks, and removes only its own containers, volumes and network. It verifies that cleanup completed. Images and build caches are retained. Evidence is written to `data/docker-verification/<project>/`; CI and release workflow definitions retain that directory as an artifact. Remote execution of those workflows has not yet been verified.

Set `SODPUB_PROFILE_SOURCE_DIR` to an absolute snapshot directory to run the same checks with offline profile import. The report records which setup mode was used. Without that explicit setting, the test exercises the normal mixed setup: eight bundled EU graphs and eighteen verified downloads. A successful snapshot run does not establish fresh-download availability.

The [2026-10-05 verification](../research/docker-verification-2026-10-05.md) records all 17 checks passing with a retained verified snapshot, alongside the separate failed upstream run and confirmed cleanup of both isolated environments.

The subsequent [2026-10-06 verification](../research/profile-distribution-2026-10-06.md) passes all 17 checks with the regular setup and fresh volumes, using the bundled EU graphs plus verified downloads instead of a host snapshot.

## Persisted local execution

Operational audit records also persist in `data/.audit` inside the existing data volume, including in the default API/frontend setup without PostgreSQL. `SODPUB_AUDIT_MAX_MB` defaults to 512 MiB of committed record JSON. The optional audit overlay starts PostgreSQL without gating API startup on database health; retained records await background delivery. Enabling/changing a database for existing history requires a destination/scope confirmation in the service dashboard. Keep and back up the complete data directory; audit records are not automatically pruned or copied into public dataset ZIPs. Release 1.145.0 checks verify explicit destination confirmation, ordinary delivery, completed CSV work during a real database outage and delivery after recovery, plus persistent background incidents with the dashboard closed. Forced interruption, destination changes and exhaustive replay/recovery remain separate checks. See [retention, replay and operational limits](operational-audit-ledger.md) and the [dated verification](../research/release-verification-1.145.0-2026-10-21.md).

The API now retains analysis and post-review packaging intent in the existing data volume. Browser requests use asynchronous handling and the workbench displays real execution progress and checked retry. Restarting the API schedules interrupted managed work again after input/code verification; an unfinished job prepared by changed runtime code can require a new upload/review.

Run one API container/process for each data directory. This is a local queue, not a shared distributed lease or a real Zeebe task runtime. Keep the data volume when restarting; removing it also removes retained jobs and execution intent. A completed initial execution record does not approve metadata, privacy or portal publication. Release checks cover ordinary asynchronous analysis/review/packaging and clean API-container recreation. Controlled API interruption/recovery and explicit retry are also verified; additional interruption/race paths and live Zeebe execution remain separate checks. See [execution architecture and API behavior](durable-local-execution.md).
