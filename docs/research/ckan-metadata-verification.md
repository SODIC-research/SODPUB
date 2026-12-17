# CKAN metadata propagation verification

Verified locally on 2026-09-29 as an unreleased working-tree change after prepared source version 1.143.0. Scope: the local Node/TypeScript implementation and isolated HTTP fixtures. No real CKAN instance was published to or migrated.

The earlier connector executed a payload saved during initial processing, assumed `cc-by` when no license was supplied and tried `package_update` after any failed `package_create`. Metadata review could therefore approve different metadata from the portal request.

The connector now builds requests from the current publication draft under the metadata lock. Four local projections (action payload, package preview, dry-run and upload plan) are refreshed after metadata edits, materialization and mapping decisions. A role-protected preview records the current target, fields, six file hashes, gates and revision. Live calls require matching revisions, current official metadata approval, renewed signoffs and explicit organization/license configuration.

## Executed checks

| Check | Result |
|---|---|
| Monorepo build | Core, API, worker and frontend passed, including the final shared upload-plan implementation. |
| Full core/script regression suite | 1,122 tests passed. Includes three new CKAN projection cases and updated identity/upload-plan expectations. |
| `npm run test:metadata-publication` | 32 tests passed: the existing metadata/mapping suites plus eight new CKAN cases and their parent test. |
| Configured connector harness | All 11 checks passed against its local CKAN, RDF and S3 mocks. The CKAN fixture now obtains real locked-profile metadata validation and bound signoffs before publishing. |
| `npm run check` | All four workspace type checks passed. |
| OpenAPI and release consistency | Regenerated API documentation; version 1.143.0 and existing license/citation/branding consistency retained. |

The CKAN regressions cover:

- Authentication, roles and completed CSV review before accessing the preview.
- Current title, description, license mapping, themes and keyword propagation; stable job identity after title edits; preserved original keyword values and unsupported legacy themes in draft projections.
- Read-only preview, dry-run without a remote request and missing/stale revisions blocking publication.
- Fixed upload paths even when an old payload is altered; byte-for-byte uploads matching the preview hashes, including DCAT-AP.de and current CSVW.
- Repeated publication patching assigned resources while preserving unrelated portal metadata/resources and clearing removed SODPUB fields.
- Authorization errors, malformed responses and foreign ownership stopping without an unconditional write fallback.
- Retained partial-attempt records and a subsequent retry filling missing resources without duplicating the fixture's completed uploads.
- Changed local file bytes invalidating an earlier preview before any remote call.

All API jobs and approvals in these tests belong to temporary synthetic fixtures. Test cleanup validates the temporary directory boundary. Real user jobs, portal credentials and production services are not used.

## Local evidence

Logs: `data/ckan-metadata-build.log`, `data/ckan-metadata-core-tests.log`, `data/ckan-metadata-publication-tests.log`, `data/ckan-metadata-configured-tests.log` and `data/ckan-metadata-typecheck.log`. The configured-connector JSON reports are retained in `data/ckan-configured-connectors/`. These are local verification artifacts, not public CI or live CKAN evidence.

The endpoint protects against stale local snapshots; it does not make remote operations transactional. A timeout or crash can leave partial or uncertain remote state. Portal plugins, custom license lists, schema conventions, resource-marker retention and concurrent external editors still need real-installation verification. Multiple API processes require external coordination. Legacy title-based remote datasets require deliberate migration. For the 2026-09-29 API work, the frontend was unchanged and browser/container suites were not repeated. Existing images and source ZIPs need rebuilding before including these changes.

## Workbench preview verification — 2026-09-30

Added a read-only, on-demand preview below the metadata/mapping editors in Steward mode and Expert's Metadata tab. It shows current projected fields, original/normalized keywords, localized themes, six files, retrieval time and explained prerequisites in German and English. Revision, checksums and request fields are folded into technical evidence. It makes no publication request and does not test CKAN availability.

| Check | Result |
|---|---|
| `npm run build -w @sodpub/frontend` | TypeScript check and production Vite build passed. |
| `npm run test:review -w @sodpub/frontend` | All 16 browser tests passed, including three new CKAN cases and the existing review, metadata, mapping and service-dashboard regressions. |
| Responsive inspection | Desktop and 390-pixel mobile screenshots inspected; the preview fits its container without horizontal overflow. |

The new browser tests cover on-demand GET requests, current fields after a metadata save, hidden snapshots during unsaved metadata or mapping edits, reload after discarding mappings, localized blockers and Expert access. They also cover role denial, malformed responses, retry and a delayed response arriving after a local edit; loading or failures never retain the previous ready state. Ready and individual signoff-error states are intercepted UI fixtures, not real publication approvals. The unconfigured-preview and metadata-save flow uses the isolated local API with synthetic jobs.

The final full run is recorded in `data/ckan-preview-browser-tests.log`, the build in `data/ckan-preview-build.log`, and screenshots in `data/ckan-preview-desktop.png` and `data/ckan-preview-mobile.png`. An initial targeted run exposed an ambiguous test locator for the two existing Expert buttons; scoping it to the workbench mode selector resolved that test issue. These UI changes do not modify the backend checked above, so its suites were not repeated. Docker images were not rebuilt and no portal was contacted for this work.

See the [connector guide](../architecture/ckan-publication-connector.md) for field mappings, configuration, preview/publish requests, evidence paths and migration boundaries.
