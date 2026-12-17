# Docker verification — 2026-10-05

Scope: local working tree after 1.143.0, Docker Desktop Linux/amd64 on Windows. This is not verification of the historical 1.143.0 source ZIP or a remote CI run.

## Fresh upstream setup

Run `sodpub-smoke-a33cc8f1477241e08320625a8cef939b` passed eight checks, including image builds, non-root runtime, frontend/API proxying, service probes, browser CSV review and blocked metadata approval when the official profile is missing. Setup then rejected `vocab-10.rdf` from `https://publications.europa.eu/resource/authority/distribution-status`: its normalized bytes did not match the existing lock. The lock was not changed. This is a failed run, not a complete Docker pass.

Retained evidence: `data/docker-current-2026-10-05.log` and `data/docker-verification/sodpub-smoke-a33cc8f1477241e08320625a8cef939b/report.json`. The report confirms cleanup of that project's containers, volumes and network.

## Implemented recovery

`fetchDcatProfile.mjs <destination> --from <snapshot-directory>` imports an already-normalized, retained snapshot. It verifies all locked source files and any existing destination files before copying. Missing or mismatched assets fail without silently downloading replacements or changing lock hashes. Existing mismatched destinations are preserved. Four regression tests cover successful repeatable import, missing/corrupted source files, conflicting destination files and escaping filenames.

The [setup override](../../infra/docker/compose.profile-snapshot.yml) mounts the snapshot read-only only into `profile-init`. The API retains its read-only named profile volume. The [Docker guide](../architecture/docker-local-workflow.md#import-a-retained-profile-snapshot) gives the commands.

## Successful snapshot run

Run `sodpub-smoke-bf700a6a762d4a7882abf62f3d6089f1`, 2026-10-05 17:54:24–17:57:44 UTC, passed **17 checks** with `SODPUB_PROFILE_SOURCE_DIR` pointing to the retained local profile directory. All **26 files** matched the existing lock; the report records `source: verified-local-snapshot`. Cleanup of the test project's containers, volumes and network was verified. Images and build caches remain available.

Verified behavior includes Linux image builds, UID 1000 and read-only runtime, isolated volumes, production frontend/API proxying, explicit CSV review, missing-profile gating, official DCAT validation in the browser, replay, revision-bound approval renewal, ZIP download, persistence after API recreation, PostgreSQL audit, actual database outage/recovery and persisted background incidents without an open dashboard.

| Evidence | Value |
|---|---|
| Report | `data/docker-verification/sodpub-smoke-bf700a6a762d4a7882abf62f3d6089f1/report.json` |
| Log | `data/docker-snapshot-2026-10-05.log` |
| API image SHA-256 | `d5f6944dadbb97c578701f41c2ddcae022a385ebe3c7c90494736e0c9eaf38d4` |
| Frontend image SHA-256 | `9323faf8e4a2311c11038ebc62ae17e9f0652a3629ee20b02fff2a08d9d64fba` |
| Profile lock SHA-256 | `850a1a2dd2245ccc6ee402163c69169c8bae16100b11d7aebfdb66dce79f982b` |
| Downloaded evidence ZIP SHA-256 | `ddc81179d44dad812040a7d6061245ff14bea5da0f6b1bf526e8f41dd1d6bde6` |

The ZIP contained 1,692,013 bytes. Screenshots, command logs and service observations are retained alongside the report. `npm test` additionally passed **1,174 tests**, including the four new importer regressions (`data/profile-import-core-2026-10-05.log`). Release consistency checks passed for version 1.143.0 and four workspaces. No new version or archive was produced.

## Remaining boundary

Fresh CI/release runners still use upstream setup and therefore remain affected by the observed drift. A separately reviewed profile upgrade or a distributable, license-documented locked snapshot is required for fresh installations without a retained cache. An offline pass cannot establish upstream download availability. No live CKAN, Neo4j, Zeebe or object-storage integration, public release or empirical effectiveness is claimed.
