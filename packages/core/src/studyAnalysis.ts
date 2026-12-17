import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { scoreStudyRepair } from './studyScoring.js';
import { verifyStudy, readStudyFile, readStudyJson, studyHash, studyTable, studyAssert, studyObject, studyText,
  type StudyCondition, type VerifiedStudy } from './studyBundle.js';

type Score = ReturnType<typeof scoreStudyRepair>;
const sections = ['overall', 'headers', 'cells', 'naturalDefects', 'seededDefects'] as const;
const rates = ['repairPrecision', 'repairRecall', 'introducedErrorRate'] as const;
const counts = ['targets', 'actualChanges', 'assessedChanges', 'ambiguousTargets', 'ambiguousChanges', 'knownDefects', 'correctRepairs',
  'incorrectChanges', 'acceptableNonRepairChanges', 'previouslyCorrectTargets', 'introducedErrors'] as const;
type Row = {
  runId: string; participantId: string; datasetId: string; datasetSlot: string; condition: StudyCondition; taskOrder: number;
  status: 'missing' | 'not-started' | 'completed' | 'timed-out' | 'failed'; outcomeReason: string | null;
  timing: { elapsedSeconds: number | null; pauseSeconds: number | null; taskSeconds: number | null; activeReviewSeconds: number | null };
  sourceSha256: string; referenceSha256: string; outputSha256: string | null;
  repair: Score | null; supplementalEvidence: Array<{ file: string; sha256: string }>; observerNotes: string | null;
};
const optionalDuration = (value: unknown) => value === null || typeof value === 'number' && Number.isFinite(value) && value >= 0;
const timestamp = (value: unknown) => {
  studyAssert(studyText(value) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value, 'timestamps must be valid UTC ISO strings with milliseconds');
  return Date.parse(value);
};
const distribution = (values: Array<number | null>) => {
  const defined = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
  const n = defined.length;
  return { defined: n, missing: values.length - n, median: n ? n % 2 ? defined[(n - 1) / 2] : (defined[n / 2 - 1] + defined[n / 2]) / 2 : null,
    min: n ? defined[0] : null, max: n ? defined[n - 1] : null };
};
function summarize(rows: Row[]) {
  const scored = rows.filter((row) => row.repair?.status === 'scored');
  return {
    planned: rows.length, observed: rows.filter((row) => ['completed', 'timed-out', 'failed'].includes(row.status)).length,
    missing: rows.filter((row) => row.status === 'missing').length, notStarted: rows.filter((row) => row.status === 'not-started').length,
    completed: rows.filter((row) => row.status === 'completed').length, timedOut: rows.filter((row) => row.status === 'timed-out').length,
    failed: rows.filter((row) => row.status === 'failed').length, scored: scored.length, unscorable: rows.filter((row) => row.repair?.status === 'unscorable').length,
    elapsedSeconds: distribution(rows.map((row) => row.timing.elapsedSeconds)),
    taskSeconds: distribution(rows.map((row) => row.timing.taskSeconds)), activeReviewSeconds: distribution(rows.map((row) => row.timing.activeReviewSeconds)),
    // No pooled ratio: each run has its own denominator; retain counts alongside distributions.
    repair: Object.fromEntries(sections.map((section) => [section, {
      counts: Object.fromEntries(counts.map((count) => [count, scored.length ? scored.reduce((total, row) => total + row.repair!.scores![section][count], 0) : null])),
      ...Object.fromEntries(rates.map((rate) => [rate, distribution(rows.map((row) => row.repair?.scores?.[section][rate] ?? null))])) as Record<typeof rates[number], ReturnType<typeof distribution>>
    }]))
  };
}
const group = (rows: Row[], fields: Array<'condition' | 'participantId' | 'datasetId' | 'taskOrder' | 'status'>) => {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const key = JSON.stringify(fields.map((field) => row[field]));
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups.values()].map((items) => ({ ...Object.fromEntries(fields.map((field) => [field, items[0][field]])), ...summarize(items) }));
};

async function analyzeRecords(study: VerifiedStudy, value: unknown, directory: string) {
  studyAssert(studyObject(value) && value.schemaVersion === 'sodpub-study-observations-1' && value.freezeSha256 === study.freezeSha256
    && value.evidenceKind === study.config.evidenceKind && Array.isArray(value.runs), 'observation version, evidence kind or freeze hash mismatch');
  const records = new Map<string, Record<string, unknown>>();
  const expected = new Set(study.frozen.allocation.assignments.map((item) => item.participantId + '-' + item.datasetId));
  for (const run of value.runs) {
    studyAssert(studyObject(run) && studyText(run.runId) && expected.has(run.runId), 'unknown run ID');
    studyAssert(!records.has(run.runId), 'duplicate run ID; retain reruns in a separate collection');
    records.set(run.runId, run);
  }
  const rows: Row[] = [];
  for (const assignment of study.frozen.allocation.assignments) {
    const dataset = study.datasets.find((item) => item.slot === assignment.datasetId)!;
    const runId = assignment.participantId + '-' + dataset.slot;
    const run = records.get(runId);
    const row: Row = { runId, participantId: assignment.participantId, datasetId: dataset.datasetId, datasetSlot: dataset.slot,
      condition: assignment.condition as StudyCondition, taskOrder: assignment.taskOrder, status: 'missing', outcomeReason: null,
      timing: { elapsedSeconds: null, pauseSeconds: null, taskSeconds: null, activeReviewSeconds: null },
      sourceSha256: dataset.sourceSha256, referenceSha256: dataset.referenceSha256, outputSha256: null, repair: null, supplementalEvidence: [], observerNotes: null };
    if (run) {
      for (const key of ['participantId', 'datasetId', 'datasetSlot', 'condition', 'taskOrder', 'sourceSha256', 'referenceSha256'] as const)
        studyAssert(run[key] === row[key], runId + ': incorrect allocation or evidence binding: ' + key);
      studyAssert(['not-started', 'completed', 'timed-out', 'failed'].includes(String(run.status)), runId + ': invalid status');
      studyAssert(run.observerNotes === null || studyText(run.observerNotes), runId + ': invalid observer notes');
      studyAssert(Array.isArray(run.supplementalEvidence), runId + ': supplementalEvidence must be an array');
      row.status = run.status as Row['status']; row.observerNotes = run.observerNotes as string | null;
      if (run.status === 'not-started') {
        studyAssert(['startedAt', 'endedAt', 'pauseSeconds', 'activeReviewSeconds', 'outcomeReason', 'output', 'noOutputReason'].every((key) => run[key] === null)
          && Array.isArray(run.toolNamesAndVersions) && run.toolNamesAndVersions.length === 0 && run.supplementalEvidence.length === 0,
        runId + ': not-started records cannot contain observed outcomes');
      } else {
        studyAssert(Array.isArray(run.toolNamesAndVersions), runId + ': record actual tools');
        const actual = run.toolNamesAndVersions;
        const tools = study.config.conditions[row.condition].tools;
        studyAssert(actual.length === tools.length && actual.every((item) => studyObject(item) && tools.some((tool) => item.name === tool.name && item.version === tool.version))
          && new Set(actual.map((item) => (item as Record<string, unknown>).name)).size === actual.length, runId + ': actual tools differ from frozen condition');
        const start = timestamp(run.startedAt); const end = timestamp(run.endedAt);
        studyAssert(start >= Date.parse(study.frozenAt), runId + ': observed start precedes the freeze');
        const elapsed = (end - start) / 1000;
        studyAssert(elapsed >= 0 && optionalDuration(run.pauseSeconds) && optionalDuration(run.activeReviewSeconds), runId + ': invalid timing');
        const pause = run.pauseSeconds as number | null; const review = run.activeReviewSeconds as number | null;
        studyAssert(pause === null || pause <= elapsed, runId + ': pauses exceed elapsed duration');
        const task = pause === null ? null : elapsed - pause;
        studyAssert(review === null || review <= (task ?? elapsed), runId + ': review exceeds available duration');
        row.timing = { elapsedSeconds: elapsed, pauseSeconds: pause, taskSeconds: task, activeReviewSeconds: review };
        studyAssert(run.outcomeReason === null || studyText(run.outcomeReason), runId + ': invalid outcome reason');
        studyAssert(run.status === 'completed' || studyText(run.outcomeReason), runId + ': failures and timeouts need a reason');
        row.outcomeReason = run.outcomeReason as string | null;
        let improved = null; let outputIssue: string | undefined;
        if (run.output === null) {
          studyAssert(studyText(run.noOutputReason), runId + ': missing output requires an explicit reason');
          outputIssue = run.noOutputReason;
        } else {
          studyAssert(studyObject(run.output) && studyText(run.output.file) && studyText(run.output.sha256) && run.noOutputReason === null, runId + ': invalid output evidence');
          const bytes = await readStudyFile(directory, run.output.file);
          row.outputSha256 = studyHash(bytes);
          studyAssert(row.outputSha256 === run.output.sha256, runId + ': output hash mismatch');
          try { improved = studyTable(bytes); } catch (error) { outputIssue = error instanceof Error ? error.message : String(error); }
        }
        row.repair = scoreStudyRepair({ original: dataset.original, reference: dataset.reference, sourceSha256: dataset.sourceSha256, improved, outputIssue });
        for (const evidence of run.supplementalEvidence) {
          studyAssert(studyObject(evidence) && studyText(evidence.file) && studyText(evidence.sha256), runId + ': invalid supplemental evidence');
          studyAssert(studyHash(await readStudyFile(directory, evidence.file)) === evidence.sha256, runId + ': supplemental evidence hash mismatch');
          row.supplementalEvidence.push({ file: evidence.file, sha256: evidence.sha256 });
        }
      }
    }
    rows.push(row);
  }
  return rows;
}

export async function analyzeStudy(lockPath: string, observationsPath: string) {
  const study = await verifyStudy(lockPath);
  const bytes = await readFile(observationsPath);
  const rows = await analyzeRecords(study, readStudyJson(bytes), path.dirname(path.resolve(observationsPath)));
  const summary = summarize(rows);
  return {
    schemaVersion: 'sodpub-study-analysis-1', studyId: study.config.studyId, evidenceKind: study.config.evidenceKind,
    freezeSha256: study.freezeSha256, observationsSha256: studyHash(bytes), repairMethod: 'sodpub-reference-repair-1',
    status: summary.observed === 0 ? 'no-observations' : summary.observed < summary.planned ? 'partial' : 'complete-collection',
    interpretation: 'Descriptive pilot only. Counts and per-run medians/ranges retain missing and unscorable outcomes. Runs are clustered by participant and dataset; no significance test or causal effectiveness claim is made. Synthetic evidence is software verification only. Completion status is observer-reported, not verified portal publication.',
    manualAssessment: 'Metadata correctness, audit reconstruction and perceived control require independent ratings under the frozen instruments. Supplemental files are integrity-checked and retained, not automatically rated or aggregated.',
    summary, byCondition: group(rows, ['condition']), byParticipantCondition: group(rows, ['participantId', 'condition']),
    byDatasetCondition: group(rows, ['datasetId', 'condition']), byTaskOrderCondition: group(rows, ['taskOrder', 'condition']),
    byConditionStatus: group(rows, ['condition', 'status']), rows
  };
}
