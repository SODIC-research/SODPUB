# Portable RDF collections across anchor datasets

**Later Unreleased extension:** a separate [retained collection lifecycle](retained-rdf-collections.md) now keeps exact ZIPs and curator receipts in an installation library, with request reconciliation and explicit complete-attempt finalization. Its shared selector also accepts two to eight revisions from a single anchor for retention; direct cross-dataset download still requires at least two anchors and remains read-only as described below.

Unreleased extension after finalized source version 1.145.0. Collections can now preserve **two to eight retained composition revisions from at least two distinct anchor jobs**. This connects the [per-anchor historical collections](rdf-revision-collections.md) to a cross-dataset selection, checked download and offline inspection. Each selected member remains an unchanged [individual composition package](composed-rdf-bundles.md).

An anchor is the job under which a composition was originally retained. It differs from that composition's selected source datasets: two anchors may preserve overlapping or identical source graphs with different receipts. Packaging them together does not merge graphs, deduplicate statements, produce a chronological diff or approve publication.

## Workbench workflow

Open **Inspect RDF package locally / RDF-Paket lokal prüfen** in the sidebar, then expand **RDF collection across datasets / RDF-Sammlung über mehrere Datensätze** below the local file inspector. The server-selection section is separate from local file inspection; opening the inspector alone does not scan histories or upload files.

1. Add two to eight completed anchor jobs from the workbench's loaded dataset list. This is an explicit selection, not a separately proven complete installation index. Changing the selected jobs, their availability, API or credentials invalidates previously displayed histories and selections.
2. Read their retained composition histories. A shared checked reader validates the requested job and bounded history response. Up to three reads run concurrently, with 30 seconds per request and a 90-second overall deadline. Each existing history is limited to twenty retained entries and 256 KiB.
3. Choose two to eight verified revisions in total, across at least two anchors. Failed/unread histories remain unknown. Damaged entries and incomplete attempts remain visible and cannot be selected as verified packages. A stopped read can leave some histories available; only explicitly selected verified entries enter the collection.
4. Confirm the exact selection, then download. The request carries the original anchor, revision and receipt hash for every member. Server derivation rechecks every selected retained snapshot and recreates its individual package. A stale pin, missing/damaged member or size overflow refuses the complete response.
5. Before saving, the browser checks content type, version, declared/bounded bytes, ZIP and manifest SHA-256 and every nested package in a Web Worker. It compares every anchor/revision/receipt tuple to the confirmed selection. Confirmation clears before sending; failures are not retried automatically.

Busy state participates in ordinary workbench navigation protection. Cancelling aborts browser reads/inspection and clears confirmation; a started server calculation may finish but creates no retained collection. HTTP 401/403 clears earlier histories and selection. Closing/unmounting or changing scope prevents late responses from repopulating another scope. Pure historical selections are not domain edits or server checkpoints.

## Format, identity and limits

The separate format `sodpub-rdf-multi-anchor-collection-1` preserves compatibility with `sodpub-rdf-collection-1`. Both use the existing stored ZIP profile: fixed paths/order/date, checked CRC32, no compression, encryption, arbitrary extraction paths, comments, data descriptors or ZIP64.

```text
manifest.json
README.txt
compositions/001.zip
...
compositions/008.zip  # only selected members exist
```

The canonical manifest contains sorted distinct `jobIds` and members ordered by anchor UUID, then revision. Every member binds its fixed path, anchor `jobId`, revision, original receipt SHA-256, complete package SHA-256 and byte length. Duplicate anchor/revision pairs, one-anchor selections, unknown fields and noncanonical/inconsistent manifests are refused. Original producer/time/rationale and source selections remain inside each independently checked original package.

| Bound | Limit |
|---|---|
| Anchor jobs | 2–8 |
| Total selected revisions | 2–8, not eight per anchor |
| Complete outer ZIP | 32 MiB |
| Individual package | Existing 18 MiB limit |
| Canonical manifest | 128 KiB |
| Browser download / worker deadline | 180 / 120 seconds |

No source CSV, ontology/profile/environment preservation, signature or independent authenticity attestation is added. Internal consistency does not establish origin. Compare an independently retained expected collection hash when available. Original historical identity records are not replaced by the current downloading account.

## API and offline tools

```text
POST /api/composed-rdf/collection
{
  "entries": [
    { "jobId": "<first anchor UUID>", "revision": "<revision SHA-256>", "receiptSha256": "<receipt SHA-256>" },
    { "jobId": "<second anchor UUID>", "revision": "<revision SHA-256>", "receiptSha256": "<receipt SHA-256>" }
  ],
  "confirmed": true
}
```

Steward/admin authorization applies. Personal middleware supplies verified transport identity without rewriting historical producers. Query fields and unknown body fields are refused. Responses use `Cache-Control: no-store`, `Vary: Authorization`, exact length, collection/manifest hashes, the explicit `X-SODPUB-Collection-Version` and historical source-status headers. See the generated [OpenAPI contract](../api/openapi.json).

Derivation creates no collection directory, queue record, domain decision, publication or audit decision. Each member is checked under its existing individual anchor read lock. The byte copies are independently pinned historical snapshots, not one cross-job transaction or a current-source assessment. Unsupported concurrent manual filesystem replacement and distributed mutation are not made safe by the container.

The existing local inspector's collection checkbox and existing CLI automatically inspect either explicitly versioned format, without extraction, upload or source requests:

```powershell
node packages/core/dist/rdfCollectionCli.js .\multi-anchor.zip
node packages/core/dist/rdfCollectionCli.js .\multi-anchor.zip --collection-sha256 <independent-hash>
```

Core callers use `createRdfMultiAnchorCollection` and `inspectPortableRdfCollection`. The original `createRdfCollection` and `inspectRdfCollection` keep their single-anchor contract. Their unchanged package contents and the finalized 1.145.0 source archive are preserved. No dependency or npm script was added.

Retained collection lifecycle is implemented separately as linked above. Signatures, full source/environment preservation, remote collection transfer and larger scopes remain open. The actual empirical study remains deferred. See the [dated verification of this derivation workflow](../research/multi-anchor-collections-verification-2026-10-22.md).
