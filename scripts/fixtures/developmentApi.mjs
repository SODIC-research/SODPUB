// Isolated API source-runtime fixture, loaded with the same tsx loader as npm run dev.
import assert from 'node:assert/strict';
import { realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = await realpath(process.argv[2]);
assert.equal(path.dirname(root).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
assert.ok(path.basename(root).startsWith('sodpub-development-test-'));
assert.ok(process.send);
for (const key of Object.keys(process.env)) {
  if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_|MINIO_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
}
process.env.SODPUB_AUTH_TOKEN = 'development-fixture-token';
process.env.SODPUB_MONITOR_INTERVAL_MS = '0';

let runtime, server, closing;
const close = () => closing ??= (async () => {
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  if (runtime) await runtime.close();
})();
process.on('message', message => {
  if (message?.type === 'close') void close().then(() => process.disconnect(), error => {
    console.error(error); process.exitCode = 1; process.disconnect();
  });
});
process.on('disconnect', () => { void close().catch(error => { console.error(error); process.exitCode = 1; }); });
try {
  const { createSodpubApiApp } = await import('../../services/api/src/createApp.ts');
  runtime = await createSodpubApiApp({ dataDir: root, autoApprove: false });
  server = runtime.app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  await new Promise((resolve, reject) => process.send({ type: 'ready', url: 'http://127.0.0.1:' + server.address().port }, error => error ? reject(error) : resolve()));
} catch (error) {
  console.error(error);
  try { await close(); } catch (failure) { console.error(failure); }
  process.exitCode = 1;
  if (process.connected) process.disconnect();
}
