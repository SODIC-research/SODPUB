import { existsSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { readFile } from "node:fs/promises";

export type DownloadIndex = {
  downloads?: Array<{ id: string; path: string; mediaType?: string; label?: string }>;
};

const normalizeArtifactPath = (artifactPath: string) => artifactPath.replace(/\\/g, "/");

export const resolveSafeArtifactPath = (jobDir: string, artifactPath: string, packagePath: string) => {
  const normalized = normalizeArtifactPath(artifactPath);
  if (!normalized || path.isAbsolute(normalized)) {
    throw new Error("Artifact path must be relative");
  }

  if (normalized === "../sodpub-output.zip") {
    const resolvedPackage = path.resolve(packagePath);
    if (!existsSync(resolvedPackage)) throw new Error("Package archive not found");
    return resolvedPackage;
  }

  if (normalized.includes("../") || normalized.startsWith("..")) {
    throw new Error("Path traversal is not allowed");
  }

  const resolved = path.resolve(jobDir, normalized);
  const resolvedJobDir = path.resolve(jobDir);
  if (!resolved.startsWith(`${resolvedJobDir}${path.sep}`) && resolved !== resolvedJobDir) {
    throw new Error("Resolved artifact path is outside the job directory");
  }
  if (!existsSync(resolved)) {
    throw new Error("Artifact not found");
  }
  const realRoot = realpathSync(resolvedJobDir);
  const realTarget = realpathSync(resolved);
  const relative = path.relative(realRoot, realTarget);
  if (!relative || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error("Resolved artifact path is outside the job directory");
  }
  if (!statSync(realTarget).isFile()) throw new Error("Artifact not found");
  return realTarget;
};

export const loadDownloadIndex = async (jobDir: string): Promise<DownloadIndex> => {
  const raw = await readFile(path.join(jobDir, "artifact-access", "artifact-download-index.json"), "utf-8");
  return JSON.parse(raw) as DownloadIndex;
};

export const resolveDownloadId = async (jobDir: string, downloadId: string, packagePath: string) => {
  const index = await loadDownloadIndex(jobDir);
  const entry = index.downloads?.find((download) => download.id === downloadId);
  if (!entry) throw new Error("Unknown download id");
  return {
    entry,
    resolvedPath: resolveSafeArtifactPath(jobDir, entry.path, packagePath)
  };
};
