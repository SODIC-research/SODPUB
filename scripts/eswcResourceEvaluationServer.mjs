import fs from 'node:fs/promises';
import path from 'node:path';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.argv[2]), run = path.resolve(process.argv[3]);
const { createSodpubApiApp } = await import(pathToFileURL(path.join(root, 'services/api/dist/createApp.js')).href);
const api = await createSodpubApiApp({ dataDir: path.join(run, 'api-data'), autoApprove: false });
const server = api.app.listen(0, '127.0.0.1');
await once(server, 'listening');
await fs.writeFile(path.join(run, 'server-ready.json'), JSON.stringify({ pid: process.pid, port: server.address().port,
  startedAt: new Date().toISOString(), dataDir: path.join(run, 'api-data'), entry: 'compiled createSodpubApiApp, not production index or browser' }, null, 2) + '\n', { flag: 'wx' });
process.send?.({ type: 'ready', port: server.address().port, pid: process.pid });
let stopping = false;
async function stop() {
  if (stopping) return; stopping = true;
  server.closeIdleConnections?.();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  await api.close();
  process.send?.({ type: 'closed', at: new Date().toISOString() }, () => process.disconnect?.());
}
process.on('message', message => { if (message?.type === 'stop') void stop().catch(error => { console.error(error); process.exitCode = 1; }); });
process.once('SIGINT', () => void stop());
process.once('SIGTERM', () => void stop());
