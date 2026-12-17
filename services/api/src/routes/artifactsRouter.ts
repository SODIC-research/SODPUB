import type { Express } from "express";
import path from "node:path";
import { existsSync } from "node:fs";
import { serveJobArtifact } from "../serveJobArtifact.js";
import {
  createPipelinePaths,
  loadManifest,
  readJson,
  validateEvidencePackage
} from "@sodpub/core";

type AuditLike = {
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
};

export const registerArtifactRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get("/api/jobs/:jobId/validation", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      res.json(await validateEvidencePackage(paths.jobDir));
    } catch (error) {
      res.status(404).json({ error: error instanceof Error ? error.message : "Validation failed" });
    }
  });

  app.get("/api/jobs/:jobId/artifacts", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const artifactIndex = await readJson(path.join(paths.jobDir, "evidence", "artifact-index.json"));
      res.json(artifactIndex);
    } catch {
      res.status(404).json({ error: "Artifact index not found" });
    }
  });

  app.get("/api/jobs/:jobId/report", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      res.sendFile(path.join(paths.reportDir, "report.html"));
    } catch {
      res.status(404).json({ error: "Report not found" });
    }
  });

  app.get("/api/jobs/:jobId/download", async (req, res) => {
    try {
      const manifest = await loadManifest(deps.dataDir, req.params.jobId);
      if (manifest.status !== "completed" || !manifest.packagePath || !existsSync(manifest.packagePath)) {
        res.status(409).json({ error: "Package is not ready" });
        return;
      }
      await deps.audit.recordEvent({ jobId: manifest.jobId, eventType: "package.downloaded", payload: { packagePath: manifest.packagePath } });
      res.download(manifest.packagePath, `sodpub-output-${manifest.jobId}.zip`);
    } catch {
      res.status(404).json({ error: "Job not found" });
    }
  });

  app.get("/api/jobs/:jobId/artifact/*", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const relative = (req.params as Record<string, string>)["0"];
      await serveJobArtifact(res, paths.jobDir, relative);
    } catch {
      res.status(404).json({ error: "Artifact not found" });
    }
  });
};
