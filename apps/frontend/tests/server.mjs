import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

// This server never opens the user's configured database or connector accounts.
const profileCache = process.env.SODPUB_DCAT_PROFILE_CACHE;
for (const key of Object.keys(process.env)) {
  if (/^(POSTGRES_|S3_|CKAN_|PIVEAU_|RDF_STORE_|NEO4J_|ZEEBE_|SODPUB_)/.test(key) || key === "DATABASE_URL") delete process.env[key];
}
if (profileCache !== undefined) process.env.SODPUB_DCAT_PROFILE_CACHE = path.resolve(profileCache);
process.env.SODPUB_AUTH_TOKEN = "sodpub-browser-test-token";
const dataDir = await mkdtemp(path.join(os.tmpdir(), "sodpub-browser-review-"));
const { createSodpubApiApp } = await import("../../../services/api/dist/createApp.js");
const { app, close } = await createSodpubApiApp({ dataDir, autoApprove: false });
const server = app.listen(18080, "127.0.0.1");
const shutdown = () => server.close(async () => {
  await close();
  if (path.resolve(path.dirname(dataDir)) !== path.resolve(os.tmpdir()) || !path.basename(dataDir).startsWith("sodpub-browser-review-")) throw new Error("Unexpected test directory");
  await rm(dataDir, { recursive: true, force: true });
  process.exit(0);
});
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
