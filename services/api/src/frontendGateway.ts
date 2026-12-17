import http from 'node:http';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { FRONTEND_GATEWAY_LIMITS as limits, isGatewayStatus, type GatewayConfig, type GatewayStatus } from '@sodpub/core';
import { readGatewayState, gatewaySame, FrontendGatewayError } from './frontendGatewayState.js';
import { gatewayReply as reply, proxyGatewayRequest } from './frontendGatewayProxy.js';

export function gatewayControlKey(config: GatewayConfig) {
  const key = process.env[config.controlKeyEnv];
  if (!key || Buffer.byteLength(key) < 32 || Buffer.byteLength(key) > 4096 || /[\u0000-\u0020\u007f]/.test(key)) throw new FrontendGatewayError();
  return key;
}
const digest = (v: string) => createHash('sha256').update(v).digest();
const stamp = () => new Date().toISOString();
/** Fixed loopback control endpoint, no redirect following or retries; return only after the owned HTTP client actually closes. */
export async function observeGateway(config: GatewayConfig, configSha256: string, signal: AbortSignal): Promise<GatewayStatus> {
  const key = gatewayControlKey(config), origin = new URL(config.controlOrigin), scope = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
  scope.throwIfAborted();
  return new Promise((resolve, reject) => {
    const request = http.request({ hostname: origin.hostname.replace(/^\[|\]$/g, ''), port: origin.port || 80, method: 'GET', path: '/_sodpub_gateway/status',
      headers: { 'x-sodpub-gateway-key': key, accept: 'application/json' }, agent: false });
    let incoming: http.IncomingMessage | undefined, responseClosed = false, requestClosed = false, bad = false, bytes = 0;
    const chunks: Buffer[] = [];
    const settle = () => {
      if (!requestClosed || incoming && !responseClosed) return;
      scope.removeEventListener('abort', stop);
      try {
        if (bad || scope.aborted || !incoming?.complete || incoming.statusCode !== 200 || !String(incoming.headers['content-type']).startsWith('application/json')) throw new FrontendGatewayError();
        const v: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, bytes)));
        if (!isGatewayStatus(v) || v.gatewayId !== config.gatewayId || v.configSha256 !== configSha256) throw new FrontendGatewayError(); resolve(v);
      } catch { reject(new FrontendGatewayError()); }
    };
    const stop = () => { bad = true; request.destroy(); incoming?.destroy(); };
    request.once('response', response => {
      incoming = response; response.once('error', stop); response.once('aborted', stop); response.once('close', () => { responseClosed = true; settle(); });
      response.on('data', (chunk: Buffer) => { bytes += chunk.length; if (bytes > limits.statusBytes) stop(); else chunks.push(Buffer.from(chunk)); });
    });
    const rejectSwitch = (message: http.IncomingMessage, socket: import('node:stream').Duplex) => {
      bad = true; incoming = message; message.once('error', () => {}); socket.once('error', () => {});
      socket.once('close', () => { responseClosed = true; settle(); }); socket.destroy(); request.destroy();
    };
    request.once('upgrade', rejectSwitch); request.once('connect', rejectSwitch);
    request.once('error', stop); request.once('close', () => { requestClosed = true; settle(); });
    scope.addEventListener('abort', stop, { once: true }); if (scope.aborted) stop(); else request.end();
  });
}
/** Independent stable frontend entrypoint. Reads its own routing history only; never imports/starts the API owner or changes application data. */
export async function startFrontendGateway(options: { directory: string; configSha256: string; signal: AbortSignal }) {
  let selected = await readGatewayState(options.directory, options.configSha256, options.signal);
  const config = selected.config, keyHash = digest(gatewayControlKey(config)), instanceId = randomUUID(), startedAt = stamp();
  let adoptedAt = startedAt, stopping = false, configurationOk = true;
  const active = new Map<string, { head: GatewayStatus['head']; requests: number }>(), tasks = new Set<Promise<void>>();
  const publicOrigin = new URL(config.publicOrigin), controlOrigin = new URL(config.controlOrigin);
  const observation = (): GatewayStatus => ({ schemaVersion: 'sodpub-frontend-gateway-status-1', gatewayId: config.gatewayId, configSha256: options.configSha256,
    instanceId, startedAt, observedAt: stamp(), adoptedAt, head: { ...selected.head }, selection: { ...selected.record.selection },
    acceptingNew: !stopping && configurationOk && selected.record.selection.mode === 'serving', drained: !stopping && configurationOk && selected.record.selection.mode === 'maintenance' && !tasks.size,
    stopping, configuration: configurationOk ? 'ok' : 'unavailable', active: [...active.values()].map(v => ({ head: { ...v.head }, requests: v.requests })),
    scope: 'same-process-routing-only-not-upstream-or-external-readiness' });
  const handle = (req: http.IncomingMessage, res: http.ServerResponse, expectContinue = false) => {
    const url = req.url ?? '', host = String(req.headers.host ?? '').toLowerCase(), head = req.method === 'HEAD';
    if (!url.startsWith('/') || url.startsWith('//') || url.length > 8192 || /[\u0000-\u0020\u007f#]/.test(url)) { reply(res, 400, 'Invalid request target\n', head, true); return; }
    if (!['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].includes(req.method ?? '')) { reply(res, 405, 'Method unavailable\n', head, true); return; }
    const pathname = url.split('?')[0];
    if (pathname === '/healthz' || pathname === '/readyz' || pathname.startsWith('/_sodpub_gateway/')) {
      if (![publicOrigin.host.toLowerCase(), controlOrigin.host.toLowerCase()].includes(host)) { reply(res, 421, 'Host unavailable\n', head, true); return; }
      if (!['GET', 'HEAD'].includes(req.method ?? '') || req.headers['transfer-encoding'] || req.headers['content-length'] && req.headers['content-length'] !== '0') {
        reply(res, 400, 'Control request unavailable\n', head, true); return;
      }
      const state = observation();
      if (pathname === '/_sodpub_gateway/status') {
        const provided = req.headers['x-sodpub-gateway-key'];
        if (typeof provided !== 'string' || !timingSafeEqual(digest(provided), keyHash)) { reply(res, 401, 'Access key required\n', head, true); return; }
        reply(res, 200, JSON.stringify(state) + '\n', head, false, 'application/json; charset=utf-8'); return;
      }
      if (pathname === '/healthz') { reply(res, stopping ? 503 : 200, JSON.stringify({ schemaVersion: 'sodpub-gateway-health-1', process: stopping ? 'stopping' : 'listening', scope: 'gateway-process-only' }) + '\n', head, false, 'application/json; charset=utf-8'); return; }
      if (pathname === '/readyz') { reply(res, state.acceptingNew ? 200 : 503, JSON.stringify({ schemaVersion: 'sodpub-gateway-readiness-1', acceptingNew: state.acceptingNew, scope: 'selected-route-not-upstream-health' }) + '\n', head, false, 'application/json; charset=utf-8'); return; }
      reply(res, 404, 'Not found\n', head); return;
    }
    if (host !== publicOrigin.host.toLowerCase()) { reply(res, 421, 'Host unavailable\n', head, true); return; }
    if (stopping || !configurationOk || selected.record.selection.mode !== 'serving') {
      res.setHeader('Retry-After', '30'); reply(res, 503, 'SODPUB wird gewartet. Bitte versuchen Sie es später erneut.\nSODPUB is under maintenance. Please try again later.\n', head, true); return;
    }
    if (tasks.size >= limits.activeRequests) { reply(res, 503, 'Service busy\n', head, true); return; }
    const chosen = selected, target = config.targets.find(t => t.id === chosen.record.selection.targetId);
    if (!target) { reply(res, 503, 'Service unavailable\n', head, true); return; }
    const count = active.get(chosen.head.sha256) ?? { head: chosen.head, requests: 0 }; count.requests++; active.set(chosen.head.sha256, count);
    const task = proxyGatewayRequest(req, res, new URL(target.origin), publicOrigin, expectContinue).catch(() => reply(res, 502, 'Service temporarily unavailable\n', head, true))
      .finally(() => { tasks.delete(task); count.requests--; if (!count.requests) active.delete(chosen.head.sha256); }); tasks.add(task);
  };
  const server = http.createServer({ maxHeaderSize: 16 * 1024, headersTimeout: 30000, requestTimeout: limits.requestMs, keepAliveTimeout: 5000 }, handle);
  server.maxConnections = 256; server.maxHeadersCount = 100; server.setTimeout(limits.requestMs, socket => socket.destroy());
  server.on('checkContinue', (req, res) => handle(req, res, true)); server.on('checkExpectation', (_req, res) => reply(res, 417, 'Expectation unavailable\n', false, true));
  server.on('connect', (_req, socket) => socket.destroy()); server.on('upgrade', (_req, socket) => socket.destroy());
  options.signal.throwIfAborted();
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(config.listen.port, config.listen.host, () => { server.off('error', reject); resolve(); }); });
  let poll: Promise<void> | undefined;
  const pollTimer = setInterval(() => {
    if (stopping || poll) return;
    poll = (async () => {
      try {
        const latest = await readGatewayState(options.directory, options.configSha256, AbortSignal.any([options.signal, AbortSignal.timeout(15000)]));
        if (!gatewaySame(latest.config, config) || latest.head.sequence < selected.head.sequence || !gatewaySame(latest.records[selected.head.sequence]?.head, selected.head)) throw new FrontendGatewayError();
        if (!gatewaySame(latest.head, selected.head)) adoptedAt = stamp(); selected = latest; configurationOk = true;
      } catch { configurationOk = false; }
    })().finally(() => { poll = undefined; });
  }, limits.pollMs); pollTimer.unref();
  let resolveClosed!: () => void, rejectClosed!: (e: unknown) => void;
  const closed = new Promise<void>((resolve, reject) => { resolveClosed = resolve; rejectClosed = reject; }); void closed.catch(() => undefined);
  let stopPromise: Promise<void> | undefined, fatal: unknown;
  const stop = () => stopPromise ??= (async () => {
    stopping = true; clearInterval(pollTimer); await poll;
    await new Promise<void>((resolve, reject) => { server.close(e => e ? reject(e) : resolve()); server.closeIdleConnections(); });
    while (tasks.size) await Promise.allSettled([...tasks]); if (fatal) throw fatal; resolveClosed();
  })().catch(e => { rejectClosed(e); throw e; });
  const abort = () => { void stop().catch(() => undefined); };
  server.on('error', error => { fatal = error; abort(); }); options.signal.addEventListener('abort', abort, { once: true }); if (options.signal.aborted) abort();
  void closed.finally(() => { options.signal.removeEventListener('abort', abort); }).catch(() => undefined);
  return { server, stop, closed, observation };
}
