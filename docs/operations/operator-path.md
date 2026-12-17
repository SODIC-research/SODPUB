# SODPUB operator path

This is the supported operator sequence for the implemented local research prototype: start the tool, review a dataset, validate and publish its metadata, retain the evidence, then preserve and prepare an installation for later startup. The current working tree contains Unreleased changes after the finalized 1.145.0 baseline. Runtime/release verification of those changes is scheduled for **23–30 November 2026**.

## Start the tool

From the repository root, with Docker Desktop/Engine using Linux containers:

```sh
docker compose build api frontend
docker compose run --rm --no-deps profile-init
docker compose up -d --wait api frontend
docker compose ps
```

Open **http://localhost:5173**. The API is at **http://localhost:8080**. Profile initialization installs the locked official validation assets used by metadata approval. Check the service dashboard before starting a dataset. The base Compose configuration is for local use; personal accounts and additional integrations use the documented overlays in the root README.

For development with a host Node installation, use the [root README](../../README.md) and [coordinated development guide](local-development.md). Keep one API owner per data directory. End the coordinated development session with `q` and wait for its clean stop before offline data maintenance.

## Complete one dataset

1. **Create the job.** Select the original CSV, for example [accidents-sample.csv](../../examples/datasets/accidents-sample.csv), inspect its intake preview and start analysis. Keep the original file. The workbench's selected job and operation status identify the dataset being processed.
2. **Review improvements.** Inspect the proposed changes, choose decisions and submit the review. Reopen retained review work when needed. Values that represent identifiers, such as postal codes, need explicit string datatypes when their leading zeros must be retained.
3. **Complete metadata and modeling.** Supply dataset description, publisher/contact and license information and select controlled-vocabulary values from the provided choices. Add reviewed column/entity mappings when semantic instance data is part of the intended publication. Inspect model/relationship diagnostics before exporting RDF.
4. **Validate the current state.** Run the workbench's metadata/semantic checks and inspect the actual findings. Correct invalid inputs and repeat validation after changes. Complete the configured review/signoff gates for that same current state. A quality score is descriptive and does not replace validation or human review.
5. **Build and inspect the output.** Download the working publication package and inspect CSV, metadata, reports and retained provenance. Retain the original source, decisions/model inputs, package and relevant hashes/receipts. Public publication artifacts and private installation history have different scopes.
6. **Publish explicitly.** Configure the intended CKAN or piveau destination and any required public resource hosting on the server. Select the destination, inspect its current preview and confirm publication only for the intended dataset/state. Use publication history and remote-state comparison to inspect the recorded result. A successful local package is not a live-portal acceptance result.

See [implementation status](../implementation-status.md) for the detailed feature history and [quality methodology](../research/quality-methodology.md) for score interpretation. The empirical study and comparison with other tools are separate from this operational sequence.

## Preserve and prepare an installation

Use the existing operator tools in this order. Keep every returned manifest/attempt/result pin with its original evidence, use new output directories and retain incomplete outputs for diagnosis.

1. **Stop writers and preserve data.** For a local API data directory, follow [offline snapshot/restoration](../architecture/api-data-snapshots.md). For Docker, use [bound existing-container stop](../architecture/deployment-lifecycle.md), then [stopped-container capture](../architecture/container-data-snapshots.md). These produce retained data snapshots; they do not back up external databases or portal state.
2. **Preserve the environment inputs.** Follow [installation preservation](../architecture/installation-preservation.md) for selected original configuration, locked profiles, image archives, data and explicit external-state coverage. Native operation additionally uses [observed Node runtime preservation](../architecture/node-runtime-preservation.md). Keep private credentials and originals on protected storage.
3. **Prepare a fresh candidate.** Use [installation materialization](../architecture/installation-materialization.md) for a new configuration/profile/data directory. For native operation, use [combined native preparation](../architecture/native-installation.md) and its runtime configuration. Keep the target offline during preparation and verification. Select any larger research policy explicitly; all documented stage limits still apply.
4. **Start or replace deliberately.** Docker uses the documented runtime/image/startup workflow; replacing an existing installation uses [controlled Docker replacement](../architecture/deployment-replacement.md). Native operation uses [foreground supervision](../architecture/native-start.md) and its explicit resume/replacement procedures. Retain the old installation and inspect current observations. Gateway/routing changes and external-service coordination remain explicit operator actions.
5. **Retain the evidence.** Keep original source/software/configuration/data artifacts and the preparation, startup, stop and publication histories. Record actual host/portal acceptance during the release verification window. Directory preparation, matching hashes and compilation alone do not establish successful recovery or scientific effectiveness.

API ownership/barriers must be handled through the [documented ownership procedure](../architecture/api-data-ownership.md). Deployment outside the supported single-owner setup, additional automation and broader integrations are future extensions; the implemented path retains its stated boundaries.

## Final verification

During **23–30 November 2026**, stop the local development/API session and use the [single verification entry](../architecture/npm-commands.md#release-verification-window). It reuses the existing suites and retains separate command outcomes and evidence in a new run directory. The run also retains its original source ZIP, per-file manifest and checksum; keep these with the actual results. Docker results additionally identify their actual API/frontend image IDs and source-matched build records. Runtime/dependency/image preservation remains the separate installation procedure above. Review actual reports and maintainer-led portal results before release; scientific tool rankings and the later empirical study remain separate.
