import { mkdir, readFile, writeFile, copyFile, readdir, lstat, rename, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import path from "node:path";
import archiver from "archiver";
import { PipelinePaths, SodpubJobManifest } from "./types.js";
import { withJsonFileAccess, writeAtomicJson } from './atomicJson.js';
import { isJobManifest, JOB_MANIFEST_BYTE_LIMIT } from './jobManifest.js';
import { readCheckpointBytes } from './pipeline/checkpointFiles.js';
import { captureArtifactWrite, captureArtifactDirectory } from './pipeline/artifactWrites.js';

export const ensureDir = async (dir: string) => {
  await captureArtifactDirectory(dir, () => mkdir(dir, { recursive: true }));
};

export const safeJsonWrite = async (filePath: string, value: unknown) => {
  await ensureDir(path.dirname(filePath));
  await captureArtifactWrite(filePath, () => writeFile(filePath, JSON.stringify(value, null, 2), "utf-8"));
};

export const readJson = async <T>(filePath: string): Promise<T> => {
  return withJsonFileAccess(filePath, async () => JSON.parse(await readFile(filePath, "utf-8")) as T);
};

export const createPipelinePaths = (baseDir: string, jobId: string): PipelinePaths => {
  const jobDir = path.join(baseDir, jobId, "sodpub-output");
  return {
    jobDir,
    originalDir: path.join(jobDir, "original"),
    improvedDir: path.join(jobDir, "improved"),
    metadataDir: path.join(jobDir, "metadata"),
    provenanceDir: path.join(jobDir, "provenance"),
    validationDir: path.join(jobDir, "validation"),
    reportDir: path.join(jobDir, "report"),
    graphDir: path.join(jobDir, "graph"),
    originalCsvPath: path.join(jobDir, "original", "dataset.csv"),
    improvedCsvPath: path.join(jobDir, "improved", "dataset_improved.csv"),
    packagePath: path.join(baseDir, jobId, "sodpub-output.zip")
  };
};

export const prepareJobDirectories = async (paths: PipelinePaths) => {
  await ensureDir(paths.originalDir);
  await ensureDir(paths.improvedDir);
  await ensureDir(paths.metadataDir);
  await ensureDir(paths.provenanceDir);
  await ensureDir(paths.validationDir);
  await ensureDir(paths.reportDir);
  await ensureDir(paths.graphDir);
};

export const copyOriginalCsv = async (sourcePath: string, paths: PipelinePaths) => {
  await prepareJobDirectories(paths);
  await copyFile(sourcePath, paths.originalCsvPath);
};

export const manifestPath = (baseDir: string, jobId: string) => path.join(baseDir, jobId, "manifest.json");

export const saveManifest = async (baseDir: string, manifest: SodpubJobManifest) => {
  const file = manifestPath(baseDir, manifest.jobId);
  await ensureDir(path.dirname(file));
  await writeAtomicJson(file, manifest);
};

export const loadManifest = async (baseDir: string, jobId: string) => {
  return readJson<SodpubJobManifest>(manifestPath(baseDir, jobId));
};

export const listManifests = async (baseDir: string) => {
  await ensureDir(baseDir);
  const names = await readdir(baseDir);
  const manifests: SodpubJobManifest[] = [];
  for (const name of names) {
    const file = manifestPath(baseDir, name);
    try {
      const directory = await lstat(path.join(baseDir, name));
      if (!directory.isDirectory() || directory.isSymbolicLink()) continue;
      const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readCheckpointBytes(file, JOB_MANIFEST_BYTE_LIMIT)));
      if (isJobManifest(value) && value.jobId === name) manifests.push(value);
    } catch {}
  }
  return manifests.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.jobId.localeCompare(b.jobId));
};

export const zipDirectory = async (sourceDir: string, targetZipPath: string) => captureArtifactWrite(targetZipPath, async () => {
  await ensureDir(path.dirname(targetZipPath));
  const temporary = `${targetZipPath}.${randomUUID()}.tmp`;
  try {
    await new Promise<void>((resolve, reject) => {
      const output = createWriteStream(temporary, { flags: "wx", mode: 0o600 });
      const archive = archiver("zip", { zlib: { level: 9 } });
      let failure: Error | undefined;
      const fail = (error: Error) => {
        failure ??= error;
        archive.abort();
        output.destroy();
      };
      // Wait for the writer to close even on error, so Windows can remove the
      // temporary file. Missing input warnings must not publish an incomplete ZIP.
      output.on("error", fail);
      output.on("close", () => failure ? reject(failure) : resolve());
      archive.on("error", fail);
      archive.on("warning", fail);
      archive.pipe(output);
      try {
        archive.directory(sourceDir, "sodpub-output");
        void archive.finalize().catch(fail);
      } catch (error) { fail(error instanceof Error ? error : new Error("Archive generation failed.")); }
    });
    // Readers keep the last complete archive until the replacement is closed.
    await rename(temporary, targetZipPath);
  } finally {
    await unlink(temporary).catch(error => { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; });
  }
});
