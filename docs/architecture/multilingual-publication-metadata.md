# Multilingual publication metadata

Implemented in the Unreleased source after finalized 1.145.0. This connects reviewed dataset text variants to metadata storage, DCAT materialization, editor recovery and portal projections. Functional, browser and recovery tests are deferred; the [implementation record](../research/multilingual-metadata-implementation-2026-10-23.md) distinguishes compilation from verification.

## Editing and review

Complete the normal primary title/description/keywords in **Publication metadata and official DCAT validation**. Open **Metadata language variants** to assign an optional language tag to those primary texts and manually add up to twelve other language variants. Each variant has a language, optional title/description and newline-separated keywords. Provide at least one text per variant; partial translations are allowed. The primary required fields remain required.

The form offers example tags including `de`, `en`, `de-DE` and `zh-Hant`. It never derives a language from the UI locale, translates text or fetches an external service. Changing a language or translation marks metadata unsaved, clears the reviewed checkbox and uses the existing shared navigation/publication guards. Save with an actor, rationale and current draft revision, then explicitly run official validation and renew the relevant signoffs. Rebuild the evidence ZIP before sharing changed evidence.

The API advertises `metadataLanguagePolicy.methodVersion: "sodpub-metadata-languages-1"`. The editor blocks language-bearing saves if that policy is absent or incompatible. It also checks that the save response identifies the expected job/revision and returns exactly the normalized language options before clearing unfinished inputs. An unconfirmed response preserves the inputs and explains that the write may have happened; no automatic retry is performed. Export the current inputs as JSON before inspecting/reloading an uncertain server state.

## Stored input and API

The existing metadata update endpoint accepts two optional fields:

```json
{
  "metadataLanguage": "de",
  "translations": [
    {
      "language": "en",
      "title": "Municipal offices",
      "description": "Contact information for municipal offices.",
      "keywords": ["municipal offices", "contacts"]
    }
  ]
}
```

This is a language-field fragment; an actual update also requires `actor` and `rationale` and should provide the current `draftRevision`. Omitted language fields preserve saved values. `metadataLanguage: null` or `""` clears the primary tag; `translations: []` explicitly clears additional variants. Empty optional fields are omitted from the retained normalized extension. The existing draft schema remains compatible with older drafts that have neither field.

Language tags are canonicalized using the runtime's `Intl` locale support and stored in lowercase. This policy accepts language/script/region/variant tags supported by that runtime, excludes extensions/private-use tags and does not assert that every possible BCP 47 tag is supported or independently registry-verified. Duplicate canonical tags, including a collision with the primary tag, are refused. Different explicit tags such as `de` and `de-DE` remain distinct.

Title and description spelling is preserved. Translated keywords are trimmed and deduplicated in original order; a keyword cannot contain CR/LF so the newline-based editor can represent it without splitting a saved keyword. Invalid types, unknown translation fields, whitespace-only texts, empty variants and oversized inputs are refused before metadata/evidence writes. Every save retains the ordinary before/after change record and invalidates the ordinary metadata/package bindings.

## RDF and publication

The primary language applies to dataset `dcterms:title`, `dcterms:description` and `dcat:keyword` literals. Additional variants add corresponding language-tagged literals. With no language options, the RDF generator retains its prior untagged behavior and statement order. Translation variants are ordered by canonical language tag for deterministic materialization. Other identity, license, distribution and contact fields are unchanged by the language policy.

Language-tagged literals pair text with a language tag as defined by [RDF 1.1 Concepts, section 3.3](https://www.w3.org/TR/rdf11-concepts/#section-Graph-Literal). The language of metadata text is separate from the language of a dataset/distribution described by [`dcterms:language` in DCAT](https://www.w3.org/TR/vocab-dcat-3/#Property:resource_language). This feature does not infer or emit that dataset-content language statement.

Both DCAT graphs are materialized through the same existing path. Official assessments capture and hash the full draft and RDF; current validation and role approvals must therefore cover the new variants. Completeness observations identify the applied language policy and languages but do not score translation quality or require translation completeness.

- **piveau:** the existing explicit transfer sends the complete current DCAT-AP.de Turtle, including language-tagged dataset texts. No extra translation endpoint is used. Its existing bounded remote comparison already preserves literal languages for title/description; its other coverage and response limits remain unchanged and do not establish complete keyword equivalence.
- **CKAN:** `title`, `notes` and main tags still use the primary texts. The connector writes `sodpub_metadata_language` and JSON `sodpub_metadata_translations` extras, and the two RDF resource uploads retain all language variants. Both extra keys are always included, using `""` / `"[]"` when cleared so prior portal values can be replaced. This adds two managed extras to previously generated payloads. Portal-specific multilingual widgets/plugins are not assumed; their live display still needs maintainer verification.

No portal request is made by editing, saving, materializing or reading the projection. Existing explicit preflight revisions, publication gates and queued transfer/reconciliation remain authoritative. Historical portal receipts and ZIPs are not rewritten.

## Draft recovery and bounds

Tab-local recovery, explicit server checkpoints and exact-job JSON resumption carry an optional raw `languageTexts` form alongside the existing metadata fields. This structural format preserves incomplete/invalid language selections without approving them. Restoration resets review and requires fresh validation. A legacy checkpoint without the extension preserves the current saved language data; explicit empty language inputs clear it only through a normal metadata save. Older clients that reject unknown checkpoint properties cannot silently discard the extension.

| Bound | Limit |
|---|---|
| Additional language variants | 12 |
| Tag length | 63 JavaScript string characters |
| Translated title / description | 1,000 / 20,000 characters |
| Translated keywords | 50 per variant, 200 characters each, no CR/LF |
| Normalized language options | 64 KiB UTF-8 JSON in total |

Oversized accepted inputs are never shortened automatically. Existing endpoint, checkpoint, history, profile and remote-comparison limits remain independent. The separate browser-only Local catalog draft remains separate from the reviewed job metadata workflow. Broader multilingual publishers/contacts/coverage, automatic translation and independent linguistic/portal evaluation remain open.

Character bounds use JavaScript string length; the aggregate byte bound measures UTF-8 JSON. Raw checkpoint input may exceed the publication-language byte bound while remaining within the independent checkpoint limit, so unfinished text can be rescued before it is corrected.
