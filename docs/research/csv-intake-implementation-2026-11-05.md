# Local CSV intake inspection: implementation record, 5 November 2026

Status: **Unreleased source implementation; new shared-parser/worker/client/hook/browser/resource/Node/Docker behavior unverified.** The [architecture](../architecture/csv-intake-inspection.md) defines scope and exact bounds.

## Connected implementation

- Extract original Node UTF-8/BOM, delimiter detection/validation and parser options into a pure policy module; preserve the native parser facade and complete row/width/writer behavior.
- Use the existing core-owned browser csv-parse distribution in a disposable worker. Hash the complete source, visit all logical records within explicit budgets, retain a small text sample and distinguish actual invalid input from limited/unavailable inspection.
- Add exact response/source/selection guards, one active worker, file/account/context lifetime checks, full deadline/termination handling and bilingual input previews with explicit shortening, original/internal header names and private report downloads.
- Bind any current preview's source proof to the actual reread upload bytes before retaining a request note or sending a POST. Preserve existing version-1 upload requests, source-bound intake, server validation, processing/review/publication gates and separate new-run/reconciliation choices.
- Update root README, changelog and delivery/status documentation. No dependency/workspace/package version/root alias, API route or Docker policy is added.

## Admission and verification boundary

After the day change the previous development handle **20092** was absent. Fresh native observation on **5 November, 07:34:29 UTC** showed no Node process or listener on 8080/5173, while the exact previous owner `15a10fe7-e868-43ee-b0c6-21e99fa5e45b` remained. No maintenance claim or restore barrier was present. Executable edits/compilation proceed with the API stopped; the retained owner is not treated as permission for automatic takeover. Its documented offline inspection/recovery is a separate operational step before development restoration. Private originals/admission evidence are retained in `data/implementation-csv-intake-2026-11-05/`.

Initial core compilation and frontend type checks passed; source review then made bounded delimiter sampling report a limit instead of silently scoring an incomplete candidate. Verification uses only existing compilation/type/syntax commands, the existing API specification exporter and builtin-only source/output/schema/crypto inspection. No new parser/worker/hook/preview/example or browser input was invoked for verification. Existing ownership inspection/recovery, if used operationally, is separate from testing the new feature.

## Completed compilation and static observations

| Existing command | Observed UTC completion, 5 November | Exit |
|---|---|---|
| `npm.cmd run build` | 08:16:33 | 0 |
| `npm.cmd run check` | 08:19:01 | 0 |
| `node services/api/dist/exportOpenApiSpec.js docs/api/openapi.json` | 08:16:45 | 0 |

Vite transforms 414 modules and emits a separate `csvIntake.worker-Dl4BBpdz.js` asset, reported as 56.65 kB. Its existing large-main-chunk advisory remains. This is build evidence, not browser loading, parser equivalence or resource/performance acceptance. The exported API specification bytes are unchanged; no path/schema is added or removed and all local references resolve.

Builtin-only filesystem/crypto/schema observation at **08:19:05 UTC** checked **3,618 actual source/output files**, **51 selected fingerprints** and **four changed/added compiled non-frontend modules**. All four component identity/source/output hash groups and file/byte totals agree with actual bytes. Common source: **1,174 files / 14,440,355 bytes**, SHA-256 `e0212ab4f9191812609efba3458147e066ed903075ca92d1a78e832ae909fd25`. Nine source files were added, four changed and none removed relative to offline journal inspection. Checked document links resolve; the existing eight operation kinds remain unchanged.

Earlier full compilation and raw observations also passed. Final source review clarified that the changed-file refusal refers only to the current attempt; earlier admission for the same fixed request ID remains separately inspectable. Development terminal **91774** stopped through supported `q` with exit **0**. At **08:12:43 UTC**, native observation confirmed no Node process/listener or owner/maintenance/restore claim before the final build. Its exact source and output observations above include that final bilingual message refinement. No new functional behavior was exercised.

Root plus five workspace versions remain **1.145.0**. Selected package/lock, licence/notices and Docker/Compose/Nginx/environment fingerprints are unchanged. The finalized source ZIP remains SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. No release/tag/push/image publication/repackaging occurred. Documentation refreshes are separate from these executable source observations.

## Guarded operational ownership recovery

The existing offline ownership inspector read the exact retained native owner and absent maintenance claim. Combined inspection revision was `e636902a8db4c8ba735d5d9b6ea16826b42c41102e8909f6d85b1f00b71b8920`; the original owner file was **218 bytes**, SHA-256 `5861f855d35ca7ec78167473752b6bc907c651e649152f2ff0646dac6eea7175`. Fresh native observation at **08:03:55 UTC** confirmed no Node process, original PID or development listener and no maintenance/restore barrier. The owner was the known last managed development instance, not an unidentified remote writer.

Under the maintainer's established guarded-restoration authorization, the agent performed the documented explicit offline recovery, with actor **Codex (SODPUB maintenance)** and an operational rationale. This was not an inferred new user statement or an automatic startup takeover. Recovery **`3b4f26f0-c2a5-440a-bb44-93d49fd5f67b`** returned phase **`recovered`**, receipt SHA-256 `ac8f973b2eb62a69aa4bb8d05f03c09350cb174999ae3caaf27d40c5f66c69ac`. The existing protocol retains exact original bytes and the receipt under the private API data root; no manual claim deletion, job repair, domain approval or scientific-data rewrite was used.

Existing offline inspection at **08:05:37 UTC** then observed both ownership slots absent. Native observation at **08:07:57 UTC** again confirmed no Node process/listener/owner/maintenance/restore barrier before the first ordinary development start. That instance later stopped cleanly as recorded above. Raw receipt-byte inspection confirmed both the complete retained receipt hash and reproduction of the original **218 owner bytes** with the original SHA-256. This is actual operational restoration evidence, not a functional/recovery test of the new intake feature. Fresh final admission at **08:19:09 UTC** again confirmed process/port/claim absence before the final ordinary start; no second ownership recovery was needed.

## Final ordinary development restored

The final existing `npm.cmd run dev` start rebuilt core and reached the coordinator's ready state. Terminal **6260** remains the actual control handle; use **`q` + Enter** for supported shutdown. Native observation at **08:22:25 UTC** bound coordinator **2580**, API **15792** and frontend **10840** to their direct parent hierarchy, active 8080/5173 listeners and API owner `bd2feb34-a88c-4ead-945d-b05297a0cad3`. Maintenance/restore barriers were absent.

Exactly one existing GET each to API `/health`, API `/api/auth/config` and frontend `/` returned **200**. Private `development-http.json`, `development-restored.json` and updated `data/local-development/current.json` retain actual state. Later source-triggered reloads can change API PID/owner; inspect current state instead of reusing those historical IDs. These observations establish ordinary development restoration; the new CSV parser extraction/browser preview/worker/input/download flows were not exercised as verification.

## Final-window acceptance required

Exercise native/browser parser equivalence for auto and all four explicit separators; exact UTF-8/BOM, quotes, quoted logical newlines, empty/header-only CSV, duplicate/empty/reserved labels, column positions, blank records, late syntax/width failures and lexical leading zeros/empty values. Exercise full scans with bounded display samples, surrogate pairs/control characters/escaped report sizes, empty-data counts, and distinct limit versus invalid outcomes.

Exercise complete-source hashes, changed same-name/same-size files, source change between preview/hash/multipart intake, fixed-ID new/resumed uploads, report reset, local private downloads and unchanged server checks. Exercise rapid file/option/account/credential/role changes, unmount, two clicks, cancel/timeout/worker errors/missing capabilities, actual worker-asset loading and full Node/Docker use. Verify all finite maxima and resource release without treating a sample as a complete check or a structural check as scientific/publication approval. No new functional/browser/recovery/container test, empirical result, survey ranking or benchmark has been run.
