# Combined offline Node/configuration/data preparation

The [native capacity extension](native-capacity.md) now carries the pinned installation policy through preparation, stationary/stopped evidence, explicit resume and controlled replacement/local history inspection. Research uses explicit version-2 evidence and selected larger bounds; existing version-1 procedures/defaults and the independent Node/software/controller limits below remain. New runtime behavior remains functionally unverified.

An explicitly prepared restored candidate can now participate in the separate [same-version native replacement workflow](native-replacement.md), bound to an original stopped run and exact API-data content continuity. Preparation does not start or replace a service by itself. New replacement behavior remains unexecuted.

Unreleased after finalized **1.145.0**. The operator workflow connects the existing [installation-input preservation](installation-preservation.md), [configuration/profile/data materialization](installation-materialization.md) and [observed Node-runtime capsule](node-runtime-preservation.md) to one new private candidate directory. It retains the original capsule, materializes the observed software, restores selected API data through the existing protocol and binds the child receipts to one request/operator/source identity. **Source implementation and compilation are separate from actual operation.** None of the new joint preparation, verification, capsule-copy, guard or CLI paths has been executed by the agent. See the [implementation record](../research/native-installation-implementation-2026-10-28.md).

This addresses the previous separation between prepared data/configuration and preserved installed Node bytes. It is a preparation workflow, not a service launcher, configuration translator, native compatibility check or replacement for the [Docker startup/lifecycle workflow](deployment-startup.md). The software/data do not become verified runnable merely by sharing a directory.

## Select the original inputs

Adapt the [request template](../../examples/deployment/native-installation-request.json) privately. Replace every path, zero hash, mapping and operator placeholder. The two input directories resolve relative to the request file. Their exact manifest SHA-256 values must have been retained independently.

- `preservation` selects a complete checked private installation package, including its original deployment observation, image archives, selected original configuration/profile assets, optional API-data snapshot, opaque backups and explicit gaps.
- `nodeRuntime` selects the complete observed Node capsule with actual installed dependency/interpreter files and logical internal-link evidence. Its selected component builds must include **API**, and its platform/architecture must match the host performing preparation.
- `configurationTargets` and `profileTargets` map **every** retained configuration/profile exactly once using the existing materialization schema. They do not substitute variables or change original secrets/paths inside those files.
- `actor` and `rationale` identify this new local operator assertion. Original input actors, identifiers and histories remain unchanged. The new Node preparation, derived materialization request and data restoration use the joint request's actor/rationale.

The selected Node capsule, preserved package and any retained API snapshot must have the matching SODPUB version required by the existing trusted restore tool. Every available captured image-build summary must match the selected Node builds' **source identity and application version**. A known mismatch causes refusal before output reservation. Matching source hashes do not establish matching compiler output, installed dependencies, OS, ABI, image contents or executable behavior.

Unavailable/invalid/not-applicable build observations remain listed in `withoutCapturedBuild`; they are not silently replaced with a match. With no captured image-build evidence, `imageSourceComparison` is explicitly `no-image-build-evidence`. The original incomplete-observation/configuration/mount/external-service gaps are retained. An absent API snapshot produces no restored API data and remains explicit in the result/binding. This is not an automatic discovery of omitted resources.

## Prepare a fresh candidate

The separate [native runtime renderer](native-runtime.md) now maps this exact candidate to explicit API/frontend process entries, data/profile paths, selected private configuration and role-separated resolved environments. It adds no automatic process execution or configuration rewrite to this preparation; all new rendering/bind/verification behavior remains unexecuted.

The separate [Node frontend server](native-frontend.md) now provides compiled-public-file serving and fixed-origin API forwarding for the prepared software tree. Select the frontend build as well as API when retaining the full native UI/API candidate. This serving component does not activate the copied configuration/data/profile paths or start the API; its runtime behavior remains unexecuted.

Use the current trusted compiled tree from `npm run build`. Keep all API/maintenance/service processes and restart policies/watchers that would use the **selected new target** stopped. The `--all-processes-stopped true` flag is the operator declaration, not a process scanner. An unrelated running installation need not be stopped for future operator use; the implementation agent separately stopped its ordinary development before editing executable API/core source.

The output parent must already exist. The output must be new, disjoint from the request and both input directories, outside the existing protected trees and not nested inside an earlier complete or partial joint preparation. Source/input/claimed/linked directories, existing output and reuse of a partial candidate are refused. No original claim or restore barrier is removed.

```powershell
$nativeRequestPin = (Get-FileHash -LiteralPath data/native-installation-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageNativeInstallation.js prepare --request data/native-installation-request.json --request-sha256 $nativeRequestPin --output /private/existing-parent/new-native-candidate --all-processes-stopped true
```

This is a documented command, not an executed example. Preparation checks both full originals, validates target mappings/source bindings/platform, and records the original request and fixed-ID attempt. It then copies the opaque Node capsule with its original manifest bytes, prepares a separate linked Node tree, and delegates selected configuration/profile/API-data restoration to the existing materializer. The original request/capsules and all child namespaces are checked again before the final parent receipt.

No package install, captured Node execution, application startup, Docker load/pull/build/up, portal request, automatic backup restoration or configuration activation occurs. The derived configuration/profile paths and restored data remain separately visible rather than being inserted into an arbitrary `.env` or launcher.

Retain the returned **`native-installation.json` SHA-256** independently. The result includes selected source/components, known image-build matches/unknowns, API restoration details and original gaps. `prepared-not-started` describes this preparation's actions; it is not an observation of every process on the host.

## Layout and independent before-start verification

The root has exactly seven entries:

```text
native-request.json             original request bytes
native-attempt.json             this joint operation's identity/declaration
materialization-request.json    derived, pinned existing-format request
native-installation.json        final parent receipt and child pins
node-capsule/                   complete original opaque Node capsule
node/                           prepared project/runtime and link receipt
installation/                   original preserved inputs, mapped configuration,
                                profiles, restored API data and data receipt
```

The nested Node capsule preserves the original identifier/actor/manifest, without reconstructing original raw link text or inserting physical links into its opaque payload. The `node` directory has its separate current preparation identity and relocated links. The `installation` directory keeps its existing full-inventory/materialization format, original package and gaps. Existing formats/count limits remain unchanged; the joint receipt binds the independently inspected child namespaces rather than flattening them into a weaker new inventory.

Before using the candidate:

```sh
node services/api/dist/manageNativeInstallation.js verify --directory /private/native-candidate --manifest-sha256 ACTUAL_NATIVE_INSTALLATION_SHA256 --all-processes-stopped true
```

Verification requires the pinned parent receipt, exact root layout and all original/derived request/attempt proofs. It checks the complete retained Node capsule, complete prepared Node tree and actual link targets/spelling, the existing complete materialized installation, original deployment/source/version bindings, consistent operator identities and original gaps. Original external source paths inside the retained requests are **data**; verification uses the retained child originals and does not reopen those source locations.

API-data verification uses the existing exclusive ownership mechanism, temporarily creating and releasing its metadata. Thus the joint verification is **not completely write-free**, even though it does not alter the restored payload, execute the application or recover ownership. A present claim/barrier or changed before-start payload causes refusal. The result states `verified-before-first-start`, `servicesState: not-observed`, and `compatibility: not-executed`. It does not prove current availability or permission to publish.

Node links retain the existing same-platform/architecture and permissions limits. In particular, moving a prepared Windows tree can invalidate absolute junctions. Keep the final target at its intended location. To prepare elsewhere, use the retained original package/capsule with an explicit new request and a fresh nonoverlapping output; do not rewrite the old receipts. Later application writes, installs or builds can legitimately invalidate a before-start inventory and need separate operational observations.

## Bounds, partial output and remaining scope

The outer operation has a **four-hour cooperative deadline**, a **256 KiB request** and **2 MiB root metadata limit**. Each nested preservation/materialization/Node path retains its own independent byte/count/path/serialized/deadline bounds. There is no disk preallocation or global filesystem quota: the installation can consume up to its existing 72 GiB bound, and the retained Node payload plus its prepared copy can each contain up to 16 GiB of logical file bytes, plus their bounded metadata. Original inputs occupy additional storage. Plan protected free storage accordingly; no throughput guarantee is made.

Cancellation is cooperative; already admitted metadata writes can finish. No partial output, completed child, API claim or restore barrier is automatically removed or retried. A valid child receipt without a final valid parent receipt is not a completed joint preparation. Keep interrupted candidates offline and use the existing official inspection/recovery procedures only where actually required. Prepare another new candidate from unchanged retained originals instead of merging/reusing the partial directory.

Private original credentials, restored data, installed package/support contents and source-location spellings are unredacted. Normal file modes/private-directory creation do not reproduce Windows ACLs or Unix ownership. Protect both originals and candidates institutionally. Hashes are not signatures, custody guarantees, an atomic multi-resource snapshot or proof of loaded bytes.

OS libraries/global npm, installed-vs-lock agreement, native-addon compatibility, arbitrary unselected configuration, real external services/volumes, configuration interpolation, actual startup/health/drain/recovery and scientific replay remain separate. No survey ranking or research outcome is computed. Functional/API/browser/Node/Docker/recovery verification is deferred to **23–30 November 2026**, as required by the [delivery plan](../technical-delivery-2026-11-30.md).
