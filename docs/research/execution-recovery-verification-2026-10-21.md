# Controlled API interruption and recovery — 2026-10-21

These checks were added after the initial 1.145.0 candidate and are **included in the final 1.145.0 source package**, together with the test fixture, workflow retention and documentation. The production implementation was unchanged: all 586 selected core/API source and configuration files, BPMN inputs and root manifest/lock/TypeScript inputs matched the initial candidate's per-file hashes. The initial candidate has SHA-256 `739eaeb01613fa8ba0b320bea77f6c862ac51e7ca353080084b807af3daff6e0` and is preserved under `data/releases/candidates/1.145.0-2026-10-21-739eaeb01613/`. The earlier JSON reports retain their original hashes and paths as historical observations. See the [finalization record](release-finalization-1.145.0-2026-10-21.md) for the final archive and later checks.

## Execution and evidence

Nine scenarios passed on Windows and in the existing Linux API image, using Node.js 24.14.0. Both runs require each test's child processes to terminate and its temporary data directory to be removed. The Linux run uses the previously verified non-root API image by immutable ID, a read-only application filesystem, read-only mounted test scripts and no external network. Only its own evidence directory is writable on the host; its temporary job data lives in `/tmp`. Container removal is checked separately.

Evidence under `data/recovery-verification-2026-10-21/`:

| Evidence | Meaning |
|---|---|
| `windows.log`, `windows/recovery-report.json` | Complete Windows run, nine results and per-case cleanup |
| `linux.log`, `linux/result/recovery-report.json` | The same nine scenarios against Linux application dependencies and compiled API/core |
| `linux-container.json` | Exact image ID, container exit status, isolation and removal |
| `production-source-match.json` | 586 selected build inputs matched the 1.145.0 source manifest |
| `workflow-validation.json`, `documentation-links.json` | Both workflow files parsed as YAML 1.2 with recovery/retention checks; all 419 local links in the eight changed documents resolve |
| `recovery-summary.json` | Combined results, cleanup, unchanged original ZIP hash and hashes of test scripts, workflows and underlying reports |

The Linux image ID is `sha256:b65e4bebc56b9e05de4ed76558e7c928c07aa7df04e1dc69ea57e68e39974bbc`. The root manifests/dependencies and production API/core code were not changed for this increment. These initial recovery runs do not establish a remote GitHub Actions run or a separate Node.js 22 result; the finalization record documents the later Node.js 22 runtime check separately.

## What the scenarios verify

| Scenario | Required outcome |
|---|---|
| Terminate during analysis | A live second owner and recovery while the owner is alive are refused. After actual termination, ordinary startup still refuses the retained claim. A stale inspection cannot clear it. Exact offline recovery preserves the original owner bytes in its receipt; the same CSV resumes on attempt two. |
| Terminate after ZIP publication | Sealed review decisions and the root submission bytes survive. Checked restart execution produces the expected CSV, including leading zeros and separately accepted/rejected timestamp reductions. Terminating and recovering an already completed job leaves its execution journal and package hash unchanged. |
| Change the original CSV after interruption | Recovery fails before generation and retry refuses the changed input. After restoring the exact original bytes with the API stopped, the job remains failed until an explicit current-revision retry; the original submitted decisions remain unchanged. |
| Change preparation evidence after interruption | The same refusal/restoration/retry behavior applies to retained suggestion bytes. Decisions are neither replaced nor rebound to different preparation. |
| Pause/cancel at review boundaries | A paused job survives termination, rejects an old resume form and returns to review only after a current explicit resume. A cancelled job survives termination and rejects resume/review; original files remain. |
| Construct a terminal-journal/manifest gap | When a completed execution journal and matching ZIP exist but manifest completion is missing, startup restores the manifest without changing the execution journal or regenerating the ZIP. |
| Damage the ZIP in that constructed gap | Startup reports a recovery storage issue, leaves the lifecycle incomplete and refuses the ordinary completed-package download. It does not silently replace the terminal receipt. |
| Lose ownership while running | Background checks detect a replaced claim without an HTTP status request. Domain requests and health become unavailable; authenticated ownership/session diagnostics remain available. The original manifest and replacement claim are preserved until explicit offline recovery after stopping the fixture process. |
| Shut down during accepted completion | Normal runtime shutdown drains the accepted review/package operation, releases ownership and leaves the next queued job unstarted. A clean restart processes that queued job while preserving the completed job's journal. |

## Method and limits

`scripts/testExecutionRecovery.mjs` forks the real API using `scripts/fixtures/recoveryApi.mjs`. Each fixture creates a fresh `sodpub-recovery-test-*` directory under the operating system's temporary directory, uses loopback HTTP with a synthetic token and clears inherited portal/storage/account settings. Fixture requests use the ordinary upload, review, execution/control, diagnostic and download routes. Recovery invokes the actual offline `manageDataOwnership.js` CLI.

For deterministic interruption, the fixture wraps only its own audit callback after API creation. It first commits the real audit event, reports that boundary over IPC and waits. The parent terminates that exact fork with `SIGKILL`; no externally supplied process ID is accepted. The production API/coordinator has no new fault flag or pause hook. These interruptions occur during analysis, before completion work and after an actual ZIP has closed. A real process is stopped, but this does not simulate a power cut, arbitrary instruction timing or a device failing during rename/fsync.

The two terminal-journal cases explicitly construct the missing-manifest boundary with every API for that fixture stopped. They verify startup reconciliation and integrity refusal; they are not evidence of killing a process inside that exact write gap. The orderly-shutdown case calls the real runtime close through the fixture, rather than exercising OS signal delivery or the production entrypoint's shutdown deadline.

Temporary path boundaries and process termination are checked before recursive deletion. An uncertain cleanup fails the test and its report; data is retained if a child might still be running. Synthetic recovery receipts retain the stopped fixture's exact operational claim bytes and receipt SHA-256. No real jobs, user account stores, database destinations or portals are touched.

## Repeat and retain

After installing the locked dependencies and building the workspaces:

```powershell
$env:SODPUB_RECOVERY_TEST_OUTPUT_DIR = Join-Path (Get-Location).Path 'data/recovery-verification'
node --test scripts/testExecutionRecovery.mjs
```

Omit the environment variable for ordinary test-runner output without a retained JSON report. The optional report path must be below this workspace's `data/` directory. No additional npm script or dependency was added.

The updated CI and release definitions run this command after service monitoring, retain the JSON report even after failure and keep the artifact for 14 days. They use their declared Node.js 22 environment; their remote execution remains unverified.

Broader interruption timing, repeated-crash attempt limits, damaged journals and maintenance gates, filesystem/device failures, post-processing/archival/portal recovery, control races during computation and live Zeebe cancellation remain separate work. The empirical study remains deferred. See the [ownership guide](../architecture/api-data-ownership.md), [execution guide](../architecture/durable-local-execution.md), [control guide](../architecture/workflow-control.md) and [original release verification](release-verification-1.145.0-2026-10-21.md).
