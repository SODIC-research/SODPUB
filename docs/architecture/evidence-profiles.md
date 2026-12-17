# Dataset and full evidence packages

Unreleased implementation after finalized 1.145.0. New jobs can explicitly select the breadth of generated evidence. The frontend defaults to the **dataset** profile; core callers, the standalone CLI and retained requests without this optional choice continue to use **full**. Existing jobs and packages are not converted or purged.

## Choose the scope before uploading

The upload form offers **Dataset operation** and **Include all development references**. The selection is part of the original source-bound request, is retained on the job and appears in the current-job card and pending-upload details. Restoring an old request restores full scope without adding a new field to that original request. Selecting a different scope requires a new request rather than changing an already bound upload.

The expert evidence/readiness/research views display the selected scope as well. Dataset scope does not request the two development-readiness reports or four research-reference report bundles whose actual API readers use excluded directories. Their cards explicitly say **Not included in this profile**, with a neutral presentation; omission counts neither as a read failure nor a passed check. Available integration/privacy/release/security reports, diagnostic observations and the original run log keep their existing demand-scoped reads. Full and absent choices retain all previous report requests. See the [connected-workbench implementation record](../research/evidence-profile-workbench-implementation-2026-11-06.md).

| Profile | Package contents | Manifest |
|---|---|---|
| `dataset` | Dataset processing, decisions, metadata, provenance, computed findings, reports, domain/integration/reproduction artifacts; registered application/development references omitted | `sodpub-evidence-package-2` with an explicit `evidenceProfile` descriptor |
| `full`, or absent option | Existing dataset and development/reference roles | Legacy `sodpub-evidence-package-1.140.0` |

The dataset profile excludes registered reference paths under these nine root directories: `api-router/`, `maintainability/`, `refactoring/`, `ci/`, `api/`, `docs/`, `cli/`, `testing/` and `frontend/`. The current literal registry declares **1,170 base artifact roles**; **771** are excluded and **399** remain, before optional stage and semantic-validation roles. These are source counts, not measured output file counts, timings or a performance result. Domain plans in other directories remain; a generated plan is not an observed integration or empirical finding.

This selection does not change CSV values/rules, review decisions, scoring, semantic/SHACL assessment, publication authorization or connector configuration. Both profiles may contain private original data, actor assertions and sensitive metadata. Dataset scope is not redaction, a public-release approval or a claim of better data quality.

## Reproducible selection

The optional wire/input field is `evidenceProfile: "dataset" | "full"`. It is retained in the bound upload request, root job manifest, managed execution state and reviewed-replay input. Preparation and completion bindings include the same choice. Writer checkpoints depend on the completion binding, so a checkpoint from a different selected scope cannot be reused as if it had the same input.

For old inputs without the field, the new binding helper appends no element to the old canonical arrays. Explicit full scope retains a distinct selected input even though it selects legacy package contents. The original JSON bytes remain independently preserved. Older strict request readers may reject the new optional field; no silent downgrade or old-server feature negotiation is provided.

The version-2 package descriptor records method `sodpub-evidence-profile-1`, ID `dataset`, the omitted registered role count and the exact excluded directory list. The manifest's artifact mapping and generated JSON schema reflect this selection. The current evidence reader checks the descriptor, selected required roles, every declared artifact, safe paths and the existing checksum/quality/review consistency rules. Full packages retain the original role order and validation requirements.

## Actual generation

All seven ordered writer groups and their checkpoint identities remain. A shared lazy write helper decides whether a registered reference destination is selected **before constructing its value**. Excluded reference factories are not evaluated or written by those calls. Context values needed by later groups still pass through their existing typed returns; a group can complete with no selected file writes. Group completion describes that selected execution scope, not successful production of the full legacy reference set.

The manifest mapping is extracted into one literal registry, retaining the original insertion order, optional stage-prefix roles and interleaved SHACL roles. Selected source-size observations include the extracted modules, so moving the registry does not hide its code from those observations. The compact README inside a dataset output package explains actual scope and separates declarations from observations. The repository-root README remains the authoritative project overview.

## Standalone Node usage

After compiling core, a new standalone run can use:

```sh
node packages/core/dist/cli.js dataset.csv data --evidence-profile dataset
node packages/core/dist/cli.js dataset.csv data --evidence-profile full
```

Omitting the flag retains full scope. The CLI validates an explicit choice before creating output paths. This uses the existing CLI and adds no root npm alias, workspace or dependency. The legacy multipart `/api/jobs` route is unchanged and does not expose a new profile parameter; the modern bound-upload flow provides the frontend selection.

Reviewed replay carries the original optional selection into a new run. Original and improved CSV paths now come from the same literal artifact registry, including the actual `improved/dataset_improved.csv` destination. Replay still requires its own explicit invocation and does not validate itself merely because a package exists.

## Verification boundary

The [implementation record](../research/evidence-profiles-implementation-2026-11-06.md) distinguishes source/compiler observations from runtime acceptance. Profile generation, output equivalence, retry/interruption, old-input compatibility, browser recovery, API/CLI/replay, snapshot restoration and Node/Docker acceptance remain for **23–30 November 2026**. No speed, file-count reduction in a real package, ranking result or complete workflow success is inferred from this source change.
