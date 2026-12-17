# Changelog

## Unreleased

- Reconcile older orchestration guides with the actual source: distinguish the original contract-only release from real version-1/version-2 Zeebe subscriptions, document the implemented report/writer checkpoints and correct per-version activation limits. Keep source implementation separate from deferred broker/recovery/equivalence acceptance; executable code and publication behavior are unchanged.

- Connect public CSV/Turtle hosting to a manual current byte-observation endpoint and publication-area selector. Bind exact original hosting receipt fingerprints, saved metadata, current source and nonsecret configuration before and after one bounded unauthenticated public GET, without holding metadata locks during the network read. Show current availability/complete-byte equality separately from historical upload outcomes, with stale-context diagnostics, cancellation/closing and private JSON export. Existing portal gate statuses, receipts, operations, uploads and approvals remain unchanged. Functional/API/provider/browser acceptance remains deferred.

- Add explicit fixed languages to imported-ontology literal assignments on primary and child/shared entities. Fresh assessments/revisions, retained review/application checks, CSVW string-plus-lang annotations, editable drafts/templates, model overview and actual RDF emission carry the qualifier. Support declared rdf:langString and an explicitly selected language-text representation under general rdfs:Literal, retaining declared and selected datatype separately. Missing required language or a different concrete datatype prevents approval; values remain unchanged. Introduce explicit language/applicability/RDF interpretation versions while preserving the default unqualified path and original ontology inspection/bundle bytes. Existing local name hints retain their lexical ranking algorithm; this does not implement scientific tool-survey rankings. Functional/RDF/browser/replay acceptance remains deferred.

- Add a standalone printable HTML handoff report from the explicitly loaded publication observation. The local export rechecks the existing observation/payload revisions, includes destination/configuration state, prerequisites, retained transfer history, selected-file checksums and the complete JSON representation with its hash. Escaped text, a restrictive document policy and embedded styling keep the report self-contained; the filename identifies the complete HTML bytes. Scope/busy/account/job/close guards prevent stale asynchronous downloads. No API/portal request, persisted server artifact, approval or publication is added. Export/printing/browser acceptance remains deferred.

- Connect publication prerequisites to consistent bilingual explanations and existing work-area navigation. The global summary, workflow steps and CKAN/piveau previews share metadata/reviewer/package/configuration/hosting/operation hints, with complete original codes retained in expandable diagnostics. Missing fields and reviewer roles use their existing labels. Repair the publication-history operation link to open the actual work area instead of only scrolling to an optionally hidden element. Readiness, signoff, publication and mutation implementations remain unchanged; browser acceptance is deferred.

- Reuse retained original ontology inputs from completed jobs through the existing ontology form. Add role-protected read-only compact-source and exact-record-pinned input endpoints, bounded/hash-checked frontend staging, cancellation and portable private JSON snapshots. Downloaded input can be read on another installation, with shared exact shape/base/content/import-identity checks and explicit file-origin labels. Apply Turtle, base IRI and interpretation mode explicitly, then use the ordinary fresh preview/reviewer confirmation/import flow. Bundles are excluded from single-input transfer and rebuilt explicitly from originals. No source approvals or model assignments are copied; functional/API/browser acceptance remains deferred.

- Extend direct job-to-job input reuse to all six modeling-template kinds through current server-owned drafts. Reads require matching access ownership, source context and stable checkpoint revision/version around the source-column read. Existing explicit column/class/identity bindings and fresh-target adoption remain; normal model assessment/acceptance is still required. Add cancellation and an embedded source browser that avoids nested form submission. No new API route, dependency or npm alias; functional/browser verification remains deferred.

- Reuse saved metadata and curated column mappings directly from another completed job. Both existing template panels now offer a paginated source selector and load bounded, revision-labelled saved input through existing authenticated read endpoints. Explicit field/column selection, target checks, fresh confirmation and ordinary saving remain required; source approvals and private unfinished checkpoints are not copied. No new API endpoint, package dependency or npm alias is added. Functional/browser verification remains deferred.

- Bind the prepared Docker verification workflow to the software actually selected by that run: unique image tags, built image IDs, complete host source observations and retained original API/frontend build records across start/recreation/audit/final stages. Changed image bindings or source inputs prevent success. Docker version/context and the API-container Node command runtime are recorded; image-archive/installed-package acceptance remain separate. Existing fixture cases and container/volume/network cleanup remain; the new observations have not been executed.

- Connect source retention to the prepared verification entry: one shared collector writes the existing source ZIP/manifest/checksum format for versioned releases and fresh private verification runs. Selected source bytes are pinned before commands, reread during packaging and checked again with the retained archive before success. Root/workspace data and existing private/generated exclusions remain; partial failures are retained. This is unexecuted Unreleased preparation, not a replacement or publication of the finalized 1.145.0 archive.

- Added one technical verification entry through the existing research runner. It reuses current suites, records separate command logs/outcomes, keeps fresh run/evidence/profile directories, retains build/source identities and leaves failed, interrupted and prerequisite-blocked steps visible. The Docker harness accepts the shared test-output root while preserving its default. Selected locked profiles flow through existing API/connector/browser fixtures, with optional retained local import. Complete before/after source and build-output inventories detect changed, added and removed files; existing semantic fixture artifacts are retained in the run. The entry is prepared for the final verification window; no new tests or acceptance results are claimed.
- Closed the remaining research-capacity connection in controlled Docker replacement: pinned origin/candidate policies, complete source/pass/snapshot copies, receipt-bound candidate inventories, pre-write rechecks and local result/admission-prefix/adoption history readers now use the selected bounds. Standard formats remain; research-to-standard downgrade is refused. Existing-container stop/resume remains state/identity based. Compilation is separate from deferred Docker/recovery acceptance.
- Consolidated the README roadmap into two remaining completion blocks and seven implemented areas. Added one operator path for dataset publication and installation handoff; detailed source histories remain in the implementation-status document.
- Direct stopped-container API-data capture now accepts an explicit pinned research request. Strict version-2 attempt/pass/result scope binds the selected capacity through both complete TAR streams, bounded PAX/header/inventory envelopes, private staging and ordinary snapshot normalization. Local inspection requires matching request/pass/result/snapshot policies and canonical profile-bound revisions; standard formats/defaults remain. Original archive/client-close/source/history protections remain in source. Docker replacement/continuation capacity and functional/resource/recovery acceptance remain open. See [scope](docs/architecture/container-capacity.md).

- Native capacity now follows the pinned child installation through shared parent/child header reads, preparation, stationary evidence, stopped data revisions, explicit resume and controlled replacement/local history inspection. Research stationary/continuation/admission records use strict version-2 policy binding; a research candidate can replace a standard predecessor, while research-to-standard downgrade is refused. Exact original-file continuity and one bound new restoration receipt remain required. Standard contracts and controller ownership/drain remain in source. Direct Docker lifecycle alignment and functional/resource/recovery acceptance remain open. See [scope](docs/architecture/native-capacity.md).

- Explicit research capacity now propagates through complete private installation preservation and new-directory preparation. Version-2 preservation requests/headers retain policy and original data pins; preparation derives capacity from its pinned original and verifies agreement. Selected research inventories account for preserved environment/data and the separately restored payload, with bounded metadata reads/writes and indexed expected-file lookup. Original standard bounds, version-1 fields and preparation request flags remain. Native lifecycle propagation is extended separately above; direct container propagation and functional/resource/recovery acceptance remain open. See [scope](docs/architecture/installation-capacity.md).
- Offline whole-data snapshots now have explicit standard/research capacity policies. Default version-1 bounds/fields remain; opt-in version 2 binds research capacity to preview/source revision, canonical manifests, complete copy/inspection and restored-content/receipt verification. The Node CLI accepts capacity for preview/create only, with manifest-derived restoration. The new receipt observation allowance admits no arbitrary payload extras. Combined preservation/preparation is extended separately above; direct container/native lifecycle capacity and all new large-inventory/resource/recovery behavior remain open. No snapshot command is executed as acceptance. See [scope](docs/architecture/snapshot-capacity.md).
- Development automatic reload now checks accepted source/core-output contents after filesystem notifications, using a stat cache and streaming hashes. Unchanged content no longer directly requests an API replacement; manual reload retains the original drain/ownership protocol, and stopping during initial source observation prevents later process launch. This follows repeated ordinary reload observations without content differences. Syntax checks and normal restoration are separate from deferred filesystem/lifecycle acceptance.
- Private working-output revisions now wrap direct/queued metadata materialization with complete bounded before/after file inventories, independent checked/deduplicated blobs, possible-write markers and retained outcome records. Original materialization/checkpoint/approval statements remain in place; background operation IDs are linked. Auditor-protected history/content inspection and a bounded bilingual editor panel distinguish retained metadata, unreadable/incomplete attempts and actual retained-content checks. No automatic restoration, old-history backfill, evidence pruning or portal retry is added. Function/output scope and independent backup limits remain explicit; all new runtime/API/browser/recovery behavior remains unverified. See [scope](docs/architecture/working-revisions.md).
- Metadata materialization now renders original HTML/PDF reports through the existing owned calculation controller as a sixth fixed method. Original templates/drawing statements are shared with existing file writers; the new buffer path has output limits and input/byte/hash admission. Parent paths, artifact capture, HTML-then-PDF writes and later official-validation/approval order remain. Both documents render before report replacement, while earlier metadata effects and fresh PDF metadata remain explicit. Bilingual status labels and source contracts are connected; functional/output/resource/browser/Node/Docker behavior remains unverified. See [scope](docs/architecture/report-computation.md).
- Complete explicitly selected local RDF composition now uses the existing semantic child/controller as a fifth fixed method. The original full graph algorithm and budgets remain unchanged; result admission checks selected components/policy/report structure and reconstructs original typed domain rejections after actual close. API locks, authoritative previews, receipts and publication gates remain in their original scope. The bilingual service dashboard labels this method. Functional/output/queue/resource/recovery/browser and Node/Docker behavior remains unverified. See [scope](docs/architecture/composed-computation.md).
- Bounded semantic calculation admission replaces the API's unbounded tail with one active slot, eight FIFO waiting slots and a 30-second monotonic waiting deadline. Existing handlers preserve typed capacity denials; official profile sources are read after admission, and denial is not recorded as a failed official assessment. The protected service response and bilingual dashboard expose queue/process metadata; profile monitoring checks locked source integrity without graph construction. No automatic mutation retry is introduced. Functional, resource, recovery, browser and native/Docker behavior remains unverified. See [scope and limits](docs/architecture/computation-admission.md).
- Selected-language catalogs now separate authoritative German/English text while retaining existing module exports as compatibility references. Initial bootstrap and latest-selection language switching keep catalog loading separate from job/authentication decisions and mounted editor state. Existing status/operation views use already loaded groups; standalone synchronous translator calls require explicit preloading. Original literal text/order and generated term expressions are retained in source. Browser/race/continuity/performance and Node/Docker asset serving remain unverified. See [scope](docs/architecture/locale-loading.md).
- Deferred workbench code now groups eighteen original review/metadata/semantic/publication editors behind four dynamic modules. Existing editor props, keys, dirty/action guards and area mounting remain in the shell. Local pending/error boundaries preserve unrelated areas; actual draft/workflow targets remain inside their loading boundary. No automatic reload, mutation retry or failed-form recovery is implied. Browser/continuity/performance and Node/Docker serving remain unverified. See [scope](docs/architecture/workbench-areas.md#deferred-domain-modules).
- Profile-aware expert views now show the selected dataset/full scope and skip six intentionally omitted development-reference report requests, with neutral explicit omission labels. Available domain reports, run logs and old/full profile behavior retain existing demand conditions. No new API or dependency is added; browser/request/context behavior remains unverified. See [implementation](docs/research/evidence-profile-workbench-implementation-2026-11-06.md).
- Selectable dataset/full evidence scope connects new frontend uploads, original request/job/execution bindings, staged writer reuse, manifest/schema/reader and reviewed replay. Lazy writes omit 771 registered development/reference roles in dataset scope; 399 base roles remain before optional roles. Old absent choices retain full scope; no package migration or redaction is implied. Standalone CLI accepts the optional profile. Reviewed replay now uses the actual registered improved-CSV path. Source counts are not performance/output measurements; new functional/browser/API/CLI/replay/Node/Docker behavior remains unverified. See [scope](docs/architecture/evidence-profiles.md).
- Independent archived-case handoff: exact original receipt/historical-assessment bytes and selected ZIP proofs, one auditor-protected companion read and a guarded bilingual browser download. The Node tool checks complete stored/deflated ZIP records, actual contents/CRC/hash/inventory, and current input/software; it can create an exclusive new private copy with original artifacts and separate start/completion evidence, then inspect every prepared file later. Partial attempts retain their files without success or automatic cleanup. This is selected output preservation, not installation restore, fresh semantic validation, dependency closure or workflow replay. New functional/browser/ZIP/filesystem/recovery/Node/Docker behavior remains unverified. See [scope and limits](docs/architecture/archive-case-handoff.md).

- Reusable semantic modeling input in all six existing editors: private projected templates, complete distinct source-to-target column maps through conditional/nested/own-key/reference structures, explicit current primary-class import and prefix/key/parent/target bindings. Fresh kind/job/revision/account context precedes normal input restoration; rationale, prior assessment/confirmation/removal and old editing selection are not carried as accepted evidence. Exact original-byte private notes plus a read-only current-code inspector preserve the input transition. No model save, ontology/approval transfer, API/schema or dependency is added. Functional/browser/resource/recovery/Node/Docker verification remains deferred. See [scope and limits](docs/architecture/modeling-templates.md).

- Explicit updates of an existing predecessor CKAN/piveau record: original attempt/source/declaration/destination/identity/owner/baseline pins, fixed-intent local selection and shared record locks now connect current-job publishers and readback to the stable earlier record. CKAN retains unrelated metadata/resources while checking managed associations; piveau compares complete bounded RDF and gains an own-ID pre-PUT owner check. Attempts retain selection and optional checked post-success baselines; complete private history/download and a current-code Node inspector preserve original proofs without claiming live reproduction. Five steward/admin API paths, schemas and bilingual guarded workbench controls are connected. New functional/browser/portal/concurrency/recovery/Node/Docker behavior remains unverified. See [scope and limits](docs/architecture/portal-record-updates.md).

### Added

- Explicit completed-job predecessor declarations: original-source/parent/head bindings, fixed-intent append-preserving history, copied historical ancestor snapshots, one-to-one job nodes, cycle/depth limits, correction/independence and separate original-request lookup. Manual bilingual workbench controls join existing unsaved/busy guards, retain request intent before PUT and verify complete private history bytes/prefixes on download. A read-only current-code Node inspector checks an external file pin and actual input/software stability. Four steward/admin API paths and generated schemas describe the workflow; no portal identity, CSV/model or approval transfer. New behavior remains unverified. See [scope and limits](docs/architecture/dataset-version-links.md).

- Reusable metadata and curated column-mapping templates, separate from same-job draft recovery. Explicit field/group and one-to-one column-pair selection, exact unique-label suggestions, current target eligibility, fresh owner/revision context reads and unconfirmed local editor adoption preserve normal save/approval gates. Paged search avoids complete nested option lists. Private notes retain exact template bytes and full before/after input; a read-only Node inspector checks an external pin and reconstructs the transition with actual software/input proofs. No new API, dependency, root alias, version, Docker or automatic lineage/approval transfer. New behavior remains unverified; see [scope and limits](docs/architecture/authoring-templates.md).

- Original-to-original CSV change comparison before job creation: exact revision-bound earlier source reads, complete lexical tuple/multiplicity comparison, explicit composite key pairs and unavailable matching for empty/duplicate keys. Shared bounded method/report guards, disposable worker, bilingual current/historical UI, private JSON, upload-byte agreement and checked acceptance annotation connect the workflow without automatic lineage/model/approval transfer. A read-only native reproduction CLI checks both originals, report revision and current software/input proofs. Two steward/admin GET endpoints and generated OpenAPI describe source access. New comparison/reader/browser/CLI/resource/Node/Docker behavior remains unverified. See [semantics and limits](docs/architecture/csv-change-comparison.md).

- Optional local CSV intake inspection before job creation: shared original UTF-8/delimiter/structural policies, complete bounded worker parsing with full source SHA-256, small lexical data/header samples, explicit invalid/limited/unavailable states and bilingual private report controls. Source/selection/account lifetime guards and actual reread-upload hash comparison preserve original fixed-ID intake semantics. No data conversion, new dependency, request version or API route. Native/browser/parser/resource/Node/Docker behavior remains unverified. See [scope](docs/architecture/csv-intake-inspection.md).

- Complete offline CSV review journal inspection: require an external snapshot SHA-256 and exact original CSV/proposals, verify every original UTF-8 file and page/request/hash-chain binding, reconstruct accepted/rejected/explicit-pending/untouched choices and a deterministic lexical draft-state digest. Check compilation/dispatch relationships and optional separately preserved sealed-receipt equality; report historical admission separately from unassessed current execution. A strict read-only Node CLI and researcher command catalog entry add no endpoint, dependency, root alias, restore/import or data mutation. New runtime/resource/Node/Docker behavior remains unverified. See [method and scope](docs/architecture/csv-review-journal-inspection.md).

- Server-retained paged CSV review discovery, independent of local browser notes and complete job-label inventory. Checked owner-filtered original intents, stable revision-bound pages and unattributable-prefix reporting connect deliberate global/selected-job reopening without copying or submitting choices.
- Complete private review-journal JSON exports at an exact original source and saved head, with fresh full journal replay, twice-read original-file checks, raw UTF-8 file proofs and bounded browser length/hash/context verification. Preserve original actor/custom-value evidence privately; original CSV/proposals, executor state and software require their separate preservation. Three read-only API paths and bilingual controls are connected. Functional/browser/storage/resource/Node/Docker verification remains deferred; see [scope](docs/architecture/csv-review-resumption.md).

- Source-bound paged CSV review workspaces: bounded original/actual-ledger pages, immutable per-account/shared-scope draft journal with explicit pending choices and exact-head/request reconciliation, local page/request/history recovery and confirmed full review compilation. Use the existing job lock, source/preparation/CSV checks and executor; retain a unique workspace/request/decision binding in the sealed submission and evidence package. Distinguish known pre-dispatch refusal, unknown effects and matching historical admission; preserve classic draft access. Align review receipt/offline replay bounds. New runtime/persistence/recovery/replay/browser/Node/Docker paths remain unverified. See [scope and limits](docs/architecture/paged-csv-review.md).

- Paged job discovery with complete indexed title/filename search, status filters, creation ordering, revision-bound cursors, explicit unavailable candidates and index timestamps. Add bounded read-only catalog/current-job GETs; poll the full selected job independently of page membership. Preserve complete optional global draft/collection label scope and await actual job selection from dashboard/draft navigation. New runtime/concurrency/limits/global/browser/Docker behavior remains unexecuted. See [scope](docs/architecture/paged-job-inventory.md).

- Source-bound fixed-ID CSV admission: shared strict DTOs/pins, bounded multipart POST, pinned read-only GET, retained original request/source/actor/policy and immutable dispatch controls. Exact-ID reconciliation never enqueues again after a dispatch marker; explicit pre-dispatch continuation checks only allowed complete preparation remnants. Connect browser pending requests, bilingual inspection/restoration/export and guarded existing-job selection, with no automatic POST retry or legacy fallback. Update API contract/OpenAPI; preserve legacy upload, execution/publication gates and 1.145.0 release bytes. New API/client/recovery/browser/Docker paths remain unexecuted. See [protocol and limits](docs/architecture/bound-job-uploads.md).

- Connected root job/review workspace: serialized inventory reads with a coalesced invalidating successor, settlement-based polling, bounded contextual structural reads and linear complete original-decision joins. Preserve honest last-known selection and add guarded read-only review retry. Separate confirmed upload/review acknowledgement from later list failure; retain unknown effects, prevent immediate duplicate dispatch and avoid automatic POST replay. Extract shared frontend JSON transport while retaining existing insight read limits. No backend/API/dependency/version/container-policy change. New client/guard/hook/browser/mutation/resource behavior remains unexecuted. See [scope](docs/architecture/job-workspace.md).

- Demand-scoped workbench report loading with an instance-bound FIFO, queue-inclusive deadline, bounded JSON/status/redirect handling, cancellation and render/post-decode context checks. Load graph/diagnostic/readiness/research reports in their actual views; retain saved metadata's ordinary completed-job scope. Add bilingual per-request states and guarded explicit refresh. No automatic retry, approval, scientific score, backend/API/dependency/version/container-policy change. New reader/pool/hook/UI/resource/auth/continuity behavior is unexecuted; browser acceptance deferred. See [scope](docs/architecture/insight-loading.md).

- Connected dataset work areas: separate metadata, semantics/RDF and hosting/portal editors with a bilingual navigator, expert tabs and shared draft/workflow focus navigation. Defer optional editor groups until first entry, retain opened component inputs across area/mode switches, reset on dataset/access change and include reciprocal portal-form changes in existing dirty guards. Preserve normal metadata/RDF proposal, approval and publication actions. No backend/API/dependency/version/container-policy change. New UI/hook/access/resource/continuity behavior is unexecuted; browser acceptance deferred. See [scope](docs/architecture/workbench-areas.md).

- Explicit interrupted-activation adoption: retain original cutover/replacement/startup admission and complete historical snapshots even when later final reports are absent/torn. Bind current exact containers, reconstructed services/builds, API-data environment/mounts and public frontend build without reopening live data or repeating restore/start. Separate new activation, explicit original-intent completion and read-only active observation, with private journals, source/software checkpoints and offline inspection. Existing cutover CLI extended; no public API, dependency, version or Docker configuration change. New guard/reader/HTTP/CLI/Docker/example paths unexecuted. See [scope](docs/architecture/activation-adoption.md).

- Explicit continuation of an interrupted freeze under a new version-2 request/attempt, while version-1 fresh-start requirements stay strict. Select and retain the immediate old control prefix, preserve an opaque unconfirmed final stage/report, bind the original stop authority to the same exact new stop/container set and require stopped previous controllers plus the expected live held-maintenance lineage. Execute a new normal controlled stop and fresh capture; do not reuse partial archives or relabel historical outcomes. Check selected inputs at action checkpoints and preserve continuation metadata through ordinary frozen-parent inspection/activation copying. Add local preview and `continue-freeze` commands plus an unexecuted request template. No automatic retry, process takeover, claim recovery, deletion, migration or dependency change. New producer/guard/parser/reader/CLI/HTTP/Docker/example behavior remains unexecuted. See [scope](docs/architecture/freeze-continuation.md).

- Connected two-phase Docker maintenance/cutover coordinator: request and observe exact gateway maintenance/HTTP drain, stop the old explicit container set and capture its API data; then independently prepare a candidate and bind that complete frozen parent to strict replacement/current Docker observations, matching public frontend build and observed routing activation. Preserve ordered parent stage proofs, complete selected snapshot payloads, original policy/controller identities and independent child journals. Reuse the normal selected-service state computation for retained inspection; keep endpoint-instance ownership and external dependencies operator-reviewed. Add local-only complete/prefix inspection, strict private CLI and unexecuted phase templates. Late failure does not imply maintenance or absent effects; no automatic retry/rollback/cleanup, external-state restoration or data migration. New coordinator/guard/reader/HTTP/CLI/Docker/example behavior remains unexecuted. See [operation and scope](docs/architecture/deployment-cutover.md).

- Independent stable Node frontend gateway using the existing compiled API/core distribution, with explicit frontend slots and a separate control key. Hold new traffic in maintenance, drain original per-target streams and require a current same-head authenticated gateway observation before committing activation. Retain immutable numbered requests/records, hash-linked append-only commit selection and original admission evidence; expose separate process health, route admission and actual process/adoption status. Bound uploads/concurrency/deadlines, stream MIME/body/authentication transparently, strip control/untrusted forwarded headers and avoid retry/failover/rollback. Add private initialization/serve/inspect/status/apply CLI, unexecuted templates and a standalone optional Compose file with no API data/dependency/socket. No new dependency/workspace/root alias or version change; new gateway/reader/guard/HTTP/CLI/Docker/example behavior remains unexecuted. See [operation and limits](docs/architecture/frontend-gateway.md).

- Explicit same-version Docker candidate replacement joining a complete stopped-container capture, exact snapshot-bound restoration and a different new project on the same selected daemon. Reuse the ordinary strict no-build/no-pull first start after fresh bracketed predecessor identity/content checks; preserve original bytes plus one verified restoration receipt. Retain complete origin history/payload, selected candidate/controller proofs, admission/possible-effect records and an independent normal child startup/lifecycle. Add local-only selected-history inspection, a strict private CLI and an unexecuted request template. No old-project mutation/deletion, automatic retry/rollback, routing switch, external-state restoration, dependency or version change. New guards/readers/CLI/Docker/example paths remain unexecuted. See [scope](docs/architecture/deployment-replacement.md).

- Direct API-data preservation from an exact stopped Docker container: bind a complete original stop lifecycle and same-version Docker build, verify current project/API/environment/mount identities around two bounded TAR content streams and retain complete private source history. Reject unsafe/unsupported paths, links, special/sparse entries, incomplete framing and resource overflows; keep differing and unassessed outcomes explicit. Normalize a confirmed private staging copy through the existing owned version-1 snapshot producer rather than relabeling container consistency as a local owner claim. Add local history/snapshot inspection, strict private capture CLI and an unexecuted request template. No container start/stop/exec, claim removal, retry, cleanup, dependency or image change. New native/parser/capture/restore paths remain unexecuted. See [scope](docs/architecture/container-data-snapshots.md).

- Explicit native candidate replacement from an original confirmed stopped continuation to a separate restored API/frontend installation. Preserve all old API file bytes/directories and admit only one independently checked new restoration receipt; bind original/new source identities, request base/canonical paths and observed controller software. Retain private attempt/admission/possible-effect and parent/child history records, recheck continuity before first child spawn and reuse existing ownership/IPC/drain/continuation rules. Add history-only inspection, strict private foreground CLI and an unexecuted request template. Existing first-start/resume checks remain strict. Same declared version/platform only; no data transformation, Docker replacement, routing change, automatic retry/rollback or ownership recovery. New runtime/CLI/inspection/example paths remain unexecuted. See [scope](docs/architecture/native-replacement.md).

- Explicit retained instance Turtle hosting connected to reviewed additional metadata and CKAN/piveau publication: pin original export/evidence/file identities, check current model/foreign-target applicability under ordered locks, propose the content-addressed URL to a guarded local metadata draft and require renewed publication gates. Extend the existing `distribution-upload` kind with explicit `publicRdf` selection and pending foreign dependencies; keep legacy CSV revision semantics. Retain one conditional PUT outcome before a separate public Turtle byte comparison, without retries, and distinguish RDF/CSV facts in queue/handoff/UI/contracts. Managed portal evidence rechecks original bytes, current source/model, destination and stable declaration; it does not establish fresh target currency or ongoing availability. No new dependencies, environment fields or image changes. New functional/API/browser/S3/portal/recovery paths remain unexecuted. See [scope](docs/architecture/public-rdf-distribution.md).

- Additional reviewed dataset representations across the metadata editor, unfinished drafts, materialization/official assessment/signoffs, CKAN and piveau: stable UUIDs, format dropdowns, canonical distinct public URLs, inherited dataset license, bounded full replacement and explicit method acknowledgement for affected updates. Emit separate named DCAT distributions, register CKAN URL resources without uploading those files, retain their operation/history identities and compare original link metadata separately from the six existing file resources. Report earlier unselected links without deleting them. Add version-3 CKAN preview/projection artifacts, version-2 CKAN observation and piveau preview, shared JSON schemas, managed-hosting MIME/evidence barriers and guarded bilingual UI. No external file availability/equivalence/byte claim or new hosting path. New operations/examples remain unexecuted. See [scope](docs/architecture/additional-distributions.md).

- Version-2 semantic handoff joining reviewed models and independently assessed RDF exports to retained local SHACL attempts. Recheck original profile/attempt files under the source lock, bind exact export-evidence/Turtle hashes, retain individual profile-record and receipt identities, distinguish current/stale/missing/different/damaged evidence and show all outcomes separately. Bound the complete profile/attempt payload reads to a shared 128 MiB reservation including growth probes; unavailable inventory has null counts and no positive prefix. Bilingual overview/details and the generated schema use the same complete contract. No engine run, selected/winning profile, publication gate or new route. New collector/guard/API/browser/fallback behavior remains unexecuted. See [scope](docs/architecture/semantic-publication-handoff.md#retained-local-shacl-findings-version-2).

- Local SHACL profiles for explicitly selected retained instance RDF exports: bounded core-profile inspection, fixed confirmed assessment intent, one own computation worker with deadline/heap limits, exact original source/evidence/software retention, distinct incomplete/no-focus outcomes and checked receipt-pinned artifacts. Add current-tool replay from captured originals, separate summary/report/software comparisons, steward/admin routes, audit/stale-package integration, bilingual guarded workbench and generated API contracts. No automatic model/publication approval or full normative-conformance claim. New profile/worker/store/API/browser/replay/example operations remain unexecuted. See [scope](docs/architecture/instance-shacl.md).

- Explicit local ontology bundles from two to four pinned original import records, with complete original bytes embedded, separate bases/blank-node scopes, sorted bounded derived statements and a separately chosen joint interpretation/import identity. Reconstruct retained bundles without consulting current sibling records; retain actual original source IDs on named path and disjointness evidence. Add role-protected preview/save routes, existing audit/stale-package integration, additive original-record hashes, shared inspection display and bilingual guarded selection/confirmation/provenance. No original-policy rewrite, automatic mapping, external retrieval, recursive bundle or full OWL consistency claim. New constructor/reader/guard/API/browser/model/export/example paths remain unexecuted. See [scope](docs/architecture/ontology-bundles.md).

- Separate named class-disjointness policy over local RDFS/equivalence paths, retaining original source axioms, both membership proofs, complete actual row/class-set conflict counts and explicit proof/example bounds. Connect reviewed primary model preview/save/original reconstruction, literal applicability, ordinary/shared child models, source/target entity validation and bilingual import/model/evidence views. New source/policy IDs preserve the original three modes. No full OWL, whole-composition consistency, automatic mapping or RDF rewrite. New checker/import/model/API/browser/example behavior remains unexecuted. See [scope](docs/architecture/ontology-disjointness.md).

- Explicit local named class/property equivalence mode alongside unchanged-default direct and existing named-RDFS policies. Bind original named owl:equivalentClass/equivalentProperty axioms to a separate method/import identity, combined bounded bidirectional reachability, effective domain/range and existing reviewed literal/entity/source-target checks. Retain declared/symmetry predicate steps, propagate actual model/shortlist mode and add bilingual import/axiom/path evidence, schemas and synthetic documentation inputs. No automatic assignment, chosen-IRI replacement, RDF closure materialization, external import, full OWL consistency or independent alignment result. New parser/graph/API/browser/examples remain unexecuted. See [scope](docs/architecture/ontology-equivalence.md).

- Native Linux systemd handoff from exact retained interpreter/compiled-controller contracts to one explicit initial or resumed run, original runtime/predecessor pins, fresh output and operator/account identity. Add strict request/manifest protocol, systemd argument model, private render/history-only inspection CLI and source/output/path-base proof checks. Units specify controller-owned drain, cgroup activity, no automatic restart or Install section and no forced kill. Nothing is installed, enabled, started, parsed by systemd or tested through new runtime paths. No dependency/root alias, Docker/Nginx or version/archive change. See [scope](docs/architecture/native-service.md).

- Native stopped-state binding and explicit resume: retain complete stationary assembly/runtime file bytes/modes/internal-link proofs with only the actual active API data excluded, repeat strict original first-start verification, observe complete stopped data twice per cooperating ownership window, and bind later execution to exact prior continuation/stop/data/source pins. Retain versioned predecessor inputs and add history-only continuation inspection without original-source/current-data reads. No backup, implicit latest-run selection, restart/kill/recovery, dependency/root alias or original verifier relaxation. New lifecycle/collector/data/guard/CLI paths remain unexecuted. See [scope](docs/architecture/native-resume.md).

- Controlled native foreground lifecycle connecting complete pinned before-first-start verification to retained API/frontend interpreter/entry/environment execution, private supervision contracts, API owner binding/monitoring, staged ready observations and ordered frontend/API drain. Add distinct clean ACK/actual exit/log closure, bounded private prefix/full observed stream hashes, synced event-prefix receipts and a history-only inspector that never reopens original data or treats a PID as current availability. No automatic restart, forced kill, ownership recovery, dependency or root alias. New supervisor/server/CLI/inspection/runtime paths remain unexecuted; functional/browser/Node/Docker/recovery checks remain deferred to 23–30 November 2026. See [scope](docs/architecture/native-start.md).

- Explicit native runtime configuration connecting the pinned joint candidate to retained Node/API/frontend entries, original JSON/dotenv configuration, selected OS inputs, private overrides/provenance and concrete data/profile/bind/port/health paths. Add shell-free private launch JSON, fixed empty dotenv source, strict environment separation, native contract declarations and before-start render/verify CLI. Add optional validated API bind host and additional supervised ready fields; absent host retains the existing listener default. No process execution, install, dependency or root alias; new parser/bind/native paths remain unexecuted. See [scope](docs/architecture/native-runtime.md).

- Native Node frontend server for co-located compiled public assets, one strict API origin and streamed forwarding. Add secret-free same-origin runtime selection with the existing Vite/Nginx default, bounded file/path/body/admission handling, frontend-only health, no retry/redirect following and cooperative file/proxy/socket stop. Existing frontend build/typecheck commands check runtime JavaScript; no dependency/npm alias. All new server/browser/proxy/platform paths remain unexecuted; see [scope](docs/architecture/native-frontend.md).

- Combined native installation preparation: bind pinned original installation/configuration/profile/API-data preservation to the observed Node capsule, retain its original bytes, prepare its linked software tree and reuse the existing data restoration/materialization protocol. Add matching available build-source/version checks with explicit missing evidence, consistent request/child operator pins, exact parent/child verification and refusal of nested complete/partial joint targets. Add a request template and native prepare/verify CLI. No install, captured-code execution, Docker/service startup, dependency or npm alias. All new runtime/copy/restoration-integration paths remain unexecuted; see [operation and limits](docs/architecture/native-installation.md).

- Private observed Node-runtime preservation: explicit component build/data-path selection, complete selected source/output bindings, installed dependency and interpreter file bytes, logical internal links and independent hardlink copies. Add revision-pinned capture, manifest-pinned inspection, same-platform/architecture preparation into a new disjoint directory and receipt-pinned actual-tree inspection. Stream bounded file/directory I/O, retain partial attempts and require explicit offline declarations. No install, retained-code execution, service start, dependency, npm alias or endpoint. OS libraries/external configuration/data and lockfile agreement remain separate; all new runtime paths are unexecuted. See [operation and limits](docs/architecture/node-runtime-preservation.md).

- Offline semantic RDF replay from complete pinned snapshot/restoration, with explicit recorded/current software policy, original graph-policy/source/target validation, exact RDF/revision/generator/source/triple comparison and full post-read namespace/software rechecks. Add new-export API/core/package/lock/notice software inventories without backfilling old revisions, native inspect/run/portable-result commands, exclusive private artifacts and actual released/retained/unconfirmed ownership outcomes. Reuse the original restoration-verification body through an owned entry point. No API start, approval, queue replay, portal request, dependency or npm alias. New native/export/legacy/recovery behavior remains unexecuted; see [operation and limits](docs/architecture/semantic-rdf-replay.md).

- Explicit selected-job publication handoff joining optional CSV hosting, alternative CKAN/piveau preflights, exact profile configuration and complete retained API transfer operations. Share a bounded eight-file payload cache, bind draft/ledger identity and preserve pending/admission/unknown states, historical results and publisher-preview-only comparisons. Add bilingual manual/close/cancel/checked JSON, grouped prerequisites and guarded hosting/profile/approval/publisher navigation. Extract the strict hosting file reader with optional cached preview inputs. No remote request, mutation or current-publication assertion; new runtime/API/browser/equivalence checks remain deferred. See [workflow and limits](docs/architecture/publication-handoff.md).

- Separate opt-in availability monitoring for named CKAN/piveau profiles, with original configuration identities retained before incident references, version-bound alerts and explicit earlier/unconfirmed incidents. Reuse bounded monitoring with strict no-reset history, four-request concurrency and actual transport settlement; connect authorized latest/check routes, checked bilingual dashboard/JSON, OpenAPI and a disabled-by-default Compose/environment flag. No publication, write-permission claim or replacement of default service cards. New runtime/provider/browser/recovery checks remain deferred; see [operation and limits](docs/architecture/named-portal-monitoring.md).

- Named operator-owned CKAN/piveau profiles and explicit dataset-bound configuration choices. Retain original nonsecret profile snapshots, fixed request IDs, actor/rationale/personal history, source/catalog/configuration pins and same-intent reconciliation without restoring old choices. Resolve the same target in publisher previews/execution and current-state readers; add CKAN licence maps and per-profile download origins. Connect bilingual selector/JSON, complete response/catalog/profile SHA checks, pending/uncertainty gates, OpenAPI, examples and an opt-in read-only catalog/private raw-env Compose overlay. Preserve implicit environment defaults and monitoring scope. Fix selector/CSV-hosting role capability disappearing with their own dirty inputs. All new runtime/browser/Node/Docker/provider behavior remains unexecuted; see [workflow and limits](docs/architecture/named-portal-targets.md).

- Add explicit selected-job current CKAN metadata/resource inspection with saved draft/projection/six-file identities, stable job/organization checks and 24 owned-field comparisons. Optional public CSV retrieval checks complete bytes/hash only after unique resource and configured-origin authorization, without forwarding credentials or following redirects. Add shared bounded guards, read-only steward/admin API, bilingual manual/cancel/close/JSON controls, OpenAPI and an optional origin overlay; reuse the public byte reader in approved CSV hosting. No publication/approval/history mutation or runtime test; see [workflow and limits](docs/architecture/ckan-state-observation.md).

- Separate approved result-CSV hosting to an explicit S3-compatible publication bucket/public URL through the existing retained queue. Bind current file/CSVW/metadata/signoffs/configuration, keep one conditional PUT and one separately authorized public byte/hash check distinct, preserve unknown effects and require matching retained evidence for managed piveau URLs. Add bilingual preview/copy/confirmation/navigation/JSON, shared guards, OpenAPI and opt-in Compose configuration. Private evidence backup remains separate; no storage/portal action was executed. Runtime/API/browser/provider/recovery verification remains deferred. See [workflow and limits](docs/architecture/public-csv-distribution.md).

- Optional semantic publication handoff connecting the existing source model inventory and full retained RDF export currency/byte checks under ordered source/target locks. Add explicit CSV/CSVW/model bindings, current/stale/unassessed/damaged counts, retained-only fallback and pending-work admission, plus a steward/admin manual read endpoint and generated OpenAPI. Connect a bilingual selected-job panel with guarded editor navigation, complete response/job/content SHA-256 checks, context invalidation and JSON download. No automatic approval, RDF file or portal action; functional/API/browser/resource verification remains deferred. See [workflow and limits](docs/architecture/semantic-publication-handoff.md).

- Controlled stop/resume of explicitly bound existing deployment containers: retain original startup/runtime inputs, fresh exact-ID/image/project snapshots, dependency order, unchanged-monitor and completed-one-shot exclusions, synced per-service write/outcome proofs and final current state. Use native stop without a daemon kill timeout and existing-container start without recreation, automatic retry or ownership recovery. Add offline journal inspection/read-only observation and lexical output exclusion for pinned bind data even after a clean ownership release. Native/lifecycle/guard/interruption verification remains deferred; see [operation and limits](docs/architecture/deployment-lifecycle.md).

- Controlled first-start orchestration from pinned prepared runtime/native configuration-image checks: require a dedicated empty observed project, retain exact private recipe copies and sync a possible-effect boundary before one fixed no-build/no-pull/no-recreate Compose up. Bind historical command/results to separate selected current container/image/build/mount observations, reusing the existing collector. Add offline journal inspection and independent read-only observation without retry/history rewriting. Native/project/health/interruption/runtime verification remains deferred; no new Docker operation was executed. See [operation and limits](docs/architecture/deployment-startup.md).

- Explicit first-start Compose generation from pinned prepared installation and literal operator-selected service/environment/mount/dependency inputs. Bind available preserved image IDs/platforms, restored API data and original profiles/configuration; distinguish new empty directories and unmeasured external state. Add exact recipe/request proofs, offline before-start verification and separate bounded native Compose/image observation with private output, without build/load/service startup. Runtime/native normalization/permissions/compatibility verification remains deferred; see [operation and limits](docs/architecture/installation-runtime.md).

- Controlled selected-image import through an explicit Node operator CLI: verify prepared inputs/daemon identity, skip matching immutable images, derive tag-free Docker streams from checked original configuration/ordered layer contents, record before-write/step/result proofs and distinguish confirmed/unconfirmed/unattempted effects. Add offline journal inspection and separate current read-only observation without retry/history rewriting. Preserve original gaps and keep service startup outside this step. Docker/format/interruption/runtime verification remains deferred; see [operation and limits](docs/architecture/installation-image-import.md).

- New offline installation preparation from a pinned private preservation package: retain complete originals, map exact configuration/profile bytes into fresh target paths, reuse native API snapshot restore/ownership/barrier/receipts and add explicit before-first-start verification. Bound request/operator/original/target/inventory proofs and retain original coverage gaps. Extend filesystem helpers with fixed materialization inventory/metadata limits while preserving existing defaults. Image loading/service startup/external recovery and new command runtime verification remain deferred; see [operation and limits](docs/architecture/installation-materialization.md).

- Private installation-input preservation: bind a pinned deployment observation to streamed immutable-ID/supplied image archives, selected original configuration, locked profile assets, existing checked API snapshots and opaque supplementary backups. Add bounded image TAR/config/layer inspection, strict request/coverage declarations, aggregate streaming limits, exclusive attempt/final artifacts, complete inventories and offline inspection without image loading/service start. Deployment comparison now also exposes image-metadata and original selection/Compose-expectation changes. Runtime/format/recovery verification remains deferred; see [scope and operation](docs/architecture/installation-preservation.md).

- Selected Docker deployment observations through a dependency-free Node operator CLI: pin explicit requests, resolve container/image/Compose identities and state/port/mount/network bindings, retain valid embedded build records, bind collector/configuration files and keep changed/missing outcomes explicit. Add bounded stream parsing, exclusive attempt/final records, offline pinned inspection and installation comparison. No web daemon access or container/image/data mutation is introduced; Docker/tar/CLI verification and image/environment preservation remain deferred. See [operation and evidence limits](docs/architecture/deployment-observations.md).

- Node/Docker build identities for API, worker, frontend and independent monitor: bounded exact source/output inventories, build version/mode/Node context, declared base references and summary digests. Generate records through existing build commands/Dockerfiles, expose frontend summary-only metadata, and add auditor observations plus explicit current-file verification. Bilingual controls distinguish unrecorded/invalid/unchecked/different state and mixed frontend/API source declarations. Local build generation is observed; Docker/API/browser/deployment checks remain deferred. See [evidence scope](docs/architecture/build-deployment-identity.md).

- Review-bound offline replay for newly generated initial CSV packages: retain source/proposal/decision/dialect bindings, expected CSV/review hashes and observed compiled core/lock/manifests/notices. Add bounded source/software inspection, explicit manifest-pinned execution into a new output, exact proposal checks before decisions, recorded runtime differences and separate attempt/result receipts. Replace the generated unrelated automatic CLI run with a trusted-tool helper defaulting to inspection. Index proposal lookup during decision validation without changing its normalization/first-match behavior. Package-generation/replay/platform/interruption checks remain deferred; see [scope and operation](docs/architecture/reviewed-csv-replay.md).

- XES process-observation export for checked single-case and explicit multi-case audit selections. Preserve empty-case traces, original activity/record/source evidence, audit ordering and distinct retention/core-step timestamps without inferred lifecycle pairs or durations. Add bounded lossless XML construction, complete-output/representation refusal, exact case/source/selection-bound downloads, bilingual controls and OpenAPI. JSON/CSV serialization and source projection remain unchanged in static inspection; runtime/XML-schema/browser/import checks are deferred. See [mapping and bounds](docs/architecture/process-event-xes.md).

- Independent service observer in a dependency-free `@sodpub/monitor` workspace, with a separate German/English page, bounded explicit HTTP/body/TCP probes, stale observations and 200 in-memory status transitions. Add an optional Compose profile without API dependencies/data mounts, distinct monitor-key access and local Host validation. Connect ordinary builds, workspace types, Docker build manifests and future source packaging; leave normal dev startup unchanged. Source compilation/static Compose inspection are separate from deferred runtime/browser/container checks; see [startup and scope](docs/architecture/independent-status-monitor.md).

- Explicit own/shared child identity across core grouping and conflict refusal, original own/ancestor review bindings, local/separate relationships and normal/queued RDF with actual generator revisions. Add bilingual ordered-key controls, entity/occurrence/reference counts, versioned row explorers and current shared target selection; preserve incomplete account-scoped drafts and require fresh confirmation after restore/import. Own templates use version 2; inherited templates keep version 1. Reference arity and template bindings follow the actual target. Source compilation is separate from deferred functional/browser/RDF/recovery checks; see [scope and verification](docs/architecture/shared-child-editor.md).

- A combined source-owned semantic model overview for primary/child entities, literal assignments, hierarchy/local relationships and distinct retained foreign-target snapshots. Reuse bounded source context and existing local checks, retain missing models/obsolete column positions and keep literal/target evidence explicitly unverified. Add bilingual model selection/filtering, source/context-checked bounded cancellable reads, complete JSON observation export, six existing editor destinations and independent activity aggregation without applying drafts or granting approval. Build/type/source observations remain separate from deferred functional/browser/concurrency/equivalence checks; see [scope and limits](docs/architecture/modeling-overview.md).
- Cooperative stops for all seven retained background-operation kinds, including running local work. Bind one fixed control ID to the accepted operation intent and current authorization; persist protected-completion boundaries, stop only at safe checkpoints and retain actual late success/failure/interruption without rollback claims. Require inspection of applied partial-effect stops before new queued work; preserve original archive reconciliation and retry semantics. Add bilingual controls/history, bounded tab-local intent retention before POST, checked read-only reconciliation, explicit identical resubmission, combined busy/navigation guards, separate stop counters and typed API schemas. Build/type/source observations remain separate from deferred functional/browser/concurrency/recovery tests; see [scope and limits](docs/architecture/post-processing-stop.md).
- Explicit multivalued entity references using versioned JSON string arrays, including zipped composite keys and the supported same/cross-dataset primary/child endpoints. Share decoding across complete inspection and independent RDF generation, reject malformed/duplicate rows, preserve default exact single-value policies, retain original row/item positions and apply list-aware target counts/coverage/cycles. Connect encoded rules to reviews, portable/server drafts, bilingual controls and separate row/item summaries, selected-item child explanations with bounded reads, and RDF evidence/statement limits. Source implementation and compilation remain separate from deferred functional/browser/RDF-equivalence checks; see [scope and limits](docs/architecture/multivalued-references.md).
- Explained imported-property shortlists: compare current visible column names with all retained labels/local IRI names in the reviewed model ontology, return deterministic name evidence and assess up to ten matches with the existing domain/datatype/value-rule checker. Add source/context/import-bound read-only steward API, bounded CSV/CSVW reads, strict shared response contract, bilingual cancellable display/JSON and explicit candidate selection into the existing draft with renewed individual confirmation. Preserve the curated ten-property catalog, evaluation protocol, assignment and publication gates. Build/type checks remain separate from deferred API/browser/mapping-quality tests; see [scope and limits](docs/architecture/imported-property-ranking.md).
- Checked process-event collections for 2–50 explicitly selected cases through one retained store/head/hash. Share complete event/source budgets, verify every selected original record, retain empty cases in JSON, merge events by audit sequence and preserve bounded payload-free point-event semantics. Add read-only auditor export, cancellation/deadline, one active collection per API instance, generated strict schemas and bilingual selection/pinning with complete bounded byte/source/selection checks. Single-case browser exports now also check the exact head hash and reject obsolete account/API/case responses; its original serializer/projection is unchanged in static comparison. No empirical study or runtime/export/browser test was performed; see [scope and limits](docs/architecture/process-event-collections.md).
- Retained report preparation and seven individual evidence-writer sections for new API jobs: capture actual successful nested JSON/text/CSV/PDF/ZIP writes, preserve original return contexts/files, commit ordered source/review/completion-bound receipts and reuse only verified prefixes under existing retry/resume ownership. Refuse an earlier writer's output overwrite, retain independent API minimum anchors, pin the final head in generation and include a compact first-package observation. Add authorized inspection and bilingual eight-section cached/checked/cancellable JSON presentation. Old unmarked API/CLI paths are preserved. Build/type/OpenAPI checks are separate from deferred runtime/recovery/output-equivalence tests; see [scope and limits](docs/architecture/writer-checkpoints.md).
- Global initial CSV execution view in the service dashboard: a bounded owner cache, auditor-level filtered/paged API, complete-scope counts, original title/file previews and retained local/Zeebe phases/tasks with current process dispatch observations. Keep legacy, unknown and unreadable entries visible, fail the whole view when inventory completeness is unavailable, and add bilingual scope/filter/page controls, stale/denied handling, bounded JSON export and existing guarded dataset navigation. Document the generated API contract and actual source modules. Functional/browser/recovery checks remain deferred; see [scope and limits](docs/architecture/initial-execution-monitoring.md).
- Version-2 eight-task Zeebe adapter: deploy a separate process and eight actual worker subscriptions, dispatch one core task per fixed ordered activation, require committed predecessor/ready receipt hashes and retain sealed review continuation. Reset recovery attempts per active task, preserve explicit retry/resume and preparation barriers, keep queue-ticket handoff ordering and expose checked bilingual per-task binding/result/acknowledgement observations. Retain the version-1 model and old binding paths; local execution remains default. Correct stale runtime metadata to describe real API-owned source handlers and extend source-size coverage to the actual bridges/executor. Runtime/broker/browser/recovery/equivalence verification remains deferred; see [architecture and compatibility](docs/architecture/eight-task-zeebe.md).
- Retained report/evidence generation and initial dataset ZIP finalization: commit the full bounded output inventory and original result, revalidate it before reuse and archive creation, preserve the exact first ZIP separately and bind both phases to source/review/completion receipts. Add independent API anchors, role-protected inspection and receipt-pinned original download under the job lock, bilingual cached status and bounded/cancellable browser inspection/JSON/archive downloads with complete byte/SHA checks. Correct automatic-review recovery so the completion transition follows decision sealing. Keep later working packages mutable and historical originals separate. Individual writer/broker tasks and runtime/browser/recovery verification remain open; see [architecture and bounds](docs/architecture/pipeline-finalization.md).
- Sealed completion handoffs for new managed API jobs: separate actual improvement, metadata, provenance and report computation functions; retain the first three contexts and 34 exact original output byte sequences with source/code/preparation/review-bound, parent-linked receipts. Reuse only verified committed prefixes after existing explicit retry/resume, retain original producers and reject missing managed intents or legacy downgrade. Distinguish historical originals from editable working files in authorized inspection, shared bilingual status/cancellation/JSON export and generated OpenAPI. Include conditional completion evidence in packages; final reports/evidence writers/ZIP remain one repeatable section. Static source comparison and compilation do not establish deferred runtime/browser/recovery/equivalence behavior; see [scope and limits](docs/architecture/staged-completion.md).
- Receipt-bound staged preparation for new API uploads: individually callable pre-check, profile, validation/quality and suggestion tasks with exact source/code/coordinator/metadata/delimiter binding, immutable output proofs, original producer observations and hash-linked prefix commits. Reuse only checked committed results under existing explicit retry/resume and ownership rules; refuse changed or missing observed prefixes. Add conditional evidence files, cached status and an authorized read-only source/file inspection with bounded/cancellable bilingual display and checked JSON export. The current two-task Zeebe adapter remains unchanged at the broker boundary. Compilation is separate from deferred runtime/recovery/package-equivalence tests; see [scope and limits](docs/architecture/staged-preparation.md).
- Actual ordered pipeline evidence writers with typed inputs/outputs, cooperative pause/cancel checks between bounded statement batches and opted-in group observations through the existing execution/audit path. Split 1,165 top-level statements into seven modules and reduce the orchestration facade from 1,853 to 323 lines. Extend selected source metrics to include moved modules, rebase repository-root source/notice lookup, publish an actual writer registry and show bilingual checked package-section ordinals. The real Zeebe adapter remains two-task orchestration. Static source review/build/type checks are separate from deferred runtime, package-equivalence and recovery tests; see [architecture and limits](docs/architecture/pipeline-artifact-writers.md).
- Reviewed multilingual publication metadata: optional primary text language and up to twelve manually authored dataset title/description/keyword variants, shared canonical tag/size checks and language-tagged literals in both DCAT graphs. Connect bilingual authoring, API capability/save confirmation, tab-local/server/JSON recovery and preservation of saved languages when restoring older checkpoints. Keep primary CKAN fields and add managed language extras with explicit clearing; piveau retains complete RDF transfer. Extend request/recovery schemas and editor evidence without automatic translation or publication. Compilation is separate from deferred functional/browser/recovery tests; see [workflow and scope](docs/architecture/multilingual-publication-metadata.md).
- Explicit named local RDFS hierarchy mode for retained ontology imports. Bind a separate interpretation/version to the source ID, follow named subclass proofs and collect parent-property domain/range requirements without fetching imports or emitting extra RDF. Connect literal comparison/application/revalidation, primary/child models and same-/cross-dataset relationships with each endpoint's own import context. Add bounded proof explanations, bilingual mode/constraint views, shared unsaved-input/busy guards and a synthetic administrative example. Default direct imports keep their identifiers and interpretation. Compilation is separate from deferred functional/browser/recovery tests; see [policy and limits](docs/architecture/ontology-hierarchies.md).
- Offline installation data snapshots across the complete selected API data directory: explicit checksum-bound preview, streaming exclusive copies, complete source/tree rechecks, pinned independent inspection and restoration only into a new directory. Preserve jobs, raw files, private checkpoints, journals, local audit/monitoring records, archives and RDF libraries. Add a separate restoration receipt and exact pre-start verification, preserve both ownership and a startup barrier on failed restore, and offer read-only incomplete-restore diagnostics. No merge, overwrite, automatic cleanup/recovery, service startup, domain decision or external transfer. Six compiled maintenance commands reuse existing tests without adding npm aliases or dependencies. See [workflow, scope and limits](docs/architecture/api-data-snapshots.md).
- Shared retained RDF collection library: exact original portable ZIPs and separate curator receipts outside job directories, bounded preview/confirmation, name/actor/rationale, personal/asserted identity and fixed-ID intent reconciliation. Preserve original producer evidence and same-ID receipts across retries/restart/missing anchors; keep complete checked history, pinned worker-checked downloads, damaged/partial states and explicit exact-pin finalization of complete existing attempts. Separate global audit outcomes and a combined 20-entry quota do not cause automatic replay, repair or eviction. Add eight typed OpenAPI endpoints and reuse the existing metadata/publication suite without a new script, dependency or queue kind. See [workflow and limits](docs/architecture/retained-rdf-collections.md).
- Portable RDF collections across two to eight explicit anchor jobs, preserving two to eight unchanged original composition packages with canonical anchor/revision order and exact receipt/hash pins. The workbench selects checked histories and confirms downloads; the existing local inspector and offline CLI accept both versioned formats. Unknown/damaged histories, denied access and cancelled reads remain separate from absence. Derivation stays read-only; retention uses the separate explicit action above. Graph union, source revalidation and publication approval remain separate.
- Connect the cross-dataset **Work overview** to the seven-stage publication workflow, recommended editors, stopped/active states and separate local CKAN/piveau prerequisites. Inventory and optional workflow reads share three total concurrent requests, explicit deadlines/cancellation and strict job/owner/byte checks. Wrong-job, oversized and unreadable observations remain unknown; denied access clears the page. Per-job and global workflow navigation now share job-bound waiting and keyboard focus without submitting any action.
- Search server checkpoints across the loaded dataset list through a bilingual saved-work entry point. Read at most 20 datasets per page with three concurrent, bounded owner/job-checked metadata requests; cancel obsolete reads, retain unknown states and clear prior observations on denied access. Reuse ordinary guarded dataset selection and bounded editor navigation without restoring inputs or changing domain records. No new API, store, dependency or npm script.
- Portable collections of two to eight retained RDF revisions of one anchor, with unchanged individually inspectable packages, canonical inventory, exact receipt/hash pins, checked workbench downloads, local browser inspection and a read-only offline CLI. No graph merging or new approval is implied.
- Optional complete-local-target policy for RDF compositions: missing active reviewed target jobs block checked download, retention and queue readiness. Exact revisions, operation reconciliation, retained provenance, history and offline package inspection preserve the rule.
- Explicit RDF compositions and complete dependency proposals now support two to twelve datasets, with unchanged aggregate RDF byte/statement limits. The workbench explains missing targets and preserves explicit selection, fresh preview and confirmation.

### Fixed

- Keep manual initial review in the preparation operation through source/prepared-result checks, then seal decisions before the completion transition required by managed handoffs/finalization. Bound and validate ordinary manifest listing before sorting so null/malformed records cannot prevent execution recovery and monitoring startup; preserve all files and expose malformed UUID entries separately. Runtime verification remains deferred.
- Replace Windows-unsafe `tsx watch` reload and the root shell/concurrently development chain with a direct-child coordinator. Request the existing API drain/release through private version/session/request-bound IPC, require a clean acknowledgement and actual zero-exit process termination before replacement, and stop on uncertainty without claim deletion or automatic recovery. Coordinate Vite closure, enforce its configured port, forward detached Windows console output through owned pipes and add portable terminal `r`/`q` controls. Remove the unused concurrently dependency without adding scripts or dependencies.
- Fit the local RDF package inspector to narrow screens and use the shared action-button styles for inspection, cancellation and JSON reports.
- Constrain checkpoint JSON file controls to their available width, including completed-job workbenches on narrow screens.
- Show access-key entry only after the API confirms a protected access mode. Unreachable/invalid authentication configuration and local-session failures now explain the API connection problem and offer a retry; rejected credentials and blocked account switches have separate messages. A failed API connection never enables the workbench or implies that a key is required.
- Make the access notice a compact expandable strip, restore a close button beside the service dashboard refresh action and use consistent workbench checkpoint/JSON button styles. Show the selected CSV, job ID and translated state prominently, keep the desktop sidebar visible while scrolling and preserve reachable controls on narrow screens. Opening service status after deep scrolling reveals its heading; closing returns visible keyboard focus to the sidebar action.
- `npm run dev` no longer fails with `ENOENT` for `services/api/src/durableJson.js`. The execution fingerprint reads TypeScript companion files when the API runs through tsx and JavaScript files in built deployments. The source-runtime regression checks startup, a stable fingerprint across restart, retained review and completed CSV/ZIP output; it runs through the existing metadata/publication test command.

### Verification

- Offline data snapshots: 1,304 core/repository tests, eleven reported functional API/workbench tests and all nine existing execution/recovery regressions pass. Restore actual job/checkpoint bytes, independently verify the exact new directory, reject tampering/extra files and retain startup barriers/ownership after a real cancellation. Full build, all workspace type checks and release consistency pass. Windows/Linux Node 22/24 CI includes the new suite but remote runs remain pending. The finalized source archive is unchanged. See [exact scope and evidence](docs/research/api-data-snapshots-verification-2026-10-23.md).
- Retained collection workflow: 1,301 core/repository tests, 22 reported functional API/workbench tests and all seven final production-build Chromium cases pass. Cover exact reuse/concurrent submissions, missing anchors, restart, damaged bytes, complete/incomplete attempts, audit failure, personal identity, lost-response read-only reconciliation, both original formats and guarded finalization presentation. Full build, all workspace type checks, generated OpenAPI and release consistency pass. Restore normal local development without offline claim recovery; the finalized 1.145.0 archive remains unchanged. See [scope, protocol fixtures, iterations and limits](docs/research/rdf-collection-retention-verification-2026-10-23.md).
- All 13 final development lifecycle/process/CLI scenarios pass on Windows with Node 24.14.0. All 37 selected existing execution/recovery/monitoring/command regressions also pass; the dated record distinguishes the earlier mixed run's corrected port-fixture failure. Full build, all workspace type checks, release consistency, normal interactive `npm run dev` with `r`/`q`, and read-only desktop/mobile Chromium startup pass. Prepare Node 22/24 Windows/Linux CI with retained output; remote execution and a new local Linux pass remain pending. See [results, corrections and limits](docs/research/development-reload-verification-2026-10-22.md).
- Multi-anchor collection checks passed: 1,297 core/repository tests, all ten final targeted collection/OpenAPI checks and nine functional API scenarios (ten reported tests including their parent). All ten targeted Chromium cases pass, including cross-anchor download/inspection, failure/cancellation and existing package/layout paths. Full build, all workspace type checks, generated OpenAPI and release consistency passed; the finalized archive is unchanged. See [results, local development restoration and limits](docs/research/multi-anchor-collections-verification-2026-10-22.md).
- Twenty-two targeted production-build Chromium cases pass after connecting cross-dataset workflow observations and navigation: four new workflow cases plus the preceding eighteen affected cases. Real review/completed/paused jobs, unsaved-input guards, wrong-job/oversized/unreadable responses, denied access, combined request limits and mobile layout are covered. Frontend build/type checking and release consistency pass; the finalized archive hash is unchanged. See [scope, results and remaining limits](docs/research/workflow-overview-verification-2026-10-22.md).
- Eighteen targeted production-build Chromium scenarios pass for cross-dataset saved work and affected authentication/layout/service/review paths, including four new navigation, unsaved-input, paging/cancellation and failure/owner-binding cases. Frontend type checking and production build pass. The previous fourteen cases are repeated here rather than additional independent release coverage; see the [dated verification](docs/research/cross-dataset-workbench-verification-2026-10-22.md).
- Fourteen targeted Chromium scenarios pass after the authentication-availability correction: five new configuration/session outage cases plus the nine preceding layout/service/review cases. Frontend type checking passes; a separate browser observation confirms the restored local development workbench opens without a key. See the [follow-up verification](docs/research/workbench-layout-verification-2026-10-22.md#authentication-availability-follow-up).
- Nine targeted production-build Chromium scenarios pass for the frontend layout increment: compact access with failed/successful sign-in, selected-job changes, styled checkpoint controls, desktop sidebar scrolling, mobile layout, dashboard closure during a pending check, visible focus after deep scrolling, service monitoring and retained individual review decisions. Frontend build/type checking and release consistency pass. Desktop/light and mobile/dark coverage uses isolated synthetic CSV jobs; this does not repeat the full release suite. See the [dated verification](docs/research/workbench-layout-verification-2026-10-22.md).
- 1,295 core/repository tests, 15 functional API/workbench tests and four production-build Chromium scenarios passed. Final targeted core checks also cover all eleven composition/dependency/collection tests, including the eight-member boundary. Full build, all workspace type checks, OpenAPI and legacy-package byte compatibility passed; see the [dated verification](docs/research/rdf-composition-expansion-verification-2026-10-21.md). The finalized 1.145.0 source archive is unchanged.

## 1.145.0 — 2026-10-21

Finalized locally; public release publication is separate. See the [release notes](docs/releases/1.145.0.md) and [dated verification](docs/research/release-verification-1.145.0-2026-10-21.md) for completed checks, corrections and remaining boundaries.

### Release verification and corrections

- Finalize the complete 1.145.0 source package with the recovery suite and workflow/documentation additions; preserve the earlier candidate with its original checksums and evidence. Rebuild/type check all workspaces and additionally pass all nine recovery scenarios with Node.js 22.23.4 on Linux using the existing application runtime. Retain final archive/file-manifest verification and extracted-source Docker results separately.

- Add nine controlled API interruption/recovery scenarios against the existing 1.145.0 implementation: retained ownership and exact offline recovery, analysis/completion restart, unchanged sealed decisions, changed-input refusal and checked retry, paused/cancelled review states, terminal-manifest reconciliation/integrity refusal, background ownership loss and coordinated runtime shutdown. All nine pass on Windows and in the previously verified Linux API image; fixture and container cleanup is checked.
- Run the recovery suite in CI/release definitions and retain its result/cleanup report even after failure. Add no npm script or dependency. Update ownership/execution/control documentation and README status with the [bounded verification](docs/research/execution-recovery-verification-2026-10-21.md). Include this test/workflow/documentation increment in the final 1.145.0 ZIP; preserve the previous candidate and its original evidence separately. Production code and dependency inputs remain unchanged.

- Complete local release verification: 1,291 core/research tests, 117 metadata/model/connector/API tests, 16 official-profile tests, 17 monitoring tests, 58 Chromium scenarios and 17 isolated Docker checks. Verify ordinary API recreation and explicit PostgreSQL audit confirmation, complete CSV work while PostgreSQL is down, then check delivery and persistent background incident recovery. Keep the precise scope, overlapping targeted reruns, failed attempts and open live/recovery checks in the dated verification record.

- Preserve valid monitoring history across API restarts by recognizing the four ownership/publication-inspection codes already emitted by the runtime. Keep strict rejection of unknown codes. Add event/incident identity and real-runtime restart regressions, and retain before/after evidence in the container test.

- Fix Windows background-job failures when a reader temporarily prevents atomic manifest replacement. Share a per-file access guard between core JSON readers, manifest publication and API durable JSON publication; retry only transient Windows replacement denials for a bounded interval, preserve the destination and propagate persistent errors. Add concurrent-reader/fault regressions and a real asynchronous upload/review test that retains explicit timestamp decisions. Browser and Docker review checks now wait for completed jobs before reading artifacts.

- Add release verification for recursive composition scope, real queued RDF/retention and piveau transfer, exact request reconciliation, historical ZIP integrity/CLI failures and personal checkpoint isolation/concurrency/API ownership. Update browser scenarios to require actual background completion, current receipt-based downloads and explicit retained-rule changes. Keep test outputs isolated per run. Fix historical composition downloads being aborted by unrelated source/operation refreshes and Windows URL-to-path handling in the static frontend harness. Align CI source packaging with the local versioned archive/manifest/checksum collector.

### Accumulated implementation log

These entries retain the verification caveats and version references from their implementation dates. The dated release verification above records later local coverage; untested recovery/live-integration paths remain open.

- Add recursive local dataset dependency planning for RDF compositions: traverse active accepted primary/child target relationships from 1-4 explicit seeds, expose unavailable histories, shortest job depths, grouped relation counts and informative job cycles, and recheck the entire bounded discovery under globally ordered locks. Bind canonical observations and refuse changed, oversized or partial proposals. Add bilingual workbench inspection/cancellation/JSON export and explicit complete 2-4-job draft application; current RDF previews identify direct validation targets whose own graphs are unselected. Extend shared guards and generated OpenAPI. No generator/receipt/queue/draft version, dependency, npm script, source file, approval, retained domain write or portal action changes. Functional/browser/HTTP/filesystem/concurrency/recovery verification remains deferred.

- Add portable retained RDF composition packages (sodpub-composed-rdf-bundle-1): receipt-pinned in-memory ZIP download with five fixed files, canonical manifest, original N-Quads/observation/provenance and fixed guidance. Shared bounded stored-ZIP/CRC/SHA/revision checks support checked workbench/history downloads, a separate local browser inspector in a Web Worker and a read-only offline CLI with optional independent receipt/ZIP SHA-256 pins. Add manifest/inspection OpenAPI schemas, bilingual feedback and documentation. No new retained ZIP, queue/draft kind, dependency, npm script, generator/review/receipt version, source/environment archive, signature, portal action or approval. Compilation/static checks are separate from deferred functional/ZIP/browser/HTTP/filesystem/recovery verification.

- Add seventh retained operation kind composed-rdf-retain with exact composition revision/output/selection/rules and source/direct-target dependencies, alongside ordinary anchor inventory/profile/code/identity binding. Reobserve under globally ordered locks, commit/reuse checked snapshots through an internal already-locked path, and retain progress and separate snapshot/completion audit outcomes. Six older kinds omit the new optional field and preserve input-hash serialization.
- Queue workbench retention with account-scoped exact request persistence/reconciliation, cancellation before sending and bounded acceptance reads. Require fresh current previews/new IDs for explicit retries while preserving original selected jobs/joint rules. Restart interrupts pending work without automatic replay; no partial adoption, damaged receipt replacement, ZIP/portal effect or approval.
- Extend complete-store foreign dependencies to composition sources/direct targets, with workbench guards, global monitoring, workflow navigation and original historical producer/receipt outcomes. Add checked historical N-Quads/observation/receipt downloads from completed operations and independent history inspection while drafts/retry reasons remain unfinished. Extend typed/generated API contracts and current documentation; functional/browser/filesystem/concurrency/recovery tests remain deferred under 1.144.2.

- Add explicitly confirmed local retention of two-to-four-dataset RDF compositions, with original actor/rationale and optional personal identity, checked N-Quads/inspection/provenance files, exact semantic revision reuse and separate post-commit audit. Revalidate new snapshots under globally ordered source/direct-target locks; keep original receipts on reuse without asserting today's sources.
- Add complete bounded retained-composition history and receipt-pinned historical N-Quads, observation and receipt downloads. Verify all retained bytes and original preview/revision bindings, expose damaged/incomplete attempts and keep historical integrity distinct from current source validity. Store outside mutable output; no automatic eviction, repair, restart replay, working-ZIP or portal effect.
- Add bilingual retention/history controls, account/input scope protection, bounded browser hash/length/JSON checks and explicit ambiguous-write guidance without automatic retries. Extend shared contracts, generated OpenAPI and current architecture/status documentation. Existing nine draft kinds, generator/review versions and package version 1.144.2 remain unchanged; the queue extension is described above; functional/browser/filesystem/concurrency/recovery tests are deferred.

- Add explicit local RDF composition for two to four currently reviewed dataset models, preserving source ownership as named N-Quads graphs. Reuse existing single-source validation under a globally ordered selected/direct-target lock set with history rediscovery. Bind source model/evidence revisions, checksums, policy, report and exact output bytes; keep ordinary generator 36 and retained export/queue formats unchanged.
- Inspect shared subject-IRI collisions and optional joint acyclicity/weak connectivity across selected graphs, including isolated resources and external object endpoints while excluding rdf:type class assertions. Block ambiguous ownership and failed chosen rules, preserve full counts with bounded diagnostics, and label findings as RDF statement ordinals rather than CSV rows.
- Add bilingual workbench dataset selection, explicit rule/preview/confirmation controls, JSON observations and a fresh revision-bound N-Quads download with browser byte/hash checks. Source/scope changes invalidate observations and requests while retaining raw choices. These synchronous inspection reads create no server file, audit/operation history, ZIP change or approval; recursive closure and queued composition remain future work; explicit snapshot retention is added separately above. Update typed/generated OpenAPI, README and architecture/status records; functional/RDF/browser/concurrency/performance tests remain deferred under 1.144.2.

- Add a central account/shared saved-work overview across all nine checkpoint forms, with consistent saved/deleted/empty/unavailable metadata, explicit observation times and targeted editor navigation. Keep input values and actors out of the summary. Read fixed checked records without domain/target context or computation locks; individual failures remain unknown rather than becoming empty copies.
- Add an exact-version saved-checkpoint JSON endpoint and bounded browser rescue download. Check version, original context/time/job/kind, exact length, SHA-256 and portable input shape before saving. Replaced/deleted copies require a new explicit selection; reads never restore, approve, mutate, retry writes or silently substitute another version. Scope/credential/role changes cancel pending results. Local checkpoint observations/actions refresh the overview without changing domain workflow gates.
- Extend shared inventory types/guards, typed/generated OpenAPI, persistence descriptions, German/English controls and current documentation. Preserve existing checkpoint/download envelopes, quotas, request reconciliation and nine-kind storage; no user-data migration. Functional/browser/filesystem/concurrency/recovery verification remains deferred, and package version remains 1.144.2.

- Complete retained semantic-form checkpoints with `literal-mapping`, `row-relation` and source-bound `target-relation`, bringing the workbench registry to nine kinds. Reuse exact source revisions and already-locked property/relationship readers; preserve raw incomplete literal/reference rules, ordered columns and notes without storing confirmation, removal intent or accepted assessments. Cross-dataset draft storage never loads or asserts the target.
- Connect direct/relational editors to personal/shared checkpoints and exact-job JSON resumption. Preserve restored rules instead of replacing them with active-assignment defaults. Clear paired evidence on cross-dataset restoration; explicitly reload source/target context while retaining choices, show changed identifier arity and unavailable selections, and require renewed preview/review. Conflicts and failed target loads preserve inputs; source drift blocks silent rebinding. Extend pending-request/account navigation guards and bounded client waits.
- Enforce the unchanged 1,024-entry job quota before adding a new checkpoint/tombstone, while allowing replacement at capacity. Expand bilingual guidance, typed/generated OpenAPI, README and architecture/implementation records. Existing three-/six-kind envelopes, accepted domain records, generator/package versions and user data remain unchanged. Functional/browser/filesystem/concurrency/recovery tests remain deferred; source stays 1.144.2.

- Extend retained workbench drafts to `row-model`, `child-model` and `child-relation`. Preserve unfinished identifier/class/child/reference rules, original expression/column order and notes through shared bounded editor-safe guards. Bind saves/restoration to the existing source/model/ancestor/history observations and check live columns, primary class choices and retained editing keys under the same job lock.
- Integrate explicit account-scoped server checkpoints and exact-job JSON resumption in all three modeling editors. Reset assessments, confirmation and removal intent on restore; keep notes visible before a valid preview, protect in-flight checkpoint/file requests with common navigation guards and preserve inputs during temporary disabling. Retain the last known input context for rescue downloads without authorizing stale restoration or silent rebinding. Refresh connected evidence after actual row-model saves.
- Expand typed/generated OpenAPI and bilingual draft-kind guidance; retain prior three-kind envelopes/intent hashes, quotas, personal/shared scope, tombstones and separate value-free audit events. Existing domain models, generator versions and package version 1.144.2 remain unchanged. Functional/browser/filesystem/concurrency/recovery tests remain deferred.

- Add `instance-rdf-export` as the sixth retained post-processing kind. Bind the displayed semantic revision, Turtle checksum, normalized graph policy and sorted target-dataset IDs alongside inventory/profile/code/identity observations. Recheck and generate under globally ordered source/target locks; retain explicit progress, compact result hashes and separate RDF/operation audit outcomes. Existing valid semantic revisions preserve their original producer evidence.
- Route the bilingual RDF workbench through exact saved-request reconciliation, queued withdrawal, explicit current-state retries with preserved graph rules and interruption inspection. Expose foreign pending RDF dependencies independently of history filters/pages, suppress dependent workflow gates without waiting for target locks and connect RDF activity to the unified/global views. Preserve graph-rule/rationale drafts during temporary editor disabling.
- Add bounded streaming RDF downloads with server revision/hash/length headers and browser SHA-256 comparison against retained expectations. Keep existing current model/target/policy enforcement, generator revisions, legacy synchronous response shape and old operation hashes. Update typed/generated OpenAPI and architecture/status documentation. Functional/browser/concurrency/filesystem/recovery tests remain deferred; version stays 1.144.2.

- Queue versioned archive creation alongside metadata/package/CKAN/piveau work. Bind accepted input and displayed archive candidate, use one operation/archive UUID, retain copy/validation/ZIP/source/receipt/commit progress and compact checked result references. Preserve the existing archive format, current approval/dictionary gates, bounded store and separate audit/journal/domain commits.
- Add explicit existing-attempt reconciliation with `reconcileOnly=true`: verify a committed archive or finalize a complete checked pending receipt, without entering new copy/ZIP creation. Keep the historical operation phase/result, preserve account-bound original intent and expose missing/incomplete attempts without automatic replay. Earlier direct-workbench requests retain a labelled compatibility path.
- Connect queued archive activity/results to the unified workflow, archive history and global dashboard; retain unsaved notes, exact lost-response reconciliation and separately confirmed new-version retries. Update OpenAPI and operating/status documentation. Functional/browser/filesystem/recovery tests remain deferred; version stays 1.144.2.

- Add an independent read-only cross-dataset operations panel to the service dashboard, with complete-store pending/inspection filters, bounded retained-ID cursor pagination, exact dataset selection and stale/denied/storage observations. Preserve global/job queue counts independently of the selected history page; do not double-count overlapping inspection needs. Validate operation pages, previews and returned accepted intent before displaying them or discarding browser reconciliation copies. Runtime/browser/paging checks remain deferred.

- Route CKAN/piveau workbench transfers through the retained serial post-processing queue. Bind accepted requests to current output/profile/code/identity and the displayed target preflight, retain actor/rationale/account evidence and use the operation UUID for exclusive connector attempt directories. HTTP acceptance and connector outcomes remain distinct.
- Persist a separate checkpoint before mutating remote requests. Require explicit revision-bound inspection after unknown remote effects before a new queued transfer to the same job/target; retain original phase/result, allow separately confirmed new attempts and never replay portal work on restart. Known piveau rejection remains distinct from uncertainty. Legacy synchronous publisher APIs retain their earlier contracts.
- Integrate portal outcomes, current-target comparisons, inspection needs and nonblocking pending-operation observations into the unified workflow; add bilingual workbench controls, protected unsaved notes, account-scoped exact-request reconciliation, monitor diagnostics and typed OpenAPI documentation. Builds/static inspection only; functional/browser/recovery/live-portal tests remain deferred. Version stays 1.144.2.

- Enforce the local one-API-per-data-directory model with exclusive owner/maintenance claims before recovery or background writers start. Refuse concurrent API startup, latch missing/changed ownership and stop new domain handlers and queue dispatch without automatic takeover.
- Coordinate startup-failure and normal shutdown cleanup, including asynchronous HTTP handlers after client disconnect, callback upload middleware, local queues, monitoring persistence and final audit/statistics writes. Release ownership only after confirmed cleanup; add a 30-second configurable server deadline and 35-second Compose grace period.
- Add authenticated ownership diagnostics, health failure on lost/closing ownership, a bilingual independent service-dashboard panel and offline inspect/recover commands with exact inspection revisions and retained bounded receipts. Interrupted claims require an explicit stopped-process inspection; no HTTP recovery, age-based stealing or distributed fencing. Functional/multi-process/filesystem/browser/Docker/recovery tests remain deferred; version stays 1.144.2.

- Add explicit server checkpoints for unfinished CSV review, publication metadata and curated column mapping, with per-account ownership in personal mode and labelled common copies in local/shared modes. Keep these copies outside scientific output, archives and portal payloads.
- Add source-aware quoted ETags/If-Match, exact latest-request reconciliation, checksum-checked bounded records, deletion tombstones and separate audit observations without draft field values. Refuse concurrent overwrite or restoration into a changed/closed editing context; no draft history, automatic merge, autosave or approval.
- Add portable JSON draft restoration for all three editors, with bounded strict UTF-8 parsing, exact job/kind/source binding, a fresh authorized source check and explicit replacement confirmation. Restore unfinished editor/tab inputs without a server save or domain submission; reject incompatible files without partial application.
- Connect all three editors to German/English server save/inspect/restore/delete and saved/current JSON rescue downloads. Preserve local recovery, dirty/request guards and renewed confirmation before real submission. Add generated API contracts and operational documentation. Functional/browser/filesystem/recovery tests remain deferred; source version stays 1.144.2.

- Add a retained serial post-completion queue for real metadata generation/official validation and working-package rebuilding. Persist confirmed request intent before scheduling, bind all output bytes/current profile lock/code/identity policy and recheck under the job lock before effects.
- Add exact operation-ID reconciliation, bounded checksum-checked journals outside dataset outputs, visible progress/results and conservative failure effects. On restart mark pending/running work interrupted without automatic replay; fresh retries require new IDs/current previews and explicit acknowledgement of possible prior effects.
- Add operation list/preview/detail/submission/withdrawal/inspection APIs, personal account/control receipts, operational audit observations and service monitoring. Inspection preserves interrupted status; it does not declare success. Domain, journal and audit commits remain separate.
- Move workbench metadata validation/package rebuild actions to queued submissions, add German/English operation history and controls, protect conflicting edits and retain tab/account-scoped unconfirmed request intent for explicit reconciliation. Legacy synchronous APIs remain compatible. Functional/browser/recovery checks remain deferred; version stays 1.144.2.

- Add optional personal reviewer authentication with server-assigned roles, random individually issued keys stored as SHA-256 hashes, bounded store refresh and fail-closed personal configuration. Keep existing local/shared-token modes; personal mode ignores caller role headers.
- Add offline account initialization, creation, listing, role changes, enable/disable and key rotation with stable principal IDs, exclusive administration locks and last-administrator protection. No HTTP account administration or credentials are provisioned by this change.
- Bind mutation actors to the authenticated account; retain structured account observations in new role signoffs, archive receipts and their audit events. Add authenticated CSV submission observations. Require fresh personal confirmation of legacy asserted approvals in personal mode, include policy in approval revisions and optionally require different accounts across required roles.
- Add workbench login/account transitions, memory-only personal keys, fixed actor inputs and account-scoped recovery drafts/pending archive intent. Add identity service observations, personal-mode Compose overlay, setup/limits and generated API/session contracts. Functional/credential/browser/recovery checks remain deferred; source version stays 1.144.2.
- Make protected artifact/report/documentation actions use authenticated downloads with a bounded 64 MiB browser buffer, context cancellation and no bearer keys in URLs. Keep native local-mode links and separate checked archive downloads. Protected Swagger actions offer OpenAPI JSON for explicit import; disable Swagger authorization persistence.

- Add actual per-job versioned evidence archives: separate captured files and ZIPs, current metadata/role/dictionary gates, full source-file hashes, fresh working/copy validation, receipt-bound atomic directory visibility and bounded retained history. No mutable working ZIP is assumed current.
- Add exact archive request reconciliation for lost responses and complete interrupted commits. Preserve incomplete copies, refuse changed request intent and never automatically overwrite/delete retained versions.
- Add archive preview/history/verification/download APIs and German/English workbench controls. Recheck retained files/report/ZIP, stream a pinned verified ZIP handle and verify selected receipt/ZIP checksums in the browser.
- Add individual data-dictionary review in the workbench, current draft-derived readiness, name/position/revision checks and stale-draft 409 handling. Clear prior review on descriptive edits without explicit new review; dictionary documentation does not transform CSV or mapper datatypes.
- Clarify legacy freeze responses as descriptor-only. Archive/audit commits remain separate; externally established identities/signatures, distributed ownership, certified retention and functional/recovery verification remain open. Optional local personal accounts are described above. Source version stays 1.144.2; no live jobs or portals were used.

- Add one current seven-stage publication workflow observation and German/English workbench navigation, using actual metadata/signoff validation and shared CKAN/piveau preflights under a local mutation lock. Preserve independent target readiness, unknown evidence, observation time and explicit package/privacy/portal limits.
- Add workbench role decisions with rationale, confirmation and an optional API reviewRevision binding the exact ledger, draft and validated metadata; the workbench always supplies it and stale concurrent decisions return 409 before writing.
- Add explicit CKAN frontend publication with preview-revision binding and conservative partial/unconfirmed outcomes. Both portal UIs refresh the common workflow and share busy-state protection.
- Serialize manual evidence-package refresh with cooperating metadata operations, retain its assessment action before final checksums/ZIP and preserve the previous archive until replacement. Mark caught finalization failures stale; serialize data-dictionary writes and mark stale before them. No functional tests or live publication were performed; see the publication workflow implementation record.

- Add checked single-case process-event JSON/CSV export from immutable local audit records through a pinned retained head. Verify anchor/selected sources, preserve original IDs/types/sequence/checksum references, project bounded workflow context and report clock regressions without reconstructing missing events or inferring activity durations. Refuse oversized complete cases instead of silently truncating.
- Retain actual API progress callbacks as prospective step/attempt/intent observations and add bilingual case-export controls with browser verification of file SHA-256, store identity and snapshot head. Add API/OpenAPI documentation and explicit source/timestamp/privacy limits. No empirical study, source backfill, SQL-history merge or external process-mining execution was performed. Functional/export/browser checks remain deferred. See [process-event export](docs/architecture/process-event-log.md).

- Add retained pause/resume/cancellation across local and Zeebe initial processing. Use a separate bounded control journal, stable intent epochs and control revisions to accept stop requests without waiting for a full stage or losing choices to progress writes. Apply cooperative checkpoints, preserve stopped state across restart and verify inputs/code/decisions before restarting an interrupted section. Completed packages can win over late requests; stopped jobs are not mislabeled failed or completed.
- Retain exact broker cancellation intent and distinguish acknowledged cancellation from NOT_FOUND under worker credentials. Preserve source/decisions/files, suppress processing of late activations and retain separate machine-only observations. Extend bilingual controls/status, service counts, execution context and OpenAPI; keep synchronous callers valid when concurrent control stops review packaging. Source version stays 1.144.2; functional, broker, race, restart, browser and Docker tests remain deferred. See [workflow control](docs/architecture/workflow-control.md).

- Add an explicit real Zeebe adapter around API-owned analysis and initial packaging, replacing simulated dispatch in worker zeebe mode. Retain exact process/task binding, start/review message intent, sealed human/automatic review continuation and receipt-based redelivery; broker retries never authorize failed computation retries. Preserve local defaults and per-job engine selection.
- Add shared wire types, a separate executable two-stage BPMN model, machine-only authenticated endpoints, bilingual process/task/acknowledgement observations, package execution-context artifacts, worker/broker service monitoring, optional Compose activation and a persistent broker volume. Remove the worker's shared API-data mount. The original eight-task target model, distributed ownership and independent broker equivalence remain open. See [architecture](docs/architecture/zeebe-execution.md). Runtime/recovery/browser/Docker tests remain deferred; source version stays 1.144.2.

- Replace direct operational PostgreSQL writes with a retained local job/event/review ledger and asynchronous optional database projection. Publish immutable UUID/sequence/hash-chain records with checked head/cursor checkpoints; retain acknowledged history and retry uncertain SQL commits through transaction receipts. Project review batches atomically, preserve recording times, retain older database event history and store non-job scopes separately from UUID job IDs. Startup no longer waits for PostgreSQL delivery; the audit Compose overlay waits for process start instead of database health.
- Add destination identity/scope binding, bounded local capacity, corruption/conflict blocking, background retries and operator audit endpoints. Extend the bilingual service dashboard with retained counts, backlog, source filters, checked record details/downloads and explicit target/replay controls. Update SQL installation, schema contract 2, OpenAPI, Compose/environment guidance and the [architecture](docs/architecture/operational-audit-ledger.md). Domain actions and audit storage are not one transaction; frontend usage analytics remain separate. Functional/database/recovery/browser tests are deferred; source version remains 1.144.2.

- Publish ZIP replacements only after the temporary archive closes successfully; handle writer/archive errors and missing-input warnings while retaining the prior complete ZIP on failure. Clean only recognized interrupted coordinator/archive temporary files at fixed job-local locations before an execution retry. Correct the workbench phase indicator so waiting review, failed execution and initial packaging no longer imply completed review/freeze or successful downstream publication.
- Add a persistent local execution coordinator around real CSV analysis and post-review packaging: serial queue, flushed/atomically published intents/checkpoints, retained review submissions, original/preparation/submission hashes and executable/lockfile/Node fingerprint. Resume interrupted managed work with bounded attempts, explicit revision-bound retry and terminal-journal/package-hash reconciliation before exposing completion. Keep the human-review boundary, timestamp-loss rejection, automatic-mode labeling and completed-job protection; do not reconstruct legacy interrupted approvals.
- Add opt-in asynchronous upload/review while retaining default synchronous API contracts, real execution/queue/retry endpoints and OpenAPI documentation. Add bilingual progress/history/retry UI, retained selected job, asynchronous React submission and a local-executor service observation/queue summary. Clarify one-process ownership, initial-package scope, legacy adoption, retained operational audit and the separately simulated original eight-task Zeebe contracts. See [architecture](docs/architecture/durable-local-execution.md) and [implementation record](docs/research/durable-local-execution-implementation-2026-10-18.md). Functional, recovery, regression, browser and Docker tests remain deferred; source version remains 1.144.2.

- Add accepted named children/descendants as sources for cross-dataset primary/child targets. Check complete model/presence/type/identity evidence before projection, retain original source/target rows and refuse nonempty references beneath absent source children. Bind exact source child reviews and full source history hashes; require stable contexts for every active source child to avoid immediate self-invalidation. Preserve primary-source selection keys and distinguish new child sources with an explicit source-key component; retain source-owned removal without current models/targets.
- Add source model choices, source/target review evidence, protocol-2 reusable drafts bound to source identity/class/prefix/key and original-source-row explanations including absent sources and primary targets. Keep primary-source draft protocol 1 and primary-to-child observation schema 1; new child-source observations use schema 2. Extend graph/RDF summaries and JSON observations with source child evidence. Generator `sodpub-instance-rdf-36` independently emits links from actual child subject IRIs, materializes own child models and enforces reference/namespace/joint graph rules. Include [workflow, examples and limits](docs/architecture/cross-dataset-child-sources.md) and an [implementation record](docs/research/cross-dataset-child-sources-implementation-2026-10-18.md). Functional/regression tests remain deferred.

- Guard manual cross-dataset mapping edits before reviewer entry, requiring explicit save/discard before context/history/removal changes while keeping draft checks and explanations available. Use history response schema 2 whenever retained child endpoints occur, preserving primary-only schema 1 and the stored history schema/revision; prevent old clients from confusing child and primary selections. Reuse fully checked source/target views only within a single RDF call under strict input-object identity; never cache across requests.

- Add primary-source links to accepted named children/descendants in other local jobs. Resolve only emitted targets under full own/ancestor presence and value/type/identity checks, preserve original target rows and separately explain known target rows without children. Bind exact target child reviews and full child-history hashes; expose review evidence and retain source-owned stale removal without target availability. Independently rebuild target views during RDF generation without copying target graphs (`sodpub-target-child-relation-check-1`, `sodpub-instance-rdf-35`).
- Add stable child review context `sodpub-nested-context-2`, binding primary review hash/index and intrinsic data/model/ontology evidence while excluding unrelated relationship decisions. Preserve earlier replay/context rules and require top-down ancestor migration for new confirmations. Add primary/child cross-dataset JSON relationship drafts with strict source/target column/model bindings, imported-rule preservation, pending-input guards and fresh individual review. Include [examples, API and scope](docs/architecture/cross-dataset-child-targets.md), [context migration](docs/architecture/nested-review-context.md) and an [implementation record](docs/research/cross-dataset-child-targets-implementation-2026-10-18.md). Functional/regression tests remain deferred at the maintainer's request.
- Add an original-source-reference explorer for checked child-target mappings, including failing previews. Recheck both locked job contexts and the full assessment; distinguish empty/partial/invalid/missing-row/absent-child/resolved references and render original target own/ancestor presence. Explain actual per-object types/domain/range, namespace overlap and full-scan target reference use with selected required/non-self/unique/cardinality results. Retain observation time, source/target hashes and review bindings in downloadable JSON; bound responses to 64 KiB and lexical excerpts to 200 UTF-16 units. Guard imports/model/review actions while loading and clear observations on context changes. No review or export approval is created.
- Check exact serialized RDF receipt size against the existing 2 MiB reader bound before writing new output files or marking ZIP stale; explain preview/evidence limits in the frontend.

- Add joint primary-entity outgoing-link coverage: optionally require at least one object-property link per original data row across alternative optional relationship columns and hierarchy/additional primary-child links. Show complete covered/uncovered counts and bounded original-row findings, including incoming-only rows; child and separate-target entities gain no new obligation. Exclude literals/type assertions and independently enforce the retained choice during generation/current download.
- Add a JSON download of loaded combined graph observations, including blocked previews, with exact revision, data/review/target hashes, selected policy/assessment and bounded findings. Distinguish browser download time from server validation time; grant no approval or server mutation, and preserve preview/confirmation after local download failure.
- Integrate German/English controls, revision-bound export confirmation, saved-policy history and strict API contracts (`sodpub-combined-relation-graph-5`, coverage-selected `sodpub-combined-graph-policy-5`, `sodpub-instance-rdf-34`). Earlier policies retain their assessment methods/shapes and old receipts stay retained. Include [manual examples and scope](docs/architecture/joint-source-coverage.md) and an [implementation record](docs/research/joint-source-coverage-implementation-2026-10-18.md). Functional/regression tests remain deferred at the maintainer's request.

- Add bounded grouped/negated conditional classes for primary row entities: AND/OR/NOT, exact text/decimal/nonempty criteria, canonical groups, shared rule/class limits and full node/condition counts. Inspect every numeric branch independently; invalid nonempty numbers block the new model and cannot create class matches through negation. Preserve legacy rule methods/report shapes and use actual row types in literal, relationship and child checks.
- Add German/English expression editing, saved-rule restoration, explained numeric findings and portable UTF-8 JSON class-rule drafts with exact column-name/position bindings, declared-class checks, pending-input guards and renewed individual confirmation. Introduce row-model method 7, applicability 13, local/separate relationship methods 12/10 and independently checked RDF generation (`sodpub-instance-rdf-33`), retaining old receipts. Include a [manual example and scope](docs/architecture/primary-row-class-expressions.md), OpenAPI variants and an [implementation record](docs/research/primary-row-class-expressions-implementation-2026-10-18.md). Compilation passed; functional/regression tests remain deferred at the maintainer's request.

- Add an explicit joint maximum of different target IRIs per source entity across all exported object properties, including hierarchy/additional child links and separate local targets. Deduplicate repeated source/target pairs, retain full distributions/violation counts with bounded findings and combine with incoming-source, connectivity and cycle rules. Add bilingual controls, saved-policy history, strict API contracts and independent generation/download enforcement (`sodpub-combined-relation-graph-4`, `sodpub-combined-graph-policy-4`, `sodpub-instance-rdf-32`). Include [example and scope](docs/architecture/joint-outgoing-targets.md) and [implementation note](docs/research/joint-outgoing-targets-implementation-2026-10-16.md). Functional/regression tests remain deferred at the maintainer's request.

- Add grouped AND/OR and negated child-presence expressions, bounded to four node levels, eight condition occurrences, 24 nodes and eight operands per group. Canonically sort operands, refuse duplicate canonical siblings and inspect every numeric criterion across all original rows, including NOT/short-circuited/inherited-absence branches. Preserve earlier presence/report bindings and excluded-populated-value refusal; expression-controlled models use assessment 5/6.
- Add German/English rule-tree editing, canonical summaries, per-node match counts and original-row node/numeric/exclusion findings. Include expression presence in child templates, review/history/ancestor bindings, strict API contracts and independently checked RDF generation (`sodpub-instance-rdf-31`). Add [grouped-address and negated hierarchy examples](docs/architecture/nested-presence-expressions.md) and an [implementation note](docs/research/nested-presence-expressions-implementation-2026-10-16.md). Functional/regression tests remain deferred at the maintainer's request.

- Add bounded UTF-8 JSON import/download of complete additional relationship drafts, including endpoint keys, same-row/ordered-column references, explicit rules and exact identifier/reference column-name/position/order bindings. Refuse incompatible tables, unavailable models/properties and unintended retained-key replacement; successful imports require a fresh preview and confirmation. Add German/English guidance and file-read/dirty/context guards, [importable examples](docs/architecture/nested-relations.md#portable-relationship-drafts) and an [implementation note](docs/research/nested-relation-templates-implementation-2026-10-16.md). Functional/regression tests remain deferred at the maintainer's request; review/RDF semantics and versions are unchanged by this draft transfer.

- Extend reviewed child relationships to primary-to-child links in the same dataset, including exact cross-row identifier tuples. Omit `sourceKey` explicitly for primary sources; require a child target and refuse primary-to-primary selections in this workflow. Include every primary row, preserve leading zeros, apply actual conditional source types, and block missing same-row targets rather than filtering source rows by child presence.
- Add German/English primary-source selection, scope guidance and complete unconditional/conditional class summaries for both endpoints. Retain child-source assessment method 1 and existing context bindings; use method 2 for primary sources, keeping the same review/history/removal paths and bounds. Generator `sodpub-instance-rdf-30` includes the links in independent RDF and joint graph checks. Add strict OpenAPI contracts, a [primary-to-child example](docs/architecture/nested-relations.md#primary-to-child-example) and [implementation note](docs/research/primary-child-relations-implementation-2026-10-15.md). Core/API/frontend compilation passed; functional/regression tests remain deferred at the maintainer's request.

- Add separately reviewed object-property relationships from emitted child resources to primary/child entities in the same dataset. Resolve either the same original source row or exact ordered identifier columns; preserve leading zeros and original source/target/duplicate/cycle/coverage/cardinality rows. Apply existing reference rules to emitted instances, reject unknown/absent targets and populated reference columns beneath absent source children, and refuse duplicate selections. Up to eight active relationships; per-selection acyclicity requires the same child source/target model.
- Add authenticated no-store child-relationship options/preview/review APIs, separate bounded decision history, explicit acceptance/rejection/removal and source-owned stale removal without current models. Bind complete child-review history and source/model evidence, mark ZIP stale and require renewed relationship confirmation after child-model decisions without creating circular model dependencies. Integrate German/English editing, history and RDF summaries; independently recheck links in generator `sodpub-instance-rdf-29`, include them in joint graph policies and retain immutable export evidence/current-download binding. Include [examples and scope](docs/architecture/nested-relations.md), OpenAPI contracts and an [implementation note](docs/research/nested-relations-implementation-2026-10-15.md). Functional/regression tests remain deferred at the maintainer's request.

- Add explicitly reviewed named child hierarchies up to three child levels and four active models using optional `parentKey`. Refuse missing/self/cyclic parents and depth violations, including upstream changes that would make existing descendants too deep. Inherit ancestor presence, check actual direct-parent classes/IRIs and preserve source-row identity/findings, omitted-populated-value refusal, numeric condition checks and total export bounds.
- Bind exact accepted ancestor records by key, one-based history decision index, hash, actor and timestamp; replay historical dependencies and require renewed downstream confirmation after ancestor reviews. Guard removal until direct children are removed or reparented, preserving source-owned leaf removal without current source/model/ontology availability. Add guided parent choices, hierarchy/history/export evidence, dependency-safe template drafts and independent topologically ordered RDF composition (`sodpub-nested-resources-4`, `sodpub-instance-rdf-28`), preserving earlier direct-child assessment bindings and old export receipts. Include a [three-level geography example](docs/architecture/nested-resources.md#three-level-geography-example), API contracts and [implementation note](docs/research/nested-hierarchy-implementation-2026-10-15.md). Functional/regression tests remain deferred at the maintainer's request.

- Add explicit child-resource existence conditions: one to four exact-text, exact-decimal-range or nonempty criteria combined with AND/OR. Canonicalize criteria, reject equivalent duplicates, allow distinct alternatives on the same column, retain per-condition match counts and explain excluded rows with original-row condition results. Inspect every numeric condition across all source rows and block invalid nonempty values even when another operand decides presence. Preserve method-1/2 report bindings; new conditions use `sodpub-nested-resources-3` and RDF generator `sodpub-instance-rdf-27`.
- Integrate conditional child existence into guided German/English controls, draft template import/export, preview/review/history, independent RDF materialization and export evidence. Preserve omitted-populated-row refusal, primary subjects, collision checks and conservative bounds. Include a [conditional-address example/template](docs/architecture/nested-resources.md#conditional-address-example), OpenAPI updates and a separate [implementation note](docs/research/conditional-children-implementation-2026-10-15.md). Functional/regression tests remain deferred at the maintainer's request.

- Add explicit any/all nonempty child-resource presence criteria on one to eight columns. Apply identity/domain/datatype/value rules only to emitted children, retain original source-row and duplicate-first-row findings, display emitted/omitted counts/examples and block omitted populated child rows or zero-child selections. Recheck independently during RDF export and retain presence in decisions/receipts (`sodpub-nested-resources-2`, `sodpub-instance-rdf-26`); unchanged every-row reviews preserve method 1 and their original assessment binding. Existing total statement bounds stay conservative across all source rows.
- Add bounded UTF-8 JSON import/export of complete child-model drafts, including presence and literal rules. Reject invalid fields/positions/retained-key changes without replacing inputs, prevent competing edits/checks/saves during loading and require fresh preview/confirmation. Include German/English controls, an [optional-address example/template](docs/architecture/nested-resources.md#portable-model-drafts-and-optional-address-example), updated API/schema/status documentation and a separate [implementation note](docs/research/nested-presence-implementation-2026-10-15.md). Functional/regression tests remain deferred at the maintainer's request.

- Implement the first stage of nested RDF resources: one named child per source row with inherited single/composite identity, a separate prefix, directly checked parent link/child class and up to eight literal mappings with existing value rules. Add preview, explicit acceptance/rejection/removal, bounded source/model/assessment history, stale recovery, authenticated API contracts and German/English guided editing.
- Include up to four confirmed child models in local instance RDF, independently rechecking ontology/value applicability and refusing source/sibling/known-target IRI overlap. Count child links in combined graph policies, bind nested history into export revisions and retain child summaries/confirmation evidence (`sodpub-instance-rdf-25`). Mark ZIP stale while preserving CSV/CSVW and historical receipts. Include [example and scope](docs/architecture/nested-resources.md); functional/regression tests remain deferred at the maintainer's request.

- Implement revision-bound column profiles for imported-property mapping: exact empty/distinct/repeated counts, Unicode code-point lengths, ASCII/whitespace/leading-zero observations and bounded frequency previews. Add explicit draft actions for observed length bounds, complete allowed lists and matching ASCII character sets; preserve other criteria and require a fresh individual review.
- Add local search over imported property IRIs, labels, domains and ranges, plus an optional supported-literal display filter retaining the current selection. Add read-only comparison of up to ten current candidates against the same column/model/rules, with domain, datatype and rule summaries. Include authenticated no-store API contracts, bounds, German/English controls and [examples/scope](docs/architecture/mapping-assistance.md). Functional/regression tests remain deferred at the maintainer's request; RDF generator and the evaluated semantic catalog remain unchanged.
- Add JSON downloads of loaded column-profile and property-comparison snapshots, retaining observation time, context revision and source/CSVW hashes without changing persisted job evidence or authorizing a review decision.

- Implement explicit lexical character rules for imported literal assignments: complete-cell ASCII digits/letters/alphanumeric, exact case-sensitive prefix/suffix and detected outer ECMAScript whitespace. Retain combined violation counts/findings, bind canonical criteria to review tokens, restore saved rules and independently enforce them during RDF generation (`sodpub-instance-rdf-24`). Add German/English controls, read-only history/export summaries and API contracts.
- Add three built-in value-rule drafts and bounded portable JSON rule-template import/export. Replace only draft rules, require a fresh assessment/confirmation and prevent concurrent property checks/saves during file loading. Include [examples and scope](docs/architecture/literal-lexical.md). Functional/regression tests are deferred at the maintainer's explicit request; compilation is recorded separately.

- Add explicitly reviewed inclusive literal length bounds, counted as Unicode code points without rewriting values. Explain short/long cells with actual lengths, keep empty cells under the required-value rule, bind canonical bounds to confirmations, restore saved controls and retain them in history, application integrity and RDF export evidence. Combine with existing value/datatype rules, add independent core enforcement and German/English controls, API schemas and [examples/scope](docs/architecture/literal-length.md) (`sodpub-instance-rdf-23`).

- Add weak source-graph connectivity analysis including every reviewed source row, isolated entities and actually referenced target IRIs, with deterministic bounded component examples. Optionally require exactly one component for an explicitly confirmed export; combine with acyclicity and incoming-source limits, retain the choice in history and revalidate current downloads. Include literal-only exports, independent core enforcement, German/English controls, API contracts and [example/scope](docs/architecture/connected-export.md) (`sodpub-instance-rdf-22`).

- Add an optional joint maximum of distinct source entities per referenced target IRI across all exported object properties. Deduplicate repeated source/target pairs, include separate local targets, retain full count distributions with bounded findings, bind the maximum to export confirmation and revalidate it at download. Combine with joint acyclicity, expose German/English controls and retained-history summaries, and independently enforce it in core RDF generation (`sodpub-instance-rdf-21`). Include [example and scope](docs/architecture/joint-target-use.md), API contracts and service/browser coverage.

- Add a read-only retained RDF export history with original actors/timestamps, confirmed policies, hashes and current/stale/unassessed/damaged status. Preserve readable evidence when current target/model validation is unavailable, and expose downloads only for current revisions with independent revalidation. Include German/English controls, the authenticated no-store API contract, [workflow and scope](docs/architecture/instance-rdf-history.md) and service/browser coverage. Existing generator versions, export receipts and confirmation semantics remain unchanged.

- Add an explicit joint acyclicity policy for confirmed source RDF export revisions. Keep failed previews inspectable, block cyclic export generation, bind policy selection into the revision and retain passing assessments in export receipts. Recheck the retained policy at download and reject damaged policy/assessment evidence or mismatched repeat confirmations. Add German/English controls, API contracts, independent core enforcement and [workflow/scope](docs/architecture/combined-graph-policy.md) (`sodpub-instance-rdf-20`).

- Add joint cycle inspection of all validated object relationships from the source export. Use iterative strongly connected components for multiple outgoing properties, report cyclic groups/entities/references/distinct statements and retain bounded row/property/IRI findings. Display German/English scope and results in the RDF preview and retain the report in export evidence (`sodpub-instance-rdf-19`). Preserve per-selection cycle enforcement; global review rules and target-graph traversal remain open. Include [examples and scope](docs/architecture/combined-relation-graph.md) and regression coverage.

- Add explicit per-target reference cardinality to same-dataset and separate-target relationships. Support inclusive minimum/maximum counts, include unused and conditional target rows, report bounded count findings and bind canonical rules to review tokens/removal history. Add German/English controls, saved-bound restoration, API schemas and independent RDF enforcement (`sodpub-instance-rdf-18`). Preserve earlier assessment policies when disabled. Include [examples and scope](docs/architecture/target-cardinality.md) and regression coverage.

- Make imported literal assignments reviewable before RDF export: show positional columns, property IRIs, actual datatypes and confirmed required/unique/numeric/allowed-value rules in the German/English preview. Reuse the same read-only rule summary in property history, including removed assignments. Return each historical assessed range, resulting CSVW datatype and retained policy from property options; distinguish rejected candidates from applied datatypes. Preserve existing export revisions and rule enforcement.

- Add explicit allowed-value lists for imported literal columns, with exact matching, bounded findings and up to 100 distinct nonempty choices. Canonicalize list order, bind membership to review tokens, preserve source spelling and combine with existing value/datatype rules. Add German/English editing, saved-list restoration, API schemas and independent RDF enforcement (`sodpub-instance-rdf-17`). Include [examples and scope](docs/architecture/literal-allowed-values.md) and regression coverage.

- Add explicit numeric ranges to imported literal value rules, with exact decimal bounds, inclusive/exclusive endpoints and separate syntax/range findings. Preserve CSV lexical values, canonicalize only rule bounds, bind them to review tokens and retain them in RDF evidence (`sodpub-instance-rdf-16`). Restore saved controls and block incomplete or invalid intervals. Preserve required/unique-only policies. Include German/English controls, API schemas, [examples and guide](docs/architecture/literal-numeric-ranges.md) and regression coverage.

- Add optional required-value and exact lexical uniqueness rules for imported literal columns. Report missing values, duplicate occurrences and first-row evidence; bind rules to assessments and reviews, restore saved selections and enforce them during RDF generation (`sodpub-instance-rdf-15`). Keep disabled rules compatible with legacy assessments and retain active rules during removal. Add German/English controls, API contracts, [examples and scope](docs/architecture/literal-value-rules.md) and core/API/browser coverage.

- Support twelve built-in restricted XSD integer types in ontology inspection, property review, CSVW application and local RDF export (`sodpub-instance-rdf-14`). Check exact bounds without floating-point rounding, retain original signs/zeros, and explain format, bound and length findings in German/English. Bind applicability policy 7 and integer policy 1 to current confirmations. Include [examples and scope](docs/architecture/integer-literals.md), core boundary tests and a real API/browser workflow.

- Preserve timestamps during bulk API acceptance and automatic CLI/batch review: datetime-to-date reductions now require an explicit per-suggestion decision. UI bulk acceptance skips reductions while retaining previous choices and explains lost time, fractional precision and timezone in German/English. Detect the rule inside composed/legacy proposals, preserve the entire original cell and keep ledgers, saved decisions and actual changes consistent. Include full-pipeline and real API/browser regressions; see [review behavior](docs/architecture/temporal-literals.md#csv-review-before-mapping).

- Support reviewed `xsd:dateTime` and `xsd:time` literal properties from imported ontologies. Validate calendar dates, clocks and numeric offsets with bounded, explained findings and timezone-presence counts. Preserve fractional precision, original zones and lexical identifiers through CSVW application and RDF generation (`sodpub-instance-rdf-13`). Retain temporal assessment policy 6 and the existing review/approval gates; preserve previous range policies. Add German/English guidance, [examples](docs/architecture/temporal-literals.md) and core/API/browser coverage.

- Add optional complete target coverage for same-dataset and cross-dataset relationships. Identify unused target rows/IRIs, bind the rule to explicit review decisions, restore saved settings and enforce each selection independently during RDF generation (`sodpub-instance-rdf-12`). Retain coverage counts in export evidence and invalidate current exports when target snapshots change. Explain the incompatibility with same-dataset acyclicity; preserve legacy assessments when disabled. Include German/English controls, [examples and scope](docs/architecture/target-coverage.md), API contracts and regression coverage.

- Add explicit numeric ranges for conditional row classes, including inclusive/exclusive bounds, exact decimal comparison, mixed AND conditions, bounded invalid-cell findings and German/English controls. Bind canonical rules to model reviews, per-row applicability and RDF evidence with generator `sodpub-instance-rdf-11`; preserve text-only policy behavior and lexical identifiers. See the [numeric workflow](docs/architecture/numeric-class-rules.md).

- Add optional acyclicity checks for same-dataset relationships, including self cycles and exact composite identifiers. Report cycle counts and bounded source/target row pairs while excluding inbound tails; use iterative traversal for long chains. Bind the rule to preview/review/removal evidence and independently enforce it in RDF generator `sodpub-instance-rdf-10`. Preserve default cycle-allowing behavior, reject this rule for separate targets and explain its incompatibility with required references on every row. Include German/English controls, [hierarchy examples and scope](docs/architecture/acyclic-row-relations.md), API contracts and regression coverage.

- Extend conditional row classes with explicit AND conditions over two to four distinct columns. Canonicalize complete conjunctions, reject repeated columns and duplicate equivalent rules, and retain the legacy single-condition format. Evaluate complete rules consistently in match previews, literal/relationship eligibility and RDF generation (`sodpub-instance-rdf-9`); bind every condition to confirmations and retained evidence. Add German/English controls, canonical-order reload, API contracts, [a compound-condition example](examples/datasets/conditional-records-and.csv) and regression coverage.

- Add reviewed conditional row classes using up to eight exact column-value rules and at most four distinct classes from one retained ontology. Canonicalize rules, preserve identifiers, preview full-row match counts and actual row types, restore frontend selections and bind confirmation to the exact rules. Check literal domains on nonempty values and relationship domains/ranges on each resolved source/target pair, with bounded row findings. Export only matching types with `sodpub-instance-rdf-8` and retain conditional evidence; preserve legacy model/assessment policies. Include German/English controls, [synthetic examples and guide](docs/architecture/conditional-row-classes.md) and core/service/API/browser regression coverage.

- Add an optional unique-target rule for reviewed relationships: each resolved target IRI may be referenced by at most one source row within an ordered relationship selection. Count reused targets and additional references over all rows, show first-reference row evidence, and enforce the rule again during local RDF generation with `sodpub-instance-rdf-7`. Bind rules to confirmations, restore saved selections and retain legacy assessment shapes when disabled. Include German/English controls, a [reused-place example](examples/datasets/records-reused-place.csv), API contracts and regression coverage. This is a local cardinality check, not a graph-wide or inferred ontology constraint.

- Add optional required-reference and no-self-reference rules for same-dataset and cross-dataset relationships. Explain violations in German/English, bind canonical rules to preview tokens and decisions, restore retained rules on selection and preserve them in removal history. Revalidate rules for RDF access and independently enforce them with generator `sodpub-instance-rdf-6`; retain old exports and legacy no-rule decisions. Reject malformed policies and inconsistent review evidence. Include core, service and browser regressions; see [relationship rules](docs/architecture/row-relations.md#explicit-relationship-rules).

- Support one to four explicitly reviewed classes per row entity from the same retained ontology. Preserve subject identifiers, canonicalize additional class sets and require all named domain/range declarations to be explicitly satisfied. Add model policy 3, literal applicability policy 2, same-dataset relationship policy 3 and target relationship policy 2 while preserving legacy single-class assessments. Export every reviewed type with `sodpub-instance-rdf-5`, count types toward the statement limit and retain historical exports. Bind full class sets to review/application/target evidence, guard active literal mappings and reject stale relationship exports after type changes. Include German/English controls, reload support, a [synthetic ontology](examples/ontologies/multi-class-records.ttl) and core/API/browser regressions.

- Retain explicit cross-dataset relationship decisions with source/target CSV and CSVW hashes, confirmed row-model evidence, reviewer, rationale and bounded history. Include accepted links in local instance RDF using `sodpub-instance-rdf-4`. Revalidate all target snapshots under ordered multi-job locks for preview/export/current download; block changed or missing targets, support removal without target availability and preserve immutable historical exports. Add German/English decision/history controls, unsaved-edit interlocks, API contracts and regression coverage. See [cross-dataset relationships](docs/architecture/target-row-relations.md).

- Add a read-only preview for relationships to another completed local dataset and its reviewed class/key. Bind source and target contexts to a paired revision, match complete identifiers against the target CSV and construct target IRIs from its model. Check source domain and target range separately, explain missing targets and overlapping IRIs, and reject stale models or invalid local paths. Acquire both metadata locks in deterministic order and normalize Windows lock keys. Include German/English target selection, two synthetic datasets, API/service/browser checks and [scope documentation](docs/architecture/target-row-relations.md). Explicit decisions and RDF export are implemented in the follow-up above; checking alone remains read-only.

- Extend reviewed row relationships to two-to-four-component targets with ordered reference-column selection. Resolve whole lexical tuples, distinguish partially empty references from entirely empty omissions, bind decisions/removals to every selected column and preserve separate relationships sharing a first column. Export exact target row IRIs with `sodpub-instance-rdf-3`, retaining previous exports as history. Single-column assessments keep policy 1; composite assessments use `sodpub-row-relation-check-2`. Include German/English controls, regression coverage and a [composite reference example](examples/datasets/composite-record-relations.csv).

- Support two to four ordered identifier columns in reviewed row models and literal RDF exports. Check complete-tuple uniqueness and every component, preserve leading zeros and encode components as separate IRI segments. Retain the existing single-column definition/policy without migration, add composite model policy `sodpub-row-subject-model-2`, restore selections in the German/English workbench and bind order to review revisions. Composite relationships require the complete multi-column selection added above. Add a synthetic example and [model documentation](docs/architecture/row-subject-model.md).

- Retain explicit acceptance, rejection and removal of row relationships with reviewer/rationale, source bindings and bounded decision history. Reject stale/concurrent decisions, support removal of obsolete reference columns and keep CSV/CSVW unchanged. Export current accepted links as RDF named-node targets, including relationship-only exports, with separate reference counts and generator policy `sodpub-instance-rdf-2`. Revalidate all active relationships before previews, generation and current downloads; preserve historical exports. Add German/English review controls and unsaved-edit protection. See [row relationships](docs/architecture/row-relations.md).

- Preview references between rows using exact target identifiers and object properties from the reviewed model's ontology. Preserve leading zeros, check direct domain/range, explain missing targets and count self references separately. Bind checks to current source/model revisions, provide German/English controls and a synthetic example. The preview is read-only; application uses the separate explicit review above.

- Generate local row-instance RDF from current reviewed subjects and applied imported properties, with preview, explicit confirmation and authenticated Turtle download. Preserve lexical values, list excluded columns, omit exactly empty cells and retain revision-specific RDF/checksum evidence. Reject stale or damaged current downloads; no portal publication. See [instance RDF export](docs/architecture/instance-rdf-export.md).

- Apply, reject and remove imported properties through explicit, assessment-bound reviews. Preserve CSV bytes, update one CSVW property/datatype, retain history and rebind the confirmed row definition. Invalidate publication approvals before semantic changes and verify imported-source evidence during readiness checks. Protect active imports against curated mapper overwrites and row-definition changes; see [imported property review](docs/architecture/imported-property-review.md).

- Add read-only imported-property checks against the saved row model: direct domain agreement, bounded literal rules over all column values, separate empty/invalid/unassessed counts and explained German/English findings. Bind requests to the current model/data/import revision and reject stale contexts. No automatic assignment, inference or evidence mutation; see [property check scope](docs/architecture/ontology-property-check.md).

- Add a reviewed row subject model: choose an identifier column, HTTP(S) prefix and imported class; check all identifiers, preserve leading zeros and preview subject IRIs. Retain revision-bound confirmations and review history, reject stale/concurrent saves, and flag changed source evidence. Include German/English UI and unsaved-edit protection. This prepares entity modeling without applying imported properties or emitting RDF. See [row subject model](docs/architecture/row-subject-model.md).

- Start broader ontology modeling with a local Turtle import and German/English inspection panel. Preview named classes, properties, domains and ranges; retain exact source, checksum, base IRI and explicit reviewer confirmation. Preserve duplicate import evidence, bound input/history and mark the ZIP stale. Imported vocabularies are not yet applied to the mapper; relationships and instance RDF remain open. See [ontology import](docs/architecture/ontology-import.md).

- Add a German/English object-storage export dialog with destination, count/size preview, explicit reviewer confirmation and content/target revision checks. A new reviewed-export endpoint rejects stale revisions before upload; existing direct API export remains supported. Exclude mutable package-refresh coordination state from exported evidence.

- Add a data-steward-protected object-storage history API and German/English workbench view for the latest 50 export attempts. Retain missing/damaged receipts as unavailable, display confirmed upload counts and incomplete paths, and never retry exports while reading history.

- Harden S3 evidence export: scope configured prefixes by job and attempt, retain atomic progress receipts, stop without automatic retries on uncertain transfers, reject linked artifacts before upload and close clients/streams. These working-tree changes postdate the immutable 1.144.2 archive.

## 1.144.2 — 2026-10-07

- Restore fresh validation-profile setup after the init-dcat-ap-de fork stopped serving two pinned files. Fetch those exact assets from SEMICeu at the same commit; retain all original lock hashes and base IRIs, and record effective download URLs. Fresh setup verified all 26 files. Includes the 1.144.1 frontend build-order fix.

## 1.144.1 — 2026-10-07

- Fix clean frontend Docker builds: build the core workspace before frontend type checking, which follows type-only API imports and needs core declarations. Fresh 1.144.0 archive verification exposed the missing dependency; preserve that archive as historical evidence.

## 1.144.0 — 2026-10-07

- Improve piveau comparison readability with translated field labels, expandable distribution properties and explicit local-only/portal-only values. Clarify that distribution numbering is not cross-portal identity matching.

- Compare piveau distributions as grouped property sets with multiplicity, detecting swapped licence/URL associations and added duplicate distributions while ignoring rewritten node identifiers.

- Correct piveau repeat-publication handling: documented HTTP 304 (metadata unchanged) is retained as accepted and explained explicitly in the workbench and publication history.

- Integrate piveau Hub Repo into the service dashboard with read-only catalogue checks, configuration diagnostics, translated messages and persistent incident handling.

- Add a field comparison of saved RDF and piveau portal metadata to the manual check. Compare titles, descriptions, licences and distribution URLs with language/datatype awareness; ambiguous datasets do not yield a comparison.

- Add a manual piveau portal-state check in the workbench with a role-protected API, bounded Turtle responses and distinct retrieval outcomes. Checks the current configured catalogue without publishing or retrying transfers; indexing and metadata equality remain unverified.

### Added

- Add piveau Hub Repo as a metadata publication target alongside CKAN: revision-bound preview, existing validation/signoff gates, explicit workbench confirmation, stable original IDs and exact DCAT-AP.de Turtle transfer. Retain attempt evidence and distinguish accepted, rejected and uncertain outcomes; no automatic retries or redirects. Include opt-in Docker configuration. CSV hosting remains external; no Hub Store upload is claimed.

- Add per-column automatic/text datatype choices to semantic mapping, including revision-bound draft recovery. Recompute eligible properties, record the explicit overrides and original inferred types, update CSVW and invalidate publication approvals without changing CSV bytes. Preserve leading zeros; reject unsupported types and incompatible property assignments.

- Add column-name search, decision/ambiguity filters, decision progress and bounded CSV examples/statistics to semantic mapping review. Filters preserve all decisions and saving includes hidden columns; matching rules and catalog versions remain unchanged.
- Add an authorized local CKAN publication-history API and German/English workbench view for the latest 50 attempts, confirmed steps and incomplete evidence. Write attempt results atomically; reading history never contacts or mutates a portal.

- Bundle the eight locked EU vocabulary graphs with source provenance, reuse notices and byte-preserving Git attributes. Normal profile setup uses them without a host cache, then verifies eighteen remaining downloads; existing profile hashes remain unchanged. CI/release workflows retain the setup source report.

- Explicit offline import of retained DCAT profile snapshots, with all source and existing destination hashes checked before copying. Add a read-only setup-only Compose override and report the selected profile source in Docker verification. Preserve upstream integrity failures; do not change the profile lock.
- Docker browser checks close the default assistant before interacting with the workbench.

- Retain JSON/HTML browser reports and failure traces in CI and release workflows, including failed runs.
- Refuse existing local release directories and concurrent reservations; preserve historical source archives and checksum evidence.

- Add separate tab-local metadata and semantic mapping draft recovery bound to server revisions. Validate recovered fields and assignments, reset confirmation, retain API conflict checks and report unavailable storage.

- Add tab-local CSV review draft recovery after reload or job switching, with explicit restore/delete, exact suggestion matching, malformed/stale draft rejection and visible storage failures. Completed reviews retain server history and remove the local copy.

- Add explicit CSV delimiter selection to the German/English upload form, multipart API and core parser. Retain detected/selected dialect evidence and job metadata; preserve interpretation through review, output and semantic mapping reload.

- Confine legacy artifact reads to regular files in the selected job, reject sibling-prefix and symlink/junction escapes, and return generic errors for missing artifacts. Extend API integration with eleven regressions and retain reports in CI/release workflows.

- Warn before discarding unsaved review, publication metadata and semantic mapping edits through browser navigation, dataset switching or a new upload; preserve drafts on cancellation.
- Prioritize CSV record-width consistency over candidate width during delimiter detection, with regression cases for all four supported separators.

- Reproducible Münster K2 population corpus candidate: verified source/license receipts and publisher checksum, 20 unchanged rows, deterministic offline sampler, blank independent assessment sheets and provenance.

- Acquire the second real corpus candidate: Unfallatlas 2024, Saxony (K5). Retain the official catalog's CSV-resource license, ZIP, codebook and license text; verify both extracted files. Select 20 rows from 12,847 eligible observations using the existing source-hash/row-number rule, preserving six original coded fields and leading zeros. Include the attributed dl-de/by-2-0 excerpt, provenance/selection records, an offline sampler and tests through the existing npm test command. Generate separate blank assessment sheets; no human judgments, SODPUB candidate scores or empirical outcomes are supplied.

- Acquire the first real empirical corpus candidate (DWD K4, station 00011, 2024), retaining the original archive, station list, documentation, license and download hashes locally. Verify all 13 extracted members and prepare 20 reproducibly selected rows with original wind-field values and headers preserved. Record the pre-sampling amendment from unavailable temperature/precipitation fields to documented wind parameters. Include the CC-BY-4.0 excerpt, attribution, selection/intake records, an offline sampler and four regressions in the existing npm test command. Prepare separate blank assessor sheets; no independent judgments or participant outcomes are supplied.

- Add `studyCli score-mapping-review` for independent-reference assessment of retained SODPUB review decisions and their actual CSVW assignments. Validate source/CSVW hashes, column identities, method/catalog versions and compatible decisions; distinguish accepted, rejected, pending and ambiguous outcomes. Report assignment precision, coverage and justified rejections with null empty denominators and input hashes. Add synthetic regression/CLI tests and update the evaluation workflow; human observations and reviewer-effort measurement remain outstanding.

- Add independent semantic-mapping preparation and scoring to the existing study CLI: `init-mapping-ratings`, `capture-mappings` and `score-mappings`. Preserve blank human judgments, exact source/reference/capture bindings, current catalog snapshots and complete column coverage; distinguish admissible alternatives, no-assignment, ambiguity, catalog gaps and explicit missing captures. Report candidate precision, column coverage and abstention with null empty denominators, without changing mapping rules. Include a runnable synthetic fixture, regression coverage, German assessment instructions and a manual reviewer-effort form. Extend study runtime fingerprints to the CLI's mapping/rating dependencies. Actual human reference work and empirical effectiveness remain open.

- Prepare six sourced empirical-corpus candidates, explicit resource-license uncertainties, reproducible selection rules and German provenance/assessment/adjudication/outcome forms, neutral task instructions and a rehearsal checklist. Add `studyCli init-ratings` to generate complete, source-bound but unrated header/cell sheets; reject invalid alignment and refuse overwrites, with synthetic regressions. Protocol proposal v0.4 clarifies natural versus separately seeded evidence, dataset/order confounding and the timing of output-dependent audit answers. No downloaded study corpus, independent human judgments or participant results are claimed.

- Add a prospective pilot evidence workflow to the existing study CLI: freeze protocol/instruments, software, six dataset/reference snapshots and allocation; initialize 36 unobserved run records; verify retained evidence and analyze independent repair outcomes and observed timing. Preserve missing/failed/timed-out/unscorable outcomes, null denominators and participant/dataset/order/status views. Reject changed hashes, mismatched tools/allocation, contradictory timing and duplicate runs; never overwrite existing lock/template/report files. Add synthetic regression tests and practical study/analysis/instrument templates. This prepares empirical collection and does not supply participant results or validated manual ratings.
- Add an on-demand CKAN preview below the metadata editors in Steward mode and Expert's Metadata tab. Show current fields, original/normalized keywords, six files and actionable German/English prerequisites. Refresh after saved metadata/mapping changes; hide earlier readiness while loading, editing or encountering errors. Include browser coverage for these states, role errors, language switching and mobile layout.
- Add a role-protected CKAN preview with current metadata, resource hashes, target configuration and publication gates. Bind live calls to its revision, preserve per-attempt request/result evidence and repair partial uploads through stable job/resource identifiers. Cover create, repeat, failure and metadata-propagation behavior with isolated HTTP fixtures.
- Add reviewed column-to-vocabulary mapping in Steward/Expert modes: ten curated DCTerms/Schema.org properties, German/English labels, whole-token match reasons, ambiguity/abstention, datatype and full-column coordinate/date checks. Every assignment requires explicit review; unsupported columns have no fallback property.
- Add authenticated semantic-mapping read/write routes with mandatory revisions, per-column decisions, actor/rationale and retained history. Accepted properties enter CSVW; saved changes refresh the main evidence ZIP and require renewed metadata assessment/signoffs. Review/source/CSVW hashes and method/catalog versions are checked at publication gates. Add core, API and browser regressions and document the limits of this property subset.

### Changed

- Official DCAT-AP.de profile reconstruction/validation now uses the shared owned calculation layer as a fourth fixed method. Separate original-source reading from graph construction; transport exact lock bytes and all 26 ordered assets/notices, then recheck current lock, engine, complete inventory and hashes before the original import/extension rules and validator. The existing full loader composes the split steps; assessment writing requires only its original source evidence. Parent API writer/error/approval statements remain unchanged and result admission binds original job/input/profile/engine. No new endpoint, dependency, service, version or archive rewrite. All new reader/payload/parser/IPC/validation/resource/Node/Docker behavior remains unverified; see [scope](docs/architecture/official-computation.md).

- Initial execution and selected semantic calculations now share the parent-side owned Node transport. Existing unique/shared instance-RDF and local DCAT SHACL calls use typed API adapters with original arguments, explicit SHACL source characters, one active semantic calculation and code/runtime/actual-close admission. Parent domain locks, current-input checks, writes, histories, approvals and portal gates remain in their original caller bodies. Initial public protocol/guards/child/result policy and parent interruption errors remain connected through the shared driver; selected software metrics include moved/new modules. No new route, dependency, Docker service, public output artifact, version or archive rewrite. Pending inputs and aggregate resources remain separate limits; all new functional/serialization/queue/shutdown/browser/Node/Docker behavior is unverified. See [scope](docs/architecture/semantic-computation.md).

- Cooperative initial-execution shutdown now retains a queued continuation marker after actual computation return/child close, with original source/code/operation/attempt binding and a separate orderly-stop credit count. Existing user controls remain first, known failed progress does not trigger the new shutdown exception, and closed packaging retains completion priority. All three local/Zeebe automatic-limit sites preserve actual attempts minus confirmed stop credits; section/task/explicit-retry/explicit-resume resets remain unchanged in scope. Closing-time persistence failure rejects executor cleanup. Existing status/OpenAPI and bilingual workbench connect the marker/count and lifecycle labels without new endpoints, services or dependencies. New shutdown/IPC/recovery/credit/control/Node/Docker behavior remains unverified; see [scope](docs/architecture/execution-quiescence.md).

- Initial managed computation now runs in an API-owned private Node child for local preparation/completion and each version-2 Zeebe task. Existing queue/job ownership, receipt/control admission, review sealing and final package acceptance remain in the API through actual child close. Fixed interpreter/request/controller context, before/after compiled-core snapshot comparisons, serialized callbacks, small human preparation summaries and bounded private stderr connect the process boundary. Existing execution status/audit project process metadata without raw stderr; bilingual workbench details label retained observations. Current intents require the new marker, while historical/explicit legacy paths remain distinct. No dependency, new service/route, version change or archive rewrite. All new IPC/functional/browser/recovery/Node/Docker behavior remains unverified; see [scope and limits](docs/architecture/initial-computation.md).

- Reduce the root npm script list from 134 to 31 entries. Preserve all 104 `pilot:*`/`system:*` tasks under `npm run research -- <task>`, with task listing, dry-run previews, ordered execution and failure propagation. Remove duplicate API workspace aliases; update current guides, generated command hints and script inventories. Historical release/archive records retain their original commands.
- Add the project description, Florian Hahn's documented author/contact details, repository/homepage/issue links, research keywords and the documented Node.js 22 minimum to package metadata. Synchronize the lockfile without changing dependency versions.
- Include worker type checking in `npm run check`. Limit `npm run clean` to build directories so local jobs and research evidence under `data/` are retained.

### Fixed

- Generate CKAN requests from the current publication draft inside the metadata lock; refresh connector artifacts after metadata and mapping changes. Remove the assumed CC-BY license and require an explicit portal license mapping. Replace unconditional create-to-update fallback with a checked lookup and targeted patch operations; preserve unrelated portal fields/resources. Include the current DCAT-AP.de artifact in uploads.
- Keep frontend TypeScript checks without emitting intermediate files into Vite's output directory; Vite alone creates the browser bundle. This avoids redundant outputs encountered during Windows build verification.

- Correct double-prefixed DCAT theme identifiers when a full EU theme URI is supplied. Accept codes and official HTTP/HTTPS theme URIs, store canonical codes on edit, deduplicate themes and reject unsupported values before changing evidence. Add a shared theme vocabulary, multi-theme selection, a license dropdown and actionable theme-validation guidance in German and English. Preserve unknown legacy values until the reviewer explicitly removes them.

- Restore the optional MinIO service after Quay and Docker Hub refused public image pulls. Build the same historical release from official GitHub binaries with pinned SHA-256 checksums and a digest-pinned Alpine base; retain its credentials and data volume. Include upstream license/credits and a container health check. This is a local fixture, not a maintained MinIO distribution or verified SODPUB storage integration.

## 1.143.0 — 2026-09-26

Prepared local research-prototype source version. A GitHub tag, published release or deployed target architecture is not implied. See [release notes and verification](docs/releases/1.143.0.md).

### Added

- Add a service-status dashboard with actual service probes, freshness indicators, API background sampling, bounded persistent event/incident history, two-check incident confirmation and automatic recovery.
- Add the publication metadata editor with structured contact/period fields, explicit license selection, revision conflicts and current official-validation findings.
- Add reproducible local Docker builds with a production frontend, non-root read-only runtime, explicit validation-profile initialization, persistent volumes and optional PostgreSQL audit.
- Add `CITATION.cff`, `release:check` and `release:source` with a versioned source ZIP, file manifest and SHA-256 checksum.

### Changed

- Align the project LICENSE and package metadata with the publicly announced Apache-2.0 policy, as confirmed by the maintainer. Preserve branding exclusions in README/NOTICE; third-party licenses remain separate.

- Align root/workspace packages and the lockfile to 1.143.0. OpenAPI and API health report the package version; default Compose image tags identify this version. Existing artifact schema versions remain unchanged.
- Consolidate the two project README variants into the root `README.md`, including the research description, local startup guide, current boundaries, citation and branding provisions. Preserve earlier notes under `docs/archive/`.
- Bind role signoffs to the validated metadata draft, both RDF files and the official profile lock. Renew approvals after edits; retain superseded decisions and expose stale roles. Identical metadata now generates stable RDF bytes.

### Fixed

- Prevent metadata revalidation from reviving older approvals. Reject role substitution, malformed signoff input and supplied stale revisions before mutation.
- Keep the API alive when idle PostgreSQL audit/statistics connections fail; close both pools during shutdown.
- Separate Docker verification image tags from the images used for local operation.

- Restrict runtime-data exclusions to the repository/workspace roots so frontend source modules under `src/data/` remain in source archives and Git releases. The extracted-archive build exposed this packaging issue during final verification on 2026-09-27.

### CSV, semantic validation and research tooling

- Add an explicit official DCAT-AP.de 3.0 assessment/replay CLI with locked GovData shapes, 16 direct vocabulary imports, source notices and integrity checks. Normalize ground EU vocabulary graphs to make XML ordering irrelevant while rejecting changed RDF statements.
- Correct distribution access URL, media/file-type IRIs, license placement and the canonical controlled-theme namespace; retain missing or unsuitable steward values as findings.
- Implement balanced seeded pilot allocation and independent reference-based repair scoring, with complete reference checks, stable row IDs, introduced errors, separate natural/seeded and header/cell results, undefined denominators and retained unscorable outcomes. Add synthetic fixtures and clarify the proposed protocol; no participant study is claimed.
- Extend CI/release checks with official-profile tests, and release checks with API/browser tests. Archive tracked Git source with its commit and checksum; retain the external validation snapshot separately. Remote CI and public release remain unexecuted here.

- Execute the pinned SHACL engine against a versioned SODPUB DCAT core profile for each metadata artifact independently; preserve engine version, exact input hashes, effective shapes and linked RDF/JSON findings.
- Export every applied change in PROV-O with original/final values, positional identifiers and ordered composed rules. Use RDF/JS terms and N3 serialization for metadata, provenance and quality RDF, including edited metadata.
- Replace token-based RDF checks with strict Turtle parsing and statement checks. Distinguish unexecuted SHACL checks from conformance, and show actual findings in reports and the Expert workbench.
- Revalidate and refresh reports after API metadata materialization; provide `npm run validate:rdf -- <package-directory>` for read-only replay against recorded hashes.
- Add semantic regression and browser/API tests and a proposed comparative pilot protocol. Full DCAT-AP.de/CSVW conformance and empirical effectiveness remain outside these implementation results.

- Preserve every column value for duplicate/empty header labels and every empty single-column observation; reject malformed row widths and invalid UTF-8 instead of silently losing or replacing data.
- Compose rules into one explicit proposal per cell. Validate approved targets and header collisions before writing, and record actual changes separately from all review decisions.
- Replace fixed metadata scores with eight observed checks under `sodpub-quality-2`; expose data indicators separately and reject aggregation of incompatible scoring versions. Correct evaluation to read post-review validation. Preserve zero/negative outcomes in evaluation readiness checks.
- Complete individual review in Steward and Expert modes, including target edits with reasons, explicit bulk selection, pending decisions, retry, saved history and authenticated ZIP download.
- Correct repository asset paths when the pipeline starts outside the root directory. Make demo validation portable and validate the newly created run.
- Add CSV/scoring regressions, browser/API review tests and a CI browser check. Clarify local versus public status, simulated orchestration, internal validation and research limitations in README and reports.

Verification for 1.143.0: complete build, 1,149 application tests, 26 API checks, 11 browser/API cases and 17 real-container checks passed; demo-package integrity and isolated Docker cleanup were verified. See the linked release record for exact scope.

The version headings below are local development history, not proof that corresponding source releases exist in the public repository.

## 1.142.0

### Added

- Added SODPUB brand assets to the frontend under `apps/frontend/public/brand`.
- Added a SODPUB styleguide-aligned frontend theme using the dark technical palette, orange publishing accents, blue semantic infrastructure accents, Sora headings, Inter body text, and JetBrains Mono technical labels.
- Added a redesigned beta-ready publishing workbench with separate `Open Data Steward` and `Expert` modes.
- Added `Open Data Steward` mode for non-technical data stewards, portal operators, user-study participants, and publication reviewers.
- Added `Expert` mode for evidence package inspection, before/after quality metrics, provenance timeline, semantic graph preview, readiness gates, research artifacts, and API documentation entry points.
- Added a publication approval signal with green/yellow/red release status.
- Added a guided steward approval wizard for dataset check, suggestion review, metadata check, privacy check, and publishing preparation.
- Added portal publishing preview with dataset title, description, publisher, license, tags, and download file.
- Added non-technical review cards with accept, reject, and note controls as a UI-level preview for future granular review workflows.
- Added metadata and privacy summary cards for steward-facing publication checks.
- Added a completion card for finished jobs with report and evidence package actions.
- Added a user-study task card with a structured approval path.
- Added an evidence package explorer grouped by dataset, metadata, quality, provenance, graph, and operations artifacts.
- Added a before/after quality view and quality bar visualization.
- Added a semantic graph preview for dataset, metadata, activity, agent, and evidence relationships.
- Added German/English frontend i18n in `apps/frontend/src/i18n.ts`.
- Added a flag-only language toggle next to the dark/light mode toggle.
- Added persistent frontend preferences for language, theme, and workbench mode through `localStorage`.
- Added SODPUB-branded Swagger UI styling for `GET /api/docs/swagger`.

### Changed

- Updated the frontend from a Research Core workbench into a beta publishing workbench focused on steward approval and expert audit workflows.
- Updated the frontend hero, cards, buttons, progress elements, focus states, and responsive layouts to follow the SODPUB brand styleguide.
- Updated the active job/runtime area to highlight the currently running CSV file more clearly.
- Updated the Review tab to include an `Accept All` action at the top of the panel.
- Updated README frontend documentation to describe the beta workbench, Steward mode, Expert mode, i18n, SODPUB branding, and Swagger UI styling.

### Notes

- The new steward-facing granular review controls are currently frontend UX affordances. Backend review submission still uses the existing aggregate `acceptAll` workflow.
- The frontend changes are implemented without requiring backend schema changes.
- The beta workbench is intended for user studies, pilot demonstrations, and early open-data publication workflow feedback.

## 1.141.0

### Added

- Added Swagger UI endpoint `GET /api/docs/swagger`.
- Added OpenAPI export script `npm run api:openapi`.
- Added `services/api/src/exportOpenApiSpec.ts`.
- Added frontend user statistics API endpoint `POST /api/user-statistics/events`.
- Added frontend user statistics schema endpoint `GET /api/user-statistics/schema`.
- Added PostgreSQL init script `infra/db/004_frontend_user_statistics.sql`.
- Added PostgreSQL table `sodpub_frontend_user_statistics`.
- Added backend user statistics store `services/api/src/userStatistics.ts`.
- Added backend user statistics router `services/api/src/routes/userStatisticsRouter.ts`.
- Added OpenAPI schema `FrontendUserStatisticsEvent`.
- Added glassmorphism and neumorphism frontend redesign.
- Added dark mode toggle.
- Added large accessible drag-and-drop CSV upload box.
- Added frontend lazy loading through React `lazy` and `Suspense`.
- Added loading animations and progress pulse animation.
- Added process progress indicator for Upload, Analyse, Review, Package, and Freeze.
- Added optional guided tour component with local video files.
- Added local tutorial videos:
  - `apps/frontend/public/tutorials/upload-guide.mp4`
  - `apps/frontend/public/tutorials/progress-guide.mp4`
  - `apps/frontend/public/tutorials/review-guide.mp4`
- Added toast-based micro-interactions for upload, file selection, review, download, and errors.
- Added accessible live regions, skip link, keyboard focus styling, reduced-motion handling, and action-oriented layout.

### Changed

- Version updated to `1.141.0`.
- Frontend source was rewritten around a focused Research Core workbench.
- OpenAPI metadata now reports version `1.141.0`.
- API endpoint contract now includes Swagger and user statistics endpoints.
- PostgreSQL audit contract now includes the frontend user statistics table.
- Documentation now describes frontend UX and tracking behavior.

### Notes

- Frontend tracking is optional. If no PostgreSQL connection is configured, the API returns a non-persistent accepted response.
- Generated frontend events are UX/process analytics and should not be treated as empirical evaluation evidence unless a study protocol defines and validates them.

## 1.140.0

### Added

- Added executable research core architecture freeze package generator `services/api/src/researchCoreArchitectureFreezePackage.ts`.
- Added root script `npm run system:research-core-architecture-freeze-package`.
- Added root script `npm run system:research-core-architecture-freeze-ready`.
- Added API package script `npm run system:research-core-architecture-freeze-package`.
- Added research core architecture freeze package output `research-core-architecture-freeze-package.json`.
- Added research core architecture freeze decision output `research-core-architecture-freeze-decision.json`.
- Added architecture freeze Markdown output `research-core-architecture-freeze.md`.
- Added reviewer start file `REVIEWER_START_HERE.md`.
- Added release readiness freeze summary `research-core-release-readiness-freeze-summary.md`.
- Added freeze decisions output `research-core-freeze-decisions.csv`.
- Added frozen pipeline output `research-core-frozen-pipeline.csv`.
- Added cleanup plan output `research-core-cleanup-plan.csv`.
- Added paper scope guard output `research-core-paper-scope-guard.csv`.
- Added empirical next steps output `research-core-empirical-next-steps.csv`.
- Added architecture freeze checklist output `research-core-architecture-freeze-checklist.csv`.
- Added `api-router/research-core-architecture-freeze-package-runtime-plan.json`.
- Added `api-router/research-core-architecture-freeze-package-input-contract.json`.
- Added `api-router/research-core-architecture-freeze-package-decision-contract.json`.
- Added `api-router/research-core-architecture-freeze-package-cleanup-contract.json`.
- Added `api-router/research-core-architecture-freeze-package-paper-scope-contract.json`.
- Added `api-router/research-core-architecture-freeze-package-empirical-next-steps-contract.json`.
- Added `api-router/research-core-architecture-freeze-package-export-contract.json`.
- Added `api-router/research-core-architecture-freeze-package-decision-policy.json`.
- Added `api-router/research-core-architecture-freeze-package-ci-contract.json`.
- Added `api-router/research-core-architecture-freeze-package-readiness-gate.json`.
- Added `api-router/research-core-architecture-freeze-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/research-core-architecture-freeze-package`.
- Extended the evidence package validator from 1159 to 1170 required artifacts.
- Added unit tests for architecture freeze runtime plan, input contract, decision contract, cleanup contract, paper scope contract, empirical next steps contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.140.0`.
- README now documents the Research Core architecture freeze package and `system:research-core-architecture-freeze-ready`.
- Readiness artifact router extraction metadata now includes architecture freeze artifacts.
- The recommended development mode shifts from adding new meta-layers to freezing the architecture and collecting real pilot evidence.

## 1.139.0

### Added

- Added executable research core final review package generator `services/api/src/researchCoreFinalReviewPackage.ts`.
- Added root script `npm run system:research-core-final-review-package`.
- Added root script `npm run system:research-core-final-review-ready`.
- Added API package script `npm run system:research-core-final-review-package`.
- Added research core final review package output `research-core-final-review-package.json`.
- Added research core final review decision output `research-core-final-review-decision.json`.
- Added research core final review report output `research-core-final-review-report.md`.
- Added research core release readiness summary output `research-core-release-readiness-summary.md`.
- Added research core final review items output `research-core-final-review-items.csv`.
- Added research core gap resolution plan output `research-core-gap-resolution-plan.csv`.
- Added research core final signoff checklist output `research-core-final-signoff-checklist.csv`.
- Added `api-router/research-core-final-review-package-runtime-plan.json`.
- Added `api-router/research-core-final-review-package-input-contract.json`.
- Added `api-router/research-core-final-review-package-review-item-contract.json`.
- Added `api-router/research-core-final-review-package-gap-resolution-contract.json`.
- Added `api-router/research-core-final-review-package-signoff-contract.json`.
- Added `api-router/research-core-final-review-package-export-contract.json`.
- Added `api-router/research-core-final-review-package-decision-policy.json`.
- Added `api-router/research-core-final-review-package-ci-contract.json`.
- Added `api-router/research-core-final-review-package-readiness-gate.json`.
- Added `api-router/research-core-final-review-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/research-core-final-review-package`.
- Extended the evidence package validator from 1149 to 1159 required artifacts.
- Added unit tests for research core final review runtime plan, input contract, review item contract, gap resolution contract, signoff contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.139.0`.
- README now documents the research core final review package and `system:research-core-final-review-ready`.
- Readiness artifact router extraction metadata now includes research core final review package artifacts.

## 1.138.0

### Added

- Added executable research core audit report package generator `services/api/src/researchCoreAuditReportPackage.ts`.
- Added root script `npm run system:research-core-audit-report-package`.
- Added root script `npm run system:research-core-audit-ready`.
- Added API package script `npm run system:research-core-audit-report-package`.
- Added research core audit report package output `research-core-audit-report-package.json`.
- Added research core audit report decision output `research-core-audit-report-decision.json`.
- Added research core audit report Markdown output `research-core-audit-report.md`.
- Added research core audit one-pager output `research-core-audit-one-pager.md`.
- Added research core audit findings output `research-core-audit-findings.csv`.
- Added research core evidence gap register output `research-core-evidence-gap-register.csv`.
- Added research core reviewer question audit output `research-core-reviewer-question-audit.csv`.
- Added research core audit checklist output `research-core-audit-checklist.csv`.
- Added `api-router/research-core-audit-report-package-runtime-plan.json`.
- Added `api-router/research-core-audit-report-package-input-contract.json`.
- Added `api-router/research-core-audit-report-package-finding-contract.json`.
- Added `api-router/research-core-audit-report-package-gap-contract.json`.
- Added `api-router/research-core-audit-report-package-reviewer-question-contract.json`.
- Added `api-router/research-core-audit-report-package-export-contract.json`.
- Added `api-router/research-core-audit-report-package-decision-policy.json`.
- Added `api-router/research-core-audit-report-package-ci-contract.json`.
- Added `api-router/research-core-audit-report-package-readiness-gate.json`.
- Added `api-router/research-core-audit-report-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/research-core-audit-report-package`.
- Extended the evidence package validator from 1139 to 1149 required artifacts.
- Added unit tests for research core audit report runtime plan, input contract, finding contract, gap contract, reviewer question contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.138.0`.
- README now documents the research core audit report package and `system:research-core-audit-ready`.
- Readiness artifact router extraction metadata now includes research core audit report package artifacts.

## 1.137.0

### Added

- Added executable research core traceability matrix package generator `services/api/src/researchCoreTraceabilityMatrixPackage.ts`.
- Added root script `npm run system:research-core-traceability-matrix-package`.
- Added root script `npm run system:research-core-traceability-ready`.
- Added API package script `npm run system:research-core-traceability-matrix-package`.
- Added research core traceability matrix package output `research-core-traceability-matrix-package.json`.
- Added research core traceability matrix decision output `research-core-traceability-matrix-decision.json`.
- Added release capsule audit summary output `research-core-release-capsule-audit-summary.md`.
- Added claim traceability matrix output `research-core-claim-traceability-matrix.csv`.
- Added command evidence traceability output `research-core-command-evidence-traceability.csv`.
- Added artifact provenance chain output `research-core-artifact-provenance-chain.csv`.
- Added traceability checklist output `research-core-traceability-checklist.csv`.
- Added `api-router/research-core-traceability-matrix-package-runtime-plan.json`.
- Added `api-router/research-core-traceability-matrix-package-input-contract.json`.
- Added `api-router/research-core-traceability-matrix-package-claim-contract.json`.
- Added `api-router/research-core-traceability-matrix-package-command-contract.json`.
- Added `api-router/research-core-traceability-matrix-package-provenance-contract.json`.
- Added `api-router/research-core-traceability-matrix-package-audit-contract.json`.
- Added `api-router/research-core-traceability-matrix-package-export-contract.json`.
- Added `api-router/research-core-traceability-matrix-package-decision-policy.json`.
- Added `api-router/research-core-traceability-matrix-package-ci-contract.json`.
- Added `api-router/research-core-traceability-matrix-package-readiness-gate.json`.
- Added `api-router/research-core-traceability-matrix-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/research-core-traceability-matrix-package`.
- Extended the evidence package validator from 1128 to 1139 required artifacts.
- Added unit tests for research core traceability runtime plan, input contract, claim contract, command contract, provenance contract, audit contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.137.0`.
- README now documents the research core traceability matrix package and `system:research-core-traceability-ready`.
- Readiness artifact router extraction metadata now includes research core traceability matrix package artifacts.

## 1.136.0

### Added

- Added executable research core release capsule package generator `services/api/src/researchCoreReleaseCapsulePackage.ts`.
- Added root script `npm run system:research-core-release-capsule-package`.
- Added root script `npm run system:research-core-release-capsule-ready`.
- Added API package script `npm run system:research-core-release-capsule-package`.
- Added research core release capsule package output `research-core-release-capsule-package.json`.
- Added research core release capsule decision output `research-core-release-capsule-decision.json`.
- Added release capsule README output `research-core-release-capsule-readme.md`.
- Added release capsule reviewer index output `research-core-release-capsule-reviewer-index.md`.
- Added release capsule citation note output `research-core-release-capsule-citation-note.md`.
- Added release capsule manifest output `research-core-release-capsule-manifest.csv`.
- Added release capsule integrity list output `research-core-release-capsule-integrity-list.csv`.
- Added release capsule sharing checklist output `research-core-release-capsule-sharing-checklist.csv`.
- Added `api-router/research-core-release-capsule-package-runtime-plan.json`.
- Added `api-router/research-core-release-capsule-package-input-contract.json`.
- Added `api-router/research-core-release-capsule-package-manifest-contract.json`.
- Added `api-router/research-core-release-capsule-package-integrity-contract.json`.
- Added `api-router/research-core-release-capsule-package-citation-contract.json`.
- Added `api-router/research-core-release-capsule-package-sharing-contract.json`.
- Added `api-router/research-core-release-capsule-package-export-contract.json`.
- Added `api-router/research-core-release-capsule-package-decision-policy.json`.
- Added `api-router/research-core-release-capsule-package-ci-contract.json`.
- Added `api-router/research-core-release-capsule-package-readiness-gate.json`.
- Added `api-router/research-core-release-capsule-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/research-core-release-capsule-package`.
- Extended the evidence package validator from 1117 to 1128 required artifacts.
- Added unit tests for research core release capsule runtime plan, input contract, manifest contract, integrity contract, citation contract, sharing contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.136.0`.
- README now documents the research core release capsule package and `system:research-core-release-capsule-ready`.
- Readiness artifact router extraction metadata now includes research core release capsule package artifacts.

## 1.135.0

### Added

- Added executable research core reviewer handoff package generator `services/api/src/researchCoreReviewerHandoffPackage.ts`.
- Added root script `npm run system:research-core-reviewer-handoff-package`.
- Added root script `npm run system:research-core-reviewer-handoff-ready`.
- Added API package script `npm run system:research-core-reviewer-handoff-package`.
- Added research core reviewer handoff package output `research-core-reviewer-handoff-package.json`.
- Added research core reviewer handoff decision output `research-core-reviewer-handoff-decision.json`.
- Added reviewer handoff README output `reviewer-handoff-readme.md`.
- Added reviewer reproducibility protocol output `reviewer-reproducibility-protocol.md`.
- Added reviewer scope guard output `reviewer-scope-guard.md`.
- Added reviewer file index output `reviewer-file-index.csv`.
- Added reviewer command checklist output `reviewer-command-checklist.csv`.
- Added reviewer evidence map output `reviewer-evidence-map.csv`.
- Added reviewer handoff checklist output `reviewer-handoff-checklist.csv`.
- Added `api-router/research-core-reviewer-handoff-package-runtime-plan.json`.
- Added `api-router/research-core-reviewer-handoff-package-input-contract.json`.
- Added `api-router/research-core-reviewer-handoff-package-file-index-contract.json`.
- Added `api-router/research-core-reviewer-handoff-package-command-contract.json`.
- Added `api-router/research-core-reviewer-handoff-package-evidence-map-contract.json`.
- Added `api-router/research-core-reviewer-handoff-package-scope-guard-contract.json`.
- Added `api-router/research-core-reviewer-handoff-package-export-contract.json`.
- Added `api-router/research-core-reviewer-handoff-package-decision-policy.json`.
- Added `api-router/research-core-reviewer-handoff-package-ci-contract.json`.
- Added `api-router/research-core-reviewer-handoff-package-readiness-gate.json`.
- Added `api-router/research-core-reviewer-handoff-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/research-core-reviewer-handoff-package`.
- Extended the evidence package validator from 1106 to 1117 required artifacts.
- Added unit tests for research core reviewer handoff runtime plan, input contract, file index contract, command contract, evidence map contract, scope guard contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.135.0`.
- README now documents the research core reviewer handoff package and `system:research-core-reviewer-handoff-ready`.
- Readiness artifact router extraction metadata now includes research core reviewer handoff package artifacts.

## 1.134.0

### Added

- Added executable research core distribution package generator `services/api/src/researchCoreDistributionPackage.ts`.
- Added root script `npm run system:research-core-distribution-package`.
- Added root script `npm run system:research-core-distribution-ready`.
- Added API package script `npm run system:research-core-distribution-package`.
- Added research core distribution package output `research-core-distribution-package.json`.
- Added research core distribution decision output `research-core-distribution-decision.json`.
- Added research core bundle README output `research-core-bundle-readme.md`.
- Added research core operational support boundary output `research-core-operational-support-boundary.md`.
- Added research core distribution manifest output `research-core-distribution-manifest.csv`.
- Added research core architecture table output `research-core-architecture-table.csv`.
- Added research core reproducibility commands output `research-core-reproducibility-commands.csv`.
- Added research core distribution checklist output `research-core-distribution-checklist.csv`.
- Added `api-router/research-core-distribution-package-runtime-plan.json`.
- Added `api-router/research-core-distribution-package-input-contract.json`.
- Added `api-router/research-core-distribution-package-manifest-contract.json`.
- Added `api-router/research-core-distribution-package-architecture-table-contract.json`.
- Added `api-router/research-core-distribution-package-reproducibility-contract.json`.
- Added `api-router/research-core-distribution-package-boundary-contract.json`.
- Added `api-router/research-core-distribution-package-export-contract.json`.
- Added `api-router/research-core-distribution-package-decision-policy.json`.
- Added `api-router/research-core-distribution-package-ci-contract.json`.
- Added `api-router/research-core-distribution-package-readiness-gate.json`.
- Added `api-router/research-core-distribution-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/research-core-distribution-package`.
- Extended the evidence package validator from 1095 to 1106 required artifacts.
- Added unit tests for research core distribution runtime plan, input contract, manifest contract, architecture table contract, reproducibility contract, boundary contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.134.0`.
- README now documents the research core distribution package and `system:research-core-distribution-ready`.
- Readiness artifact router extraction metadata now includes research core distribution package artifacts.

## 1.133.0

### Added

- Added executable research core extraction package generator `services/api/src/researchCoreExtractionPackage.ts`.
- Added root script `npm run system:research-core-extraction-package`.
- Added root script `npm run system:research-core-ready`.
- Added API package script `npm run system:research-core-extraction-package`.
- Added research core extraction package output `research-core-extraction-package.json`.
- Added research core extraction decision output `research-core-extraction-decision.json`.
- Added research core extraction Markdown output `research-core-extraction.md`.
- Added research core script set output `research-core-script-set.csv`.
- Added research core artifact set output `research-core-artifact-set.csv`.
- Added operational support boundary output `operational-support-boundary.csv`.
- Added dissertation architecture table output `dissertation-architecture-table.csv`.
- Added research core extraction checklist output `research-core-extraction-checklist.csv`.
- Added `api-router/research-core-extraction-package-runtime-plan.json`.
- Added `api-router/research-core-extraction-package-input-contract.json`.
- Added `api-router/research-core-extraction-package-core-component-contract.json`.
- Added `api-router/research-core-extraction-package-script-set-contract.json`.
- Added `api-router/research-core-extraction-package-artifact-set-contract.json`.
- Added `api-router/research-core-extraction-package-boundary-contract.json`.
- Added `api-router/research-core-extraction-package-export-contract.json`.
- Added `api-router/research-core-extraction-package-decision-policy.json`.
- Added `api-router/research-core-extraction-package-ci-contract.json`.
- Added `api-router/research-core-extraction-package-readiness-gate.json`.
- Added `api-router/research-core-extraction-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/research-core-extraction-package`.
- Extended the evidence package validator from 1084 to 1095 required artifacts.
- Added unit tests for research core extraction runtime plan, input contract, core component contract, script set contract, artifact set contract, boundary contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.133.0`.
- README now documents the research core extraction package and `system:research-core-ready`.
- Readiness artifact router extraction metadata now includes research core extraction package artifacts.

## 1.132.0

### Added

- Added executable architecture narrative package generator `services/api/src/architectureNarrativePackage.ts`.
- Added root script `npm run system:architecture-narrative-package`.
- Added root script `npm run system:architecture-narrative-ready`.
- Added API package script `npm run system:architecture-narrative-package`.
- Added architecture narrative package output `architecture-narrative-package.json`.
- Added architecture narrative decision output `architecture-narrative-decision.json`.
- Added architecture narrative Markdown output `architecture-narrative.md`.
- Added Mermaid architecture layer diagram output `architecture-layer-diagram.mmd`.
- Added methods text block output `methods-text-blocks.md`.
- Added operational support appendix output `operational-support-appendix.md`.
- Added architecture narrative sections output `architecture-narrative-sections.csv`.
- Added architecture figure captions output `architecture-figure-captions.csv`.
- Added reviewer explanation blocks output `reviewer-explanation-blocks.csv`.
- Added architecture narrative checklist output `architecture-narrative-checklist.csv`.
- Added `api-router/architecture-narrative-package-runtime-plan.json`.
- Added `api-router/architecture-narrative-package-input-contract.json`.
- Added `api-router/architecture-narrative-package-narrative-contract.json`.
- Added `api-router/architecture-narrative-package-diagram-contract.json`.
- Added `api-router/architecture-narrative-package-methods-text-contract.json`.
- Added `api-router/architecture-narrative-package-reviewer-explanation-contract.json`.
- Added `api-router/architecture-narrative-package-export-contract.json`.
- Added `api-router/architecture-narrative-package-decision-policy.json`.
- Added `api-router/architecture-narrative-package-ci-contract.json`.
- Added `api-router/architecture-narrative-package-readiness-gate.json`.
- Added `api-router/architecture-narrative-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/architecture-narrative-package`.
- Extended the evidence package validator from 1073 to 1084 required artifacts.
- Added unit tests for architecture narrative runtime plan, input contract, narrative contract, diagram contract, methods text contract, reviewer explanation contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.132.0`.
- README now documents the architecture narrative package and `system:architecture-narrative-ready`.
- Readiness artifact router extraction metadata now includes architecture narrative package artifacts.

## 1.131.0

### Added

- Added executable full-system readiness report generator `services/api/src/fullSystemReadinessReport.ts`.
- Added root script `npm run system:full-readiness-report`.
- Added root script `npm run system:architecture-consolidation`.
- Added API package script `npm run system:full-readiness-report`.
- Added full-system readiness report output `full-system-readiness-report.json`.
- Added full-system readiness decision output `full-system-readiness-decision.json`.
- Added full-system readiness Markdown output `full-system-readiness-report.md`.
- Added architecture layer map output `architecture-layer-map.csv`.
- Added Research Core vs. Operational Support map output `research-core-vs-operational-support.csv`.
- Added grouped script inventory output `script-inventory-grouped.csv`.
- Added artifact redundancy candidate output `artifact-redundancy-candidates.csv`.
- Added dead/support-only artifact output `dead-or-support-only-artifacts.csv`.
- Added minimal research pipeline output `minimal-research-pipeline.md`.
- Added `api-router/full-system-readiness-report-runtime-plan.json`.
- Added `api-router/full-system-readiness-report-input-contract.json`.
- Added `api-router/full-system-readiness-report-layer-map-contract.json`.
- Added `api-router/full-system-readiness-report-research-core-contract.json`.
- Added `api-router/full-system-readiness-report-script-inventory-contract.json`.
- Added `api-router/full-system-readiness-report-artifact-review-contract.json`.
- Added `api-router/full-system-readiness-report-minimal-pipeline-contract.json`.
- Added `api-router/full-system-readiness-report-export-contract.json`.
- Added `api-router/full-system-readiness-report-decision-policy.json`.
- Added `api-router/full-system-readiness-report-ci-contract.json`.
- Added `api-router/full-system-readiness-report-readiness-gate.json`.
- Added `api-router/full-system-readiness-report-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/full-system-readiness-report`.
- Extended the evidence package validator from 1061 to 1073 required artifacts.
- Added unit tests for full-system readiness runtime plan, input contract, layer map contract, research core contract, script inventory contract, artifact review contract, minimal pipeline contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.131.0`.
- README now documents the full-system architecture and readiness consolidation layer.
- Readiness artifact router extraction metadata now includes full-system readiness report artifacts.

## 1.130.0

### Added

- Added executable pilot empirical long-term stewardship package generator `services/api/src/pilotEmpiricalLongTermStewardshipPackage.ts`.
- Added root script `npm run pilot:empirical-long-term-stewardship-package`.
- Added empirical long-term stewardship shortcut script `npm run pilot:empirical-long-term-stewardship-ready`.
- Added API package script `npm run pilot:empirical-long-term-stewardship-package`.
- Added long-term stewardship overview output `pilot-long-term-stewardship-overview.md`.
- Added long-term stewardship schedule output `pilot-long-term-stewardship-schedule.csv`.
- Added long-term preservation checklist output `pilot-long-term-preservation-checklist.csv`.
- Added long-term rerun plan output `pilot-long-term-rerun-plan.csv`.
- Added long-term maintenance decision log output `pilot-long-term-maintenance-decision-log.csv`.
- Added long-term stewardship checklist output `pilot-long-term-stewardship-checklist.csv`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-input-contract.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-schedule-contract.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-preservation-contract.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-rerun-contract.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-maintenance-contract.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-export-contract.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-decision-policy.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-ci-contract.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-long-term-stewardship-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-long-term-stewardship-package`.
- Extended the evidence package validator from 1050 to 1061 required artifacts.
- Added unit tests for empirical long-term stewardship runtime plan, input contract, schedule contract, preservation contract, rerun contract, maintenance contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.130.0`.
- README now documents the empirical long-term stewardship package and `pilot:empirical-long-term-stewardship-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical long-term stewardship package artifacts.

## 1.129.0

### Added

- Added executable pilot empirical impact report package generator `services/api/src/pilotEmpiricalImpactReportPackage.ts`.
- Added root script `npm run pilot:empirical-impact-report-package`.
- Added empirical impact report shortcut script `npm run pilot:empirical-impact-report-ready`.
- Added API package script `npm run pilot:empirical-impact-report-package`.
- Added impact report draft output `pilot-impact-report-draft.md`.
- Added impact summary table template output `pilot-impact-summary-table-template.csv`.
- Added impact report claim limits output `pilot-impact-report-claim-limits.csv`.
- Added impact dissemination text blocks output `pilot-impact-dissemination-text-blocks.csv`.
- Added impact report checklist output `pilot-impact-report-checklist.csv`.
- Added `api-router/pilot-empirical-impact-report-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-impact-report-package-input-contract.json`.
- Added `api-router/pilot-empirical-impact-report-package-section-contract.json`.
- Added `api-router/pilot-empirical-impact-report-package-summary-contract.json`.
- Added `api-router/pilot-empirical-impact-report-package-claim-limit-contract.json`.
- Added `api-router/pilot-empirical-impact-report-package-export-contract.json`.
- Added `api-router/pilot-empirical-impact-report-package-decision-policy.json`.
- Added `api-router/pilot-empirical-impact-report-package-ci-contract.json`.
- Added `api-router/pilot-empirical-impact-report-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-impact-report-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-impact-report-package`.
- Extended the evidence package validator from 1040 to 1050 required artifacts.
- Added unit tests for empirical impact report runtime plan, input contract, section contract, summary contract, claim limit contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.129.0`.
- README now documents the empirical impact report package and `pilot:empirical-impact-report-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical impact report package artifacts.

## 1.128.0

### Added

- Added executable pilot empirical impact evidence package generator `services/api/src/pilotEmpiricalImpactEvidencePackage.ts`.
- Added root script `npm run pilot:empirical-impact-evidence-package`.
- Added empirical impact evidence shortcut script `npm run pilot:empirical-impact-evidence-ready`.
- Added API package script `npm run pilot:empirical-impact-evidence-package`.
- Added impact evidence overview output `pilot-impact-evidence-overview.md`.
- Added impact evidence classes output `pilot-impact-evidence-classes.csv`.
- Added impact observation register template output `pilot-impact-observation-register-template.csv`.
- Added impact narrative guard output `pilot-impact-narrative-guard.csv`.
- Added impact evidence checklist output `pilot-impact-evidence-checklist.csv`.
- Added `api-router/pilot-empirical-impact-evidence-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-impact-evidence-package-input-contract.json`.
- Added `api-router/pilot-empirical-impact-evidence-package-class-contract.json`.
- Added `api-router/pilot-empirical-impact-evidence-package-observation-contract.json`.
- Added `api-router/pilot-empirical-impact-evidence-package-narrative-guard-contract.json`.
- Added `api-router/pilot-empirical-impact-evidence-package-export-contract.json`.
- Added `api-router/pilot-empirical-impact-evidence-package-decision-policy.json`.
- Added `api-router/pilot-empirical-impact-evidence-package-ci-contract.json`.
- Added `api-router/pilot-empirical-impact-evidence-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-impact-evidence-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-impact-evidence-package`.
- Extended the evidence package validator from 1030 to 1040 required artifacts.
- Added unit tests for empirical impact evidence runtime plan, input contract, class contract, observation contract, narrative guard contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.128.0`.
- README now documents the empirical impact evidence package and `pilot:empirical-impact-evidence-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical impact evidence package artifacts.

## 1.127.0

### Added

- Added executable pilot empirical post-publication monitoring package generator `services/api/src/pilotEmpiricalPostPublicationMonitoringPackage.ts`.
- Added root script `npm run pilot:empirical-post-publication-monitoring-package`.
- Added empirical post-publication monitoring shortcut script `npm run pilot:empirical-post-publication-monitoring-ready`.
- Added API package script `npm run pilot:empirical-post-publication-monitoring-package`.
- Added post-publication monitoring overview output `pilot-post-publication-monitoring-overview.md`.
- Added post-publication monitoring plan output `pilot-post-publication-monitoring-plan.csv`.
- Added post-publication metrics schema output `pilot-post-publication-metrics-schema.csv`.
- Added post-publication dissemination log output `pilot-post-publication-dissemination-log.csv`.
- Added post-publication errata/correction gate output `pilot-post-publication-errata-correction-gate.csv`.
- Added post-publication monitoring checklist output `pilot-post-publication-monitoring-checklist.csv`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-input-contract.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-monitoring-plan-contract.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-metrics-contract.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-dissemination-contract.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-errata-contract.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-export-contract.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-decision-policy.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-ci-contract.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-post-publication-monitoring-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-post-publication-monitoring-package`.
- Extended the evidence package validator from 1019 to 1030 required artifacts.
- Added unit tests for empirical post-publication monitoring runtime plan, input contract, monitoring plan contract, metrics contract, dissemination contract, errata contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.127.0`.
- README now documents the empirical post-publication monitoring package and `pilot:empirical-post-publication-monitoring-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical post-publication monitoring package artifacts.

## 1.126.0

### Added

- Added executable pilot empirical publication release package generator `services/api/src/pilotEmpiricalPublicationReleasePackage.ts`.
- Added root script `npm run pilot:empirical-publication-release-package`.
- Added empirical publication release shortcut script `npm run pilot:empirical-publication-release-ready`.
- Added API package script `npm run pilot:empirical-publication-release-package`.
- Added publication release overview output `pilot-publication-release-overview.md`.
- Added publication release notes draft output `pilot-publication-release-notes-draft.md`.
- Added publication release plan output `pilot-publication-release-plan.csv`.
- Added publication identifier register output `pilot-publication-identifier-register.csv`.
- Added public artifact synchronization output `pilot-public-artifact-sync.csv`.
- Added publication release checklist output `pilot-publication-release-checklist.csv`.
- Added `api-router/pilot-empirical-publication-release-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-publication-release-package-input-contract.json`.
- Added `api-router/pilot-empirical-publication-release-package-identifier-contract.json`.
- Added `api-router/pilot-empirical-publication-release-package-citation-sync-contract.json`.
- Added `api-router/pilot-empirical-publication-release-package-artifact-sync-contract.json`.
- Added `api-router/pilot-empirical-publication-release-package-release-notes-contract.json`.
- Added `api-router/pilot-empirical-publication-release-package-export-contract.json`.
- Added `api-router/pilot-empirical-publication-release-package-decision-policy.json`.
- Added `api-router/pilot-empirical-publication-release-package-ci-contract.json`.
- Added `api-router/pilot-empirical-publication-release-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-publication-release-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-publication-release-package`.
- Extended the evidence package validator from 1008 to 1019 required artifacts.
- Added unit tests for empirical publication release runtime plan, input contract, identifier contract, citation sync contract, artifact sync contract, release notes contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.126.0`.
- README now documents the empirical publication release package and `pilot:empirical-publication-release-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical publication release package artifacts.

## 1.125.0

### Added

- Added executable pilot empirical camera-ready package generator `services/api/src/pilotEmpiricalCameraReadyPackage.ts`.
- Added root script `npm run pilot:empirical-camera-ready-package`.
- Added empirical camera-ready shortcut script `npm run pilot:empirical-camera-ready`.
- Added API package script `npm run pilot:empirical-camera-ready-package`.
- Added camera-ready overview output `pilot-camera-ready-overview.md`.
- Added camera-ready change log output `pilot-camera-ready-change-log.csv`.
- Added DOI and repository checklist output `pilot-camera-ready-doi-repository-checklist.csv`.
- Added supplement synchronization checklist output `pilot-camera-ready-supplement-sync-checklist.csv`.
- Added camera-ready readiness checklist output `pilot-camera-ready-readiness-checklist.csv`.
- Added `api-router/pilot-empirical-camera-ready-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-camera-ready-package-input-contract.json`.
- Added `api-router/pilot-empirical-camera-ready-package-response-integration-contract.json`.
- Added `api-router/pilot-empirical-camera-ready-package-change-log-contract.json`.
- Added `api-router/pilot-empirical-camera-ready-package-doi-repository-contract.json`.
- Added `api-router/pilot-empirical-camera-ready-package-supplement-sync-contract.json`.
- Added `api-router/pilot-empirical-camera-ready-package-export-contract.json`.
- Added `api-router/pilot-empirical-camera-ready-package-decision-policy.json`.
- Added `api-router/pilot-empirical-camera-ready-package-ci-contract.json`.
- Added `api-router/pilot-empirical-camera-ready-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-camera-ready-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-camera-ready-package`.
- Extended the evidence package validator from 997 to 1008 required artifacts.
- Added unit tests for empirical camera-ready runtime plan, input contract, response integration contract, change log contract, DOI repository contract, supplement sync contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.125.0`.
- README now documents the empirical camera-ready package and `pilot:empirical-camera-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical camera-ready package artifacts.

## 1.124.0

### Added

- Added executable pilot empirical review response package generator `services/api/src/pilotEmpiricalReviewResponsePackage.ts`.
- Added root script `npm run pilot:empirical-review-response-package`.
- Added empirical review response shortcut script `npm run pilot:empirical-review-response-ready`.
- Added API package script `npm run pilot:empirical-review-response-package`.
- Added response-to-reviewers draft output `pilot-response-to-reviewers-draft.md`.
- Added reviewer comment matrix output `pilot-reviewer-comment-matrix.csv`.
- Added camera-ready checklist output `pilot-camera-ready-checklist.csv`.
- Added revision risk register output `pilot-revision-risk-register.csv`.
- Added `api-router/pilot-empirical-review-response-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-review-response-package-input-contract.json`.
- Added `api-router/pilot-empirical-review-response-package-matrix-contract.json`.
- Added `api-router/pilot-empirical-review-response-package-camera-ready-contract.json`.
- Added `api-router/pilot-empirical-review-response-package-principles-contract.json`.
- Added `api-router/pilot-empirical-review-response-package-risk-contract.json`.
- Added `api-router/pilot-empirical-review-response-package-export-contract.json`.
- Added `api-router/pilot-empirical-review-response-package-decision-policy.json`.
- Added `api-router/pilot-empirical-review-response-package-ci-contract.json`.
- Added `api-router/pilot-empirical-review-response-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-review-response-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-review-response-package`.
- Extended the evidence package validator from 986 to 997 required artifacts.
- Added unit tests for empirical review response runtime plan, input contract, matrix contract, camera-ready contract, response principles contract, risk contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.124.0`.
- README now documents the empirical review response package and `pilot:empirical-review-response-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical review response package artifacts.

## 1.123.0

### Added

- Added executable pilot empirical final submission archive package generator `services/api/src/pilotEmpiricalFinalSubmissionArchivePackage.ts`.
- Added root script `npm run pilot:empirical-final-submission-archive-package`.
- Added empirical final submission shortcut script `npm run pilot:empirical-final-submission-ready`.
- Added API package script `npm run pilot:empirical-final-submission-archive-package`.
- Added final submission archive README output `pilot-final-submission-archive-readme.md`.
- Added final submission portal metadata output `pilot-final-submission-portal-metadata.md`.
- Added final submission file inventory output `pilot-final-submission-file-inventory.csv`.
- Added final upload checklist output `pilot-final-upload-checklist.csv`.
- Added `api-router/pilot-empirical-final-submission-archive-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-input-contract.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-inventory-contract.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-portal-metadata-contract.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-upload-gate-contract.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-checksum-contract.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-export-contract.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-decision-policy.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-ci-contract.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-final-submission-archive-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-final-submission-archive-package`.
- Extended the evidence package validator from 975 to 986 required artifacts.
- Added unit tests for empirical final submission archive runtime plan, input contract, inventory contract, portal metadata contract, upload gate contract, checksum contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.123.0`.
- README now documents the empirical final submission archive package and `pilot:empirical-final-submission-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical final submission archive package artifacts.

## 1.122.0

### Added

- Added executable pilot empirical submission readiness package generator `services/api/src/pilotEmpiricalSubmissionReadinessPackage.ts`.
- Added root script `npm run pilot:empirical-submission-readiness-package`.
- Added empirical submission shortcut script `npm run pilot:empirical-submission-ready`.
- Added API package script `npm run pilot:empirical-submission-readiness-package`.
- Added submission title, abstract, and keywords output `pilot-submission-title-abstract-keywords.md`.
- Added cover letter draft output `pilot-submission-cover-letter-draft.md`.
- Added submission readiness report output `pilot-submission-readiness-report.md`.
- Added submission artifact manifest output `pilot-submission-artifact-manifest.csv`.
- Added submission checklist output `pilot-submission-checklist.csv`.
- Added submission blinding checklist output `pilot-submission-blinding-checklist.csv`.
- Added `api-router/pilot-empirical-submission-readiness-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-input-contract.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-metadata-contract.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-artifact-manifest-contract.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-blinding-contract.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-risk-contract.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-export-contract.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-decision-policy.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-ci-contract.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-submission-readiness-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-submission-readiness-package`.
- Extended the evidence package validator from 964 to 975 required artifacts.
- Added unit tests for empirical submission readiness runtime plan, input contract, metadata contract, artifact manifest contract, blinding contract, risk contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.122.0`.
- README now documents the empirical submission readiness package and `pilot:empirical-submission-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical submission readiness package artifacts.

## 1.121.0

### Added

- Added executable pilot empirical manuscript integration package generator `services/api/src/pilotEmpiricalManuscriptIntegrationPackage.ts`.
- Added root script `npm run pilot:empirical-manuscript-integration-package`.
- Added empirical manuscript shortcut script `npm run pilot:empirical-manuscript-ready`.
- Added API package script `npm run pilot:empirical-manuscript-integration-package`.
- Added manuscript integration overview output `pilot-empirical-manuscript-integration-overview.md`.
- Added manuscript results section output `pilot-empirical-manuscript-results-section.md`.
- Added methods/data availability insert output `pilot-empirical-methods-data-availability-insert.md`.
- Added tables and supplements map output `pilot-empirical-tables-and-supplements-map.csv`.
- Added manuscript integration checklist output `pilot-empirical-manuscript-integration-checklist.csv`.
- Added `api-router/pilot-empirical-manuscript-integration-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-manuscript-integration-package-input-contract.json`.
- Added `api-router/pilot-empirical-manuscript-integration-package-section-contract.json`.
- Added `api-router/pilot-empirical-manuscript-integration-package-supplement-map-contract.json`.
- Added `api-router/pilot-empirical-manuscript-integration-package-overclaim-contract.json`.
- Added `api-router/pilot-empirical-manuscript-integration-package-export-contract.json`.
- Added `api-router/pilot-empirical-manuscript-integration-package-decision-policy.json`.
- Added `api-router/pilot-empirical-manuscript-integration-package-ci-contract.json`.
- Added `api-router/pilot-empirical-manuscript-integration-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-manuscript-integration-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-manuscript-integration-package`.
- Extended the evidence package validator from 954 to 964 required artifacts.
- Added unit tests for empirical manuscript integration runtime plan, input contract, section contract, supplement map contract, overclaim contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.121.0`.
- README now documents the empirical manuscript integration package and `pilot:empirical-manuscript-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical manuscript integration package artifacts.

## 1.120.0

### Added

- Added executable pilot empirical data availability package generator `services/api/src/pilotEmpiricalDataAvailabilityPackage.ts`.
- Added root script `npm run pilot:empirical-data-availability-package`.
- Added empirical data availability shortcut script `npm run pilot:empirical-data-availability-ready`.
- Added API package script `npm run pilot:empirical-data-availability-package`.
- Added data availability statement output `pilot-data-availability-statement.md`.
- Added dataset citation snippet output `pilot-dataset-citation-snippets.md`.
- Added reviewer access note output `pilot-reviewer-access-note.md`.
- Added supplementary materials checklist output `pilot-supplementary-materials-checklist.csv`.
- Added data availability checklist output `pilot-data-availability-checklist.csv`.
- Added `api-router/pilot-empirical-data-availability-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-data-availability-package-input-contract.json`.
- Added `api-router/pilot-empirical-data-availability-package-statement-contract.json`.
- Added `api-router/pilot-empirical-data-availability-package-supplement-contract.json`.
- Added `api-router/pilot-empirical-data-availability-package-reviewer-access-contract.json`.
- Added `api-router/pilot-empirical-data-availability-package-citation-contract.json`.
- Added `api-router/pilot-empirical-data-availability-package-export-contract.json`.
- Added `api-router/pilot-empirical-data-availability-package-decision-policy.json`.
- Added `api-router/pilot-empirical-data-availability-package-ci-contract.json`.
- Added `api-router/pilot-empirical-data-availability-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-data-availability-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-data-availability-package`.
- Extended the evidence package validator from 943 to 954 required artifacts.
- Added unit tests for empirical data availability runtime plan, input contract, statement contract, supplement contract, reviewer access contract, citation contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.120.0`.
- README now documents the empirical data availability package and `pilot:empirical-data-availability-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical data availability package artifacts.

## 1.119.0

### Added

- Added executable pilot empirical repository deposit package generator `services/api/src/pilotEmpiricalRepositoryDepositPackage.ts`.
- Added root script `npm run pilot:empirical-repository-deposit-package`.
- Added empirical repository deposit shortcut script `npm run pilot:empirical-repository-deposit-ready`.
- Added API package script `npm run pilot:empirical-repository-deposit-package`.
- Added repository metadata output `pilot-empirical-repository-metadata.md`.
- Added repository access plan output `pilot-empirical-repository-access-plan.md`.
- Added deposit file inventory output `pilot-empirical-deposit-file-inventory.csv`.
- Added repository deposit checklist output `pilot-empirical-repository-deposit-checklist.csv`.
- Added `api-router/pilot-empirical-repository-deposit-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-input-contract.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-metadata-contract.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-access-contract.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-file-inventory-contract.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-citation-contract.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-export-contract.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-decision-policy.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-ci-contract.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-repository-deposit-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-repository-deposit-package`.
- Extended the evidence package validator from 932 to 943 required artifacts.
- Added unit tests for empirical repository deposit runtime plan, input contract, metadata contract, access contract, file inventory contract, citation contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.119.0`.
- README now documents the empirical repository deposit package and `pilot:empirical-repository-deposit-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical repository deposit package artifacts.

## 1.118.0

### Added

- Added executable pilot empirical data publication package generator `services/api/src/pilotEmpiricalDataPublicationPackage.ts`.
- Added root script `npm run pilot:empirical-data-publication-package`.
- Added empirical data publication shortcut script `npm run pilot:empirical-data-publication-ready`.
- Added API package script `npm run pilot:empirical-data-publication-package`.
- Added data codebook output `pilot-empirical-data-codebook.md`.
- Added replication README output `pilot-empirical-replication-readme.md`.
- Added publication manifest output `pilot-empirical-publication-manifest.csv`.
- Added anonymization checklist output `pilot-empirical-anonymization-checklist.csv`.
- Added `api-router/pilot-empirical-data-publication-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-data-publication-package-input-contract.json`.
- Added `api-router/pilot-empirical-data-publication-package-codebook-contract.json`.
- Added `api-router/pilot-empirical-data-publication-package-anonymization-contract.json`.
- Added `api-router/pilot-empirical-data-publication-package-manifest-contract.json`.
- Added `api-router/pilot-empirical-data-publication-package-replication-contract.json`.
- Added `api-router/pilot-empirical-data-publication-package-license-contract.json`.
- Added `api-router/pilot-empirical-data-publication-package-export-contract.json`.
- Added `api-router/pilot-empirical-data-publication-package-decision-policy.json`.
- Added `api-router/pilot-empirical-data-publication-package-ci-contract.json`.
- Added `api-router/pilot-empirical-data-publication-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-data-publication-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-data-publication-package`.
- Extended the evidence package validator from 920 to 932 required artifacts.
- Added unit tests for empirical data publication runtime plan, input contract, codebook contract, anonymization contract, manifest contract, replication contract, license contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.118.0`.
- README now documents the empirical data publication package and `pilot:empirical-data-publication-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical data publication package artifacts.

## 1.117.0

### Added

- Added executable pilot empirical results reporting package generator `services/api/src/pilotEmpiricalResultsReportingPackage.ts`.
- Added root script `npm run pilot:empirical-results-reporting-package`.
- Added empirical reporting shortcut script `npm run pilot:empirical-reporting-ready`.
- Added API package script `npm run pilot:empirical-results-reporting-package`.
- Added report draft output `pilot-empirical-results-report-draft.md`.
- Added paper result table output `pilot-empirical-paper-result-table.csv`.
- Added claims guard output `pilot-empirical-claims-guard.csv`.
- Added reporting checklist output `pilot-empirical-reporting-checklist.csv`.
- Added `api-router/pilot-empirical-results-reporting-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-results-reporting-package-input-contract.json`.
- Added `api-router/pilot-empirical-results-reporting-package-narrative-contract.json`.
- Added `api-router/pilot-empirical-results-reporting-package-claim-guard-contract.json`.
- Added `api-router/pilot-empirical-results-reporting-package-table-contract.json`.
- Added `api-router/pilot-empirical-results-reporting-package-discussion-contract.json`.
- Added `api-router/pilot-empirical-results-reporting-package-export-contract.json`.
- Added `api-router/pilot-empirical-results-reporting-package-decision-policy.json`.
- Added `api-router/pilot-empirical-results-reporting-package-ci-contract.json`.
- Added `api-router/pilot-empirical-results-reporting-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-results-reporting-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-results-reporting-package`.
- Extended the evidence package validator from 909 to 920 required artifacts.
- Added unit tests for empirical results reporting runtime plan, input contract, narrative contract, claim guard contract, table contract, discussion contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.117.0`.
- README now documents the empirical results reporting package and `pilot:empirical-reporting-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical results reporting package artifacts.

## 1.116.0

### Added

- Added executable pilot empirical results computation package generator `services/api/src/pilotEmpiricalResultsComputationPackage.ts`.
- Added root script `npm run pilot:empirical-results-computation-package`.
- Added empirical results shortcut script `npm run pilot:empirical-results-ready`.
- Added API package script `npm run pilot:empirical-results-computation-package`.
- Added condition KPI summary output `pilot-empirical-condition-kpi-summary.csv`.
- Added interpretation guard output `pilot-empirical-results-interpretation-guard.md`.
- Added data quality checklist output `pilot-empirical-results-data-quality-checklist.csv`.
- Added `api-router/pilot-empirical-results-computation-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-results-computation-package-input-contract.json`.
- Added `api-router/pilot-empirical-results-computation-package-data-quality-contract.json`.
- Added `api-router/pilot-empirical-results-computation-package-kpi-computation-contract.json`.
- Added `api-router/pilot-empirical-results-computation-package-interpretation-contract.json`.
- Added `api-router/pilot-empirical-results-computation-package-export-contract.json`.
- Added `api-router/pilot-empirical-results-computation-package-decision-policy.json`.
- Added `api-router/pilot-empirical-results-computation-package-ci-contract.json`.
- Added `api-router/pilot-empirical-results-computation-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-results-computation-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-results-computation-package`.
- Extended the evidence package validator from 899 to 909 required artifacts.
- Added unit tests for empirical results computation runtime plan, input contract, data quality contract, KPI computation contract, interpretation contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.116.0`.
- README now documents the empirical results computation package and `pilot:empirical-results-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical results computation package artifacts.

## 1.115.0

### Added

- Added executable pilot empirical analysis package generator `services/api/src/pilotEmpiricalAnalysisPackage.ts`.
- Added root script `npm run pilot:empirical-analysis-package`.
- Added empirical analysis shortcut script `npm run pilot:empirical-analysis-ready`.
- Added API package script `npm run pilot:empirical-analysis-package`.
- Added empirical analysis plan output `pilot-empirical-analysis-plan.md`.
- Added KPI definition output `pilot-empirical-kpi-definitions.csv`.
- Added result table template output `pilot-empirical-result-table-template.csv`.
- Added empirical analysis checklist output `pilot-empirical-analysis-checklist.csv`.
- Added `api-router/pilot-empirical-analysis-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-analysis-package-input-contract.json`.
- Added `api-router/pilot-empirical-analysis-package-kpi-contract.json`.
- Added `api-router/pilot-empirical-analysis-package-comparison-contract.json`.
- Added `api-router/pilot-empirical-analysis-package-missing-data-contract.json`.
- Added `api-router/pilot-empirical-analysis-package-validity-contract.json`.
- Added `api-router/pilot-empirical-analysis-package-export-contract.json`.
- Added `api-router/pilot-empirical-analysis-package-decision-policy.json`.
- Added `api-router/pilot-empirical-analysis-package-ci-contract.json`.
- Added `api-router/pilot-empirical-analysis-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-analysis-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-analysis-package`.
- Extended the evidence package validator from 888 to 899 required artifacts.
- Added unit tests for empirical analysis runtime plan, input contract, KPI contract, comparison contract, missing-data contract, validity contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.115.0`.
- README now documents the empirical analysis package and `pilot:empirical-analysis-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical analysis package artifacts.

## 1.114.0

### Added

- Added executable pilot empirical study execution package generator `services/api/src/pilotEmpiricalStudyExecutionPackage.ts`.
- Added root script `npm run pilot:empirical-study-execution-package`.
- Added empirical execution shortcut script `npm run pilot:empirical-execution-ready`.
- Added API package script `npm run pilot:empirical-study-execution-package`.
- Added empirical study protocol output `pilot-empirical-study-protocol.md`.
- Added run matrix output `pilot-study-run-matrix.csv`.
- Added measurement template output `pilot-measurement-template.csv`.
- Added empirical execution checklist output `pilot-empirical-execution-checklist.csv`.
- Added `api-router/pilot-empirical-study-execution-package-runtime-plan.json`.
- Added `api-router/pilot-empirical-study-execution-package-input-contract.json`.
- Added `api-router/pilot-empirical-study-execution-package-study-design-contract.json`.
- Added `api-router/pilot-empirical-study-execution-package-metric-contract.json`.
- Added `api-router/pilot-empirical-study-execution-package-task-protocol-contract.json`.
- Added `api-router/pilot-empirical-study-execution-package-analysis-plan-contract.json`.
- Added `api-router/pilot-empirical-study-execution-package-export-contract.json`.
- Added `api-router/pilot-empirical-study-execution-package-decision-policy.json`.
- Added `api-router/pilot-empirical-study-execution-package-ci-contract.json`.
- Added `api-router/pilot-empirical-study-execution-package-readiness-gate.json`.
- Added `api-router/pilot-empirical-study-execution-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-study-execution-package`.
- Extended the evidence package validator from 877 to 888 required artifacts.
- Added unit tests for empirical study execution runtime plan, input contract, study design contract, metric contract, task protocol contract, analysis plan contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.114.0`.
- README now documents the empirical study execution package and `pilot:empirical-execution-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical study execution package artifacts.

## 1.113.0

### Added

- Added executable pilot research writing package generator `services/api/src/pilotResearchWritingPackage.ts`.
- Added root script `npm run pilot:research-writing-package`.
- Added writing-ready shortcut script `npm run pilot:writing-ready`.
- Added API package script `npm run pilot:research-writing-package`.
- Added architecture narrative output `pilot-research-architecture-narrative.md`.
- Added paper section draft output `pilot-paper-section-drafts.md`.
- Added contribution boundary output `pilot-contribution-boundary.csv`.
- Added writing checklist output `pilot-writing-checklist.csv`.
- Added `api-router/pilot-research-writing-package-runtime-plan.json`.
- Added `api-router/pilot-research-writing-package-input-contract.json`.
- Added `api-router/pilot-research-writing-package-narrative-contract.json`.
- Added `api-router/pilot-research-writing-package-section-contract.json`.
- Added `api-router/pilot-research-writing-package-boundary-contract.json`.
- Added `api-router/pilot-research-writing-package-support-layer-contract.json`.
- Added `api-router/pilot-research-writing-package-export-contract.json`.
- Added `api-router/pilot-research-writing-package-decision-policy.json`.
- Added `api-router/pilot-research-writing-package-ci-contract.json`.
- Added `api-router/pilot-research-writing-package-readiness-gate.json`.
- Added `api-router/pilot-research-writing-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-research-writing-package`.
- Extended the evidence package validator from 866 to 877 required artifacts.
- Added unit tests for research writing runtime plan, input contract, narrative contract, section contract, boundary contract, support layer contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.113.0`.
- README now documents the research writing package and `pilot:writing-ready`.
- Readiness artifact router extraction metadata now includes pilot research writing package artifacts.

## 1.112.0

### Added

- Added executable pilot system consolidation package generator `services/api/src/pilotSystemConsolidationPackage.ts`.
- Added root script `npm run pilot:system-consolidation-package`.
- Added consolidation shortcut script `npm run pilot:system-consolidated`.
- Added API package script `npm run pilot:system-consolidation-package`.
- Added simplified architecture output `pilot-system-simplified-architecture.md`.
- Added full-system readiness output `pilot-system-full-readiness-report.md`.
- Added grouped script inventory `pilot-system-script-groups.csv`.
- Added artifact audit output `pilot-system-artifact-audit.csv`.
- Added `api-router/pilot-system-consolidation-package-runtime-plan.json`.
- Added `api-router/pilot-system-consolidation-package-input-contract.json`.
- Added `api-router/pilot-system-consolidation-package-architecture-contract.json`.
- Added `api-router/pilot-system-consolidation-package-script-grouping-contract.json`.
- Added `api-router/pilot-system-consolidation-package-core-boundary-contract.json`.
- Added `api-router/pilot-system-consolidation-package-readiness-contract.json`.
- Added `api-router/pilot-system-consolidation-package-artifact-audit-contract.json`.
- Added `api-router/pilot-system-consolidation-package-export-contract.json`.
- Added `api-router/pilot-system-consolidation-package-decision-policy.json`.
- Added `api-router/pilot-system-consolidation-package-ci-contract.json`.
- Added `api-router/pilot-system-consolidation-package-readiness-gate.json`.
- Added `api-router/pilot-system-consolidation-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-system-consolidation-package`.
- Extended the evidence package validator from 854 to 866 required artifacts.
- Added unit tests for system consolidation runtime plan, input contract, architecture contract, script grouping contract, core boundary contract, readiness contract, artifact audit contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.112.0`.
- README now documents the system consolidation package and `pilot:system-consolidated`.
- Readiness artifact router extraction metadata now includes pilot system consolidation package artifacts.

## 1.111.0

### Added

- Added executable pilot operational launch package generator `services/api/src/pilotOperationalLaunchPackage.ts`.
- Added root script `npm run pilot:operational-launch-package`.
- Added operational-ready preparation script `npm run pilot:operational-ready`.
- Added API package script `npm run pilot:operational-launch-package`.
- Added `api-router/pilot-operational-launch-package-runtime-plan.json`.
- Added `api-router/pilot-operational-launch-package-input-contract.json`.
- Added `api-router/pilot-operational-launch-package-owner-contract.json`.
- Added `api-router/pilot-operational-launch-package-agenda-contract.json`.
- Added `api-router/pilot-operational-launch-package-ninety-day-plan-contract.json`.
- Added `api-router/pilot-operational-launch-package-export-contract.json`.
- Added `api-router/pilot-operational-launch-package-decision-policy.json`.
- Added `api-router/pilot-operational-launch-package-ci-contract.json`.
- Added `api-router/pilot-operational-launch-package-readiness-gate.json`.
- Added `api-router/pilot-operational-launch-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-operational-launch-package`.
- Added pilot operational launch package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot operational launch package endpoint.
- Extended the evidence package validator from 844 to 854 required artifacts.
- Added unit tests for pilot operational launch package runtime plan, input contract, owner contract, agenda contract, ninety-day plan contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.111.0`.
- README now documents pilot operational launch package and `pilot:operational-ready`.
- Readiness artifact router extraction metadata now includes pilot operational launch package artifacts.

## 1.110.0

### Added

- Added executable pilot governance handover package generator `services/api/src/pilotGovernanceHandoverPackage.ts`.
- Added root script `npm run pilot:governance-handover-package`.
- Added governance-ready preparation script `npm run pilot:governance-ready`.
- Added API package script `npm run pilot:governance-handover-package`.
- Added `api-router/pilot-governance-handover-package-runtime-plan.json`.
- Added `api-router/pilot-governance-handover-package-input-contract.json`.
- Added `api-router/pilot-governance-handover-package-dashboard-contract.json`.
- Added `api-router/pilot-governance-handover-package-role-contract.json`.
- Added `api-router/pilot-governance-handover-package-calendar-contract.json`.
- Added `api-router/pilot-governance-handover-package-runbook-contract.json`.
- Added `api-router/pilot-governance-handover-package-export-contract.json`.
- Added `api-router/pilot-governance-handover-package-decision-policy.json`.
- Added `api-router/pilot-governance-handover-package-ci-contract.json`.
- Added `api-router/pilot-governance-handover-package-readiness-gate.json`.
- Added `api-router/pilot-governance-handover-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-governance-handover-package`.
- Added pilot governance handover package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot governance handover package endpoint.
- Extended the evidence package validator from 833 to 844 required artifacts.
- Added unit tests for pilot governance handover package runtime plan, input contract, dashboard contract, role contract, calendar contract, runbook contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.110.0`.
- README now documents pilot governance handover package and `pilot:governance-ready`.
- Readiness artifact router extraction metadata now includes pilot governance handover package artifacts.

## 1.109.0

### Added

- Added executable pilot stewardship review package generator `services/api/src/pilotStewardshipReviewPackage.ts`.
- Added root script `npm run pilot:stewardship-review-package`.
- Added stewardship-ready preparation script `npm run pilot:stewardship-ready`.
- Added API package script `npm run pilot:stewardship-review-package`.
- Added `api-router/pilot-stewardship-review-package-runtime-plan.json`.
- Added `api-router/pilot-stewardship-review-package-input-contract.json`.
- Added `api-router/pilot-stewardship-review-package-issue-register-contract.json`.
- Added `api-router/pilot-stewardship-review-package-role-contract.json`.
- Added `api-router/pilot-stewardship-review-package-metric-contract.json`.
- Added `api-router/pilot-stewardship-review-package-export-contract.json`.
- Added `api-router/pilot-stewardship-review-package-decision-policy.json`.
- Added `api-router/pilot-stewardship-review-package-ci-contract.json`.
- Added `api-router/pilot-stewardship-review-package-readiness-gate.json`.
- Added `api-router/pilot-stewardship-review-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-stewardship-review-package`.
- Added pilot stewardship review package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot stewardship review package endpoint.
- Extended the evidence package validator from 823 to 833 required artifacts.
- Added unit tests for pilot stewardship review package runtime plan, input contract, issue register contract, role contract, metric contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.109.0`.
- README now documents pilot stewardship review package and `pilot:stewardship-ready`.
- Readiness artifact router extraction metadata now includes pilot stewardship review package artifacts.

## 1.108.0

### Added

- Added executable pilot maintenance package generator `services/api/src/pilotMaintenancePackage.ts`.
- Added root script `npm run pilot:maintenance-package`.
- Added maintenance-ready preparation script `npm run pilot:maintenance-ready`.
- Added API package script `npm run pilot:maintenance-package`.
- Added `api-router/pilot-maintenance-package-runtime-plan.json`.
- Added `api-router/pilot-maintenance-package-input-contract.json`.
- Added `api-router/pilot-maintenance-package-schedule-contract.json`.
- Added `api-router/pilot-maintenance-package-escalation-contract.json`.
- Added `api-router/pilot-maintenance-package-checklist-contract.json`.
- Added `api-router/pilot-maintenance-package-export-contract.json`.
- Added `api-router/pilot-maintenance-package-decision-policy.json`.
- Added `api-router/pilot-maintenance-package-ci-contract.json`.
- Added `api-router/pilot-maintenance-package-readiness-gate.json`.
- Added `api-router/pilot-maintenance-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-maintenance-package`.
- Added pilot maintenance package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot maintenance package endpoint.
- Extended the evidence package validator from 813 to 823 required artifacts.
- Added unit tests for pilot maintenance package runtime plan, input contract, schedule contract, escalation contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.108.0`.
- README now documents pilot maintenance package and `pilot:maintenance-ready`.
- Readiness artifact router extraction metadata now includes pilot maintenance package artifacts.

## 1.107.0

### Added

- Added executable pilot preservation package generator `services/api/src/pilotPreservationPackage.ts`.
- Added root script `npm run pilot:preservation-package`.
- Added preservation-ready preparation script `npm run pilot:preservation-ready`.
- Added API package script `npm run pilot:preservation-package`.
- Added `api-router/pilot-preservation-package-runtime-plan.json`.
- Added `api-router/pilot-preservation-package-input-contract.json`.
- Added `api-router/pilot-preservation-package-fair-contract.json`.
- Added `api-router/pilot-preservation-package-policy-contract.json`.
- Added `api-router/pilot-preservation-package-checklist-contract.json`.
- Added `api-router/pilot-preservation-package-export-contract.json`.
- Added `api-router/pilot-preservation-package-decision-policy.json`.
- Added `api-router/pilot-preservation-package-ci-contract.json`.
- Added `api-router/pilot-preservation-package-readiness-gate.json`.
- Added `api-router/pilot-preservation-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-preservation-package`.
- Added pilot preservation package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot preservation package endpoint.
- Extended the evidence package validator from 803 to 813 required artifacts.
- Added unit tests for pilot preservation package runtime plan, input contract, FAIR contract, policy contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.107.0`.
- README now documents pilot preservation package and `pilot:preservation-ready`.
- Readiness artifact router extraction metadata now includes pilot preservation package artifacts.

## 1.106.0

### Added

- Added executable pilot DOI deposit package generator `services/api/src/pilotDoiDepositPackage.ts`.
- Added root script `npm run pilot:doi-deposit-package`.
- Added DOI-ready preparation script `npm run pilot:doi-ready`.
- Added API package script `npm run pilot:doi-deposit-package`.
- Added `api-router/pilot-doi-deposit-package-runtime-plan.json`.
- Added `api-router/pilot-doi-deposit-package-input-contract.json`.
- Added `api-router/pilot-doi-deposit-package-metadata-contract.json`.
- Added `api-router/pilot-doi-deposit-package-citation-contract.json`.
- Added `api-router/pilot-doi-deposit-package-checklist-contract.json`.
- Added `api-router/pilot-doi-deposit-package-export-contract.json`.
- Added `api-router/pilot-doi-deposit-package-decision-policy.json`.
- Added `api-router/pilot-doi-deposit-package-ci-contract.json`.
- Added `api-router/pilot-doi-deposit-package-readiness-gate.json`.
- Added `api-router/pilot-doi-deposit-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-doi-deposit-package`.
- Added pilot DOI deposit package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot DOI deposit package endpoint.
- Extended the evidence package validator from 793 to 803 required artifacts.
- Added unit tests for pilot DOI deposit package runtime plan, input contract, metadata contract, citation contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.106.0`.
- README now documents pilot DOI deposit package and `pilot:doi-ready`.
- Readiness artifact router extraction metadata now includes pilot DOI deposit package artifacts.

## 1.105.0

### Added

- Added executable pilot repository release package generator `services/api/src/pilotRepositoryReleasePackage.ts`.
- Added root script `npm run pilot:repository-release-package`.
- Added repository-ready preparation script `npm run pilot:repository-ready`.
- Added API package script `npm run pilot:repository-release-package`.
- Added `api-router/pilot-repository-release-package-runtime-plan.json`.
- Added `api-router/pilot-repository-release-package-input-contract.json`.
- Added `api-router/pilot-repository-release-package-release-notes-contract.json`.
- Added `api-router/pilot-repository-release-package-citation-metadata-contract.json`.
- Added `api-router/pilot-repository-release-package-zenodo-metadata-contract.json`.
- Added `api-router/pilot-repository-release-package-checklist-contract.json`.
- Added `api-router/pilot-repository-release-package-export-contract.json`.
- Added `api-router/pilot-repository-release-package-decision-policy.json`.
- Added `api-router/pilot-repository-release-package-ci-contract.json`.
- Added `api-router/pilot-repository-release-package-readiness-gate.json`.
- Added `api-router/pilot-repository-release-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-repository-release-package`.
- Added pilot repository release package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot repository release package endpoint.
- Extended the evidence package validator from 782 to 793 required artifacts.
- Added unit tests for pilot repository release package runtime plan, input contract, release notes contract, citation metadata contract, Zenodo metadata contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.105.0`.
- README now documents pilot repository release package and `pilot:repository-ready`.
- Readiness artifact router extraction metadata now includes pilot repository release package artifacts.

## 1.104.0

### Added

- Added executable pilot release archive package generator `services/api/src/pilotReleaseArchivePackage.ts`.
- Added root script `npm run pilot:release-archive-package`.
- Added archive-ready preparation script `npm run pilot:archive-ready`.
- Added API package script `npm run pilot:release-archive-package`.
- Added `api-router/pilot-release-archive-package-runtime-plan.json`.
- Added `api-router/pilot-release-archive-package-input-contract.json`.
- Added `api-router/pilot-release-archive-package-manifest-contract.json`.
- Added `api-router/pilot-release-archive-package-checklist-contract.json`.
- Added `api-router/pilot-release-archive-package-export-contract.json`.
- Added `api-router/pilot-release-archive-package-decision-policy.json`.
- Added `api-router/pilot-release-archive-package-ci-contract.json`.
- Added `api-router/pilot-release-archive-package-readiness-gate.json`.
- Added `api-router/pilot-release-archive-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-release-archive-package`.
- Added pilot release archive package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot release archive package endpoint.
- Extended the evidence package validator from 773 to 782 required artifacts.
- Added unit tests for pilot release archive package runtime plan, input contract, manifest contract, checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.104.0`.
- README now documents pilot release archive package and `pilot:archive-ready`.
- Readiness artifact router extraction metadata now includes pilot release archive package artifacts.

## 1.103.0

### Added

- Added executable pilot camera-ready package generator `services/api/src/pilotCameraReadyPackage.ts`.
- Added root script `npm run pilot:camera-ready-package`.
- Added camera-ready preparation script `npm run pilot:camera-ready`.
- Added API package script `npm run pilot:camera-ready-package`.
- Added `api-router/pilot-camera-ready-package-runtime-plan.json`.
- Added `api-router/pilot-camera-ready-package-input-contract.json`.
- Added `api-router/pilot-camera-ready-package-checklist-contract.json`.
- Added `api-router/pilot-camera-ready-package-access-statement-contract.json`.
- Added `api-router/pilot-camera-ready-package-reproducibility-contract.json`.
- Added `api-router/pilot-camera-ready-package-export-contract.json`.
- Added `api-router/pilot-camera-ready-package-decision-policy.json`.
- Added `api-router/pilot-camera-ready-package-ci-contract.json`.
- Added `api-router/pilot-camera-ready-package-readiness-gate.json`.
- Added `api-router/pilot-camera-ready-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-camera-ready-package`.
- Added pilot camera-ready package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot camera-ready package endpoint.
- Extended the evidence package validator from 763 to 773 required artifacts.
- Added unit tests for pilot camera-ready package runtime plan, input contract, checklist contract, access statement contract, reproducibility contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.103.0`.
- README now documents pilot camera-ready package and `pilot:camera-ready`.
- Readiness artifact router extraction metadata now includes pilot camera-ready package artifacts.

## 1.102.0

### Added

- Added executable pilot conference submission package generator `services/api/src/pilotConferenceSubmissionPackage.ts`.
- Added root script `npm run pilot:conference-submission-package`.
- Added conference-ready preparation script `npm run pilot:conference-ready`.
- Added API package script `npm run pilot:conference-submission-package`.
- Added `api-router/pilot-conference-submission-package-runtime-plan.json`.
- Added `api-router/pilot-conference-submission-package-input-contract.json`.
- Added `api-router/pilot-conference-submission-package-title-contract.json`.
- Added `api-router/pilot-conference-submission-package-contribution-catalog.json`.
- Added `api-router/pilot-conference-submission-package-reviewer-checklist-contract.json`.
- Added `api-router/pilot-conference-submission-package-export-contract.json`.
- Added `api-router/pilot-conference-submission-package-decision-policy.json`.
- Added `api-router/pilot-conference-submission-package-ci-contract.json`.
- Added `api-router/pilot-conference-submission-package-readiness-gate.json`.
- Added `api-router/pilot-conference-submission-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-conference-submission-package`.
- Added pilot conference submission package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot conference submission package endpoint.
- Extended the evidence package validator from 753 to 763 required artifacts.
- Added unit tests for pilot conference submission package runtime plan, input contract, title contract, contribution catalog, reviewer checklist contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.102.0`.
- README now documents pilot conference submission package and `pilot:conference-ready`.
- Readiness artifact router extraction metadata now includes pilot conference submission package artifacts.

## 1.101.0

### Added

- Added executable pilot manuscript package generator `services/api/src/pilotManuscriptPackage.ts`.
- Added root script `npm run pilot:manuscript-package`.
- Added manuscript-ready preparation script `npm run pilot:manuscript-ready`.
- Added API package script `npm run pilot:manuscript-package`.
- Added `api-router/pilot-manuscript-package-runtime-plan.json`.
- Added `api-router/pilot-manuscript-package-input-contract.json`.
- Added `api-router/pilot-manuscript-package-section-catalog.json`.
- Added `api-router/pilot-manuscript-package-claim-catalog.json`.
- Added `api-router/pilot-manuscript-package-appendix-contract.json`.
- Added `api-router/pilot-manuscript-package-export-contract.json`.
- Added `api-router/pilot-manuscript-package-decision-policy.json`.
- Added `api-router/pilot-manuscript-package-ci-contract.json`.
- Added `api-router/pilot-manuscript-package-readiness-gate.json`.
- Added `api-router/pilot-manuscript-package-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-manuscript-package`.
- Added pilot manuscript package endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot manuscript package endpoint.
- Extended the evidence package validator from 743 to 753 required artifacts.
- Added unit tests for pilot manuscript package runtime plan, input contract, section catalog, claim catalog, appendix contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.101.0`.
- README now documents pilot manuscript package and `pilot:manuscript-ready`.
- Readiness artifact router extraction metadata now includes pilot manuscript package artifacts.

## 1.100.0

### Added

- Added executable pilot study dossier generator `services/api/src/pilotStudyDossier.ts`.
- Added root script `npm run pilot:study-dossier`.
- Added study-ready preparation script `npm run pilot:study-ready`.
- Added API package script `npm run pilot:study-dossier`.
- Added `api-router/pilot-study-dossier-runtime-plan.json`.
- Added `api-router/pilot-study-dossier-input-contract.json`.
- Added `api-router/pilot-study-dossier-section-catalog.json`.
- Added `api-router/pilot-study-dossier-metric-catalog.json`.
- Added `api-router/pilot-study-dossier-limitation-policy.json`.
- Added `api-router/pilot-study-dossier-export-contract.json`.
- Added `api-router/pilot-study-dossier-decision-policy.json`.
- Added `api-router/pilot-study-dossier-ci-contract.json`.
- Added `api-router/pilot-study-dossier-readiness-gate.json`.
- Added `api-router/pilot-study-dossier-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-study-dossier`.
- Added pilot study dossier endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot study dossier endpoint.
- Extended the evidence package validator from 733 to 743 required artifacts.
- Added unit tests for pilot study dossier runtime plan, input contract, section catalog, metric catalog, limitation policy, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.100.0`.
- README now documents pilot study dossier and `pilot:study-ready`.
- Readiness artifact router extraction metadata now includes pilot study dossier artifacts.

## 1.99.0

### Added

- Added executable pilot baseline comparison generator `services/api/src/pilotBaselineComparison.ts`.
- Added root script `npm run pilot:baseline-comparison`.
- Added baseline-ready preparation script `npm run pilot:baseline-ready`.
- Added API package script `npm run pilot:baseline-comparison`.
- Added `api-router/pilot-baseline-comparison-runtime-plan.json`.
- Added `api-router/pilot-baseline-comparison-input-contract.json`.
- Added `api-router/pilot-baseline-comparison-metric-catalog.json`.
- Added `api-router/pilot-baseline-comparison-template-contract.json`.
- Added `api-router/pilot-baseline-comparison-export-contract.json`.
- Added `api-router/pilot-baseline-comparison-decision-policy.json`.
- Added `api-router/pilot-baseline-comparison-ci-contract.json`.
- Added `api-router/pilot-baseline-comparison-readiness-gate.json`.
- Added `api-router/pilot-baseline-comparison-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-baseline-comparison`.
- Added pilot baseline comparison endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot baseline comparison endpoint.
- Extended the evidence package validator from 724 to 733 required artifacts.
- Added unit tests for pilot baseline comparison runtime plan, input contract, metric catalog, template contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.99.0`.
- README now documents pilot baseline comparison and `pilot:baseline-ready`.
- Readiness artifact router extraction metadata now includes pilot baseline comparison artifacts.

## 1.98.0

### Added

- Added executable pilot findings report generator `services/api/src/pilotFindingsReport.ts`.
- Added root script `npm run pilot:findings-report`.
- Added findings-ready preparation script `npm run pilot:findings-ready`.
- Added API package script `npm run pilot:findings-report`.
- Added `api-router/pilot-findings-report-runtime-plan.json`.
- Added `api-router/pilot-findings-report-input-contract.json`.
- Added `api-router/pilot-findings-report-claim-catalog.json`.
- Added `api-router/pilot-findings-report-limitation-contract.json`.
- Added `api-router/pilot-findings-report-export-contract.json`.
- Added `api-router/pilot-findings-report-decision-policy.json`.
- Added `api-router/pilot-findings-report-ci-contract.json`.
- Added `api-router/pilot-findings-report-readiness-gate.json`.
- Added `api-router/pilot-findings-report-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-findings-report`.
- Added pilot findings report endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot findings report endpoint.
- Extended the evidence package validator from 715 to 724 required artifacts.
- Added unit tests for pilot findings report runtime plan, input contract, claim catalog, limitation contract, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.98.0`.
- README now documents pilot findings report and `pilot:findings-ready`.
- Readiness artifact router extraction metadata now includes pilot findings report artifacts.

## 1.97.0

### Added

- Added executable pilot empirical synthesis generator `services/api/src/pilotEmpiricalSynthesis.ts`.
- Added root script `npm run pilot:empirical-synthesis`.
- Added empirical-ready preparation script `npm run pilot:empirical-ready`.
- Added API package script `npm run pilot:empirical-synthesis`.
- Added `api-router/pilot-empirical-synthesis-runtime-plan.json`.
- Added `api-router/pilot-empirical-synthesis-input-contract.json`.
- Added `api-router/pilot-empirical-synthesis-metric-catalog.json`.
- Added `api-router/pilot-empirical-synthesis-threshold-policy.json`.
- Added `api-router/pilot-empirical-synthesis-export-contract.json`.
- Added `api-router/pilot-empirical-synthesis-decision-policy.json`.
- Added `api-router/pilot-empirical-synthesis-ci-contract.json`.
- Added `api-router/pilot-empirical-synthesis-readiness-gate.json`.
- Added `api-router/pilot-empirical-synthesis-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-empirical-synthesis`.
- Added pilot empirical synthesis endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot empirical synthesis endpoint.
- Extended the evidence package validator from 706 to 715 required artifacts.
- Added unit tests for pilot empirical synthesis runtime plan, input contract, metric catalog, threshold policy, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.97.0`.
- README now documents pilot empirical synthesis and `pilot:empirical-ready`.
- Readiness artifact router extraction metadata now includes pilot empirical synthesis artifacts.

## 1.96.0

### Added

- Added executable pilot participant feedback generator `services/api/src/pilotParticipantFeedback.ts`.
- Added root script `npm run pilot:participant-feedback`.
- Added feedback-ready preparation script `npm run pilot:feedback-ready`.
- Added API package script `npm run pilot:participant-feedback`.
- Added `api-router/pilot-participant-feedback-runtime-plan.json`.
- Added `api-router/pilot-participant-feedback-input-contract.json`.
- Added `api-router/pilot-participant-feedback-metric-catalog.json`.
- Added `api-router/pilot-participant-feedback-export-contract.json`.
- Added `api-router/pilot-participant-feedback-decision-policy.json`.
- Added `api-router/pilot-participant-feedback-ci-contract.json`.
- Added `api-router/pilot-participant-feedback-readiness-gate.json`.
- Added `api-router/pilot-participant-feedback-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-participant-feedback`.
- Added pilot participant feedback endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot participant feedback endpoint.
- Extended the evidence package validator from 698 to 706 required artifacts.
- Added unit tests for pilot participant feedback runtime plan, input contract, metric catalog, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.96.0`.
- README now documents pilot participant feedback and `pilot:feedback-ready`.
- Readiness artifact router extraction metadata now includes pilot participant feedback artifacts.

## 1.95.0

### Added

- Added executable pilot observation analysis generator `services/api/src/pilotObservationAnalysis.ts`.
- Added root script `npm run pilot:observation-analysis`.
- Added observation-ready preparation script `npm run pilot:observation-ready`.
- Added API package script `npm run pilot:observation-analysis`.
- Added `api-router/pilot-observation-analysis-runtime-plan.json`.
- Added `api-router/pilot-observation-analysis-input-contract.json`.
- Added `api-router/pilot-observation-analysis-metric-catalog.json`.
- Added `api-router/pilot-observation-analysis-export-contract.json`.
- Added `api-router/pilot-observation-analysis-decision-policy.json`.
- Added `api-router/pilot-observation-analysis-ci-contract.json`.
- Added `api-router/pilot-observation-analysis-readiness-gate.json`.
- Added `api-router/pilot-observation-analysis-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-observation-analysis`.
- Added pilot observation analysis endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot observation analysis endpoint.
- Extended the evidence package validator from 690 to 698 required artifacts.
- Added unit tests for pilot observation analysis runtime plan, input contract, metric catalog, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.95.0`.
- README now documents pilot observation analysis and `pilot:observation-ready`.
- Readiness artifact router extraction metadata now includes pilot observation analysis artifacts.

## 1.94.0

### Added

- Added executable pilot evaluation metrics aggregator `services/api/src/pilotEvaluationMetrics.ts`.
- Added root script `npm run pilot:evaluation-metrics`.
- Added evaluation-ready preparation script `npm run pilot:evaluation-ready`.
- Added API package script `npm run pilot:evaluation-metrics`.
- Added `api-router/pilot-evaluation-metrics-runtime-plan.json`.
- Added `api-router/pilot-evaluation-metrics-input-contract.json`.
- Added `api-router/pilot-evaluation-metrics-catalog.json`.
- Added `api-router/pilot-evaluation-metrics-export-contract.json`.
- Added `api-router/pilot-evaluation-metrics-decision-policy.json`.
- Added `api-router/pilot-evaluation-metrics-ci-contract.json`.
- Added `api-router/pilot-evaluation-metrics-readiness-gate.json`.
- Added `api-router/pilot-evaluation-metrics-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-evaluation-metrics`.
- Added pilot evaluation metrics endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot evaluation metrics endpoint.
- Extended the evidence package validator from 682 to 690 required artifacts.
- Added unit tests for pilot evaluation metrics runtime plan, input contract, metric catalog, export contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.94.0`.
- README now documents pilot evaluation metrics and `pilot:evaluation-ready`.
- Readiness artifact router extraction metadata now includes pilot evaluation metrics artifacts.

## 1.93.0

### Added

- Added executable pilot dataset execution generator `services/api/src/pilotDatasetExecution.ts`.
- Added root script `npm run pilot:dataset-execution`.
- Added dataset-ready preparation script `npm run pilot:dataset-ready`.
- Added API package script `npm run pilot:dataset-execution`.
- Added `api-router/pilot-dataset-execution-runtime-plan.json`.
- Added `api-router/pilot-dataset-execution-dataset-contract.json`.
- Added `api-router/pilot-dataset-execution-api-scenario-contract.json`.
- Added `api-router/pilot-dataset-execution-evidence-summary-contract.json`.
- Added `api-router/pilot-dataset-execution-decision-policy.json`.
- Added `api-router/pilot-dataset-execution-ci-contract.json`.
- Added `api-router/pilot-dataset-execution-readiness-gate.json`.
- Added `api-router/pilot-dataset-execution-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-dataset-execution`.
- Added pilot dataset execution endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot dataset execution endpoint.
- Extended the evidence package validator from 674 to 682 required artifacts.
- Added unit tests for pilot dataset execution runtime plan, dataset contract, API scenario contract, evidence summary contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.93.0`.
- README now documents pilot dataset execution and `pilot:dataset-ready`.
- Readiness artifact router extraction metadata now includes pilot dataset execution artifacts.

## 1.92.0

### Added

- Added executable pilot rehearsal execution generator `services/api/src/pilotRehearsalExecution.ts`.
- Added root script `npm run pilot:rehearsal-execution`.
- Added session-ready preparation script `npm run pilot:session-ready`.
- Added API package script `npm run pilot:rehearsal-execution`.
- Added `api-router/pilot-rehearsal-execution-runtime-plan.json`.
- Added `api-router/pilot-rehearsal-execution-session-brief-contract.json`.
- Added `api-router/pilot-rehearsal-execution-observation-workbook-contract.json`.
- Added `api-router/pilot-rehearsal-execution-acceptance-worksheet-contract.json`.
- Added `api-router/pilot-rehearsal-execution-decision-policy.json`.
- Added `api-router/pilot-rehearsal-execution-ci-contract.json`.
- Added `api-router/pilot-rehearsal-execution-readiness-gate.json`.
- Added `api-router/pilot-rehearsal-execution-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-rehearsal-execution`.
- Added pilot rehearsal execution endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot rehearsal execution endpoint.
- Extended the evidence package validator from 666 to 674 required artifacts.
- Added unit tests for pilot rehearsal execution runtime plan, session brief contract, observation workbook contract, acceptance worksheet contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.92.0`.
- README now documents pilot rehearsal execution and `pilot:session-ready`.
- Readiness artifact router extraction metadata now includes pilot rehearsal execution artifacts.

## 1.91.0

### Added

- Added executable pilot rehearsal pack generator `services/api/src/pilotRehearsalPack.ts`.
- Added root script `npm run pilot:rehearsal`.
- Added full rehearsal preparation script `npm run pilot:rehearsal-full`.
- Added API package script `npm run pilot:rehearsal`.
- Added `api-router/pilot-rehearsal-pack-runtime-plan.json`.
- Added `api-router/pilot-rehearsal-pack-role-matrix.json`.
- Added `api-router/pilot-rehearsal-pack-agenda-contract.json`.
- Added `api-router/pilot-rehearsal-pack-observation-contract.json`.
- Added `api-router/pilot-rehearsal-pack-decision-policy.json`.
- Added `api-router/pilot-rehearsal-pack-ci-contract.json`.
- Added `api-router/pilot-rehearsal-pack-readiness-gate.json`.
- Added `api-router/pilot-rehearsal-pack-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-rehearsal-pack`.
- Added pilot rehearsal pack endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot rehearsal pack endpoint.
- Extended the evidence package validator from 658 to 666 required artifacts.
- Added unit tests for pilot rehearsal pack runtime plan, role matrix, agenda contract, observation contract, decision policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.91.0`.
- README now documents the pilot rehearsal pack and `pilot:rehearsal-full` pipeline.
- Readiness artifact router extraction metadata now includes pilot rehearsal pack artifacts.

## 1.90.0

### Added

- Added executable pilot deployment pack generator `services/api/src/pilotDeploymentPack.ts`.
- Added root script `npm run pilot:deployment`.
- Added full pilot release preparation script `npm run pilot:release`.
- Added API package script `npm run pilot:deployment`.
- Added `api-router/pilot-deployment-pack-runtime-plan.json`.
- Added `api-router/pilot-deployment-pack-checklist-contract.json`.
- Added `api-router/pilot-deployment-pack-operator-runbook-contract.json`.
- Added `api-router/pilot-deployment-pack-handover-contract.json`.
- Added `api-router/pilot-deployment-pack-limitations.json`.
- Added `api-router/pilot-deployment-pack-ci-contract.json`.
- Added `api-router/pilot-deployment-pack-readiness-gate.json`.
- Added `api-router/pilot-deployment-pack-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-deployment-pack`.
- Added pilot deployment pack endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot deployment pack endpoint.
- Extended the evidence package validator from 650 to 658 required artifacts.
- Added unit tests for pilot deployment pack runtime plan, checklist contract, operator runbook contract, handover contract, limitations, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.90.0`.
- README now documents the pilot deployment pack and `pilot:release` pipeline.
- Readiness artifact router extraction metadata now includes pilot deployment pack artifacts.

## 1.89.0

### Added

- Added executable pilot readiness aggregator `services/api/src/pilotReadinessGate.ts`.
- Added root script `npm run pilot:readiness`.
- Added full pilot pipeline script `npm run pilot:full`.
- Added API package script `npm run pilot:readiness`.
- Added `api-router/pilot-readiness-gate-runtime-plan.json`.
- Added `api-router/pilot-readiness-gate-input-contract.json`.
- Added `api-router/pilot-readiness-gate-decision-policy.json`.
- Added `api-router/pilot-readiness-gate-output-contract.json`.
- Added `api-router/pilot-readiness-gate-limitations.json`.
- Added `api-router/pilot-readiness-gate-ci-contract.json`.
- Added `api-router/pilot-readiness-gate-readiness-gate.json`.
- Added `api-router/pilot-readiness-gate-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/pilot-readiness-gate`.
- Added pilot readiness gate endpoint to the readiness artifact router.
- Extended the API endpoint contract with the pilot readiness gate endpoint.
- Extended the evidence package validator from 642 to 650 required artifacts.
- Added unit tests for pilot readiness gate runtime plan, input contract, decision policy, output contract, limitations, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.89.0`.
- README now documents the pilot readiness gate and `pilot:full` pipeline.
- Readiness artifact router extraction metadata now includes pilot readiness gate artifacts.

## 1.88.0

### Added

- Added conditional executable Neo4j configured harness `services/api/src/neo4jConfiguredHarness.ts`.
- Added root script `npm run test:neo4j-configured`.
- Extended `npm run test:pilot-smoke` to include the Neo4j configured harness.
- Added API package script `npm run test:neo4j-configured`.
- Added skipped baseline CI mode for Neo4j configured testing when `SODPUB_RUN_NEO4J_CONFIGURED=true` and Neo4j credentials are not provided.
- Added enabled configured mode for real Neo4j Bolt import and smoke-query tests.
- Added `api-router/neo4j-configured-harness-runtime-plan.json`.
- Added `api-router/neo4j-configured-harness-coverage-matrix.json`.
- Added `api-router/neo4j-configured-harness-environment-contract.json`.
- Added `api-router/neo4j-configured-harness-assertion-policy.json`.
- Added `api-router/neo4j-configured-harness-ci-contract.json`.
- Added `api-router/neo4j-configured-harness-readiness-gate.json`.
- Added `api-router/neo4j-configured-harness-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/neo4j-configured-harness`.
- Added Neo4j configured harness endpoint to the readiness artifact router.
- Extended the API endpoint contract with the Neo4j configured harness endpoint.
- Extended the evidence package validator from 635 to 642 required artifacts.
- Added unit tests for Neo4j configured harness runtime plan, coverage matrix, environment contract, assertion policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.88.0`.
- README now documents the conditional Neo4j configured harness.
- Readiness artifact router extraction metadata now includes Neo4j configured harness artifacts.

## 1.87.0

### Added

- Added executable configured connector harness `services/api/src/configuredConnectorHarness.ts`.
- Added root script `npm run test:configured-connectors`.
- Extended `npm run test:pilot-smoke` to run API integration, fail-closed connector smoke, configured connector mock tests, and frontend smoke checks.
- Added API package script `npm run test:configured-connectors`.
- Added local mock services for CKAN, RDF Graph Store, and S3-compatible object storage inside the configured connector harness.
- Added `api-router/configured-connector-harness-runtime-plan.json`.
- Added `api-router/configured-connector-harness-coverage-matrix.json`.
- Added `api-router/configured-connector-harness-mock-service-contract.json`.
- Added `api-router/configured-connector-harness-assertion-policy.json`.
- Added `api-router/configured-connector-harness-ci-contract.json`.
- Added `api-router/configured-connector-harness-readiness-gate.json`.
- Added `api-router/configured-connector-harness-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/configured-connector-harness`.
- Added configured connector harness endpoint to the readiness artifact router.
- Extended the API endpoint contract with the configured connector harness endpoint.
- Extended the evidence package validator from 628 to 635 required artifacts.
- Added unit tests for configured connector harness runtime plan, coverage matrix, mock service contract, assertion policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.87.0`.
- README now documents the configured connector harness.
- Readiness artifact router extraction metadata now includes configured connector harness artifacts.

## 1.86.0

### Added

- Added executable connector smoke harness `services/api/src/connectorSmokeHarness.ts`.
- Added root script `npm run test:connector-smoke`.
- Extended `npm run test:pilot-smoke` to run API integration, connector smoke, and frontend smoke checks.
- Added API package script `npm run test:connector-smoke`.
- Added `api-router/connector-smoke-harness-runtime-plan.json`.
- Added `api-router/connector-smoke-harness-coverage-matrix.json`.
- Added `api-router/connector-smoke-harness-environment-contract.json`.
- Added `api-router/connector-smoke-harness-assertion-policy.json`.
- Added `api-router/connector-smoke-harness-ci-contract.json`.
- Added `api-router/connector-smoke-harness-readiness-gate.json`.
- Added `api-router/connector-smoke-harness-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/connector-smoke-harness`.
- Added connector smoke harness endpoint to the readiness artifact router.
- Extended the API endpoint contract with the connector smoke harness endpoint.
- Extended the evidence package validator from 621 to 628 required artifacts.
- Added unit tests for connector smoke harness runtime plan, coverage matrix, environment contract, assertion policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.86.0`.
- README now documents the connector smoke harness.
- Readiness artifact router extraction metadata now includes connector smoke harness artifacts.

## 1.85.0

### Added

- Added executable frontend static smoke harness `apps/frontend/scripts/frontendSmokeHarness.mjs`.
- Added root script `npm run test:frontend-smoke`.
- Added combined pilot smoke script `npm run test:pilot-smoke`.
- Added frontend package script `npm run test:smoke`.
- Added `api-router/frontend-smoke-harness-runtime-plan.json`.
- Added `api-router/frontend-smoke-harness-static-asset-contract.json`.
- Added `api-router/frontend-smoke-harness-ui-coverage-matrix.json`.
- Added `api-router/frontend-smoke-harness-accessibility-smoke-plan.json`.
- Added `api-router/frontend-smoke-harness-ci-contract.json`.
- Added `api-router/frontend-smoke-harness-readiness-gate.json`.
- Added `api-router/frontend-smoke-harness-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/frontend-smoke-harness`.
- Added frontend smoke harness endpoint to the readiness artifact router.
- Extended the API endpoint contract with the frontend smoke harness endpoint.
- Extended the evidence package validator from 614 to 621 required artifacts.
- Added unit tests for frontend smoke harness runtime plan, static asset contract, UI coverage matrix, accessibility smoke plan, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.85.0`.
- README now documents the frontend smoke harness and combined pilot smoke suite.
- Readiness artifact router extraction metadata now includes frontend smoke harness artifacts.

## 1.84.0

### Added

- Extended the executable API integration harness with protected mutation-boundary scenarios.
- Added integration coverage for `GET /api/jobs/:jobId/data-dictionary`.
- Added denied and allowed integration coverage for `POST /api/jobs/:jobId/data-dictionary/update`.
- Added integration coverage for `GET /api/jobs/:jobId/publication-metadata`.
- Added denied and allowed integration coverage for `POST /api/jobs/:jobId/publication-metadata/update`.
- Added integration coverage for `GET /api/jobs/:jobId/approval/signoffs`.
- Added denied and allowed integration coverage for `POST /api/jobs/:jobId/approval/signoff`.
- Added denied and allowed integration coverage for `POST /api/jobs/:jobId/runtime-equivalence/compare`.
- Added denied and allowed integration coverage for `POST /api/jobs/:jobId/package-refresh/run`.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.84.0`.
- API integration harness evidence schema versions now use `1.84.0`.
- The executable harness now runs 26 HTTP scenarios instead of 13.
- The route coverage report now marks stewardship mutation, approval/operator mutation, runtime-worker mutation, and package refresh as covered.
- The API integration harness readiness gate now records that an executable mutation-boundary harness is available.
- The recommended next step is now configured external connector integration tests and browser-level frontend smoke tests.
- Runtime equivalence recomputation now normalizes `review-decision-ledger.json` and `bpmn-run-log.json` structures before signature comparison.

## 1.83.0

### Added

- Added executable initial API integration harness `services/api/src/apiIntegrationHarness.ts`.
- Added application factory `services/api/src/createApp.ts`.
- Added root script `npm run test:api-integration`.
- Added API package script `npm run test:integration`.
- The executable harness now starts the router-composed API on an ephemeral local port with a temporary data directory.
- The harness verifies:
  - missing-token auth rejection
  - authenticated health route
  - job creation through `POST /api/jobs`
  - review completion through `POST /api/jobs/:jobId/review`
  - readiness artifact access through `GET /api/jobs/:jobId/api-integration-harness`
  - safe artifact download
  - path traversal rejection
  - CKAN dry-run publication
  - evaluation aggregation
  - evaluation CSV export
- The harness writes:
  - `data/api-integration/api-integration-test-report.json`
  - `data/api-integration/api-integration-route-coverage.json`
  - `data/api-integration/api-integration-audit-event-summary.json`

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.83.0`.
- API integration harness evidence schema versions now use `1.83.0`.
- API integration harness readiness now records that an executable initial harness is available.
- `services/api/src/index.ts` now delegates app construction to `createSodpubApiApp()`.

## 1.82.0

### Added

- Added an API integration harness design and route-coverage layer.
- Added `api-router/api-integration-harness-runtime-plan.json`.
- Added `api-router/api-integration-harness-route-coverage-matrix.json`.
- Added `api-router/api-integration-harness-auth-fixture-contract.json`.
- Added `api-router/api-integration-harness-smoke-scenario-catalog.json`.
- Added `api-router/api-integration-harness-assertion-policy.json`.
- Added `api-router/api-integration-harness-ci-contract.json`.
- Added `api-router/api-integration-harness-readiness-gate.json`.
- Added `api-router/api-integration-harness-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/api-integration-harness`.
- Added API integration harness endpoint to the readiness artifact router.
- Extended the API endpoint contract with the API integration harness endpoint.
- Extended the evidence package validator from 606 to 614 required artifacts.
- Added unit tests for API integration harness runtime plan, route coverage matrix, auth fixture contract, smoke scenario catalog, assertion policy, CI contract, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.82.0`.
- README now references the API integration harness endpoint.
- Readiness artifact router extraction metadata now includes API integration harness artifacts.

## 1.81.0

### Added

- Added an API bootstrap composition cleanup and composition-root hardening layer.
- Added `services/api/src/routes/registerApiRoutes.ts`.
- Added `api-router/api-bootstrap-composition-runtime-extraction-record.json`.
- Added `api-router/api-bootstrap-composition-boundary-contract.json`.
- Added `api-router/api-bootstrap-composition-order-contract.json`.
- Added `api-router/api-bootstrap-composition-smoke-test-plan.json`.
- Added `api-router/api-bootstrap-composition-readiness-gate.json`.
- Added `api-router/api-bootstrap-composition-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/api-bootstrap-composition`.
- Added API bootstrap composition endpoint to the readiness artifact router.
- Extended the API endpoint contract with the API bootstrap composition endpoint.
- Extended the evidence package validator from 600 to 606 required artifacts.
- Added unit tests for API bootstrap composition runtime extraction record, boundary contract, order contract, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.81.0`.
- README now references the API bootstrap composition endpoint.
- `services/api/src/index.ts` was reduced to a compact composition root for app setup, middleware, auth boundary, audit initialization, route registration delegation, and server start.
- Runtime router registration now happens through `registerApiRoutes(app, { dataDir, upload, autoApprove, audit })`.
- Readiness artifact router extraction metadata now includes API bootstrap composition artifacts.

## 1.80.0

### Added

- Added a legacy artifact audit router extraction and final monolith reduction layer.
- Added `api-router/legacy-artifact-audit-router-runtime-extraction-record.json`.
- Added `api-router/legacy-artifact-audit-router-safety-contract.json`.
- Added `api-router/legacy-artifact-audit-router-response-shape-contract.json`.
- Added `api-router/legacy-artifact-audit-router-auth-parity-record.json`.
- Added `api-router/legacy-artifact-audit-router-smoke-test-plan.json`.
- Added `api-router/legacy-artifact-audit-router-extraction-readiness-gate.json`.
- Added `api-router/legacy-artifact-audit-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/legacy-artifact-audit-router-extraction`.
- Added runtime router `services/api/src/routes/legacyArtifactAuditRouter.ts`.
- Extracted the final direct runtime routes from `services/api/src/index.ts`.
- Moved these routes into the legacy artifact audit router:
  - `GET /api/jobs/:jobId/artifact`
  - `GET /api/jobs/:jobId/audit-events`
- Added safety contract for legacy direct artifact serving and audit event reads.
- Added auth parity record showing the routes remain behind the `/api` auth middleware boundary.
- Added legacy artifact audit extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the legacy artifact audit router extraction endpoint.
- Extended the evidence package validator from 593 to 600 required artifacts.
- Added unit tests for legacy artifact audit router runtime extraction record, safety contract, response shape contract, auth parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.80.0`.
- README now references the legacy artifact audit router extraction endpoint.
- API runtime now registers legacy artifact and audit event routes through `registerLegacyArtifactAuditRoutes(app, { dataDir, audit })`.
- `services/api/src/index.ts` no longer declares direct route handlers with `app.get` or `app.post`; it now acts as the application bootstrap and router composition entrypoint.
- Readiness artifact router extraction metadata now includes legacy artifact audit extraction routes.

## 1.79.0

### Added

- Added a domain artifact summary router extraction and read-only safety layer.
- Added `api-router/domain-artifact-summary-router-runtime-extraction-record.json`.
- Added `api-router/domain-artifact-summary-router-safety-contract.json`.
- Added `api-router/domain-artifact-summary-router-response-shape-contract.json`.
- Added `api-router/domain-artifact-summary-router-auth-parity-record.json`.
- Added `api-router/domain-artifact-summary-router-smoke-test-plan.json`.
- Added `api-router/domain-artifact-summary-router-extraction-readiness-gate.json`.
- Added `api-router/domain-artifact-summary-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/domain-artifact-summary-router-extraction`.
- Added runtime router `services/api/src/routes/domainArtifactSummaryRouter.ts`.
- Extracted domain artifact summary routes from `services/api/src/index.ts`.
- Moved these routes into the domain artifact summary router:
  - `GET /api/jobs/:jobId/federation`
  - `GET /api/jobs/:jobId/connectors`
  - `GET /api/jobs/:jobId/deployment`
  - `GET /api/jobs/:jobId/publication`
  - `GET /api/jobs/:jobId/compliance`
  - `GET /api/jobs/:jobId/security`
  - `GET /api/jobs/:jobId/observability`
  - `GET /api/jobs/:jobId/release`
- Added read-only safety contract for domain artifact summary routes.
- Added auth parity record showing the routes remain behind the `/api` auth middleware boundary.
- Added domain artifact summary extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the domain artifact summary router extraction endpoint.
- Extended the evidence package validator from 586 to 593 required artifacts.
- Added unit tests for domain artifact summary router runtime extraction record, safety contract, response shape contract, auth parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.79.0`.
- README now references the domain artifact summary router extraction endpoint.
- API runtime now registers domain artifact summary routes through `registerDomainArtifactSummaryRoutes(app, { dataDir })`.
- Readiness artifact router extraction metadata now includes domain artifact summary extraction routes.

## 1.78.0

### Added

- Added a preview artifact access router extraction and download safety layer.
- Added `api-router/preview-artifact-access-router-runtime-extraction-record.json`.
- Added `api-router/preview-artifact-access-router-safety-contract.json`.
- Added `api-router/preview-artifact-access-router-response-shape-contract.json`.
- Added `api-router/preview-artifact-access-router-audit-parity-record.json`.
- Added `api-router/preview-artifact-access-router-smoke-test-plan.json`.
- Added `api-router/preview-artifact-access-router-extraction-readiness-gate.json`.
- Added `api-router/preview-artifact-access-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/preview-artifact-access-router-extraction`.
- Added runtime router `services/api/src/routes/previewArtifactAccessRouter.ts`.
- Extracted preview and artifact access routes from `services/api/src/index.ts`.
- Moved these routes into the preview artifact access router:
  - `GET /api/jobs/:jobId/preview`
  - `GET /api/jobs/:jobId/artifacts/access`
  - `GET /api/jobs/:jobId/artifacts/file`
  - `GET /api/jobs/:jobId/artifacts/download/:downloadId`
- Added safety contract for preview metadata and artifact download routes.
- Added audit parity record for both artifact download paths.
- Added preview artifact access extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the preview artifact access router extraction endpoint.
- Extended the evidence package validator from 579 to 586 required artifacts.
- Added unit tests for preview artifact access router runtime extraction record, safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.78.0`.
- README now references the preview artifact access router extraction endpoint.
- API runtime now registers preview and artifact access routes through `registerPreviewArtifactAccessRoutes(app, { dataDir, audit })`.
- Readiness artifact router extraction metadata now includes preview artifact access extraction routes.

## 1.77.0

### Added

- Added an evaluation router extraction and aggregation safety layer.
- Added `api-router/evaluation-router-runtime-extraction-record.json`.
- Added `api-router/evaluation-router-mutation-safety-contract.json`.
- Added `api-router/evaluation-router-response-shape-contract.json`.
- Added `api-router/evaluation-router-audit-parity-record.json`.
- Added `api-router/evaluation-router-smoke-test-plan.json`.
- Added `api-router/evaluation-router-extraction-readiness-gate.json`.
- Added `api-router/evaluation-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/evaluation-router-extraction`.
- Added runtime router `services/api/src/routes/evaluationRouter.ts`.
- Extracted evaluation routes from `services/api/src/index.ts`.
- Moved these routes into the evaluation router:
  - `GET /api/evaluation/measurement-model`
  - `GET /api/evaluation/comparative-baseline-protocol`
  - `GET /api/evaluation/dissertation`
  - `GET /api/evaluation/dashboard`
  - `GET /api/evaluation/export/aggregation.json`
  - `GET /api/evaluation/export/runs.csv`
  - `POST /api/evaluation/aggregate`
- Added mutation safety contract for dissertation evaluation aggregation.
- Added audit parity record for evaluation aggregation events.
- Added evaluation extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the evaluation router extraction endpoint.
- Extended the evidence package validator from 572 to 579 required artifacts.
- Added unit tests for evaluation router runtime extraction record, mutation safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.77.0`.
- README now references the evaluation router extraction endpoint.
- API runtime now registers evaluation routes through `registerEvaluationRoutes(app, { dataDir, audit })`.
- Readiness artifact router extraction metadata now includes evaluation extraction routes.

## 1.76.0

### Added

- Added an orchestration overview router extraction and read-only safety layer.
- Added `api-router/orchestration-overview-router-runtime-extraction-record.json`.
- Added `api-router/orchestration-overview-router-safety-contract.json`.
- Added `api-router/orchestration-overview-router-response-shape-contract.json`.
- Added `api-router/orchestration-overview-router-auth-parity-record.json`.
- Added `api-router/orchestration-overview-router-smoke-test-plan.json`.
- Added `api-router/orchestration-overview-router-extraction-readiness-gate.json`.
- Added `api-router/orchestration-overview-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/orchestration-overview-router-extraction`.
- Added runtime router `services/api/src/routes/orchestrationOverviewRouter.ts`.
- Extracted global orchestration overview routes from `services/api/src/index.ts`.
- Moved these routes into the orchestration overview router:
  - `GET /api/orchestration/contract`
  - `GET /api/orchestration/worker-bindings`
  - `GET /api/orchestration/deployment-plan`
  - `GET /api/orchestration/bpmn-lint`
- Added read-only safety contract for global orchestration overview routes.
- Added auth parity record showing the routes remain behind the `/api` auth middleware boundary.
- Added orchestration overview extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the orchestration overview router extraction endpoint.
- Extended the evidence package validator from 565 to 572 required artifacts.
- Added unit tests for orchestration overview router runtime extraction record, safety contract, response shape contract, auth parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.76.0`.
- README now references the orchestration overview router extraction endpoint.
- API runtime now registers global orchestration overview routes through `registerOrchestrationOverviewRoutes(app)`.
- Readiness artifact router extraction metadata now includes orchestration overview extraction routes.

## 1.75.0

### Added

- Added a runtime worker router extraction and parity safety layer.
- Added `api-router/runtime-worker-router-runtime-extraction-record.json`.
- Added `api-router/runtime-worker-router-mutation-safety-contract.json`.
- Added `api-router/runtime-worker-router-response-shape-contract.json`.
- Added `api-router/runtime-worker-router-audit-parity-record.json`.
- Added `api-router/runtime-worker-router-smoke-test-plan.json`.
- Added `api-router/runtime-worker-router-extraction-readiness-gate.json`.
- Added `api-router/runtime-worker-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/runtime-worker-router-extraction`.
- Added runtime router `services/api/src/routes/runtimeWorkerRouter.ts`.
- Extracted runtime equivalence and worker readiness routes from `services/api/src/index.ts`.
- Moved these routes into the runtime worker router:
  - `GET /api/jobs/:jobId/runtime-equivalence/harness`
  - `POST /api/jobs/:jobId/runtime-equivalence/compare`
  - `GET /api/jobs/:jobId/runtime-equivalence`
  - `GET /api/jobs/:jobId/worker-dispatcher`
  - `GET /api/jobs/:jobId/worker-handlers`
  - `GET /api/jobs/:jobId/worker-runtime`
- Added mutation safety contract for runtime equivalence recomputation.
- Added audit parity record for runtime equivalence comparison events.
- Added runtime worker extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the runtime worker router extraction endpoint.
- Extended the evidence package validator from 558 to 565 required artifacts.
- Added unit tests for runtime worker router runtime extraction record, mutation safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.75.0`.
- README now references the runtime worker router extraction endpoint.
- API runtime now registers runtime equivalence and worker routes through `registerRuntimeWorkerRoutes(app, { dataDir, audit })`.
- Readiness artifact router extraction metadata now includes runtime worker extraction routes.

## 1.74.0

### Added

- Added an approval operator router runtime extraction and signoff safety layer.
- Added `api-router/approval-operator-router-runtime-extraction-record.json`.
- Added `api-router/approval-operator-router-mutation-safety-contract.json`.
- Added `api-router/approval-operator-router-response-shape-contract.json`.
- Added `api-router/approval-operator-router-audit-parity-record.json`.
- Added `api-router/approval-operator-router-smoke-test-plan.json`.
- Added `api-router/approval-operator-router-extraction-readiness-gate.json`.
- Added `api-router/approval-operator-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/approval-operator-router-extraction`.
- Added runtime router `services/api/src/routes/approvalOperatorRouter.ts`.
- Extracted approval, signoff, and operator console routes from `services/api/src/index.ts`.
- Moved these routes into the approval operator router:
  - `GET /api/jobs/:jobId/approval/signoffs`
  - `POST /api/jobs/:jobId/approval/signoff`
  - `GET /api/jobs/:jobId/approval`
  - `GET /api/jobs/:jobId/operator-actions`
  - `GET /api/jobs/:jobId/action-center`
  - `GET /api/jobs/:jobId/operator-console`
- Added mutation safety contract for approval signoff recording.
- Added audit parity record for signoff and final decision events.
- Added approval operator extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the approval operator router extraction endpoint.
- Extended the evidence package validator from 551 to 558 required artifacts.
- Added unit tests for approval operator router runtime extraction record, mutation safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.74.0`.
- README now references the approval operator router extraction endpoint.
- API runtime now registers approval and operator console routes through `registerApprovalOperatorRoutes(app, { dataDir, audit })`.
- Readiness artifact router extraction metadata now includes approval operator extraction routes.

## 1.73.0

### Added

- Added a job lifecycle router runtime extraction and review safety layer.
- Added `api-router/job-lifecycle-router-runtime-extraction-record.json`.
- Added `api-router/job-lifecycle-router-mutation-safety-contract.json`.
- Added `api-router/job-lifecycle-router-response-shape-contract.json`.
- Added `api-router/job-lifecycle-router-audit-parity-record.json`.
- Added `api-router/job-lifecycle-router-smoke-test-plan.json`.
- Added `api-router/job-lifecycle-router-extraction-readiness-gate.json`.
- Added `api-router/job-lifecycle-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/job-lifecycle-router-extraction`.
- Added runtime router `services/api/src/routes/jobLifecycleRouter.ts`.
- Extracted job lifecycle and review routes from `services/api/src/index.ts`.
- Moved these routes into the job lifecycle router:
  - `POST /api/jobs`
  - `GET /api/jobs`
  - `GET /api/jobs/:jobId`
  - `GET /api/jobs/:jobId/suggestions`
  - `POST /api/jobs/:jobId/review`
  - `GET /api/jobs/:jobId/manifest`
- Added mutation safety contract for job creation and review completion.
- Added audit parity record for job creation, review decisions, status transitions, and package completion.
- Added job lifecycle extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the job lifecycle router extraction endpoint.
- Extended the evidence package validator from 544 to 551 required artifacts.
- Added unit tests for job lifecycle router runtime extraction record, mutation safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.73.0`.
- README now references the job lifecycle router extraction endpoint.
- API runtime now registers job lifecycle routes through `registerJobLifecycleRoutes(app, { dataDir, upload, autoApprove, audit })`.
- Readiness artifact router extraction metadata now includes job lifecycle extraction routes.

## 1.72.0

### Added

- Added a privacy validation router runtime extraction and validator safety layer.
- Added `api-router/privacy-validation-router-runtime-extraction-record.json`.
- Added `api-router/privacy-validation-router-safety-contract.json`.
- Added `api-router/privacy-validation-router-response-shape-contract.json`.
- Added `api-router/privacy-validation-router-audit-parity-record.json`.
- Added `api-router/privacy-validation-router-smoke-test-plan.json`.
- Added `api-router/privacy-validation-router-extraction-readiness-gate.json`.
- Added `api-router/privacy-validation-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/privacy-validation-router-extraction`.
- Added runtime router `services/api/src/routes/privacyValidationRouter.ts`.
- Extracted privacy, redaction, rule, schema-intelligence, data-quality, quality, and external validator routes from `services/api/src/index.ts`.
- Moved these routes into the privacy validation router:
  - `GET /api/jobs/:jobId/redaction`
  - `GET /api/jobs/:jobId/privacy`
  - `GET /api/jobs/:jobId/rules`
  - `GET /api/jobs/:jobId/schema-intelligence`
  - `GET /api/jobs/:jobId/data-quality`
  - `GET /api/jobs/:jobId/quality`
  - `GET /api/jobs/:jobId/validators`
  - `POST /api/jobs/:jobId/validators/run`
- Added safety contract for read-only privacy/quality inspection routes and external validator execution.
- Added audit parity record for validator dry-run and validator execution events.
- Added privacy validation extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the privacy validation router extraction endpoint.
- Extended the evidence package validator from 537 to 544 required artifacts.
- Added unit tests for privacy validation router runtime extraction record, safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.72.0`.
- README now references the privacy validation router extraction endpoint.
- API runtime now registers privacy validation routes through `registerPrivacyValidationRoutes(app, { dataDir, audit })`.
- Readiness artifact router extraction metadata now includes privacy validation extraction routes.

## 1.71.0

### Added

- Added a connector router runtime extraction and side-effect safety layer.
- Added `api-router/connector-router-runtime-extraction-record.json`.
- Added `api-router/connector-router-side-effect-safety-contract.json`.
- Added `api-router/connector-router-response-shape-contract.json`.
- Added `api-router/connector-router-audit-parity-record.json`.
- Added `api-router/connector-router-smoke-test-plan.json`.
- Added `api-router/connector-router-extraction-readiness-gate.json`.
- Added `api-router/connector-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/connector-router-extraction`.
- Added runtime router `services/api/src/routes/connectorRouter.ts`.
- Extracted connector side-effect routes from `services/api/src/index.ts`.
- Moved these routes into the connector router:
  - `GET /api/jobs/:jobId/neo4j`
  - `POST /api/jobs/:jobId/neo4j/import`
  - `POST /api/jobs/:jobId/neo4j/smoke`
  - `POST /api/jobs/:jobId/rdf-store/export`
  - `POST /api/jobs/:jobId/ckan/publish`
  - `POST /api/jobs/:jobId/object-storage/export`
- Added side-effect safety contract for CKAN, RDF store, Neo4j, and object storage routes.
- Added audit parity record for connector side effects.
- Added connector extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the connector router extraction endpoint.
- Extended the evidence package validator from 530 to 537 required artifacts.
- Added unit tests for connector router runtime extraction record, side-effect safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.71.0`.
- README now references the connector router extraction endpoint.
- API runtime now registers connector routes through `registerConnectorRoutes(app, { dataDir, audit })`.
- Readiness artifact router extraction metadata now includes connector extraction routes.

## 1.70.0

### Added

- Added a publication package router runtime extraction and release safety layer.
- Added `api-router/publication-package-router-runtime-extraction-record.json`.
- Added `api-router/publication-package-mutation-safety-contract.json`.
- Added `api-router/publication-package-response-shape-contract.json`.
- Added `api-router/publication-package-audit-parity-record.json`.
- Added `api-router/publication-package-router-smoke-test-plan.json`.
- Added `api-router/publication-package-router-extraction-readiness-gate.json`.
- Added `api-router/publication-package-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/publication-package-router-extraction`.
- Added runtime router `services/api/src/routes/publicationPackageRouter.ts`.
- Extracted publication package routes from `services/api/src/index.ts`.
- Moved these routes into the publication package router:
  - `GET /api/jobs/:jobId/release-freeze`
  - `POST /api/jobs/:jobId/release-freeze/run`
  - `GET /api/jobs/:jobId/package-refresh`
  - `POST /api/jobs/:jobId/package-refresh/run`
  - `GET /api/jobs/:jobId/metadata-materialization`
  - `POST /api/jobs/:jobId/metadata-materialization/run`
  - `GET /api/jobs/:jobId/deposit`
  - `GET /api/jobs/:jobId/public-release`
  - `GET /api/jobs/:jobId/release-candidate`
- Added mutation safety contract for release freeze, package refresh, and metadata materialization.
- Added audit parity record for publication package mutation routes.
- Added publication package extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the publication package router extraction endpoint.
- Extended the evidence package validator from 523 to 530 required artifacts.
- Added unit tests for publication package router runtime extraction record, mutation safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.70.0`.
- README now references the publication package router extraction endpoint.
- API runtime now registers publication package routes through `registerPublicationPackageRoutes(app, { dataDir, audit })`.
- Readiness artifact router extraction metadata now includes stewardship and publication package extraction routes.

## 1.69.0

### Added

- Added a stewardship router runtime extraction and mutation safety layer.
- Added `api-router/stewardship-router-runtime-extraction-record.json`.
- Added `api-router/stewardship-router-mutation-safety-contract.json`.
- Added `api-router/stewardship-router-response-shape-contract.json`.
- Added `api-router/stewardship-router-audit-parity-record.json`.
- Added `api-router/stewardship-router-smoke-test-plan.json`.
- Added `api-router/stewardship-router-extraction-readiness-gate.json`.
- Added `api-router/stewardship-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/stewardship-router-extraction`.
- Added runtime router `services/api/src/routes/stewardshipRouter.ts`.
- Extracted stewardship routes from `services/api/src/index.ts`.
- Moved these routes into the stewardship router:
  - `GET /api/jobs/:jobId/steward-workbench`
  - `GET /api/jobs/:jobId/data-dictionary`
  - `POST /api/jobs/:jobId/data-dictionary/update`
  - `GET /api/jobs/:jobId/publication-metadata`
  - `POST /api/jobs/:jobId/publication-metadata/update`
- Added mutation safety contract for data dictionary and publication metadata updates.
- Added audit parity record for stewardship workbench access and stewardship mutations.
- Added stewardship extraction endpoint to the readiness artifact router.
- Extended the API endpoint contract with the stewardship router extraction endpoint.
- Extended the evidence package validator from 516 to 523 required artifacts.
- Added unit tests for stewardship router runtime extraction record, mutation safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.69.0`.
- README now references the stewardship router extraction endpoint.
- API runtime now registers stewardship routes through `registerStewardshipRoutes(app, { dataDir, audit })`.

## 1.68.0

### Added

- Added a readiness artifact router runtime extraction layer.
- Added `api-router/readiness-artifact-router-runtime-extraction-record.json`.
- Added `api-router/readiness-artifact-router-route-map.json`.
- Added `api-router/readiness-artifact-router-response-shape-contract.json`.
- Added `api-router/readiness-artifact-router-auth-parity-record.json`.
- Added `api-router/readiness-artifact-router-artifact-group-contract.json`.
- Added `api-router/readiness-artifact-router-smoke-test-plan.json`.
- Added `api-router/readiness-artifact-router-extraction-readiness-gate.json`.
- Added `api-router/readiness-artifact-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/readiness-router-extraction`.
- Added runtime router `services/api/src/routes/readinessArtifactsRouter.ts`.
- Extracted read-only readiness artifact routes from `services/api/src/index.ts`.
- Moved these routes into the readiness artifact router:
  - `GET /api/jobs/:jobId/frontend-readiness`
  - `GET /api/jobs/:jobId/security-hardening`
  - `GET /api/jobs/:jobId/supply-chain`
  - `GET /api/jobs/:jobId/integration-health`
  - `GET /api/jobs/:jobId/zeebe-cutover`
  - `GET /api/jobs/:jobId/maintainability`
  - `GET /api/jobs/:jobId/refactoring`
  - `GET /api/jobs/:jobId/api-router-modularization`
  - `GET /api/jobs/:jobId/docs-router-extraction`
  - `GET /api/jobs/:jobId/artifact-router-extraction`
  - `GET /api/jobs/:jobId/ops-router-extraction`
  - `GET /api/jobs/:jobId/readiness-router-extraction`
- Added auth parity record showing the extracted routes remain behind the `/api` authentication middleware boundary.
- Added artifact group contract ensuring the router is read-only.
- Extended the API endpoint contract with the readiness router extraction endpoint.
- Extended the evidence package validator from 508 to 516 required artifacts.
- Added unit tests for readiness router runtime extraction record, route map, response shape contract, auth parity record, artifact group contract, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.68.0`.
- README now references the readiness router extraction endpoint.
- API runtime now registers readiness artifact routes through `registerReadinessArtifactRoutes(app, { dataDir })`.

## 1.67.0

### Added

- Added an ops health router runtime extraction and configuration parity layer.
- Added `api-router/ops-router-runtime-extraction-record.json`.
- Added `api-router/ops-router-response-shape-contract.json`.
- Added `api-router/ops-router-auth-boundary-record.json`.
- Added `api-router/ops-router-config-dependency-contract.json`.
- Added `api-router/ops-router-smoke-test-plan.json`.
- Added `api-router/ops-router-extraction-readiness-gate.json`.
- Added `api-router/ops-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/ops-router-extraction`.
- Added runtime router `services/api/src/routes/opsHealthRouter.ts`.
- Extracted runtime ops and health routes from `services/api/src/index.ts`.
- Moved these routes into the ops health router:
  - `GET /health`
  - `GET /api/ops/readiness`
  - `GET /api/ci/release-readiness`
- Added auth boundary record showing `/health` remains public while `/api/ops/readiness` and `/api/ci/release-readiness` remain behind `/api` auth middleware.
- Added configuration dependency contract for audit, auth, object storage, CKAN, RDF store, Neo4j, and external validator state.
- Extended the API endpoint contract with the ops router extraction endpoint.
- Extended the evidence package validator from 501 to 508 required artifacts.
- Added unit tests for ops router runtime extraction record, response shape contract, auth boundary record, configuration dependency contract, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.67.0`.
- README now references the ops router extraction endpoint.
- API runtime now registers health, ops readiness, and CI readiness through `registerOpsHealthRoutes(app, { audit })`.

## 1.66.0

### Added

- Added an artifact router runtime extraction and download safety layer.
- Added `api-router/artifact-router-runtime-extraction-record.json`.
- Added `api-router/artifact-router-path-safety-contract.json`.
- Added `api-router/artifact-router-response-shape-contract.json`.
- Added `api-router/artifact-router-audit-parity-record.json`.
- Added `api-router/artifact-router-smoke-test-plan.json`.
- Added `api-router/artifact-router-extraction-readiness-gate.json`.
- Added `api-router/artifact-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/artifact-router-extraction`.
- Added runtime router `services/api/src/routes/artifactsRouter.ts`.
- Extracted runtime artifact routes from `services/api/src/index.ts`.
- Moved these routes into the artifact router:
  - `GET /api/jobs/:jobId/validation`
  - `GET /api/jobs/:jobId/artifacts`
  - `GET /api/jobs/:jobId/report`
  - `GET /api/jobs/:jobId/download`
  - `GET /api/jobs/:jobId/artifact/*`
- Added path-safety contract for artifact wildcard downloads and package downloads.
- Added audit parity record for package download events.
- Extended the API endpoint contract with the artifact router extraction endpoint.
- Extended the evidence package validator from 494 to 501 required artifacts.
- Added unit tests for artifact router runtime extraction record, path-safety contract, response shape contract, audit parity record, smoke test plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.66.0`.
- README now references the artifact router extraction endpoint.
- API runtime now registers artifact routes through `registerArtifactRoutes(app, { dataDir, audit })`.

## 1.65.0

### Added

- Added a docs router runtime extraction and route parity layer.
- Added `api-router/docs-router-runtime-extraction-record.json`.
- Added `api-router/docs-router-response-shape-contract.json`.
- Added `api-router/docs-router-smoke-test-plan.json`.
- Added `api-router/docs-router-auth-parity-record.json`.
- Added `api-router/docs-router-import-reduction-plan.json`.
- Added `api-router/docs-router-extraction-readiness-gate.json`.
- Added `api-router/docs-router-extraction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/docs-router-extraction`.
- Added runtime route module `services/api/src/routes/docsRouter.ts`.
- Extracted the active docs and CLI route registration from `services/api/src/index.ts` into `registerDocsRoutes(app)`.
- Preserved the existing docs route paths:
  - `GET /api/docs/openapi.json`
  - `GET /api/docs/postman.json`
  - `GET /api/docs/index`
  - `GET /api/docs/guides`
  - `GET /api/cli/commands`
- Added response-shape contract, smoke-test plan, auth parity record, and import cleanup plan for the docs router extraction.
- Extended the API endpoint contract with the docs router extraction endpoint.
- Extended the evidence package validator from 487 to 494 required artifacts.
- Added unit tests for docs router runtime extraction record, response-shape contract, smoke-test plan, auth parity record, import reduction plan, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.65.0`.
- README now references the docs router extraction endpoint.
- The API bootstrap now calls `registerDocsRoutes(app)` instead of defining docs routes inline.

## 1.64.0

### Added

- Added an API router modularization and route descriptor scaffold layer.
- Added `api-router/api-router-registry.json`.
- Added `api-router/route-handler-contract.json`.
- Added `api-router/api-middleware-boundary-plan.json`.
- Added `api-router/api-router-migration-sequence.json`.
- Added `api-router/api-route-smoke-assertion-catalog.json`.
- Added `api-router/api-auth-audit-parity-matrix.json`.
- Added `api-router/api-router-file-scaffold-index.json`.
- Added `api-router/api-route-extraction-status.json`.
- Added `api-router/api-router-modularization-readiness-gate.json`.
- Added `api-router/api-router-modularization-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/api-router-modularization`.
- Added compiled API route descriptor scaffold files:
  - `services/api/src/routes/types.ts`
  - `services/api/src/routes/jobs.ts`
  - `services/api/src/routes/artifacts.ts`
  - `services/api/src/routes/stewardship.ts`
  - `services/api/src/routes/release.ts`
  - `services/api/src/routes/connectors.ts`
  - `services/api/src/routes/ops.ts`
  - `services/api/src/routes/docs.ts`
  - `services/api/src/routes/index.ts`
- Added route handler contract, middleware boundary plan, migration sequence, smoke assertions, and auth/audit parity matrix.
- Extended the API endpoint contract with the API router modularization endpoint.
- Extended the evidence package validator from 477 to 487 required artifacts.
- Added unit tests for router registry, route handler contract, middleware boundary plan, migration sequence, smoke assertions, auth/audit parity matrix, file scaffold index, extraction status, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.64.0`.
- README now references the API router modularization endpoint.

## 1.63.0

### Added

- Added a refactoring execution and modularization scaffold layer.
- Added `refactoring/refactoring-execution-plan.json`.
- Added `refactoring/api-router-extraction-map.json`.
- Added `refactoring/pipeline-artifact-writer-registry.json`.
- Added `refactoring/domain-writer-migration-checklist.json`.
- Added `refactoring/dependency-direction-matrix.json`.
- Added `refactoring/refactoring-regression-suite-plan.json`.
- Added `refactoring/api-route-smoke-test-plan.json`.
- Added `refactoring/refactoring-decision-log-template.json`.
- Added `refactoring/refactoring-execution-readiness-gate.json`.
- Added `refactoring/refactoring-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/refactoring`.
- Added scaffold directories:
  - `services/api/src/routes/`
  - `packages/core/src/pipeline/writers/`
  - `apps/frontend/src/panels/`
  - `apps/frontend/src/hooks/`
- Added API router extraction map for splitting `services/api/src/index.ts`.
- Added pipeline artifact writer registry for splitting `packages/core/src/pipeline.ts`.
- Added dependency direction matrix, regression suite plan, API route smoke test plan, and refactoring decision log template.
- Extended the API endpoint contract with the refactoring endpoint.
- Extended the evidence package validator from 467 to 477 required artifacts.
- Added unit tests for refactoring execution plan, API router extraction map, pipeline artifact writer registry, migration checklist, dependency direction matrix, regression suite plan, route smoke test plan, decision log template, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.63.0`.
- README now references the refactoring endpoint.

## 1.62.0

### Added

- Added a codebase maintainability and refactoring governance layer.
- Added `maintainability/architecture-layer-index.json`.
- Added `maintainability/module-boundary-map.json`.
- Added `maintainability/source-file-size-report.json`.
- Added `maintainability/refactoring-backlog.json`.
- Added `maintainability/dead-code-review-plan.json`.
- Added `maintainability/test-coverage-roadmap.json`.
- Added `maintainability/naming-convention-guide.json`.
- Added `maintainability/code-ownership-matrix.json`.
- Added `maintainability/maintainability-risk-register.json`.
- Added `maintainability/maintainability-readiness-gate.json`.
- Added `maintainability/maintainability-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/maintainability`.
- Added architecture layer index for core pipeline, API, worker, frontend, and docs.
- Added module boundary map for pipeline, API, frontend, worker, and connectors.
- Added source file size report and prioritized refactoring backlog.
- Added dead-code review plan, test coverage roadmap, naming convention guide, code ownership matrix, and maintainability risk register.
- Added maintainability readiness gate for pilot maintenance claims.
- Extended the API endpoint contract with the maintainability endpoint.
- Extended the evidence package validator from 456 to 467 required artifacts.
- Added unit tests for architecture layer index, module boundary map, source file size report, refactoring backlog, dead-code review plan, test roadmap, naming guide, ownership matrix, risk register, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.62.0`.
- README now references the maintainability endpoint.

## 1.61.0

### Added

- Added a Zeebe runtime cutover and controlled pilot layer.
- Added `orchestration/zeebe-cutover-plan.json`.
- Added `orchestration/zeebe-runtime-operational-readiness.json`.
- Added `orchestration/zeebe-task-retry-boundary.json`.
- Added `orchestration/zeebe-worker-heartbeat-policy.json`.
- Added `orchestration/zeebe-variable-mapping-contract.json`.
- Added `orchestration/zeebe-local-parity-gate.json`.
- Added `orchestration/zeebe-incident-runbook.json`.
- Added `orchestration/zeebe-pilot-rollout-checklist.json`.
- Added `orchestration/zeebe-cutover-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/zeebe-cutover`.
- Added staged migration plan from contract mode to shadow dispatch, controlled Zeebe runtime, and pilot runtime.
- Added Zeebe runtime readiness gate for configuration, worker mode, local equivalence, package validity, auth, and audit.
- Added Zeebe task retry boundary, worker heartbeat policy, and variable mapping contract.
- Added local/Zeebe parity gate, incident runbook, and pilot rollout checklist.
- Extended the API endpoint contract with the Zeebe cutover endpoint.
- Extended the evidence package validator from 447 to 456 required artifacts.
- Added unit tests for Zeebe cutover plan, runtime operational readiness, retry boundary, heartbeat policy, variable mapping contract, parity gate, incident runbook, pilot rollout checklist, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.61.0`.
- README now references the Zeebe cutover endpoint.

## 1.60.0

### Added

- Added an integration health and end-to-end smoke harness layer.
- Added `integration/integration-endpoint-registry.json`.
- Added `integration/connector-health-probe-plan.json`.
- Added `integration/integration-smoke-test-matrix.json`.
- Added `integration/runtime-config-checklist.json`.
- Added `integration/end-to-end-pilot-scenario.json`.
- Added `integration/integration-failure-mode-register.json`.
- Added `integration/integration-acceptance-criteria.json`.
- Added `integration/integration-readiness-gate.json`.
- Added `integration/integration-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/integration-health`.
- Added endpoint registry for API, frontend, audit backend, object storage, CKAN, RDF store, Neo4j, Zeebe, and external validators.
- Added connector health probe plan for non-destructive integration checks.
- Added integration smoke-test matrix covering local runtime, pipeline validation, CKAN dry-run, RDF export, Neo4j import, object storage export, security gate, and public release bundle.
- Added controlled end-to-end pilot scenario and integration failure-mode register.
- Added integration acceptance criteria and readiness gate for controlled pilot deployments.
- Extended the API endpoint contract with the integration health endpoint.
- Extended the evidence package validator from 438 to 447 required artifacts.
- Added unit tests for integration endpoint registry, connector health probes, smoke-test matrix, runtime config checklist, pilot scenario, failure-mode register, acceptance criteria, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.60.0`.
- README now references the integration health endpoint.

## 1.59.0

### Added

- Added a frontend productization and guided UX readiness layer.
- Added `frontend/information-architecture.json`.
- Added `frontend/status-card-model.json`.
- Added `frontend/workflow-stepper.json`.
- Added `frontend/empty-state-catalog.json`.
- Added `frontend/error-state-catalog.json`.
- Added `frontend/accessibility-checklist.json`.
- Added `frontend/telemetry-plan.json`.
- Added `frontend/frontend-product-readiness-gate.json`.
- Added `frontend/frontend-product-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/frontend-readiness`.
- Added a frontend readiness panel to the React UI with status cards and workflow stepper.
- Added frontend information architecture for Work, Quality, Publication, Operations, and Reproducibility panels.
- Added user-facing empty-state and error-state catalogs.
- Added accessibility checklist and privacy-preserving telemetry plan.
- Extended the API endpoint contract with the frontend readiness endpoint.
- Extended the evidence package validator from 429 to 438 required artifacts.
- Added unit tests for frontend information architecture, status cards, workflow stepper, empty states, error states, accessibility checklist, telemetry plan, product readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.59.0`.
- README now references the frontend readiness endpoint.
- React frontend now loads and renders the frontend readiness artifact group for completed jobs.

## 1.58.0

### Added

- Added a production security hardening layer.
- Added `security/role-permission-matrix.json`.
- Added `security/endpoint-authorization-matrix.json`.
- Added `security/security-headers-policy.json`.
- Added `security/rate-limit-policy.json`.
- Added `security/secret-exposure-scan-plan.json`.
- Added `security/production-auth-configuration-guide.json`.
- Added `security/audit-trail-completeness-policy.json`.
- Added `security/security-hardening-readiness-gate.json`.
- Added `security/security-hardening-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/security-hardening`.
- Added production role model for viewer, data-steward, reviewer, publisher, and admin.
- Added endpoint-level authorization matrix for high-risk write operations and connector publishing.
- Added security headers policy, rate-limit policy, secret scan plan, and production authentication configuration guide.
- Added audit trail completeness policy for state-changing endpoints.
- Added security hardening readiness gate.
- Extended the API endpoint contract with the security hardening endpoint.
- Extended the evidence package validator from 420 to 429 required artifacts.
- Added unit tests for role matrix, endpoint authorization matrix, security headers policy, rate-limit policy, secret scan plan, auth configuration guide, audit trail policy, security readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.58.0`.
- README now references the security hardening endpoint.

## 1.57.0

### Added

- Added a software supply-chain audit and SBOM layer.
- Added `supply-chain/dependency-inventory.json`.
- Added `supply-chain/sbom-spdx.json`.
- Added `supply-chain/license-compliance-report.json`.
- Added `supply-chain/vulnerability-audit-plan.json`.
- Added `supply-chain/package-lock-integrity-summary.json`.
- Added `supply-chain/build-provenance-attestation.json`.
- Added `supply-chain/dependency-risk-register.json`.
- Added `supply-chain/supply-chain-readiness-gate.json`.
- Added `supply-chain/supply-chain-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/supply-chain`.
- Added dependency inventory derived from `package.json` and `package-lock.json`.
- Added SPDX-style software bill of materials.
- Added license compliance report and dependency risk register.
- Added package-lock integrity summary and local build provenance attestation.
- Added vulnerability audit plan for release and CI workflows.
- Extended the API endpoint contract with the supply-chain endpoint.
- Extended the evidence package validator from 411 to 420 required artifacts.
- Added unit tests for dependency inventory, SPDX SBOM, license compliance report, package-lock integrity summary, vulnerability audit plan, dependency risk register, build provenance attestation, supply-chain readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.57.0`.
- README now references the supply-chain endpoint.

## 1.56.0

### Added

- Added a research repository deposit and DOI metadata layer.
- Added `deposit/research-repository-deposit-plan.json`.
- Added `deposit/zenodo-metadata.json`.
- Added `deposit/codemeta.json`.
- Added `deposit/github-release-draft.md`.
- Added `deposit/software-availability-statement.md`.
- Added `deposit/data-availability-statement.md`.
- Added `deposit/open-science-compliance-checklist.json`.
- Added `deposit/release-artifact-inventory.json`.
- Added `deposit/deposit-readiness-gate.json`.
- Added `deposit/deposit-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/deposit`.
- Added Zenodo metadata draft and CodeMeta metadata draft for DOI-backed reuse.
- Added GitHub release-note draft and availability statements for dissertation and publication workflows.
- Added open-science compliance checklist and release artifact inventory.
- Added repository deposit readiness gate.
- Extended the API endpoint contract with the deposit endpoint.
- Extended the evidence package validator from 401 to 411 required artifacts.
- Added unit tests for repository deposit plan, Zenodo metadata, CodeMeta metadata, release draft, availability statements, open-science checklist, artifact inventory, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.56.0`.
- README now references the deposit endpoint.

## 1.55.0

### Added

- Added a public release bundle layer.
- Added `public-release/dataset.csv`.
- Added `public-release/dcat.ttl`.
- Added `public-release/dcat-ap-de.ttl`.
- Added `public-release/datapackage.json`.
- Added `public-release/README.md`.
- Added `public-release/LICENSE.txt`.
- Added `release/public-release.zip`.
- Added `release/public-release-bundle-manifest.json`.
- Added `release/public-release-file-index.json`.
- Added `release/public-release-license-note.json`.
- Added `release/public-release-reuse-guide.json`.
- Added `release/public-release-citation-note.json`.
- Added `release/public-release-readiness-gate.json`.
- Added `release/public-release-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/public-release`.
- Added a zipped public release bundle with dataset, DCAT metadata, DCAT-AP.de metadata, datapackage descriptor, README, and license note.
- Added public release readiness gate requiring selected release candidate, privacy compatibility, publication package readiness, and explicit license.
- Extended the API endpoint contract with the public release endpoint.
- Extended the evidence package validator from 387 to 401 required artifacts.
- Added unit tests for public release bundle manifest, README, license note, file index, reuse guide, citation note, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.55.0`.
- README now references the public release endpoint.

## 1.54.0

### Added

- Added a privacy-aware release candidate routing layer.
- Added `release-candidate/dataset_for_publication.csv`.
- Added `release/release-candidate-dataset-selector.json`.
- Added `release/release-candidate-manifest.json`.
- Added `release/release-artifact-routing-plan.json`.
- Added `release/release-download-index.json`.
- Added `release/connector-dataset-routing-policy.json`.
- Added `release/publication-package-readiness-gate.json`.
- Added `release/release-candidate-provenance.json`.
- Added `release/release-candidate-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/release-candidate`.
- Added automatic selection between improved and redacted dataset artifacts for publication workflows.
- Added `release-candidate/dataset_for_publication.csv` as the stable dataset artifact that connectors and external downloads can reference.
- Added connector dataset routing policy that blocks non-dry-run connector publication when privacy review is still required.
- Added release candidate provenance linking improved data, redacted data, privacy gate, and redaction workflow state.
- Extended the API endpoint contract with the release candidate endpoint.
- Extended the evidence package validator from 378 to 387 required artifacts.
- Added unit tests for release candidate selection, manifest, routing plan, connector policy, download index, readiness gate, provenance, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.54.0`.
- README now references the release candidate endpoint.

## 1.53.0

### Added

- Added a redaction workflow and release-safe dataset layer.
- Added `redacted/dataset_redacted.csv`.
- Added `redaction/redaction-rule-catalog.json`.
- Added `redaction/redaction-execution-plan.json`.
- Added `redaction/redacted-dataset-preview.json`.
- Added `redaction/redaction-impact-summary.json`.
- Added `redaction/release-safe-column-set.json`.
- Added `redaction/anonymization-policy.json`.
- Added `redaction/redaction-workflow-state.json`.
- Added `redaction/redaction-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/redaction`.
- Added technically redacted CSV generation derived from the improved dataset and privacy gate artifacts.
- Added redaction strategies for removing direct identifiers, masking generic identifiers, coarsening dates, and generalizing postal codes.
- Added redaction preview and affected-cell impact summary.
- Added release-safe column set and anonymization policy with explicit limitation that technical redaction is not legal anonymization.
- Extended the API endpoint contract with redaction endpoint.
- Extended the evidence package validator from 369 to 378 required artifacts.
- Added unit tests for redaction rule catalog, execution plan, redacted records, redacted preview, impact summary, release-safe column set, anonymization policy, workflow state, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.53.0`.
- README now references the redaction endpoint.

## 1.52.0

### Added

- Added an advanced privacy screening and publication gate layer.
- Added `privacy/personal-data-pattern-report.json`.
- Added `privacy/quasi-identifier-risk-score.json`.
- Added `privacy/sensitive-column-evidence.json`.
- Added `privacy/publication-privacy-gate.json`.
- Added `privacy/privacy-review-workflow.json`.
- Added `privacy/redaction-decision-template.json`.
- Added `privacy/data-protection-impact-note.json`.
- Added `privacy/privacy-audit-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/privacy`.
- Added value-pattern screening for email addresses, phone-like values, IBAN-like values, postal codes, dates, and license-plate-like values.
- Added uniqueness-based quasi-identifier scoring.
- Added publication privacy gate with `passed`, `review-required`, and `blocked` states.
- Added privacy review workflow and redaction decision template.
- Extended the API endpoint contract with privacy screening endpoint.
- Extended the evidence package validator from 361 to 369 required artifacts.
- Added unit tests for personal-data pattern report, quasi-identifier risk score, sensitive-column evidence, publication privacy gate, privacy review workflow, redaction decision template, data-protection impact note, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.52.0`.
- README now references privacy screening endpoint.

## 1.51.0

### Added

- Added a researcher CLI and command reproducibility layer.
- Added `cli/cli-command-catalog.json`.
- Added `cli/researcher-command-cookbook.json`.
- Added `cli/automation-script-index.json`.
- Added `cli/environment-diagnostics-plan.json`.
- Added `cli/package-validation-command-contract.json`.
- Added `cli/batch-evaluation-command-contract.json`.
- Added `cli/cli-output-schema.json`.
- Added `cli/command-readiness-gate.json`.
- Added `cli/cli-api-contract.json`.
- Added CLI diagnostic command `packages/core/src/doctor.ts`.
- Added root npm script `npm run doctor`.
- Added root npm script `npm run cli:catalog`.
- Added core npm script `npm run doctor`.
- Added API endpoint `GET /api/cli/commands`.
- Extended the API endpoint contract with CLI command documentation endpoint.
- Extended the evidence package validator from 352 to 361 required artifacts.
- Added unit tests for CLI command catalog, researcher cookbook, automation script index, diagnostics plan, package validation command contract, batch evaluation command contract, output schema, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.51.0`.
- README developer quickstart now includes `npm run doctor` and references CLI command documentation.

## 1.50.0

### Added

- Added a developer documentation and onboarding layer.
- Added `docs/developer-onboarding-guide.json`.
- Added `docs/local-demo-runbook.json`.
- Added `docs/evidence-package-guide.json`.
- Added `docs/architecture-decision-record-index.json`.
- Added `docs/dissertation-integration-guide.json`.
- Added `docs/troubleshooting-knowledge-base.json`.
- Added `docs/documentation-site-map.json`.
- Added `docs/documentation-readiness-gate.json`.
- Added `docs/developer-documentation-api-contract.json`.
- Added API endpoint `GET /api/docs/guides`.
- Added repository guide files:
  - `docs/guides/getting-started.md`
  - `docs/guides/evidence-package.md`
  - `docs/guides/api-quickstart.md`
  - `docs/guides/dissertation-evaluation.md`
  - `docs/guides/troubleshooting.md`
- Added architecture decision record index for key SODPUB design decisions.
- Added dissertation integration guide mapping artifacts to dissertation contributions.
- Added troubleshooting knowledge base for common validation, refresh, freeze, evaluation, and OpenAPI failures.
- Extended the API endpoint contract with developer guide endpoint.
- Extended the evidence package validator from 343 to 352 required artifacts.
- Added unit tests for developer onboarding, local demo runbook, evidence guide, ADR index, dissertation integration guide, troubleshooting KB, documentation site map, readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.50.0`.
- README now includes the current version and developer quickstart.

## 1.49.0

### Added

- Added an OpenAPI documentation and API client readiness layer.
- Added `api/openapi.json`.
- Added `api/openapi-endpoint-index.json`.
- Added `api/api-client-generation-plan.json`.
- Added `api/api-documentation-portal-spec.json`.
- Added `api/api-example-requests.json`.
- Added `api/postman-collection.json`.
- Added `api/api-docs-readiness-gate.json`.
- Added `api/openapi-api-contract.json`.
- Added API endpoint `GET /api/docs/openapi.json`.
- Added API endpoint `GET /api/docs/postman.json`.
- Added API endpoint `GET /api/docs/index`.
- Added generated OpenAPI 3.1 specification from the canonical API endpoint contract.
- Added Postman collection generation from the canonical API endpoint contract.
- Added TypeScript and Python API client generation plan.
- Added API example request catalog for upload, review, download, validation, and evaluation dashboard workflows.
- Extended the API endpoint contract with documentation endpoints.
- Extended the evidence package validator from 335 to 343 required artifacts.
- Added unit tests for OpenAPI spec, endpoint index, client-generation plan, documentation portal spec, example requests, Postman collection, docs readiness gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.49.0`.

## 1.48.0

### Added

- Added a CI and release automation layer.
- Added `ci/github-ci-workflow-spec.json`.
- Added `ci/github-release-workflow-spec.json`.
- Added `ci/branch-protection-policy.json`.
- Added `ci/dependency-update-policy.json`.
- Added `ci/reproducible-build-attestation-plan.json`.
- Added `ci/container-build-matrix.json`.
- Added `ci/ci-quality-gate-status.json`.
- Added `ci/release-tagging-policy.json`.
- Added `ci/ci-release-api-contract.json`.
- Added GitHub Actions workflow `.github/workflows/ci.yml`.
- Added GitHub Actions workflow `.github/workflows/release.yml`.
- Added API endpoint `GET /api/ci/release-readiness`.
- Added CI quality gate definition for build, tests, demo validation, evidence artifact count, verified checksums, and security review state.
- Added branch protection, dependency update, release tagging, reproducible build attestation, and container build policies.
- Extended the API endpoint contract with CI release readiness endpoint.
- Extended the evidence package validator from 326 to 335 required artifacts.
- Added unit tests for CI workflow spec, release workflow spec, branch protection policy, dependency policy, reproducible build attestation plan, container matrix, CI quality gate, tagging policy, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.48.0`.

## 1.47.0

### Added

- Added a production operations readiness layer.
- Added `ops/production-readiness-checklist.json`.
- Added `ops/service-health-contract.json`.
- Added `ops/docker-compose-service-matrix.json`.
- Added `ops/observability-metric-catalog.json`.
- Added `ops/smoke-test-plan.json`.
- Added `ops/backup-restore-drill-plan.json`.
- Added `ops/incident-response-runbook.json`.
- Added `ops/deployment-readiness-gate.json`.
- Added `ops/ops-api-contract.json`.
- Added API endpoint `GET /api/ops/readiness`.
- Added production readiness gate based on audit, authentication, connector state, and external validator configuration.
- Added operational metrics catalog, smoke-test plan, backup/restore drill plan, and incident response runbook.
- Extended the API endpoint contract with the operational readiness endpoint.
- Extended the evidence package validator from 317 to 326 required artifacts.
- Added unit tests for readiness checklist, health contract, Docker Compose service matrix, observability catalog, smoke tests, backup/restore drill, incident runbook, readiness gate, and ops API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.47.0`.

## 1.46.0

### Added

- Added an evaluation dashboard and export layer.
- Added `evaluation/evaluation-dashboard-spec.json`.
- Added `evaluation/evaluation-metric-catalog.json`.
- Added `evaluation/evaluation-csv-export-schema.json`.
- Added `evaluation/evaluation-participant-task-protocol.json`.
- Added `evaluation/evaluation-data-management-plan.json`.
- Added `evaluation/evaluation-analysis-notebook-plan.json`.
- Added `evaluation/evaluation-export-api-contract.json`.
- Added API endpoint `GET /api/evaluation/dashboard`.
- Added API endpoint `GET /api/evaluation/export/aggregation.json`.
- Added API endpoint `GET /api/evaluation/export/runs.csv`.
- Extended evaluation aggregation to also write `data/evaluation/dissertation-evaluation-runs.csv`.
- Added CSV serialization for dissertation evaluation run records.
- Extended the API endpoint contract with evaluation dashboard and export endpoints.
- Extended the evidence package validator from 310 to 317 required artifacts.
- Added unit tests for dashboard spec, metric catalog, CSV schema, CSV serialization, task protocol, data management plan, analysis notebook plan, and export API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.46.0`.

## 1.45.0

### Added

- Added an interactive steward editing layer.
- Added `stewardship/steward-interactive-edit-plan.json`.
- Added `stewardship/steward-form-default-values.json`.
- Added `stewardship/steward-form-submission-contract.json`.
- Added `stewardship/steward-edit-impact-preview.json`.
- Added `stewardship/steward-inline-validation-report.json`.
- Added `stewardship/steward-interactive-ui-state.json`.
- Added `stewardship/steward-interactive-api-contract.json`.
- Extended `GET /api/jobs/:jobId/steward-workbench` with interactive editing artifacts.
- Added API-side refresh of steward workbench state after data dictionary and publication metadata updates.
- Added frontend forms for publication metadata editing.
- Added frontend forms for data dictionary entry editing.
- Added inline actor and rationale requirements before steward form submissions.
- Extended the evidence package validator from 303 to 310 required artifacts.
- Added unit tests for interactive edit plan, form defaults, submission contract, impact preview, inline validation report, UI state, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.45.0`.

## 1.44.0

### Added

- Added a steward workbench and edit-form schema layer.
- Added `stewardship/steward-workbench-state.json`.
- Added `stewardship/dictionary-edit-form-schema.json`.
- Added `stewardship/publication-metadata-edit-form-schema.json`.
- Added `stewardship/steward-edit-validation-rules.json`.
- Added `stewardship/steward-edit-session-template.json`.
- Added `stewardship/steward-workbench-readiness.json`.
- Added `stewardship/steward-workbench-api-contract.json`.
- Added `stewardship/steward-workbench-audit-template.json`.
- Added API endpoint `GET /api/jobs/:jobId/steward-workbench`.
- Added frontend steward workbench panel.
- Added unified dictionary and publication metadata curation state.
- Added audit event `steward_workbench.opened`.
- Extended the API endpoint contract with steward workbench endpoint.
- Extended the evidence package validator from 295 to 303 required artifacts.
- Added unit tests for workbench state, dictionary form schema, publication metadata form schema, validation rules, session template, readiness, API contract, and audit template.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.44.0`.

## 1.43.0

### Added

- Added an operator action history tracking layer.
- Added `operator-console/operator-action-history-schema.json`.
- Added `operator-console/operator-action-outcome-summary.json`.
- Added `operator-console/operator-action-result-index.json`.
- Added `operator-console/operator-action-lifecycle-policy.json`.
- Added `operator-console/operator-action-replay-plan.json`.
- Added `operator-console/operator-action-history-api-contract.json`.
- Added `operator-console/operator-action-replay-report.json`.
- Extended `GET /api/jobs/:jobId/operator-actions` with history schema, outcome summary, result index, lifecycle policy, replay plan, and replay report.
- Added API-side operator action history writes for package refresh, runtime equivalence comparison, validator execution, metadata materialization, RDF store export, CKAN publication, Neo4j smoke tests, and release freeze.
- Added result summaries and per-action result index updates when operator actions are recorded.
- Extended the evidence package validator from 288 to 295 required artifacts.
- Added unit tests for action history schema, append behavior, outcome summary, result index, lifecycle policy, replay plan, replay placeholder, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.43.0`.

## 1.42.0

### Added

- Added an operator action command palette layer.
- Added `operator-console/operator-action-execution-policy.json`.
- Added `operator-console/quick-action-registry.json`.
- Added `operator-console/operator-action-safety-matrix.json`.
- Added `operator-console/operator-command-palette.json`.
- Added `operator-console/operator-action-history.json`.
- Added `operator-console/operator-action-audit-template.json`.
- Added `operator-console/operator-action-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/operator-actions`.
- Added frontend operator command palette for endpoint-backed quick actions.
- Added recommended-action grouping for package refresh, runtime equivalence, validators, metadata materialization, RDF store dry-run, CKAN dry-run, Neo4j smoke test, and release freeze.
- Added safety matrix describing external side effects, evidence mutation, refresh requirements, and risk level.
- Extended the API endpoint contract with operator action registry endpoint.
- Extended the evidence package validator from 281 to 288 required artifacts.
- Added unit tests for operator action policy, quick action registry, safety matrix, command palette, action history, audit template, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.42.0`.

## 1.41.0

### Added

- Added a guided workflow and frontend action-center layer.
- Added `operator-console/guided-workflow-state.json`.
- Added `operator-console/action-center-summary.json`.
- Added `operator-console/job-progress-checklist.json`.
- Added `operator-console/frontend-panel-registry.json`.
- Added `operator-console/user-journey-map.json`.
- Added `operator-console/ux-readiness-gate.json`.
- Added `operator-console/guided-action-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/action-center`.
- Added frontend guided action center panel for completed jobs.
- Added UX readiness gate and persona-oriented user journey map.
- Extended the API endpoint contract with action-center endpoint.
- Extended the evidence package validator from 274 to 281 required artifacts.
- Added unit tests for guided workflow state, action center summary, job progress checklist, frontend panel registry, user journey map, UX readiness gate, and guided action API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.41.0`.

## 1.40.0

### Added

- Added a dissertation evaluation runner and aggregation layer.
- Added `evaluation/dissertation-study-protocol.json`.
- Added `evaluation/evaluation-run-record-schema.json`.
- Added `evaluation/condition-comparison-template.json`.
- Added `evaluation/batch-evaluation-aggregation-plan.json`.
- Added `evaluation/descriptive-statistics-template.json`.
- Added `evaluation/validity-threat-register.json`.
- Added `evaluation/dissertation-evaluation-api-contract.json`.
- Added API endpoint `GET /api/evaluation/dissertation`.
- Added API endpoint `POST /api/evaluation/aggregate`.
- Added completed-job aggregation into dissertation evaluation run records.
- Added descriptive aggregation by condition and overall study metrics.
- Added validity-threat register for empirical evaluation reporting.
- Added audit event `evaluation.aggregated`.
- Extended the API endpoint contract with dissertation evaluation endpoints.
- Extended the evidence package validator from 267 to 274 required artifacts.
- Added unit tests for dissertation study protocol, run-record schema, condition comparison template, aggregation plan, descriptive statistics template, validity threat register, API contract, and evaluation aggregation.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.40.0`.

## 1.39.0

### Added

- Added a runtime equivalence harness and signature comparison layer.
- Added `testing/runtime-equivalence-harness.json`.
- Added `testing/runtime-equivalence-signature-local.json`.
- Added `testing/runtime-equivalence-signature-zeebe-dispatch.json`.
- Added `testing/runtime-equivalence-comparison-result.json`.
- Added `testing/runtime-equivalence-difference-policy.json`.
- Added `testing/runtime-equivalence-execution-plan.json`.
- Added `testing/runtime-equivalence-harness-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/runtime-equivalence/harness`.
- Added API endpoint `POST /api/jobs/:jobId/runtime-equivalence/compare`.
- Added normalized runtime signatures for local API and Zeebe dispatch execution.
- Added strict comparison dimensions for improved CSV checksum, artifact coverage, quality score, validation violations, and accepted suggestions.
- Added warning-level comparison dimensions for validation issue count and normalized run-log states.
- Added audit event `runtime_equivalence.compared`.
- Added stale-package marking after recomputing runtime equivalence comparison.
- Extended the API endpoint contract with runtime equivalence harness endpoints.
- Extended the evidence package validator from 260 to 267 required artifacts.
- Added unit tests for runtime equivalence harness, signatures, comparison result, difference policy, execution plan, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.39.0`.

## 1.38.0

### Added

- Added a guarded Zeebe worker subscription runtime layer.
- Added `orchestration/zeebe-worker-subscription-runtime.json`.
- Added `orchestration/zeebe-worker-handler-status.json`.
- Added `orchestration/zeebe-job-completion-contract.json`.
- Added `orchestration/zeebe-runtime-equivalence-checkpoint.json`.
- Added `orchestration/zeebe-runtime-risk-register.json`.
- Added `orchestration/zeebe-runtime-api-contract.json`.
- Extended the worker service with guarded `SODPUB_WORKER_MODE=zeebe` subscriptions.
- Added defensive Zeebe client loading through `@camunda8/sdk`.
- Added dispatch-based Zeebe task handlers for all SODPUB task types.
- Added task completion and failure envelope behavior for Zeebe jobs.
- Extended the evidence package validator from 254 to 260 required artifacts.
- Added unit tests for Zeebe subscription runtime, handler status, job completion contract, equivalence checkpoint, runtime risk register, and runtime API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.38.0`.
- Worker contract mode now prints Zeebe runtime readiness, risk, handler, and entrypoint information.

## 1.37.0

### Added

- Added an external validator execution and normalization layer.
- Added `validation/external-validator-execution-profile.json`.
- Added `validation/external-validator-command-availability.json`.
- Added `validation/external-validator-normalized-issues.json`.
- Added `validation/external-validator-execution-summary.json`.
- Added `validation/external-validator-ci-recipe.json`.
- Added `validation/external-validator-execution-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/validators`.
- Extended API endpoint `POST /api/jobs/:jobId/validators/run` to write command availability, normalized issues, and execution summary.
- Added command availability checks before real validator execution.
- Added normalization of failed validator outputs into SODPUB issue records.
- Extended the API endpoint contract with validator status endpoint.
- Extended the evidence package validator from 248 to 254 required artifacts.
- Added unit tests for execution profile, command availability, normalized issues, execution summary, CI recipe, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.37.0`.
- External validator result artifacts now use schema version `sodpub-external-validator-results-1.37.0` after API execution.

## 1.36.0

### Added

- Added an executable Neo4j graph import and smoke-test layer.
- Added `graph/neo4j-graph-model.json`.
- Added `graph/neo4j-import-plan.json`.
- Added `graph/neo4j-readiness.json`.
- Added `graph/neo4j-smoke-query-suite.json`.
- Added `graph/neo4j-import-result.json`.
- Added `graph/neo4j-api-contract.json`.
- Added `graph/neo4j-constraints.cypher`.
- Added `graph/neo4j-import.cypher`.
- Added `graph/neo4j-smoke-queries.cypher`.
- Added API endpoint `GET /api/jobs/:jobId/neo4j`.
- Extended API endpoint `POST /api/jobs/:jobId/neo4j/import` to write import results and audit events.
- Added API endpoint `POST /api/jobs/:jobId/neo4j/smoke`.
- Added Neo4j configured status to `/health`.
- Added audit events `neo4j.import.executed` and `neo4j.smoke.executed`.
- Added stale-package marking after Neo4j import and smoke-test result writes.
- Extended the API endpoint contract with Neo4j graph endpoints.
- Extended the evidence package validator from 239 to 248 required artifacts.
- Added unit tests for Neo4j graph model, constraints, import Cypher, import plan, readiness, smoke queries, placeholder result, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.36.0`.

## 1.35.0

### Added

- Added a release freeze and immutable archival snapshot layer.
- Added `release-freeze/release-freeze-policy.json`.
- Added `release-freeze/release-freeze-readiness.json`.
- Added `release-freeze/immutable-release-snapshot.json`.
- Added `release-freeze/release-freeze-checklist.json`.
- Added `release-freeze/archive-publication-gate.json`.
- Added `release-freeze/release-freeze-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/release-freeze`.
- Added API endpoint `POST /api/jobs/:jobId/release-freeze/run`.
- Added API-side release freeze gate that checks package freshness, integrity validation, final publication decision, metadata synchronization, publication metadata approval, and data dictionary approval.
- Added audit event `release.frozen`.
- Extended the API endpoint contract with release freeze endpoints.
- Extended the evidence package validator from 233 to 239 required artifacts.
- Added unit tests for release freeze policy, readiness, immutable release snapshot, checklist, archive publication gate, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.35.0`.

## 1.34.0

### Added

- Added a package refresh and mutable evidence integrity layer.
- Added `package-refresh/package-refresh-policy.json`.
- Added `package-refresh/package-refresh-status.json`.
- Added `package-refresh/package-refresh-api-contract.json`.
- Added `package-refresh/repackaging-plan.json`.
- Added `package-refresh/post-completion-mutation-registry.json`.
- Added `package-refresh/package-integrity-validation-state.json`.
- Added API endpoint `GET /api/jobs/:jobId/package-refresh`.
- Added API endpoint `POST /api/jobs/:jobId/package-refresh/run`.
- Added API-side package refresh that regenerates checksums, rebuilds `sodpub-output.zip`, and validates the refreshed package.
- Added stale-package marking after mutable API operations such as signoffs, data dictionary updates, publication metadata updates, metadata materialization, and external validator execution.
- Added audit event `package.refreshed`.
- Extended the API endpoint contract with package refresh endpoints.
- Extended the evidence package validator from 227 to 233 required artifacts.
- Added unit tests for package refresh policy, status, API contract, repackaging plan, mutation registry, integrity validation state, and refresh report.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.34.0`.

## 1.33.0

### Added

- Added a metadata materialization and synchronization layer.
- Added `metadata-stewardship/metadata-materialization-plan.json`.
- Added `metadata-stewardship/metadata-materialization-readiness.json`.
- Added `metadata-stewardship/metadata-materialization-report.json`.
- Added `metadata-stewardship/metadata-sync-status.json`.
- Added `metadata-stewardship/metadata-materialization-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/metadata-materialization`.
- Added API endpoint `POST /api/jobs/:jobId/metadata-materialization/run`.
- Added API-side materialization of `metadata/dcat.ttl` and `metadata/dcat-ap-de.ttl` from steward-reviewed publication metadata.
- Added audit event `metadata.materialized`.
- Added frontend metadata materialization panel.
- Extended the API endpoint contract with metadata materialization endpoints.
- Extended the evidence package validator from 222 to 227 required artifacts.
- Added unit tests for materialized DCAT, materialized DCAT-AP.de-oriented metadata, materialization readiness, report, sync status, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.33.0`.

## 1.32.0

### Added

- Added a publication metadata stewardship and update layer.
- Added `metadata-stewardship/publication-metadata-draft.json`.
- Added `metadata-stewardship/metadata-stewardship-plan.json`.
- Added `metadata-stewardship/dcat-field-editor-schema.json`.
- Added `metadata-stewardship/metadata-completeness-report.json`.
- Added `metadata-stewardship/metadata-approval-state.json`.
- Added `metadata-stewardship/metadata-change-template.json`.
- Added `metadata-stewardship/metadata-change-log.json`.
- Added `metadata-stewardship/metadata-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/publication-metadata`.
- Added API endpoint `POST /api/jobs/:jobId/publication-metadata/update`.
- Added API-side publication metadata updates with recomputed completeness report and approval state.
- Added audit event `publication_metadata.updated`.
- Added frontend publication metadata stewardship panel.
- Extended the API endpoint contract with publication metadata endpoints.
- Extended the evidence package validator from 214 to 222 required artifacts.
- Added unit tests for publication metadata draft, stewardship plan, DCAT field editor schema, completeness report, approval state, change template, API contract, and change log.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.32.0`.

## 1.31.0

### Added

- Added a data dictionary stewardship and update layer.
- Added `dictionary/data-dictionary-stewardship-plan.json`.
- Added `dictionary/controlled-vocabulary-hint-index.json`.
- Added `dictionary/data-dictionary-completeness-report.json`.
- Added `dictionary/data-dictionary-approval-state.json`.
- Added `dictionary/data-dictionary-change-template.json`.
- Added `dictionary/data-dictionary-api-contract.json`.
- Added `dictionary/data-dictionary-change-log.json`.
- Added API endpoint `GET /api/jobs/:jobId/data-dictionary`.
- Added API endpoint `POST /api/jobs/:jobId/data-dictionary/update`.
- Added API-side dictionary entry updates with recomputed completeness report and approval state.
- Added audit event `data_dictionary.entry.updated`.
- Added frontend data dictionary stewardship panel.
- Extended the API endpoint contract with data dictionary endpoints.
- Extended the evidence package validator from 207 to 214 required artifacts.
- Added unit tests for stewardship plan, controlled vocabulary hints, completeness report, approval state, change template, API contract, and change log.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.31.0`.

## 1.30.0

### Added

- Added a data preview and data dictionary layer.
- Added `preview/data-preview-sample.json`.
- Added `preview/column-profile-index.json`.
- Added `preview/transformation-preview.json`.
- Added `preview/data-dictionary-draft.json`.
- Added `preview/column-issue-index.json`.
- Added `preview/preview-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/preview`.
- Added frontend data preview panel for completed jobs.
- Extended the API endpoint contract with the preview endpoint.
- Extended the evidence package validator from 201 to 207 required artifacts.
- Added unit tests for data preview sample, column profile index, transformation preview, data dictionary draft, column issue index, and preview API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.30.0`.

## 1.29.0

### Added

- Added an artifact access and download layer.
- Added `artifact-access/artifact-access-policy.json`.
- Added `artifact-access/artifact-download-index.json`.
- Added `artifact-access/safe-artifact-path-policy.json`.
- Added `artifact-access/artifact-bundle-catalog.json`.
- Added `artifact-access/artifact-citation-index.json`.
- Added `artifact-access/artifact-access-api-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/artifacts/access`.
- Added API endpoint `GET /api/jobs/:jobId/artifacts/file?path=<relativePath>`.
- Added API endpoint `GET /api/jobs/:jobId/artifacts/download/:downloadId`.
- Added safe artifact path resolution for API-side downloads.
- Added audit event `artifact.downloaded`.
- Extended the API endpoint contract with artifact access endpoints.
- Extended the evidence package validator from 195 to 201 required artifacts.
- Added unit tests for artifact access policy, download index, safe path policy, bundle catalog, citation index, and API contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.29.0`.

## 1.28.0

### Added

- Added a runtime equivalence and regression testing layer.
- Added `testing/runtime-equivalence-test-suite.json`.
- Added `testing/runtime-equivalence-comparison-template.json`.
- Added `testing/deterministic-fixture-index.json`.
- Added `testing/regression-test-matrix.json`.
- Added `testing/ci-quality-gate.json`.
- Added `testing/release-regression-checklist.json`.
- Added API endpoint `GET /api/jobs/:jobId/runtime-equivalence`.
- Extended the worker service contract mode with runtime equivalence comparison template, regression test matrix, and release regression checklist.
- Extended the API endpoint contract with the runtime-equivalence endpoint.
- Extended the evidence package validator from 189 to 195 required artifacts.
- Added unit tests for runtime equivalence test suite, comparison template, deterministic fixture index, regression matrix, CI quality gate, and release regression checklist.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.28.0`.

## 1.27.0

### Added

- Added a worker dispatcher and task-envelope simulation layer.
- Added `orchestration/worker-dispatcher-contract.json`.
- Added `orchestration/worker-dispatch-simulation-result.json`.
- Added `orchestration/worker-variable-validation-schema.json`.
- Added `orchestration/worker-task-output-envelope-schema.json`.
- Added `orchestration/worker-dispatch-audit-template.json`.
- Added API endpoint `GET /api/jobs/:jobId/worker-dispatcher`.
- Extended the worker service contract mode with dispatcher contract, dispatch simulation result, and variable validation schema.
- Extended the API endpoint contract with the worker-dispatcher endpoint.
- Extended the evidence package validator from 184 to 189 required artifacts.
- Added unit tests for worker variable validation, dispatch simulation, dispatcher contract, output envelope schema, and dispatch audit template.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.27.0`.

## 1.26.0

### Added

- Added a worker handler scaffold and contract-dispatch layer.
- Added `orchestration/worker-handler-registry.json`.
- Added `orchestration/worker-handler-implementation-plan.json`.
- Added `orchestration/worker-task-simulation-plan.json`.
- Added `orchestration/worker-evidence-write-contract.json`.
- Added `orchestration/worker-runtime-acceptance-criteria.json`.
- Added API endpoint `GET /api/jobs/:jobId/worker-handlers`.
- Extended the worker service contract mode with handler registry, task simulation plan, and runtime acceptance criteria.
- Extended the API endpoint contract with the worker-handlers endpoint.
- Extended the evidence package validator from 179 to 184 required artifacts.
- Added unit tests for worker handler registry, handler implementation plan, task simulation plan, evidence write contract, and runtime acceptance criteria.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.26.0`.

## 1.25.0

### Added

- Added a worker runtime and Zeebe subscription planning layer.
- Added `orchestration/worker-task-io-schema.json`.
- Added `orchestration/zeebe-subscription-plan.json`.
- Added `orchestration/worker-error-handling-policy.json`.
- Added `orchestration/worker-dead-letter-queue-template.json`.
- Added `orchestration/worker-replay-plan.json`.
- Added API endpoint `GET /api/jobs/:jobId/worker-runtime`.
- Extended the worker service contract mode with task IO schema, Zeebe subscription plan, and worker error policy.
- Extended the API endpoint contract with the worker-runtime endpoint.
- Extended the evidence package validator from 174 to 179 required artifacts.
- Added unit tests for worker task IO schema, Zeebe subscription plan, worker error handling policy, dead-letter queue template, and worker replay plan.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.25.0`.

## 1.24.0

### Added

- Added a signoff execution and final publication decision layer.
- Added `approval/signoff-ledger.json`.
- Added `approval/signoff-api-contract.json`.
- Added `approval/approval-audit-policy.json`.
- Added `approval/signoff-validation-report.json`.
- Added `approval/final-publication-decision.json`.
- Added API endpoint `GET /api/jobs/:jobId/approval/signoffs`.
- Added API endpoint `POST /api/jobs/:jobId/approval/signoff`.
- Added API-side signoff ledger mutation with refreshed signoff validation and final publication decision.
- Added audit events for recorded signoffs and updated final publication decisions.
- Extended the API endpoint contract with signoff endpoints.
- Extended the evidence package validator from 169 to 174 required artifacts.
- Added unit tests for signoff ledger, API contract, audit policy, signoff validation, and final publication decision.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.24.0`.

## 1.23.0

### Added

- Added an approval workflow and signoff layer.
- Added `approval/role-permission-matrix.json`.
- Added `approval/approval-workflow-state.json`.
- Added `approval/publication-approval-record.json`.
- Added `approval/exception-request-template.json`.
- Added `approval/signoff-checklist.json`.
- Added API endpoint `GET /api/jobs/:jobId/approval`.
- Added frontend approval workflow panel for completed jobs.
- Extended the API endpoint contract with the approval endpoint.
- Extended the evidence package validator from 164 to 169 required artifacts.
- Added unit tests for role permissions, approval workflow state, publication approval record, exception request template, and signoff checklist.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.23.0`.

## 1.22.0

### Added

- Added an operator console and workflow UX layer.
- Added `operator-console/workflow-dashboard.json`.
- Added `operator-console/gate-decision-summary.json`.
- Added `operator-console/review-queue.json`.
- Added `operator-console/download-bundle-index.json`.
- Added `operator-console/next-action-plan.json`.
- Added API endpoint `GET /api/jobs/:jobId/operator-console`.
- Added frontend operator console panel for completed jobs.
- Extended the API endpoint contract with the operator-console endpoint.
- Extended the evidence package validator from 159 to 164 required artifacts.
- Added unit tests for workflow dashboard, gate decision summary, review queue, download bundle index, and next-action plan.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.22.0`.

## 1.21.0

### Added

- Added an external validator execution layer.
- Added `validation/external-validator-run-plan.json`.
- Added `validation/external-validator-readiness.json`.
- Added `validation/external-validator-results.json`.
- Added `validation/external-validator-normalization-map.json`.
- Added `validation/external-validator-adapter-status.json`.
- Added `validation/external-validator-raw/README.md`.
- Added API endpoint `POST /api/jobs/:jobId/validators/run`.
- Added dry-run-first external validator runner in the API service.
- Added `SODPUB_ENABLE_EXTERNAL_VALIDATORS` configuration.
- Extended the API endpoint contract with the validator runner endpoint.
- Extended the evidence package validator from 153 to 159 required artifacts.
- Added unit tests for external validator run plan, readiness, placeholder results, normalization map, adapter status, and raw output README.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.21.0`.

## 1.20.0

### Added

- Added a strict validation adapter layer for CSVW, SHACL, DCAT, and DCAT-AP.de-oriented production validation.
- Added `validation/strict-validation-policy.json`.
- Added `validation/external-validator-contract.json`.
- Added `validation/profile-validation-summary.json`.
- Added `validation/strict-validation-gate.json`.
- Added `validation/validator-command-templates.json`.
- Added a Camunda runtime migration layer.
- Added `orchestration/runtime-execution-mode.json`.
- Added `orchestration/camunda-runtime-adapter-contract.json`.
- Added `orchestration/worker-runtime-checklist.json`.
- Added `orchestration/runtime-equivalence-plan.json`.
- Added optional Bearer-token authentication and role checks to the API.
- Added API auth status to `/health`.
- Added enhanced CSV improvement suggestions for missing markers, German decimal formats, ISO datetime-to-date values, and AGS-like code padding.
- Extended the evidence package validator from 144 to 153 required artifacts.
- Added unit tests for strict validation, runtime execution, and enhanced suggestions.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.20.0`.
- The API endpoint contract now documents optional authentication and role enforcement.

## 1.19.0

### Added

- Added a catalog federation and harvesting readiness layer.
- Added `federation/catalog-federation-plan.json`.
- Added `federation/harvesting-endpoint-descriptor.json`.
- Added `federation/portal-federation-checklist.json`.
- Added `federation/catalog-record-preview.json`.
- Added `federation/federation-quality-gate.json`.
- Added API endpoint `GET /api/jobs/:jobId/federation`.
- Added frontend catalog federation panel for completed jobs.
- Extended the API endpoint contract with the federation endpoint.
- Extended the evidence package validator from 139 to 144 required artifacts.
- Added unit tests for catalog federation plan, harvesting endpoint descriptor, portal federation checklist, catalog record preview, and federation quality gate.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.19.0`.

## 1.18.0

### Added

- Added a connector health and capability layer.
- Added `connectors/connector-capability-matrix.json`.
- Added `connectors/connector-health-checklist.json`.
- Added `connectors/connector-fallback-plan.json`.
- Added `connectors/connector-publication-safety-matrix.json`.
- Added `connectors/connector-integration-test-plan.json`.
- Added API endpoint `GET /api/jobs/:jobId/connectors`.
- Added frontend connector health panel for completed jobs.
- Extended the API endpoint contract with the connectors endpoint.
- Extended the evidence package validator from 134 to 139 required artifacts.
- Added unit tests for connector capability matrix, health checklist, fallback plan, publication safety matrix, and integration test plan.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.18.0`.

## 1.17.0

### Added

- Added a deployment readiness and operations layer.
- Added `deployment/production-readiness.json`.
- Added `deployment/environment-variable-matrix.json`.
- Added `deployment/docker-compose-production-profile.json`.
- Added `deployment/kubernetes-deployment-sketch.json`.
- Added `deployment/operational-runbook.json`.
- Added API endpoint `GET /api/jobs/:jobId/deployment`.
- Added frontend deployment readiness panel for completed jobs.
- Extended the API endpoint contract with the deployment endpoint.
- Extended the evidence package validator from 129 to 134 required artifacts.
- Added unit tests for production readiness, environment variable matrix, Docker Compose profile, Kubernetes deployment sketch, and operational runbook.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.17.0`.

## 1.16.0

### Added

- Added a publication and open-science archiving layer.
- Added `publication/replication-package-manifest.json`.
- Added `publication/zenodo-metadata-draft.json`.
- Added `publication/github-release-plan.json`.
- Added `publication/artifact-citation-bundle.json`.
- Added `publication/open-science-readiness.json`.
- Added API endpoint `GET /api/jobs/:jobId/publication`.
- Added frontend publication and open-science panel for completed jobs.
- Extended the API endpoint contract with the publication endpoint.
- Extended the evidence package validator from 124 to 129 required artifacts.
- Added unit tests for replication package manifest, Zenodo metadata draft, GitHub release plan, artifact citation bundle, and open-science readiness.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.16.0`.

## 1.15.0

### Added

- Added a standards compliance and interoperability layer.
- Added `compliance/standards-coverage-matrix.json`.
- Added `compliance/profile-conformance-roadmap.json`.
- Added `compliance/vocabulary-usage-index.json`.
- Added `compliance/interoperability-risk-assessment.json`.
- Added `compliance/standards-citation-map.json`.
- Added API endpoint `GET /api/jobs/:jobId/compliance`.
- Added frontend standards compliance panel for completed jobs.
- Extended the API endpoint contract with the compliance endpoint.
- Extended the evidence package validator from 119 to 124 required artifacts.
- Added unit tests for standards coverage, profile conformance roadmap, vocabulary usage, interoperability risk assessment, and standards citation map.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.15.0`.

## 1.14.0

### Added

- Added a security and deployment hardening layer.
- Added `security/threat-model.json`.
- Added `security/api-security-policy.json`.
- Added `security/secrets-configuration-checklist.json`.
- Added `security/deployment-hardening-checklist.json`.
- Added `security/security-review-gate.json`.
- Added API endpoint `GET /api/jobs/:jobId/security`.
- Added frontend security panel for completed jobs.
- Extended the API endpoint contract with the security endpoint.
- Extended the evidence package validator from 114 to 119 required artifacts.
- Added unit tests for threat model, API security policy, secrets checklist, deployment hardening checklist, and security review gate.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.14.0`.

## 1.13.0

### Added

- Added an observability and runtime monitoring layer.
- Added `observability/runtime-metrics.json`.
- Added `observability/runtime-health-report.json`.
- Added `observability/slo-policy.json`.
- Added `observability/error-taxonomy.json`.
- Added `observability/monitoring-dashboard-spec.json`.
- Added API endpoint `GET /api/jobs/:jobId/observability`.
- Added frontend observability panel for completed jobs.
- Extended the API endpoint contract with the observability endpoint.
- Extended the evidence package validator from 109 to 114 required artifacts.
- Added unit tests for runtime metrics, runtime health report, SLO policy, error taxonomy, and monitoring dashboard specification.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.13.0`.

## 1.12.0

### Added

- Added a release management and versioning layer.
- Added `release/version-manifest.json`.
- Added `release/dataset-version-diff.json`.
- Added `release/publication-decision-record.json`.
- Added `release/release-notes.md`.
- Added `release/landing-page-metadata.json`.
- Added API endpoint `GET /api/jobs/:jobId/release`.
- Added frontend release management panel for completed jobs.
- Extended the API endpoint contract with the release endpoint.
- Extended the evidence package validator from 104 to 109 required artifacts.
- Added unit tests for release version manifest, dataset version diff, publication decision record, release notes, and landing-page metadata.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.12.0`.

## 1.11.0

### Added

- Added a privacy and disclosure-risk governance layer.
- Added `privacy/privacy-risk-assessment.json`.
- Added `privacy/disclosure-risk-register.json`.
- Added `privacy/data-minimization-checklist.json`.
- Added `privacy/access-control-policy.json`.
- Added `privacy/redaction-suggestion-plan.json`.
- Added API endpoint `GET /api/jobs/:jobId/privacy`.
- Added frontend privacy and disclosure-risk panel for completed jobs.
- Extended the API endpoint contract with the privacy endpoint.
- Extended the evidence package validator from 99 to 104 required artifacts.
- Added unit tests for privacy risk assessment, disclosure risk register, data minimization checklist, access control policy, and redaction suggestion plan.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.11.0`.

## 1.10.0

### Added

- Added a dedicated rule engine governance layer.
- Added `rules/rule-registry.json`.
- Added `rules/rule-execution-trace.json`.
- Added `rules/rule-explainability-report.json`.
- Added `rules/automation-decision-matrix.json`.
- Added `rules/rule-plugin-contract.json`.
- Added API endpoint `GET /api/jobs/:jobId/rules`.
- Added frontend rule engine panel for completed jobs.
- Extended the API endpoint contract with the rules endpoint.
- Extended the evidence package validator from 94 to 99 required artifacts.
- Added unit tests for rule registry, execution trace, explainability report, automation decision matrix, and plugin contract.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.10.0`.

## 1.9.0

### Added

- Added schema intelligence layer for inferred schema constraints and future release validation.
- Added `schema-intelligence/primary-key-candidates.json`.
- Added `schema-intelligence/column-constraint-profile.json`.
- Added `schema-intelligence/schema-drift-policy.json`.
- Added `schema-intelligence/schema-validation-plan.json`.
- Added `schema-intelligence/foreign-key-candidate-hints.json`.
- Added API endpoint `GET /api/jobs/:jobId/schema-intelligence`.
- Added frontend schema intelligence panel for completed jobs.
- Extended the API endpoint contract with the schema-intelligence endpoint.
- Extended the evidence package validator from 89 to 94 required artifacts.
- Added unit tests for primary-key candidates, column constraints, schema drift policy, schema validation plan, and foreign-key hints.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.9.0`.

## 1.8.0

### Added

- Added a dedicated data-quality layer for issue tracking and remediation planning.
- Added `data-quality/issue-register.json`.
- Added `data-quality/column-quality-matrix.json`.
- Added `data-quality/remediation-plan.json`.
- Added `data-quality/rule-severity-profile.json`.
- Added API endpoint `GET /api/jobs/:jobId/data-quality`.
- Added frontend data-quality issue panel for completed jobs.
- Extended the API endpoint contract with the data-quality endpoint.
- Extended the evidence package validator from 85 to 89 required artifacts.
- Added unit tests for data-quality issue register, column quality matrix, remediation plan, and rule severity profile.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.8.0`.

## 1.7.0

### Added

- Added dissertation evaluation suite for run-level and batch-level evaluation.
- Added `evaluation/measurement-model.json`.
- Added `evaluation/dataset-suitability-card.json`.
- Added `evaluation/comparative-baseline-protocol.json`.
- Added `evaluation/dissertation-evaluation-readiness.json`.
- Added batch evaluation CLI `packages/core/src/batchEvaluate.ts`.
- Added root script `npm run batch:evaluate`.
- Added API endpoints:
  - `GET /api/evaluation/measurement-model`
  - `GET /api/evaluation/comparative-baseline-protocol`
- Extended the API endpoint contract with evaluation endpoints.
- Extended the evidence package validator from 81 to 85 required artifacts.
- Added unit tests for the evaluation measurement model, suitability card, comparative baseline protocol, dissertation readiness, and batch evaluation summary.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.7.0`.

## 1.6.0

### Added

- Added RDF store export layer for SPARQL Graph Store Protocol compatible systems.
- Added `rdf-store/export-plan.json`.
- Added `rdf-store/named-graph-index.json`.
- Added `rdf-store/sparql-smoke-queries.rq`.
- Added `rdf-store/readiness.json`.
- Added optional API endpoint `POST /api/jobs/:jobId/rdf-store/export`.
- Added RDF store configuration state to `/health`.
- Added frontend action for RDF store dry-run export.
- Added Fuseki service to Docker Compose.
- Added RDF store configuration variables to `.env.example` and Docker Compose.
- Extended the API endpoint contract with RDF store export.
- Extended the evidence package validator from 77 to 81 required artifacts.
- Added unit tests for RDF store export plan, named graph index, SPARQL smoke queries, and readiness gate.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.6.0`.

## 1.5.0

### Added

- Added CKAN Action API connector preparation and dry-run support.
- Added `connectors/ckan-action-payload.json`.
- Added `connectors/ckan-publication-contract.json`.
- Added `connectors/ckan-publication-dry-run.json`.
- Added `connectors/portal-publication-readiness.json`.
- Added optional API endpoint `POST /api/jobs/:jobId/ckan/publish`.
- Added CKAN configuration state to `/health`.
- Added frontend action for CKAN dry-run publication.
- Added CKAN configuration variables to `.env.example` and Docker Compose.
- Extended the API endpoint contract with CKAN and object storage publication endpoints.
- Extended the evidence package validator from 73 to 77 required artifacts.
- Added unit tests for CKAN payload generation, publication contract, dry-run plan, and readiness gate.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.5.0`.

## 1.4.0

### Added

- Added optional S3-compatible object storage export support for MinIO and similar systems.
- Added API helper for S3-compatible object export.
- Added `POST /api/jobs/:jobId/object-storage/export`.
- Added object storage configuration state to `/health`.
- Added frontend action for object storage export.
- Added `@aws-sdk/client-s3` to the API service.
- Added environment variables for S3-compatible storage.
- Added Docker Compose wiring from API to MinIO.
- Added evidence artifacts:
  - `object-storage/export-plan.json`
  - `object-storage/retention-policy.json`
  - `object-storage/object-index.json`
  - `object-storage/backup-restore-plan.json`
- Extended the evidence package validator from 69 to 73 required artifacts.
- Added unit tests for object storage export plan, retention policy, object index, and backup restore plan.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.4.0`.

## 1.3.0

### Added

- Added optional PostgreSQL operational audit logging to the API service.
- Added API audit helper with durable job upsert, event recording, review decision recording, and audit event lookup.
- Added `GET /api/jobs/:jobId/audit-events`.
- Added audit state to `/health`.
- Added frontend link for audit events.
- Added `pg` and `@types/pg` to the API service.
- Added `infra/db/003_optional_operational_audit.sql`.
- Added `persistence/postgres-audit-contract.json`.
- Added `persistence/api-endpoint-contract.json`.
- Added `persistence/storage-policy.json`.
- Added `persistence/audit-event-export.json`.
- Extended the evidence package validator from 65 to 69 required artifacts.
- Added unit tests for persistence contracts and audit event export.

### Changed

- Docker Compose now passes PostgreSQL connection variables to the API service.
- Evidence manifests now use the schema version `sodpub-evidence-package-1.3.0`.

## 1.2.0

### Added

- Added an orchestration contract layer for Camunda/Zeebe integration.
- Added `orchestration/camunda-task-contract.json` to map BPMN service tasks to SODPUB worker responsibilities.
- Added `orchestration/worker-binding-matrix.json` for task type to worker binding documentation.
- Added `orchestration/bpmn-lint-report.json` for lightweight BPMN task coverage checks.
- Added `orchestration/camunda-deployment-plan.json` for reproducible Camunda deployment preparation.
- Added `orchestration/workflow-state-machine.json` for API and workflow state transition documentation.
- Added API endpoints for orchestration contract, worker bindings, deployment plan, and BPMN lint report.
- Added frontend display of the Camunda task contract.
- Updated the worker service to print its task contract in contract mode.
- Extended the evidence package validator from 60 to 65 required artifacts.
- Added unit tests for orchestration contract creation and BPMN task coverage.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.2.0`.

## 1.1.0

### Added

- Added editable human review values in the frontend and review pipeline.
- Added `newValue` overrides to review decisions.
- Added `provenance/review-decision-ledger.json` to record proposed and final review values.
- Added `provenance/review-summary.json` to summarize accepted, rejected, edited, and rationale coverage.
- Added `governance/manual-review-requirements.json` as a policy artifact for review-critical transformation classes.
- Added `validation/rdf-contract-validation.json` for lightweight DCAT, DCAT-AP.de, PROV-O, and SHACL artifact checks.
- Added `validation/dcat-ap-de-field-coverage.json` for lightweight DCAT-AP.de-oriented field coverage.
- Extended the evidence package validator from 55 to 60 required artifacts.
- Added unit tests for edited review decisions, review ledger generation, RDF contract validation, and DCAT-AP.de field coverage.

### Changed

- Evidence manifests now use the schema version `sodpub-evidence-package-1.1.0`.

## 1.0.0

### Added

- Added documented per-suggestion human review in the frontend.
- Added frontend rationale fields for accepted and rejected improvement suggestions.
- Added frontend quality summary after completed runs.
- Added frontend artifact browser links for generated evidence artifacts.
- Added optional Neo4j import endpoint for generated Cypher evidence graphs.
- Added `neo4j-driver` to the API service.
- Added API endpoints for evidence manifest, quality summary, artifact query access, and Neo4j import.
- Added SHA-256 checksum verification to the evidence package validator.
- Added tests for checksum verification and checksum mismatch detection.
- Added documentation for human review, Neo4j import, and checksum validation.
- Updated Docker Compose API configuration with Neo4j connection variables.

### Changed

- Updated the project version to 1.0.0.
- Evidence manifests now use the schema version `sodpub-evidence-package-1.0.0`.

## 0.9.0

### Added

- Added a contract and schema layer for GitHub publication and scientific reuse.
- Added `schemas/evidence-manifest.schema.json`, `schemas/changeset.schema.json`, `schemas/quality-report.schema.json`, and `schemas/review-decision.schema.json`.
- Added `evidence/artifact-index.json` as a machine-readable index over all evidence package artifacts.
- Added `evidence/completeness-matrix.json` across data, metadata, provenance, validation, and reuse dimensions.
- Added `governance/operator-action-list.json` with post-run actions for data stewards.
- Added `connectors/ckan-upload-plan.json` as an ordered, non-destructive CKAN publication plan.
- Added API endpoints for package validation, artifact index retrieval, and HTML report viewing.
- Extended the frontend with direct links to package validation, artifact index, and the generated report.
- Extended the evidence package validator from 47 to 55 required artifacts.
- Added unit tests for the new evidence contract functions.

## 0.8.0

### Added

- Added an `evaluation/` evidence folder for dissertation-oriented empirical assessment.
- Added `benchmark-protocol.json` to connect one SODPUB run to a later comparative evaluation design.
- Added `process-mining-event-log.json` and `process-mining-event-log.xes` to enable workflow trace analysis.
- Added `rule-coverage-matrix.json` to document which quality rules produced suggestions and how many were accepted or rejected.
- Added `dataset-fingerprint.json` for before/after technical dataset fingerprints.
- Added `review-burden-estimate.json` as a transparent heuristic for estimating human review effort.
- Extended the evidence package manifest and validator from 41 to 47 required artifacts.

## 0.7.0

- Added Frictionless-style `metadata/datapackage.json`.
- Added RO-Crate-oriented `reproducibility/ro-crate-metadata.json`.
- Added minimal SPDX-style `reproducibility/spdx-lite.json`.
- Added normalized `provenance/workflow-trace.json` for process analysis.
- Added `connectors/portal-connector-contract.json` to separate preview and publication side effects.
- Added `validation/evaluation-snapshot.json` for empirical run comparisons.
- Extended evidence package validation to 41 required artifacts.
- Added unit tests for reuse package generation.

## 0.6.0

- Added FAIR assessment artifact.
- Added interoperability score artifact.
- Added semantic mapping suggestion artifact.
- Added replay plan artifact.
- Added CKAN package preview artifact.
- Extended evidence validator from 30 to 35 required artifacts.
- Added tests for FAIR/interoperability helpers.
- Added ADR and documentation for score interpretation.

## 0.5.0

- Added publishability assessment artifact.
- Added DCAT/DCAT-AP.de profile compliance artifact.
- Added governance risk register and automation policy.
- Added research claim trace for dissertation/evaluation grounding.
- Added generated CITATION.cff file to each evidence package.
- Extended evidence validator to 30 required artifacts.
- Added Camunda worker contract documentation.
- Added CKAN connector design documentation.
- Added PostgreSQL evidence audit migration.

# Changelog

## 0.4.0

- Added rule catalog export for transparent best-practice documentation.
- Added schema profile export with inferred column datatypes and candidate identifiers.
- Added quality delta artifact for explicit before/after measurement.
- Added rule-results export summarizing suggested, accepted and rejected changes per rule.
- Added human-review matrix for accountability and dissertation evaluation.
- Added reproducibility folder with environment snapshot and replay script.
- Extended evidence package validator to check 24 artifacts.
- Added ADR documentation for evidence packages and Neo4j/RDF architecture decisions.
- Added local development and measurement-model documentation.
- Verified build, tests and demo evidence-package validation.

## 0.3.0

- Added evidence package validator CLI.
- Added automated package completeness tests.
- Added SHA-256 checksum generation for evidence packages.
- Added OpenAPI 3.1 API contract.
- Added PostgreSQL reference schema for persistent jobs, artifacts and review decisions.
- Added SHACL example shapes for DCAT dataset validation.
- Added scientific evaluation plan documentation.
- Added evidence package validation documentation.
- Added sample human review decision payload.

## 0.2.0

- Added manifest.json per evidence package.
- Added generated README.md per process run.
- Added data dictionary export.
- Added DCAT JSON-LD export.
- Added RDF quality measurements.
- Added Neo4j Cypher import and process-quality graph JSON.
- Added demo script.

## 0.1.0

- Initial SODPUB research prototype.
- Added CSV upload, profiling, suggestions, metadata generation, provenance generation and report export.
