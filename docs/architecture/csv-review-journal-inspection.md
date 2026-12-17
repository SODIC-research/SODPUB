# Independent offline inspection of retained CSV review journals

Status: **Unreleased source implementation, 4 November 2026; new inspection/CLI/filesystem/large-input/recovery/Node/Docker behavior unverified.** This completes a consumption path for the [private journal snapshot export](csv-review-resumption.md). Compilation and static file observations do not establish runtime or scientific acceptance.

## Preservation to interpretation

The server export preserves the complete private original intent, immutable change records and present compilation/dispatch controls. This separate Node command checks those original bytes and replays every journal record using explicitly supplied original CSV/proposal files, outside the running API. It needs neither an API access key nor a live job. It uses the current trusted SODPUB code and shared structural/edited-value rules; it does not execute code contained in the snapshot or independently validate the historical algorithm.

Preserve the downloaded snapshot's whole-file SHA-256 from the checked download separately. Keep the exact original `sodpub-output/original/dataset.csv` and `sodpub-output/provenance/suggestions.json`. A new tool run, manually edited file or later output is not a substitute for those original byte proofs. Preserve the separate executor `review-submission.json` when original sealed-receipt comparison is needed. That receipt is also copied into the output provenance after successful packaging.

The following is an **unexecuted operator recipe**, after building core:

```sh
node packages/core/dist/csvReviewJournalCli.js inspect \
  --snapshot private-review-journal.json \
  --snapshot-sha256 ORIGINAL_CHECKED_DOWNLOAD_SHA256 \
  --csv extracted/sodpub-output/original/dataset.csv \
  --proposals extracted/sodpub-output/provenance/suggestions.json
```

Add `--submission extracted/sodpub-output/provenance/review-submission.json` to compare an actual separately preserved sealed receipt. Arguments are strict named pairs; duplicate/unknown/missing arguments or an invalid lowercase SHA-256 pin are refused. Exit 0 means the supplied bounded inspection completed; invalid/incompatible/missing/changing evidence returns exit 1. Successful JSON is written to stdout only after all checks and final complete input rehashing. Save that report separately if required. The command creates no output directory, restores nothing and makes no request to an API, storage endpoint or portal.

## Checked chain

- Check the required external snapshot hash **before JSON interpretation**. Bind actual complete original CSV/proposal lengths and hashes to the original context/source revision. Validate the complete original proposal array and unique IDs; embedded accepted flags are discarded as source proposal data, not treated as decisions.
- Verify every retained UTF-8 file's original byte count and SHA-256, including whitespace/newlines/BOM. Enforce the fixed exact file namespace, original intent/change/control ordering, consecutive sequence and every previous-head link. Gaps, extras, duplicate files/request IDs and an unmatched final head are refused.
- Validate original intent owner/source/policy/request structure and each original page/request pin. Require exactly the corresponding original proposal IDs in order, actual page bounds, nullable choices and explanations for accepted custom values. Structural actor claims must remain in the same recorded principal/shared scope; this does not authenticate any person or credential.
- Reconstruct the complete final saved draft map. Check the exported decided/remaining counts. Distinguish accepted, rejected, explicit pending and untouched proposals; preserve custom empty strings and exact original rationale text in a deterministic final-state digest.
- Where present, compile the expected complete decision vector using the existing validator's rationale normalization and accepted custom-value rules. Check original compilation/header/request/decision bindings, exact dispatch proof and retained result/observation relationships. Partial/orphaned controls are not promoted to a complete journal.
- An optional separately supplied sealed receipt must match actual job/source/implementation, original six-field workspace binding, complete decision vector and any recorded sealed-receipt SHA-256. It establishes equality of that supplied receipt, not queue admission, preparation validity or output completion.
- Rehash **all** supplied original input files after inspection; any change refuses the report. No cached journal prefix is used.
- Observe the current complete compiled core/package/lock/licence inventory through the existing software-capture helper before and after inspection. Require matching complete software/runtime identities and report per-file lengths/hashes. Code bytes are observed, not executed from the snapshot or copied into the ordinary report. This requires the complete trusted build tree and retains the existing capture bounds (2,048 modules, 4 MiB per file, 16 MiB total software bytes).

The machine report is `sodpub-csv-review-inspection-1`, method `complete-original-journal-replay-1`. It retains actual input proofs, original job/workspace/source/head, original/observed implementation identities, engine, record/byte counts, final choice counts, control presence and the separately labeled historical submission observation. Raw custom values, rationales, personal display names and credential IDs are not copied into the ordinary report; they remain in the private original snapshot.

`inspectionSoftware` separately identifies the current trusted software files used for inspection, with Node/platform/architecture/timezone/locale observations. It preserves proof metadata, not installed dependency/interpreter bytes or the full executable environment. A version label alone does not identify all Unreleased builds. Preserve the matching actual software/dependency/runtime material through the separate installation-preservation workflow.

## Final draft-state digest

Visit **all original proposals in their original file order**. For each, append UTF-8 `JSON.stringify([suggestionId, state])` plus one LF to a SHA-256 stream. `state` is `null` for an untouched proposal, otherwise `[accepted, rationale, value]`, where `accepted` is exactly true/false/null and `value` is `['proposal']` when no edited value was saved or `['value', exactSavedString]` otherwise. Explicit pending differs from untouched; an explicit empty string differs from an absent edited value. Rationale text remains untrimmed in this draft-state digest; actual compiled decisions use the existing validator's trim rule separately. This is a local format-defined equality digest, not a signature or measured reviewer effort.

## Limits and interpretation

The same fixed source/journal bounds apply: snapshot **256 MiB**, original CSV **64 MiB**, original proposals **128 MiB / 250,000 suggestions**, journal **128 MiB / 20,000 records**, each change **2 MiB plus 64 KiB record overhead**, compiled/sealed receipt **128 MiB**, and other controls **64 KiB**. JSON structure, escaping, arrays and hashing require memory beyond the raw input lengths; simultaneous maxima are not proven to fit a specific host. Reads refuse changed/unsupported files; the 120-second default signal is cooperative, including between bounded filesystem/JSON phases, and is not hard preemption of synchronous parsing or an existing file-read helper. No performance or maximum-size claim has been measured.

The report deliberately leaves authenticity, current server state, execution admission/completion, preparation revalidation and CSV application unassessed. It does not contact the queue, infer publication permission, evaluate data quality, produce a ranking, restore a live workspace or verify the improved CSV. The original snapshot's accepted-admission field remains a **historical observation**. A supplied sealed receipt can exist before a queue-intent commit; file equality alone cannot establish that commit. Use the actual owned installation/queue evidence for current operations and [review-bound CSV replay](reviewed-csv-replay.md) for the separate output/software comparison. Review choice counts are not empirical participant outcomes or independently validated human judgments.
