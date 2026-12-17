# Portable historical RDF composition packages

**Later Unreleased extension:** [retained RDF collections](retained-rdf-collections.md) preserve collections of these unchanged packages in a separate installation library. Its curator receipts, fixed-ID reconciliation and explicit complete-attempt finalization leave individual package formats unchanged.

**Current extension (Unreleased):** [Closed local RDF composition](closed-rdf-composition.md) expands explicit selections to twelve datasets and adds optional enforced local target inclusion. Earlier verification notes below describe the original increment.

[Portable revision collections](rdf-revision-collections.md) now preserve two to eight already retained revisions of one anchor, including their unchanged individual packages. This is separate from graph merging, current-source validation and publication approval.

[Multi-anchor collections](rdf-multi-anchor-collections.md) additionally preserve two to eight original packages across at least two anchor jobs. Individual packages and producer receipts stay unchanged and independently inspectable.

Implemented under **Unreleased**, with functional verification deferred. This extends [retained composition snapshots](composed-rdf-retention.md) and [queued retention](queued-composed-rdf.md). It packages one already retained composition, containing two to twelve explicitly selected dataset graphs. It does not select more jobs or combine multiple retained revisions.

## User workflow

1. Retain an exact reviewed composition through the workbench queue and inspect its history or completed operation.
2. Choose **Download and inspect RDF package**. The API verifies all retained files against the selected receipt and derives a ZIP in memory. The browser bounds and hashes the response, then checks its contents in a dedicated Web Worker before offering the download.
3. Keep the original ZIP and, where available, an independently recorded receipt or ZIP SHA-256. Package contents include row values, original producer/rationale and historical source evidence.
4. Open **Inspect RDF package locally** in the application header. Select the ZIP, optionally enter independently retained SHA-256 values, and start inspection. No selected job is necessary. The file is not uploaded; the inspector does not request source jobs, ontologies or portals. The application must already be loaded and any configured application authentication still applies; this is not an offline application installation feature.
5. Read the historical producer, selected jobs, revision, exact file hashes and optional comparison results. Save the inspection report as JSON if needed. The report neither imports jobs nor changes server records, decisions or approvals. Cancellation terminates the worker; selected file and optional checksum inputs remain available for another explicit attempt.

The existing separate N-Quads, observation and receipt downloads remain available. Historical HTTP reads still require the anchor job root and its retained snapshot; the downloaded ZIP can subsequently be inspected without that server or its data directory.

## Fixed package contract

The manifest version is `sodpub-composed-rdf-bundle-1`, format `zip-stored-1`. Exactly these five paths appear, in this order, in both ZIP directories:

| Path | Content | Maximum |
| --- | --- | --- |
| `manifest.json` | Canonical manifest, anchor/revision/receipt hash, exact four-payload inventory and limitations | 128 KiB |
| `data/instances.nq` | Original complete retained N-Quads, including source-owned named graphs | 16 MiB |
| `metadata/observation.json` | Original canonical composition preview | 256 KiB |
| `provenance/receipt.json` | Original canonical provenance receipt, preserving producer/time/rationale | 512 KiB |
| `README.txt` | Fixed format guidance and interpretation limits | 8 KiB |

Every file is nonempty. The complete ZIP is bounded to **18 MiB**. Manifest payload lengths sum exactly; each payload has its fixed MIME type, length and lowercase SHA-256. The manifest does not hash itself. The separate inspection report includes all five file hashes plus manifest and complete ZIP hashes. Receipt bytes are the original receipt download, **not** the server's storage envelope; no ZIP bytes, new receipt or additional revision are stored on the server.

Canonical JSON uses the existing shared serializer: object keys sorted recursively, arrays retain their order, UTF-8 compact JSON without an appended newline. Observation bytes must equal the serialized original embedded preview. The preview revision is recomputed from the existing composition revision input. The N-Quads and observation bytes must match the original receipt's complete lengths and hashes. Existing receipt/preview structural guards and historical semantic limitations apply unchanged.

The ZIP codec implements a deliberately narrow subset of the [PKWARE ZIP specification](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT): little-endian local headers, central directory and final end record; method 0 (stored), UTF-8 flag, version fields 20, fixed DOS date 1980-01-01 and time 00:00:00. There are no extensions, encryption, descriptors, comments, disk splitting, attributes or ZIP64. Paths, order and offsets are fixed/contiguous, local and central metadata agree, and CRC32 is checked for each file. Extra, hidden, overlapping or trailing data is refused. No filesystem extraction or declared-size decompression is performed. Ordinary ZIP tools can read the intended profile; interoperability has not yet been exercised. Repacking a package with another ZIP layout is intentionally unsupported by the inspector.

The builder derives repeatable bytes from unchanged original files and this format's fixed manifest/README/ZIP profile; no current time or current actor is introduced. Behavioral determinism and Node/browser agreement still require the deferred verification below. Changing this fixed profile or README requires deliberate format compatibility handling.

## API

```text
GET /api/jobs/:jobId/composed-rdf/exports/:revision/bundle?receiptSha256=<original receipt SHA-256>
```

The same steward/admin authorization and historical pin requirements as individual downloads apply. Responses are `application/zip`, with `Cache-Control: no-store`, `Vary: Authorization`, exact content length and attachment filename. Exposed headers are:

- `X-SODPUB-Composition-Revision`: original composition revision.
- `X-SODPUB-Composition-SHA256`: exact complete ZIP SHA-256.
- `X-SODPUB-Composition-Receipt-SHA256`: original canonical receipt SHA-256.
- `X-SODPUB-Composition-Source-Status: historical-not-revalidated`.
- `X-SODPUB-Composition-Bundle-Version: sodpub-composed-rdf-bundle-1`.
- `Content-Length` and `Content-Disposition`.

The API reads/checks the original three snapshot files under the existing anchor read lock. It then builds and inspects a private in-memory package from those checked bytes, without current source/target validation or new retained writes. Missing, changed or damaged snapshots are refused. Package-limit errors map to 413; a failed derived format/integrity contract is unavailable, never a substitute partial download. The operation journal, audit, working dataset ZIP, archive versions and portal inputs are unaffected.

Before saving, the browser checks response type, bounded exact length, version, revision, receipt and source-status headers and complete ZIP SHA-256. Worker inspection is pinned to all those identifiers; its retained entry must exactly match the selected history/operation entry. Account/job scope is checked again before saving. Response wait is bounded to 180 seconds, worker inspection to 120 seconds within that wait; context teardown aborts pending fetch/inspection. Download cancellation does not claim to terminate API computation.

The local inspector runs the same shared pure core inspection in a separately bundled worker, using the [Vite 6 module-worker mechanism](https://v6.vite.dev/guide/features#web-workers). It reports only fixed error codes, with bilingual explanations. It neither renders imported HTML nor displays the N-Quads, source cells or rationale by default. Files and results remain component memory; there is no inspector upload, checkpoint, automatic persistence or background portal action. The downloaded report retains producer/job metadata and is also historical evidence.

See the generated [OpenAPI specification](../api/openapi.json), including `ComposedRdfBundleManifest` and `ComposedRdfBundleInspection`. No queue kind, draft kind, RDF generator, composition revision or retained receipt version is changed.

## Offline CLI

After the core has been compiled, inspect a previously downloaded package from the repository root:

```sh
node packages/core/dist/composedRdfBundleCli.js /path/to/composition.zip
node packages/core/dist/composedRdfBundleCli.js /path/to/composition.zip --receipt-sha256 <independently-recorded-hash> --bundle-sha256 <independently-recorded-zip-hash>
```

Angle-bracket values are placeholders to replace; optional pins are lowercase 64-character SHA-256 values. Either option may be supplied independently. No running API, Docker service, source directory or network access is needed. The command is also described in the existing CLI catalog; no new npm shortcut is introduced.

The CLI reads one regular file without writing/extracting anything. It checks size before allocating a bounded read buffer, refuses a symlink, observes open-file identity/size and refuses size or modification-time changes during the read. It writes the `sodpub-composed-rdf-bundle-inspection-1` JSON report to stdout on success (exit 0). Malformed arguments/pins return usage on stderr (exit 2); file/inspection failures return a fixed JSON error code on stderr (exit 1). File paths and untrusted contents are not included in error output. These checks do not establish an operating-system snapshot against an adversarial writer; keep the original package in controlled storage when stronger preservation is required.

## Interpretation and remaining work

Successful inspection establishes the implemented checks of internal layout, CRC32, SHA-256, canonical JSON and historical receipt/revision bindings. Optional externally supplied receipt/ZIP pins are compared explicitly; omission is reported as `not-provided`. The report does **not** reparse RDF, recompute source models, rerun standards validation, establish current source validity or grant approval. An authenticated identity recorded in the original receipt remains a historical claim, not an independently verified signature. An attacker able to replace every file and checksum can construct internally consistent claims; internal hashes alone are not origin attestation.

Multi-anchor collections and their retained lifecycle are now implemented separately as linked above. Remaining larger extensions include scopes beyond twelve jobs, complete source/ontology/profile/environment preservation, signed attestations, external backup/restore and explicit portal policy/transfer for compositions. Existing single-dataset CKAN/piveau publication does not automatically receive these packages. The empirical study remains deferred separately.

Compilation/static checks are recorded in the [implementation record](../research/composed-rdf-bundles-implementation-2026-10-21.md). Deferred verification includes ZIP interoperability and repeatable bytes, independent CRC/SHA vectors, Node/browser agreement, malformed/truncated/extra/overlapping/ZIP64/encrypted/compressed entries, tampered canonical JSON and receipt/revision/pins, exact size boundaries, network truncation/header changes, cancellation/timeout/context transitions and CLI file races/exit behavior. No such behavioral checks were run during implementation.


[Recursive local dataset dependency planning](composed-rdf-dependencies.md) is now implemented separately, with functional verification deferred. It proposes complete bounded job scopes from accepted primary/child target histories and requires explicit application plus a new RDF preview. Planning alone does not enforce lasting closure, generate RDF or add approval. The separate [Unreleased closed-composition rule](closed-rdf-composition.md) now enforces complete local target inclusion at preview/download/retention execution for up to twelve explicit jobs.
