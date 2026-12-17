# Independent monitor implementation record — 2026-10-24

## Scope and status

This is an **Unreleased source increment after finalized 1.145.0**. It implements the previously open independent service observer. The user's current instruction prioritizes technical completion and defers tests; this record distinguishes compilation/static observations from runtime evidence. The [architecture and operation guide](../architecture/independent-status-monitor.md) defines startup, access, probe scopes and limits.

The `@sodpub/monitor` workspace owns a separate Node HTTP server, bounded HTTP/TCP probe loop and dependency-free German/English page. It does not import the API/core, read installation stores, acquire ownership, execute work or restart services. A failed API can be observed while this separately started process remains available. The normal development coordinator remains byte-identical and starts API/frontend only.

HTTP expectations include exact status, optional text or top-level JSON equality. TCP observations remain explicitly limited to connection acceptance. Up to 20 configured targets share four concurrent probes, per-probe deadlines and nonoverlapping scheduled rounds. Optional services are disabled in both supplied configurations. No arbitrary browser-selected probe target or target credential is accepted.

Observations, counts and the latest 200 transitions stay in memory. Boot/configuration identities, sequence/drop metadata, stale observations, internal failures and skipped schedules make this bounded scope visible. It supplies no durable audit, scientific availability result, continuous uptime proof or external alert delivery. The existing API dashboard retains authenticated job/adapter/incident views.

## Integration

- Root workspace/build/typecheck configuration includes the monitor without adding external dependencies or root npm aliases. The existing clean glob already includes its build directory.
- Existing API/worker/frontend Docker build contexts copy the extra workspace manifest before `npm ci`. The independent image compiles only the monitor and carries no runtime `node_modules`.
- Optional Compose profile `monitor` has no `depends_on`, API data mount or Docker socket. It uses a read-only configuration mount, unprivileged runtime and read-only root filesystem. Its own healthcheck evaluates the sampling loop, independently of target outages.
- Nonloopback listeners require a distinct 32–256-character key. Keyless loopback access restricts local Host authorities. The UI keeps the key only in memory; response headers, request/output limits and fixed GET routes constrain the independent server.
- Future source packaging, version consistency and source-module inventory recognize the new workspace. No release archive was regenerated.
- The root README, npm guide and implementation status describe the new observer and deferred verification. Two older README/model-overview claims were reconciled with the already connected explicit own/shared child identity increment; semantic inference and cross-model/job merging remain future work.

## Observed compilation and static checks

Local machine-readable observations are under `data/implementation-independent-monitor-2026-10-24/`; these private/generated files are excluded from source releases.

| Command/inspection | Observed result | Boundary |
|---|---|---|
| `npm run build` | Exit 0; core, API, worker, frontend and monitor compiled | Existing Vite large-chunk warning remains. No runtime feature exercised. |
| `npm run check` | Exit 0 for all five workspaces, including monitor browser `node --check` | Type/syntax checks only. |
| `docker compose --profile monitor config --quiet` | Exit 0 | No image build/pull, daemon workflow or monitor/container startup. |
| `node services/api/dist/exportOpenApiSpec.js docs/api/openapi.json` | Exit 0 | Existing API specification generated; monitor routes belong to its separate server. |
| Lockfile comparison | Exactly two new internal workspace/link records; only existing root workspace metadata changed | Existing external package records and root dependencies/devDependencies unchanged. No install/network request. |
| Source imports/configuration | Monitor imports only Node builtins and its own relative modules; local 5 targets/Docker 6 targets, only API/frontend enabled | Files parsed/read without invoking configuration normalizers or probes. |
| Browser dictionaries | 55 unique keys in each language; identical key sets | Static syntax-tree inspection, no browser execution or visual verification. |
| Development coordinator | Same bytes as before this increment | Separate monitor is deliberately outside its child process lifecycle. |

`static-source.json` records file sizes/hashes, manifest versions, import names, configuration activation and the bounded inspections above. Root and all five workspace versions/licenses remain **1.145.0 / Apache-2.0**. The finalized source archive remains separately pinned to SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`.

## Deferred verification

No monitor startup, HTTP/TCP probe, UI render, browser scenario, Docker build/start, fault injection, shutdown scenario or functional/unit/recovery test was executed. Source compilation cannot establish target classification correctness, live independence during an API outage, key rejection, displayed layouts, timing or clean interruption behavior. Those remain explicit future verification work. No portal publication or empirical study was performed.

The ordinary local API/frontend development environment was restored separately after source work. Before startup, both standard ports were free, neither selected data root had an ownership claim and the preceding coordinator had exited cleanly. The current API and frontend were observed as direct children of the coordinated starter. Read-only GETs to API `/health`, `/api/auth/config` and frontend `/` each returned HTTP 200; the control-session and owner IDs are retained privately in `development-running.json` and `data/local-development/current.json`. The monitor was not started. These observations do not verify the new monitor or execute CSV/model/publication workflows.

Static relative-link inspection covered 618 links across eight touched documentation files with no missing files. Twenty integration/documentation files have retained size/SHA-256 observations; 13 monitor files are separately fingerprinted. The finalized archive's SHA-256 was read again and matches the pin above. A final monitor-only compilation, including browser syntax parsing, also exited 0.
