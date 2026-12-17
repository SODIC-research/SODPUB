# Coordinated development reload: 2026-10-22

This record concerns the Unreleased development starter. The finalized 1.145.0 source archive is a separate immutable artifact. No participant study, live connector result or production deployment is claimed.

## Change and checked boundary

Root `npm run dev` now builds core and starts a coordinator instead of nested npm/concurrently/tsx-watch processes. The existing API workspace command selects the same coordinator without Vite. It owns direct hidden forked children, preserves workspace working directories and uses an internal version/session/request-bound channel. The API invokes its existing HTTP/runtime shutdown, sends a clean acknowledgement only after awaited cleanup/release, and disconnects. The owner requires both that exact acknowledgement and actual zero-exit termination before replacement. A lost parent channel triggers the API's same drain path.

API source and explicitly built core output events are debounced/coalesced. The starter does not compile core continuously, mutate job evidence, override implementation/input checks, retry startup indefinitely or invoke offline ownership recovery. Terminal `r` reloads the API; `q` stops both children. Vite closes its server and then exits after flushing acknowledgement, matching its CLI's need to leave optimizer helper resources behind only at process exit. Frontend port conflicts fail explicitly.

## Verification status

The final 13-scenario run passed on Windows 11 with Node 24.14.0 after the actual-console correction: **13 passed, zero failed/skipped/cancelled**, about 58.3 seconds. The previous 13-case pass preceded that console correction and is retained as earlier evidence, not an additional independent set. Local outputs are under `data/verification-development-reload-2026-10-22/`.

| Check | Result and evidence |
|---|---|
| New source API/process/CLI scenarios | 13/13 passed; `development-tests-console-final.log` |
| Existing source execution/review | 2/2 passed in the broader regression run |
| Existing controlled interruption/recovery | 9/9 passed, including verified cleanup; `recovery/recovery-report.json` |
| Existing service monitoring | 17/17 passed in the broader regression run |
| Existing research commands and release helpers | 9/9 passed in the broader regression run |
| Build and type checks | All four workspaces passed; `build.log`, `typecheck.log` |
| Normal interactive Windows terminal | `npm run dev`, `r` reload and `q` stop passed with exit 0; owner/maintenance absent after stop; `normal-development-console.json` |
| Actual development browser | Desktop 1440x1000 and mobile 390x844 loaded in Chromium, zero page errors, no mobile horizontal overflow and local access without a key; `development-browser.json` plus screenshots |
| Version/archive | Release consistency passed for 1.145.0; finalized archive SHA-256 remains `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8` |

The broader `regression-before-port-fixture-fix.log` has **49 passes and one failure**: the initial occupied-port fixture bound loopback while Vite bound all interfaces, which Windows allowed simultaneously. Its 37 pre-existing scenarios all passed. After fixing the fixture to hold Vite's exact bind address exclusively, all 13 new scenarios passed together. These results cover 50 distinct selected scenarios across the recorded runs; this is not a claim that the earlier 50-test invocation passed entirely. The recovery report also verifies all nine fixtures were cleaned up. No full core suite, complete browser suite or container release suite was repeated for this lifecycle increment.

The scenarios cover:

1. Three watched reloads of the real TypeScript API, exact old-process exit before replacement, stable unchanged-code execution fingerprint, retained review and completed CSV/ZIP output.
2. An unfinished actual multipart upload that holds the original claim/process until parsing/cleanup completes; replacement follows, and temporary upload bytes are removed.
3. Actual API SIGKILL: original claim bytes remain, no recovery directory is created and no replacement starts.
4. Abrupt supervisor exit: the separate API child receives IPC disconnect, drains and removes its own claim.
5. Stop during initial API startup: no replacement or owner claim remains.
6. Wrong-request acknowledgement: no replacement.
7. Acknowledgement without process exit: bounded refusal and no replacement.
8. Real Vite/API startup and coordinated server/process closure.
9. An occupied frontend port: Vite fails, the whole session stops and its starting API drains/releases rather than being orphaned.
10. A multipart writer exceeding the API's shutdown deadline: the API exits with failure and retains the exact claim; no replacement/recovery occurs.
11. Existing ownership at startup: refusal preserves the original bytes and does not auto-retry.
12. Missing entry/import at startup: refusal creates no owner claim or retry loop.
13. The actual API-only CLI: modification-time-only API/core events, explicit `r`, portable `q`, actual process transitions and clean claim removal.

Tests run against uniquely named temporary directories, isolated authentication/integrations and ephemeral ports; the Vite test briefly reserves an ephemeral port before releasing it for Vite. Cleanup checks owned children and resolved temporary paths. The CLI watch scenario changes only file modification times, preserving source bytes. The two deliberately broken protocol peers are fixture-only code, not production fault controls. The existing metadata/publication command includes the new suite; CI adds a dedicated Windows/Linux Node 22/24 matrix with retained TAP output. Those CI jobs have not yet run remotely. Docker's local Linux daemon was unavailable, so no new local Linux pass is asserted.

## Corrections found during verification

The first run exposed several real lifecycle boundaries. Windows attached children died with their parent before receiving disconnect; hidden separate children now drain through the private channel. Vite fulfilled `server.close()` but kept optimizer helper handles alive; its worker now flushes acknowledgement and explicitly exits, while the owner still waits for that exit. The CLI closes its own parent IPC channel after completion so a forked invocation also terminates. A downloaded response in the first fixture had not been consumed before shutdown; that fixture now reads the ZIP body. Test process tracking now observes `exit` separately from inherited output-pipe closure, so descendant output handles cannot conceal a dead supervisor during cleanup.

The actual interactive Windows terminal exposed another boundary not represented by captured-output fixtures: hidden separate children could not safely inherit console output handles and exited during startup. Children now write to owner-managed pipes forwarded to the terminal; uncertain teardown also releases the owner's pipe references. The real terminal start, `r`, `q`, browser observation and all 13 tests were then verified again. The now-unused concurrently dependency and lockfile entries were removed offline without installing/executing packages or adding a replacement dependency.

Earlier failing diagnostic logs remain local under `data/verification-development-reload-2026-10-22/`; they do not represent final coverage. The bounded unresponsive-peer fixture and actual API deadline scenario intentionally exercise unconfirmed shutdown; they retain only isolated test claims and verify that no replacement is attempted.

## Local migration

The old managed root development process was PID 9812, with source API owner PID 18464 and owner UUID `7fca7f37-1b37-456d-8798-cb0a365012d7`. Before source edits, process identity/start time and descendants were checked, the whole old development tree was stopped and no installation API/maintenance Node process remained. Because the old watcher had no private graceful shutdown channel, the stopped installation's retained claim was recovered through the existing offline CLI.

Inspection revision was `9e5db5ec50c039fa9aa1bde6b3f5aee6d97a7e0cac2659156c630446f5478778`. Retained recovery ID is `c43cdd0c-d418-4f93-b678-14137b2c99de`, receipt SHA-256 `8431e862b6fbc6ac18522ef7f635370819ebd9043b31f9db2fc6c812cc168027`. Post-recovery inspection confirmed owner and maintenance absent. Recovery was an explicit one-off migration under the stopped-process precondition; the new starter contains no recovery action and never clears retained claims.

After the successful normal terminal/browser checks and clean `q` stop, one ordinary hidden `npm run dev` session was restored. API `/health` returned 200/`ok` with ownership held, authentication was `local` and the frontend returned HTTP 200; `restored-development.json` records that observation. Existing jobs and offline recovery receipts were preserved. The normal session remains available on ports 8080/5173; this is a local observation, not a deployment result.

## Limits

The successful paths establish bounded cooperating-process behavior on the tested host. They do not guarantee power-loss durability, clean termination after an entire process tree is force-killed, every console/IDE shutdown policy, all native-watch events on network/virtual filesystems, distributed fencing, exhaustive source/build races or arbitrary external connector cancellation. A partially written/missing core export can still cause a failed replacement startup; the session then stops without takeover. Use `q` for a checked Windows stop and `r` if native file events were missed. Real pipeline-code changes remain subject to normal execution fingerprint/review guards.

See [operation and deadlines](../operations/local-development.md#coordinated-development-start-and-stop), [ownership/recovery](../architecture/api-data-ownership.md), [Node child-process lifecycle](https://nodejs.org/docs/latest-v22.x/api/child_process.html) and [native-watch caveats](https://nodejs.org/docs/latest-v22.x/api/fs.html#caveats).
