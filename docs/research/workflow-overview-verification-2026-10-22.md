# Cross-dataset workflow overview verification

Verified locally on 2026-10-22 as an Unreleased extension after finalized version 1.145.0. The [implementation and limits](../architecture/cross-dataset-workflow-overview.md) connect the existing saved-work discovery and seven-stage publication-workflow endpoints. No API route, core contract, storage record, dependency or npm script was added.

## Executed checks

| Check | Result and scope |
|---|---|
| Real workflow observations | Two isolated real API jobs cover completed CSV processing with incomplete metadata and an awaiting-review job. The overview offers the corresponding metadata/review destination, all seven stages and separate CKAN/piveau prerequisites. Local prerequisites are explicitly distinguished from remote portal state. |
| Correct destination and focus | Open the intended review, its exact-job execution controls and another job's metadata editor. Check selected job, tab and keyboard focus. Browser domain writes remain absent; opening metadata does not apply a saved title. |
| Actual paused job and unsaved edits | Pause an awaiting-review job through the test API with its current control revision. The overview reports stopped stages. Cancel a switch from unfinished metadata to that job's execution controls; retain the selected job, exact unfinished input and paused server state, with no browser domain writes. This does not test the browser pause action itself. |
| Independent read failures | Inject a workflow for the wrong job, an otherwise valid oversized response and HTTP 503. Each remains unknown while that job's saved checkpoint metadata and another readable workflow remain available. Then return HTTP 403 after a successful row and verify all page observations disappear. |
| Shared queue and cancellation | Twenty-six job-list protocol fixtures use structurally valid real-response templates. At most three combined inventory/workflow requests start while blocked. Stop prevents late responses from populating results. The next page reads only its six jobs. Disabling workflows starts no further workflow reads; reenabling restores the additional observations. This is not a retained 26-job installation or a load benchmark. |
| Mobile and visual inspection | A 390 × 844 dark viewport has no panel/document horizontal overflow, including an expanded checklist. Constrain the native JSON file controls in existing checkpoint forms after the first iteration exposed their intrinsic width. Inspect desktop/light and mobile/dark screenshots. |
| Existing affected paths | Repeat the original four cross-dataset discovery cases and fourteen authentication, layout, service-status and timestamp-review cases. The stop-status assertion now selects the page notice independently of per-job unreadable-status messages. |
| Final browser total | **22 Chromium tests passed**, expected 22, unexpected 0, flaky 0, skipped 0, using production-built assets and an isolated API on ports 18080/5187. Four cases extend workflow coverage; the previous eighteen cases are included in this total. |
| Frontend and release checks | `npm.cmd run typecheck -w @sodpub/frontend`, the normal frontend production build and `npm.cmd run release:check` passed. Vite 6.4.5 transformed 215 modules. The existing large-chunk warning remains; no performance benchmark is implied. All four workspaces remain consistent at version 1.145.0. |

The final bounded browser run took approximately 189 seconds. The initial iterations are retained separately from the successful final run, including the mobile width diagnosis.

## Evidence and boundaries

Final local artifacts are under `data/verification-workflow-overview-2026-10-22/final/`: `browser-review-summary.json`, `browser-review-report/`, `browser-review-results/` and `frontend-build.log`. Screenshots include `workflow-overview-desktop.png` and `workflow-overview-mobile-dark.png` in their result directories. The selected suites are `global-drafts.spec.ts`, `authentication.spec.ts`, `workbench-layout.spec.ts`, `service-status.spec.ts` and the existing timestamp case in `review.spec.ts`.

These are targeted frontend/API-fixture checks, not another full release suite. Actual API cases use synthetic CSVs and retained metadata checkpoints. The run does not establish every semantic checkpoint kind, personal-account lifecycle/role combinations, exhaustive navigation destinations, uncertain live portal outcomes, page-deadline timing, concurrent clients or forced-interruption recovery. The ordinary server action checks and explicit confirmations remain authoritative. No approval, real publication or empirical-study result was produced.

The existing local development API on 8080 remained healthy in local authentication mode, and frontend 5173 responded HTTP 200. It was not restarted, recovered or reconfigured. Its real datasets were not used by the tests.

The finalized `data/releases/1.145.0/sodpub-1.145.0-source.zip` remains unchanged, SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. No version bump, replacement archive, tag or publication was made.
