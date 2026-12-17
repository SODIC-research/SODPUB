import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { timingSafeEqual } from 'node:crypto';
import { readConfig, listenerSettings } from './config.js';
import { StatusMonitor } from './monitor.js';
import { LIMITS } from './protocol.js';

const assets = new Map([
  ['/', { file: '../public/index.html', type: 'text/html; charset=utf-8' }],
  ['/monitor.js', { file: '../public/monitor.js', type: 'text/javascript; charset=utf-8' }],
  ['/monitor.css', { file: '../public/monitor.css', type: 'text/css; charset=utf-8' }]
]);
const json = (response: ServerResponse, status: number, value: unknown) => {
  const bytes = Buffer.from(JSON.stringify(value));
  if (bytes.length > LIMITS.responseBytes) { response.writeHead(503, { 'Content-Type': 'application/json' }); response.end('{"error":"snapshot-limit"}'); return; }
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': bytes.length }); response.end(bytes);
};
function authorized(request: IncomingMessage, key: string) {
  if (!key) return true;
  const actual = Buffer.from(request.headers.authorization ?? ''), expected = Buffer.from('Bearer ' + key);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
async function main() {
  const settings = listenerSettings(process.env);
  const loopbackHosts = new Set(['127.0.0.1', 'localhost', '[::1]', settings.host.includes(':') ? `[${settings.host}]` : settings.host]
    .flatMap(host => settings.port === 80 ? [host, `${host}:80`] : [`${host}:${settings.port}`]));
  const config = await readConfig(process.env.SODPUB_STATUS_CONFIG || fileURLToPath(new URL('../config/local.json', import.meta.url)));
  const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  if (typeof manifest.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(manifest.version)) throw new Error('Invalid monitor package version');
  const monitor = new StatusMonitor(config, manifest.version);
  const staticFiles = new Map(await Promise.all([...assets].map(async ([route, asset]) => {
    const bytes = await readFile(new URL(asset.file, import.meta.url));
    if (bytes.length > 64 * 1024) throw new Error('Monitor static asset exceeds 64 KiB');
    return [route, { bytes, type: asset.type }] as const;
  })));
  let stopping = false;
  const server = createServer({ maxHeaderSize: 4096 }, (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    try {
      if (request.method !== 'GET') { response.setHeader('Allow', 'GET'); json(response, 405, { error: 'read-only' }); return; }
      if (request.headers['transfer-encoding'] || Number(request.headers['content-length'] ?? 0) !== 0 || !request.url || request.url.length > 2048) { json(response, 400, { error: 'invalid-request' }); return; }
      // Keyless access accepts only explicit local authorities. Reject other
      // DNS names even when their addresses now resolve to loopback.
      if (!settings.key && !loopbackHosts.has((request.headers.host ?? '').toLowerCase())) { json(response, 403, { error: 'local-host-required' }); return; }
      const url = new URL(request.url, 'http://localhost');
      if (url.search || url.hash) { json(response, 400, { error: 'no-query' }); return; }
      if (url.pathname === '/health') { const healthy = !stopping && monitor.isResponsive(); json(response, healthy ? 200 : 503, { status: stopping ? 'stopping' : healthy ? 'ok' : 'not-ready', service: 'sodpub-monitor', version: manifest.version, requiresKey: !!settings.key }); return; }
      if (url.pathname === '/api/status') {
        if (!authorized(request, settings.key)) { response.setHeader('WWW-Authenticate', 'Bearer'); json(response, 401, { error: 'unauthorized' }); return; }
        json(response, stopping ? 503 : 200, monitor.snapshot()); return;
      }
      const asset = staticFiles.get(url.pathname);
      if (!asset) { json(response, 404, { error: 'not-found' }); return; }
      response.writeHead(200, { 'Content-Type': asset.type, 'Content-Length': asset.bytes.length }); response.end(asset.bytes);
    } catch { if (!response.headersSent) json(response, 503, { error: 'monitor-unavailable' }); else response.destroy(); }
  });
  server.requestTimeout = 5000; server.headersTimeout = 5000; server.keepAliveTimeout = 2000; server.maxConnections = 64; server.maxHeadersCount = 32;
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(settings.port, settings.host, () => { server.removeListener('error', reject); resolve(); }); });
  monitor.start();
  console.log(`SODPUB independent status monitor listening on ${settings.host}:${settings.port}; ${settings.key ? 'key required' : 'loopback access'}; observations remain in memory.`);
  const stop = async () => {
    if (stopping) return; stopping = true;
    const deadline = setTimeout(() => { server.closeAllConnections(); process.exitCode = 1; }, 5000); deadline.unref();
    const closed = new Promise<void>(resolve => server.close(() => resolve()));
    await monitor.stop(); await closed; clearTimeout(deadline);
    console.log('SODPUB independent status monitor stopped.');
  };
  process.once('SIGINT', () => void stop().catch(() => { process.exitCode = 1; }));
  process.once('SIGTERM', () => void stop().catch(() => { process.exitCode = 1; }));
  server.on('error', () => { process.exitCode = 1; void stop().catch(() => {}); });
}
void main().catch(error => { console.error('SODPUB monitor could not start:', error instanceof Error ? error.message : 'configuration/listener error'); process.exitCode = 1; });
