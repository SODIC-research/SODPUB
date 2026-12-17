# XES process-observation adapter — 2026-10-24

## Scope

This **Unreleased source increment after finalized 1.145.0** connects the existing checked process-event exports to XES XML. The user's active instruction prioritizes technical implementation and defers tests. No export, XML validation, browser render/download or analysis import was executed. The [mapping and operation guide](../architecture/process-event-xes.md) documents the format, access, timestamp interpretation, ordering and complete-output bounds.

The same retained audit reader supplies single-case and explicit multi-case projections. The adapter groups selected cases as traces, including empty traces, keeps exact activity names and source-record identities/hashes, and preserves audit order within each trace. Global sequence remains an event attribute. Local retention time describes the audit observation; original retention text and optional canonical core-step time remain separate. No lifecycle interval, activity aggregation, actor, task duration or complete business-history assertion is added.

## Connected implementation

- A shared browser-safe format registry/type and separate `sodpub-process-xes-1` marker extend the existing process projection module. The JSON/collection artifact schemas retain their existing versions.
- A dependency-free API serializer constructs bounded UTF-8 XML, checks the complete source projection, escapes text and preserves whitespace through numeric attribute references. Forbidden XML characters, lone surrogates and unrepresentable dates refuse the whole format with 422; expansion beyond existing complete-output budgets returns 413 before a successful response.
- Both existing export endpoints accept `xes`. Source-store/head/hash, selection and auditor access remain shared. A single XES download additionally binds the requested case UUID; a collection binds its original selection digest.
- The common browser reader checks MIME, adapter/source/head/case/selection headers, exact bounded response length and complete-file SHA-256. Both bilingual panels expose XES alongside existing JSON/CSV buttons and explain audit-retention timestamps, empty traces, deferred import verification and representation refusal. Existing account/API/selection cancellation guards remain active.
- OpenAPI describes format enums, XML responses, schema/case headers and 422 behavior. The source inventory includes the new serializer. README, changelog and current architecture/status guides distinguish implementation from verification.

No dependency, root command, package version, license, release tag, portal configuration or finalized archive was changed. The independent service monitor from the preceding increment remains separately started and was not launched here.

## Format references

The public [IEEE Task Force definition page](https://www.tf-pm.org/resources/xes-standard/for-researchers/ieee-1849-2016-xes/definition) links an [XML schema](https://www.tf-pm.org/upload/1581071084733.xsd). That source was read for log/trace/event layout, attribute order, classifier scope and the absence of a target namespace. A bounded private copy and its hash are retained in the local evidence directory. The [Concept](https://www.tf-pm.org/resources/xes-standard/about-xes/standard-extensions/concept) and [Time](https://www.tf-pm.org/resources/xes-standard/about-xes/standard-extensions/time) references inform the name and observation-time mappings. The [XES 2.0 definition history](https://www.tf-pm.org/resources/xes-standard/for-researchers/first-xes/definition) documents empty traces. This source inspection is not schema validation, certification or proof of compatibility with every IEEE revision/importer.

## Observed compilation and static evidence

Evidence is under `data/implementation-process-xes-2026-10-24/`, outside public source packaging.

| Observation | Result | Limit |
|---|---|---|
| Full root `npm run build` | Exit 0, all five workspaces compiled | Existing Vite large-chunk warning remains; no feature execution. |
| Final API-only compilation after date-integrity edits | Exit 0 | TypeScript compilation only. |
| `npm run check` | Exit 0, all five workspaces | Types/syntax only; the subsequent API-only compilation includes the final unchanged-interface date guard. |
| OpenAPI generation | Exit 0 | Generated file inspected for both routes' three formats, XML MIME, adapter markers, case header and 422 description. |
| Nine static source comparisons | All unchanged | Two legacy serialization statement bodies and seven source-capture/selection/projection functions. This does not prove functional compatibility. |
| Versions | Root plus five workspaces remain 1.145.0 | No source release regenerated. |

The serializer is new; no expected/observed XML fixture or runtime round trip exists for this increment. Static comparisons use TypeScript syntax trees/source text, without invoking the adapter or process projection functions. `static-source.json` records the inspected API contracts, comparisons, reference hash, versions and command outcomes. Source/documentation fingerprints, relative-link inspection and archive-integrity observations are retained separately.

## Remaining verification

Deferred work includes actual single/multi-case exports, repeatability, empty/corrupt/oversized selections, text/calendar/encoding refusal, cancellation and concurrent append behavior, XML-schema validation, browser layout/downloads and importer behavior. An older frontend/API pair does not receive an implicit format fallback. Output checksums and selected source hashes do not independently establish a complete ledger chain, business semantics, scientific effectiveness or measured reviewer effort.

OCEL, a curated business activity taxonomy, independent broker traces, conformance/variant/duration analysis and the empirical study remain separate work. Ordinary API/frontend development was restored after source edits. Before startup, both standard ports, the separate monitor port and both selected ownership-claim paths were clear; the preceding coordinator had stopped cleanly. The new API and frontend were confirmed as direct children of the coordinated starter. Read-only API health/access-configuration and frontend GETs each returned HTTP 200. The actual control-session/PID/owner observations are retained privately in `development-running.json` and `data/local-development/current.json`. These observations do not test XES, execute a processing workflow or start the independent monitor.

Relative-link inspection covered 604 links across seven touched documentation files with no missing files. Twenty-one code/specification/documentation files have retained fingerprints. Eight package, lockfile, Compose, environment-template and Docker-build boundaries remain byte-identical to the preceding monitor increment. The finalized archive was rehashed and remains pinned to `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`.
