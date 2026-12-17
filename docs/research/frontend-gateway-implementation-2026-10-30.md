# Stable frontend gateway implementation

Date: **2026-10-30**. Status: **Unreleased, source-connected; runtime verification deferred**. Root and workspace versions remain **1.145.0**, and the finalized release ZIP remains immutable.

The [operator workflow](../architecture/frontend-gateway.md) connects stable public routing to native/Docker frontend candidates, explicit maintenance/drain and deliberate activation. It adds actual server/client/history code to the whole-installation path rather than treating generated plans as executed routing evidence.

## Source changes

- Strict versioned configuration, request, history, admission/status contracts and bounded immutable sequence allocation. Hash-linked append-only commits avoid an active pointer that a stale writer could roll backwards. Reserve the last generation for maintenance; do not drop or rotate history silently.
- Offline private initialization and complete committed-chain inspection, explicit same-request partial completion and distinct committed/adopted/superseded observations. Partial differing reservations stay barriers; no automatic cleanup or claim recovery.
- A dependency-free Node HTTP gateway in the existing API distribution, without API application startup/data access. One selected frontend per request, bounded streamed bodies/concurrency/deadlines, original MIME/cache/authentication forwarding, separate-key/control-header confinement, declared Host/public-origin handling and explicit protocol/timeout/disconnect outcomes.
- Live loopback control observation with bounded bytes/deadline and actual owned client-close settlement. Activation checks the actual same-head maintenance/drained process; original admission response is retained independently from future adoption.
- Separate foreground drain and a standalone optional Compose project using the existing image, read-only gateway-state mount, no API-data dependency/socket and distinct process-health versus route-admission scopes. Native/Docker/change templates remain authored-only.

## Permitted evidence

Only compilation/type/syntax checks, the existing OpenAPI exporter and private builtin filesystem/crypto/raw-source/schema inspection are permitted. No new gateway protocol guard/constructor/history/reader/proxy/control HTTP/CLI/help/example/server/Compose path is invoked. No functional/API/browser/Docker/recovery/empirical tests run.

Before executable edits, the normal development session was stopped with its supported `q` control and actual exit **0**. Native inspection at **12:46:05 UTC** confirmed all Node processes and service listeners absent and both API owner/maintenance markers absent. No forced kill, manual claim deletion or ownership recovery was needed. Private originals, build/check logs and exact observations are retained under `data/implementation-frontend-gateway-2026-10-30/`.

The final full build exited **0 at 13:02:17 UTC**, all workspace type/syntax checks exited **0 at 13:03:28 UTC**, and the existing OpenAPI exporter exited **0 at 13:02:57 UTC**. The original nonfatal Vite chunk-size warning remains; no browser performance was measured. Static review tightened matching literal loopback address families, explicit no-pull image policy, unique change IDs and the maintenance-only final history slot before these final results.

Raw filesystem/crypto/schema observation at **13:03:51 UTC** checked **38 fingerprints**, **six emitted modules** and **3,461 actual source/output files**, with no byte/hash/build-identity mismatch. The common four-component source contains **1,111 files / 13,926,261 bytes**, SHA-256 `6315bc9003ea2128c8d376ae29b4b80c84d3facca22cc684eba9e26adf762d78`. Relative to the Docker-replacement increment, five code modules and one separate Compose file were added, the core export index changed and no source file was removed. All of this is static evidence, not proof of real networking, safe activation, complete drain or institutional operational readiness.

The public **API** OpenAPI bytes remain identical, with all eight queue kinds, no added/removed API routes or missing local schema references. The separate gateway endpoints have their own typed protocol and scoped documentation; they were not exercised by API export. All edited local document links resolve. Package/lock, all six versions (**1.145.0**), license/notices and observed existing Compose/Docker/environment/Nginx inputs remain unchanged. The newly added standalone gateway Compose file and templates were only authored/read/compiled into source inventories; no Compose parser/render/build/pull/start or new gateway/monitor example was invoked.

The finalized local ZIP still has SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. No new release archive, tag, push or publication is created.

Ordinary `npm run dev` restoration was confirmed at **13:05:58 UTC**, with actual coordinator/API/frontend identities, released/reacquired API ownership and the two normal service listeners. Exactly three existing GETs returned HTTP **200**: `/health`, `/api/auth/config` and frontend `/`. The actual live control session is retained in `data/local-development/current.json`. No gateway process, gateway endpoint, status-monitor example or Docker operation was started. Final raw source/output observation follows the normal starter's core rebuild; these restoration observations do not verify the new feature.

## Remaining obligations

For **23–30 November**, exercise the complete maintenance/actual adoption/HTTP drain/API-worker stop/capture/restore/replacement/activation path in Node and Docker, retain actual independent gateway/candidate identities and compare later status with selected history. Verify parallel/identical/partial intentions, malformed/changed/regressing chain/configuration, filesystem failure and private permissions, separate-key/Host/header/credential rules, MIME/assets/runtime-hook forwarding, deadlines/overflow/backpressure/disconnect/upgrade cases, independent stop/restart, final generation and state replacement.

Real TLS/reverse-proxy setup, Docker Desktop/Linux/shared-network reachability, real frontend/API/public base URL and portal/storage/database compatibility remain operator integration and acceptance work. HTTP drain does not establish background/external-writer drain; a failed proxy request does not establish absent remote effects. The gateway provides no automatic failover, application-data rollback, external-service recovery, cross-version migration or scientific comparison score.
