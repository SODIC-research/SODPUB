# Retained RDF collections

**Later Unreleased extension:** [offline API data snapshots](api-data-snapshots.md) now preserve the entire selected local data directory, including this library, and restore it only into a new directory with exact pre-start verification. Automatic offsite transfer, collection-only import, signatures and complete external source/environment preservation remain separate work.

Unreleased extension after finalized source version **1.145.0**. A collection can now retain its exact portable ZIP and a separate curator receipt outside the original job directories. This connects the existing [single-anchor collections](rdf-revision-collections.md), [multi-anchor collections](rdf-multi-anchor-collections.md), original composition receipts and offline inspector to one shared installation library. The finalized release archive and both portable formats remain unchanged.

## Workbench

Open **Inspect RDF package locally / RDF-Paket lokal prüfen**, then **RDF collection across datasets / RDF-Sammlung über mehrere Datensätze**. Add one to eight completed anchors, load selected histories and choose two to eight verified revisions in total. Expand **Retain the current selection / Aktuelle Auswahl dauerhaft aufbewahren**:

1. Check a retention preview of the exact selection. It binds canonical member references, ZIP/manifest hashes, byte count, format and historical semantics.
2. Supply a collection name, responsible person and rationale, then confirm and retain. Personal mode supplies the authenticated actor; local/shared mode preserves an explicitly asserted name.
3. The browser saves a fixed UUID and exact request in account/API-scoped tab storage **before sending**. A storage failure prevents submission. A lost response, timeout or cancellation keeps that request. Reloading never resubmits it.
4. Use **Look up attempt without writing / Speicherversuch nur nachlesen** to compare the existing receipt against that exact request. The request can also be exported as JSON. Forgetting it removes only the local copy and requires confirmation; a server record or partial attempt remains.
5. Open the separate **Retained RDF collections / Aufbewahrte RDF-Sammlungen** section for a manually refreshed complete library. It works even when no jobs are loaded. Check a selected receipt before downloading; the browser verifies response pins, exact bytes, ZIP/manifest hashes and all nested packages in the existing Web Worker. Save the retention receipt separately as JSON.

Form changes and active requests participate in workbench navigation/closing guards. Credential/API changes invalidate server observations. Access denial clears prior observations; failed reads preserve their distinction from an empty history. Cancelling stops browser work, but a submitted server action may still finish. Tab storage is neither a server queue nor a backup and does not promise survival after closing the browser tab. Download the request JSON when that evidence is needed elsewhere.

The same selector and API retain two to eight distinct revisions of a **single** anchor using the existing single-anchor format, or a selection across multiple anchors using the existing multi-anchor format. Direct cross-dataset download remains restricted to at least two anchors; the older per-job single-anchor download remains available separately. No implicit conversion of an individual package or graph union occurs.

## Store, identity and exact reuse

```text
<API data directory>/.rdf-collections/
  <collection UUID>/
    collection.zip
    receipt.json
  .partial-<collection UUID>/  # an unfinished attempt, if present
```

The ZIP is the exact checked portable collection. Its inner packages keep original producer, time, rationale and model/source observations. `receipt.json` is canonical JSON with three fields: `schemaVersion: sodpub-rdf-collection-store-1`, `receiptSha256` and `receipt`. The checksum hashes the canonical **receipt object**, excluding its envelope. The receipt contains collection ID, creation time, title, curator identity/rationale, exact intent hash, preview and `application-append-only` semantics. The exported detail JSON uses the public `sodpub-rdf-collection-detail-1` wrapper around the same receipt/hash; it is not the on-disk envelope.

Selection is sorted by anchor UUID, then revision, with distinct anchor/revision pairs. The intent hash binds the complete confirmed request, authentication mode and personal principal ID. It deliberately excludes transient login time and credential ID. An identical same-ID request returns the original receipt without changing its producer/time or emitting another retention event. A different title, selection, rationale, actor, principal or authentication mode conflicts. Reuse is resolved **before consulting source jobs**, so a known exact request can be reconciled after the original anchors disappear. Different explicit UUIDs can preserve identical ZIP bytes under separate curator receipts; there is no automatic content deduplication.

The library is shared by authorized stewards/admins of this installation. Personal identity binds the curator and exact intent; it does not create a private collection namespace or change the original member producers. Local/shared authentication retains asserted-name semantics.

## Commit, interruption and audit

Historical member copies are checked under their existing anchor read locks. Final store operations use one in-process metadata lock on the resolved library directory. After rechecking ID/quota, a new attempt is created exclusively. Files are written exclusively and flushed, then the entire receipt, ZIP and nested packages are reread and verified before renaming the attempt to its final UUID directory. The final record is reread before success is returned. New application writes never overwrite, repair, evict or automatically replay a partial attempt.

Every history/detail/download read checks stored receipt hashes, exact intent binding, ZIP hashes/manifests and every nested package. A damaged committed record is reported as damaged; history does not silently omit it. Partial attempts are listed separately. Unknown namespace entries or conflicting final/partial IDs refuse the library observation. Files/directories must be regular and bounded; symbolic links and changed read identities are refused. These checks do not provide distributed fencing or protection against a privileged concurrent manual filesystem writer.

Attempt inspection reports `absent`, `retained`, `partial-complete`, `partial-incomplete` or `damaged`. Only a completely verified existing partial supplies pins for explicit finalization. A steward provides the exact receipt and request hashes, their own actor/rationale and fresh confirmation. Finalization rereads and renames only that complete existing attempt, preserving its original receipt. Missing or damaged files are never reconstructed. A repeated exact finalization of the committed record returns reuse. There is no startup repair or automatic promotion.

`rdf_collection.retained` and `rdf_collection.finalized` are separate global audit events carrying collection/member references, original producer and acting curator. They do not invent a job owner for a cross-dataset record. Audit retention follows the file commit: a failure returns `auditRecorded: false` and does not undo the collection or authorize another creation. Exact reuse reports `auditRecorded: null`. Collection, audit and HTTP response are separate outcomes.

This is a bounded direct HTTP action covered by existing API ownership and request draining. It adds **no eighth post-processing queue kind**. A lost response is reconciled by reading the fixed collection ID. Filesystem flush and rename checks are not a guarantee against every power-loss/filesystem failure; the verified partial-recovery scenarios are explicitly scoped in the [verification record](../research/rdf-collection-retention-verification-2026-10-23.md).

## API and limits

All endpoints require steward/admin authorization, use `Cache-Control: no-store` and `Vary: Authorization`, and reject unsupported query/body fields. See the generated [OpenAPI specification](../api/openapi.json).

| Method and path | Action |
|---|---|
| `POST /api/rdf-collections/preview` | Read-only preview of `{entries}` |
| `POST /api/rdf-collections` | Retain `{collectionId, entries, previewRevision, title, actor, rationale, confirmed: true}` |
| `GET /api/rdf-collections` | Complete bounded checked history |
| `GET /api/rdf-collections/:collectionId` | Checked detail; read-only request reconciliation |
| `GET /api/rdf-collections/:collectionId/attempt` | Inspect an existing attempt |
| `POST /api/rdf-collections/:collectionId/finalize` | Finalize with `{receiptSha256, requestSha256, actor, rationale, confirmed: true}` |
| `GET /api/rdf-collections/:collectionId/download?receiptSha256=...` | Exact pinned ZIP |
| `GET /api/rdf-collections/:collectionId/receipt?receiptSha256=...` | Pinned original receipt object |

Each member is `{jobId, revision, receiptSha256}`. UUIDv4 request IDs and lowercase SHA-256 pins follow the existing contracts. Downloads expose exact length, collection ID, portable format, ZIP/manifest/retention-receipt hashes and `historical-not-revalidated` source status. Missing records, conflicts, invalid inputs, limits and unreadable stores remain separate outcomes; failures never return a partial ZIP.

| Bound | Limit |
|---|---|
| Members | 2–8 total, from 1–8 distinct anchors |
| Complete ZIP | 32 MiB; existing nested-package limits also apply |
| Library entries | 20 final and partial attempts combined |
| Stored receipt envelope | 64 KiB |
| Complete history response | 256 KiB |
| Name / actor / rationale | 200 / 200 / 2,000 characters |
| Browser action / worker deadline | 180 / 120 seconds |

The library refuses new entries at its quota instead of deleting old evidence. Twenty maximum-size ZIPs alone can occupy 640 MiB. A damaged or incomplete entry still consumes a slot. Whole-directory backup/restore is now implemented separately as linked above. Purge, quota expansion, automatic offsite backup, collection-only import, signatures, complete external source/ontology/profile/environment preservation, remote collection transfer and larger scopes remain separate work. The portable ZIP does not embed the newer curator receipt; export and preserve both when that outer provenance is required.

Historical integrity establishes consistency of retained bytes. It grants no current-source validation, semantic equivalence between revisions, dataset approval, publication permission or empirical effectiveness claim. The actual study remains deferred.
