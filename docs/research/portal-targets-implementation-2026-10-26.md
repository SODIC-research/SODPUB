# Named portal targets implementation — 26 October 2026

Status: **Unreleased source programming; runtime checks deferred.** This increment connects explicit per-dataset CKAN/piveau configuration to the real publisher, queue-preflight and current-state reader paths. It supports the maintainer's real-portal delivery objective without conducting the separate scientific survey or calculating tool rankings. Actual functional/browser/Node/Docker/provider/recovery verification remains scheduled for 23–30 November.

The ordinary development session 8194 was polled live, then stopped through `q`; its output included a clean guarded reload followed by both children stopping and ownership release. Exit was zero. All executable source changes followed that confirmed stop. Twenty-four selected pre-change files and the stop observation are retained under `data/implementation-portal-targets-2026-10-26/`. No forced kill, manual data claim removal or recovery command was used.

## Programmed path

The [operator/workbench guide](../architecture/named-portal-targets.md) documents a bounded operator JSON catalog with environment references for keys, explicit CKAN licence/origin mappings and piveau catalogues. Original environment defaults remain for unselected jobs; named or explicitly pinned legacy choices cannot silently switch on configuration drift. No profile/secret definition is accepted over HTTP.

A shared pure contract, backend catalog/resolver/atomic-history module, protected GET/POST routes, bilingual workbench selector and OpenAPI definitions connect the flow. Each choice retains its original complete nonsecret profile alongside the fixed request ID, predecessor/configuration/catalog pins, actor/rationale and optional personal identity. Same-ID reconciliation returns current state without restoring an earlier target; pending work/target uncertainty blocks new choices. Post-commit audit is reported separately.

CKAN/piveau previews and executions now resolve the same stored target and include its binding in revisions/attempt evidence. CKAN's manual reader captures the selected configuration and six-file source under one lock; piveau captures selected configuration and local RDF before remote access. Named CKAN profiles supply exact licence mappings and their own extra-origin policy. Default service monitoring remains scoped to original environment targets and is labelled accordingly.

Source review also found that deriving a form's role capability from the workflow observation could erase that capability when the form itself became dirty. A shared authenticated-session capability now governs the new selector and CSV-hosting form. This fixes the source-level self-disabling dependency without claiming a reproduced browser scenario. Existing backend role/identity enforcement remains authoritative.

No new catalog/parser/resolver/selection/history/guard/client/fixture or portal function was called by the agent. The new Compose secret/profile overlay was not rendered or run. Source compilation/static evidence remains separate from actual interpretation, filesystem/native behavior, authorization and network/provider outcomes.

## Verification evidence

Implementation/builds were completed on **26 October**; the actual final file/artifact comparison and normal-development restoration were resumed on **27 October**. Fresh process/port inspection found no recognized development process, no listeners on 8080/5173 and no API ownership claim. No stale-claim recovery or process replacement was needed.

- `npm run build`: exit 0 on 26 October for core/API/worker/frontend/monitor and all four generated build records. The existing large frontend chunk warning remains.
- `npm run check`: exit 0 on 26 October across all five workspaces, including the monitor's existing JavaScript syntax check.
- Existing compiled OpenAPI export: exit 0. The new GET/POST share `PortalTargetsObservation`; explicit request fields, configuration/history/binding schemas and CKAN observation binding are present. No inspected local schema reference is missing.
- Actual static observation on 27 October: **48 selected fingerprints**, four new compiled core/API modules and **3,130 distinct source/output files** hashed against the current manifests. No selected source/output mismatch; source/output/identity digests are internally consistent and all four components share the same selected source inventory. Inspected local guide targets exist.
- Selected source: **1,012 files / 13,044,183 bytes**, SHA-256 `0617ddb6e50cb26991e60dc67d9945788ada41eda51e7d83d2b23e48697ee164`. Outputs: API 2,064 files / 12,122,526 bytes; worker 1,506 / 7,930,904; frontend 33 / 2,044,065; monitor 20 / 76,361. These are bounded selected build inventories, not installed-dependency, image or loaded-code attestations.
- The built frontend contains the new endpoint, form heading/marker and retained-intent prefix. Both locale sets contain the same **47 keys**. These are static asset observations, not browser rendering, form submission or recovery checks.
- Root package/lock, original Compose, four Dockerfiles and the earlier distribution/CKAN-origin overrides are unchanged. The named-profile overlay and placeholder examples are new explicit inputs. All six package versions remain 1.145.0; the finalized source ZIP retains SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`.

The private static recorder imports only Node filesystem/path/crypto utilities and never invokes product catalog/resolver/history/guard/client functions. Earlier compiler diagnostics are retained: the first core compile found a strict unknown-value narrowing issue, which was corrected; the first frontend check used the earlier compiled core export set and was repeated after rebuilding it. These are compiler observations, not runtime tests. Whole-tool delivery and live portal interoperability remain unproven.

On 27 October, the ordinary `npm run dev` coordinator was restored and reported Ready. Its actual API/frontend direct-child, listener and owner binding is retained privately in `development-running.json` and the current control record. `/health`, `/api/auth/config` and frontend `/` each returned HTTP 200. No new named profile/selection/parser/resolver/client/guard/fixture or portal path was explicitly invoked by the agent. This is normal startup evidence only; it does not validate the new configuration or selection behavior.
