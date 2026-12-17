# Installation capacity implementation — 12 November 2026

Status: **Unreleased source implementation; functional acceptance deferred.** This resumes the unfinished capacity changes retained in the working tree on 7 November. The separately reported ZAT request belonged to another project; SODPUB's nginx configuration remains at its prior bytes.

## Implemented scope

The [capacity contract](../architecture/installation-capacity.md) now connects an explicit version-2 research preservation request, the checked original API-data snapshot, selected environment inputs, research preservation headers, copied original packages and research installation preparation/verification. Original version-1 formats/defaults and finite standard bounds remain in source. Preparation derives its policy from the pinned preservation; unknown policy/schema combinations and research data under a standard parent are refused.

Research limits are 160,000 files/65,536 directories/64 GiB/128 MiB metadata for preservation and 320,000 files/131,072 directories/128 GiB/256 MiB metadata for preparation. Nested snapshot scope remains 100,000 files/32 GiB/64 MiB manifest. All independent per-object/path/profile/image limits remain. Explicit metadata ceilings cover initial and final reads as well as writes. Indexed expected-file lookups replace repeated full-inventory searches in both input verifiers. No inventory sampling or payload truncation is introduced.

The preservation request/template, result header and CLI summary identify the research policy. Preparation request flags and format remain original; the selected original determines the new header/summary/observation policy. Request/header/source agreement is rechecked on inspection. Existing ownership/barrier, no-overwrite, copy/receipt and original-source checks remain required.

## Observations and limits

On **12 November at 07:46:46 UTC**, native process/listener/claim inspection found no running selected SODPUB process, listener on ports 8080/5173, or API owner/maintenance/restore marker. The prior coordinated shutdown record remains retained separately. Source edits continued with development stopped.

Private before copies and observations are retained under `data/implementation-installation-capacity-2026-11-07/`; the directory name records when this unfinished increment began, not its completion date.

The full repository build and all workspace type checks completed with exit code 0. The existing OpenAPI exporter completed with exit code 0; the specification remains byte-identical at **2,322,404 bytes**, with no new/removed paths, schemas or modified prior operations. These commands compile/export existing source and do not exercise the new workflows.

At **07:57:05 UTC**, 64 private AST/raw-source observations matched the immediate prior build's before bytes, original standard constants/types, standard-specialized guard predicates, selected path/IO/target/ownership primitives, writer accounting and unaffected snapshot/native/container modules. The private inspection helper required printer/default-argument/file-name corrections before this final observation; those are recorded separately and did not require product-source changes. This is source comparison, not execution of the policy guards or behavioral equivalence testing.

At **07:57:37 UTC**, raw source/output inspection matched all four build manifests and **3,860 distinct files**. They share source SHA-256 `ba996cd2bdab24eafe64aecbeb4159418d486ce6c08c6a9a4556174c8ed3c085`, covering **1,254 files / 15,060,140 bytes**, with seven changed source modules and no added/removed build-input files. Documentation and the new request example are retained separately from that build-input scope. All local links in the selected documents resolve. All six package versions remain **1.145.0**; dependency/package files, development coordinator/observer scripts, license/notices, selected Docker/nginx/configuration files and the finalized source archive match prior hashes.

Native pre-start inspection at **07:58:35 UTC** found no Node process, development listener or owner/maintenance/restore marker. Normal `npm run dev` was then restored. At **08:00:38 UTC**, exactly one GET each to the existing `/health`, `/api/auth/config` and frontend `/` returned HTTP 200. Native process/listener observations agree with the same API owner before and after those reads; maintenance/restore barriers are absent. The controlled development process remains available for normal work. This is ordinary readiness only; no new endpoint/workload or browser acceptance is claimed.

No new preservation, inspection, preparation, snapshot, restoration, policy guard, CLI/help command, container action, browser flow or empirical comparison is run as a functional test. Compilation/source observations and ordinary development readiness do not establish default behavioral equivalence, large-installation resource capacity or successful recovery. Tests remain scheduled for **23–30 November** under the maintainer's instruction.

Native assembly/replacement/continuation and direct stopped-container collection still need explicit policy propagation before larger end-to-end deployment can be claimed. Whole bounded JSON metadata, available memory/disk, cooperative deadlines, external-service backup completeness and actual post-start behavior remain separate constraints. The finalized 1.145.0 archive is not repacked; public release publication remains separate.
