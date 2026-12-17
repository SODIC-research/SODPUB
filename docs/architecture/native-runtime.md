# Explicit native API/frontend runtime configuration

The [native capacity extension](native-capacity.md) now carries the pinned installation policy through preparation, stationary/stopped evidence, explicit resume and controlled replacement/local history inspection. Research uses explicit version-2 evidence and selected larger bounds; existing version-1 procedures/defaults and the independent Node/software/controller limits below remain. New runtime behavior remains functionally unverified.

Unreleased after finalized **1.145.0**. This operator workflow connects the [joint native candidate](native-installation.md) to concrete interpreter/entrypoint/cwd/argument/environment definitions for API and [Node frontend](native-frontend.md). It resolves selected original configuration, actual data/profile bindings and declared OS environment values into private files. **Compilation and static inspection are separate from actual operation.** The new renderer/verifier/configuration parser/native-bind override has not been run by the agent as functional verification. See the [implementation record](../research/native-runtime-implementation-2026-10-28.md).

Rendering does not execute `launch.json`, captured Node/application code, a shell, npm, Docker or a portal request. It does not start services or restore data again. Controlled process startup and actual compatibility/readiness remain separate work. Existing before-start verification temporarily uses API ownership metadata; rendering/verification is therefore not entirely write-free, although restored payloads are not changed or repaired.

## Select the candidate and inputs

Adapt the [private request template](../../examples/deployment/native-runtime-request.json). Replace the path, zero SHA, actor/rationale and all installation-specific choices. `installation.directory` resolves relative to the request file and selects the exact independently pinned `native-installation.json`. All selected candidate/state consumers and watchers must remain stopped; the flag is an operator declaration, not a process scanner or ownership override.

The whole candidate and its retained originals/child receipts are checked. Both **API and frontend** builds must be selected. Platform/architecture/version and declared package contracts must match: `sodpub-api-native-1` and `sodpub-frontend-node-1`. Exact retained file proofs bind the interpreter, entrypoints, frontend helper/index/runtime hook and package declarations. These are declared capabilities, not proof of their behavior. Older capsules without the declarations are refused, not relabeled or upgraded.

| Request field | Explicit meaning |
|---|---|
| `data: restored` | Use the candidate's checked restored `installation/api-data`; refuse if absent |
| `data: fresh` | Create a new empty `state/api-data` under this separate runtime output; original restored data, if present, remain retained and unused |
| `profileId` | Exact retained materialized profile ID whose lock matches the retained API's official DCAT lock, or `null` for no explicit profile selection; no automatic fetch/readiness follows |
| `hostEnvironment` | Explicit existing OS keys to snapshot; allowed names are PATH, SystemRoot, WINDIR, TEMP, TMP, HOME, USERPROFILE, TZ, LANG, LC_ALL, LC_CTYPE, COMSPEC (case-insensitive whitelist) |
| `environmentFiles` | Ordered retained configuration IDs with explicit `dotenv` or `json` format; no format discovery or arbitrary external-file lookup |
| `environmentOverrides` | Explicit API-only literal/path overrides described below |
| `api` | Concrete literal bind IP, nonzero port and existing API shutdown deadline (1,000–300,000 ms) |
| `frontend` | Literal bind IP and a different nonzero port; fixed API origin is derived from the API binding |

Use the actual host key spelling; selected missing values refuse rendering. Windows operators should explicitly select required SystemRoot/TEMP/TMP/PATH inputs; POSIX choices differ. The template's PATH-only selection is not an OS-compatibility verdict. Host values are snapshotted before/after rendering. Before-start verification uses that retained snapshot, not a new ambient environment or an old source-file location. PATH executables, temp locations, global libraries/certificates/validators and other literal external paths are not preserved or probed by this step.

## Resolve private configuration

Each `environmentFiles` ID must be a retained mapped configuration file from the candidate, with exact bytes/hash. Formats are strict UTF-8. `json` is an object of string values; `dotenv` uses the current trusted tool's installed `dotenv.parse`, without applying values to the rendering process or expanding variables. Normal parser treatment of repeated raw assignments remains that parser's behavior; original bytes and observed parser main/package version/file hashes/Node context are retained. Colliding parsed names across selected sources/host keys and case variants are refused. Request overrides are the explicit replacement mechanism.

Examples of override values, to insert under environment variable names in `environmentOverrides`:

```json
{
  "SODPUB_AUTH_MODE": { "kind": "literal", "value": "principals" },
  "SODPUB_PRINCIPALS_FILE": { "kind": "api-data-file", "path": ".auth/principals.json" },
  "SODPUB_PORTAL_PROFILES_FILE": { "kind": "configuration", "id": "portal-catalog" }
}
```

Replace IDs/names with the actual documented API configuration. `api-data-file` requires restored active data and an existing fully checked relative file. `configuration` yields the exact retained mapped file path; `profile` yields the selected retained profile directory. Literal values are not interpreted as paths, URL interpolation or shell fragments; path bindings do not shell-quote a command string. Original configuration files are retained unchanged. Source/override/managed replacements record variable names and before/after value hashes in private provenance; values are present in private `launch.json`.

The framework owns these API values: NODE_ENV=production, PORT, SODPUB_BIND_HOST, SODPUB_NATIVE_RUNTIME_CONTRACT, SODPUB_DATA_DIR, SODPUB_AUTO_APPROVE=false, SODPUB_SHUTDOWN_TIMEOUT_MS, SODPUB_DCAT_PROFILE_CACHE, SODPUB_FRONTEND_HEALTH_URL and DOTENV_CONFIG_PATH. Request overrides cannot replace them. Values present in selected original files are replaced with recorded provenance. `profileId: null` removes a source cache setting instead of silently using an old Docker/host path. The frontend-health URL uses the selected frontend's `/healthz`; wildcard interfaces map to loopback for internal HTTP connections.

The API receives a pinned empty `empty.env` through DOTENV_CONFIG_PATH, preventing an additional implicit dotenv source at startup. Extra dotenv options/vault keys, Node preload/search/IPC variables and specified dynamic-library injection variables are refused. Native process execution is still unobserved: this policy does not attest every OS dependency, SDK default credential/configuration chain or later application-selected external validator. The frontend environment contains only the selected OS snapshot and NODE_ENV; it does not receive API configuration keys/secrets. Application authentication/role validation still belongs to the API.

The API entry now supports optional `SODPUB_BIND_HOST` (IP or `localhost`); absent values preserve the previous default listener. The native recipe uses concrete IPs. Optional `SODPUB_NATIVE_RUNTIME_CONTRACT` must match its declared contract. Existing supervised ready messages additionally report the actual bind address and contract; actual binding/IPC compatibility remains deferred verification.

## Render and verify before first start

Use the current trusted compiled working tree. The output parent must exist; the output must be new, private, disjoint from request/candidate, outside existing protected trees and outside prior complete/partial native candidates/runtime attempts. No existing output, claim or restore barrier is reused or removed.

```powershell
$nativeRuntimePin = (Get-FileHash -LiteralPath data/native-runtime-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageNativeRuntime.js render --request data/native-runtime-request.json --request-sha256 $nativeRuntimePin --output /private/existing-parent/new-native-runtime --all-processes-stopped true
```

This is documentation, not an executed example. Rendering validates the target/configuration, records request/attempt/host inputs, writes a shell-free two-process `launch.json`, creates only the chosen empty state directory, and repeats complete candidate/configuration/request/host checks before writing `native-runtime.json`. It records no successful process or portal outcome. Retain the returned exact final manifest SHA-256 separately.

```sh
node services/api/dist/manageNativeRuntime.js verify --directory /private/native-runtime --manifest-sha256 ACTUAL_RUNTIME_SHA256 --assembly /private/native-candidate --all-processes-stopped true
```

The explicit `--assembly` selects the actual candidate to inspect; stored source locations are not reopened implicitly. It must match the canonical location bound by the launch paths. Verification checks root proofs/layout, actual empty environment/state, complete candidate and child receipts, exact selected package/entry/file/permission contracts, original configuration/path bindings, observed parser context and reconstructed process/environment definitions. Changed parser/Node evidence refuses equivalence. Success is `verified-before-first-start`, with services state unobserved and compatibility unexecuted.

## Output, bounds and later lifecycle

The separate [foreground supervisor](native-start.md) implements an explicit future `start` action against a completely verified before-first-start candidate. It executes retained API/frontend code, records original-owner/private-ready observations and ordered actual-handle shutdown, and has its own pinned history-only inspector. Both retained packages require the newer supervision declaration. Its new paths remain unexecuted; a completed launch definition is not a successful startup. Keep runtime verification separate from history inspection after application data changes.

There are exactly seven root entries: `native-runtime-request.json`, `native-runtime-attempt.json`, `host-environment.json`, `launch.json`, `empty.env`, `native-runtime.json`, and `state/`. Restored-data mode leaves state empty. Fresh mode permits exactly one empty `state/api-data`. A source/host input change, failed child check, used fresh data or extra root/state entry refuses sealing/verification. Original candidates/configuration are not rewritten.

The outer operation has four cooperative hours; nested inspectors retain their existing independent bounds/deadlines. Request is **256 KiB**, root metadata/launch **2 MiB**, each of up to **8** environment source files **4 MiB**, resolved environment **128** case-unique keys, value length **8,192 characters**, and provenance **512** changes. Actual serialized limits can be reached first. Failed/cancelled outputs remain partial; a late admitted metadata write can finish. No automatic cleanup, retry, ownership recovery or launch occurs.

Private credentials, source locations and host/environment values are unredacted. Normal private modes do not provision institutional ACLs or signatures. The JSON is structured launch data, not an automatically executed script. API writes after a real start legitimately change the restored/fresh data and invalidate before-start checks; later lifecycle observations must remain separate. Actual bind behavior, parser fidelity, profiles/authentication, configured launch, OS/external-service compatibility and recovery remain for **23–30 November 2026** in the [delivery plan](../technical-delivery-2026-11-30.md).
