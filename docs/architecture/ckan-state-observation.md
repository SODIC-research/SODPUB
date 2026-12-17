# Current CKAN state and optional public CSV comparison

Version-2 Unreleased extension, 29 October 2026: compare [additional URL representations](additional-distributions.md) and their owned metadata field separately from the fixed six file resources. Missing local source leaves this comparison unknown; earlier nonselected link markers are counted without deletion. No extra file is probed, and new readback/guard/UI behavior remains unexecuted.

Unreleased after finalized **1.145.0**. The CKAN workbench now has a manually loaded **Compare current CKAN state / Aktuellen CKAN-Stand abgleichen** panel, separate from local publication history and publisher controls. **The agent did not call the new endpoint, comparison/source/guard/client functions or public reader, run a fixture, open the panel in a browser or contact CKAN.** Compilation and static source/build/schema observations are separate from the functional/browser/provider/recovery verification deferred to 23–30 November. See the [implementation record](../research/ckan-observation-implementation-2026-10-26.md).

## Operator workflow

1. Select a completed local dataset and open the CKAN area. Configure the ordinary `CKAN_BASE_URL`, `CKAN_API_KEY`, organization and licence mapping as described in the [publisher guide](ckan-publication-connector.md).
2. Save or deliberately discard open workbench inputs. Click **Check portal state** explicitly. There is no mount-triggered or periodic CKAN query.
3. Inspect the configured destination, stable `sodpub-<job UUID>` name, observation time and saved local snapshot. Read API availability, dataset/organization binding, field comparisons and six resource bindings separately.
4. For a public file check, select the additional CSV option and explicitly load again. This authorizes one unauthenticated CSV GET only after complete local source, package/organization, unique resource and permitted-origin checks.
5. Close the observation or download its already checked JSON. Use existing metadata/publication/history/operation controls for subsequent changes. This read does not publish, approve, retry, mark an unknown old attempt successful or record an operator inspection acknowledgement.

The default is metadata/resource inspection only. Successful `package_show`, matching resource metadata, CKAN `size`/`hash`, or a retained publisher receipt never become a byte-equality claim. The optional CSV result is a separate timestamped comparison against the exact saved result-CSV bytes selected before the portal request.

Unsaved inputs, busy work, selection/access/revision changes and request generations invalidate old browser results. Loading has bounded response/JSON checks and cancellation; closing a loaded report does not start another request. Browser cancellation signals the server but cannot hard-preempt an individual filesystem read or a cooperating lock wait. No automatic repeat or browser persistence is added. A late response cannot restore a different selection/context.

## Remote and local scopes

`GET /api/jobs/:jobId/ckan/status` requires Data Steward/Admin and a completed job. The only supported query parameter is `verifyCsv=true|false`; omission defaults to false. Requests use lowercase UUID v4 job IDs. Responses are no-store.

The API first captures saved local draft bytes, the current shared `createCkanMetadataPayload` projection and the hashes/lengths of the publisher's six fixed files under the existing metadata lock. It refuses linked source directories/files, hard-linked selected files, oversize input and inconsistent fixed resource definitions. The current implementation checks each file through held reads; arbitrary external administrators are not fenced. Failure preserves remote inspection availability but leaves local comparisons unavailable. It does not invent empty local values or infer absent metadata from missing source evidence.

After releasing that source lock, it performs one authenticated GET of the currently configured CKAN `api/3/action/package_show?id=sodpub-<job UUID>`. Credentials are sent only to this configured Action API. `package_show` is documented as a dataset/resource metadata read in the [official CKAN 2.11 API guide](https://docs.ckan.org/en/2.11/api/#ckan.logic.action.get.package_show). No create/patch/delete/resource action, redirect or retry is made. The response must be complete bounded UTF-8 JSON with the supported CKAN envelope. Raw error messages and complete remote JSON are not returned or stored.

HTTP/API denial, not-found responses, connectivity failures and invalid responses are distinct. A not-found response does not independently establish that a dataset is absent from every route/catalogue; incorrect endpoints, permissions and custom plugins require operator inspection. A valid remote dataset can be available while local source comparison is unavailable or its identity contradicts the selected job.

## What is compared

The complete report keeps fixed-order comparisons rather than a synthetic quality score:

- **Package binding:** stable name, one exact `sodpub_job_id` marker and configured organization. Organization may match the reported ID or `organization.name`, as in the publisher. Missing/duplicate/incomplete markers or unavailable organization context do not pass. A contradictory name/job/known organization is different. This is application-level binding, not authenticated evidence of an independent human owner.
- **24 owned metadata fields:** name/title/notes, CKAN licence ID, organization, landing page/contact fields, tags and the fifteen existing SODPUB extras, including complete keywords/themes, periods, distribution URL, semantic revision and manual language variants. Tag names are compared as unique sorted sets. Optional empty/null contact/landing/licence strings share the publisher's empty representation. Organization resolves ID/name explicitly. Other fields, including JSON-valued extra strings, use exact saved wire values; plugin normalization may therefore appear different without proving a semantic defect.
- **Six resources:** improved CSV, CSVW, DCAT, DCAT-AP.de, PROV-O and HTML report. Match only the publisher's exact `sodpub_path`; duplicate paths, missing/invalid IDs or reuse of an exact ID make the binding incomplete/ambiguous. Compare name, description, format and mimetype separately. Other resources and extras are counted outside the selected scope, not silently deleted or declared incorrect.
- **Optional CSV bytes:** only the uniquely linked result CSV, after matching package/organization/source and URL policy. HTTP 200, complete decoded response-body length and SHA-256 must equal the saved CSV. A longer body stops without retaining an arbitrary prefix digest; an incomplete/denied/redirected/timed-out read is unavailable. Other five resource files are **not** downloaded or attested by this option.

Field/resource metadata statuses are matching, different or unavailable. No raw local/remote titles, contacts, CSV examples or full payload values are emitted in this compact report. The browser can identify which field differs; inspect the normal metadata editor and portal for actual content before deciding whether to change either side.

## Explicit download origins

An explicitly selected [named CKAN profile](named-portal-targets.md) supplies this job's destination, organization/licence mappings and extra origins instead of the global defaults. Selected configuration and local source are captured together under the source lock, and `portalTarget` retains that binding in the report. Unselected jobs keep the environment policy below. This new resolution path remains unexecuted by the agent.

The optional file GET sends **no CKAN/API credentials**, including on the CKAN origin. It is a public retrieval observation, not a test using a privileged portal session. Resource URLs must be HTTP(S), bounded and contain no userinfo, whitespace, query string or fragment. Signed-query URLs are deliberately not retrieved or exposed as public verification evidence. No redirects are followed to a second destination.

By default, only the configured CKAN origin is permitted for file retrieval. If the portal returns a public CDN/storage URL, explicitly list additional origins in the API environment:

```dotenv
CKAN_DOWNLOAD_ORIGINS=["https://files.example.org","https://cdn.example.org"]
```

Use canonical origins without trailing slash, paths, default-port spelling, query, fragment or credentials. At most sixteen additional entries / 4 KiB JSON are accepted. This is operator-controlled configuration, never a browser-submitted URL/allowlist. Restart the API after configuration changes. Invalid JSON/origins are reported as an invalid download policy; metadata inspection remains possible and **all** file origins are denied until corrected.

The optional [Compose override](../../infra/docker/compose.ckan-observation.yml) forwards this one setting. It neither deploys CKAN nor changes publisher credentials:

```sh
docker compose -f docker-compose.yml -f infra/docker/compose.ckan-observation.yml up -d --build api frontend
```

This command is documented for later operator use; the agent did not execute it. Existing connector/profile setup still applies. Permitting an origin authorizes a potential network read on that server; configure only the real portal/file destinations intended for this installation. The actual provider, routing, authentication and body behavior remain unverified.

## Evidence and limits

The shared contract validates complete shape, fixed orders, counts, nullable/unknown states and positive package/resource/CSV bindings. Its SHA-256 observation identity covers content excluding only top-level `observedAt`/`revision`; nested capture/read timestamps remain part of the particular observation. The browser checks complete bytes, job ID, requested CSV scope, shape and digest before rendering/export. This digest is not a signature or a mutation token.

The JSON retains local draft/projection/resource inventory hashes, individual six-file lengths/hashes, original complete CKAN response hash when fully read, comparison states and optional public byte/hash observations. It does not persist a new server journal or modify old attempts. Exact offline recomputation additionally requires the original local inputs and independently preserved remote metadata/bytes; hashes and summaries cannot reconstruct them. Preserve the corresponding [build identity](build-deployment-identity.md) separately when using an observation as research evidence; the protocol version alone does not identify installed dependencies or executed code.

| Bound | Scope |
|---|---|
| Manual requests | Two simultaneous observations globally, one per source job; excess returns 429. |
| Local snapshot | Six regular files, at most 64 MiB each / 128 MiB aggregate; draft JSON at most 256 KiB. |
| CKAN response | One Action API GET; 15-second fetch/body scope, at most 2 MiB JSON. Up to 1,000 resources/extras/tags in the supported response projections. |
| Optional public read | One GET, 60-second scope, at most the exact selected CSV length, itself at most 64 MiB. |
| Complete scope | Cooperative 180 seconds across local work/network waits; individual filesystem operations/lock waits/cleanup can take longer. |
| API/client report | At most 48 KiB before JSON decoding; full shared validation and content hash. |

The same internal dependency-free public byte reader now serves [approved CSV hosting](public-csv-distribution.md), preserving its separate PUT outcome/public-check semantics and existing bounds. The public-read timestamp describes completion of that read. No new S3 operation is introduced by the CKAN panel.

Local capture, remote metadata and optional file retrieval occur sequentially. Cooperating source writers can proceed during network access; other clients can change local/remote data before the report is rendered. There is no atomic distributed snapshot or continuing availability assertion. Graceful shutdown follows the existing API drain/ownership rules; an unconfirmed interruption never rewrites old publication outcomes or silently repeats the read/write workflow.

Actual CKAN/plugin compatibility, field normalization, source/target races, origin policies, file bytes, response limits/cancellation, shutdown and browser rendering/export require final-window verification. Build/schema/static observations do not prove those outcomes or complete whole-tool delivery.
