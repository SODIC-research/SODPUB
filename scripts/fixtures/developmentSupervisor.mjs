import { startDevelopment } from '../development.mjs';
import { realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:net';
const root = await realpath(process.argv[2]), mode = process.argv[3] ?? 'api';
assert.equal(path.dirname(root).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
assert.ok(path.basename(root).startsWith('sodpub-supervisor-test-'));
const notify = message => { if (process.connected) process.send(message, () => {}); };
const environment = { ...process.env };
for (const key of Object.keys(environment)) if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_|MINIO_|DOTENV_)/.test(key) || key === 'DATABASE_URL') delete environment[key];
Object.assign(environment, { PORT: '0', SODPUB_DATA_DIR: root, SODPUB_MONITOR_INTERVAL_MS: '0',
  SODPUB_AUTH_TOKEN: 'supervisor-fixture-token', SODPUB_SHUTDOWN_TIMEOUT_MS: mode === 'deadline' ? '1000' : '5000',
  DOTENV_CONFIG_PATH: path.join(root, 'absent.env'), SODPUB_DEVELOPMENT_FIXTURE_MODE: mode });
const portProbe = createServer(); await new Promise(resolve => portProbe.listen({ port: 0, host: '0.0.0.0', exclusive: true }, resolve));
const frontendPort = portProbe.address().port;
if (mode !== 'occupied-frontend') await new Promise(resolve => portProbe.close(resolve));
if (mode === 'existing-claim') {
  const { writeFile } = await import('node:fs/promises');
  await writeFile(path.join(root, '.api-owner.json'), '{"retained":"do not replace"}\n');
}
const development = startDevelopment({ frontend: ['frontend', 'occupied-frontend'].includes(mode), frontendPort, env: environment, apiCwd: root,
  apiEntry: ['wrong-ack', 'ack-without-exit'].includes(mode) ? fileURLToPath(new URL('./developmentProtocolChild.mjs', import.meta.url)) : mode === 'missing-import' ? path.join(root, 'missing.ts') : undefined,
  debounceMs: 80, startupTimeoutMs: 20_000, watchPaths: [{ directory: path.join(root, 'watched') }], onEvent: notify });
process.on('message', message => {
  if (message?.type === 'restart') development.restart();
  if (message?.type === 'stop') { notify({ type: 'stop-received' }); void development.stop().catch(error => console.error(error.message)); }
  if (message?.type === 'crash-supervisor') process.exit(17);
});
process.on('disconnect', () => { void development.stop().catch(error => console.error(error.message)); });
const result = await development.done;
if (portProbe.listening) await new Promise(resolve => portProbe.close(resolve));
process.exitCode = result.code;
if (process.connected) process.disconnect();
