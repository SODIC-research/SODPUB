# Retained instance RDF exports

New Unreleased exports also retain a checked `software.json` inventory referenced by original evidence. Existing revisions keep original evidence without backfill. The [offline semantic replay tool](semantic-rdf-replay.md) distinguishes recorded/current software and compares against a complete restored namespace; the ordinary history panel retains its existing display scope. New sidecar/export/reader/replay functionality remains unexecuted by the agent.

The RDF export panel includes **Retained RDF exports**, with German and English labels. Choose **Load retained RDF exports** to inspect exports after a page reload. Loading does not generate RDF, replace receipts, refresh ZIPs or change reviews.

Each readable entry shows the revision, original confirming actor and timestamp, generator, triple/byte counts, Turtle SHA-256 and the explicitly retained joint acyclicity, incoming-source and/or connectivity policy, if any. Actor labels are supplied by reviewers; they are not authenticated identities. Entries are ordered by retained export time, newest first. At most 20 revisions are supported per job.

| Status | Meaning |
| --- | --- |
| Current and checked | The retained receipt and Turtle pass integrity checks, and their revision/hash match a freshly prepared export using the retained policy. |
| Superseded | Current generation can be checked but no longer matches the retained revision/hash, or its selected policy no longer passes. |
| Current state cannot be checked right now | Evidence is readable, but current source/model/mapping/target validation cannot finish. This does not establish that the export is current. |
| Export evidence or RDF damaged / unreadable | Files, checksum, policy evidence or required summary fields fail validation. Only the revision and failure status are shown. |

Status describes the moment of loading. A confirmed export with no extra joint acyclicity policy and one with the policy enabled can both be current for the same source state. Neither is automatically preferred or converted into the other.

Only current entries offer **Download checked retained RDF revision**. The existing download endpoint independently revalidates the source, active targets, reviews, retained policy and output hash. A later change can therefore block a download even while the displayed status still says current. A revision conflict clears the displayed history and asks the user to load again. Other download errors display an error; reload history to inspect the latest status. Superseded, unassessed and damaged entries have no current-download button. Historical artifacts remain retained in the job evidence/package workflow.

## API and implementation limits

`GET /api/jobs/:jobId/instance-rdf/history` requires `data-steward` or `admin`, a completed CSV review and returns `Cache-Control: no-store`. Its response has schema `sodpub-instance-rdf-history-1`, `total` and `entries` with `revision` and `status` (`current`, `stale`, `unassessed`, `damaged`). Valid summaries additionally include `actor`, `timestamp`, `triples`, `bytes`, `turtleSha256`, `generator` and optional `graphPolicy`.

The reader verifies receipts and Turtle within the job directory and checks current state under the existing ordered source/target locks. It prepares at most one live result per distinct retained policy, bounded by 20 retained revisions. If the target-lock context is unavailable, it reads retained evidence under the source metadata lock and reports valid entries as unassessed. It creates no directories when no exports exist. Currentness and checksum validation do not provide a cryptographic signature or external authenticity guarantee. Locks coordinate one API process.

See [generation and download](instance-rdf-export.md) and [joint acyclicity policy](combined-graph-policy.md).

Local build, service and browser results are recorded in the [verification record](../research/instance-rdf-history-verification-2026-10-15.md).
