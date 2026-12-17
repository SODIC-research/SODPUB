# Reuse retained ontology input

Unreleased source implementation, **12 November 2026**. This extends the existing metadata/mapping/modeling input reuse to original ontology sources in the same installation. Functional, API and browser verification remains deferred to the final verification window; compilation is separate from runtime acceptance.

## Load, inspect and explicitly import in the target job

In a completed target job, open **Additional ontology inspection**, then **Reuse ontology input**. Select either a retained source job in this installation or a private JSON snapshot. The paginated job selector starts with completed jobs. Select a source job, including the current job, and then one available original import. The panel shows the source label, interpretation mode and base IRI. The selected input additionally shows its original-record SHA-256 and complete retained Turtle.

**Apply this input to the form** replaces the current Turtle, source name, base IRI and interpretation mode in the target form. It clears the previous preview and confirmation. This explicit action does not save or approve anything. Create the ordinary ontology preview, inspect it and confirm the target import with the current reviewing person. Existing import identity, duplicate handling, retention and package-refresh rules apply. Existing model assignments remain separately reviewed.

Only original single-source imports participate. Valid [source bundles](ontology-bundles.md) are counted separately and excluded from single-input reuse. To use their constituent sources in another job, load and retain the originals separately, then explicitly construct and review a new bundle there. An unavailable record is counted instead of silently replaced. No external ontology or `owl:imports` URL is fetched.

The optional **private JSON snapshot** contains the authoring projection, including the complete Turtle and internal source identifiers. Its filename includes a hash of those downloaded JSON bytes. It can be loaded through the same reuse panel, including on another installation. It is neither the original retained record nor a signed provenance/approval chain. Preserve the installation data and original records when full historical provenance is needed.

## Portable JSON input

Choose **Load private ontology snapshot** and select the downloaded UTF-8 JSON file, at most 2 MiB. The panel reads the complete bounded file locally, checks the exact supported projection shape, normalized HTTP(S) base and current interpretation mode, recomputes the Turtle SHA-256, and derives the import ID using the current interpretation method version. It displays the observed file SHA-256, filename, source identifiers and full Turtle before explicit adoption. The original file remains unchanged. Ordinary Turtle files still use the separate regular Turtle field.

The file's source-job ID and original-record hash are **origin labels**. The JSON projection does not contain the original record bytes needed to independently verify that record hash. It carries no authenticated original actor, historical approval or source-installation ownership. No source-job/installation lookup is made from the embedded identifiers. Applying a valid file only stages current target inputs; it does not retain or approve them. A fresh target preview must reproduce the expected import ID before the normal target confirmation/save flow. Deliberately changing the base or mode clears the origin association and requires a new preview.

Only the current supported projection and interpretation versions are admitted. A mismatched content hash, import identity, unsupported/extra field or oversized/invalid UTF-8 JSON is refused rather than silently reinterpreted. To author different ontology input, use the regular Turtle field and choose its base/mode explicitly. A local file hash identifies the observed file bytes; without an independently retained expected hash it is not an authenticity claim. Cancellation and job/account scope changes prevent late file-read completion from applying inputs.

## Read-only API

- `GET /api/jobs/:jobId/ontologies/sources`: complete compact original-source selection, including original record/content hashes, source name, normalized base IRI and mode; unavailable records and excluded bundles have separate counts.
- `GET /api/jobs/:jobId/ontologies/:importId/input?recordSha256=<exact observed hash>`: bounded Turtle/base/mode authoring projection for one exact retained original record.

Both require the current Data Steward or Administrator role, a completed source job and `Cache-Control: no-store`. Job IDs are lowercase UUID v4 values; import IDs and record pins are lowercase SHA-256 values. The list accepts no query parameters; the input requires exactly one record pin and refuses unknown/repeated parameters. There is no mutation, audit decision, automatic retry or remote portal operation on these paths. See the generated [OpenAPI contract](../api/openapi.json).

The list reader holds the existing per-job metadata lock and projects the existing import listing without exposing its actor/timestamp or inspections. A selected-input read holds that lock, rejects unsafe/nonregular record files, bounds the original bytes, matches their exact SHA-256, reinspects the original input to reproduce its import identity, and rereads the record before returning. Filesystem administrators and writers outside the API locking boundary remain outside this consistency guarantee. A record pin identifies observed bytes; it does not authenticate a vocabulary author.

The browser bounds JSON reads, checks response/source pins and uses the same shape/base/content/import-identity checks for API and local-file inputs before staging. Cancellation, a 30-second read deadline and job/account scope changes release pending reads without applying their results. The picker joins the existing dirty/busy guards; reading the source prevents concurrent target import, local file replacement or bundle editing. Closing the picker cancels its pending read.

## Bounds and scope

At most 20 retained imports per job, including bundles; complete compact list JSON at most 128 KiB; original record at most 2 MiB; original Turtle at most 256 KiB; selected projection JSON and local JSON input each at most 2 MiB. Complete oversized results are refused. Existing ontology graph, interpretation and inspection bounds remain authoritative. The normal target preview/import request keeps its existing deadline and confirmation behavior.

Loading copies authoring input only. Original actors, timestamps, model acceptances, ontology approvals and bundle provenance are not transferred. Reusing the same source bytes/base/mode produces the ordinary content-derived import identity; a new target retention still follows the existing explicit import flow. This feature does not establish scientific effectiveness or complete runtime/browser acceptance.
