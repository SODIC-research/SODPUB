# Interrupted candidate activation adoption: implementation record, 31 October 2026

Status: **Unreleased, source implementation; runtime acceptance deferred.** Finalized 1.145.0 is not repackaged or changed. This increment follows the [freeze continuation implementation](freeze-continuation-implementation-2026-10-30.md) and implements the separate [already-started candidate handoff](../architecture/activation-adoption.md).

## Source scope

- Shared strict protocol for explicit adoption requests, attempts, ordered stages and separate active-observation/activation results; exported by the existing core workspace.
- Generalized immediate cutover control-prefix selection with operation-specific schema/stages. Existing freeze manifest schema/content and public fresh-freeze admission remain; the new activation selector requires its own operation and preserves unconfirmed final bytes.
- A retained startup-plan-only reader and separate replacement admission-prefix reader. Check complete original origin/snapshot, candidate inventories/restoration, both original content-check passes, parent boundary, child plan/preflight/recipe and synced possible-start marker, while retaining later unknown report bytes without inferring command completion.
- An operator-only adoption coordinator, private complete selected retention and an independent offline inspector. Explicit current full container IDs, reconstructed service/image/build observations, bracketed API-data scalar setting and mount identities, matching public frontend builds, exact live routing and original request/software/source checkpoints connect the handoff.
- Three deliberate modes: new held-maintenance activation, original immutable-intent completion, or read-only already-active observation. Normal restore/first-start and strict historical-result inspection remain separate. No current API data/ownership claim is opened; no start/stop/restore/build/pull/cleanup/rollback is introduced.
- Existing private cutover CLI extended with preview/adoption/inspection; one placeholder template and root/status/changelog/architecture/delivery documentation. No root script, dependency, public API route, Compose/environment/Nginx configuration or version change.

The original output is never rewritten. Copied historical snapshots can consume up to two ordinary bounded snapshot payloads, plus retained controls/checks/startup history. Requests declare stopped previous controllers, exclusive control, unselected writers stopped and reviewed mount/endpoint/external state; those declarations are not process-exit proof, physical fencing or institutional attestation.

## Verification boundary

The new product request/result guards, prefix/admission readers, constructors, preview/adoption/inspection commands, examples, Docker/HTTP/environment observations and recovery paths have **not been executed**. No functional/API/browser/Docker/recovery/empirical tests are run for this increment. This respects the maintainer's implementation-first direction; full verification and survey-tool ranking work remains scheduled for 23–30 November 2026.

Core compilation and API type checking completed with exit 0 during implementation. Final retained command observations:

| Command | Observed UTC completion | Exit |
|---|---|---|
| `npm.cmd run build` | 31 October 2026, 09:17:46 | 0 |
| `npm.cmd run check` | 31 October 2026, 09:18:56 | 0 |
| Existing `exportOpenApiSpec.js docs/api/openapi.json` | 31 October 2026, 09:18:22 | 0 |

A builtin filesystem/crypto inspection at 09:19:20 UTC observed 38 selected fingerprints, 10 emitted changed/new modules and 3,501 distinct actual source/output files, without mismatched bytes/hashes. All four component identities, source/output inventories and totals were internally consistent. Their common source contains 1,121 files / 14,062,178 bytes, SHA-256 `90430b5d055ffdcdf2b26373d33f435bffb060c830d8ce8faec58eb4da56c3d1`. Against the preceding freeze-continuation build, four source files were added, six changed and none removed.

The exported public OpenAPI bytes are unchanged, with the same eight queue kinds and no missing local schema references. Selected documentation links resolve. Package/lock/notices, existing Compose/Docker/environment/Nginx inputs and the immutable 1.145.0 source ZIP remain unchanged. ZIP SHA-256: `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. The placeholder template was parsed with builtin JSON only; no product request guard was invoked. Vite retains its existing nonfatal large-chunk warning.

Private logs, source backups, copied build manifests and builtin-only observation script reside under `data/implementation-activation-adoption-2026-10-31/`. These observations establish source/output consistency only. Native/container permissions, data changes, malformed or missing history, original-intent pending reservations, routing races/adoption, network ownership, interruption and complete Node/Docker/portal behavior remain unverified acceptance obligations.

## Development continuity

The ZAT frontend report was explicitly withdrawn because it concerned another project. No ZAT change is included. Actual SODPUB Node development processes/ports were absent at source-edit admission. Before normal development restoration, native inspection again confirmed no Node processes, no listeners on 8080/5173 and absence of the exact retained owner PID on the actual matching hostname. The existing, previously authorized offline ownership command recovered that interrupted installation with a separate retained receipt at 09:19:51 UTC. Subsequent official inspection confirmed both owner and maintenance files absent. No claim was removed manually or by startup. This real operational restoration is separate from the unexecuted new candidate-adoption/recovery acceptance paths.

Normal `npm.cmd run dev` was then restored through the existing coordinated starter. At 09:21 UTC the three previously authorized existing GETs (`/health`, `/api/auth/config`, frontend `/`) each returned 200 once. The private development descriptor records the actual coordinator/API/Vite process IDs and terminal control session. No new feature endpoint, command or workflow was exercised. This is ordinary development continuity, not adoption runtime acceptance.

The root README remains the feature/status entrypoint. This implementation is not a completed migration, signature, distributed lease, lasting availability check, independent semantic evaluation or final tool-delivery claim.
