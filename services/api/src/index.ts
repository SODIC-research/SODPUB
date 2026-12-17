import "dotenv/config";
import { createSodpubApiApp } from "./createApp.js";
import type { Server } from 'node:http';
import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

const port = Number(process.env.PORT ?? 8080);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be an integer from 0 to 65535.');
const bindHost = process.env.SODPUB_BIND_HOST;
if (bindHost !== undefined && (!isIP(bindHost) && bindHost !== 'localhost')) throw new Error('SODPUB_BIND_HOST must be an IP address or localhost.');
if (process.env.SODPUB_NATIVE_RUNTIME_CONTRACT !== undefined && process.env.SODPUB_NATIVE_RUNTIME_CONTRACT !== 'sodpub-api-native-1') throw new Error('Unsupported native API runtime contract.');
const shutdownTimeoutMs = Number(process.env.SODPUB_SHUTDOWN_TIMEOUT_MS ?? 30000);
if (!Number.isInteger(shutdownTimeoutMs) || shutdownTimeoutMs < 1000 || shutdownTimeoutMs > 300000) throw new Error('SODPUB_SHUTDOWN_TIMEOUT_MS must be an integer from 1000 to 300000.');
// Only the owning fork has this private channel. There is no HTTP shutdown action.
const protocol = 'sodpub-development-1';
const session = process.env.SODPUB_DEVELOPMENT_SESSION;
const supervised = Boolean(process.send && session && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(session));
if(session!==undefined&&(!supervised||!process.connected))throw new Error('Supervised API startup requires a connected private control channel.');
const notify = async (message: Record<string, unknown>) => {
  if (!supervised) return true;
  if (!process.connected) return false;
  return new Promise<boolean>(resolve => {
    try { process.send!({ protocol, session, pid: process.pid, ...message }, error => resolve(!error)); }
    catch { resolve(false); }
  });
};
// Register signal handling without waiting for asynchronous recovery/startup to finish.
const runtimeReady = createSodpubApiApp();
let server: Server | undefined, stopping = false, shutdownPromise: Promise<boolean> | undefined;
const shutdown = () => {
  if (!shutdownPromise) {
    stopping = true;
    shutdownPromise = (async () => {
      console.log('SODPUB API stopping; draining active work.');
      const deadline = setTimeout(() => process.exit(1), shutdownTimeoutMs);
      try {
        const runtime = await runtimeReady;
        // Stop dispatch immediately; runtime.close() also drains handlers after client disconnects.
        await Promise.all([server ? new Promise<void>(resolve => server!.close(() => resolve())) : Promise.resolve(), runtime.close()]);
        console.log('SODPUB API stopped; data ownership released.');
        return true;
      } catch { console.error('API shutdown is unconfirmed. Inspect data ownership before restarting.'); process.exitCode = 1; return false; }
      finally { clearTimeout(deadline); }
    })();
  }
  return shutdownPromise;
};
const stop = async (requestId: string = randomUUID()) => {
  const clean = await shutdown();
  await notify({ type: 'stopped', requestId, clean });
  if (supervised && process.connected) process.disconnect();
};
// A console signal can reach parent and child together. Only the owner coordinates supervised stop.
process.on('SIGTERM', () => { if (!supervised) void stop(); });
process.on('SIGINT', () => { if (!supervised) void stop(); });
process.on('SIGHUP', () => { if (!supervised) void stop(); });
if (supervised) {
  // Losing the parent's output pipe must still drain writers and release ownership.
  process.stdout.on('error', () => { process.exitCode = 1; void shutdown(); });
  process.stderr.on('error', () => { process.exitCode = 1; void shutdown(); });
  process.on('message', message => {
    if (!message || typeof message !== 'object') return;
    const input = message as Record<string, unknown>;
    if (input.protocol === protocol && input.session === session && input.type === 'stop' &&
      typeof input.requestId === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(input.requestId)) void stop(input.requestId);
  });
  process.on('disconnect', () => { void shutdown(); });
}

try {
  const { app, serviceMonitor, portalMonitor } = await runtimeReady;
  if (stopping) await shutdown();
  else {
    const listening = () => {
      if (stopping) return;
      const address = server!.address();
      const listeningPort = address && typeof address === 'object' ? address.port : port;
      console.log(`SODPUB API listening on ${listeningPort}`);
      void notify({ type: 'ready', port: listeningPort, shutdownTimeoutMs, bindAddress: address && typeof address === 'object' ? address.address : null, nativeRuntimeContract: 'sodpub-api-native-1', supervisionContract: protocol }).then(sent => { if (!sent) void shutdown(); });
      void serviceMonitor.start().catch(() => { console.error('Service monitoring could not start.'); });
      void portalMonitor?.start().catch(() => { console.error('Named portal monitoring could not start.'); });
    };
    server = bindHost === undefined ? app.listen(port, listening) : app.listen(port, bindHost, listening);
    server.on('error', () => { console.error('The API HTTP listener failed.'); process.exitCode = 1; void stop(); });
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'API startup failed.');
  process.exitCode = 1;
  if (supervised && process.connected) process.disconnect();
}
