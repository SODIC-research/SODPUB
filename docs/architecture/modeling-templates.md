# Reusable semantic modeling inputs across dataset jobs

**Unreleased, 5 November 2026. Source implementation; functional, browser, recovery and Node/Docker verification deferred to 23–30 November.** This extends repeat-dataset authoring beyond the earlier metadata/curated mapping templates. It is not automatic ontology alignment or transfer of an accepted model.

## Load a saved modeling draft from another job

**12 November functional addition; runtime/browser acceptance deferred.** All six existing modeling-template kinds now offer a direct source-job selector. It loads a current server-owned editor checkpoint available to the current personal account or installation-shared access identity. This is the saved editor draft, not an export of an accepted model or previous approval. If needed, first save the intended source input through its existing Server Draft panel.

The selector uses the existing paginated inventory, initially filtered to completed jobs. The source must differ from the target. A bounded read of the kind-specific checkpoint checks its job/kind/owner, save action, current/editable context, revision and nonempty version. The existing row-subject endpoint supplies the complete original column labels. A second checkpoint read must preserve the observation revision, context revision and record version before a template can be constructed. Missing, deleted, stale, inaccessible, changed or oversized sources are refused.

The same current modeling-draft guard and template constructor validate/project the input. Actor, rationale and editing keys are cleared by the existing projection. Generated template bytes enter the existing file-template staging, column pairing, class and identity binding, preview and fresh-target adoption path. The in-memory note embeds those generated template bytes, not the raw checkpoint/API responses. Preserve original server checkpoints and installation data separately when claiming their historical provenance.

Choosing/browsing/loading creates no model, ontology, RDF output, server draft or approval. The source picker does not change the active workbench job. Source/access/editor-context changes discard in-flight results and local source state. Cancellation releases the local busy state; it does not claim cancellation of any already-running server read. Normal editor assessment and explicit acceptance remain required after adoption.

The shared job browser has an opt-in embedded mode for these selectors: its search and ID controls avoid nested forms and intercept Enter locally. Existing standalone callers keep their ordinary form submission behavior.

## Connected editors

The existing server-draft section of all six semantic editors now offers **Reuse modeling inputs as a template** when its current source/options are loaded and editable:

| Editor | Candidate input retained |
|---|---|
| Primary row model | Ordered single/composite identifier columns, selected uniform/conditional classes, full grouped/negated class expressions and proposed IRI prefix |
| Named child model | Literal assignments/value policies, inherited/own composite identity, flat/grouped/negated presence, parent choice, class/link IRIs, key and prefix |
| Child relationship | Named endpoints, same-row or ordered column references, property, key and reference rules |
| Direct literal mapping | Column, property and complete unfinished literal value policy |
| Same-dataset row relationship | Ordered reference components, property and complete reference rules |
| Cross-dataset relationship | Ordered source columns, property/rules and separately rebound source child/target job/target child choices |

Export the actual editor input, open the corresponding editor in the new job, load the private JSON file and review its proposed bindings. This supports unfinished structurally safe input; it does not export an authenticated historical decision. Format `sodpub-modeling-template-1` records the claimed origin job/context, time, full original displayed column labels and projected form input. Actor/rationale, confirmation, removal, prior assessment, credentials and accepted evidence are excluded. Child/relationship editing selection is cleared so adoption starts a new candidate, not editing an old selected model merely because its key is reused.

## Explicit source-to-target columns

Only exact nonempty labels unique across the complete source and target column lists suggest a correspondence. There is no normalization, positional fallback or inferred rename. Every referenced original column needs one explicit target; every target can be used by at most one distinct source position. A repeatedly referenced source retains that one consistent mapping. Empty/duplicate/changed labels require manual choice. Suggestions do nothing until the complete displayed transition is confirmed.

The shared input walker visits only known column-bearing structural fields after the whole editor input passes its kind-specific structural guard. It preserves strings versus numeric indices, unselected empty/`-1` values, tuple order, repeated unfinished choices, expression/condition order and all values. It covers identifier tuples, conditional class rules, nested expressions, child literals, own child keys and reference tuples. Numeric range text, allowed lexical values, literal rules, class/property IRIs and other text are not interpreted as column numbers or rewritten by substring.

The UI shows 25 referenced source positions per page. Target search by label or displayed position shows at most 50 matches plus an already assigned option. All referenced positions participate in the complete one-to-one check independently of the visible page. Arbitrary ontology/value equivalence and larger-than-bound schemas remain separate extensions.

## Ontology and identity choices

For a selected primary class, explicitly select a current target import exposing the exact original class IRI. Every nonempty additional/conditional class must also be present under that selected current import; still-unselected class inputs remain empty for later editing. This changes the local import binding; it does not prove equivalence of source/target ontology versions. No ontology bytes, policies, accepted reviews or inference state are silently copied. Class/property IRIs in the other candidates remain inputs for the new job's normal current-model/domain/range/literal/relationship checks.

IRI prefixes, new child/relationship keys and referenced nonprimary child keys are shown alongside their earlier values with empty new bindings. Cross-dataset input also requires a deliberate target-job binding; selecting the new source job itself is refused. Empty new values can leave a choice unfinished or deliberately reset a parent/reference choice to the primary entity where supported. They are not proof of a complete or valid model. The normal editor must load the actual source/target context and assess again before an accepted relationship can exist.

Stable entity IRIs across versions may be appropriate, but the curator must explicitly supply that prefix again. Child key collisions, unavailable terms/endpoints, missing required values, changed source values, ontology compatibility and graph constraints remain normal model-review concerns. The preview here describes projected form input, not a successful model assessment or migration of a graph.

## Context and lifecycle

Adoption performs a bounded fresh GET of the existing kind-specific server-draft observation. It requires the same target job/kind/editor revision, available/editable context and personal-account or installation-shared owner before invoking the ordinary restoration callback. Template parsing, pair/identity selection and complete proposed input are checked again; current input, selection, source/access context, cancellation and lifetime guards discard obsolete asynchronous outcomes.

The callback replaces form input only, retains the target editor's current actor and clears rationale, prior assessment, confirmation and removal state through each editor's existing restoration behavior. The form becomes unsaved work under its ordinary global navigation guards. Save a new checkpoint if desired, supply a new rationale, load any required paired target context, assess and explicitly accept through the normal API. No template operation sends a mutation or creates ontology/model/RDF/portal evidence. Current normal eligibility, revision, validation, package and publication gates remain authoritative.

The nested component participates in the existing checkpoint/request busy channel. It admits only one local operation and releases its own channel on completion/unmount. Scope changes abort fetch and suppress stale outcomes; input/selection changes clear confirmation. `File.arrayBuffer`, WebCrypto, JSON and synchronous transformations are cooperatively checked, not forcibly preempted. A 30-second deadline and finite input sizes are not measured performance guarantees.

## Private transition evidence

After a successful local callback an explicit download offers `sodpub-modeling-adoption-local-copy-1`. It contains complete exact source bytes/base64/length/SHA-256 and parsed template; the retained target context/column/class choices; explicit complete source-to-target selection; projected before/after inputs; time and an editor-only scope. Actor/rationale and request headers are excluded. The note is prepared and bounded before changing the form; an excessive note or refused callback cannot be reported as successful adoption. Offering a download does not prove durable browser storage.

A note records one historical editor transition, including unfinished input. Later ordinary edits do not turn it into a current model assessment. Another template or source/access/editor-context change discards the in-memory note. Private templates/notes can contain sensitive labels, literal values, URLs and dataset identifiers. Preserve external download hashes, original CSV/dialect/manifest files, complete imported ontology/policy/evidence, normal model decisions and software/configuration/data snapshots separately. The note retains claims and projected input, not those complete originals, authentication or an executable historical environment.

## Read-only current-code inspection

```powershell
node packages/core/dist/modelingTemplateCli.js inspect --note ./private-modeling-adoption.json --sha256 <external-note-sha256>
```

The Node inspector verifies the external complete file proof, exact/canonical embedded source bytes and parsed template, supported kinds and complete retained selection/context. It reconstructs the projected transition using the shared rules, compares exact canonical after-input hashes, and rechecks actual input/current trusted software proofs. Exit 0 means the retained transformation matched; 2 means a structurally readable retained after-input differs; 1 means refusal/error. No invocation, including help, has been made by the agent.

Inspection makes no API call, mutation, original CSV/ontology read, live term/target assessment, approval or portal transfer. It executes current trusted compiled code, never preserved software. Agreement on retained inputs does not independently prove live eligibility, user identity, original ontology agreement, later save/output correctness or scientific effectiveness.

| Boundary | Implemented bound |
|---|---|
| Complete template / projected resulting form | 1 MiB each |
| Private complete adoption note | 8 MiB |
| Source/target columns / label length | 20,000 / 4,096 UTF-16 units |
| Referenced columns | 256, with existing per-kind input limits also applied |
| Target class inventory | 20,000 bounded import/IRI pairs, subject to note size |
| Fresh current-context response | Existing 2 MiB reader |
| Browser operation / Node inspector | 30 / 120-second cooperative deadlines |

No endpoint/schema, dependency, workspace, root npm alias, environment field, Docker policy, saved-draft kind or package version is added. Functional verification must cover all six real editors, reordered/renamed/duplicate/empty columns, every nested/own-key/reference path, complete before/after transitions, class-import and identity changes, paired targets, access/input races, busy cleanup, corrupt/large notes and ordinary saving/assessment/export/publication afterward. Whole-tool acceptance remains open; see the [implementation record](../research/modeling-templates-implementation-2026-11-05.md).
