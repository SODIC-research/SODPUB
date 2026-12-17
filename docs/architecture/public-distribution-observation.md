# Current observations of public CSV and RDF files

Unreleased source implementation, **12 November 2026**. Build/type and static source observations are separate from functional/API/browser/provider acceptance, which remains scheduled for **23–30 November**.

The publication work area now connects the existing [public CSV](public-csv-distribution.md) and [retained RDF](public-rdf-distribution.md) hosting workflows to an explicit current byte observation. This closes the manual availability-check path for those managed files. It does not schedule continuing monitoring or extend publication to aggregate N-Quads datasets with a different metadata scope.

## Operator workflow

1. Load the saved publication metadata and open the public distribution area.
2. Under **Check published files now**, select the primary result CSV or a saved additional CSV/Turtle representation. Save pending metadata/model inputs before starting.
3. Explicitly request the observation. SODPUB first checks its retained original hosting proof and current local source binding. Only the exact managed URL is eligible for a public fetch. Missing/changed proof, a format mismatch, an absent URL or an external declaration is explained without fetching that URL.
4. Inspect the current fetch time, HTTP status, expected original fingerprint and completely fetched fingerprint. A changed or unavailable local context after the fetch is displayed separately and cannot confirm current source binding. An oversized/interrupted body does not claim a complete observed hash.
5. Inspect the original upload outcome separately. A previously rejected PUT remains rejected even when bytes match now; an uncertain PUT remains uncertain. Download the private JSON observation if it belongs in the installation/research evidence. It contains receipt fingerprints, not the original file, credentials or operator identities.

Results are point-in-time observations of the selected file. They grant no new approval and do not establish portal indexing, full DCAT/instance conformance, continuing availability, complete foreign-target currency or scientific effectiveness. Existing publication gates and reconciliation procedures remain authoritative.

## Endpoint and binding

`GET /api/jobs/:jobId/distribution/status` requires data-steward/admin access and a completed job. Omit the query to select the primary CSV; `?distributionId=<saved lowercase UUID v4>` selects an additional saved representation. Other query parameters, client-provided URLs, expected hashes and secret fields are refused. The response is not cached.

The original local evidence readers retain their existing status contract for CKAN/piveau. An optional internal projection exposes the matching original attempt ID, exact request/result byte hashes, publication revision, original upload status/HTTP outcome, original public-byte observation time and expected file digest/size. RDF also carries its retained export/evidence/Turtle selection. Readers retain their original bounded file/receipt/software checks. The new observer additionally requires a complete valid proof, the canonical configured target URL and the saved representation's matching format.

Under the source metadata lock, the observer binds the selected saved declaration, current draft revision, nonsecret target configuration and checked original proof. It releases the lock before the remote request. A single unauthenticated GET uses the existing bounded public artifact reader, refuses redirects and retries, and compares the complete body with the expected original bytes/hash. The source lock is reacquired afterward to reread the same bindings. A different binding is `changed`; a failed recheck is `unavailable`. Neither is represented as current byte equality. Changes which occur and revert entirely between the two local observations are outside this sampling guarantee.

The original `request.json`/`result.json`, operation queue, metadata, signoffs and export history are never rewritten by this read. The new current observation is returned independently; it is not substituted for the post-upload verification in the historical receipt. Runtime results are retained only when the operator downloads the JSON or separately preserves the response.

## Finite work and frontend currency

Two observers are admitted globally, at most one per job. Admission lasts until actual settlement. The overall 180-second deadline and disconnect cancellation are cooperative; existing lock acquisition, local receipt/software checks and file hashing are not hard-preempted. The public read has a 60-second timeout, CSV bodies are bounded to 64 MiB and Turtle to 16 MiB, and responses to 32 KiB. The public reader stops at excess data without claiming a complete partial-body fingerprint. Existing hosting receipt-count/read budgets remain in force; local proof checks run once before and once after an eligible remote read.

The shared `sodpub-public-distribution-observation-1` response guard checks exact fields, receipt/selection identities, state relationships and expected/current byte relationships. Its revision is SHA-256 over the entire JSON observation excluding only root `revision`, including timestamps. The browser checks the same hash and current job, account, selected representation and loaded metadata revision. Context changes cancel pending reads and remove the displayed result. The panel offers explicit cancellation and closing, does not poll automatically, and uses local JSON export without mutating retained job evidence.

Actual normal/stale/corrupt proof, missing/external/format cases, complete/different/oversized/interrupted responses, redirect/timeout/disconnect behavior, concurrent source edits, access/cancellation/browser downloads and Node/Docker/provider operation remain unexecuted acceptance obligations for the final verification window.
