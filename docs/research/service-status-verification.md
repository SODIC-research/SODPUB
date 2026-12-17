# Service status verification

Checked on 2026-09-19 against the local working tree. The implementation and [operating instructions](../architecture/service-status-dashboard.md) are local; no public source release, remote CI run or production monitoring deployment is claimed.

| Verification | Result |
|---|---|
| Monorepo build | Successful; API, core, worker and frontend compile |
| Service monitoring tests | 9 passed: outage/recovery, concurrent requests/cache, timeout isolation, denied/malformed/oversized CKAN replies, redirect/credential safeguards, unavailable/unconfigured probes, S3 HEAD access, bounded sanitized history, authenticated API and OpenAPI registration |
| Existing API integration | 26 checks passed |
| API contract/OpenAPI tests | 10 passed |
| Existing browser/API review tests | 7 passed |
| New dashboard browser tests | 3 passed: job-independent access and language, API outage/recovery and polling shutdown, paused-result expiry, access denial and mobile layout |
| Docker workflow | 14 checks passed, extending the earlier 12-check workflow with the dashboard and PostgreSQL outage/recovery |

The first combined browser run passed nine cases and failed the mobile case because the existing help panel covered the status button. The mobile test now closes that panel using its ordinary close button; the corrected case and the complete three-case dashboard suite pass. No forced click or hidden overlay is used.

The final Docker run is `sodpub-smoke-c23c6988d6554bdb92523404e141ed3c`. Its report records 14 successful checks, `passed: true` and `cleanupVerified: true`. The test builds actual Linux/amd64 images and verifies API/frontend/data/profile status through the production frontend and proxy. It uses a fresh, uniquely named project, verifies that missing profiles are degraded, installs all profile assets, and confirms the installed profile becomes healthy. With the audit override enabled, it stops PostgreSQL, observes `up → down → up` after restart, verifies the API remains reachable, and checks three corresponding database history entries. Test containers, named volumes and network are removed and their absence verified by project label.

Evidence includes `report.json`, `service-status.json`, initial and recovered dashboard screenshots, command logs and the CSV workflow ZIP under `data/docker-verification/<project>/`. API/browser/contract logs are retained under `data/service-dashboard-*.log`. These local artifacts use synthetic data and are ignored by version control. CI/release definitions run the new backend tests, include the dashboard browser tests, and retain Docker evidence.

CKAN and S3 failure cases use local controlled HTTP fixtures. Live external CKAN, S3 and Neo4j deployments were not exercised. Worker/Zeebe status without a configured probe remains unknown/unconfigured as documented; this stage does not implement real workflow workers. A successful probe is scoped to its read-only operation. History is bounded and in memory, not continuous or durable monitoring. The full core and official-profile suites were not rerun; relevant contract tests and the existing browser/API/Docker workflows provide regression checks for this stage.
