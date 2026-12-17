# Additional reviewed dataset representations

Unreleased source implementation, **29 October 2026**. Functional/API/browser/provider/retention verification is deferred to **23–30 November**. Compilation and static file/schema observations do not establish actual publication or normative conformance.

This connects the publication metadata editor, reviewed materialization/approval workflow and CKAN/piveau publishers to **up to five additional externally hosted representations of the same dataset**. The primary CSV remains its existing distribution. An operator can additionally describe a published instance RDF representation, JSON-LD, N-Quads or another supported format. This does not generate those external files, upload them or establish their equivalence, availability or exact bytes.

The [W3C DCAT distribution model](https://www.w3.org/TR/vocab-dcat-3/#Class:Distribution) describes representations associated with a dataset. SODPUB requires an explicit human assertion that the added representations concern this same dataset and share its reviewed dataset license. Different datasets or separately licensed resources need their own metadata; the tool does not infer their relationship from a URL or file extension.

## Review and publication workflow

1. Prepare and host the additional representation through the actual chosen provider. Retain its source/export/profile evidence separately. This editor supplies no new hosting service.
2. In publication metadata, add an entry with title, absolute public download URL, selected format and optional description. The editor allocates an immutable lowercase UUID v4. Keep that ID when changing an existing representation's title, URL or format; another ID declares another representation.
3. Confirm the complete metadata and save with actor/rationale and the loaded draft revision. Edits clear the browser review choice. The existing draft hash makes older official assessments/signoffs stale; explicitly materialize, run the existing official assessment and renew required signoffs before publication.
4. Reload the chosen publisher's preview. CKAN shows six existing fixed file uploads separately from the additional URL records. piveau shows the extra declarations and transfers the complete materialized DCAT graph. Confirm the existing retained publication request only after reviewing both.
5. Inspect publication history, operations and current portal state separately. A transfer receipt is not proof of external file availability or byte equality.

Removing a row is a local metadata change. CKAN's existing **no remote resource deletion** policy remains: older URL resources are not silently deleted. Its current-state observation reports earlier nonempty SODPUB URL markers that are no longer selected, allowing deliberate maintainer cleanup. piveau receives the current complete metadata representation through its ordinary dataset update. Neither connector deletes or modifies the externally hosted file itself.

## Versioned field and editor recovery

The draft has an optional `additionalDistributions` array. Omission in an update preserves the current saved array; `[]` explicitly clears it. New initial drafts can omit the field. Each entry has exactly:

| Field | Meaning / bound |
|---|---|
| `id` | Stable lowercase UUID v4, unique within this dataset |
| `title` | Required nonempty title, at most 200 UTF-16 units; control characters refused |
| `description` | Optional text, at most 1,000 units |
| `url` | Absolute canonical HTTP(S), at most 2,000 units, no credentials, query or fragment |
| `format` | One explicitly selected supported format code |

URLs are normalized, must be unique and must differ from a canonical public primary CSV URL. The entries are sorted by stable ID and normalized JSON is bounded to **64 KiB**. No format is inferred from the URL. Source declarations are retained in the normal metadata change log, generated RDF, connector artifacts and refreshed evidence package. Extra titles/descriptions remain plain literals; existing dataset-language variants keep their separate scope.

The API exposes `metadataDistributionPolicy.methodVersion = sodpub-metadata-distributions-1`. Updating a draft with existing or requested nonempty additional representations requires `metadataDistributionsVersion` with that exact value **and the exact current `draftRevision`**, including their removal. The current client checks advertised support and round-trips the complete normalized array before acknowledging a save. An unaware older client cannot approve metadata/license edits on such a draft through this update path, and stale full-list replacements cannot silently overwrite a newer draft.

The existing tab-local, server-owned and portable metadata drafts preserve this optional array, including unfinished URL/title/format input. Structural recovery bounds do not approve the entries. Restoring an older copy without the extension preserves the current saved representations rather than silently clearing them; every restore requires fresh review. Existing source/account/job/revision boundaries and storage quotas continue to apply.

## Formats and RDF materialization

| File-type code | Media type |
|---|---|
| `CSV` | `text/csv` |
| `JSON` | `application/json` |
| `RDF_TURTLE` | `text/turtle` |
| `JSON_LD` | `application/ld+json` |
| `RDF_N_QUADS` | `application/n-quads` |
| `GEOJSON` | `application/geo+json` |

These codes occur in the retained official file-type vocabulary `infra/shacl/eu-vocabularies-2026-09-17/vocab-9.rdf`, pinned by the existing profile lock. Their presence is source evidence, not an executed conformance test. Materialization emits a distinct named `dcat:Distribution` for each ID, linked from the dataset, with title, optional description, access/download URL, IANA media-type IRI, EU file-type IRI and the dataset's declared license. It does not add triples to an instance RDF export, infer byte size/checksums or claim public access.

The existing SODPUB metadata shapes allow multiple distributions; the locked official assessment remains the publication gate. Full profile/provider acceptance must still be exercised in the final window.

## Connector behavior and evidence

CKAN metadata projection adds `sodpub_additional_distributions` and a separate `linkResources` array. Its preview is **`sodpub-ckan-preview-3`**; the projected evidence artifacts use version 3 while the legacy bare action-payload factory retains its original version-2 contract. The preview revision binds the additional records and complete metadata/signoff hashes. Execution still reconstructs its inputs from the current reviewed draft and fixed file paths; saved payload files never become execution instructions.

The publisher uses the existing [CKAN resource create/patch actions](https://docs.ckan.org/en/2.11/api/index.html#ckan.logic.action.create.resource_create) with JSON URL metadata, not multipart uploads, for the extra records. `sodpub_distribution_id` provides the stable owned association inside the already checked job/organization package. Duplicate markers/IDs, conflicts with file-upload ownership or an existing upload-type resource refuse the binding before the first remote write. Completed steps retain both remote resource ID and distribution ID. Existing partial-failure inspection, retained queue, no automatic replay and current-preview requirements still apply. `resourcesUploaded` remains the six file transfers; `resourcesLinked` counts URL registrations separately.

The CKAN readback becomes **`sodpub-ckan-observation-2`**. In addition to its fixed file resource checks and owned metadata fields, it compares up to five expected URL records by title, description, format, MIME type and URL. Missing/ambiguous/invalid/different links remain distinct; missing local source yields no invented link comparison. Nonselected earlier nonempty link markers are counted without deletion. This comparison does not probe those URLs or establish file contents. The existing optional public CSV byte check retains its original origin/credential/no-redirect scope.

piveau preview becomes **`sodpub-piveau-preview-2`**. It checks each declared extra distribution's dataset edge, original node ID, access/download URLs, file type and media type against the materialized local graph before publication. The existing semantic portal comparison already retains each distribution's property associations and can compare the expanded graph independently of rewritten distribution node identifiers. Actual piveau ingestion/indexing/UI behavior remains unverified.

Both preflights preserve format-specific managed-hosting evidence. A managed dataset.csv URL requires the existing CSV byte proof and CSV format. The separate [retained Turtle hosting workflow](public-rdf-distribution.md) uses instances.ttl and original export/evidence/file pins, current source/model and destination/declaration checks, and RDF_TURTLE format. Its public-byte proof is historical and does not recheck foreign-target currency during source-only portal preflight. Other formats require their actual external host. Editing or local preview triggers no storage/portal request.

## Deferred evidence and remaining scope

The [synthetic request](../../examples/metadata/additional-distributions.json) is authored documentation data, not an executed fixture or an observed external publication. The [implementation record](../research/additional-distributions-implementation-2026-10-29.md) separates compilation/static observations from behavior.

Final-window verification must cover exact normalization/duplicate/format bounds, old/new client acknowledgement, incomplete draft recovery without loss, official graph materialization and renewed approvals, publisher revision drift, explicit linked resource creation/update, duplicate/conflicting remote ownership, partial/lost responses, old records without automatic deletion, readback/source-unavailable/privacy states, piveau graph association/canonical comparison, managed-hosting restrictions and full Node/Docker/browser operation. Automatic instance-RDF hosting, external file capture/availability/hash proof, per-distribution licenses/translations and a separately designed remote withdrawal workflow remain open.
