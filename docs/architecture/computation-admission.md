# Bounded semantic calculation admission

Unreleased source implementation, begun **6 November 2026**, continued **7 November 2026**, after finalized **1.145.0**. This extends the [shared owned computation layer](semantic-computation.md) and [official profile calculation](official-computation.md). Functional, concurrency, resource, browser, shutdown and Node/Docker acceptance remains deferred to **23–30 November**.

## Calculation ownership

The API process has one shared admission controller for its six fixed calculation methods: unique instance RDF, shared instance RDF, local DCAT validation, official DCAT validation, complete local graph composition and metadata HTML/PDF reports. The previous unbounded promise tail is replaced by **one active slot and at most eight waiting calculations**. Waiting requests use FIFO order. Their **30-second waiting deadline** uses a monotonic clock, checked both by a timer and again at dispatch. The timer is cleared before dispatch. Expired waiting requests never enter their calculation callback.

A slot begins with admitted preparation, before a child necessarily exists. It stays occupied until preparation fails or the original owned computation settles after actual child close and result admission. Both success and failure release the slot and dispatch the next waiting request. Existing metadata/job locks retain their original outer scope; the calculation controller does not acquire domain locks or write datasets. Initial CSV execution uses its separate existing executor.

Local default-shape reading and official source reading, hashing and payload copying happen inside the admitted callback. Official validation still receives every original locked source and uses the unchanged parser/validator and assessment writer. Cache/engine/parser/validation failures keep their original assessment error behavior. Admission denial is rethrown rather than recorded as a failed official assessment. Composition retains the same admission error instead of converting it to a component conflict.

## Denial and earlier effects

`semantic-computation-queue-full` and `semantic-computation-queue-timeout` are typed capacity errors. The connected review/publication/composition/retention handlers return **503** with fixed `error` and `code` fields, after retaining their existing cleanup/audit statements. Local operations preserve the same error code. Existing observational readers may still return their original unknown/unavailable preview while retaining access to historical evidence.

An admission denial only establishes that this calculation callback did not start. Earlier parent calculations, file writes or remote portal effects in the surrounding action may already exist. There is no automatic retry or `Retry-After` instruction. Reload current job and operation history, inspect existing effects and follow the original explicit continuation/reconciliation controls before submitting another action. Publication approval and uncertainty rules remain separate.

## Operator observations

The existing auditor-protected `GET /api/ops/services` response optionally includes `computation` with `sodpub-semantic-admission-1`: controller/core/parent identity, fixed limits, active method and timestamps, waiting count/oldest timestamp, process-lifetime counters and last completion/denial. A calculation's public process fields are explicitly projected; input values, dataset identifiers, stderr, environment and arguments are excluded. The new service probe reads this metadata and reports full waiting capacity as degraded. It never launches a calculation.

The bilingual service dashboard guards this optional response, supports older servers without it, distinguishes stale observations and shows current preparation separately from the last completed child. `started` counts slot preparation, not successful child spawns. `succeeded` means the calculation returned an admitted result; it does not establish persistence, approval or publication. Last PID/phase is a retained parent observation, not an operating-system liveness check. Queue records/counters are in memory for this API process, not a durable history across restarts. Existing operation/assessment records retain their separate evidence roles. Cached probe timestamps and the freshly captured queue timestamp need not be atomic.

The profile availability probe now checks all original locked source bytes/hashes/engine availability without constructing graphs. Its new `profile_sources_verified` message explicitly means source integrity, not graph validity or dataset conformance. Full official validation remains in the actual workflow. Previous monitor message codes remain accepted so historical events are retained.

## Resource and recovery limits

The count/deadline bounds apply to this semantic controller, not all HTTP requests, input sizes, workers or installation memory. Existing RDF input/model preparation can precede admission; queued closures still retain their original inputs. The **1024 MiB V8 old-space request** is not an RSS or Docker quota. The 30 seconds limit waiting only; active calculations retain the shared transport's startup limits and lack of a total execution deadline. No forced kill, unref or lock release before child close is added.

During normal shutdown the existing API activity/operation drains remain responsible for callers. A parent/container force-stop can still interrupt work or orphan a child; existing [data ownership and recovery](api-data-ownership.md) requirements apply. Capacity errors do not reset ownership, alter attempt accounting or authorize repeating a portal write. Real load/timeout/shutdown behavior and output equivalence are unverified. See the [implementation record](../research/computation-admission-implementation-2026-11-07.md).
