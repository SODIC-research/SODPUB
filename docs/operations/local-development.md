# Local development

## Install

```bash
npm install
```

## Build

```bash
npm run build
```

## Coordinated development start and stop

After installing dependencies, run from the repository root:

```sh
npm run dev
```

The existing command builds core once and starts a coordinating Node process with direct API and Vite children. The API keeps its existing workspace working directory (`services/api`) and default data directory (`services/api/data`); Vite keeps `apps/frontend`. Default ports are 8080 and 5173. Stop another installation occupying these ports first. An occupied frontend port now fails explicitly instead of choosing a different port silently. No access key is needed in the default local configuration.

In that terminal, enter **`q` followed by Enter** to stop both services cleanly, or **`r` followed by Enter** to reload only the API. The starter also handles SIGINT/SIGTERM through the same stop path. On Windows, `q` is the portable checked path; forcibly closing a terminal or killing a process tree can still interrupt cleanup. The API-only workspace command uses the same coordinator:

```sh
npm run dev -w @sodpub/api
```

API `.ts`, `.js` and `.json` changes under `services/api/src` trigger reload after a 600 ms quiet period. Changed `.js`/`.json` core outputs under `packages/core/dist` also trigger it. Core source files are **not automatically compiled**: after editing `packages/core/src`, explicitly run `npm run build -w @sodpub/core` in another terminal. Changes during API drain are coalesced into the replacement. Events during startup wait for the initial start; there are never two API children intentionally running together. Frontend source changes retain Vite's ordinary HMR.

The coordinator waits for the API's existing active HTTP/upload, queue, monitoring and audit cleanup, exact ownership release, private clean acknowledgement and actual zero-exit termination before a replacement. A running computation is drained rather than silently discarded. Pending reviews and completed jobs remain on disk; unchanged-source reload preserves their execution fingerprint. A reload does not migrate evidence or authorize replay under changed pipeline code; the normal unchanged-input/implementation checks still apply.

The API reports its validated `SODPUB_SHUTDOWN_TIMEOUT_MS` to its owner after listening (default 30 seconds, maximum five minutes). The owner grants five additional seconds for process exit; before readiness it conservatively allows the maximum startup drain budget. Startup readiness itself has a 60-second limit. A missing export, malformed configuration, occupied API port, retained ownership, watcher failure, unexpected child exit or unconfirmed shutdown stops this session with an error. It does not retry indefinitely or clear claims. Correct the cause, inspect any retained ownership through the [offline procedure](../architecture/api-data-ownership.md#offline-inspection-and-recovery), then start one session again.

Use `r` after changing API workspace `.env` configuration. Stop with `q` and restart after changing starter scripts, package configuration or dependencies. The watcher excludes runtime data, frontend outputs and documentation. Native filesystem notifications can miss events on network/virtual filesystems; `r` is also an explicit fallback. Do not use the development coordinator for a multi-API deployment.

The targeted suite runs through the existing `npm run test:metadata-publication` command; after compiling core/API, it can also be selected directly:

```sh
node --test scripts/testDevelopment.mjs scripts/testLocalExecution.mjs
```

Tests use temporary datasets, ports and owned processes; the CLI watch check updates only modification times of existing API/core files. They do not run against ordinary job data. See [verified cases and remaining limits](../research/development-reload-verification-2026-10-22.md).

Before maintenance that needs a recoverable local data copy, stop the API with `q` and use the [offline snapshot workflow](../architecture/api-data-snapshots.md). It preserves the full selected API data root, including private checkpoints and RDF libraries, under exclusive ownership. External configuration/services remain separate. Restore only to a new directory and verify it before explicitly starting one API.

## Run the demo pipeline

```bash
npm run demo
```

## Validate the generated evidence package

```bash
npm run validate:demo
```

## Test

```bash
npm test
```

## Generated evidence package

The demo creates a directory under `data/demo/<job-id>/sodpub-output`. This directory contains the complete SODPUB evidence package and a ZIP archive with the same content.
