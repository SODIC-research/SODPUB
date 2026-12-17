import type { Response } from "express";
import path from "node:path";
import { realpath, stat } from "node:fs/promises";

const inside = (root: string, target: string) => {
  const relative = path.relative(root, target);
  return relative !== "" && relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
};

/** Serve only a regular file inside this job, including after resolving symlinks. */
export async function serveJobArtifact(res: Response, jobDir: string, requested: string) {
  const relative = requested.replace(/\\/g, "/");
  const root = path.resolve(jobDir);
  const target = path.resolve(root, relative);
  if (!relative || relative.includes("\0") || path.posix.isAbsolute(relative)
    || path.win32.isAbsolute(relative) || relative.split("/").includes("..") || !inside(root, target)) {
    res.status(400).json({ error: "Invalid artifact path" });
    return;
  }
  try {
    const [realRoot, realTarget] = await Promise.all([realpath(root), realpath(target)]);
    if (!inside(realRoot, realTarget)) {
      res.status(400).json({ error: "Invalid artifact path" });
      return;
    }
    if (!(await stat(realTarget)).isFile()) {
      res.status(404).json({ error: "Artifact not found" });
      return;
    }
    res.sendFile(realTarget, error => {
      if (!error) return;
      if (!res.headersSent) res.status(404).json({ error: "Artifact not found" });
      else res.destroy();
    });
  } catch {
    res.status(404).json({ error: "Artifact not found" });
  }
}
