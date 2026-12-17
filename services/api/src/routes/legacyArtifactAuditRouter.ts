import type { Express } from "express";
import { serveJobArtifact } from "../serveJobArtifact.js";
import {
  createPipelinePaths
} from "@sodpub/core";

type AuditLike = {
  listEvents(jobId: string): Promise<unknown>;
};

export const registerLegacyArtifactAuditRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get("/api/jobs/:jobId/artifact", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const relative = String(req.query.path ?? "");
      if (!relative) {
        res.status(400).json({ error: "Missing path query parameter" });
        return;
      }
      await serveJobArtifact(res, paths.jobDir, relative);
    } catch {
      res.status(404).json({ error: "Artifact not found" });
    }
  });

  app.get("/api/jobs/:jobId/audit-events", async (req, res) => {
    try {
      res.json(await deps.audit.listEvents(req.params.jobId));
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Audit event lookup failed" });
    }
  });
};
