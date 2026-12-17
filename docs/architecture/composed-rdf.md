# Explicit local RDF composition

**7 November 2026, Unreleased:** the [owned composition calculation](composed-computation.md) now runs complete graph parsing/topology/serialization through the bounded semantic controller. Original source checks, locks, authoritative previews and retention remain in the API. This new process/result path is not functionally verified.

**Current extension (Unreleased):** [Closed local RDF composition](closed-rdf-composition.md) expands explicit selections to twelve datasets and adds optional enforced local target inclusion. Earlier verification notes below describe the original increment.

[Portable revision collections](rdf-revision-collections.md) now preserve two to eight already retained revisions of one anchor, including their unchanged individual packages. This is separate from graph merging, current-source validation and publication approval.

Implemented in local **1.144.2 / Unreleased** source on 2026-10-21. Functional, semantic/RDF, browser, filesystem, concurrency, performance and recovery tests remain deferred. This adds a bounded first implementation of composed local graphs to [reviewed entity modeling](row-subject-model.md).

A separate [retained composition workflow](composed-rdf-retention.md) now preserves explicitly confirmed snapshots, original provenance receipts and checked historical downloads. Preview and direct download below retain their read-only contract. Retained histories are historical integrity observations, not current source approval.

## Workflow

1. Complete CSV review and the ordinary semantic modeling/review workflow in every dataset you want to include. Each selected dataset needs a current reviewed row model and at least one applied imported literal property, accepted relationship or accepted child model. Direct reference targets must also remain available with current reviewed models.
2. Open **Compose RDF from multiple datasets / RDF mehrerer Datensätze zusammenstellen** in the metadata workbench. Load completed datasets and select one to eleven additional jobs, or directly enter known job UUIDs; the current job is always included. The direct entry also works when the complete job list is too large or unavailable. All selected jobs must still pass server-side completion/model checks. Select optional joint acyclicity, weak connectivity or complete local target inclusion deliberately. See [closed local compositions](closed-rdf-composition.md) for the Unreleased extension.
3. Inspect the common preview: source graph IRIs, component revisions, own-resource and statement counts, direct validation dependencies, external object endpoints, duplicate resource ownership, cycle examples and N-Quads sample/hash/length. All selected components are rebuilt from current reviewed evidence; old export files or generated readiness artifacts do not supply their validity.
4. Download the loaded JSON observation for inspection, including a blocked preview if desired. Its observation time records the current read, not a retained acceptance or scientific result.
5. Confirm the selected scope and rules explicitly, then request the checked N-Quads download. The API revalidates the complete selection and compares the exact preview revision before returning bytes. The browser compares revision, hash and exact bounded byte length before initiating a local file download. Changed state needs a new preview and confirmation; no download is retried automatically.

Changing selection/rules invalidates preview and confirmation while preserving editable choices. An API error leaves those choices available. Scope/evidence changes invalidate loaded observations and cancel pending reads. Unsaved selection/rule changes and pending requests participate in existing job/account/page navigation guards. Discard explicitly, or complete a checked download, to clear the selection's edited flag. This flag describes local inspection controls, not a pending server review. Input choices remain after download until changed/discarded.

When the API identifies an affected component or validation dependency, the panel shows that exact job UUID. Error bodies are bounded to 4 KiB and never rendered as raw server text. The request status still produces an error when a proxy/body cannot be decoded.

Rendered previews, loaded dataset titles and request feedback are also keyed to their job/account/credential/role context; previews additionally bind the current selection, policy and connected evidence observation. A scope change hides old data immediately, before effect cleanup cancels the pending request. An earlier account's observation cannot be downloaded as a current one.

The preview/direct-download path is synchronous read-only inspection. These actions create no server RDF file, operation record, actor/rationale receipt, package-stale flag or publication approval. The separate retention action and historical file checks are described in the linked guide. Existing [queued single-source RDF export](queued-rdf-operations.md), its retained histories remain separate from composition inspection. Explicit retention now uses a seventh [queued composition kind](queued-composed-rdf.md). The individual RDF generator stays `sodpub-instance-rdf-36`; composition has its own `sodpub-composed-rdf-1` method. No existing review, export receipt or user job is migrated.

## Explicit graph selection and source provenance

Each selected dataset contributes its complete freshly checked instance graph under:

```text
urn:sodpub:graph:job:<jobId>
```

The N-Quads fourth term records source statement ownership. It is a local provenance identifier, not a dereferenceable portal URL or proof of publication. Components are ordered by lowercase job UUID; their original model/evidence revisions and Turtle checksums bind the input. The serializer preserves named subjects/predicates/objects and literal values/datatypes; blank nodes, embedded triples and existing non-default component graphs are outside this first scope. No ontology inference, automatic identifier rewriting or formal RDF canonicalization is introduced.

References to another job do not automatically copy it. If A refers to B and both are selected, both contribute their own accepted statements. If B refers to C and C is unselected, C is locked/revalidated as a direct target when required by B, but its statements are not copied. Select C explicitly to include its own graph. There is no recursive target-graph traversal, target-graph fetching or external SPARQL request.

`validationJobIds` identifies selected sources plus their direct active target jobs. It can be larger than `jobIds`; it describes validation scope, not copied graphs. Every selected source's existing primary/child/literal/reference rules are independently revalidated. Optional policies retained with earlier individual RDF exports are not universal model constraints and are not inherited; this composition has its own explicit joint policy.

Every selected named resource must be owned by only one selected dataset. A subject IRI appearing in more than one source graph produces bounded collision findings and blocks download, even if some statements happen to agree. The preview remains inspectable. Fix/review the underlying identity models deliberately or choose a different scope; composition never silently merges shared identities or changes IRIs. Shared identity across jobs remains a future modeling capability.

## Joint topology and rules

Joint object-reference analysis uses all named-node objects except `rdf:type` assertions. Class IRIs therefore do not connect otherwise unrelated datasets merely through shared class membership. All selected primary/child subjects enter weak connectivity, including subjects with no object links. External object endpoints also enter the graph. An external endpoint is an object IRI without its own subject statements in this selection, not necessarily a missing or broken reference.

The preview counts cyclic groups/entities/references, weak components, isolated resources and distinct external targets. Optional joint acyclicity blocks cycles spanning any selected source graphs, including cycles that no single-source graph can close alone. Optional connectivity requires one component ignoring directions, with isolated owned resources and external endpoints included. These are explicit collection rules, not inferred OWL constraints or domain suitability judgments.

Cycle findings identify source graph, property, source/target IRIs and a one-based RDF statement ordinal in the composed quad order. They do **not** report CSV row numbers. Existing single-source preview/review evidence remains the source for original-row explanations. Findings and examples are bounded without truncating graph computation or the reported full counts.

The JSON observation records graph policy, report, component/data bindings, N-Quads checksum/length and explicit limitations. It grants no retained approval. A preview reporting `exportable` means only that the inspected selected graph passed these explicit identity/topology conditions at that time; the download still checks it again.

## Locking and exact-context download

The API first discovers the direct target histories of the selected sources without holding their metadata locks. It then resolves the selected/direct target set and acquires all metadata locks in the existing global normalized order. Under those locks it rechecks safe paths, completed manifests and unchanged selected target-history revisions before preparing any graph. A changed history aborts; it never reads an extra unlocked target.

The existing instance-RDF preparation has a new internal already-locked entry point. It applies the same reviewed source/CSVW/ontology/application/child/relation checks without reacquiring locks or writing output. All selected component preparations and the composition occur while the complete lock set is held. Cross-dataset validation does not recursively validate an unselected target's outgoing graph.

The composition revision binds the anchor, sorted selection, validation target set, every original component revision/checksum, own counts, selected joint policy, full bounded report, method, output SHA-256 and byte length. Observation time and display sample are excluded. Download repeats this procedure under the same locking rules and refuses a changed revision, subject-ownership collisions or a failed policy. It reads current sources rather than trusting the client's component summaries or prior retained Turtle files.

Locks coordinate cooperating writers in the existing single-API model. They do not fence external filesystem changes or distributed API owners. The file is a checked observation of the locked read, not a lease keeping all sources unchanged while bytes travel to the browser. A later edit can make a downloaded composition historical; its companion JSON preserves the inspected original revision.

## API and bounds

Both endpoints require data-steward/admin access and use `no-store` and `Vary: Authorization`:

Personal authentication continues to bind the request identity. Because the existing middleware adds a root actor to every POST, these read-only routes verify and remove that server-bound transport field before checking the inspection payload. They retain no actor decision, and do not weaken the normal binding for model reviews or exports. Unknown actor fields in local/shared inspection bodies remain unsupported.

```text
POST /api/jobs/:jobId/composed-rdf/preview
  { jobIds: [currentJob, otherJob, ...], policy?: { acyclic?: boolean, connected?: boolean, closedLocalTargets?: boolean } }

POST /api/jobs/:jobId/composed-rdf/download
  { jobIds: [...], policy?: {...}, revision: <exact preview SHA-256>, confirmed: true }
```

Unknown fields, duplicate IDs, unsupported policies and missing current job are refused. Preview returns `sodpub-composed-rdf-preview-1`. Download returns `application/n-quads`, exact `Content-Length`, `X-SODPUB-Composition-Revision` and `X-SODPUB-Composition-SHA256`. No actor assertion is collected for this read-only file: explicit confirmation is download scope consent, not an individual model decision or retained reviewer receipt.

| Bound | Limit |
| --- | --- |
| Selected component datasets | 2–12, including current job |
| Selected sources plus direct validation targets | 36 jobs |
| Complete composed statements | 100,000 |
| Total component Turtle input | 16 MiB |
| Complete N-Quads output/browser download | 16 MiB |
| Preview JSON response | 256 KiB |
| Collision/external/cycle examples | 20 each |
| Displayed N-Quads sample | First ten serialized lines, at most 4,000 characters; can end mid-statement |

Existing per-component limits apply before these aggregate limits. Oversized complete selections fail; no partial graph download, omitted selected dataset or silent target closure is substituted. The workbench job picker accepts a bounded complete list (at most 2,000 entries / 1 MiB) and never silently truncates it. Browser requests use bounded waits; cancellation/timeout does not claim to terminate an already running server computation.

Recursive dependency planning and optional enforced local closure are now implemented; future work includes multi-anchor collection archives/composition portal transfer, shared resource identity, larger graphs and additional joint constraints. Explicit local retention, original receipts and queued execution with dependency monitoring are implemented separately, with functional verification deferred. The empirical study remains separate. See the [initial implementation record](../research/composed-rdf-implementation-2026-10-21.md).


A portable single-composition ZIP with original receipts, checked browser downloads, local browser inspection and a read-only offline CLI is now implemented separately, with functional verification deferred. It does not include source files or the executable environment and grants no portal approval. See [package format and limits](composed-rdf-bundles.md).


[Recursive local dataset dependency planning](composed-rdf-dependencies.md) is now implemented separately, with functional verification deferred. It proposes complete bounded job scopes from accepted primary/child target histories and requires explicit application plus a new RDF preview. Planning alone does not enforce lasting closure, generate RDF or add approval. The separate [Unreleased closed-composition rule](closed-rdf-composition.md) now enforces complete local target inclusion at preview/download/retention execution for up to twelve explicit jobs.
