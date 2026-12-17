# Named CKAN and piveau destinations

Unreleased after finalized **1.145.0**. Completed datasets can explicitly select operator-configured CKAN/piveau profiles. The choice binds an exact nonsecret configuration to that dataset; existing publication and inspection paths resolve the same binding. **The agent has not invoked the new profile catalog, selection reader/writer/validator/client, named resolvers or a fixture, and has not contacted a portal or run Docker.** Build/type/schema/static observations are separate from final-window verification. See the [implementation record](../research/portal-targets-implementation-2026-10-26.md).

## Operator configuration

Start from the [profile JSON example](../../examples/deployment/portal-profiles.json). Set `SODPUB_PORTAL_PROFILES_FILE` to an operator-owned local JSON file available to the API process. It contains public destination definitions and credential **environment variable names**, not keys:

```json
{
  "schemaVersion": "sodpub-portal-targets-1",
  "profiles": [
    {
      "id": "city-ckan",
      "label": "City open-data CKAN",
      "kind": "ckan",
      "baseUrl": "https://ckan.example.org",
      "apiKeyEnv": "SODPUB_CITY_CKAN_API_KEY",
      "ownerOrg": "city-open-data",
      "licenseMappings": [
        { "uri": "https://creativecommons.org/licenses/by/4.0/", "id": "cc-by" }
      ],
      "downloadOrigins": ["https://files.example.org"]
    },
    {
      "id": "city-piveau",
      "label": "City piveau catalogue",
      "kind": "piveau",
      "baseUrl": "https://piveau.example.org/repo",
      "apiKeyEnv": "SODPUB_CITY_PIVEAU_API_KEY",
      "catalogue": "city-open-data"
    }
  ]
}
```

Replace the example hosts, organization/catalogue and licence mapping with the actual installation. `baseUrl` addresses the CKAN API host or piveau **Hub Repo**, not a search/UI service. HTTP(S) URLs must contain no userinfo/query/fragment/whitespace. The piveau catalogue must already exist; this workflow creates neither portal installations, organizations nor catalogues.

Provide each referenced key in the API's private process environment, or its existing Node dotenv configuration. Values are read on the server, trimmed and never returned. `apiKeyEnv` must name one uppercase environment variable; definitions with unknown fields or embedded credential fields are refused. Presence is not a permission check. Rotate credentials through the normal operator environment/restart process; no key or secret-value hash is persisted in a job or browser request.

CKAN profiles require one to eight explicit licence URI/CKAN-ID pairs; duplicate URIs are refused. Publication and CKAN source inspection use the same exact URI lookup. There is no inferred mapping or automatic metadata licence change. Metadata URI identifiers may use HTTP(S) or URN and are not fetched. Additional `downloadOrigins` are canonical HTTP(S) origins, up to sixteen; they replace the global extra-origin list for that selected profile. The CKAN origin itself remains permitted. These origins authorize only the [optional public CSV read](ckan-state-observation.md), never credential forwarding or redirects.

Up to sixteen named profiles / 64 KiB definition JSON are accepted, in addition to two environment defaults. IDs start with a lowercase letter, use lowercase letters/digits/hyphens and have at most 80 characters. `legacy-*` IDs are reserved. The file must be a regular unlinked single-link file. Malformed/oversized/unknown definitions refuse the complete catalog; there is no successful partial list or silent profile substitution. Configuration error responses use fixed codes rather than raw parser text/private file contents.

## Docker configuration

The [optional override](../../infra/docker/compose.portal-targets.yml) binds the profile JSON read-only to `/run/sodpub/portal-profiles.json` and loads a separately specified private credential file. Set these **host** variables to existing operator-controlled files:

```dotenv
SODPUB_PORTAL_PROFILES_FILE_HOST=/secure/sodpub/portal-profiles.json
SODPUB_PORTAL_CREDENTIALS_FILE_HOST=/secure/sodpub/portal-credentials.env
```

For Windows, use the appropriate absolute host paths. The [credential template](../../examples/deployment/portal-credentials.env.example) contains placeholders only; replace them privately. This overlay uses `env_file.format: raw`, requiring **Docker Compose 2.30+**, so dollar signs and quotes are not interpolated. Put actual values after `=` without wrapping quotes unless those quotes are part of the credential. The [official Compose reference](https://docs.docker.com/reference/compose-file/services/#format) documents this behavior and version requirement. Do not put real credentials in this repository's public examples or release material.

Explicit `environment` entries in a merged Compose model take precedence over `env_file`, including empty values. Use distinct profile-specific key names such as the example's `SODPUB_CITY_*` names; legacy global variable names already declared by another overlay must be configured through that existing mechanism. See [Docker's precedence documentation](https://docs.docker.com/compose/how-tos/environment-variables/envvars-precedence/). Profile completeness reflects the actual API environment, not merely the presence of a line in a host file.

```sh
docker compose -f docker-compose.yml -f infra/docker/compose.portal-targets.yml up -d --build api frontend
```

This is a later operator command; the agent did not execute it, render the native model or validate host permissions/secret loading. Existing profile/startup requirements still apply. Keep original catalog bytes, private credential environment and service configuration in the explicitly selected private [installation preservation](installation-preservation.md) inputs when a deployment must be reproducible. Job snapshots retain nonsecret intent, not a complete executable/credential environment.

## Explicit choice in the workbench

1. Select a completed dataset. In the metadata area, open **Portal destinations for this dataset / Portalziele dieses Datensatzes** and explicitly load the server catalog/current selection.
2. Inspect the current CKAN and piveau cards. An implicit environment default is labelled separately from an explicitly bound profile. Missing, incomplete or changed definitions are stale; they do not become another default.
3. Choose the portal kind and complete profile. Inspect destination, organization/catalogue, exact licence mappings, configured extra origins and configuration hash. Enter actor/rationale and explicitly confirm this configuration for this dataset.
4. Save the choice. This records a local selection/history change, not publication. Reload the ordinary portal preview and use its existing official-metadata/signoff/publication confirmation and retained background operation flow.
5. Revisit saved history or download the already checked observation. The five latest summaries retain original label/address even when the operator later changes/deletes a definition. Complete original nonsecret profile snapshots remain in the local selection file.

CKAN/piveau publisher previews and actual executions resolve the same job choice under the existing source lock. Their preview revisions include `portalTarget` with profile ID, exact configuration SHA, selection/history revision and label. Execution re-resolves and refuses changed/missing configuration before remote work. New publisher attempt evidence retains that binding. The [CKAN state reader](ckan-state-observation.md) captures selected configuration and local source under one source lock; piveau's manual status query captures selected configuration and saved RDF under that lock before its remote read. Neither status check silently uses a different global portal.

Target selection does not modify publication metadata/RDF or grant approval. Existing content approvals remain content approvals; actual publishers still enforce their current gates and fresh target preview. The local working ZIP is marked stale before recording the new selection; refresh it explicitly when needed. Existing remote datasets are not deleted, moved or rolled back when another target is chosen.

## Legacy defaults and monitoring

The virtual `legacy-ckan` / `legacy-piveau` profiles describe the existing environment variables. **Jobs without an explicit choice keep their original default behavior**, even if a named catalog is configured. The new optional catalog is not consulted to redirect an unselected job. Explicitly selecting a legacy profile pins its current public configuration as well; subsequent relevant environment changes require deliberate re-selection.

The original service cards and existing `ckanConfigured` health flag retain their **environment-default** scope. A separate disabled-by-default [named-profile monitor](named-portal-monitoring.md) adds explicit operator opt-in, exact configuration-bound availability cards and retained incidents. Selecting a profile itself makes no request. Availability does not prove write permissions or published dataset contents; use the selected job's explicit CKAN/piveau inspections for dataset comparison. New monitoring runtime verification remains deferred.

A named profile change does not mutate existing job choices automatically. Nonsecret profile bytes are fingerprinted including destination, portal-specific fields, credential-reference-name SHA, key-presence flag, label and source kind. A secret's actual value/hash is excluded. Changed definitions or missing keys leave an explicit choice stale until its original configuration is restored or a fresh current configuration is explicitly selected. Unrelated catalog changes can invalidate an in-flight selection confirmation, while already stored choices are checked against their own profile fingerprint.

## State, conflicts and lost responses

`GET /api/jobs/:jobId/portal-targets` is a no-store steward/admin read for a completed lowercase UUID-v4 job. It contacts no portal and writes no file. `POST` requires `changeId`, `expectedRevision` (the returned `selectionRevision`), `catalogRevision`, portal kind, profile ID/configuration SHA, actor, rationale and `confirmed:true`. Personal mode fixes the actor to the authenticated principal. The server never accepts profile definitions, credential names or keys from the body.

The existing metadata lock guards one atomic replacement of:

```text
sodpub-output/connectors/portal-target-selection.json
```

This file retains both current choices, every exact change ID/intent hash, ordered predecessor revision, actor/rationale/personal snapshot and **the original complete nonsecret selected profile**. Readers validate the whole bounded history and recompute its prefix/state/profile/request bindings. An invalid file refuses resolution; deleting or changing configuration never authorizes an implicit fallback. These are application integrity checks, not external signatures or protection against a privileged administrator forging the entire state.

New changes are refused while known work/dependencies are pending, the coordinator is unavailable/stopping, or an earlier publication to that portal has unresolved effects. Explicitly inspect the old target/attempt and record the inspection first. Queue acceptance and selection mutation are not a distributed transaction: a racing accepted operation still recomputes its complete source/target binding before effects and fails if inputs changed.

The browser retains the exact account/job-scoped request in session storage **before** sending it. No authentication headers/key are stored there. An unconfirmed result keeps that intent and offers JSON rescue plus explicit same-ID reconciliation. If the ID is already present with the same intent, the server reports current selection and never restores an earlier target or repeats the choice. If never saved and original comparisons remain valid, explicit resubmission can perform the first save. Changed intent under one ID conflicts. There is no automatic repeat or unbounded ID eviction.

The separate audit event follows the committed selection. A true `auditRecorded` describes the audit logger's local retention, not PostgreSQL delivery. `auditRecorded:false` does not repeat the write; `null` on reconciliation does not invent an earlier audit result. Session-key/account changes, response generation, current-job/shape/content checks, every profile fingerprint and catalog hash fence browser results. Unsaved selection notes participate in navigation/busy guards. Role capability comes from the authenticated session so draft dirtiness does not erase it. That same source fix keeps the CSV-hosting form enabled while entering its own rationale; it is source-reviewed, not browser-verified.

## Bounds and remaining evidence

The server retains at most **50 choices / 1 MiB** per dataset and shows the last five summaries. Either byte or count limit can refuse a new change; original IDs/snapshots are not silently pruned. Report/client bytes are bounded to **256 KiB**. Catalog input is at most 64 KiB / sixteen named profiles. Reads/mutations can wait behind cooperating source locks; cancelling browser waiting does not undo a committed or in-progress atomic local write. Disconnected clients do not receive a late success response; fixed IDs remain the recovery path.

Source compilation and manifest consistency do not establish real configuration parsing, profile/secret mounts, permissions, actor isolation, queue races, unknown writes, stale/missing profiles, browser confirmation/resumption or CKAN/piveau interoperability. No such new path was exercised by the agent. Finalized 1.145.0 remains immutable; these changes are Unreleased and whole-tool completion remains unproven.
