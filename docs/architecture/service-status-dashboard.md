# Service status dashboard

The Unreleased [named portal-target monitor](named-portal-monitoring.md) adds a separate disabled-by-default panel for operator-defined CKAN/piveau profiles. Exact configuration versions keep their own incidents, including unresolved older versions; GET/browser refresh reads observations without triggering provider requests. Explicit checks and background sampling require operator opt-in. The original service cards below retain their environment-default scope. New named-monitor runtime/browser/provider verification remains deferred.

The Unreleased [independent status monitor](independent-status-monitor.md) is a separately started process for configured HTTP/TCP endpoint observations when this API dashboard is unavailable. Its memory-only history, access key and health semantics are separate from the retained installation views below; runtime/browser/container verification remains deferred.

Open **Service-Status** (English: **Service status**) in the workbench's action sidebar. On desktop the sidebar stays visible while scrolling. Opening the dashboard brings its heading into view; **Schließen / Close**, beside **Jetzt prüfen / Check now**, closes it and returns keyboard focus to the sidebar action. Closing remains available during a pending check and stops browser polling. The dashboard works without selecting a dataset and in both workbench modes. It shows service observations, timestamps, durations and a filterable message history in German or English. See the [layout and navigation verification](../research/workbench-layout-verification-2026-10-22.md).

## Initial CSV execution across datasets

The Unreleased **CSV-Verarbeitung aller Datensätze / CSV processing across datasets** panel adds a separate owner-cached view of initial analysis, review and first-package completion. It shows retained phases, original filename/title previews, local/Zeebe dispatch and task observations, legacy/unreadable states, complete-scope counts and 50-row pages. Select all, processing, review or attention entries, optionally restrict an exact UUID and open a dataset using the existing unsaved-edit guard. A confirmed page can be saved as JSON. This read path never starts, retries or approves work and does not rehash current artifacts. See [API semantics, limits and deferred verification](initial-execution-monitoring.md).

## Retained operations across datasets

The view includes all seven kinds, including [queued instance RDF export](queued-rdf-operations.md) and [composition retention](queued-composed-rdf.md). RDF outcomes show retained completion or verified reuse separately from assessment conformance. Current downloads and model/target validity are checked in the dataset workbench; the monitor does not generate or download RDF. Composition outcomes show original producer and pinned historical receipt references; they do not assert current sources or current stored-file integrity. Per-job pages additionally expose foreign pending RDF target/composition-participant dependencies from the whole store, independently of item filters/cursors. Those dependencies do not change own-job/global queue counters or establish file reservations.

Under **Aufträge aller Datensätze / Operations across datasets**, inspect metadata validation, working-package rebuild, [queued CKAN/piveau transfer](queued-portal-publication.md) and [archive creation](queued-archival-operations.md) independently of the selected dataset and service-probe snapshot. This implementation is **1.144.2 / Unreleased**, with functional/browser/paging checks deferred. Initial CSV analysis/packaging remains a separate coordinator, now shown in its own panel above and in the existing queue summary.

The operation panel shows job and operation IDs, retained phases, separate validation/publication outcomes, original operator/rationale, steps and inspection observations. It provides no execution, cancellation, retry or acknowledgement controls. Open the corresponding job's **Background operations** for those actions. Merely opening or refreshing the dashboard does not inspect or resolve an unknown outcome.

**Open dataset in workbench** selects the current matching job from the workbench's job list and scrolls to its workflow. This reuses ordinary job-selection telemetry, the existing busy guard and the unsaved-edit confirmation. Cancelling preserves the current job/edits. A missing job is reported without treating retained operation history as a current dataset or automatically reconstructing it. Navigation never retries or acknowledges an operation.

Select all operations, pending operations, or operations with an inspection still to document. These are **server-side filters over the complete retained store before paging**. The inspection filter includes unknown portal outcomes and unacknowledged interruptions, counting an overlapping record once. It does not classify every historical failure/rejection or negative assessment as an unresolved inspection. Those remain available in ordinary history. An optional exact lowercase job UUID restricts the read to that job; the applied scope is displayed separately from the input draft.

```text
GET /api/operations?filter=all
GET /api/operations?filter=pending
GET /api/operations?filter=needs-inspection
GET /api/operations?filter=needs-inspection&before=<nextBefore>
GET /api/jobs/<jobId>/operations?filter=all
```

Each page returns up to 100 newest matching records, ordered by `createdAt` descending and then operation UUID descending. `selection.matching` counts all current matches in scope before applying the cursor; `hasMore` and `nextBefore` describe the remaining page continuation. Use that last-returned operation UUID as the exclusive next-page cursor. The cursor record must exist in the current job/global scope, but may have changed phase or no longer match the filter. Its immutable-by-application creation position still defines the boundary. Invalid filters/cursors fail rather than silently returning a different selection.

Pages are individual observations, not a frozen multi-page snapshot. New submissions and recorded inspections can change matching counts while browsing. Use newest/previous-page controls to revisit the current history. The workbench's per-job operations panel keeps its complete bounded default history without a cursor; the global dashboard pages across the installation's larger retained store.

Queued/running/uninspected-interruption/unknown-portal counters describe the complete selected job/global scope independently of the history filter and cursor. `retained` always counts the entire installation's loaded operation store. The two inspection counters can overlap and must not be added as distinct records. Existing bounds and storage-issue behavior from [post-processing operations](local-post-processing.md) remain unchanged. Reads report the owner's checked in-memory journal view, not a fresh independent rehash of every file.

The panel follows the dashboard's automatic/manual refresh, polls every 15 seconds while visible and automatic refresh is enabled, and labels observations stale after 30 seconds or a failed refresh. Returning to a visible page triggers another read only in automatic mode. Missing/invalid/denied current responses do not become a successful empty history; prior observations remain explicitly stale. Changing account, dataset scope, filter or page hides observations from the previous context. Shared structural response guards check kinds, identifiers, bindings, outcomes and bounded page shape before display; they do not establish server authorization or cryptographic proof. Submission reconciliation also checks the returned accepted intent before removing a browser request copy.

Both read endpoints retain the existing auditor-or-higher requirement when authentication is enabled. No endpoint is made public and no new service or dependency is required. The [implementation record](../research/queued-portal-publication-implementation-2026-10-20.md) distinguishes compilation from the deferred runtime, stale-response, paging and browser checks.

## Meaning of the display

| State | Meaning |
|---|---|
| Up / Erreichbar | The stated probe succeeded |
| Down / Ausgefallen | The probe failed, timed out or received an HTTP server error |
| Degraded / Eingeschränkt | Access was rejected, a result was unexpected, or required validation assets are unavailable |
| Not configured / Nicht eingerichtet | This optional API connection is not configured; no reachability claim is made |
| Unknown / Unbekannt | Configuration is incomplete or no suitable probe is available |
| Stale / Veraltet | Refresh failed or the last observation is over 30 seconds old |

The normal API entrypoint starts background sampling, including when no dashboard is open. By default the next check starts 15 seconds after the preceding check completes. Set `SODPUB_MONITOR_INTERVAL_MS` to an integer from 5000 to 300000, or `0` for request-only operation; Compose passes this setting to the API. A check cannot overlap another check. Sampling stops when this API process stops; it is not an independent monitoring daemon and failures between observations may be missed.

While open and visible, the dashboard also requests a snapshot every 15 seconds. **Check now** requests one immediately; requests within the server's five-second cache window reuse the last observation and its original timestamp. Pausing automatic refresh or closing the dashboard stops browser polling, not server-side sampling. The dashboard displays the actual monitoring mode and storage state. Embedders using `createSodpubApiApp` must call `serviceMonitor.start()` to enable the background loop and `close()` during shutdown.

If the API/proxy cannot be reached, all retained cards become stale instead of remaining green. Authentication/authorization failures have a separate explanation. The loaded browser page is distinguished from the frontend server's HTTP probe. If the frontend itself cannot load, use Docker/server logs or the separately started [independent monitor](independent-status-monitor.md).

## Implemented probes

| Component | Read-only observation and configuration |
|---|---|
| API | The running process can answer the status request |
| Frontend | GET `SODPUB_FRONTEND_HEALTH_URL`; Compose sets `http://frontend:8080/healthz` |
| Job directory | Read/write access permissions for `SODPUB_DATA_DIR`; no write transaction or free-space guarantee |
| DCAT profile | Load and verify all locked files using the official profile loader; no download or dataset assessment |
| PostgreSQL audit | Dedicated connection using audit credentials, executing `SELECT 1`; no job/audit mutation |
| S3/object storage | Authenticated `HeadBucket` for the configured bucket; requires endpoint, bucket and credentials |
| Neo4j | Driver `verifyConnectivity` using configured URI and credentials; no Cypher import |
| CKAN | Public `status_show` at `CKAN_BASE_URL`; checks HTTP and JSON success without sending the publication API key |
| RDF store | GET `SODPUB_RDF_HEALTH_URL`, when explicitly supplied |
| Zeebe | GET `SODPUB_ZEEBE_HEALTH_URL`, when explicitly supplied |
| Worker | GET `SODPUB_WORKER_HEALTH_URL`, when explicitly supplied; otherwise unknown |

The API process must be able to reach each configured address. For development, set `SODPUB_FRONTEND_HEALTH_URL` to an appropriate local frontend URL. Health URLs must refer to read-only HTTP(S) endpoints returning 2xx on success. Redirects and embedded URL credentials are rejected; endpoint URLs and response bodies are not exposed by the status API. Configuration is captured at API startup, so restart after changes. For optional Compose services, add their health URLs through an override; the base file supplies only the frontend URL. Starting a container does not automatically configure its connector or probe.

The worker defaults to contract mode. The optional real adapter separately reports a machine-authenticated worker/broker heartbeat through the execution coordinator; the service HTTP probe is a different observation. A worker or Zeebe HTTP response alone does not establish working CSV task subscriptions. The dashboard has no Docker socket access and does not enumerate arbitrary host containers.

The S3 check follows the [HeadBucket API](https://docs.aws.amazon.com/AmazonS3/latest/API/API_HeadBucket.html); success establishes bucket access, not write permission. CKAN checks the success envelope because an [Action API error can use HTTP 200](https://docs.ckan.org/en/2.11/api/index.html#making-an-api-request). Neither check establishes that dataset publication would succeed.

## API and message history

`GET /api/ops/services` returns `schemaVersion: 1`, an API instance identifier, monitoring start/check/server timestamps, refresh/staleness intervals, `services`, `events`, `activeAlerts` and `monitoring`. Each service includes an ID, state, probe method, fixed message code, timestamp, duration and optional HTTP status. Monitoring includes background mode/interval, confirmation threshold and persistence state. The response uses `Cache-Control: no-store`. It follows existing API authentication and requires at least the `auditor` role when authentication is enabled; the local unauthenticated setup remains usable.

Probes execute concurrently with a four-second timeout each. Concurrent clients share the in-flight check; finished snapshots are cached for five seconds. Network probes abort/close their connections. Filesystem/profile reads may finish after a timeout. `/health` remains a separate lightweight liveness check, so a failed optional service does not make the API container unhealthy.

The journal retains the latest 100 initial observations, state/message changes and completed HTTP 5xx responses. Unchanged observations do not create repeated service events. Messages identify service, severity, time, originating API instance and fixed cause/status code. They exclude credentials, endpoint URLs, request paths/queries, payloads, arbitrary upstream errors and stack traces. Consult server logs for detailed diagnosis. This bounded journal is not a comprehensive log collector. Job-level quality findings remain in job evidence.

History and confirmed incidents are stored in `SODPUB_DATA_DIR/.monitoring/service-status.json`, inside the existing Docker data volume. Writes are serialized, staged in a uniquely named temporary file, flushed and renamed over the preceding snapshot. Probe rounds save changes; HTTP errors schedule a batched save after 250 ms, and graceful shutdown flushes pending changes. A hard kill/power loss can lose changes not yet saved; no full power-loss durability guarantee is made. Only one API process may write this data directory.

On restart, valid history and incident identifiers are restored. Live observations are checked afresh; saved history does not make services appear healthy. Event retention remains bounded across restarts. Invalid bounded history is preserved as a `.invalid-<UUID>` file before recording starts again; the dashboard reports that recovery. Unreadable or oversized files (over 512 KiB) are left untouched, persistence is reported as failed and the process uses memory until the problem is addressed and the API restarted. A write failure is visible and pending writes retry during subsequent monitoring activity. Preserved invalid files require deliberate operator review/cleanup.

## Active incidents

Two consecutive `down` or `degraded` observations confirm an active incident; one isolated failure still appears in the service card/history. Each confirmed incident has a stable identifier, start and last-confirmed time. Confirmation counts are process-local; confirmed incidents survive restart. `up` clears the incident automatically. `unknown` or `disabled` cannot establish recovery: the earlier incident remains with an explicit unconfirmed-state explanation. No incident is created solely because an optional service is unknown/unconfigured. An HTTP request's 5xx response enters history but does not alone establish that the API is down.

The dashboard shows incidents independently of the bounded event list, so an unresolved incident cannot disappear merely because 100 newer messages arrived. These are local dashboard alerts; email, webhook notifications and an independent alarm-delivery service are not configured. The independent observer supplies a separate status page, with no external notifications. When status results are stale, displayed incidents are explicitly identified as last-known observations.

Idle PostgreSQL connection errors in both the audit and frontend-statistics pools are handled so a later database outage does not terminate the API. Both pools close during application shutdown. Failed operations still reject; there is no silent success, buffering or replay. PostgreSQL initialization is still required at API startup when configured, so a database failure during startup can prevent the API from starting.

## Verification

Run `npm run build`, `npm run test:services`, `npm run test:review -w @sodpub/frontend`, and `npm run test:docker` with Chromium/Docker installed. The initial [dashboard verification](../research/service-status-verification.md) and subsequent [persistence/background verification](../research/monitoring-persistence-verification.md) separate controlled fixtures from real container observations. Independent monitoring, external notifications and worker heartbeats remain future extensions.
