# Locked official DCAT validation in the owned computation layer

Unreleased source implementation, **6 November 2026**, after finalized **1.145.0**. Official DCAT-AP.de profile parsing/validation now joins the [shared semantic computation layer](semantic-computation.md). The API keeps original input, job locks, assessment/history/approval writes and error handling. New reader/payload/parser/IPC, actual validation equivalence, resource, shutdown and Node/Docker behavior remains unverified until the **23–30 November** window.

## Complete original sources across the boundary

The checked-in `infra/shacl/dcat-ap-de-3.0.lock.json` declares **26 unique files**: five shape files, one imports file, sixteen vocabulary files and four notices. The new payload includes all twenty-six original byte sequences and the exact lock bytes. It is not a serialized N3 `Store` or a reduced set of shape statements.

`readDcatProfileSources(directory)` reads the same configured cache, checks the original engine/name/hash conditions and returns lock metadata/bytes/digest plus original file buffers. It does not build RDF graphs. The existing `loadDcatProfile(directory)` remains the standalone full loader, now composing that reader with the extracted parser. Existing CLI/offline callers therefore retain full profile loading without automatically starting another process.

`createDcatProfileSourcePayload(sources)` selects files in original lock order, checks the source inventory/hashes and copies original bytes. The private wire format `sodpub-dcat-profile-sources-1` contains lock bytes/digest and ordered filename/byte entries. The owning interpreter's advanced IPC supports byte arrays; the receiver explicitly reconstructs buffers rather than relying on custom RDF class prototypes. This is an implementation choice supported by [Node's serialization contract](https://github.com/nodejs/node/blob/v24.14.0/doc/api/child_process.md#advanced-serialization), not executed serialization-equivalence evidence.

In the child, `loadDcatProfileSourcePayload` requires the payload lock to equal the current checked-in lock, checks engine compatibility, complete file count, ordered exact filenames, unique entries, byte-array types and every locked SHA-256. Only then does the extracted parser build the original shape/context graphs. It retains the original Turtle/RDF-XML parser, per-file blank-node scope, sixteen-direct-import requirement, unresolved-import refusal and executable-extension/shape-import guards. Missing, changed, reordered or mixed input fails rather than selecting a smaller validation scope or fetching another source.

Read-window comparisons do not prove immutability across arbitrary concurrent installation edits or attest loaded executable dependencies. Keep software/profile setup controlled while running; preservation/deployment and completed assessment snapshots retain their own evidence contracts.

## API calculation and result admission

The fourth fixed method is `official-dcat-validation`. The API's existing `runOfficialMetadataValidation` keeps its configured `SODPUB_DCAT_PROFILE_CACHE` selection. Its typed cache adapter enters the [bounded semantic admission controller](computation-admission.md) before reading original profile sources or copying the payload. Parent assessment writes remain after the checked result; count/deadline limits cover waiting rather than total memory or active execution duration.

The child reconstructs graphs locally and invokes the original `validateOfficialDcat({ jobId, turtle, profile })`. That function retains the complete official shape set, vocabulary data context, expected-dataset guard, original engine options, report mapping, counts and conformance interpretation. Parent result admission checks the selected method, original job/input hash, profile/upstream/lock/engine, status/conformance/result structure and nonnegative graph/count fields. The calculation and actual child close precede any assessment-directory write.

This is the locked GovData profile scope already implemented in SODPUB. It does not certify every normative requirement, GovData ingestion, hosted ITB equivalence, domain correctness or live link availability. The original validator's limitations remain in the returned assessment rather than being replaced with a broader claim.

## Parent assessment and failure behavior

The original `writeDcatAssessment` body is unchanged. Its parameter type now requires the original profile sources actually used by the writer; graph instances are no longer required for preservation. All previous complete profile objects remain compatible callers.

After the checked result returns, the API still creates a fresh random assessment directory, copies all source files/notices and exact lock/input bytes, writes returned shapes/report, then publishes `assessment.json` as the completion marker. Exact draft bytes, current state, approval recomputation and later package handling stay in their original parent scopes. Source buffers retained by the parent are separate from the copied wire payload. Partial/failed assessments retain their original visible incomplete semantics; earlier directories are never overwritten.

The API's existing catch still records unavailable/failed validation as an error with `current: false` and `conforms: false`. A typed admission denial is instead rethrown without recording a false failed assessment; earlier surrounding parent/portal effects remain possible. An unavailable cache, engine/code mismatch, damaged payload, worker failure or invalid result does not become official conformance. Profile installation remains the existing explicit administrative step; the new path downloads no replacement profile and grants no approval.

This official-profile connection adds no new HTTP endpoint, request field, Docker service, npm alias, dependency or version. The later admission controller extends the existing protected service response with queue metadata. The original source archive remains unchanged. The shared transport's startup/heap/result/stderr limits, actual-close ownership, lack of total hard deadline and API/Docker timeout/orphan rules still apply.

## Required final-window acceptance

Compare original full-loader and payload-factory graph contents/blank-node scopes and actual conforming/nonconforming/error results with the same original inputs/software. Verify exact preserved source/input/assessment bytes separately from fresh calculation timestamps/identifiers, and check assessment completion boundaries. Exercise all twenty-six files, notices, engine/lock/hash/order/duplicate/type/missing cases, direct-import and extension guards, RDF/XML and Turtle inputs, warnings/info interpretation and expected-dataset binding. Verify queue contention, actual metadata/approval gates, worker/result failures, close/parent death, memory, Windows and Docker behavior. None of the new reader/encoder/factory/official-child paths has been invoked as a functional test. See the [implementation record](../research/official-computation-implementation-2026-11-06.md).
