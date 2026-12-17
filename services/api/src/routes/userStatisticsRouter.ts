import type { Express } from "express";
import { createUserStatisticsSchema, createUserStatisticsStore } from "../userStatistics.js";

export const registerUserStatisticsRoutes = (app: Express) => {
  const store = createUserStatisticsStore();

  app.get("/api/user-statistics/schema", async (_req, res) => {
    res.json({
      enabled: store.enabled,
      schema: createUserStatisticsSchema()
    });
  });

  app.post("/api/user-statistics/events", async (req, res) => {
    try {
      await store.init();
      const result = await store.record(req.body ?? {});
      res.status(result.stored ? 201 : 202).json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to store user statistics event" });
    }
  });
  return { close: store.close };
};
