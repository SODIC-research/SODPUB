# Original CSV change comparison before a new job

Status: **Unreleased implementation, 5 November 2026. New comparison, source-reader, browser, CLI, resource and Node/Docker behavior remains unverified.** Compilation and raw source/specification inspection do not establish functional acceptance. Tests remain scheduled for 23–30 November.

## Connected workflow

The separate [predecessor-declaration workflow](dataset-version-links.md) now retains deliberate relationships between completed jobs after normal processing. It rechecks original sources and chosen history heads and preserves the then-selected ancestor chain. Comparison/upload acceptance never creates a declaration automatically, and neither operation transfers an existing portal record or approval.

After comparison and normal creation/processing of a new job, separate [authoring templates](authoring-templates.md) can deliberately reuse selected metadata or curated column input. They perform fresh target-context checks and require renewed normal review/save. This is explicit draft authoring, not automatic model/approval transfer or a server-confirmed version lineage.

Select an earlier job in the existing searchable dataset list, choose an incoming CSV and expand **Compare a new CSV with an earlier original** in the upload area. The earlier job must have finished preparation (`awaiting_review` or `completed`). This optional action reads its original upload from the API and compares the incoming file locally in a disposable browser worker. It creates no job and contacts no portal.

Both inputs are **original uploads**. The comparison does not silently substitute the earlier improved CSV, RDF, current metadata or a downloaded portal resource. The earlier source is a point observation, not an assertion that the job's historical preparation or outputs have been independently revalidated. Existing workflow and publication approval remain separate.

The first analysis shows complete bounded row counts, original column labels/positions, added or missing labels, moved common labels, duplicate/unnamed labels and exact empty-string counts. Optionally select one to four ordered column pairs as a composite row key, then compare again. Every key endpoint retains its exact original index and label. Different labels may be deliberately paired; no automatic rename or identifier choice is inferred.

## Exact textual method

Values remain strings: `00123`, `123`, whitespace and an empty string remain distinct. UTF-8/BOM handling, four supported delimiters, automatic delimiter sampling and structural options use the shared CSV policies. No datatype conversion, trimming, case folding or Unicode normalization is performed. Both files are completely parsed within the finite bounds; an exceeded limit produces no complete comparison report.

Common columns require a **nonempty label occurring exactly once on each side**, with exact label equality. Common columns are ordered by the baseline position. Unnamed labels are excluded. A label present on both sides but repeated on either side is ambiguous; a label absent on the other side is reported only on its own side, including its repeated occurrences. Positions do not establish a correspondence. Renamed columns remain separate unless the user explicitly selects them as key components; they still do not become common value-comparison columns.

Without keys, compare the multiset of exact JSON-encoded string tuples projected onto the common columns. Row order is ignored and multiplicity is preserved. Counts describe matching tuple occurrences and occurrences found on only one side. They do not identify particular entities, establish changed rows or assess values in omitted columns. With no common columns these counts are unavailable (`null`), not zero.

With keys, form an ordered JSON tuple of the selected string components. A row is missing a key when any component is the exact empty string. Duplicate counts are additional occurrences beyond the first nonempty complete key. If either side has empty or duplicate keys, all added/removed/changed/unchanged key-based counts are unavailable; no arbitrary first occurrence is used as a match. Complete unique keys on both sides permit counts of new/missing keys and exact equal/changed projected tuples for corresponding keys. Per-column changes count only the common value-comparison columns. A changed key is missing on one side and new on the other; changed omitted columns remain outside this method.

Shared report guards independently derive the exact label classification, check column partitions, key diagnostics and row/count equations. The report revision is SHA-256 of its versioned JSON content excluding its observation timestamp, its own revision and the nested source observation timestamp. Source descriptor content excludes its timestamp and own revision. Other source proofs and original source revision remain bound. Hash equality does not authenticate an author or prove semantic correctness.

## Original-source API boundary

Steward/admin access is required for the two read-only endpoints:

```text
GET /api/jobs/:jobId/comparison-source
GET /api/jobs/:jobId/comparison-source/csv?revision=<source-revision>
```

The reader uses fixed job paths, canonical-directory/file checks, the existing metadata lock, complete original CSV hashing and before/after manifest/dialect proofs. The prepared dialect must agree with the manifest. The descriptor binds job ID, observed title/file name/status and complete original CSV, manifest and dialect byte/hash proofs. A changed expected revision refuses the CSV download. The source reader does not parse the CSV or assess outputs, approval or logical dataset identity.

The CSV response carries exact length, schema/job/revision/SHA-256 headers and exposes them to the frontend. The browser checks these headers, complete bytes and hash before transferring the buffer to its worker. The worker rechecks original bytes and descriptor, hashes the actual incoming file and applies the shared comparison method. The main UI validates complete report shape, selected source/key/option binding and report content hash. Missing, changed, limited, unauthorized, unavailable and timed-out inputs remain visibly unconfirmed; there is no old-source fallback or automatic retry.

Two reader reservations are shared by these endpoints in one API process. Each remains held until both computation and the HTTP response settle, including client disconnects. Reads have an abort deadline; a whole-transfer deadline destroys a lingering response. This is cooperative local admission, not a distributed concurrency protocol.

## Browser lifetime and upload handoff

The request belongs to the actual selected `File`, delimiter option, baseline job and API/account/credential/role context. Changing those inputs, changing key choices, clearing or unmounting aborts the earlier operation. Dedicated workers are terminated on result, failure, timeout or abort. Upload cannot start while comparison is running.

One earlier report may remain in page memory after a file/job/key change or later failed read, within the same access context. It is explicitly historical. Only a successful report matching the current complete selection supplies an optional incoming byte proof to upload preparation. If an intake-preview proof also exists, both must agree; the upload client rereads the actual incoming bytes before retaining a new request or sending a POST. Ordinary server validation and version-1 fixed-ID upload semantics remain authoritative.

After the existing checked upload observation reports acceptance, the page may annotate the retained comparison with the observed job/request/revision identity only when incoming bytes and selected delimiter agree. This is **browser-observed byte-equal admission**, not a server-retained dataset lineage or a grant to reuse models/decisions/approvals. Unknown upload outcomes retain their existing explicit reconciliation behavior. No comparison record is automatically written into job evidence or browser storage.

**Save comparison privately** explicitly downloads `sodpub-csv-change-local-copy-1`: the report, selected incoming file metadata and optional observed admission. Portable fields are whitelisted; internal access-context keys/headers are excluded. The copy contains names, source IDs, key choices, aggregate counts and hashes, but no CSV row values. It does not preserve either original CSV or executable software. Preserve those separately under the appropriate private-data policy.

## Read-only Node reproduction

Use the current trusted compiled tool with both actual original files and the externally selected report revision:

```powershell
node packages/core/dist/csvChangeCli.js replay --report ./private-comparison.json --revision <report-sha256> --baseline-csv ./earlier-original.csv --candidate-csv ./incoming-original.csv
```

The CLI accepts the raw report or its private-copy wrapper, checks report content and input hashes, then recomputes the original delimiter/key selection through the same method with the native parser adapter. It rechecks actual input files and the current trusted software inventory after computation. Output includes matched/different revisions, original input proofs, recomputed counts and current software/runtime evidence. Exit codes are 0 for matching content, 2 for different recomputed content and 1 for refusal/error. Redirect the JSON to a new private file if required; the command itself changes no inputs or API state.

Reproduction executes current trusted code. It does not execute preserved old software, authenticate the report author, contact the original API, revalidate a live source descriptor, assess a wrapper's upload association, restore data, apply CSV changes or publish. Preserve the complete original software/dependency/environment evidence separately. The Node timeout is cooperative between bounded stages; unlike the browser worker it does not forcibly interrupt a synchronous parser stage.

## Finite boundaries

| Boundary | Implemented limit |
|---|---|
| Each original CSV | 64 MiB |
| Each complete source | 200,000 data records; 2,000 columns |
| Header | 1,024 UTF-16 units per label; 64 KiB encoded complete header |
| Logical record | csv-parse 2 MiB record budget, including automatic delimiter sampling |
| Retained canonical comparison text | 64 MiB total reserved string bytes across both sides |
| Selected keys | One to four ordered column pairs, without repeated positions |
| Source manifest / dialect | 4 MiB / 64 KiB |
| Source descriptor / report / private copy | 64 KiB / 2 MiB / 8 MiB |
| API read / whole transfer | 120 / 180 seconds; two admitted readers |
| Browser comparison worker | 180 seconds; hook deadline 360 seconds across source read and comparison |
| Node reproduction | 300-second cooperative deadline |

Source buffers, decoded strings, parser buffers, JavaScript object/Map overhead and serialization require additional memory. These are finite method budgets, not a measured total-memory or performance guarantee. Browser/Node parity, maximum inputs, cancellation/release behavior, API roles and failure/recovery paths remain unexecuted. Wider-than-bound processing, automatic cross-version model/approval transfer and independently verified logical dataset lineage remain open work. This comparison is operational evidence, not a survey ranking or empirical effectiveness result.

See the [implementation record](../research/csv-change-implementation-2026-11-05.md), [intake inspection](csv-intake-inspection.md), [source-bound upload](bound-job-uploads.md) and [schema policy artifacts](schema-intelligence-layer.md).
