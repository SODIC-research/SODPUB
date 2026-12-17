# Cross-dataset workbench resumption verification

This records the original checkpoint-discovery increment. The later [workflow overview verification](workflow-overview-verification-2026-10-22.md) repeats these cases after adding workflow reads and renaming the sidebar action to **Work overview**; its test total is separate, not additional independent release-wide coverage.

Verified locally on 2026-10-22 as an Unreleased working-tree extension after finalized source version 1.145.0. The [implementation](../architecture/cross-dataset-workbench-resumption.md) composes existing checked inventory reads in the browser; no API route, core contract, storage format, dependency or npm script was added.

## Executed checks

| Check | Result and scope |
|---|---|
| Cross-dataset navigation | Real isolated API jobs and saved metadata checkpoints: discover both jobs, select the intended job, open its checkpoint section through delayed source loading and focus its summary. No checkpoint fields are automatically copied and committed metadata remains unchanged. Browser domain mutations are explicitly counted and remain absent. |
| Unsaved-input guard | Enter an unfinished metadata title, attempt to resume another job, cancel the confirmation and retain both the original selected job and exact unfinished input. Closing the overview returns keyboard focus to the sidebar. |
| Paging and cancellation | Twenty-six job-list protocol fixtures with a structurally valid empty inventory template: first page has 20 rows, no more than three blocked reads start, stopping keeps unread rows unknown and late responses do not populate them. The next page reads only its six rows; a title search reduces the scope to one row and resets paging. |
| Failure and owner checks | Inject an unreadable response for one real job without turning it into absence. Refuse a structurally valid inventory for a different owner. Allow a successful row to appear, then return HTTP 403 for another row and verify all prior page observations disappear. |
| Existing affected paths | Repeat the fourteen authentication-availability, compact-access, sticky-sidebar, service-monitoring and timestamp-review scenarios from the [layout follow-up](workbench-layout-verification-2026-10-22.md#authentication-availability-follow-up). |
| Browser total | **18 Chromium tests passed**, using production-built frontend assets and an isolated API on test ports 18080/5187. The preceding fourteen cases are included in this count. |
| Frontend checks | Type checking and `npm.cmd run build -w @sodpub/frontend` passed; the production build transformed 214 modules. |

Desktop/light and mobile/dark saved-work screenshots were also inspected. The 390 × 844 viewport checks both the panel and document for horizontal overflow. The new saved-work sidebar action shares an existing utility row so the earlier short-desktop service-navigation test continues to pass.

## Evidence and limits

Local outputs are retained under `data/verification-global-workbench-2026-10-22/`: `browser-review-summary.json`, `browser-review-report/`, `browser-review-results/` and `frontend-build.log`. Screenshots include `saved-work-desktop.png` and `saved-work-mobile-dark.png` within their test result directories.

Metadata discovery shares the existing strict inventory/job/owner reader with the per-job overview. The browser tests exercise current shared-token fixtures plus rejection of a wrong-owner response; they do not establish complete personal-account lifecycle or tenant isolation. The real API navigation cases use metadata checkpoints, not every semantic-modeling kind. The 26-job paging case is a controlled browser protocol fixture rather than 26 retained real jobs or a load benchmark.

No full core, Docker, live-portal, forced-interruption or empirical study suite was repeated for this frontend increment. Source-context and restoration approval remain independently checked in the existing editors. The local development API was not restarted or reconfigured by this change, and the finalized 1.145.0 archive was not rebuilt or published.
