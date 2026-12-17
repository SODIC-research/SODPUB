// The root development starter owns Vite through IPC as well, including Windows teardown.
import { createServer } from 'vite';
import { randomUUID } from 'node:crypto';
const protocol = 'sodpub-development-1', session = process.env.SODPUB_DEVELOPMENT_SESSION;
if (!process.send || !session) throw new Error('Frontend development child requires its owning starter.');
let server, closing;
const notify = message => new Promise(resolve => {
  if (!process.connected) { resolve(); return; }
  process.send({ protocol, session, pid: process.pid, ...message }, () => resolve());
});
const requestedPort = process.argv[2] === undefined ? undefined : Number(process.argv[2]);
if (requestedPort !== undefined && (!Number.isInteger(requestedPort) || requestedPort < 0 || requestedPort > 65535)) throw new Error('Invalid development frontend port.');
const started = createServer({ server: { host: '0.0.0.0', strictPort: true, ...(requestedPort === undefined ? {} : { port: requestedPort }) } }).then(async value => { server = value; await server.listen(); return server; });
const stop = (requestId = randomUUID()) => closing ??= (async () => {
  const deadline = setTimeout(() => process.exit(1), 30_000);
  try { console.log('SODPUB frontend stopping.'); await started; await server.close(); console.log('SODPUB frontend stopped.'); await notify({ type: 'stopped', requestId, clean: true }); }
  catch { process.exitCode = 1; }
  finally {
    clearTimeout(deadline); if (process.connected) process.disconnect();
    // As in Vite's CLI, leave after server.close(); optimizer helper handles may remain.
    // The acknowledgement is flushed first, and the owner still requires actual exit.
    process.exit(process.exitCode ?? 0);
  }
})();
process.on('message', message => {
  if (message?.protocol === protocol && message.session === session && message.type === 'stop' &&
    typeof message.requestId === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(message.requestId)) void stop(message.requestId);
});
process.on('SIGINT', () => {}); process.on('SIGTERM', () => {});
process.on('disconnect', () => { void stop(); });
try {
  await started;
  if (!closing) {
    const address = server.httpServer.address();
    await notify({ type: 'ready', port: address.port, shutdownTimeoutMs: 30_000 }); server.printUrls();
  }
} catch { console.error('Frontend startup failed. Check its port/configuration.'); process.exitCode = 1; if (process.connected) process.disconnect(); }
