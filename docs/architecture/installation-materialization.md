# Prepare a new offline installation directory

The [explicit installation capacity contract](installation-capacity.md) now connects research preparation to the policy of its checked original preservation. The request/flags and standard version-1 procedure remain unchanged; research output uses a policy-bound version-2 header and larger complete inventory/metadata bounds. New runtime behavior remains unverified.

Unreleased after finalized **1.145.0**. A Node operator CLI now connects the [private preserved inputs](installation-preservation.md) to an explicitly new directory containing original evidence, mapped configuration/profile files and restored API data when present. **Source implementation/compilation is separate from runtime verification.** The agent has not run preparation, materialization verification, snapshot restore, image load or a new recovery scenario. See the [implementation record](../research/installation-materialization-implementation-2026-10-25.md).

This is filesystem preparation before first service startup. It does not load images, run Compose, create Docker volumes, restore external databases/portals or establish deployment readiness. Existing coverage gaps are retained. An operator must still select a compatible host, import/configure the intended software and collect actual post-start observations.

## Prepare the request and target

For a joint before-start candidate containing both this configuration/profile/data preparation and observed installed Node bytes, use the separate [combined native workflow](native-installation.md). It retains both originals, checks available build-source/version bindings and keeps this existing child format/ownership protocol intact. It does not activate copied configuration or run services; new joint behavior remains unexecuted.

Use the trusted compiled working tree and Node.js 22 or later. The CLI is not a web route and receives no Docker socket or credentials from frontend users. It adds no root npm alias/dependency.

Adapt the [request template](../../examples/deployment/installation-materialization-request.json):

- `preservation.directory` and `manifestSha256` select the exact original private package. Replace the placeholder hash. The directory resolves relative to the request file; moving the template requires updating it.
- `actor` and `rationale` are explicit operator declarations retained in the new attempt and any API restoration receipt. They are not authenticated signatures.
- `configurationTargets` maps **every** original configuration ID exactly once to a portable file path under `configuration/`.
- `profileTargets` maps **every** original profile ID exactly once to a separate directory under `profiles/`.

Targets reject traversal, reserved ownership/barrier names, duplicates, case collisions and overlapping file/directory destinations. Paths remain within the fresh output. No variable substitution, secret rewriting or path migration occurs inside original configuration bytes. For example, a copied Compose file can still contain paths relative to its original location; preparation does not turn it into a verified runnable deployment recipe.

Keep **all API/maintenance processes using the selected target stopped**, including restart policies/watchers, until preparation and pre-start verification finish. The original input must be a retained private package, not a live API data directory. An unrelated running installation need not use the new target. The required `--all-processes-stopped true` declaration belongs to this selected offline target and the existing restore/ownership protocol.

The output's parent must exist; its directory must be new and disjoint from the request/source package. Existing source/build/dependency directories, linked paths, claimed data/maintenance ancestors and existing output directories are refused. The CLI never removes a retained claim/barrier, reuses a partial target, merges a destination or cleans up failed output.

## Explicit commands

After editing a private request, for example under `data/`:

```powershell
$materializationRequestPin = (Get-FileHash -LiteralPath data/installation-materialization-request.json -Algorithm SHA256).Hash.ToLowerInvariant()
node services/api/dist/manageInstallationMaterialization.js prepare --request data/installation-materialization-request.json --request-sha256 $materializationRequestPin --output data/installation-target-2026-11-23 --all-processes-stopped true
```

These commands are documentation examples and were not executed. Success prints the exact **`installation.json` SHA-256**, target/installation identifiers, inventory counts, data restoration receipt and original gaps. Keep the manifest pin separately from the mutable directory.

Before the target API is started:

```sh
node services/api/dist/manageInstallationMaterialization.js verify --directory data/installation-target-2026-11-23 --manifest-sha256 LOWERCASE_INSTALLATION_SHA256 --all-processes-stopped true
```

Verification checks retained originals, mapped bytes, actual target data/receipt and complete inventory. Saved input paths are treated as data and are never followed to original external locations. API-data verification reuses the existing offline helper, which **temporarily creates/releases its ownership metadata**; it is not a completely write-free filesystem operation. Payloads are not repaired or changed. Present ownership or a restore barrier is refused. A target that has been started/used can legitimately stop matching this before-first-start receipt and needs separate operational observations.

## Prepared directory and evidence

| Path | Content |
|---|---|
| `preserved/` | Complete original private package, including original raw image archives, configurations, locked profiles, API snapshot and opaque files. Its original manifest pin is preserved and independently inspected. |
| `configuration/...` | Selected original configuration bytes at the exact mapped relative paths. |
| `profiles/...` | Original locked profile asset bytes directly inside the chosen cache directories. |
| `evidence/profile-locks/<id>.json` | Original profile lock files, kept separately from runtime asset names. |
| `api-data/` | New native API data directory restored through the existing snapshot implementation, only if the original package contains a snapshot. |
| `api-data/.api-data-restorations/<uuid>.json` | The existing restore tool's new receipt, bound to snapshot pin/operator declaration and checked before finalization. |
| `preparation-request.json`, `preparation-attempt.json` | Exact new request bytes and initial fixed-ID/time/original-package binding. |
| `installation.json`, `installation.sha256` | Final before-start mappings, byte proofs, original gaps, runtime context and full inventory. |

Image archive references point into `preserved/images/`; no duplicate second image copy, image load, retagging or container start occurs. Supplemental external backups remain opaque files in the copied original package. A mount mapping to an opaque backup is an artifact location, not a restored database directory or a mount-ready runtime resource. Mount references remain operator declarations.

For API data, the workflow calls the existing [new-directory snapshot restore and verify-restore](api-data-snapshots.md) operations. Their version check, exclusive ownership, exact payload comparison and interrupted-restore barrier remain in force. No alternative backup format or automatic data migration is introduced. Use the matching trusted SODPUB version when a retained API snapshot is present. Configuration/secret values, scientific decisions and payload paths recorded inside original files are not rewritten.

The final inventory covers empty directories and every original/mapped/restored file, including original package metadata and the new data receipt. Only root `installation.json`/`installation.sha256` are excluded to avoid self-reference; their bytes are bound by the independent manifest pin/checksum. Retained originals, expected mappings, data restoration and inventory are checked again before sealing. This is a sequential observation, not an atomic multi-resource commit or proof of loaded code/current service availability.

## Bounds, interruption and next steps

Preparation and verification have one-hour cooperative deadlines. Image inspection retains its separate bounded per-image deadlines. Large selections can reach these bounds depending on storage; no throughput guarantee is claimed.

The standard target permits **72 GiB**, 26,000 files and 14,000 directories, with 8 GiB/file, 768-character portable paths and 48 levels. Standard metadata permits 32 MiB and requests 256 KiB. The aggregate envelope accommodates the complete original package plus materialized configuration/profiles, restored API payload and receipts. The [explicit research policy](installation-capacity.md) derives larger aggregate/inventory/metadata bounds from the original preservation; per-object/image/target-path limits remain. Streaming writes use the remaining allowance; data restoration requires its known payload plus a reserved receipt/ownership allowance before it starts.

Exclusive creation/private modes/file sync reuse the existing helpers. Windows ACLs still require operator protection. Cancellation does not bypass existing data claims/barriers or delete a partial target. Failure exits 1; successful preparation/verification exits 0 for the declared before-start scope. An attempt or a restored data subdirectory without the final checked installation receipt is not a completed whole preparation. Keep partial output offline and prepare another new directory from the unchanged original package. The retained `preserved/` copy can be independently inspected where it completed.

Original private credentials/data remain unredacted. The package and target need protected institutional storage. Hashes and operator declarations do not provide anonymity, signatures, immutable custody or power-loss durability. Host Node/Docker binaries, unselected configuration, runtime interpolation, real mounted/external contents, image loading and actual service/portal behavior still need their own preservation/setup/evidence. Final-week recovery/API/browser/Docker/portal checks remain open in the [delivery plan](../technical-delivery-2026-11-30.md).

The separate source-implemented [controlled image import](installation-image-import.md) now connects prepared image archives to an explicitly selected daemon with tag-free streams, before-write records and independent current observation. It remains unexecuted and does not start services, resolve configuration or change the original preparation receipt. Actual runtime/handoff verification remains open.

The [explicit first-start Compose workflow](installation-runtime.md) now creates a separate concrete recipe from operator-selected service/environment/mount/dependency inputs and these pinned prepared paths. It preserves original configuration bytes and distinguishes restored, new and unmeasured state. Rendering/verification/native configuration observation remain unexecuted, and actual startup/permissions/health/external recovery still need their own evidence.
