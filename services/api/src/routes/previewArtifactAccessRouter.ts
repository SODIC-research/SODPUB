import type { Express } from "express";
import path from "node:path";
import {
  createPipelinePaths,
  readJson
} from "@sodpub/core";
import { resolveDownloadId, resolveSafeArtifactPath } from "../artifactAccess.js";

type AuditLike = {
  recordEvent(event: { jobId: string; eventType: string; payload?: Record<string, unknown> }): Promise<unknown>;
};

export const registerPreviewArtifactAccessRoutes = (app: Express, deps: { dataDir: string; audit: AuditLike }) => {
  app.get("/api/jobs/:jobId/preview", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const dataPreviewSample = await readJson(path.join(paths.jobDir, "preview", "data-preview-sample.json"));
      const columnProfileIndex = await readJson(path.join(paths.jobDir, "preview", "column-profile-index.json"));
      const transformationPreview = await readJson(path.join(paths.jobDir, "preview", "transformation-preview.json"));
      const dataDictionaryDraft = await readJson(path.join(paths.jobDir, "preview", "data-dictionary-draft.json"));
      const columnIssueIndex = await readJson(path.join(paths.jobDir, "preview", "column-issue-index.json"));
      const previewApiContract = await readJson(path.join(paths.jobDir, "preview", "preview-api-contract.json"));
      res.json({ dataPreviewSample, columnProfileIndex, transformationPreview, dataDictionaryDraft, columnIssueIndex, previewApiContract });
    } catch {
      res.status(404).json({ error: "Preview artifacts not found" });
    }
  });

  app.get("/api/jobs/:jobId/artifacts/access", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const artifactAccessPolicy = await readJson(path.join(paths.jobDir, "artifact-access", "artifact-access-policy.json"));
      const artifactDownloadIndex = await readJson(path.join(paths.jobDir, "artifact-access", "artifact-download-index.json"));
      const safeArtifactPathPolicy = await readJson(path.join(paths.jobDir, "artifact-access", "safe-artifact-path-policy.json"));
      const artifactBundleCatalog = await readJson(path.join(paths.jobDir, "artifact-access", "artifact-bundle-catalog.json"));
      const artifactCitationIndex = await readJson(path.join(paths.jobDir, "artifact-access", "artifact-citation-index.json"));
      const artifactAccessApiContract = await readJson(path.join(paths.jobDir, "artifact-access", "artifact-access-api-contract.json"));
      res.json({ artifactAccessPolicy, artifactDownloadIndex, safeArtifactPathPolicy, artifactBundleCatalog, artifactCitationIndex, artifactAccessApiContract });
    } catch {
      res.status(404).json({ error: "Artifact access metadata not found" });
    }
  });

  app.get("/api/jobs/:jobId/artifacts/file", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const artifactPath = String(req.query.path ?? "");
      const resolvedPath = resolveSafeArtifactPath(paths.jobDir, artifactPath, paths.packagePath);
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "artifact.downloaded", payload: { path: artifactPath } });
      res.download(resolvedPath);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Artifact download failed" });
    }
  });

  app.get("/api/jobs/:jobId/artifacts/download/:downloadId", async (req, res) => {
    try {
      const paths = createPipelinePaths(deps.dataDir, req.params.jobId);
      const resolved = await resolveDownloadId(paths.jobDir, req.params.downloadId, paths.packagePath);
      await deps.audit.recordEvent({ jobId: req.params.jobId, eventType: "artifact.downloaded", payload: { downloadId: req.params.downloadId, path: resolved.entry.path } });
      res.download(resolved.resolvedPath);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Artifact download failed" });
    }
  });
};
