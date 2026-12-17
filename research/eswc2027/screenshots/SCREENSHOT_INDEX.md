# Screenshot index

**SODPUB: Evidence-Centric Workflows for Reproducible Semantic Open Data Publishing**

The links open the original PNGs. Main-paper entries are candidates for selection. The captions describe the visible evidence and should travel with the stated scope.

The series follows the requested numbering. Figure 05 is omitted because the Graph tab has no M1 instance visualization. For the distinction between local demonstrations and frozen evidence, see the [capture report](SCREENSHOT_REPORT.md).

## [01-data-profiling.png](01-data-profiling.png)

**Intake and profiling** · Main paper · Workbench · new illustrative workflow

The browser checks the frozen K4 CSV and previews ten of its twenty records across six columns.

**Contribution**  
The displayed digest identifies the full input behind the bounded preview.

**Limitations**  
Local inspection precedes submission. The selected file is the same input used in the three new jobs. The table scrolls internally.

## [01b-column-profiles.png](01b-column-profiles.png)

**Intake and profiling** · Supplementary material · Read-only CLI selection · new illustrative workflow

Server profiling assigns a string, three integer and two decimal types to the six K4 fields.

**Contribution**  
Preparation statistics and the issue index provide machine-readable context for the preview.

**Limitations**  
The CLI selects original source names and types, initial quality metrics and the separate issue-index total. An inferred integer is not a domain interpretation of a date or identifier.

## [01c-column-value-profile.png](01c-column-value-profile.png)

**Intake and profiling** · Supplementary material · Workbench · new illustrative workflow

The M1 value profile finds surrounding whitespace in all 20 QN_3 cells and a single distinct spelling.

**Contribution**  
The mapping editor can expose lexical patterns even when a general issue index is empty.

**Limitations**  
M1 keeps the original QN_3 spelling. W1 uses a different review. No new constraint was saved.

## [02-transformation-review.png](02-transformation-review.png)

**Review method** · Main paper · Workbench · new illustrative workflow

The first K4 record illustrates three responses to whitespace removal across QN_3, FX and FM.

**Contribution**  
The reviewer can accept, reject or override a proposed value and record a reason.

**Limitations**  
Playwright entered the retained decision recipe. FM already contains the override. Leading spaces are difficult to see. The help launcher is at the right edge.

## [03-transformation-results.png](03-transformation-results.png)

**Review outcomes** · Main paper · Workbench · new illustrative workflow

The completed review distinguishes acceptance of QN_3, rejection of FX and acceptance of an unchanged FM value.

**Contribution**  
Decision labels distinguish an accepted override with no value change from a rejection.

**Limitations**  
The target field can show a rejected proposal. Use 03c to identify the resulting CSV values.

## [03b-quality-indicators.png](03b-quality-indicators.png)

**Indicator interpretation** · Supplementary material · Workbench · new illustrative workflow

The workbench separates technical, completeness, consistency and metadata indicators before and after processing.

**Contribution**  
The interface exposes the contribution of metadata to an aggregate score.

**Limitations**  
Rounded descriptive indicators have no external correctness reference. These are not empirical quality gains.

## [03c-decision-evidence.png](03c-decision-evidence.png)

**Review outcomes** · Main paper · Read-only CLI selection · new illustrative workflow

Of 85 proposals, 29 produced edits, 28 were rejected and 28 were accepted without a change.

**Contribution**  
The extraction joins three decision records to the ledger, ChangeSet and exact first-row output values.

**Limitations**  
Read-only CLI aggregation with derived counts and CSV values. The counts cover header and cell proposals. Whitespace inside quotes is significant.

## [03d-retained-report.png](03d-retained-report.png)

**Evaluation evidence** · Supplementary material · Native HTML report · retained evaluation evidence

The retained K4 HTML report records 57 accepted and 28 rejected suggestions and separates internal validation from the review ledger.

**Contribution**  
The original report documents the denominator behind the applied-change count.

**Limitations**  
The table is an excerpt. Its acceptance count includes no-ops. The internal sodpub-dcat-core-1 check differs from the official assessment.

## [04-semantic-modeling.png](04-semantic-modeling.png)

**Semantic modelling** · Main paper · Workbench · new illustrative workflow

The gust model connects a daily record to a SOSA observation and maps FX to sosa:hasSimpleResult as a decimal.

**Contribution**  
The model view links a source column, class, object relation and datatype.

**Limitations**  
The selection shows one of six assignments. The local K4 vocabulary supplies the domain-specific relation. A model node denotes a definition.

## [04b-semantic-entities.png](04b-semantic-entities.png)

**Semantic modelling** · Supplementary material · Workbench · new illustrative workflow

The RDF preview lists gust and mean observations per record and groups station references by identifier.

**Contribution**  
Nested identity rules explain how 20 records yield 41 child entities.

**Limitations**  
The child summary is a text view. The station key groups source occurrences without identifying a physical sensor.

## [04c-rdf-export-history.png](04c-rdf-export-history.png)

**Semantic export** · Supplementary material · Workbench · new illustrative workflow

The retained-export view gives the generation method, policy bounds, digest and byte length of the newly generated M1 Turtle.

**Contribution**  
The workbench ties a downloadable revision to its policy.

**Limitations**  
The interface calls this export retained within the new job. It is distinct from the evaluation archive.

## [04d-semantic-turtle.png](04d-semantic-turtle.png)

**Semantic export** · Supplementary material · Read-only CLI selection · new illustrative workflow

A Turtle excerpt connects the first K4 record to two SOSA observations with decimal results and a shared station.

**Contribution**  
The serialized triples expose object links and typed values directly.

**Limitations**  
A CLI selects lines matching the first record or the station subject from the new export. The excerpt is incomplete and carries no inferred unit.

## [04e-model-relationships.png](04e-model-relationships.png)

**Semantic modelling** · Supplementary material · Workbench · new illustrative workflow

The primary daily-record model lists three object relationships and its own literal assignments.

**Contribution**  
The overview separates model definitions from the number of generated RDF resources.

**Limitations**  
The local class and properties complement SOSA. These rows describe the schema and its retained reviews.

## [06-dcat-metadata-editor.png](06-dcat-metadata-editor.png)

**DCAT editing** · Supplementary material · Workbench · new illustrative workflow

The K4 metadata editor shows the dataset description, publishing organisation, licence URI and controlled theme.

**Contribution**  
A saved metadata revision links vocabulary choices to validation status.

**Limitations**  
The contact uses the evaluation placeholder. A relative download path is local to the package. No public deposit took place.

## [06b-distribution-review.png](06b-distribution-review.png)

**DCAT editing** · Supplementary material · Workbench · new illustrative workflow

The editor provides separate title, download URL, format and description fields for an additional distribution.

**Contribution**  
The form exposes the review action associated with a representation change.

**Limitations**  
This blank addition was opened and discarded. No extra distribution, remote URL or published description was invented.

## [07-shacl-validation-conforming.png](07-shacl-validation-conforming.png)

**Official validation** · Supplementary material · Workbench · new illustrative workflow

The saved K4 metadata produces zero violations, warnings and informational findings under the GovData profile.

**Contribution**  
The editor exposes the assessed profile, assessment time and counts.

**Limitations**  
A fresh illustrative job has a different metadata hash from H0. See 07b for the explicit conformance flag.

## [07b-shacl-validation-details.png](07b-shacl-validation-details.png)

**Official validation** · Main paper · Workbench · new illustrative workflow

The expanded validation record exposes the positive conformance flag and the hashes of the assessed revision.

**Contribution**  
The workbench links a validation outcome to committed metadata and its assessment.

**Limitations**  
The JSON panel shows only its visible portion. This is a new local assessment with the locked profile.

## [08-shacl-validation-findings.png](08-shacl-validation-findings.png)

**Official validation** · Main paper · Workbench · new illustrative workflow

A literal licence label produces one distribution licence violation and one vocabulary warning.

**Contribution**  
The workbench identifies the focus node and affected property for each result.

**Limitations**  
Separate illustrative job F. This is not H3. The locked profile supplies German messages inside the English UI.

## [08b-h3-assessment.png](08b-h3-assessment.png)

**Official validation** · Supplementary material · Read-only CLI selection · retained evaluation evidence

The retained H3 assessment reports missing description and title values and warns about deprecated owl:versionInfo.

**Contribution**  
A controlled non-conforming input isolates two cardinality failures and a deprecation warning.

**Limitations**  
A CLI selects the recorded SHACL terms and messages. The editor has no field for entering the H3 RDF perturbation directly.

## [08c-findings-status.png](08c-findings-status.png)

**Official validation** · Supplementary material · Workbench · new illustrative workflow

The editor marks the saved metadata as unapproved when the licence field contains a label instead of its URI.

**Contribution**  
The input view connects the controlled licence representation to the failed status.

**Limitations**  
Job F was prepared through the local API. Its title and identifier also differ from the positive job. No claim of a matched single-variable experiment is made.

## [09-provenance.png](09-provenance.png)

**Provenance** · Supplementary material · Workbench · new illustrative workflow

The workflow timeline links seven processing stages to example evidence paths.

**Contribution**  
The navigation points from review to the ChangeSet and from packaging to the manifest.

**Limitations**  
The timeline is a workbench view. It is neither an execution trace nor a rendering of PROV-O.

## [09b-provo-lineage.png](09b-provo-lineage.png)

**Provenance** · Supplementary material · Read-only CLI selection · retained evaluation evidence

The retained W1 Turtle associates SODPUB with a workflow activity and traces chg_000007 to the original QN_3 value.

**Contribution**  
PROV-O expresses generation and derivation while local predicates identify the rule and cell.

**Limitations**  
The CLI concatenates lines 1–26 and 71–93. This is a non-contiguous excerpt of the retained graph.

## [10-evidence-package.png](10-evidence-package.png)

**Evidence access** · Supplementary material · Workbench · new illustrative workflow

The Evidence tab provides access to an artifact index, HTML report, package download and artifact policy.

**Contribution**  
The job connects processing results to export controls.

**Limitations**  
The explorer displays “2 Artefakte” without grouped links. The API index instead reports 1,181 entries. Do not cite the badge as a file count.

## [10b-evidence-downloads.png](10b-evidence-downloads.png)

**Evidence access** · Supplementary material · Workbench · new illustrative workflow

The completed local job offers an artifact index, a report and a ZIP download.

**Contribution**  
The export actions distinguish machine-readable and human-readable evidence.

**Limitations**  
The German package button is part of the English interface. Availability of a control does not establish package currency.

## [10c-artifact-index.png](10c-artifact-index.png)

**Evidence access** · Supplementary material · Read-only CLI selection · new illustrative workflow

An excerpt of the job API index lists the CSV pair, ledger, ChangeSet, provenance, metadata and validation files.

**Contribution**  
Machine-readable paths expose evidence dependencies absent from the visible explorer.

**Limitations**  
The projection shows 14 selected entries. The index includes semantic suggestions. M1 instance RDF belongs to a separate job.

## [10d-package-checksums.png](10d-package-checksums.png)

**Evidence integrity** · Supplementary material · Read-only CLI selection · retained evaluation evidence

Selected SHA-256 entries bind the original K4 input, derived CSV, manifest, decisions, metadata and validation artifacts.

**Contribution**  
The retained package supports checking individual artifact bytes.

**Limitations**  
The CLI rehashed only the 14 displayed entries of the initial evaluation package. The screenshot ZIP has its own manifest.

## [10e-package-version.png](10e-package-version.png)

**Evidence lifecycle** · Supplementary material · Workbench · new illustrative workflow

The package panel records metadata materialization and exposes an explicit rebuild action.

**Contribution**  
The interface distinguishes subsequent working changes from the initial ZIP.

**Limitations**  
No rebuild was requested. The initial local ZIP must not be used as evidence for the later official assessment.

## [11-replay-results.png](11-replay-results.png)

**Reviewed CSV replay** · Main paper · Verbatim saved stdout · retained evaluation evidence

The retained native replay reports matching reviewed CSV bytes and reviewed-suggestion hashes.

**Contribution**  
Two independent artifact comparisons constrain the scope of the replay claim.

**Limitations**  
Verbatim recorded command output for K4 E3. The result excludes later processing, approval, publication and whole-package identity.

## [11b-semantic-replay.png](11b-semantic-replay.png)

**Semantic replay** · Supplementary material · Read-only CLI selection · retained evaluation evidence

The original and replayed M1 Turtle have identical hashes, 28,577 bytes and 222 triples.

**Contribution**  
The native result checks the generator, source bindings and graph policy alongside byte identity.

**Limitations**  
CLI selection from the retained M1 result. These bindings belong to the evaluation job, not the new export.

## [11c-shacl-replay.png](11c-shacl-replay.png)

**SHACL replay** · Supplementary material · Read-only CLI selection · retained evaluation evidence

The H3 assessment and its replay both report non-conformance with two violations and one warning.

**Contribution**  
The original and replay records identify the same profile lock and engine.

**Limitations**  
The first object is the assessment and the second is the replay. Count agreement alone cannot establish finding-level equality.

## [11d-integrity-verification.png](11d-integrity-verification.png)

**Integrity verification** · Supplementary material · Verbatim saved stdout · retained evaluation evidence

The native M1 inspection reports verified bytes in an eight-file result capsule.

**Contribution**  
The saved inspection explicitly bounds the integrity check.

**Limitations**  
Verbatim original inspection output. The capsule excludes the source data and executable environment.

## [12-openapi.png](12-openapi.png)

**Resource access** · Supplementary material · Swagger UI · new local API documentation capture

SODPUB exposes an OpenAPI 3.1 contract through Swagger UI, including portal records and dataset versions.

**Contribution**  
Machine-readable documentation is accessible alongside the local workflow.

**Limitations**  
This is a local documentation view with native dark styling and externally loaded Swagger assets. The documented server address is a default.

## [12b-workflow-endpoints.png](12b-workflow-endpoints.png)

**Resource access** · Supplementary material · Swagger UI · new local API documentation capture

Documented job operations cover upload, workflow state, suggestions and review submission.

**Contribution**  
The contract connects interactive review with API clients.

**Limitations**  
The displayed descriptions are documentation. No operation was invoked through Swagger.

## [12c-evidence-endpoints.png](12c-evidence-endpoints.png)

**Resource access** · Supplementary material · Swagger UI · new local API documentation capture

Swagger lists validation, validator execution, artifact index and report operations.

**Contribution**  
Evidence retrieval and validation are explicit parts of the job API.

**Limitations**  
The endpoint list is not proof that each validator ran.

## [12d-openapi-paths.png](12d-openapi-paths.png)

**Resource access** · Supplementary material · Read-only CLI selection · new local API documentation capture

A projection of the served OpenAPI document exposes workflow, metadata and evidence operation identifiers.

**Contribution**  
The interface can be inspected without relying on the Swagger renderer.

**Limitations**  
The CLI selects 13 operations across 12 paths and omits schemas, access conditions and most endpoints.

## [13-workbench-overview.png](13-workbench-overview.png)

**Resource overview** · Supplementary material · Workbench · new illustrative workflow

The workbench identifies the active K4 dataset and marks upload, analysis, review and initial packaging as complete.

**Contribution**  
The overview situates the CSV evidence package within a longer publication process.

**Limitations**  
Completion applies to the initial CSV job. Later approvals and publication remain separate. Some native controls retain German labels.

## [13b-steward-navigation.png](13b-steward-navigation.png)

**Resource overview** · Supplementary material · Workbench · new illustrative workflow

The steward view identifies approval as the next task and distinguishes completed checks from open publication.

**Contribution**  
The guided path exposes the transition from review to release preparation.

**Limitations**  
The dashboard reflects local prerequisites and descriptive indicators. No approval was issued.

## [13c-publishing-workflow.png](13c-publishing-workflow.png)

**Workflow orchestration** · Main paper · Workbench · new illustrative workflow

The publication workflow separates semantic preparation, role approvals, evidence packaging and portal readiness.

**Contribution**  
The seven-stage view distinguishes completed processing from unmet publication prerequisites.

**Limitations**  
The changes to saved metadata made the initial package outdated. Portal preparation and approval are still open.

## [13d-workbench-areas.png](13d-workbench-areas.png)

**Resource overview** · Supplementary material · Workbench · new illustrative workflow

The steward workbench offers entry points for metadata, semantic modelling and publication targets.

**Contribution**  
The navigation shows how a completed job can be extended.

**Limitations**  
The available links make no claim about portal configuration or reachability.

## [14-graph-policy.png](14-graph-policy.png)

**Graph policy** · Main paper · Workbench · new illustrative workflow

The M1 preview reports one connected component, 61 entities and 60 distinct object statements under the selected policy.

**Contribution**  
All 20 primary resources have outgoing references and meet the three-target bound.

**Limitations**  
Connectivity ignores direction. Passing the chosen structural constraints does not establish domain completeness.

## [14b-graph-policy-strict.png](14b-graph-policy-strict.png)

**Graph policy** · Main paper · Workbench · new illustrative workflow

Reducing the outgoing-target limit from three to two blocks the preview for all 20 primary records.

**Contribution**  
A stricter constraint changes export eligibility without changing the model.

**Limitations**  
This is a blocked preview. No second export was requested. The list is limited to 20 examples.
