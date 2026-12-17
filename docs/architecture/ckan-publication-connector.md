# CKAN publication connector

Unreleased extension, 29 October 2026: [additional reviewed representations](additional-distributions.md) now add separate stable URL resources beside the existing six fixed file uploads. Preview/projection format 3, linked step/history identities and observation format 2 keep these declarations distinct from uploaded/verified data. Earlier unselected URL resources are not automatically deleted. New runtime/provider/browser paths remain unexecuted.

Implemented locally as an unreleased change after source version 1.143.0. The current connector projects publication metadata, prepares a revision-bound preview and supports CKAN dataset creation and subsequent file updates. Local HTTP fixtures verify the client behavior; a real CKAN installation and its plugins remain to be tested.

The workbench now uses [retained queued publication](queued-portal-publication.md), with actor/rationale, exact input/target binding and request reconciliation. The older synchronous API below retains its original contract. Historical connector/browser fixtures predate the queue extension and do not verify it; new runtime/recovery checks remain deferred.

The later [current CKAN observation panel](ckan-state-observation.md) now adds a separate explicit saved-source/current-portal comparison and optional public CSV byte check. It neither republishes nor rewrites earlier outcomes; new API/browser/reader/provider behavior remains unexecuted. Other five resource bytes, indexing and later portal changes are outside that optional CSV check.

## Current metadata and licenses

The [named portal-target workflow](named-portal-targets.md) now optionally binds this dataset to an exact operator CKAN profile, including explicit licence URI/ID mappings and public-download origins. Preview/execution/status share that resolver and retain the binding; missing/changed choices block rather than redirect. Jobs without an explicit choice keep environment defaults. New profile/selection paths remain unexecuted; default service cards still describe environment targets only.

Each preview and publication reads the current publication draft inside the same job lock as metadata edits, mapping decisions, validation and signoffs. Stored legacy payloads are evidence files, not execution inputs. The connector uploads the current improved CSV, CSVW, DCAT, DCAT-AP.de, PROV-O and HTML report from a fixed list of paths.

| SODPUB field | CKAN projection |
|---|---|
| Job ID | Stable `name` (`sodpub-<job UUID>`) and `sodpub_job_id` extra; title edits do not rename the target. |
| Title / description | `title` / `notes`. |
| Keywords | Normalized, deduplicated CKAN tags; the full original list is retained in `sodpub_keywords`. Tag names are restricted to 2–100 characters. |
| Landing page | `url`. |
| Contact name / email | `maintainer` / `maintainer_email`. |
| Publisher, themes, temporal/spatial coverage, distribution URL, other contact fields | Namespaced `sodpub_*` extras. Recognized themes use canonical EU theme IRIs; unsupported legacy values stay inspectable until corrected. Arrays are JSON strings. |
| Dataset license URI | `sodpub_license_uri`; `license_id` is set only by an explicit matching portal configuration. |
| Column mapping review | Revision in `sodpub_semantic_mapping_revision`; accepted properties remain in the uploaded CSVW file. |

Removed optional fields are sent as empty values, and removed keyword lists as empty tag arrays, so a repeat publication can clear earlier SODPUB values. Extras outside the known SODPUB keys and unrelated remote resources are preserved. The publisher is not treated as a CKAN organization identifier.

Configure the API process with the portal's actual values:

```dotenv
CKAN_BASE_URL=http://localhost:5000
CKAN_API_KEY=replace-with-portal-token
CKAN_OWNER_ORG=portal-organization-id-or-name
CKAN_LICENSE_URI=http://dcat-ap.de/def/licenses/cc-by/4.0
CKAN_LICENSE_ID=portal-license-id
```

The license lines illustrate a pairing, not a default license grant. Choose the portal ID corresponding to the already reviewed dataset license, using that portal's license list. `CKAN_LICENSE_URI` must exactly match the draft URI. Missing or mismatched configuration blocks publication; no CC-BY license is assumed. These optional variables are not automatically forwarded by the default Docker Compose file; add them to an API Compose override for a configured portal test.

The standard CKAN field meanings and patch behavior follow the [CKAN Action API guide](https://docs.ckan.org/en/2.11/api/index.html). `sodpub_*` keys and their mapping are SODPUB conventions, not a DCAT plugin contract.

## Preview and publication

Complete CSV review, save the metadata, run official validation and obtain all required signoffs. The preview is available before publication readiness and explains remaining blockers.

In the workbench, open **CKAN-Veröffentlichung vorbereiten / Prepare CKAN publication** below the metadata and column-mapping editors. It appears in Steward mode and Expert's **Metadata** tab after CSV review. Select **CKAN-Vorschau laden / Load CKAN preview** to inspect the intended portal/organization, metadata, original and normalized keywords, and six files. German/English guidance explains missing configuration, license mapping, official validation and missing, blocking or outdated signoffs. Technical request fields, revision and checksums are available in an expandable evidence section.

Loading the preview only reads local evidence; it does not publish or test portal availability. The timestamp and readiness describe the retrieved snapshot; refresh after other reviewers' changes. Saving metadata or column assignments refreshes an open preview. Unsaved edits hide the previous snapshot until saved or discarded; loading, failed requests and invalid responses also hide previous readiness. Closing the preview cancels its pending read request. Explicit transfer confirmation queues a retained operation; inspect Background operations for execution and outcome. The following direct API remains available separately.

```text
GET /api/jobs/:jobId/ckan/preview
POST /api/jobs/:jobId/ckan/publish?dryRun=true
POST /api/jobs/:jobId/ckan/publish?dryRun=false
```

All three operations use the existing data-steward/admin authorization when application authentication is enabled. The local prototype's shared token and role header do not prove independent reviewer identity.

GET is read-only and sends no portal request. It returns the target, current package fields, each file's byte length and SHA-256, readiness blockers and `revision`. The default POST mode is also a dry run. Missing basic CKAN connection configuration yields HTTP 409 for POST; GET remains available. `configured` describes connection credentials, while `readyForPublication` also checks metadata/signoffs, organization and license mapping.

For an intentional live call, submit the latest preview revision:

```json
{ "revision": "<revision returned by GET>", "actor": "<reviewer>" }
```

HTTP 409 means that a gate blocks publication or the preview changed; inspect GET again. The revision covers current metadata, signoffs, all uploaded file bytes, target and projected fields. A changed file, title, license mapping, target organization or approval cannot reuse an earlier preview. Revision matching is a concurrency check, not an identity signature.

## Remote behavior and failures

The workbench now offers **Bisherige CKAN-Veröffentlichungen / Previous CKAN publications** separately from the current preview. `GET /api/jobs/:jobId/ckan/history` returns the latest 50 local attempt directories with status, reviewer, timestamp, preview revision, remote dataset ID and confirmed transfer steps. The route requires data-steward/admin access and neither contacts CKAN nor retries a publication. It omits raw remote errors, credentials and request payloads. Missing or malformed results remain visible as unavailable evidence; `running` means no final result was recorded, not proof of a currently running process. Historical completion does not establish current portal availability or content. Refresh explicitly to read later changes.

Result updates use temporary files and rename so history readers do not observe partially written JSON. Partial failures may leave remote changes; inspect the portal before retrying. Full request/result files remain in the evidence package for detailed investigation.

The connector first calls `package_show` using the stable job name. Only a structured CKAN not-found response permits `package_create`. Authorization failures, invalid responses and other errors stop the attempt. Existing datasets must carry the same `sodpub_job_id` and belong to the configured organization before `package_patch` is used. The connector preserves unrelated extras and does not submit the remote resource list as a dataset replacement.

Resources carry a `sodpub_path` field. Repeated calls use `resource_patch` for matching paths and `resource_create` for missing paths. Duplicate bindings block the attempt. Unmarked resources are preserved. All local file bytes are read before the first remote request and the job lock remains held through the attempt. Requests have a 30-second timeout and redirects are rejected.

Remote operations are not transactional. A failed or interrupted attempt may already have created a dataset or uploaded some resources. Its result records completed steps; retry reconciles paths against the remote dataset. A crash may leave status `running`, which is not evidence of success. If a portal plugin discards the custom resource marker or modifies identifiers, retry behavior must be assessed on that portal before relying on it. External concurrent portal editors and multiple SODPUB API processes require coordination beyond this single-process lock.

Legacy title-based remote datasets are not automatically discovered or adopted. Migrate their identifier/ownership deliberately before using this connector for them. No such migration is performed merely by opening a local job.

## Evidence and verification

| Artifact | Meaning |
|---|---|
| `connectors/ckan-action-payload.json`, `ckan-package-preview.json`, `ckan-publication-dry-run.json`, `ckan-upload-plan.json` | Draft projections refreshed after metadata edits, materialization and column mapping changes. Portal-specific settings and current readiness are resolved by GET. |
| `connectors/ckan-publication-contract.json` | Generated connector contract; historical job copies remain historical. |
| `connectors/ckan-publications/<attempt UUID>/request.json` | Exact preview and resource hashes captured before a live attempt. No API token is stored. |
| `connectors/ckan-publications/<attempt UUID>/result.json` | Running/completed/failed state, remote IDs, completed steps and a bounded error description. |

Attempts mark the evidence package stale; run package refresh before distributing a ZIP containing the new records. The earlier heuristic `portal-publication-readiness.json` score is historical pipeline evidence and does not authorize live requests. A general public-release bundle still has its own regeneration workflow.

After building and installing the locked local DCAT profile, `npm run test:metadata-publication` includes the isolated CKAN regressions. The existing configured-connector harness now prepares real local metadata approval before exercising its mocks. See the [dated verification record](../research/ckan-metadata-verification.md).
