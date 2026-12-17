import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { parseCsvBuffer, type ParsedCsv } from "./csv.js";
import { createStudyAllocation, scoreStudyRepair } from "./studyScoring.js";
import { freezeStudy, verifyStudy, createStudyObservationTemplate, writeStudyJson } from './studyBundle.js';
import { analyzeStudy } from './studyAnalysis.js';
import { createStudyRatingSheet } from './studyRatings.js';
import { createMappingRatingSheet, captureStudyMappings, scoreStudyMappings, scoreMappingReview } from './studyMapping.js';
import { readStudyJson } from './studyBundle.js';

const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const table = (csv: ParsedCsv) => ({ header: csv.sourceHeader ?? csv.header, rows: csv.rows.slice(1) });
try {
  const args = process.argv.slice(2);
  if (args[0] === "allocate" && args.length === 2) {
    console.log(JSON.stringify(createStudyAllocation(args[1]), null, 2));
  } else if (['init-mapping-ratings', 'capture-mappings'].includes(args[0]) && args.length === 4) {
    const bytes = await readFile(args[1]);
    const result = args[0] === 'init-mapping-ratings' ? createMappingRatingSheet(bytes, args[2]) : captureStudyMappings(bytes, args[2]);
    console.log(JSON.stringify({ status: args[0] === 'init-mapping-ratings' ? 'unrated-template-created' : 'captured', ...await writeStudyJson(args[3], result) }, null, 2));
  } else if (args[0] === 'score-mapping-review' && args.length === 6) {
    const reference = await readFile(args[1]);
    const source = await readFile(args[2]);
    const review = await readFile(args[3]);
    const csvw = await readFile(args[4]);
    const report = { ...scoreMappingReview(readStudyJson(reference), source, readStudyJson(review), csvw),
      referenceSha256: hash(reference), reviewSha256: hash(review) };
    console.log(JSON.stringify({ status: report.status, ...await writeStudyJson(args[5], report) }, null, 2));
  } else if (args[0] === 'score-mappings' && args.length === 5) {
    const reference = await readFile(args[1]);
    const bytes = await readFile(args[2]);
    const capture = args[3] === '--no-capture' ? null : await readFile(args[3]);
    const captureValue = capture === null ? null : readStudyJson(capture);
    if (capture !== null && captureValue === null) throw new Error('A captured file must contain a mapping capture; use --no-capture for explicit absence');
    const report = { ...scoreStudyMappings(readStudyJson(reference), bytes, captureValue),
      referenceSha256: hash(reference), captureSha256: capture === null ? null : hash(capture) };
    console.log(JSON.stringify({ status: report.status, ...await writeStudyJson(args[4], report) }, null, 2));
  } else if (args[0] === 'init-ratings' && args.length === 5) {
    if (!/^(0|[1-9][0-9]*)$/.test(args[3])) throw new Error('row-id-column must be a zero-based nonnegative integer');
    const sheet = createStudyRatingSheet(await readFile(args[1]), args[2], Number(args[3]));
    console.log(JSON.stringify({ status: 'unrated-template-created', ...await writeStudyJson(args[4], sheet) }, null, 2));
  } else if (args[0] === 'freeze' && args.length === 2) {
    console.log(JSON.stringify(await freezeStudy(args[1]), null, 2));
  } else if (args[0] === 'verify' && args.length === 2) {
    const study = await verifyStudy(args[1]);
    console.log(JSON.stringify({ status: 'verified', evidenceKind: study.config.evidenceKind, freezeSha256: study.freezeSha256, plannedRuns: study.frozen.allocation.assignments.length }, null, 2));
  } else if (args[0] === 'init-runs' && args.length === 3) {
    const study = await verifyStudy(args[1]);
    console.log(JSON.stringify({ status: 'templates-created', ...await writeStudyJson(args[2], createStudyObservationTemplate(study)) }, null, 2));
  } else if (args[0] === 'analyze' && args.length === 4) {
    const report = await analyzeStudy(args[1], args[2]);
    console.log(JSON.stringify({ status: report.status, evidenceKind: report.evidenceKind, ...await writeStudyJson(args[3], report) }, null, 2));
  } else if (args[0] === "score" && args.length === 4) {
    const referenceBytes = await readFile(args[1]);
    const sourceBytes = await readFile(args[2]);
    const original = table(parseCsvBuffer(sourceBytes));
    let improved = null;
    let outputSha256 = null;
    let outputIssue: string | undefined;
    if (args[3] !== "--no-output") {
      // A missing/unreadable path is an execution error; malformed retained output is an observation.
      const outputBytes = await readFile(args[3]);
      outputSha256 = hash(outputBytes);
      try { improved = table(parseCsvBuffer(outputBytes)); }
      catch (error) { outputIssue = error instanceof Error ? error.message : String(error); }
    }
    const score = scoreStudyRepair({ original, improved, reference: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(referenceBytes)), sourceSha256: hash(sourceBytes), outputIssue });
    console.log(JSON.stringify({ ...score, referenceSha256: hash(referenceBytes), outputSha256 }, null, 2));
    process.exitCode = score.status === "scored" ? 0 : 1;
  } else throw new Error("Usage: studyCli score-mapping-review <reference.json> <source.csv> <review.json> <csvw.json> <new-report.json> | allocate <seed> | init-ratings <source.csv> <dataset-id> <row-id-column> <new-sheet.json> | init-mapping-ratings <source.csv> <dataset-id> <new-sheet.json> | capture-mappings <source.csv> <dataset-id> <new-capture.json> | score-mappings <reference.json> <source.csv> <capture.json|--no-capture> <new-report.json> | score <reference.json> <original.csv> <output.csv|--no-output> | freeze <manifest.json> | verify <manifest.lock.json> | init-runs <manifest.lock.json> <new-observations.json> | analyze <manifest.lock.json> <observations.json> <new-report.json>");
} catch (error) {
  console.error(JSON.stringify({ status: "error", error: error instanceof Error ? error.message : String(error) }));
  process.exitCode = 2;
}
