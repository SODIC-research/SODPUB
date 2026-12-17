# Explicit first-start Compose configuration

Unreleased after finalized **1.145.0**. An operator-only Node workflow now connects a [prepared installation](installation-materialization.md) and [preserved/imported image identities](installation-image-import.md) to a concrete `compose.json`. It implements generation, pinned before-first-start verification and a separate native configuration/image observation. **Source implementation is separate from executed verification.** The agent has not run these new functions/commands, rendered a fixture, queried Docker or started this deployment. See the [implementation record](../research/installation-runtime-implementation-2026-10-25.md).

This configuration is explicit operator input. It does not migrate/interpolate original saved Compose files or assume their original host paths remain usable. Original selected files remain preserved. Actual startup, permissions, health, external restoration and portal behavior are still separate obligations.

## Select all intended services and inputs

Use Node.js 22 or later with the trusted compiled working tree. The [editable request](../../examples/deployment/installation-runtime-request.json) selects:

- Exact prepared-installation directory/manifest pin; paths resolve relative to the **live operator-selected request file**.
- Explicit Docker context, expected daemon ID, new/dedicated Compose project name and actor/rationale.
- Every intended service, with an available preserved Linux image **configuration ID**, literal environment, optional command/entrypoint/user/working directory, shutdown/restart/read-only choices, bounded temporary storage, ports, mounts, healthcheck and dependency conditions.

Replace every placeholder. The template assumes an actual restored API snapshot and a materialized profile named `dcat-ap-de-3-0`; configure those inputs through preservation/preparation first or adapt their explicit mappings. For intentionally fresh API data, replace its source with `{ "kind": "new-directory", "id": "api-data" }`. This creates an empty directory and never claims old data were restored. The earlier preparation example with no snapshot/profile does not magically provide these inputs.

There must be one API named `api` and one frontend named `frontend`, matching the retained Nginx upstream. Optional worker/monitor services and multiple infrastructure services use the same model. Roles do not prove image contents: receipts retain any matching captured component/build bindings separately, including an empty list when none was observed. Every selected image must be available in the prepared original. The workflow cannot fill an unavailable image with a tag, pull or local rebuild.

All environment values are literal strings. Supply actual auth, CKAN/piveau, database, object-store and broker configuration explicitly for the chosen installation. Credentials are private retained data, never frontend build variables. Image defaults not overridden by the request remain image behavior. Principal authentication still needs an existing/bootstrap principal store through its ordinary offline workflow. No connector, account or external catalogue is created by rendering.

Supported service choices cover the API/frontend/independent monitor/worker and selected PostgreSQL, Neo4j, MinIO or Zeebe dependencies. This is a defined first-start Compose subset: no build contexts, interpolation inputs, implicit environment files, include/extend directives, privileged mode, device mappings, host networking or automatic profile downloads are emitted. Additional native Compose features require explicit future support; unsupported fields are refused rather than silently dropped. Select the services you intend to start; omitted optional services remain omitted.

API auto-approval stays false and its data path is `/app/data`. Exactly one writable data mapping belongs to the API, with no shared new-directory alias to another service. Its grace period must exceed the declared API shutdown deadline by at least five seconds. Dependency cycles, missing service names, overlapping container mounts, temporary-storage overlaps and conflicting published port declarations are rejected. This checks the request, not unrelated occupied host ports or actual service health.

## Mount sources and state meaning

| Source | Binding and evidence |
|---|---|
| `api-data` | Exact native restored directory from the pinned prepared target; API writer only. |
| `profile`, `configuration` plus original ID | Exact materialized profile directory/configuration file, read-only. Original bytes are not rewritten. |
| `new-directory` plus ID | Dedicated empty `state/<id>` under the new runtime output; explicitly fresh, not restored. |
| `host-file` plus path/SHA-256 | Separate regular nonlinked file, bounded to 4 MiB and checked by exact bytes; read-only. |
| `host-directory` plus path | Explicit existing separate directory; contents are unmeasured and not claimed restored. |
| `external-volume` plus name | Existing daemon volume declared `external: true`, with `nocopy`; contents/existence remain unverified by render/verify/check. |

Host input paths must be separate from the prepared target, request and new runtime output. Materialized sources use their own kinds. Bind paths are absolute, with `create_host_path: false`; Compose must not silently create a missing mount directory. The operator must confirm `--local-bind-host true`: these paths must identify the selected daemon's bind host, accounting for any Docker Desktop integration. This assertion is not an independently verified remote-filesystem identity. Remote-context path equality does not establish equal bytes.

The generator does not change ownership/ACLs. Host UID/GID, private directory modes, image users and read/write permissions must be compatible; use an explicitly selected service user or prepare the correct host permissions through institutional procedures. A native config/image response cannot establish writable data or runnable services. Image-declared anonymous volumes and unselected external state need separate review. Preserved opaque database backups are not automatically mount-ready directories.

## Generate and verify before first startup

Keep the selected target API/watchers/maintenance commands stopped. These are documentation examples; they were not executed:

```powershell
$runtimeRequestPin = (Get-FileHash -LiteralPath data/installation-runtime-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageInstallationRuntime.js render --request data/installation-runtime-request.json --request-sha256 $runtimeRequestPin --output data/installation-runtime-2026-11-23 --all-processes-stopped true --local-bind-host true
```

Output must be a new directory whose parent exists and which is disjoint from the request, prepared target and external host inputs. Exclusive/private writes retain partial output on failure; no overwrite/merge/removal occurs. Success prints the **`runtime.json` SHA-256** and selected identities/gaps without printing environment values or host mount paths.

```sh
node services/api/dist/manageInstallationRuntime.js verify --request data/installation-runtime-request.json --request-sha256 LOWERCASE_REQUEST_SHA256 --directory data/installation-runtime-2026-11-23 --manifest-sha256 LOWERCASE_RUNTIME_SHA256 --all-processes-stopped true --local-bind-host true
```

Verification requires the explicit live request and its pin. It regenerates the expected bytes from current selected inputs without following a saved request back to old paths. It rechecks the complete prepared installation, request copy, Compose/empty-environment files, manifest/checksum, exact output entries and still-empty fresh state directories. API snapshot verification can temporarily create/release native data ownership metadata; this is not entirely write-free inspection. A used installation can legitimately no longer match this first-start contract.

| Runtime output | Meaning |
|---|---|
| `runtime-request.json` | Exact original private operator request, including environment values. |
| `compose.json` | Concrete Compose model with immutable image IDs/platforms, `pull_policy: never`, explicit values/mounts/dependencies and no build definitions. |
| `empty.env` | Exact empty interpolation-input file for the documented invocation. |
| `state/<id>/` | Only explicitly selected new empty data directories; contents become mutable when services use them. |
| `runtime.json`, `runtime.sha256` | Before-start manifest/checksum binding selected original, current target, request/recipe proofs, images/build bindings, state meaning and original gaps. |

The JSON model escapes every dollar in values for Compose so literal credentials and container shell expressions are not interpreted as host variables. Values in the retained request remain original. Compose's [config implementation](https://github.com/docker/compose/blob/main/cmd/compose/config.go) also re-escapes dollars in its serialized result, including JSON; native comparison expects that representation explicitly rather than guessing between literal and escaped credentials/commands. Unrecognized native representations stay unconfirmed. Configuration files mounted into containers are original bytes and use their own application semantics. Paths make this receipt specific to its selected host location: moving the target/runtime/request requires a new explicit render, not rewriting the receipt.

## Separate native configuration/image observation

```sh
node services/api/dist/manageInstallationRuntime.js check --request data/installation-runtime-request.json --request-sha256 LOWERCASE_REQUEST_SHA256 --directory data/installation-runtime-2026-11-23 --manifest-sha256 LOWERCASE_RUNTIME_SHA256 --output data/installation-runtime-check-2026-11-23 --all-processes-stopped true --local-bind-host true
```

The operator's Docker CLI/Compose plugin must be installed. The fixed native command uses explicit context/project/directory/file/empty-environment arguments and `compose config --format json`. Inherited `COMPOSE_*` switches are removed from its child environment. See Docker's [config command](https://docs.docker.com/reference/cli/docker/compose/config/) and [interpolation behavior](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/). Literal-value escaping, native JSON normalization and content-ID image references still require actual platform verification; none was inferred from source inspection.

The command first retains a bounded native `compose version --format json` response and reported version, then retains bounded **private** configuration JSON, compares selected service/configuration fields, observes each selected image's configuration/platform/ordered layers and checks daemon identity before/after. It repeats first-start verification afterwards. The independent `check.json`/checksum includes response proofs, unknown/missing/different states and original gaps. Exit 0 means only the selected configuration/image-response scope; exit 2 means it was not fully confirmed, and exit 1 means an error prevented a valid observation. No build, pull, load, container start, volume restoration or portal operation is requested. Version responses do not preserve the actual host binaries; native responses remain trusted observations, not attestation, and sequential checks are not atomic.

## Operator startup and remaining work

After actual validation in the agreed test window, the generated file is intended for an explicit operator invocation such as:

```sh
docker --context CHOSEN_CONTEXT compose --project-name CHOSEN_PROJECT --project-directory ABSOLUTE_RUNTIME_DIRECTORY --env-file ABSOLUTE_RUNTIME_DIRECTORY/empty.env --file ABSOLUTE_RUNTIME_DIRECTORY/compose.json up -d --no-build --pull never
```

This example **starts services and was not executed by the agent**. It is not called by any new workflow. Use the exact selected project/context/paths; inspect existing project resources and other writers first. Native startup outcomes/unknown effects and post-start container/configuration/image/build/service/portal observations still need a retained operational handoff. A generated recipe or successful `config` is not deployment success, and a check receipt does not automatically authorize startup.

Limits: 16 services, 128 environment variables/service, 64 mounts and ports/service, bounded arguments/strings, 256 KiB request and 4 MiB metadata/native stdout. Native stderr is bounded/discarded at 64 KiB. Native config has a one-minute cooperative/owned-child scope, the complete operation one hour. Cancellation terminates/awaits only its owned reader. Original preparation/image/snapshot bounds still apply. Windows ACL confidentiality, power-loss durability, external writer fencing and compatibility require separate verification. Keep all outputs private; selected originals and runtime/native JSON can contain secrets.

The separate [controlled startup workflow](deployment-startup.md) now connects this pinned first-start recipe/preflight to one new-project native startup attempt and retained uncertain-outcome/current-service observations in source. It reads exact private recipe copies, reuses the existing deployment collector after startup and never invokes a before-start data verifier on newly active data. None of that new behavior has been executed by the agent; actual compatibility, health, permissions and operational handoff remain open.
