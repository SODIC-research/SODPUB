# Persistent monitoring verification

Checked on 2026-09-19 in the local working tree. This stage extends the [initial service dashboard](service-status-verification.md) with a bounded persistent journal, background checks and confirmed local incidents. See the [operating instructions](../architecture/service-status-dashboard.md).

## Completed application checks

- Monorepo build passed (core, API, worker and frontend).
- All 15 service-monitoring tests passed. New cases cover retained event/incident identities after restart, recovery and unknown-state semantics, background sampling without requests, serialized probes and clean shutdown, corrupt-history preservation, write failure/retry, oversized-history protection and flushing the bounded HTTP-error journal.
- All 11 browser/API tests passed: seven existing review/metadata cases and four dashboard cases, including active incidents, persistence errors, automatic recovery, stale results and mobile layout.
- All 26 existing API integration checks passed.

The storage-failure and corrupt-file checks use isolated temporary directories. S3/CKAN failures continue to use controlled local HTTP fixtures. The browser persistence-error case substitutes a status response to exercise display behavior; the backend tests separately exercise actual filesystem failures.

## Docker evidence

The final run on 2026-09-19 passed all 15 checks and verified removal of its isolated containers, volumes and network. It ran from 11:03:08 to 11:05:56 UTC as `sodpub-smoke-9388f735299a43d48780cabc7d0f249f`; its report is retained locally at `data/docker-verification/sodpub-smoke-9388f735299a43d48780cabc7d0f249f/report.json` (`passed: true`, `cleanupVerified: true`).

The repeatable `npm run test:docker` driver now verifies retained event IDs across API container recreation. Its additional background check closes the dashboard, stops only the test project's PostgreSQL container, and reads the journal directly from the API container until a confirmed incident appears. Those reads do not call the status API. It then opens the dashboard to confirm visibility, restarts PostgreSQL and checks automatic incident resolution.

The run retains `report.json`, `service-status.json`, `monitoring-incident.png`, other dashboard screenshots, command logs and the CSV workflow evidence ZIP under `data/docker-verification/<project>/`. Test project cleanup is verified by Docker labels. The first invocation could not build because Docker Desktop was stopped; it created no test containers. The engine was then started for the actual integration run.

The extended outage scenario found an unhandled idle-connection error in the separate frontend-statistics PostgreSQL pool. That path now handles idle errors, as the audit pool already did, and both pools close during application shutdown. The regression scenario explicitly initializes statistics storage before stopping PostgreSQL, so the affected connection is exercised rather than relying on incidental browser traffic.

Application logs are retained under `data/monitoring-*.log`; the existing API report is under `data/monitoring-api-integration/`. These are local synthetic-test artifacts, not public release evidence. Existing CI/release steps automatically include the expanded service/browser/Docker tests; no remote workflow execution is claimed.

## Scope

The journal retains the most recent 100 events and currently unresolved confirmed incidents. It is not a complete or immutable audit archive. Atomic replacement and graceful flushing do not guarantee that every last event survives hard termination or power loss. One API process owns the data directory. Background checks require that API process to remain running; the dashboard cannot independently monitor a stopped host. Confirmed incidents are displayed locally, without external email/webhook notifications. Live worker heartbeats and external CKAN/S3/Neo4j deployment verification remain separate work.

No full core/official-profile suite rerun is claimed for this stage; the build and the listed API/browser/container workflows provide regression coverage for the monitoring changes. The earlier scientific-validation results remain in their dated verification records.
