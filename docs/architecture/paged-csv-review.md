# Source-bound paged CSV review workspaces

**Unreleased after 1.145.0; new runtime, browser, persistence, replay and Docker checks deferred.** This connects the individual-review path to bounded browser pages and a server-retained working journal. It follows [paged job discovery](paged-job-inventory.md) and [source-bound upload admission](bound-job-uploads.md). Existing CSV applicability, preparation, execution, review policy, semantic validation and publication gates remain authoritative.

## Normal review and classic drafts

The later [server-side resumption and journal-export extension](csv-review-resumption.md) adds original-owner discovery independently of browser notes and complete job labels, deliberate reopening, a proposal-page-independent workspace observation and complete source/head-bound private journal exports. It does not change original pending decisions, classic-draft access or final submission gates. Its new runtime behavior is separately unverified.

The normal workbench reads original suggestions in pages of 25, with explicit 1/10/25/50-row selection. Original values, positional column/row identities, rule names and confidence are preserved. Oversized pages fail visibly; reducing page size reads fewer complete proposals, never abbreviated values. No entire suggestion array or complete decision set is transferred to the browser in this mode.

First explicitly create a workspace for the current source. Accept, reject or leave pending on each visible page, edit proposed values with an explanation, and **save the page as a draft**. Page acceptance affects eligible proposals on that page only; proposals requiring individual review retain their existing pending/explicit state. Page rejection is an explicit choice on the displayed originals. Save also preserves unfinished choices and notes. Saved drafts do not start CSV processing or become publication approval.

The footer reports pending choices across the saved workspace. Final submission is available only when every original suggestion has one explicit decision and the current page has no unsaved edits. The user confirms that complete source/head and submits once. The server compiles decisions in original suggestion order and runs the existing executor's source/preparation/decision/CSV applicability checks. It never substitutes false for an unreviewed suggestion in this new path.

The **classic complete editor** remains explicitly selectable for existing tab-local and server `csv-review` drafts. Its original full-read/full-submit limits remain. Classic and paged draft formats are separate; no automatic partial conversion or data overwrite occurs. Explicit navigation to a stored classic CSV draft opens its editor with the existing unsaved-input guard. Metadata, modeling, portal forms and their drafts keep their own state.

## Source and completed-ledger observation

Before exposing a page, the API reads and structurally validates the entire bounded proposal file, checks all original IDs for uniqueness and computes exact source/proposal byte hashes. The source revision is SHA-256 of UTF-8:

```text
JSON.stringify([jobId, {bytes: suggestionBytes, sha256: suggestionHash},
  {bytes: originalCsvBytes, sha256: originalCsvHash}])
```

An in-process single-source cache can reuse original proposals/CSV hashes and the completed ledger when their job/status/file metadata still match. Current manifest/execution policy observations remain separate. This is a working view, not a fresh byte rehash or atomic snapshot of every file per GET. Final submission deliberately bypasses this cache, freshly reads the complete source and replays the complete journal.

Completed jobs read the actual `provenance/review-decisions.json` ledger. Before returning any page, require one structurally valid unique decision per original ID, with no omission or foreign ID. Preserve optional actual values, rationales and applied flags. Ignore any embedded proposal `accepted`/`reviewDecision` fields; they do not become saved decisions. A completed page uses actual ledger values, not a workspace's older draft.

Managed execution must still match current implementation, original CSV and job metadata before editing. The policy records the managed job's actual retained local/Zeebe engine. A committed completion intent is treated as processing even if the convenience manifest temporarily still says awaiting review. Legacy unmanaged jobs retain their existing executor admission rules.

## Private retained journal and browser recovery

API controls live under `.csv-review-workspaces/<workspaceId>` in the owned data directory, outside ordinary scientific output. The original `intent.json` binds source hashes/count, implementation/engine, fixed workspace UUID, creation time and server-derived actor. Personal-principals mode permits that original account; local/shared-token mode explicitly retains installation-shared semantics. Write routes require steward/admin permission. Accounts and roles cannot be supplied in request bodies.

Every page save uses a fresh pre-retained request UUID and exact current journal revision. The API appends an exclusive immutable `changes/00000001.json` record containing sequence, previous SHA-256, original request/body hash, actor/time and complete displayed-page draft entries in original order. Each record is flushed; its bytes become the next revision. Pending nulls remain pending. A conflicting head/source/request cannot replace another user's or tab's newer edits.

Exact-ID/body repetition returns the known acknowledgement without another change record. A different body under an existing ID conflicts. The working cache retains at most two workspace views, checks header/namespace/last cached record and validates every new suffix. It does not rehash older cached prefix files on every page read. A fresh full replay is mandatory before submission; malformed, missing, contradictory, symbolically linked or partial prefixes fail closed. New immutable files use a dedicated exclusive, flushed, single-link checked writer with the review domain's actual limits. No purge, overwrite, implicit repair or API ownership recovery occurs.

The browser scopes workspace notes and per-request entries by API base, original principal/shared scope and job. Workspace history prevents a new explicit selection from erasing older identifiers. Requests are retained **before POST** under distinct UUID keys, including exact edits or completion intent and their canonical hash. A lost response, timeout or invalid result remains unresolved. The user can inspect state, export the private JSON, explicitly resend the exact request or remove only its local note. Removing a note cancels nothing on the API. localStorage is not a distributed lock or independently authenticated archive.

Unsaved page inputs have a bounded sessionStorage copy and explicit matching-revision restoration. A different head/source/page cannot be silently restored over newer values. Private JSON exports can contain custom CSV values and rationale text. Confirmed page saves and confirmed final admission survive a subsequent read failure; that failure is reported separately. None of these recovery controls automatically POST or approve anything.

## Final admission and unknown responses

The final request binds workspace/source/journal revisions, UUID and explicit confirmation. Under the workspace lock, the API freshly replays every journal record, verifies every source ID and builds exactly one normalized decision per original proposal. The existing executor then acquires its job lock, checks original source/proposal proof and prepared files, validates the whole decision set, checks CSV applicability and enforces the retained-submission size bound.

Only after those checks, a callback retains `submission.json` and `dispatch-start.json` immediately before the existing sealed review intent. The executor receipt contains a six-field `reviewWorkspace` binding: workspace ID, request ID/hash, source revision, journal revision and complete decision hash. An identical review submitted through another workspace therefore cannot establish this request's admission. Personal actor fields stay in the private journal/compiled intent/audit; the portable executor binding contains no additional account profile.

The existing executor copies its review submission to `provenance/review-submission.json`, so that binding follows the evidence package. Actual decisions continue into the original provenance/CSV writers and their receipts. Ordinary legacy/automatic submissions do not receive a workspace binding. The shared retained-submission reader/writer ceiling becomes 128 MiB; ordinary legacy HTTP admission remains 10 MB. Review-bound offline replay proposal/manifest/count bounds are aligned to the new review envelope without changing its review/CSV comparison method. Other staged-writer/package budgets remain independent and can still refuse oversized processing.

Once dispatch exists, this workspace never calls executor submission again. A matching durable receipt can establish admission after a lost controller return; the controller-return receipt is a separate historical evidence class. Both are distinct from HTTP delivery, worker execution and final processing success. A crash after dispatch but before a matching sealed intent remains unconfirmed and requires inspection. Before-dispatch exact continuation can reuse only the fully verified existing compiled intent; torn files are not replaced.

If full review validation fails **before any dispatch prefix is created**, the API returns an exact-request-bound `submissionNotStarted` refusal. The client may release that pending local request and correct saved drafts. This does not claim that unrelated pending execution controls had no effect. Partial storage failures or any retained dispatch keep uncertainty. Authentication/audit outcomes remain separate; no transaction across journal, executor, operational audit, archive and portal is asserted.

## Endpoints and bounds

| Endpoint | Scope |
|---|---|
| `GET /api/jobs/:jobId/review-pages` | Original source page; optional source revision, offset and limit. No workspace creation. |
| `GET /api/jobs/:jobId/review-workspaces/:workspaceId` | Owner-bound draft page and current admission observation. Optional request ID/hash pair reconciles one exact request. |
| `POST /api/jobs/:jobId/review-workspaces/:workspaceId` | Explicit source-bound creation/reconciliation under the fixed workspace UUID. |
| `POST …/changes/:requestId` | Exact-head page draft append/reconciliation. No processing. |
| `POST …/submit/:requestId` | Explicit complete-review admission/reconciliation through the existing executor. |

- Original proposals at most **128 MiB / 250,000 entries**, original CSV **64 MiB**; complete ledger, compiled and sealed review records each at most **128 MiB**. Independent artifact/writer/replay/software limits still apply; not every maximum-size combination is guaranteed to complete.
- Complete page at most **8 MiB**, **1–50 proposals**. Change request at most **2 MiB** after existing global 10-MB JSON admission. Values are not truncated to fit.
- At most **1,000 retained workspaces**, **20,000 change records / 128 MiB journal bytes per workspace**, two active source/workspace operations and one original-source cache. No automatic retention cleanup. Page size and number of revisits affect journal capacity; finite quotas are not an unlimited-review guarantee.
- Cooperative server operation deadline **120 seconds**; browser reads **125 seconds**, writes **180 seconds**. Client disconnect does not undo retained server work. Files/JSON/maps/CSV applicability and normalized decision arrays can still require substantial server memory; parsing/CPU/total RSS/global disk use are not bounded by response quotas.
- Browser discovery guards inspect at most 4,096 storage keys, up to 20 workspace notes and 40 outstanding request entries per namespace in ordinary admission. No cross-tab CAS/global browser-memory/power-loss guarantee is claimed. Classic mode retains its old complete-array/sessionStorage behavior and limits.

Full data snapshots/preservation include the private subtree under their existing independent bounds. New snapshot/restoration/replay behavior, interruptions, limits, cross-tab/access transitions, source equality, actual output equivalence and complete Node/Docker CSV-to-portal operation remain unexecuted as verification. See the [implementation record](../research/paged-review-implementation-2026-11-04.md); final acceptance is scheduled for 23–30 November 2026.
