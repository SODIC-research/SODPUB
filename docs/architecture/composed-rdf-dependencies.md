# Planning local RDF dataset dependencies

**Current extension (Unreleased):** [Closed local RDF composition](closed-rdf-composition.md) expands explicit selections to twelve datasets and adds optional enforced local target inclusion. Earlier verification notes below describe the original increment.

[Portable revision collections](rdf-revision-collections.md) now preserve two to eight already retained revisions of one anchor, including their unchanged individual packages. This is separate from graph merging, current-source validation and publication approval.

Implemented under **Unreleased**, with functional verification deferred. This connects the reviewed cross-dataset modeling workflow to [explicit RDF composition](composed-rdf.md), [queued retention](queued-composed-rdf.md) and [portable historical packages](composed-rdf-bundles.md). It proposes a dataset scope before current RDF generation; it does not change the generator or copy target graphs automatically.

## Workbench workflow

The composition editor now includes **Plan dataset dependencies** before its ordinary dataset selectors. Planning starts from the current job plus all filled additional selections, including known IDs entered directly. Empty additional slots are allowed for planning; partial, duplicate, invalid or repeated-anchor identifiers prevent a request. Starting from the anchor alone is useful before choosing any other dataset.

Choose **Inspect dependencies of this selection**. The API follows all active accepted cross-dataset relationship selections recursively, including relationships with primary or named child sources/targets. It does not follow same-dataset relationships, ontology URLs, arbitrary RDF IRIs or inferred relationships. Local target-job references come from the existing checked retained relationship history; no external URL is fetched.

The result lists the starting selection, every discovered job, shortest directed distance from any starting job, relationship-history revision and counts. It groups accepted relationship selections by directed source/target job pair and counts those involving child sources and child targets. The two child counts can overlap. These are mapping-selection counts, not numbers of matching rows, RDF triples or populated links.

Each job has a separate state:

| State | Interpretation |
| --- | --- |
| `readable` | Completed job and readable supported relationship history; current model/RDF validity remains unassessed |
| `source-unavailable` | Job root, manifest or working output cannot be read safely |
| `csv-review-required` | Job manifest is not completed |
| `history-unavailable` | Relationship history is unreadable, damaged or unsupported |

Unavailable jobs have no observed outgoing edges and a null history revision. They remain visible as discovered targets; the closure is explicitly incomplete because further dependencies may be unknown. A missing history file inside an otherwise valid metadata directory uses the existing empty-history revision and zero relationships. Rejected/removed selections do not create new edges; the existing history reader determines which accepted selections are still active.

An informational list identifies jobs participating in directed job-level cycles. A job cycle does not imply that the actual RDF resource links contain a cycle. It neither blocks applying a proposal nor supplies evidence for the independently selected RDF acyclicity/connectivity policies.

**Apply complete scope to selection** is available only when all discovered histories are readable and the scope contains two to twelve jobs. It copies identifiers into the existing draft, preserves chosen graph policies and reviewer notes, and clears earlier composition preview/confirmations. No job is started, RDF generated, snapshot retained or approval copied. A new current composition preview and separate retention confirmation remain necessary.

A readable closure of thirteen to thirty-six jobs stays visible but cannot be silently reduced to twelve. The user can deliberately choose a smaller manual scope, retaining the ordinary behavior of external targets. An incomplete scope is never offered as a complete proposal. JSON observation download preserves the exact displayed plan; it does not import it as a decision or server checkpoint.

Planning is an observation, not an export policy. Relationships can change after application. The ordinary RDF preview therefore now explicitly identifies direct validation targets outside the selected source graphs. Replan when complete local inclusion is desired; the existing preview/download/queue revalidation remains authoritative for the chosen scope. Planning never promises that a previously applied closure will remain closed indefinitely.

## API and content binding

```text
GET /api/jobs/:jobId/composed-rdf/dependencies
GET /api/jobs/:jobId/composed-rdf/dependencies?jobIds=<URI-encoded JSON array of starting job IDs>
```

Steward/admin authorization, `Cache-Control: no-store` and `Vary: Authorization` apply. The optional `jobIds` query defaults to the anchor alone. If supplied, it must be a JSON array of one to twelve distinct lowercase version-4 job UUIDs including the path job; order is normalized. Unknown query fields and non-string/repeated/malformed query values are refused. No POST actor assertion, rationale or confirmation is collected for this read-only observation.

The result version is `sodpub-composed-rdf-dependencies-1`. Nodes and identifier lists are sorted; edges are sorted by source/target key. The shared core checks exact fields, limits, unique identifiers/pairs, readable-source edges, relation totals, reachability, shortest distances, cycle membership and all derived lists/flags. `complete` means all discovered histories are readable. `withinCompositionLimit` means at most twelve observed jobs; it does not make an incomplete closure usable. `canApply` additionally requires completeness and at least two jobs. `closedSelection` means a complete closure adds no job beyond the seeds, including a singleton with no local targets.

The observation revision is SHA-256 of canonical content excluding `observedAt` and `revision`, using the existing shared serializer. History revisions retain the existing target-review reader's exact version/hash convention; they are not advertised as raw-file digests. Browser response handling checks the bounded JSON shape, original anchor/normalized seeds, derived graph and canonical observation revision before displaying the result. The JSON report has no row values, rationale text, property IRIs or raw review snapshots; job identifiers and history revisions are still retained research metadata.

## Discovery and lock ownership

1. Discover a breadth-first scope from normalized seeds. Read each job/active relationship history under that job's metadata lock, retaining its observed state, depth, complete history revision and grouped edges. Each discovered target is visited once, including cycles and targets already chosen as seeds.
2. Refuse a thirty-seventh job before adding it; no partial proposal or hidden truncation is returned.
3. Acquire the complete discovered set's metadata locks in the same normalized global order as composition and other multi-job work. Discovery holds no lock while acquiring this complete set; no nested reacquisition is introduced.
4. Reread every job/history under the complete lock boundary. Any change in observed state, history revision, relation counts or target edges conflicts with HTTP 409. Newly discovered dependencies are not read outside the locked set or automatically added/retried.
5. Build and structurally check the complete observation, enforce its response-byte bound, then return it. This code performs no retained file write, audit event, operation dispatch, RDF generation, ontology loading or portal call.

The locks coordinate cooperating writers inside the existing single API owner. They are not an operating-system transaction against manual filesystem changes or another unsupported writer. Current ontology/model validity, stale relationship snapshots, source row matching, privacy and approval are intentionally assessed later through the ordinary semantic/RDF/publication workflows.

| Bound | Limit |
| --- | --- |
| Starting jobs, including anchor | 1–12 |
| Complete discovered jobs / final lock set | 36 |
| Grouped directed job pairs | 1,296; all observed pairs retained |
| Relationship history | Existing 200-record / 4 MiB per-job bound |
| Query JSON text | 1,024 UTF-16 code units; valid UUID arrays are ASCII |
| Complete response | 256 KiB UTF-8 JSON |
| Pretty browser JSON download | 512 KiB |
| Browser request wait | 180 seconds; cancellation does not claim to stop server computation |

Complete-scope/response overflow returns HTTP 413. Malformed scope returns 422; changed discovery returns 409; a failed constructed observation is unavailable. A missing source/history is normally represented as an incomplete node rather than replacing the whole result with a generic error. Root/credential/selection/refresh changes discard pending browser observations; explicit cancellation aborts the browser request. Applying a proposal refreshes draft scope and resets former confirmation; it does not silently persist a selection or replay work.

See generated [OpenAPI](../api/openapi.json) and the [implementation record](../research/composed-rdf-dependencies-implementation-2026-10-21.md). Recursive dependency **planning** is implemented; scopes beyond twelve jobs, graph traversal beyond explicitly applied source jobs, multi-anchor collections, complete source/environment preservation and composition portal policy/transfer remain separate work. Functional, browser, HTTP, filesystem, concurrency and recovery verification remains deferred.
