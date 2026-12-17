# Portable RDF revision collections

**Later Unreleased extension:** a separate [retained collection lifecycle](retained-rdf-collections.md) now preserves exact ZIPs and curator receipts independently of original job directories. This page's derivation action and portable format remain unchanged.

Implemented under **Unreleased**, after the final local 1.145.0 archive. This extends [retained compositions](composed-rdf-retention.md) and their [individual portable packages](composed-rdf-bundles.md). A collection preserves **two to eight distinct historical revisions of one anchor job**. Each revision can contain a different selected dataset scope or graph policy.

The later [multi-anchor collection workflow](rdf-multi-anchor-collections.md) now preserves selected revisions across two to eight anchor jobs in a separate compatible format. The single-anchor contract documented here remains unchanged; the shared offline inspector and CLI accept both formats.

## Workbench workflow

1. Load retained revisions in the multi-dataset RDF composition workbench. Only entries that passed the existing complete historical file check are offered for collection selection. Damaged and incomplete entries stay visible in ordinary history.
2. Select two to eight revisions and explicitly confirm the historical selection. Download requests carry each exact revision and its original receipt SHA-256. Reloading history or changing job/account/credentials invalidates the selection and confirmation.
3. Download the checked revision collection. The server rereads every selected historical snapshot and recreates its existing deterministic individual package without changing the original bytes or producer evidence. A missing, replaced, damaged or oversized member prevents the entire collection response.
4. Before saving, the browser checks response length, collection/manifest SHA-256 and every complete individual package in a Web Worker. It compares all member revision/receipt pins against the exact selected history entries. Successful download clears confirmation; no mutation or failed request is automatically retried.
5. Open the existing local RDF package inspector and choose **Inspect a collection of multiple RDF revisions**. The file is checked locally without upload or source server access. An optional independently retained ZIP SHA-256 compares the entire collection; an individual receipt hash is not a collection hash. Reports show every original revision, producer, source selection and local-closure policy and can be saved as JSON.

A collection is a set of historical alternatives. It **does not merge graphs**, deduplicate overlapping statements, infer a chronological change history or approve any revision for publication. Revision hash order is deterministic content order, not time order. Each nested individual ZIP remains independently inspectable with the existing package inspector and CLI.

## Format and bounds

The format version is `sodpub-rdf-collection-1`. The outer ZIP uses the same checked stored profile as individual packages: fixed known paths/order/date, CRC32, no compression, encryption, comments, data descriptors, ZIP64 or arbitrary extraction paths.

```text
manifest.json
README.txt
compositions/001.zip
compositions/002.zip
...
compositions/008.zip     # only selected members are present
```

The canonical manifest binds the anchor, sorted unique revisions, original receipt hashes, exact individual package hashes and byte lengths. The fixed README explains historical and origin limitations. Each member is an unchanged five-file `sodpub-composed-rdf-bundle-1` package, preserving its N-Quads, observation and original receipt.

| Bound | Limit |
| --- | --- |
| Distinct revisions of one anchor | 2–8 |
| Complete outer ZIP | 32 MiB |
| One member package | Existing 18 MiB limit |
| Canonical collection manifest | 128 KiB |
| Network and worker wait | Existing bounded browser waits; cancellation does not terminate server computation |

The complete selection is refused rather than truncated. Collection inspection first validates the bounded exact outer layout and inventory, then checks every nested package using the existing single-package verifier with its manifest pins. It never extracts a declared path, trusts compressed expansion sizes, fetches sources or executes package contents. Source CSV files, ontology/profile/environment preservation, digital signatures and independent authenticity attestation remain outside the format.

An outer SHA-256 detects changes relative to an independently retained expected value. Self-consistent internal hashes alone do not establish origin. Valid technical inspection does not independently verify RDF semantics or current source validity.

## API and offline CLI

```text
POST /api/jobs/:jobId/composed-rdf/collection
{
  "entries": [
    { "revision": "<historical revision SHA-256>", "receiptSha256": "<original receipt SHA-256>" },
    { "revision": "<another historical revision SHA-256>", "receiptSha256": "<original receipt SHA-256>" }
  ],
  "confirmed": true
}
```

Steward/admin authorization, `Cache-Control: no-store` and `Vary: Authorization` apply. Unknown fields, missing confirmation, duplicate revisions, invalid hashes and out-of-bounds selections are refused. Personal authentication supplies and validates transport identity; it does not replace original historical producers. The response is `application/zip` with exact length, collection/manifest SHA-256 and explicit historical source-status headers. See [OpenAPI](../api/openapi.json).

This read-only derivation creates no retained collection directory, queue record, approval, audit decision or portal transfer. Each immutable-by-application member is receipt-pinned and verified under its existing anchor read lock. Reads do not claim an operating-system transaction against unsupported manual filesystem replacement. The completed collection preserves the checked byte copies, even when current sources later change.

After building core, inspect a downloaded collection without a server:

```powershell
node packages/core/dist/rdfCollectionCli.js .\revisions.zip
node packages/core/dist/rdfCollectionCli.js .\revisions.zip --collection-sha256 <independently-retained-hash>
```

The CLI reads one bounded regular file without extraction or network access. It reports full technical results as JSON. Exit codes are 0 for successful inspection, 1 for unreadable/invalid files or mismatching pins, and 2 for usage errors. No new npm command or dependency is required.

## Verification and remaining scope

Targeted core and functional API checks cover deterministic assembly, exact unchanged member bytes, per-member pins, original producers, duplicate/mixed-anchor refusal, malformed/tampered files, authorization, stale receipt rejection, CLI comparison and historical downloads after current sources change. Corrupting one retained selected snapshot blocks the whole collection. Browser verification covers explicit history selection/confirmation, worker-checked download, local collection inspection without upload and failed independent checksum comparison.

The full core/repository suite passed 1,295 tests. Final targeted core checks passed all eleven composition/dependency/collection cases, fifteen functional API/workbench checks passed and all four production-build Chromium scenarios passed. The full build, all workspace type checks, OpenAPI and byte-identical legacy package round trip also passed. See the [dated verification record](../research/rdf-composition-expansion-verification-2026-10-21.md).

Multi-anchor collection discovery/download and retained collection lifecycle are implemented separately as linked above. Signatures, full source/environment preservation, collection portal policy/transfer and load testing at all size ceilings remain separate extensions. The actual empirical study remains deferred.
