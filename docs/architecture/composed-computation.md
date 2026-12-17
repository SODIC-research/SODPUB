# Owned computation for complete local graph composition

Unreleased source implementation, **7 November 2026**, after finalized **1.145.0**. [Explicit local composition](composed-rdf.md) now uses the [shared semantic computation layer](semantic-computation.md) for its complete graph calculation. Functional/output-equivalence, queue, resource, recovery, browser and Node/Docker acceptance remains deferred to **23–30 November**.

## Same selected graphs and algorithm

The API still discovers selected/direct-target jobs, checks completed CSV/model/review evidence, acquires metadata locks in the original global order, and rechecks relation revisions. Every selected source is freshly prepared through its existing instance-RDF path. The same anchor, complete ordered component inputs, selected joint policy and validation job IDs then pass to the new fixed `composed-instance-rdf` method. No target is added, dropped, fetched or traversed by the adapter.

The private child invokes the original `composeInstanceRdf` function. Its source is unchanged: original checksum/count/term checks, graph ownership and collision inspection, complete relation topology, joint policy evaluation and N-Quads writer all remain. The existing twelve-dataset, thirty-six-lock-job, 100,000-statement and 16 MiB input/output limits are unchanged. Direct core/offline callers retain the original in-process function; they do not automatically fork.

## Result and domain-error transport

The private `sodpub-composed-calculation-1` envelope binds a completed result or typed domain rejection to the SHA-256 of the original argument tuple's JSON projection. The actual arguments cross the existing advanced IPC boundary unchanged; JSON hashing is a request binding, not their transport format, RDF canonicalization or semantic-equivalence proof. Existing request/method/controller/runtime/core binding and before/after disk comparisons still apply.

For success, the parent checks the envelope, output byte bound, exact selected component metadata and normalized selected policy. An internal structural candidate reuses the existing full preview guard for report/count/topology/policy structure. It is not retained or exposed as an authoritative preview. The API subsequently builds its original authoritative content, revision, hash, N-Quads sample and bounded observation under the retained domain locks. Neither guard reparses returned N-Quads or independently proves algorithm correctness; original function/output comparisons remain required.

Original `ComposedRdfBuildError` outcomes cross with only their fixed `budget` or `invalid-component` code and bounded message. After actual child close and result admission, the API adapter reconstructs that original error class. Thus the existing outer mapping keeps budget failure as `composed-budget-exceeded`/413 and invalid components as the original unavailable/invalid outcome. Unexpected parser/runtime/transport failures remain errors. Capacity denial retains its separate typed 503 code rather than becoming a component failure. A child can close cleanly after computing a domain rejection; exit 0 alone never establishes an exportable graph.

## API ownership and operation effects

The calculation shares the existing **one-active/eight-waiting/30-second waiting** controller with the four earlier semantic methods. Each component preparation and the final complete composition is a separate calculation; existing outer locks remain held through the full parent action. The controller does not acquire those locks. Other jobs may interleave calculations; no extra child, parallel graph pool or reduced input is introduced. The bilingual service dashboard identifies the new method through the existing guarded status response.

All subsequent preview/download revision checks, retention receipts, audit records, packages and publication gates remain in the original API paths. This change writes no graph from the child and introduces no new public route, Docker service, dependency, npm alias, release version or approval. Earlier component preparation or surrounding action effects can precede capacity denial. Inspect current job/operation history before deliberately continuing; no mutation is retried automatically.

This extends the CPU process boundary, not a proven responsiveness or total-memory guarantee. Parent source preparation, hashing, result decoding, preview construction and locks still consume resources. The shared heap/startup/close/deadline and parent-force-stop limitations remain. See the [implementation record](../research/composed-computation-implementation-2026-11-07.md) for the deferred verification scope.
