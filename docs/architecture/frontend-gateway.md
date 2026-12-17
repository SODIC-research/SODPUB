# Stable Node frontend entrypoint and explicit cutover

**Unreleased, 30 October 2026. Source implementation connected; all new runtime/HTTP/CLI/Docker behavior and examples remain unexecuted.** Verification remains scheduled for 23–30 November.

The independent gateway gives native Node or Docker frontend candidates one stable public origin. It runs as a separate foreground process from the existing API distribution, streams both the UI and `/api/` through the selected frontend and maintains its own small routing history. It never starts/imports the API application, acquires API-data ownership, opens job data, changes portal destinations or performs a deployment replacement. Its separate control key is not the workbench/API access key.

## Configure and initialize

Copy [the native configuration template](../../examples/deployment/gateway-local.json) or [the Docker template](../../examples/deployment/gateway-docker.json) into private operator configuration. Replace the UUID, review the stable public origin, explicit IPv4/IPv6 loopback-or-wildcard listen address, matching-family literal loopback control origin and up to sixteen named frontend origins. These are whole root origins without URL paths, user credentials, query or fragment. Both candidates must provide the frontend and its own same-origin API forwarding. The two example ports are explicit slots; they do not discover or launch installations.

Retain the exact SHA-256 of the final configuration bytes. Configure a separate random control key of at least 32 bytes in the environment variable named by `controlKeyEnv`; the examples use `SODPUB_GATEWAY_CONTROL_KEY`. No dotenv file is implicitly loaded and no secret is stored in routing records. Initialization is offline:

```sh
node services/api/dist/manageFrontendGateway.js init --config PRIVATE_CONFIG.json --config-sha256 ACTUAL_CONFIG_SHA256 --output data/new-gateway-state --actor OPERATOR --rationale "Initial stable entrypoint"
node services/api/dist/manageFrontendGateway.js serve --directory data/new-gateway-state --config-sha256 ACTUAL_CONFIG_SHA256
```

The new state starts in **maintenance**. Startup refuses a missing/invalid separate key, changed configuration, malformed committed history or occupied port. The service is an optional separate process; ordinary `npm run dev` and the existing Compose application remain unchanged. POSIX modes are private defaults, not Windows/institutional ACL configuration. Configuration, history, control key, source/build/image and retained Node runtime belong in the installation's separately managed preservation set.

## Maintenance, drain and activation

The separate [two-phase Docker coordinator](deployment-cutover.md) now connects this maintenance/adoption/drain protocol to exact old-project stop/capture, independent restored-candidate preparation, strict replacement/current-service/public-build checks and later explicit activation. The gateway itself still neither starts deployments nor owns application data. All new integrated operation paths remain unexecuted.

```sh
node services/api/dist/manageFrontendGateway.js inspect --directory data/new-gateway-state --config-sha256 ACTUAL_CONFIG_SHA256
node services/api/dist/manageFrontendGateway.js status --directory data/new-gateway-state --config-sha256 ACTUAL_CONFIG_SHA256
node services/api/dist/manageFrontendGateway.js apply --directory data/new-gateway-state --config-sha256 ACTUAL_CONFIG_SHA256 --request PRIVATE_CHANGE.json --request-sha256 ACTUAL_CHANGE_SHA256
```

Use [the change template](../../examples/deployment/gateway-change.json), replacing every placeholder, real request time, operator identity/reason, exact configuration hash and current sequence/head hash. Retain the original request bytes and hash. Choose `maintenance` with a null target to hold new public requests, or `activate` with an explicitly configured target. Every new change uses a new UUID; an exact same-request repeat has its separate idempotent completion semantics.

The intended whole-installation workflow is:

1. Commit maintenance. This records the requested selection; it does not prove the process has adopted it. The service polls its own committed history, normally once a second, without promising a fixed adoption latency.
2. Observe `status` until the actual gateway reports that exact maintenance head, `configuration: ok` and `drained: true`. Previously accepted requests remain bound to their original target until the owned upstream stream/client response settles. The gateway holds new public traffic with a bilingual 503 response and `Retry-After`.
3. Separately drain/stop the API, background workers and other writers through the [normal lifecycle](deployment-lifecycle.md) or [native controller](native-start.md). HTTP drain does **not** stop queued jobs, broker work, external clients or portal/storage/database effects. Capture/restore and prepare the replacement using its [own strict workflow](deployment-replacement.md).
4. Verify the selected candidate's actual services and external dependencies separately. Then request activation of its configured frontend slot. The command queries the live authenticated gateway itself and requires its exact current head, maintenance state, healthy local configuration and zero active gateway requests before committing the activation. A historical local inspection or old status file is insufficient. The first successful admission response is retained with its real instance/time/head fields; an explicit interrupted same-request completion still makes a fresh live check, while preserving the original admission record.
5. Use `status` again to observe adoption of the new head. Save the response in a separate private evidence directory, outside the strict gateway state directory, if it is needed as execution evidence. A committed activation is an intent/history fact; the process may not yet have adopted it, or a later explicit selection may already supersede it.

Activation is permitted only after a committed maintenance selection. A failed target gives a 502/504; there is no retry, automatic failover or rollback to the predecessor. A failed HTTP response does not prove the backend did nothing. Returning to another target requires a new maintenance/drain/activation decision and separately reviewed data/service compatibility. Keep the predecessor and its evidence; never infer that selecting an old frontend safely rolls back application data.

## History and current status

Routing history uses immutable numbered request/record slots and separately published per-sequence commit markers. There is **no overwritable active pointer**: readers choose the highest complete contiguous verified commit chain. Competing different requests cannot claim the same sequence; a repeated identical request can finish only its own complete retained reservation. It cannot overwrite another intent or move a later selection backwards. Incomplete differing/partial reservations remain barriers and need inspection; no retained reservation/history file is deleted or reset automatically; the existing atomic writer only cleans up its own unique temporary files.

The local inspector rechecks configuration, every committed record/request/admission and hash-linked predecessor, and reports uncommitted names/atomic temporaries separately. It never queries a running process. A commit reuses a complete original record; actor, requested time and original drain admission are not rewritten as a new execution. The process separately rejects chain regression or contradiction relative to its already adopted head and holds new requests if a poll cannot verify configuration/history. It does not substitute a previously good target after a configuration error.

| Endpoint | Actual scope |
|---|---|
| `GET /healthz` | Gateway process listening/stopping only; can return 200 during maintenance or an upstream outage |
| `GET /readyz` | This gateway currently admits traffic under a verified selected route; no upstream health or portal-readiness claim |
| `GET /_sodpub_gateway/status` | Separate-key-protected actual process instance, adoption time/head/selection and active per-head request counts; not a whole-system drain |

The [optional independent-monitor configuration](../../examples/deployment/gateway-monitor.json) observes process health and traffic admission as two separate conditions. During explicit maintenance, the admission condition is expected to be unavailable while process health can remain up. It does not send the gateway control key or establish API/background/portal health; default monitor configuration is unchanged.

Control requests use the declared loopback control origin, one bounded HTTP request and actual client-close settlement. No redirect is followed and the key is never forwarded. The public Host must match the configured public origin. TLS termination and certificates are operator-managed; an external TLS proxy must preserve that Host. Forwarded protocol/host come from the explicit public-origin policy; untrusted incoming forwarded headers are discarded. Set each candidate API's `SODPUB_PUBLIC_BASE_URL` to the same stable public origin rather than relying on proxy headers or internal ports.

Operator actor/reason fields are self-declared; control-key access is not an institutional actor signature. Requested times, original live admission and later adoption observations retain their separate meanings.

The configuration is immutable for this state directory. Add/change target slots by preparing a separately reviewed configuration/state and restarting the independently drained gateway; do not mutate old policy/history or claim that a copied old chain automatically binds the new policy. Original histories remain retained. DNS aliases, upstream ownership/credentials, real service/data compatibility, secure host permissions and external routing remain operator responsibilities, not cryptographic attestations.

## Optional Docker entrypoint

The [standalone Compose file](../../infra/docker/compose.gateway.yml) uses the existing SODPUB API image as a distribution of compiled Node/core code. It overrides the entrypoint/healthcheck, starts only the gateway CLI, mounts its separate prepared state **read-only**, and has no application dependency, API data volume or Docker socket. Run it in a distinct project so stopping a candidate does not stop the stable entrypoint. The finalized or already-running 1.145.0 image may not contain this Unreleased gateway CLI. Select a separately identified build of the intended current source. Build/select the intended existing API image separately; `pull_policy: never` prevents a missing image from being fetched silently. Use the selected immutable local image ID when binding a deployment candidate.

Prepare state from the Docker template on the host, then set `SODPUB_GATEWAY_STATE_DIR` to its absolute directory, `SODPUB_GATEWAY_CONFIG_SHA256` to its actual config pin and `SODPUB_GATEWAY_CONTROL_KEY` to the separate key. The example fixes public/control port 5175. Host-side management uses the same private directory and control key. The example backend slots use `host.docker.internal` plus `host-gateway`; actual Docker Desktop/Linux bind reachability must be checked in the final window. A loopback-only candidate port is not guaranteed reachable from a container on every Linux host. For institutions, explicitly configured shared-network frontend names or a reviewed reachable bind address may be needed; this example is not a claim that a firewall or networking setup was executed.

```sh
docker compose -p sodpub-entrypoint -f infra/docker/compose.gateway.yml up -d
```

This file intentionally does not modify the main Compose project or Nginx configuration. The new gateway and overlay have not been rendered, launched or exercised as verification.

## Bounds and final verification

The gateway accepts at most 128 active proxied requests and 256 connections, 16-KiB headers/100 fields, 8-KiB request targets and 100-MiB upload bodies. Each proxy request has a five-minute absolute deadline; responses stream without a whole-file buffer. Request/response MIME, body and ordinary authentication fields are preserved; protocol upgrades/CONNECT, proxy redirect following and request retries are unsupported. A matching absolute same-target redirect is rebased to the public origin. Shutdown stops admission, closes idle connections and drains owned requests; the Docker stop grace is 330 seconds. Unexpected unconfirmed client/process failure remains an operational uncertainty, not automatic recovery.

Configuration is bounded to 64 KiB, change/record JSON to 16 KiB, status/admission to 64 KiB and history to 256 committed generations, with the final generation reserved for maintenance. At the limit, retain all history and plan a separately drained new state; nothing rotates or silently drops old evidence. Polling rereads the bounded committed chain; disk/CPU/latency and private permission behavior still require real measurements.

Final-window acceptance must exercise actual local/Node/Docker/public-origin/TLS/provider paths; both maintenance and observed activation; old in-flight uploads/downloads and API background drain; exact concurrent/same-request/partial/publication histories; configuration drift and rollback detection; status authentication/credential stripping/Host rules; original MIME/assets/runtime-hook forwarding; timeouts/disconnects/backpressure/size/header/protocol cases; independent stop/start; and complete installation evidence with real portal links. This source increment does not establish any of those outcomes or a scientific ranking result.
