# Ordered pipeline evidence writers

The later [dataset/full evidence profiles](../../../../../docs/architecture/evidence-profiles.md) preserve all seven groups and their context returns. Use the shared lazy `writeEvidenceJson`/`writeEvidenceFile` helpers for selected file writes: excluded development-reference values must not be constructed before checking their destination. Domain processing and approval controls remain separate. Writer observations describe the selected scope; profile runtime/output/recovery verification remains deferred.

The Unreleased pipeline now calls these actual modules in order under the API owner's job lock. Their typed contexts name the required computation inputs and earlier writer outputs. See [architecture, checkpoints and verification limits](../../../../../docs/architecture/pipeline-artifact-writers.md).

Implemented writer groups:

- `core.ts`: dataset/review/schema evidence
- `privacyRelease.ts`: privacy, release preparation and supply-chain evidence
- `governance.ts`: publication, authorization and responsibility evidence
- `researchOrchestration.ts`: research/orchestration plans and selected source metrics
- `architecture.ts`: architecture/refactoring/router contracts
- `workbenchOperations.ts`: workbench, stewardship and operating contracts
- `integrationDistribution.ts`: documentation, schemas, manifest and integration artifacts

Preserve explicit inputs, declared order and stable artifact paths. Cooperative control callbacks run between bounded statement batches. Group completion must be observed before applying a late stop. These are API-owned functions, not seven independent broker workers. The version-2 adapter invokes them inside its report task after seven individually bound preparation/completion tasks; retained version 1 keeps two sections. Runtime/output-equivalence and interruption tests remain deferred.
