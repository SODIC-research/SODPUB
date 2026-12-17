import { timingSafeEqual } from "node:crypto";
import type { Express, RequestHandler } from "express";
import { JobExecutionError, type JobExecutor } from "../jobExecution.js";

/** Separate machine credential; never accepted as a user role or sent to the browser. */
export const registerZeebeExecutionRoutes = (app: Express, executor: JobExecutor, secret?: string) => {
  const authorize: RequestHandler = (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!secret) { res.status(503).json({ error: "Zeebe bridge is not configured." }); return; }
    const authorization = req.get("Authorization") ?? "";
    const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const expected = Buffer.from(secret);
    const candidate = Buffer.from(supplied);
    if (candidate.length !== expected.length || !timingSafeEqual(candidate, expected)) {
      res.status(401).json({ error: "Worker authentication required." }); return;
    }
    next();
  };
  const prefix = "/internal/sodpub/zeebe";
  app.use(prefix, authorize);
  app.get(`${prefix}/commands`, async (req, res) => {
    try {
      const after = req.query.after;
      if (after !== undefined && (typeof after !== "string" || !/^[a-f0-9-]{36}$/.test(after))) {
        res.status(400).json({ error: "Invalid command cursor." }); return;
      }
      res.json(await executor.brokerCommands(after));
    } catch { res.status(503).json({ error: "Broker command storage is unavailable." }); }
  });
  app.post(`${prefix}/heartbeat`, (req, res) => {
    if (!["up", "down"].includes(req.body?.broker) || !["ready", "error"].includes(req.body?.control)) {
      res.status(400).json({ error: "Provide broker=up/down and control=ready/error." }); return;
    }
    executor.heartbeat({ broker: req.body.broker, control: req.body.control });
    res.status(204).end();
  });
  app.post(`${prefix}/jobs/:jobId/activate`, async (req, res) => {
    try { res.json(await executor.activateBrokerStage(req.params.jobId, req.body)); }
    catch (error) {
      const status = error instanceof JobExecutionError ? error.status : (error as NodeJS.ErrnoException).code === "ENOENT" ? 404 : 503;
      // Do not disclose paths, journal contents or filesystem/driver messages.
      res.status(status).json({ error: error instanceof JobExecutionError ? error.message : "Execution storage is unavailable." });
    }
  });
  app.post(`${prefix}/jobs/:jobId/acknowledge`, async (req, res) => {
    try { await executor.acknowledgeBrokerStage(req.params.jobId, req.body); res.status(204).end(); }
    catch (error) {
      res.status(error instanceof JobExecutionError ? error.status : 503).json({ error: "Broker acknowledgement could not be retained." });
    }
  });
  app.post(`${prefix}/jobs/:jobId/cancellation`, async (req, res) => {
    try { await executor.acknowledgeBrokerCancellation(req.params.jobId, req.body); res.status(204).end(); }
    catch (error) { res.status(error instanceof JobExecutionError ? error.status : 503).json({ error: "Cancellation observation could not be retained." }); }
  });
};
