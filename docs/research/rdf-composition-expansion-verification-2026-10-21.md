# RDF composition and revision-collection verification — 2026-10-21

This records **Unreleased** technical work after the final local 1.145.0 source archive. It covers [closed local compositions](../architecture/closed-rdf-composition.md) and [portable revision collections](../architecture/rdf-revision-collections.md). The actual empirical study is still deferred.

## Implemented scope

- Explicit composition and dependency-plan application now support two to twelve local datasets. Optional `closedLocalTargets` requires every active accepted local job target of every selected source, including primary/child models, under the existing ordered lock/revision boundary. Download, synchronous retention and queued readiness/admission/execution preserve the rule. External vocabulary/resource IRIs are a different scope.
- Portable collections preserve two to eight distinct historical compositions of one anchor. A canonical manifest binds unchanged individual packages by revision, original receipt, package checksum and length. The API derives a fully checked bounded ZIP; the workbench requires exact historical selection/confirmation and checks it in a worker before saving. Local inspection and an offline CLI check every member without contacting a source server.
- Existing single-composition ZIP and inspection contracts remain available. Historical producer/time/rationale and graph-policy alternatives are preserved. Neither feature grants approval, merges revisions or publishes to a portal.

## Local checks

Environment: Windows, Node 24.14.0, Chromium through the existing Playwright harness. Tests use synthetic datasets and separate API data directories. Configured user connectors and accounts are not contacted.

| Check | Result |
| --- | --- |
| Full core/repository suite, `npm test` | 1,295 passed, zero failed/skipped |
| Final targeted composition, dependency and collection core tests | 11 passed, including the eight-member collection boundary |
| Functional composition/API workflow | 9 passed, including the enclosing suite |
| Shared atomic JSON and personal workbench regressions | 6 passed |
| Production-build Chromium composition/package/collection workflows | 4 passed |
| Full four-workspace build and type checks | Passed |
| Generated OpenAPI and release metadata consistency | Passed; working version remains 1.145.0 with changes under Unreleased |

The final targeted checks cover the stricter collection-report guard added after the full core run. Reported counts are separate suites, not a claim of unique non-overlapping assertions. The previous 58-case browser and 17-check Docker results belong to finalized 1.145.0; they were not repeated wholesale for this increment.

### Functional evidence

Real local API workflows create reviewed ontology-backed models and a chain of twelve datasets. Partial closure blocks checked download, synchronous retention and queue readiness. The complete scope exports twelve named graphs, retains a checked historical package and remains independently inspectable. A newly added thirteenth target invalidates an earlier queue preflight; the planner reports the complete oversized scope without truncating it.

Collection checks preserve two independently retained graph-policy revisions and their original producers. Missing authorization, wrong roles, missing confirmation, duplicate revisions, extra fields and stale receipt pins are refused. Reversing selection order produces identical collection bytes. CLI inspection succeeds with the correct independent collection hash and fails with a mismatching one. Changing current source data leaves the original historical collection readable; damaging one selected retained member prevents the whole response.

Browser checks exercise dependency planning/application, explicit closure, preview invalidation, five-source checked download, real queued retention, historical package download, worker inspection, collection selection/confirmation, whole-collection checking before save, local inspection without upload and failed independent checksum comparisons clearing stale reports.

### Original-package and release preservation

An existing three-source package from the 1.145.0 verification was inspected again by the updated implementation. Its policy has no `closedLocalTargets` flag. The generalized stored-ZIP reader/writer also reproduces that original package byte-for-byte, verifying the existing layout rather than relying only on newly generated fixtures.

The final source archive remains:

```text
data/releases/1.145.0/sodpub-1.145.0-source.zip
SHA-256 0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8
```

No new archive, release tag, remote release, deployment or live portal publication was created. Local generated evidence is retained under `data/verification-composed-closure-2026-10-21/` and `data/verification-rdf-collections-2026-10-21/`; these local output directories are not part of source distributions.

## Limits

These checks do not establish performance at 100,000 statements/16 MiB RDF or 32 MiB collection ceilings, exhaustive concurrency/forced-interruption correctness, external filesystem fencing, independent authenticity, RDF semantic equivalence, live portal/Zeebe compatibility or empirical effectiveness. Multi-anchor collection discovery/lifecycle, signatures, full source/environment preservation and composition/collection portal policy remain separate work.
