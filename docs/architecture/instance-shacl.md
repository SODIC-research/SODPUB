# Local SHACL profiles for retained instance RDF

Unreleased implementation, **29 October 2026**. This connects the reviewed modeling/export workflow to an explicit, separately retained graph assessment. Functional, API, browser, worker-limit and Docker verification is deferred to **23–30 November 2026**. Compiler success does not establish any of those behaviors.

SODPUB's existing SHACL assessments concern generated publication metadata. This additional workbench panel assesses the exact bytes of a selected **already retained instance RDF export** against a locally supplied Turtle shapes graph. It does not regenerate that export or treat an old assessment as a current model, publication or portal approval. The [W3C SHACL Recommendation](https://www.w3.org/TR/shacl/) defines the distinction between data graphs, shapes graphs, targets and validation reports; this implementation deliberately admits a bounded local subset.

## Explicit workflow

1. Complete CSV review and the reviewed instance model, then explicitly retain an instance RDF export through the existing export panel.
2. In the new instance SHACL panel, choose **Add a local profile**. Select a UTF-8 Turtle file, enter its HTTP(S) base and inspect it. Enter a name and actor and confirm saving. No remote vocabulary is retrieved.
3. Load the profile/export/attempt inventory. Choose one exact profile record and one retained export revision. The request pins the complete profile record, original export evidence and both original Turtle hashes, with a new fixed attempt UUID, actor, rationale and explicit confirmation.
4. Inspect the recorded outcome. View bounded findings and download the exact checked original inputs, original evidence, software observation, structured summary and RDF report. These downloads require the selected receipt hash and the browser checks complete response bytes, length and SHA-256.
5. To repeat a completed assessment, explicitly request a **new** attempt using its original receipt pin. Replay uses captured original input copies and current software, preserving the original attempt. It does not require the current sibling profile/export to remain present.

The bilingual panel participates in the existing modeling activity and unsaved-work guards. Job/API/account changes abort outstanding browser reads and discard their late results. An aborted request or lost response is not proof that the server did nothing. Inspect the fixed attempt before deliberately starting another one; there is no automatic retry. The same retained ID reconciles only the same original intent and does not rerun computation.

## Outcomes and scope

| Outcome | Interpretation |
|---|---|
| `conforming` | The engine reports conformance for the captured inputs, its main result cap was not reached and at least one declared focus node occurs in the data. This is confined to the selected local profile. |
| `violations` | The engine reports findings for those inputs. Severity, focus, path, value, source shape, component and messages are available in the bounded preview and retained report. |
| `result-limit` | The main engine reached its 200-result cap. The report is retained as incomplete; no positive data conclusion follows. |
| `no-data-focus` | No declared focus node occurs as a subject or object in the chosen data. The engine's own `conforms` value is retained separately, but an empty data assessment is not displayed as a positive finding. |
| failed / started / damaged | A confirmed failure, an original start without confirmed completion, or evidence that cannot be checked. A historical `started` record is not a current process-liveness observation. |

Coverage counts active target shapes, declared shape/focus pairs, distinct focus nodes and focus nodes present in the data. They do **not** measure executed constraint iterations, meaningful domain coverage or scientific effectiveness. A profile aimed at unrelated properties can still be vacuously satisfied on its chosen targets. Choosing an appropriate profile remains an explicit human responsibility. Warnings and information remain engine results; no independent normative severity reinterpretation is added.

`complete` means the main engine's result cap was not reached. It is not an assertion of complete normative checking, shapes-graph well-formedness, full ontology consistency or compatibility with another validator. Metadata checks, reviewed modeling constraints, current source/target revalidation, publication signoffs and portal acceptance remain distinct.

## Admitted local profiles and computation

The existing locked `rdf-validate-shacl` **0.6.5** engine is reused. Its installed implementation and types, rather than the changing [upstream repository](https://github.com/zazuko/rdf-validate-shacl), determine the called API. No dependency is added or upgraded.

- Admit ordinary default-graph Turtle triples, standard node/property shapes and standard explicit targets. Selected annotations, lists, core constraint parameters and property paths are accepted. Lists have at most 128 members; shape-reference and property-path nesting is bounded to 16 links.
- Cardinality/length parameters require safe nonnegative `xsd:integer` values. Numeric boundary/order parameters admit integer/decimal syntax only. This is not an independent arbitrary-precision numeric semantics claim. Named kind/severity parameters and text/boolean forms are checked before retention.
- Reject external imports, custom components/targets, SPARQL, JavaScript, recursive shape dependencies, RDF-star and named graphs. Unknown profile predicates are refused rather than silently accepted as supported constraints. The allowlist and structural inspection do not implement the complete SHACL meta-shapes specification.
- The data input is the existing generated **named-resource instance graph**, not arbitrary uploaded RDF. Subjects must be named nodes and objects named nodes or literals. This workflow does not introduce blank data resources, RDF closure triples or a merged cross-job/composition graph.

| Bound | Value |
|---|---|
| Profiles / assessment attempts per job | 20 / 20; unknown entries block further admission |
| Original shapes | 128 KiB, 4,000 parsed statements, 128 shape nodes |
| Data | 16 MiB, 100,000 parsed statements |
| Computation | One active worker per API process; 20 seconds; 256 MiB old-generation heap, 64 MiB young generation and 8 MiB stack |
| Declared target pairs / main engine results | 200,000 / 200 |
| Structured finding preview | First 20 results, at most four 500-unit messages each; term preview fields bounded to 2,000 units plus truncation marker |
| RDF report / effective shapes / structured result | 2 MiB / 1 MiB / 1 MiB |
| Entire completed attempt | 26 MiB; individual original evidence/software records have separate bounds |

The Node computation worker has an empty supplied environment, no graph-import callback, no custom registry and no job-file write responsibility. Heap limits are V8 resource settings, not an OS memory sandbox or a hard limit on total process RSS. Deadline/cancellation termination addresses **only this computation worker**. Success or failure waits for its actual exit; the API, data owner and normal development processes are never force-killed by this feature. The request holds the existing job metadata lock until settlement, so it can delay same-job editing. No new distributed worker/queue/recovery protocol is claimed.

A simultaneous assessment for another job can be retained as failed when the single computation slot is occupied. It is not silently queued or retried. Browser cancellation stops the browser request; it does not assert server cancellation or undo a retained attempt.

## Retained evidence and replay

Profiles live at `metadata/instance-shacl/profiles/<profileId>.json`. The ID hashes method version, exact original Turtle hash and normalized base. Metadata and cached inspections are rechecked on reading. Profile import and assessment mark the evidence package stale; explicitly refresh the existing package after inspecting the result.

Each attempt has `metadata/instance-shacl/assessments/<attemptId>/state.json`, followed by immutable input/output files:

| File | Content |
|---|---|
| `request.json` | Original intent, actor/rationale, start time, source pins and optional replay predecessor |
| `data.ttl`, `shapes.ttl` | Exact original data and shapes bytes |
| `profile-record.json`, `export-evidence.json` | Complete selected original profile and retained export evidence |
| `software.json` | Existing API/compiled-core/package-lock/license inventory and API runtime observation |
| `summary.json` | Engine version, actual worker runtime, input/effective-shapes hashes, outcome, coverage and finding preview |
| `effective-shapes.ttl`, `report.ttl` | Parsed supplied shapes and engine report with one shared run-local blank-node renaming; sorted N-Triples, also valid Turtle |

The source copies are written before computation. A failed copy or ambiguous state replacement can leave an incomplete attempt; no automatic deletion or false success is supplied. Completed/failed reads check all listed file lengths/hashes, reject unknown extra files and verify request/source/software identities. Completed attempts require every expected artifact. This checks unsigned local integrity, not authenticated authorship or protection against an administrator rewriting the whole directory.

Replay compares structured summaries, exact report bytes and observed software identity **separately**. Run-local blank-node naming is not RDF canonicalization; report-byte differences need not mean semantically different findings. `software.json` observes current API/core code and the lockfile, not loaded dependency bytes, the interpreter binary or the complete external environment. The actual worker runtime is retained separately because its environment differs from the API's. Use the separate [Node runtime preservation](node-runtime-preservation.md) and installation/data preservation material for broader reproducibility. No captured software is automatically executed by this replay.

## API and final verification work

The optional [version-2 semantic handoff](semantic-publication-handoff.md#retained-local-shacl-findings-version-2) now includes checked retained profile findings beside source models and independently assessed export currency. It reads complete original artifacts within its separate payload budget, but never runs the engine or chooses a preferred profile. Its new collector/guard/API/browser behavior remains unexecuted.

All seven endpoints require data-steward or administrator access. POST work additionally requires a completed job. Responses are not cached. The [generated OpenAPI](../api/openapi.json) includes source/receipt pins, request forms, outcome descriptions and download MIME/hash headers.

| Method | Job-relative path |
|---|---|
| GET | `/instance-shacl` |
| POST | `/instance-shacl/profiles/preview` |
| POST | `/instance-shacl/profiles/import` |
| POST | `/instance-shacl/assessments` |
| POST | `/instance-shacl/assessments/replay` |
| GET | `/instance-shacl/assessments/:attemptId` |
| GET | `/instance-shacl/assessments/:attemptId/:artifact?receiptSha256=...` |

The [synthetic profile](../../examples/shapes/organization-instance.ttl) targets the local `MunicipalOffice` class and requires exactly one string `officeName`, with bounded length. It can accompany the existing [bundle walkthrough](ontology-bundles.md#synthetic-manual-walkthrough-not-an-observed-result) after a matching reviewed model/export is created. The example has **not** been executed and is not an observed conformance or research result.

Final-window verification must cover real constraint/path/target semantics, malformed and unsupported profiles, main/nested engine errors, timeout/heap/result/report bounds, missing focus, exact input binding, partial writes, corrupt/extra artifacts, changed software/sources, fixed-ID reconciliation, replay without sibling originals, API roles/CORS, browser dirty/account/job races, package retention and complete Node/Docker operation. General profile registries, full meta-SHACL, arbitrary composed graphs, automatic shape generation, scheduling and publication gating remain future work.
