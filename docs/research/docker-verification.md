# Local Docker verification

Checked on 2026-09-19 against the local working tree. This record covers executable local behavior, not a published release or production deployment. The repeatable driver is `scripts/testDocker.mjs` (`npm run test:docker`); see the [start instructions](../architecture/docker-local-workflow.md).

This record preserves the initial 12-check packaging stage. The subsequent [service-dashboard verification](service-status-verification.md) extends the driver to 14 checks, including actual status probes and PostgreSQL outage/recovery while the API remains available.

## Environment and result

Windows host with Docker Desktop's Linux engine; Docker Engine 29.5.3, Compose 5.1.4 and Buildx 0.34.1-desktop.1. The tested images use Linux/amd64 and Node 24.14.0. Host test execution used Node 24.14.0 and Playwright Chromium. Base images are digest-pinned and workspace installation uses `package-lock.json`.

Twelve functional checks passed with actual images, containers, browser requests and a fresh profile cache:

| Check | Observed result |
|---|---|
| Default Compose services | Only API and frontend |
| Image builds | API and frontend built from locked inputs; image IDs recorded |
| Runtime isolation | API UID 1000, read-only root filesystem, no host bind mounts, read-only profile volume; original lockfile hash matches; checked host environment/repository/data paths absent |
| Frontend serving | Built JavaScript served by Nginx, no Vite client; same-origin API proxy responds |
| Human review | Chromium uploads a synthetic CSV and explicitly submits the selected decisions |
| Missing profile | CSV output remains accessible; official assessment errors and approval stays blocked |
| Profile setup | All 26 locked files downloaded into the fresh volume and verified |
| Official assessment | Browser triggers validation of the reviewed synthetic metadata; current result passes and permits metadata approval |
| Replay | CLI inside the API container replays the recorded assessment and verifies input hashes |
| ZIP transport | Package refresh reports valid; ZIP download has a ZIP signature, nontrivial size and recorded SHA-256 |
| Container recreation | API container ID changes; job metadata revision and approval survive; cached profile files verify again |
| Optional audit | PostgreSQL becomes healthy; a newly completed job and audit events are present in database tables |

The test also checks that its containers, named volumes and network are absent after cleanup. An initial cleanup attempt omitted the active audit profile and left PostgreSQL running; cleanup now uses the audit override/profile explicitly and verifies Docker labels after removal.

Detailed command logs, `report.json`, a full-page `workbench.png` and downloaded `evidence.zip` are retained under `data/docker-verification/<random-project>/`. The report records timestamps, image IDs, job and assessment identifiers, lockfile and ZIP hashes, per-check results and cleanup status. These artifacts are local and ignored by version control. They contain synthetic fixtures. CI/release definitions upload equivalent evidence; no remote workflow run is claimed.

The completed run is `sodpub-smoke-535727de826146dca4e11d25982a7282`, from 05:23:44.970 to 05:25:40.030 UTC on 2026-09-19. Its report records `passed: true`, 12 successful checks and `cleanupVerified: true`. The downloaded ZIP has 1,181,106 bytes and SHA-256 `2acfb4fb7ae1a1082c7d4a4ae4c6e4653371c8f7d9d679215f321458c51d5b40`. The audit fixture produced one completed job and eight audit events. Compose configuration was also validated with every optional profile and with the audit override; both workflow YAML files parsed successfully.

The worker image was additionally built and started with a read-only root filesystem. It printed its eight task bindings and a valid generated BPMN contract in `contract` mode, without a Zeebe connection. It intentionally remains alive; the test container was stopped afterwards. This confirms build/start behavior only, not real worker task execution.

## Interpretation limits

The latest Docker checks exercise the local orchestrator and optional PostgreSQL audit. They do not demonstrate live Camunda execution, object-storage/Neo4j persistence, portal publication, multi-instance coordination or a participant study. The download check does not independently extract and validate every ZIP member. The official-profile assessment remains bounded by the [documented engine and asset scope](../architecture/official-dcat-validation.md).

This stage changes container packaging, startup, test automation and documentation. Earlier application regression results remain recorded in [metadata/publication verification](metadata-publication-verification.md); their full suites were not rerun as part of this packaging stage. Fixed input versions support replay but do not establish bit-for-bit builds on other platforms, full standards conformance or empirical effectiveness.
