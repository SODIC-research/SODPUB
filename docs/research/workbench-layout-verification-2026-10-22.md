# Workbench layout and navigation verification

Verified locally on 2026-10-22 as an Unreleased working-tree change after the finalized 1.145.0 source archive. Environment: Windows, Node.js 24.14.0 and Playwright 1.63.0 with Chromium. The application package version remains 1.145.0.

## Implemented behavior

- **Zugang / Access** becomes a compact expandable strip after authentication. Required sign-in remains expanded; failed authentication keeps the key field and error visible.
- Service status has a separate **Schließen / Close** action beside its refresh action, including while a check is pending. Opening it after deep scrolling reveals the heading; closing returns visible keyboard focus to the action sidebar.
- Server checkpoint, restore and JSON actions use the shared primary, secondary and ghost button styles without changing their authorization or revision checks.
- The selected CSV appears in the sidebar and a prominent content banner with title, filename, job ID and translated state. The job list marks the explicit selection; completed jobs are labelled completed rather than running.
- The desktop sidebar stays in the viewport, with internal scrolling for shorter windows. At widths of 1,040 pixels or less, the layout returns to normal flow. Decorative overflow and service filter wrapping no longer widen the mobile page.

## Executed checks

| Check | Result |
|---|---|
| Targeted Chromium suite | Nine tests passed using production-built frontend assets and an isolated real local API. |
| Desktop layout | 1,440 × 900, light mode: compact access, dataset identity/state, selection changes, styled checkpoint actions and sidebar position after scrolling. |
| Short desktop navigation | 1,280 × 720: open service status from the sticky sidebar after scrolling, reveal heading/close action, close by keyboard and restore visible focus. |
| Mobile layout | 390 × 844, dark mode: selected dataset, reachable controls, no document/dashboard horizontal overflow and close during a pending request. |
| Authentication | Sign out, retain visible sign-in controls, reject an invalid key, accept the fixture key, collapse the strip and preserve the selected job. |
| Service monitoring | Unconfigured/unknown services, failed API reads, stale observations, automatic recovery, expired/denied checks, incident/history errors and stopped browser polling after closing. |
| Review regression | Timestamp reductions retain explicit individual decisions during bulk selection and actual CSV completion. |
| Frontend build | `npm.cmd run build -w @sodpub/frontend` passed TypeScript checking and the Vite production build (211 modules). |
| Version consistency | `npm.cmd run release:check` passed for 1.145.0 and all four workspaces. |

Desktop, scrolled-sidebar, checkpoint-action and mobile screenshots were also inspected. The added navigation regression first reproduced a focused but off-screen dashboard heading; removing scroll suppression from opening/closing focus resolved it. Its failing baseline remains separately under `data/verification-workbench-layout-navigation-before-2026-10-22/`.

Final local evidence is under `data/verification-workbench-layout-2026-10-22/`: `browser-review-summary.json`, `browser-review-report/`, `browser-review-results/` and `frontend-build.log`. The earlier seven-case run remains under its 2026-10-21 directory.

To repeat the bounded browser selection from the repository root in PowerShell:

```powershell
$env:SODPUB_TEST_OUTPUT_DIR = "$PWD/data/verification-workbench-layout-repeat"
npm.cmd run test:review -w @sodpub/frontend -- workbench-layout.spec.ts service-status.spec.ts review.spec.ts -g 'compact access|service status closes|opened from the sticky sidebar|dashboard works|API loss|paused checks|confirmed incidents|timestamp reductions'
```

The harness expects compiled core/API workspaces, uses test ports 18080/5187, builds frontend assets separately and creates temporary synthetic jobs. It does not use configured connector accounts or user jobs. This run covers Chromium and the listed scenarios; it does not repeat the complete release, container, live-portal or research evaluation suites. The finalized source archive was not rebuilt or published.

## Authentication availability follow-up

A later local development observation reproduced misleading key entry while the API was unavailable: the frontend treated an unknown access configuration as a protected mode. Key entry now requires a confirmed `shared-token` or `principals` configuration. Connection/invalid-response failures, rejected credentials and blocked account switches have distinct messages. Configuration and session outages have an explicit retry, including in local mode. Failed discovery does not open the workbench or change the API's configured mode.

Five new Chromium cases cover unavailable configuration with recovery, HTML instead of configuration JSON, unsupported mode, local-session outage/recovery and shared-session outage/recovery. All five and the preceding nine layout/service/review cases passed together: **14 tests**, using a new production frontend build. `npm.cmd run typecheck -w @sodpub/frontend` also passed. This repeats the previous nine cases; the counts are not additive.

After the operator explicitly confirmed that this installation's API and maintenance processes were stopped, the exact inspected stopped-process claim was recovered through the existing revision-bound CLI. Post-recovery inspection confirmed absent owner/maintenance claims before the normal `npm run dev` startup. The API then reported `local` with authentication disabled, and a separate Chromium observation of port 5173 confirmed a visible workbench, collapsed access strip and no password field. That observation blocked mutating browser requests. The local recovery receipt remains in the API data directory; no claim was silently deleted by startup and no key was created or changed.

Additional evidence: `data/verification-authentication-recovery-2026-10-22/` contains the 14-case JSON/HTML/browser results and `local-access-recovered.png`. Local development startup output is retained separately under `data/local-development/`. This operational recovery and these UI checks do not constitute additional release-suite or power-loss verification.
