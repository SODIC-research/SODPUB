# Offline API data snapshot verification

Local Unreleased implementation after finalized source **1.145.0**, checked on 2026-10-23. The [snapshot architecture and operator guide](../architecture/api-data-snapshots.md) connects entire API-directory preservation to the established exclusive ownership protocol. It adds six offline commands, a canonical file-tree manifest, separate destination restoration receipts and an explicit pre-start comparison. It does not add web UI, a web endpoint, npm aliases, dependencies or automatic startup/replay.

## Final checks

The final core/repository suite passed **1,304 tests**, with failures/skips/cancellations zero. Three new core cases cover portable inventory/path and directory invariants, canonical manifests with explicit limited semantics, and bounded restoration receipts. These supplement the previous 1,301 cases; they are not additional independent empirical observations.

The final isolated functional run passed **11 reported tests**: nine snapshot scenario bodies, their counted parent, and the existing personal-workbench scenario. It creates one real synthetic CSV job through ordinary API upload/review, saves an unfinished metadata checkpoint, stops the API and snapshots its actual data directory. A separate opaque RDF-library namespace and 300,000-byte fixture exercise whole-directory preservation and multiple streaming chunks without pretending to be valid new RDF provenance. Empty nested directories are also preserved.

The nine snapshot scenarios verify:

1. Existing ownership and missing offline confirmation refuse preview.
2. Stale source revisions, recursive/overlapping output and existing destinations are refused before publication.
3. All checked original file bytes, private checkpoint files, opaque namespaces and empty directories are preserved. Current ownership is excluded, and source ownership/gate are released after success.
4. Wrong independent pins, modified bytes, additional files and noncanonical manifest JSON fail complete inspection.
5. Restoration retains exact original bytes, preserves empty directories, writes a separately hashed destination receipt and refuses an existing destination.
6. Independent pre-start verification reconciles the exact pinned snapshot and destination receipt; additional destination files fail instead of being ignored.
7. A real API started explicitly from the restored directory exposes the original job and its unfinished private metadata checkpoint.
8. An actual filesystem notification aborts a running restore after its start barrier is created. It retains the ordinary owner claim and marker, and a real API refuses startup. A separate marker-only fixture also blocks updated acquisition without creating an owner claim.
9. The actual compiled CLI independently checks a manifest pin, rejects a wrong pin and returns usage failure for unsupported arguments.

The existing personal-workbench scenario still checks account isolation, exact retries, conflicting edits, source-independent saved JSON and ordinary ownership/monitoring recreation. It does not establish that every personal-account backup configuration was tested.

All **nine existing execution/recovery regressions** passed separately. They cover forced analysis termination with exact offline recovery, sealed decisions after ZIP publication, changed CSV/preparation evidence refusal, paused/cancelled boundaries, terminal-journal reconciliation with valid/damaged ZIPs, background ownership loss and a clean drain that leaves the next queued job for explicit checked restart. They exercise the extended ownership startup path without claiming that every filesystem interruption is covered.

The full four-workspace production build, all four workspace type checks and release consistency passed. The existing Vite main-chunk warning remains; no load/performance claim is made. The OpenAPI surface is unchanged because these are offline commands. The normal metadata/publication command includes the new test file. The existing Windows/Linux Node 22/24 development CI matrix now also runs the snapshot cases serially with retained logs; those remote matrix runs have **not** been executed in this increment.

## Evidence and scope

Evidence is under `data/verification-data-snapshots-2026-10-23/`:

- `core-complete.log`: final 1,304-test run after the last manifest semantics clarification.
- `api-complete.log`: final 11-test functional run, approximately 53 seconds.
- `recovery-regression.log` and `recovery/`: nine existing recovery scenarios, approximately 89 seconds, with retained scenario evidence.
- `full-build.log`, `typecheck.log`, `release-check.log`: successful build/check/consistency output.
- Earlier successful `api-functional.log`, `api-final.log`, `core-suite.log` and `core-final.log` retain implementation iterations. They are repeated/extended affected paths, not additive release-wide independent counts.

The tested host is Windows, Node 24.14.0. Test data directories are isolated temporary roots and cleaned only after absolute containment/prefix checks. No maintainer dataset, live portal, external database or object store was used for the snapshot scenarios. The synthetic opaque library bytes prove byte preservation, not domain validity. No new browser scenario is claimed for this CLI-only increment; actual restored API behavior is exercised through HTTP, and all frontend code is built/type-checked.

No new Docker, remote CI, Linux/alternate-filesystem, full browser, all-size-boundary, maximum-size throughput, hard power-loss, privileged filesystem-race, signature or external offsite-transfer verification was conducted. Configuration outside the root, executable environments, external service volumes and credentials are not discovered/preserved separately. A checksum-matching raw snapshot can retain incomplete/damaged domain state; it does not repair it or approve publication. The actual empirical study remains deferred.

## Maintainer environment and release boundary

The previously managed background development coordinator was stopped before API/core changes. Unlike the earlier clean stop, its forced termination left the ordinary owner claim after API/Vite processes exited. After all tests finished, process/port inspection again found no installation API or maintenance command, no relevant listeners and no restore barrier in the original data directory. The retained claim was not automatically deleted. Exact offline recovery used inspection revision `4937b8810be4a6d78f522f20f768c81bc179d5017742adbd1341cc9dcedb6909` and retained receipt `1652ea77-d3e3-4ca2-9a8e-2c1f6d3a1aba`, SHA-256 `1a11b29f380597b5f53c6402d300cb957612d5ef4a9c773d38ca23643b57a1be`. Subsequent inspection confirmed owner and maintenance absent. These records are retained as `development-owner-inspection.json` and `development-owner-recovery.json` in the evidence directory.

One normal root `npm run dev` terminal session was then started and stopped through its ordinary `q` control. It exited successfully, reported both services stopped and ownership released; the next start explicitly refused to proceed if either claim remained. A fresh normal terminal session is retained in `data/local-development/current.json` with its control session ID, so later maintenance can send `q` instead of forcibly terminating its coordinator. API 8080 reports healthy with ownership held and local authentication; frontend 5173 returns HTTP 200. Maintenance and restore barriers are absent. The observation is saved in `local-restoration.json`. No maintainer jobs, checkpoints or scientific decisions were restored, retried or deleted. This controlled local event does not establish that forced Windows process termination always drains cleanup.

The finalized `data/releases/1.145.0/sodpub-1.145.0-source.zip` was reread and keeps SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. All new source remains Unreleased. No replacement archive, release tag, public publication or study execution is performed.
