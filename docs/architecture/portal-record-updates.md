# Explicit updates of an existing predecessor portal record

**Unreleased, 5 November 2026. Source implementation; functional, browser, portal, recovery and Docker verification deferred to 23–30 November.** This connects repeat-dataset processing to the existing CKAN and piveau publishers. It does not establish live compatibility or empirical effectiveness.

## Connected workflow

1. Complete the new dataset job and explicitly [declare its predecessor](dataset-version-links.md). Original CSV comparison, authoring-template adoption and semantic review remain separate choices.
2. In Hosting & portals, open **Continue an existing portal record**. Choose CKAN or piveau, optionally an exact original publication-attempt UUID, and explicitly read the predecessor record. No background polling or provider mutation occurs.
3. Inspect the predecessor, successful original attempt, current configured destination, stable record identity, observed owner marker and complete bounded metadata baseline. Confirm the actor and rationale to retain this local selection.
4. Use the ordinary publisher preview and the new job's reviewed metadata, validation and approvals. The preview now binds the selected stable record instead of inventing a second portal entry for this job.
5. Explicit normal publication rechecks that record under a shared local record lock before any remote mutation. Changed content, source, declaration, destination or ownership prevents the update. Refreshing a baseline requires another deliberate selection.

Resetting one connector to its own job identity is another recorded local choice. It does not delete, move or revert a portal record. CKAN and piveau selections are independent. A predecessor declaration alone grants no remote update authority. API credentials and portal authorization still determine what the installation may read or change.

## Admission and retained identity

The plan requires completed own/parent sources, unchanged original CSV/delimiter bindings in the current predecessor declaration, and an original completed CKAN or HTTP-accepted piveau attempt. It reopens exact request/result files; piveau additionally reopens the actual originally submitted Turtle and checks its proof and UUID owner marker. The plan retains their byte counts/hashes, current source/declaration heads and a nonsecret destination/configuration hash. It retains neither API keys nor HTTP authorization headers.

The destination URL and organization/catalogue must match the selected original attempt. Names/origin IDs must be managed `sodpub-<UUID>` identities. CKAN also binds the actual remote package ID. Current metadata must identify the declared predecessor, or this new job with an earlier retained selection for that exact destination/record. SODPUB does not adopt an arbitrary record merely because its title resembles a dataset.

Without an exact attempt UUID, selection examines at most 100 original attempt entries and requires an unambiguous most recent known successful result. Incomplete/malformed entries, ties or larger inventories require an exact original UUID; they do not prove absence of earlier effects. A piveau accepted receipt establishes the original HTTP outcome, not successful indexing or today's remote contents. Every admission still reads today's bounded metadata.

Normal selected previews include a short `recordTarget` binding in their revision. CKAN readback and piveau status use that selected identity. Observation, metadata comparison, indexing, publication approval and remote acceptance remain distinct statements.

## Provider behavior

For CKAN, the baseline is a deterministic projection of fields managed by the publisher, all `sodpub_*` extras, tag names and the complete bounded resource-association/managed-metadata inventory. Volatile counters and unrelated extras are excluded. The publisher merges freshly observed unrelated extras, patches package fields and updates individual managed resources. This follows the distinction between top-level package patching and individual resource changes in the [CKAN API guide](https://docs.ckan.org/en/2.11/api/#ckan.logic.action.patch.package_patch).

All six ordinary artifact resources retain their existing `sodpub_path` bindings. Additional URL resources retain their reviewed distribution IDs. An earlier managed additional distribution absent from the new draft blocks this update until explicitly reviewed/adopted or cleaned up by the portal maintainer. Unrelated resources are retained; automatic resource deletion and silent carryover of stale managed representations are not implemented.

For piveau, the existing origin endpoint receives the complete new reviewed RDF document under the selected original ID. The [official Hub API guide](https://doc.piveau.de/guides/use-the-hub-apis/#update-a-dataset) describes complete-document PUT for updates. Baseline admission compares the complete observed RDF graph, preserving exact RDF terms while allowing blank-node renaming. It does not infer semantic equivalence, merge portal-added triples into the new document or preserve omitted RDF fields. Inspect the full baseline before confirming.

The bounded RDF comparison supports one dataset with one literal SODPUB UUID identifier in a default graph. It refuses unsupported terms, named graphs, ambiguous identity and exhausted comparison bounds. Only a later optional comparison of submitted versus observed RDF abstracts the dataset root; baseline admission does not abstract IRIs.

The ordinary own-ID piveau publisher now reads before PUT too: HTTP 404 permits creation; an existing record must identify that same job. This prevents an older job from silently overwriting a record now owned by its declared successor. This requires read permission and a supported bounded Turtle representation in addition to write permission. This changed preflight requires regression verification.

## Concurrency and outcomes

Existing job metadata locks keep source, declarations and selection changes coherent within this API. A shared local publisher lock covers the same normalized URL/record, globally by CKAN name and by piveau catalogue/origin ID. Both default and selected publishers participate; selection commits use the same record lock. A queued operation rechecks remote content after acquiring it.

These are process-local locks. DNS aliases, other installations, direct portal administrators and edits after the final read are outside this exclusion. There is no distributed ownership or atomic remote compare-and-swap guarantee. CKAN package/resource steps remain separate remote effects; interrupted/failed attempts may leave confirmed steps. piveau retains accepted/rejected/uncertain HTTP outcomes independently of later indexing.

Before remote effects each selected attempt retains `record-target.json`, containing the complete original selection entry, short current binding and actual baseline used by that attempt, including a later successful own baseline where applicable. This bounded snapshot prevents a subsequently changed current pointer from obscuring the precondition used for that attempt. A separate post-success read may retain `remote-baseline.json` only after checking the new job's managed metadata or submitted RDF. The normal result binds that file's bytes/hash. A small per-selection pointer can then select this checked successful own baseline for a later publication from the same new job.

Failure to obtain or commit this later baseline does not change the recorded remote acceptance/completion. The original selection baseline remains, so another publication may require explicit reselection. No missing observation is fabricated as a successful baseline. All historical attempt files remain; the pointer is a current aid, not the complete history or an independent authenticity anchor.

## API and local history

All five paths require the configured steward/admin role:

```text
GET /api/jobs/:jobId/portal-records
GET /api/jobs/:jobId/portal-records/preview?kind=ckan|piveau[&attemptId=UUID]
PUT /api/jobs/:jobId/portal-records/:changeId
GET /api/jobs/:jobId/portal-records/requests/:changeId?requestSha256=SHA256
GET /api/jobs/:jobId/portal-records/history?revision=HEAD
```

PUT takes a fixed UUID, expected selection head, exact checked plan or `null` for own-ID reset, actor, rationale and explicit confirmation. Personal mode requires the asserted actor to match the authenticated principal. Existing pending/running/dependency and uninspected-publication states block a new selection. The browser retains complete intent and its hash before sending; a lost response keeps it for explicit receipt lookup or same-intent resend. Removing the local note does not cancel or reverse a server action.

Same-ID/content reconciliation observes the present history and never reinstates an old target. Historical request lookup does not depend on the original CSV/provider remaining available. Absence is a point observation, not cancellation. Client disconnects do not undo an admitted write. An optional audit failure is reported separately after the selection has committed.

Selection history is append-preserving within `connectors/portal-record-targets.json`. Atomic history replacement, package-stale marking and operational audit are separate effects. The current response shows the choices/count/last five summaries; private download preserves all original entries at an exact head. API, browser and current-code inspector share full request/record/prefix/plan-body checks, including original UTF-8 byte lengths. Export returns the actual bytes whose complete history was checked, without rereading a different copy after validation.

## Private preservation and Node inspection

The history includes full observed metadata bodies, actors, rationales and possible personal contact information. Session storage and downloaded JSON are private plaintext artifacts, not encrypted backups. Preserve external file hashes, original CSV/dialect/manifest files, predecessor declarations, all selected original publication attempts and the current installation's software/configuration/data snapshots separately. A selection export contains their pins, not every original file or an executable environment. Local unsigned hashes do not authenticate the author or independently prove a scientific assertion.

```powershell
node packages/core/dist/portalRecordCli.js inspect --history ./private-portal-record-history.json --sha256 <external-file-sha256>
```

This current trusted Node inspector checks the external file proof, strict complete structure and every retained request/prefix/record/plan/body proof, then rechecks input/current software identities. It reports the checked selection prefix and retained target choices. It does not reopen original sources/attempts, execute retained code, rerun remote RDF admission, contact portals, grant approval or publish anything. No invocation of this new inspector has been performed by the agent.

## Bounds and remaining verification

| Boundary | Implemented bound |
|---|---|
| Original CSV per selected job | 64 MiB, through the existing checked original-source reader |
| Original request/result | 1 MiB each |
| Remote response/baseline or original piveau Turtle | 2 MiB each |
| Plan / selection request / complete history | 4 MiB / 6 MiB / 16 MiB |
| Complete per-attempt selection/binding/baseline snapshot | 16 MiB |
| Selection history / current recent summaries | 32 changes / last 5 |
| Automatic original-attempt selection / CKAN inventory | 100 entries / 100 resources |
| Actor / rationale | 200 / 2,000 characters |
| Feature admission | 2 computations/responses; 120-second cooperative deadline |
| Shared record-lock admission | 64 outstanding; 120-second wait limit |
| RDF comparison | 10,000 triples, 128 blank nodes, 50,000 search work units, 2-second search budget |

The RDF search budget excludes parsing and setup; size/deadline limits do not establish measured CPU/memory guarantees. Feature reservations remain held until both computation and response settle. HTTP destruction does not preempt synchronous work or an admitted write.

Final-window verification must cover the full original-upload → reviewed successor → declared predecessor → explicit selection → new approvals → existing-record publication → readback → repeated update → private preservation/recovery flow for both providers. Include changed destinations/source/declarations, uncertain effects, external edits, additional distributions, own-ID legacy behavior, bounded blank-node graphs, corruption, authorization, concurrency, browser lost responses and Node/Docker operation. Whole-tool acceptance and independent evaluation remain open. See the [implementation record](../research/portal-record-updates-implementation-2026-11-05.md).
