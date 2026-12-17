// Child process used only by testExecutionRecovery.mjs. No production fault flags.
import assert from 'node:assert/strict';
import { realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = await realpath(process.argv[2]);
assert.equal(path.dirname(root).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
assert.ok(path.basename(root).startsWith('sodpub-recovery-test-'));
assert.ok(process.send, 'This fixture requires a parent IPC channel');
for (const key of Object.keys(process.env)) {
  if (/^(SODPUB_|PIVEAU_|CKAN_|POSTGRES_|S3_|RDF_STORE_|NEO4J_|ZEEBE_|MINIO_)/.test(key) || key === 'DATABASE_URL') delete process.env[key];
}
process.env.SODPUB_AUTH_TOKEN = 'recovery-fixture-token';
process.env.SODPUB_MONITOR_INTERVAL_MS = '0';
const send = value => new Promise(resolve => process.send(value, () => resolve()));
process.on('disconnect', () => process.exit(1));

try {
  const { createSodpubApiApp } = await import('../../services/api/dist/createApp.js');
  const runtime = await createSodpubApiApp({ dataDir: root, autoApprove: false });
  let gate, releaseGate;
  const recordEvent = runtime.audit.recordEvent;
  runtime.audit.recordEvent = async event => {
    const result = await recordEvent(event);
    if (gate && gate.eventType === event.eventType && (!gate.jobId || gate.jobId === event.jobId)) {
      gate = undefined;
      const released = new Promise(resolve => { releaseGate = resolve; });
      await send({ type: 'barrier', eventType: event.eventType, jobId: event.jobId });
      await released;
    }
    return result;
  };
  const server = runtime.app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  process.on('message', message => {
    void (async () => {
      if (message.type === 'arm') {
        assert.ok(['execution.step.pre-check.started', 'pipeline.completion.started', 'execution.step.packaging.completed'].includes(message.eventType));
        gate = { eventType: message.eventType, jobId: message.jobId };
        await send({ type: 'armed', requestId: message.requestId });
      } else if (message.type === 'observe-ownership') {
        // Read only the already observed state; do not trigger an ownership check.
        await send({ type: 'ownership-observation', requestId: message.requestId, value: runtime.ownership.snapshot() });
      } else if (message.type === 'close') {
        releaseGate?.();
        server.closeAllConnections();
        await Promise.all([new Promise(resolve => server.close(resolve)), runtime.close()]);
        await send({ type: 'closed' });
        process.exit(0);
      }
    })().catch(async error => {
      await send({ type: 'fixture-error', error: error.message }); process.exit(1);
    });
  });
  await send({ type: 'ready', pid: process.pid, url: `http://127.0.0.1:${server.address().port}`, dataDir: root });
} catch (error) {
  await send({ type: 'startup-error', error: error.message }); process.exit(1);
}
