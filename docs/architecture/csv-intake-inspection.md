# Local CSV intake inspection before job creation

Status: **Unreleased implementation, 5 November 2026; new parser extraction, worker, browser, cancellation, source-binding, limits and Node/Docker behavior unverified.** Compilation/static file inspection is separate from functional acceptance. Tests remain deferred to 23–30 November.

## Connected upload workflow

The separate [original CSV change comparison](csv-change-comparison.md) can also compare the incoming file with an explicitly selected earlier original upload. It shares lexical parser policy and adds no automatic source lineage, model transfer or approval. When both current reports exist, their incoming source proofs must agree before upload preparation.

The upload form now offers an optional **Check CSV structure first** action for the actual selected file and delimiter option. A disposable local browser worker reads and hashes the complete file, checks UTF-8 decoding, CSV syntax and equal field counts across every logical record, then returns a small text sample. It creates no API request, job, domain approval or publication operation. The ordinary upload remains available without an inspection; the API remains the authoritative intake processor.

The bilingual panel shows the selected/detected separator, UTF-8/BOM observation, complete data-record/column counts, repeated/empty source-header labels, first ten data records and first twenty columns. Values stay strings, including leading zeros and empty strings. Original labels and unique internal keys are displayed separately by original column position. Display shortening is explicit, with original UTF-16 lengths; shortening never modifies the selected file, upload or later review values. A valid result means structurally read within this method, not semantic correctness, data quality, successful execution or publication permission.

The result belongs to the exact `File` object, delimiter option and API/account/credential-role context. Changing those inputs, resetting the result or unmounting aborts the prior read and discards its result. A second inspection does not run concurrently in the same hook. The selected file cannot be replaced while the actual upload is busy.

While the worker is running or a current inspection reports actual invalid UTF-8/CSV/width/empty input, the upload action is disabled. Correct the file/selected delimiter, inspect again or explicitly clear the local report. Clearing grants no source validity: the ordinary server parser still checks the upload. Exceeded preview budgets and unavailable/unsupported/timed-out workers remain **unconfirmed**, rather than invalid CSV or a passing check; ordinary upload remains possible within its own limits.

## Actual bytes and explicit options

The worker hashes every original byte before parsing. The checked report carries original length/SHA-256 and the selected delimiter option. Before retaining a new fixed-ID upload request or sending a selected original request again, the existing upload client rereads/re-hashes the actual file and compares any current inspection proof. A mismatch refuses locally before creating a new request note or making the POST. The ordinary source-bound API independently compares the actual multipart source again. An automatic browser detection does not silently change the selected `auto` option to an explicit delimiter.

The preflight is not inserted into the version-1 upload request, accepted execution state, approval ledger or scientific output as authoritative evidence. Its optional private JSON download is `sodpub-csv-intake-local-copy-1`, containing selected-file metadata, the checked inspection and its narrow scope. It can contain data excerpts; the user explicitly chooses a private download. File metadata does not replace the byte proof, and this local copy does not establish a job submission, preserve the original CSV or capture a complete executable environment.

## Shared parser policy and browser boundary

`csvDialect.ts` extracts the existing UTF-8/BOM decoding, four-delimiter 50-logical-record scoring, separator validation and structural parser options into pure shared code. The Node `csv.ts` facade retains its existing native `csv-parse/sync` adapter, complete-row materialization, exact width refusal, unique internal keys and writers. Existing parser callers/error exports remain available. No new encoding conversion, separator, quote policy, value trimming or inferred datatype is added.

The worker imports the browser synchronous distribution of the **existing core-owned csv-parse dependency**. It shares those pure policies and the same `uniqueNames` function. A callback visits all complete logical records while discarding full row arrays after checking, retaining only counts, the bounded header and ten bounded display rows. The ordinary Node parser keeps its previous complete-array behavior. Node/browser equivalence is intended from shared policy and the same locked library, but remains unexecuted and requires final-window evidence.

Browser delimiter sampling has a record budget; if any candidate exceeds it, sampling remains limited instead of declaring that candidate invalid or silently choosing a fallback as a complete check. Actual quoted newlines remain part of logical records. When full inspection completes, width failure is reported after parser settlement, preserving the original preference for a CSV syntax failure over a prior width mismatch.

## Finite bounds and outcomes

| Boundary | Implemented bound |
|---|---|
| Original file | 64 MiB, independently checked in client and worker |
| Logical record | csv-parse `max_record_size` budget 2 MiB; applies to preview sampling/reading, not a new Node upload limit |
| Complete inspection | 1,000,000 data records; 2,000 columns |
| Display sample | First 10 data records × first 20 columns |
| Display text | At most 128 UTF-16 units per value; 96 per header/key, preserving complete surrogate pairs |
| Worker report | 256 KiB UTF-8 JSON; strict shared response shape, source length, selected option and request ID |
| Browser deadline | 120 seconds across file read, hash, sample detection and full check; terminate the dedicated worker on timeout/abort/result |

Source bytes, decoded strings and parser buffers require memory beyond the response size. Worker termination is not a measured host-memory guarantee; browser resource release and simultaneous maximum inputs remain unverified. This action uses no application HTTP slot or retained computation queue. Worker assets still need to load normally from the frontend origin; unavailable capabilities leave a visible unconfirmed result.

The server retains its existing intake/recovery policy and separate request/source/actor/implementation binding. Existing source software fingerprints include the new shared module through the complete core inventory. A changed implementation does not authorize replay of old pending work. Preserve old evidence/software and use the existing explicit unchanged-source/review/recovery rules.
