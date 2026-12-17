# Evidence profile implementation — 6 November 2026

Status: Unreleased implementation; functional verification deferred. Finalized 1.145.0 is not repackaged. The [operator/architecture guide](../architecture/evidence-profiles.md) describes the available choices and limitations.

## Problem and connected change

Source inspection found 1,170 literal base artifact roles and 1,103 direct JSON/text write calls across the seven evidence writers. Of those registered roles, 693 were under `api-router/`. These application/development references were included in every ordinary dataset package. This was a source observation, not an output measurement or user timing study.

The new explicit dataset scope omits 771 registered reference roles in nine named root directories, retaining 399 base roles plus applicable optional roles. Lazy factories wrap the existing writes rather than generating all reference values and deleting their files afterwards. All seven groups retain their order, checkpoint identities and returned context. Domain artifacts outside those reference directories remain, including generated plans whose existence does not establish completed operations.

The frontend selects dataset scope for a new upload; original retained requests and absent core/API/CLI choices preserve full scope. The optional choice is connected through original request hashing, job and execution retention, staged input bindings, per-writer reuse and reviewed replay. Current job/pending-upload presentation, bilingual input, optional OpenAPI fields and the existing standalone CLI expose the connected input. The old multipart upload route is unchanged.

Dataset manifests use `sodpub-evidence-package-2` and an exact scope descriptor. Full packages retain the legacy schema and declared role order. Manifest schema generation and package reading follow the selected requirements. The generated dataset-package README describes actual scope rather than repeating all development references.

Source inspection also found a pre-existing mismatch in reviewed replay: it looked for `improved/dataset.csv`, while the registered generated destination is `improved/dataset_improved.csv`. Replay inspection and replay execution now use the central registered original/result paths. No replay was run to verify the fix.

## Preserved controls and limits

CSV rules, values, review and scoring computations, normative/semantic assessment, approval and portal publication remain under their existing controls. Profile selection is fixed before processing, not an after-the-fact file cleanup or migration. Original absence is preserved when reconstructing a retained request; explicit full remains an explicit input choice. Older strict readers may reject the newly supplied optional field.

Both profiles can include private values and actor assertions. The reduced scope is not a public/redacted package, reduced normative requirements, a scientific quality score, empirical performance evidence or a surveyed-tool ranking. A successful writer observation in dataset scope does not assert production of excluded full-profile references.

## Static evidence and compilation

Private before copies and source-only observations are retained under `data/implementation-evidence-profiles-2026-11-06/`. The API/frontend had been stopped through the supported development coordinator with exit code 0; native process, listener and ownership observations confirmed their absence before source edits. No manual ownership removal or forced termination was used.

The private TypeScript AST observation compares all 1,170 moved literal role/path pairs in declaration order and all 1,103 transformed write calls against before copies. File targets, encoding arguments and value expressions remain matched, with one deliberate exception: manifest-schema generation now receives the selected profile. Two factories retain the original awaited file-read expressions using async callbacks. The original upload hash-array prefix is retained, with an optional tagged tail. These source comparisons do not establish runtime output equivalence, timing or compatibility.

The complete `npm.cmd run build`, workspace `npm.cmd run check` and existing compiled OpenAPI exporter completed with exit code 0. Vite built 437 modules in 5.32 seconds; its entry chunk was 984.31 kB (278.87 kB gzip) and the insight chunk 713.02 kB (165.59 kB gzip). These are compiler observations, not browser performance measurements; the large-chunk warning remains an optimization issue.

At **07:33:04 UTC**, raw filesystem/crypto inspection covered 3,783 distinct actual source/output files and all four build manifests. Their common source identity was `8e45d687358e7591152ef7372cd425cb1d7862bdc7cd71faa000c2003caab4a3`, covering 1,228 source files / 14,853,364 bytes. Source delta against the immediately preceding increment was 5 added / 31 changed / 0 removed files. All identity/group hashes, entry lengths, file totals and actual source/output bytes matched. The record retains 66 selected fingerprints and 29 compiled-module fingerprints, matching four German/English profile-text keys and resolving all inspected local documentation links/API schema references. OpenAPI changed exactly the existing `JobUploadRequest`, `JobUploadJobManifest` and `JobManifest` components, with no added/removed path or added component.

No new product CLI/help, package reader/guard, writer generation, upload, replay, browser or container operation was invoked as a test in this implementation interval. The existing API-specification exporter and normal development initialization may load pure metadata helpers; this is not a claim that no new source is ever imported. All six package versions remain 1.145.0. Package/lock, Docker/deployment files including `infra/docker/frontend.conf`, license/notice and the finalized source ZIP remain unchanged. The ZIP still has SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`.

## Final-window acceptance

Ordinary `npm.cmd run dev` was restored after a fresh native absence observation. At **07:35:23 UTC**, control terminal `90934` owned coordinator PID 19260, API PID 19532 and frontend PID 3932; owner ID was `0403d5b0-48b8-46cb-b687-0ed3f01af1b2`. Native process ancestry/listeners and ownership agreed, with no maintenance gate or restore barrier. Exactly one GET to each existing `/health`, `/api/auth/config` and frontend `/` returned 200. This is legacy development readiness, not browser interaction or profile acceptance. The current supported stop handle is retained privately in `data/local-development/current.json`.

Run complete old/default/full/dataset cases through API and CLI, including accepted/rejected decisions, meaningful/lexical CSV values, optional semantic shapes and quality/metadata/publication gates. Compare retained original requests, expected selected manifests, actual files/checksums and output equivalence where the scope is common; measure actual generation time and size separately. Exercise new/recovered browser requests, changed-selection rejection, strict old-client behavior, preparation/completion/checkpoint interruption and resumed input bindings. Check offline reviewed replay and the corrected improved-CSV path, snapshots/archive handoff, source/dependency/software preservation and Node/Docker behavior. Negative descriptor/path/schema/checksum and corrupt retained-state cases require runtime verification as well.

The technical tool, whole-workflow verification, real portal outcomes and scientific comparison remain open. The survey rankings must compare SODPUB and the other tools under the same explicit criteria; this implementation is not ranking evidence by itself.
