# Independent handoff of a retained dataset evidence archive

**Unreleased, begun 5 November and continued 6 November 2026. Source implementation; new API/browser/ZIP/filesystem/inspection/preparation/recovery/Node/Docker behavior unverified.** Functional verification remains scheduled for 23–30 November. This connects existing versioned archives to independent byte-level inspection and controlled private-copy preparation.

## Preserve the original artifacts

In **Versioned evidence archives**, select the retained version and explicitly save both:

1. Its existing ZIP download.
2. **Save original receipts for offline handoff**, the new private companion JSON.

The companion, format `sodpub-archival-case-1`, embeds the **exact original bytes** of `release.json` and `validation.json`, with length/SHA-256/canonical base64. It also pins the separately downloaded original ZIP. The receipt's original sorted file inventory, actor/rationale, historical source/approval/profile/dictionary bindings and retained validation outcome remain unchanged. Nothing is reconstructed by pretty-printing parsed original JSON. The companion's new observation time describes this read, not the original archive creation.

The browser verifies complete response type/length/hash and selected job/release/receipt/ZIP bindings, both embedded originals, decoded JSON relationships and inventory hash before offering a file. Job/access/revision changes abort/suppress stale results. Downloads are private explicit actions; offering them does not establish durable browser storage. Preserve the external companion SHA-256 from its filename alongside the matching ZIP.

The new auditor-or-higher read-only path is:

```text
GET /api/jobs/:jobId/releases/:releaseId/case
```

It checks the retained directory inventory, historical report and ZIP-byte proof using the existing archive reader; under the cooperating job lock it reads the pinned original receipt/report bytes. It returns `X-SODPUB-Case-SHA256`, `X-SODPUB-Receipt-SHA256`, `X-SODPUB-Archive-SHA256` and complete length. Unknown queries/invalid UUIDs are refused. Two feature-wide reservations cover computation **and** response settlement, with a ten-minute cooperative deadline. Disconnect/timeout does not prematurely free ongoing filesystem work. Existing inventory/hash helpers can settle only after their current bounded read; response destruction is not hard preemption.

This GET does not repeat ZIP entry decoding, execute current semantic validation, create an archive, mutate case files or contact a portal. Existing history/download contracts stay separate. The existing browser ZIP limit is 128 MiB; larger archives need a separately authorized direct existing ZIP download, not an assertion that the browser obtained them. Node inspection supports the full existing 512 MiB archive bound.

## Independent Node inspection

Use current trusted compiled SODPUB code and the two selected files:

```powershell
node packages/core/dist/archivalCaseCli.js inspect --companion ./case.json --sha256 <external-companion-sha256> --zip ./sodpub-output.zip
```

Inspection checks the external companion pin, both original files, strict receipt structure, inventory sum/order/hash, historical assessment/job/release/count bindings and exact full ZIP length/hash. It then checks every ZIP file's path, actual decompressed byte count, CRC and SHA-256 against the complete original receipt inventory. Extra/missing/duplicate files and inappropriate directory/file associations fail; a matching compressed-archive hash alone does not substitute for actual entry decoding.

The streaming reader implements a single-disk, stored-or-deflate profile for the existing SODPUB writer. It compares local and central names/flags/methods/sizes, complete nonoverlapping record coverage and optional signed/unsigned descriptors. ZIP64, encryption, split archives, unsupported methods, links/special-file attributes and unsupported path encoding are refused. The profile uses the record/descriptor structure described in [PKWARE APPNOTE 6.3.10](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT); it is not a general-purpose ZIP compatibility claim.

Payloads are streamed through the [Node 22 raw-deflate API](https://nodejs.org/docs/latest-v22.x/api/zlib.html#zlibcreateinflaterawoptions), checking actual output bounds and complete compressed consumption. Stored data follows the same hash/count checks. Files are never allocated at their declared expanded size. ZIP metadata and companion parsing still require bounded complete buffers and extra memory. CRC is a format check; SHA-256 pins bytes but does not establish author identity or semantic truth.

The inspector holds and rechecks the selected ZIP file, rechecks companion input/current trusted software proofs and reports actual checked counts plus runtime/software identity. It changes no input and executes no preserved source code, helper script, replay, portal request or validation engine. Exit 0 means this specified byte-level inspection completed; 1 means refusal/error. None of the new CLI modes, including help, has been invoked by the agent.

## Prepare a new private copy

```powershell
node packages/core/dist/archivalCaseCli.js prepare --companion ./case.json --sha256 <external-companion-sha256> --zip ./sodpub-output.zip --output ../new-private-case
```

Choose a private location outside source-control directories. The output must not exist, its parent chain must be plain directories, and it cannot be inside the current core package or an ancestor carrying API owner/maintenance/restore claims. No existing installation, API data or file is overwritten. The command first checks the original inputs completely, then creates a new directory with an original start record, exact companion/receipt/report, copied original ZIP and extracted `sodpub-output` files.

Extraction uses only receipt-bound paths under the new root, creates regular files exclusively and never recreates links or original executable modes. POSIX requests use directory mode 0700 and file mode 0600; actual OS/ACL policy remains separate. Names and contents are not normalized or repaired. Windows device names and ordinary case aliases fail before copying; complete actual-name/content checks also refuse filesystem representations that do not preserve the recorded inventory.

The copied ZIP, every extracted file, original inputs and current software are checked again before a separate `preparation-completed.json` is written. The command returns the completion file's actual byte count/SHA-256; preserve that external pin. Its prior start file remains. Failures retain partial files and, where possible, a separate failure observation; absence of completion is not success. There is no automatic cleanup, resume, claim recovery or source deletion. A failed attempt needs explicit inspection and a different new output directory for another preparation.

The prepared layout is:

```text
new-private-case/
  preparation-started.json
  preparation-completed.json
  case.json                  exact selected companion
  release.json               exact original receipt
  validation.json            exact original historical assessment
  sodpub-output.zip          exact selected original ZIP
  sodpub-output/             independently checked regular artifact files
```

## Inspect a prepared copy later

```powershell
node packages/core/dist/archivalCaseCli.js inspect-prepared --directory ../new-private-case --sha256 <external-completion-sha256>
```

This read-only mode checks the original completion pin, exact root layout, original start/companion/receipt/report bytes and their source bindings, complete ZIP contents, every current extracted filename/content and current trusted software. Changed/missing/extra files or inconsistent completion counts/scope fail. A later successful inspection is a new observation; it does not rewrite the original preparation outcome or assert that no one changed files between observations.

## Reproduction scope and limits

The copied scope is exactly the selected retained **output directory**, including whatever original CSV, decisions, ontology/model/provenance/export/connector evidence that particular version contains. It is not every job-root manifest, checkpoint, global queue, predecessor/target job, dependency, interpreter, source tree, installed library, external configuration/secret, object store or portal. The tool does not infer dependency closure or silently fabricate missing originals. Preserve full installation/data/runtime snapshots and separately referenced jobs as needed for the claimed replay.

The original assessment is retained evidence, not a new conformance result. An authenticated-principal-shaped historical receipt is not an independent signature. Private files can contain personal assertions and confidential original data; no redaction or public release is performed. Existing [review-bound CSV replay](reviewed-csv-replay.md) and [semantic RDF replay](semantic-rdf-replay.md) remain separate explicit workflows with their own complete inputs/software requirements. Extraction does not execute them or approve publication.

| Boundary | Implemented bound |
|---|---|
| Original receipt / historical assessment | 8 MiB each |
| Complete companion | 24 MiB |
| Compressed ZIP / complete expanded inventory | 512 MiB each |
| Regular files / source entries | Existing 10,000 / 20,000 |
| ZIP entries | 20,001, including the optional output-root directory |
| Central directory / fixed input/output chunk | 32 MiB / 64 KiB |
| Relative inventory path | Existing 512 UTF-16 units; no traversal/backslash/control/trailing-dot/space components |
| Preparation completion record | 2 MiB |
| CLI operation / feature read | Ten-minute cooperative deadline |

Metadata/JSON/base64/software inventories consume additional memory; ZIP copies plus extracted files consume additional disk space. These are implemented limits, not measured latency/memory/durability guarantees. Cooperating locks and new exclusive files do not provide distributed fencing or protection against a privileged external filesystem operator racing reads/writes. A whole-directory copy is not a transactional installation restore. Final-window ZIP, deflate, corruption, resource, browser, authorization, filesystem/platform, interruption and whole-replay acceptance remain open. See the [implementation record](../research/archive-case-handoff-implementation-2026-11-05.md).
