import { createHash } from 'node:crypto';
import { readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCsvBuffer } from './csv.js';
import { createStudyAllocation, validateStudyReference, type StudyReference, type StudyTable } from './studyScoring.js';

export const studyHash = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');
export const readStudyJson = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
export const studyTable = (bytes: Uint8Array): StudyTable => { const csv = parseCsvBuffer(bytes); return { header: csv.sourceHeader ?? csv.header, rows: csv.rows.slice(1) }; };
export const studyAssert: (condition: unknown, message: string) => asserts condition = (condition, message) => { if (!condition) throw new Error('Study evidence: ' + message); };
export const studyObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export const studyText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
export type StudyCondition = 'A' | 'B' | 'C';
export type StudyTool = { name: string; version: string };
export type StudyManifest = {
  schemaVersion: 'sodpub-study-manifest-1'; studyId: string; evidenceKind: 'synthetic' | 'observed-pilot'; allocationSeed: string;
  protocolFile: string; analysisPlanFile: string; instrumentsFile: string;
  software: { version: string; sourceArchiveFile: string; dependencyLockFile: string };
  conditions: Record<StudyCondition, { tools: StudyTool[]; instructionsFile: string }>;
  datasets: Array<{ slot: string; datasetId: string; sourceFile: string; referenceFile: string; provenanceFile: string }>;
};
type Artifact = { file: string; sha256: string; bytes: number };
type Dataset = StudyManifest['datasets'][number] & { sourceSha256: string; referenceSha256: string; original: StudyTable; reference: StudyReference };
type Snapshot = { schemaVersion: 'sodpub-study-freeze-1'; manifest: Artifact; studyId: string; evidenceKind: StudyManifest['evidenceKind'];
  method: 'sodpub-study-analysis-1'; runtime: { node: string; dependencyLockSha256: string; modules: Array<{ name: string; sha256: string }> };
  files: Artifact[]; allocation: ReturnType<typeof createStudyAllocation> };

/** Evidence paths stay inside their collection directory, including resolved symlink targets. */
export async function readStudyFile(root: string, file: unknown): Promise<Buffer> {
  studyAssert(studyText(file) && !path.isAbsolute(file) && !file.includes('\\') && !file.includes(':') && !file.includes('\0')
    && file.split('/').every((part) => part !== '' && part !== '.' && part !== '..'), 'use a relative path within the evidence directory: ' + String(file));
  const base = await realpath(root);
  const resolved = await realpath(path.join(base, file));
  const relative = path.relative(base, resolved);
  studyAssert(relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative), 'evidence path leaves its directory');
  return readFile(resolved);
}

function validateManifest(value: unknown): StudyManifest {
  studyAssert(studyObject(value), 'manifest must be an object');
  studyAssert(value.schemaVersion === 'sodpub-study-manifest-1' && studyText(value.studyId) && studyText(value.allocationSeed), 'manifest version, study ID and seed are required');
  studyAssert(value.evidenceKind === 'synthetic' || value.evidenceKind === 'observed-pilot', 'declare synthetic or observed-pilot evidence');
  studyAssert(studyText(value.protocolFile) && studyText(value.analysisPlanFile) && studyText(value.instrumentsFile), 'protocol, analysis plan and instruments are required');
  studyAssert(studyObject(value.software) && studyText(value.software.version) && studyText(value.software.sourceArchiveFile) && studyText(value.software.dependencyLockFile), 'retain software version, source archive and dependency lock');
  studyAssert(studyObject(value.conditions) && Object.keys(value.conditions).sort().join(',') === 'A,B,C', 'this pilot requires conditions A, B and C');
  for (const id of ['A', 'B', 'C']) {
    const condition = value.conditions[id];
    studyAssert(studyObject(condition) && studyText(condition.instructionsFile) && Array.isArray(condition.tools) && condition.tools.length > 0, 'condition instructions and tools are required: ' + id);
    studyAssert(condition.tools.every((tool) => studyObject(tool) && studyText(tool.name) && studyText(tool.version)), 'record exact tool names and versions: ' + id);
    studyAssert(new Set(condition.tools.map((tool) => tool.name)).size === condition.tools.length, 'duplicate tools: ' + id);
  }
  studyAssert(Array.isArray(value.datasets) && value.datasets.length === 6, 'this pilot requires six dataset slots');
  studyAssert(value.datasets.every((dataset) => studyObject(dataset) && studyText(dataset.slot) && studyText(dataset.datasetId)
    && studyText(dataset.sourceFile) && studyText(dataset.referenceFile) && studyText(dataset.provenanceFile)), 'each dataset needs identity, source, reference and provenance/license evidence');
  studyAssert(value.datasets.map((dataset) => dataset.slot).sort().join(',') === 'D1,D2,D3,D4,D5,D6', 'dataset slots must be D1 through D6');
  studyAssert(new Set(value.datasets.map((dataset) => dataset.datasetId)).size === 6, 'dataset IDs must be distinct');
  return value as StudyManifest;
}

async function runtimeFingerprint() {
  const names = ['studyBundle.js', 'studyAnalysis.js', 'studyCli.js', 'studyScoring.js', 'studyRatings.js', 'studyMapping.js', 'semanticMapping.js', 'profiling.js', 'csv.js', 'naming.js'];
  return { node: process.versions.node,
    dependencyLockSha256: studyHash(await readFile(new URL('../../../package-lock.json', import.meta.url))),
    modules: await Promise.all(names.map(async (name) => ({ name, sha256: studyHash(await readFile(new URL(name, import.meta.url))) }))) };
}

async function snapshot(root: string, manifestFile: string) {
  const manifestBytes = await readStudyFile(root, manifestFile);
  const config = validateManifest(readStudyJson(manifestBytes));
  const artifacts = new Map<string, { descriptor: Artifact; content: Buffer }>();
  const retain = async (file: string) => {
    if (!artifacts.has(file)) {
      const content = await readStudyFile(root, file);
      studyAssert(content.length > 0, 'empty evidence file: ' + file);
      artifacts.set(file, { descriptor: { file, sha256: studyHash(content), bytes: content.length }, content });
    }
    return artifacts.get(file)!;
  };
  for (const file of [config.protocolFile, config.analysisPlanFile, config.instrumentsFile, config.software.sourceArchiveFile, config.software.dependencyLockFile,
    ...Object.values(config.conditions).map((condition) => condition.instructionsFile)]) await retain(file);
  const datasets: Dataset[] = [];
  for (const dataset of [...config.datasets].sort((a, b) => a.slot.localeCompare(b.slot))) {
    const source = await retain(dataset.sourceFile);
    const reference = await retain(dataset.referenceFile);
    await retain(dataset.provenanceFile);
    const original = studyTable(source.content);
    const judgments = validateStudyReference(readStudyJson(reference.content), original, source.descriptor.sha256);
    studyAssert(judgments.datasetId === dataset.datasetId, 'reference dataset ID does not match manifest: ' + dataset.slot);
    datasets.push({ ...dataset, sourceSha256: source.descriptor.sha256, referenceSha256: reference.descriptor.sha256, original, reference: judgments });
  }
  studyAssert(new Set(datasets.map((dataset) => dataset.sourceSha256)).size === 6, 'six distinct source snapshots are required; duplicated files are not six datasets');
  const runtime = await runtimeFingerprint();
  studyAssert(artifacts.get(config.software.dependencyLockFile)!.descriptor.sha256 === runtime.dependencyLockSha256, 'retained dependency lock differs from this checkout');
  const frozen: Snapshot = {
    schemaVersion: 'sodpub-study-freeze-1', studyId: config.studyId, evidenceKind: config.evidenceKind, method: 'sodpub-study-analysis-1',
    manifest: { file: manifestFile, sha256: studyHash(manifestBytes), bytes: manifestBytes.length }, runtime,
    files: [...artifacts.values()].map((artifact) => artifact.descriptor).sort((a, b) => a.file.localeCompare(b.file, 'en')),
    allocation: createStudyAllocation(config.allocationSeed)
  };
  return { frozen, config, datasets };
}

export async function writeStudyJson(file: string, value: unknown) {
  const bytes = Buffer.from(JSON.stringify(value, null, 2) + '\n', 'utf8');
  await writeFile(file, bytes, { flag: 'wx' });
  return { file: path.resolve(file), sha256: studyHash(bytes), bytes: bytes.length };
}

export async function freezeStudy(manifestPath: string) {
  const absolute = path.resolve(manifestPath);
  const { frozen } = await snapshot(path.dirname(absolute), path.basename(absolute));
  // Keep the lock alongside its manifest, so a copied evidence directory remains verifiable.
  const output = absolute.replace(/\.json$/i, '') + '.lock.json';
  return { status: 'frozen', evidenceKind: frozen.evidenceKind, plannedRuns: frozen.allocation.assignments.length,
    ...await writeStudyJson(output, { ...frozen, frozenAt: new Date().toISOString() }) };
}

export async function verifyStudy(lockPath: string) {
  const absolute = path.resolve(lockPath);
  const bytes = await readFile(absolute);
  const lock = readStudyJson(bytes);
  studyAssert(studyObject(lock) && lock.schemaVersion === 'sodpub-study-freeze-1' && studyObject(lock.manifest) && studyText(lock.manifest.file)
    && studyText(lock.frozenAt) && Number.isFinite(Date.parse(lock.frozenAt)) && new Date(lock.frozenAt).toISOString() === lock.frozenAt, 'invalid freeze record');
  const { frozen, config, datasets } = await snapshot(path.dirname(absolute), lock.manifest.file);
  const { frozenAt, ...retained } = lock;
  studyAssert(JSON.stringify(retained) === JSON.stringify(frozen), 'freeze mismatch: manifest, evidence, allocation, software or analysis runtime changed; retain a separate study batch');
  return { frozen, frozenAt: frozenAt as string, freezeSha256: studyHash(bytes), config, datasets };
}

export type VerifiedStudy = Awaited<ReturnType<typeof verifyStudy>>;
export function createStudyObservationTemplate(study: VerifiedStudy) {
  return {
    schemaVersion: 'sodpub-study-observations-1', evidenceKind: study.config.evidenceKind, freezeSha256: study.freezeSha256,
    runs: study.frozen.allocation.assignments.map((assignment) => {
      const dataset = study.datasets.find((item) => item.slot === assignment.datasetId)!;
      return { runId: assignment.participantId + '-' + dataset.slot, participantId: assignment.participantId, datasetSlot: dataset.slot,
        datasetId: dataset.datasetId, condition: assignment.condition, taskOrder: assignment.taskOrder,
        sourceSha256: dataset.sourceSha256, referenceSha256: dataset.referenceSha256,
        status: 'not-started', toolNamesAndVersions: [], startedAt: null, endedAt: null, pauseSeconds: null, activeReviewSeconds: null,
        outcomeReason: null, output: null, noOutputReason: null, supplementalEvidence: [], observerNotes: null };
    })
  };
}
