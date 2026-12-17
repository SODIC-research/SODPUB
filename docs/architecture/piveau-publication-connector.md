# piveau publication connector

Unreleased extension, 29 October 2026: [additional reviewed representations](additional-distributions.md) now enter the same materialized DCAT dataset through separate stable distribution nodes. Preview format 2 checks their URL/format/media associations and managed-hosting scope and shows their declarations before transfer. Additional files are not uploaded/probed, and new provider/browser paths remain unexecuted.

SODPUB supports piveau Hub Repo as an additional metadata publication target alongside CKAN. Implemented in the working tree after 1.143.0. The connector sends the saved, approved `metadata/dcat-ap-de.ttl` unchanged. It does not upload CSV files, create catalogues or confirm search indexing or metrics processing.

The workbench now uses [retained queued publication](queued-portal-publication.md). Historical connector/browser fixtures predate this extension; the new queue, inspection barrier and browser flow have compilation/static inspection only, with runtime/recovery verification deferred. The synchronous publisher API below retains its original contract.

## Configuration

The optional [named target workflow](named-portal-targets.md) now binds an exact operator piveau profile to the selected dataset. Its preview, publisher and manual portal check resolve the same stored destination/catalogue; changed/missing configurations require re-selection. Unselected jobs retain the variables below. No new profile/selection/provider behavior was exercised by the agent; global service monitoring remains scoped to the environment default.

Configure the API service with:

```dotenv
PIVEAU_BASE_URL=https://your-piveau-host.example/repo
PIVEAU_API_KEY=your-catalogue-authorized-key
PIVEAU_CATALOGUE_ID=your-existing-catalogue
```

The base URL must address **Hub Repo**, not the portal UI or search service. Keep credentials server-side. Catalogue IDs supported here contain letters, digits, hyphens and underscores, begin with a letter/digit and have at most 128 characters. Create/configure the catalogue in piveau before publication. Use a catalogue in which SODPUB is authorized to manage its `sodpub-<job UUID>` identifiers.

For Docker, set these variables through the shell or a local Compose `.env`, then use the opt-in override after the normal [profile setup](docker-local-workflow.md):

```sh
docker compose -f docker-compose.yml -f infra/docker/compose.piveau.yml up -d --build api frontend
```

This configures a connector; it does not deploy piveau. The URL must be reachable from the API container. A piveau server running on the Docker Desktop host may require `host.docker.internal` instead of `localhost`.

## Workbench

The optional [public CSV hosting workflow](public-csv-distribution.md) now supplies a separate approved-CSV-only S3 path and public byte comparison before this metadata transfer. For URLs in the currently configured managed prefix, piveau requires the exact selected job namespace and a current CSV/target-bound retained matching public check. Another managed job's URL is stale. Its preview returns `distributionHosting`; missing/unavailable/stale managed evidence blocks transfer. External URLs outside the managed prefix retain the manual-hosting requirement below. This extension has compilation/static inspection only; no new storage/public-read/piveau path was invoked by the agent.

1. Complete CSV review and host the final CSV at an appropriate HTTP(S) URL.
2. Set that URL as the distribution URL in publication metadata, save, run official validation and obtain required role signoffs.
3. Open **Mit piveau veröffentlichen / Publish with piveau** and load the preview. Loading it makes no request to piveau. Resolve the displayed blockers.
4. Review the Hub Repo target, existing catalogue, stable identifier and distribution URL. Enter the reviewer/rationale and explicitly confirm the metadata transfer.
5. Submit the retained transfer request. Request acceptance is shown immediately; Background operations shows execution and the separate accepted/rejected/uncertain connector outcome. Unknown remote effects require documented inspection before another queued transfer to the same job/target. Every new attempt requires renewed confirmation.

Open metadata/mapping edits block the preview and publication controls. The CSV URL must also occur in the saved RDF. SODPUB does not probe that URL or upload its contents: confirmation asserts that the file has been hosted. A future Hub Store integration is separate from this connector.

## API and remote operation

`GET /api/jobs/:jobId/piveau/preview` returns target, catalogue, original ID, RDF byte length/hash, distribution URL, blockers and revision. `POST /api/jobs/:jobId/piveau/publish` defaults to a local dry run. For live transfer use `?dryRun=false` with:

```json
{ "revision": "the-current-preview-revision", "actor": "reviewer", "confirmed": true }
```

Both routes require data-steward/admin access when authentication is enabled. Publication holds the same single-process job lock as metadata changes and signoffs. The revision covers RDF bytes, publication draft, signoffs, target catalogue and blockers; changed inputs require a fresh preview. Secrets are absent from preview and attempt records.

The remote request follows the [official Hub API guide](https://doc.piveau.de/guides/use-the-hub-apis/): `PUT /catalogues/{catalogue}/datasets/origin?originalId=sodpub-{jobId}`, with `Content-Type: text/turtle` and `X-API-Key`. Repeating the request targets the same original identifier and sends the full RDF document. It may replace portal-side edits. SODPUB does not coordinate external portal editors or multiple API instances.

No automatic retry occurs. Redirects are refused and the request timeout is 30 seconds. A successful HTTP response is recorded as `accepted`, a non-success response as `rejected`, and a transport failure as `uncertain`; none proves current portal content or completed indexing. Inspect the portal before retrying an uncertain attempt.

## Evidence and checks

Each live attempt creates `connectors/piveau-publications/<attempt UUID>/request.json`, `metadata.ttl` and atomically replaced `result.json`. A remaining `sending` record is not proof that a request is still running. Attempt recording marks the evidence ZIP stale; refresh the package to include the new files. The audit records the returned outcome. No attempt is created by the preview or dry run.

Local verification: `scripts/testPiveauPublication.mjs` covers authorization, gates, stale target binding, explicit confirmation, exact RDF transport, stable identifiers, secret exclusion, HTTP rejection, disconnects and redirects using an isolated HTTP fixture. The existing `npm run test:metadata-publication` includes it. `apps/frontend/tests/piveau.spec.ts` tests the explicit publication controls using intercepted requests. Actual interoperability with a configured piveau deployment remains to be verified; no real portal was changed during implementation.

### Local publication history

`GET /api/jobs/:jobId/piveau/history` requires data-steward or admin access when authentication is enabled. It reads the latest 50 local attempts, reports the total and truncation, and never contacts the portal. The workbench history remains available independently of metadata edits and publication readiness and refreshes after a transfer finishes.

Outcomes are `accepted`, `rejected`, `uncertain`, `sending`, or `unavailable` for missing or unreadable evidence. A retained `sending` record does not prove a request is still active. Check the portal before retrying incomplete or uncertain transfers. HTTP acceptance does not establish indexing or current remote contents. New results retain the publishing actor; older records may omit it. Only bounded summary fields are returned, without API keys or raw remote responses.

### Manual portal-state check

The workbench button calls `GET /api/jobs/:jobId/piveau/status` (data-steward/admin when authentication is enabled). Only an explicit click triggers the remote read. It uses the current server configuration, not historical attempt targets, and works independently of publication readiness. Hub Repo is queried using `GET /catalogues/{catalogueId}/datasets/origin?originalId=sodpub-{jobId}` with `Accept: text/turtle`. See the [Hub Repo OpenAPI](https://piveau-hub-repo.acceptance.data.health.europa.eu/).

The response reports the checked target, catalogue, original ID, timestamp and HTTP status. `available` requires parseable Turtle containing a DCAT Dataset; it does not prove equality with local RDF, indexing, or CSV availability. A 404 reports catalogue or dataset not found; 401/403 reports access denied. Connection errors, redirects and other HTTP failures do not establish absence. Unsupported, malformed or oversized responses are reported separately. Reads have a 15-second timeout and 2 MiB body limit. No redirects, retries, publication changes or raw remote error responses are exposed. Results are transient observations shown with their timestamp, not persisted publication evidence.

### Selected metadata comparison

The manual status query optionally returns `comparison` with the SHA-256 of the saved local Turtle snapshot read before the remote request, and six fields: title, description, license, accessURL, downloadURL and distributions. Values are sorted sets of RDF terms, preserving literal language and datatype. Titles/descriptions belong to the single dataset; licence values include that dataset and its linked distributions; URLs belong only to linked distributions. Dataset URI rewriting and blank distribution identifiers do not create differences. Multiple datasets, structured blank-node field values, or excessive field values make comparison unavailable without changing the availability result.

This comparison is observational, not a publication gate or full graph equivalence check. The distributions field preserves counts and associations of title, description, license, format, mediaType, accessURL and downloadURL as sorted grouped property sets. Rewritten distribution identifiers are ignored; multiple distinct distributions with identical properties retain their multiplicity. Other RDF properties remain outside the comparison. Local unsaved edits are excluded; the workbench labels the saved snapshot and clears old results on local revision changes and subsequent publication/preview refreshes. It neither blocks nor automatically triggers publication.

### Service dashboard

The existing service monitor includes piveau automatically when PIVEAU_BASE_URL, PIVEAU_API_KEY and PIVEAU_CATALOGUE_ID are configured. Restart the API after configuration changes. The monitor snapshots configuration at startup and uses its existing interval, timeout, cache and incident persistence. Missing configuration is disabled; partial or invalid configuration is unknown. The read-only HEAD /catalogues/{catalogueId} probe requires HTTP 200 with text/turtle to report up. Access denial and a missing catalogue are degraded; server errors or connection failures are down. Redirects are not followed. Only fixed diagnostic codes and HTTP status are exposed, never credentials or remote error bodies. A successful HEAD response does not validate metadata bodies, write permissions or indexing. No additional piveau deployment or configuration variable is required.

### Unchanged metadata on repeat publication

Hub Repo documents HTTP 304 for unchanged metadata on the dataset PUT endpoint. SODPUB retains this as `status: accepted` with `httpStatus: 304`; the workbench and history explain that no update was necessary. It is not an indexing or CSV-availability check. Other redirect responses are still not followed and no automatic retry is performed. See the [Hub Repo API contract](https://piveau-hub-repo.acceptance.data.health.europa.eu/).
