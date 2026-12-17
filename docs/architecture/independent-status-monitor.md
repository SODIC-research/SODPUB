# Independent service status monitor

Unreleased after finalized **1.145.0**. The `@sodpub/monitor` workspace is a separately started process with its own HTTP server, probe loop and German/English status page. It can report API or frontend outages without reading either service's stores. Compilation and static inspection are separate from **deferred functional, browser, container and interruption verification**; see the [implementation record](../research/independent-monitor-implementation-2026-10-24.md).

## Start locally

Use a second terminal in the repository root, independently of `npm run dev`:

```sh
npm run build -w @sodpub/monitor
npm run start -w @sodpub/monitor
```

Open **http://127.0.0.1:5174/**. The normal development coordinator still starts only the API and frontend. Stopping or restarting that coordinator does not intentionally stop the monitor. Stop the monitor in its own terminal with **Ctrl+C**; it aborts probes and drains its own HTTP server. It never acquires or releases API data ownership.

Defaults bind `127.0.0.1:5174`, require no monitor key and use [local.json](../../services/monitor/config/local.json). The local configuration observes the API's public `/health` JSON and the frontend's HTML title. Optional MinIO, Neo4j and Zeebe targets start disabled. Only enable targets that should actually be running.

The process reads the shell environment; it does **not** load `.env` itself. Configuration is loaded once at startup. Choose another file using `SODPUB_STATUS_CONFIG`, then restart the monitor after changing it. For example, in PowerShell:

```powershell
$env:SODPUB_STATUS_CONFIG = (Resolve-Path .\services\monitor\config\local.json).Path
npm.cmd run start -w @sodpub/monitor
```

## Optional Docker service

The root Compose file provides profile **`monitor`** and builds `services/monitor/Dockerfile`. It has no `depends_on`, API data volume or Docker socket. Starting it alone does not start the services it observes. Use the same Compose project/network as the ordinary stack so the supplied `api` and `frontend` hostnames resolve.

The container listens on `0.0.0.0:5174`, so a separate monitor key is required. Set `SODPUB_STATUS_KEY` to 32–256 visible ASCII characters without spaces in the shell or the root Compose `.env`. It is distinct from every API/account key. One way to generate it into the current PowerShell environment without printing it is:

```powershell
$env:SODPUB_STATUS_KEY = (node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")
docker compose --profile monitor up -d --build monitor
```

Retain that key privately and enter it in the monitor page. Compose publishes the UI on **127.0.0.1:5174** by default. `SODPUB_STATUS_PORT` changes the host port; the container stays on 5174. `SODPUB_STATUS_IMAGE` selects the monitor image. `SODPUB_STATUS_CONFIG_FILE` selects a host configuration file mounted read-only; its default is [docker.json](../../services/monitor/config/docker.json). This configuration uses container hostnames and the frontend's `/healthz` endpoint. PostgreSQL, MinIO, Neo4j and Zeebe targets remain disabled until explicitly enabled. Selecting another Compose profile does not silently enable monitor targets.

The container runs as `node` with a read-only root filesystem and no application data writes. Its `/health` probe reports whether the **observer's sampling loop** is current, independently of target outages. It returns not-ready until the first round completes; the healthcheck allows 60 seconds for startup, including the maximum configured first-round probe budget. No container or image was built or started for this increment.

## Configuration and probe scope

Configuration has schema `sodpub-status-targets-1`, an interval, a timeout and 1–20 explicitly configured targets. The examples are ordinary editable JSON files, not a service discovery mechanism. Unknown fields and duplicate IDs are rejected. The selected file must be a regular nonsymlink UTF-8 JSON file of at most 64 KiB; reads compare file identity, size and modification time.

| Setting | Meaning |
|---|---|
| `intervalMs` | 5,000–300,000 ms between scheduled rounds; an overlapping round is skipped and counted. |
| `timeoutMs` | 500–10,000 ms per probe, including an HTTP response body. At most four probes run concurrently. |
| Target `id`, `label`, `enabled` | Distinct short lowercase ID, display label up to 120 characters and explicit boolean activation. Disabled targets make no connection. |
| HTTP `url`, `expectedStatus` | HTTP(S) URL up to 2,048 characters and exact final status, default 200. Credentials, query strings and fragments are refused; redirects are reported without following them. |
| HTTP `containsText` | Optional nonempty exact text criterion, up to 160 characters. |
| HTTP `jsonEquals` | Optional 1–4 own top-level JSON fields with exact string/boolean values. Mutually exclusive with `containsText`. |
| TCP `host`, `port` | Host/IP and port 1–65,535; successful connection is reachability only. No login, database statement or broker task is attempted. |

An HTTP body criterion reads at most 16 KiB of decoded response bytes. The monitor discards bodies, headers and raw network error messages. Its snapshot contains configured endpoint addresses, normalized result codes, times and counters. It sends no API key, account credential or arbitrary request header to targets. Target addresses come only from the startup configuration, never a browser request.

The supplied API criterion requires `service: sodpub-api` and `status: ok`. This public API health endpoint remains a lightweight liveness observation. Frontend HTML/health responses establish the specified HTTP condition. TCP checks of PostgreSQL, Neo4j or Zeebe establish only an accepted TCP connection. There is no worker-health claim: the existing authenticated API dashboard retains job, audit, broker adapter and worker activity observations.

## Display and retention

The page shows each target's state, HTTP/body/TCP scope, last check, duration and sample counts. A status change or changed result code/HTTP status adds an event. It keeps the latest **200 events in memory**, exposing the boot ID, normalized configuration SHA-256, first/last sequence and dropped count. The first observation also creates an event. Restarting the process resets observations and counts; no earlier history is implied.

Probe outcomes distinguish passed, unavailable, unexpected, disabled and not-yet-known states. DNS, timeout, TLS, connection and response-expectation problems have separate messages. A missed whole observation budget makes a target stale. The observer separately exposes its current sampling-loop health, skipped schedules and internal probe failures. A previous internal failure remains counted after a later successful round.

The browser refreshes every five seconds while visible, with one request at a time, a 12-second deadline and a 256-KiB response limit. A failed read leaves old values explicitly stale. Changing/clearing a key cancels and hides the previous observation; authorization failure clears it and stops automatic refresh until an explicit reconnect. Keys stay in page memory, outside local/session storage, cookies and URLs. The public shell and minimal `/health` response contain no target inventory.

These are point observations with bounded transition history. They do not establish continuous availability, job correctness, publication success, scientific effects or a complete audit. The existing [API service dashboard](service-status-dashboard.md) and [initial execution overview](initial-execution-monitoring.md) remain separate authenticated views of the retained installation state; they require the API to be available.

## Access and operational boundaries

`SODPUB_STATUS_HOST` accepts a listener IP or `localhost`; `SODPUB_STATUS_PORT` defaults to 5174. Binding outside loopback requires `SODPUB_STATUS_KEY`. Keyless loopback access accepts only explicit local Host authorities and the selected port, so an unrelated DNS hostname resolving to loopback is refused. Configured-key access checks a Bearer header with constant-time comparison. Use HTTPS at the reverse proxy if exposing this independent UI beyond the local installation.

The server accepts only bodyless GETs for fixed routes, with no query, CORS, remote target selection, configuration mutation or repair action. It bounds headers, connections, request lifetime, assets and status output, and applies a restrictive same-origin content security policy. The observer has no API/core dependency, queue, job lock, filesystem journal, account store, ownership recovery, replay or automatic remediation. External alert delivery, durable cross-restart monitoring and monitor self-supervision by an external service remain future work.
