# Durable local execution: implementation record

Subsequent same-day work added a [retained operational audit ledger](operational-audit-implementation-2026-10-18.md). References below to the lack of an audit outbox describe this initial execution increment; the current architecture includes locally retained audit calls and asynchronous PostgreSQL delivery.

Date: 2026-10-18. Working-tree changes after source version 1.144.2; no release publication or version bump.

The architectural priority was reliable end-to-end execution. Previously, upload analysis and completion after CSV review ran inside their HTTP handlers. In-memory guards could not recover processing intent or retain an accepted review independently of the request/API lifetime. This change introduces a real persisted coordinator around the existing core functions rather than extending another generated contract or semantic special case.

Implemented components:

- A serial API-owned queue with atomic intent/checkpoint writes, retained source/preparation hashes, explicit saved decisions and a conservative local implementation fingerprint.
- Startup handling for interrupted preparation/completion, bounded automatic attempts, explicit revision-bound retry and completion-manifest reconciliation. The first completed package is never regenerated after it becomes available to the workbench.
- Awaited core progress observations through analysis, improvement, semantic validation, reports, evidence assembly and packaging. Existing CLI/evaluation callers remain callable without an observer.
- Compatible default HTTP waiting behavior plus opt-in asynchronous upload/review, queue/status/retry endpoints and generated OpenAPI descriptions.
- A bilingual execution panel with progress, review gate, saved decision count/hash, retry and bounded history; asynchronous React submissions, retained active job selection and service dashboard integration.
- A corrected CSV phase indicator that does not mark waiting review, failed execution or downstream freeze as completed; atomic ZIP replacement with stream/archive error handling also covers later package refreshes.

Automatic review decisions remain explicitly labeled automatic, and existing timestamp-loss rejection is retained. Older awaiting-review jobs can be adopted with an explicit legacy-preparation limitation. Recovery does not reconstruct unrecorded decisions or approve downstream metadata, privacy, semantic mapping, freeze or publication.

See the [architecture and operational limits](../architecture/durable-local-execution.md) for ownership, file layout, crash boundaries, replay checks, API semantics and remaining work. This is one local API process per data directory, not distributed execution or an implemented Camunda task worker. Database audit delivery remains a best-effort mirror; there is no new durable audit outbox.

Validation: core/API compilation and OpenAPI regeneration passed; frontend TypeScript checking and the production build (160 transformed modules) passed; worker TypeScript checking passed. Functional, regression, browser, Docker, restart/fault-injection and live-portal tests are intentionally deferred at the maintainer's request. No empirical observations or recovery-success claims are inferred from compilation.
