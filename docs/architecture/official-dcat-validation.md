# Locked GovData DCAT-AP.de 3.0 validation

Status: an executable assessment using the official `v30_de_spec` SHACL files, available through the CLI and the [publication metadata editor/API](metadata-publication-workflow.md). The automatic CSV pipeline and Expert Quality tab retain `sodpub-dcat-core-1`. The official assessment runs explicitly when saved metadata are materialized/validated and controls metadata approval; a core-profile run does not imply it has run.

## Source and coverage

The source lock is [dcat-ap-de-3.0.lock.json](../../infra/shacl/dcat-ap-de-3.0.lock.json). It records the GovData revision `cb9b73a6ff9e4bdf8605ba84d5336da7086ea844` and the DCAT-AP base revision `7600adb91abd4d724625de3325f856806065da73` selected by GovData's configuration. All five shape files, the imports declaration, all 16 directly declared vocabulary resources and four source/notice files have exact byte hashes. The engine is `rdf-validate-shacl` 0.6.5; RDF/XML parsing uses `rdfxml-streaming-parser` 3.3.0.

The runner executes all constraints in these locked files, including German publisher/license/contact/period constraints, cardinalities, controlled-vocabulary checks and deprecation findings. It adds an expected-dataset existence/type guard so an empty or wrongly identified package cannot pass vacuously. The current effective graph has 3,089 shape statements; imported data context has 31,552 statements. Counts describe this snapshot, not a research quality measure.

Vocabulary files are loaded into the data graph as trusted context. Their own `owl:imports` statements remain data: no recursive import, remote dereferencing, general OWL entailment or runtime network access occurs. The EU vocabulary files refer to an EUVOC ontology URI that returned HTTP 404 during preparation; that ontology is not silently substituted. Consequently this runner does not claim an identical ontology/import environment to the hosted ITB validator. The explicit profile/import policy is retained in every result.

The upstream 3.0 shapes are under development. Passing them establishes satisfaction of this locked SHACL snapshot and engine configuration; it does not prove every normative requirement, semantic correctness, live URL availability or acceptance by GovData. Strict `conforms` includes Warning/Info findings; separate counts retain their severities. The current code does not add the separate DCAT-AP.de 2.0 conventions profile to a 3.0 assessment.

## Setup, execution and replay

```bash
npm ci
npm run build
npm run profile:fetch
npm run test:dcat-profile
npm run validate:dcat-ap-de -- /path/to/sodpub-output data/shacl-profiles/dcat-ap-de-3.0 /path/to/new-assessment
npm run validate:dcat-ap-de -- --replay /path/to/new-assessment
```

Only `profile:fetch` uses the network. It checks existing bytes and fetches missing files using the lock. Eight EU vocabulary endpoints can reorder RDF/XML statements without changing their graph. For these ground graphs, the recorded `sorted-ground-ntriples-v1` normalization removes duplicate triples and sorts N-Triples statements before hashing; it refuses blank nodes or named graphs. The lock retains the captured original hash as well as the normalized storage hash. Other files are preserved byte-for-byte. Changed RDF statements or other changed source bytes cause a failure. A profile update must be reviewed as a new snapshot, not accepted silently. The cache path can be passed as its first argument. Integration tests accept `SODPUB_DCAT_PROFILE_CACHE` for a non-default cache.

The EU version IRIs do not supply complete standalone concept graphs at those addresses. Preserve the downloaded cache/assessment or release artifact: if a live vocabulary changes, a fresh download intentionally fails against this historical lock. A successful clean-cache download was verified locally; permanent upstream availability is not promised.

For the CLI, the assessment directory must be new and outside the original evidence package. It contains exact input, official assets/notices, lockfile, effective shapes, Turtle report and `assessment.json`, without replacing the original package's report or hashes. API materialization stores new snapshots inside the mutable job package and marks its ZIP stale. Replay checks engine, lock, assets, input and report/shape hashes, reruns rules and compares conformance and severity counts. Hashes are not signatures. Preserve the source revision and dependency lockfile: future code with another profile lock intentionally refuses the old snapshot.

Exit codes: 0 = strict conformance; 1 = completed assessment with findings; 2 = missing asset, changed hash, unsupported input or execution error. Missing assets never fall back to a smaller profile or a positive result. An interrupted assessment without its final JSON marker is incomplete.

## Export corrections and remaining steward input

Generated distributions include `dcat:accessURL`, an IANA media-type IRI and the EU CSV file-type IRI. A supplied license is also attached to the distribution. Theme identifiers use the canonical HTTP namespace; HTTPS aliases identify different resources. No data license is inferred from the software license. Absent licenses remain violations; retained free-text license tokens can fail IRI requirements. The publication editor now supplies structured contact channels and temporal dates. Older name-only contacts and period labels need additional input before those constraints pass.

The external assets remain in the ignored `data/` cache and assessment snapshots. Upstream copyright/license headers and the GovData repository LICENSE/README are retained unchanged. They are third-party material, not relicensed under SODPUB's local or proposed public software license. A source release contains the retrieval code and hash lock; the release workflow retains the exact validation cache as a separate artifact for reproduction.

Primary sources: [GovData validation repository](https://github.com/GovDataOfficial/DCAT-AP.de-SHACL-Validation), [locked validator configuration](https://github.com/GovDataOfficial/DCAT-AP.de-SHACL-Validation/blob/cb9b73a6ff9e4bdf8605ba84d5336da7086ea844/validator/resources/config.properties), [DCAT-AP.de specification](https://www.dcat-ap.de/def/dcatde/3.0/spec/), [SHACL engine](https://github.com/zazuko/rdf-validate-shacl).
