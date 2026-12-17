import http, { type IncomingMessage, type ServerResponse, type IncomingHttpHeaders } from 'node:http';
import https from 'node:https';
import { FRONTEND_GATEWAY_LIMITS as limits } from '@sodpub/core';

export function gatewayReply(res: ServerResponse, status: number, body: string, head = false, close = false, type = 'text/plain; charset=utf-8') {
  if (res.destroyed || res.writableEnded) return;
  if (res.headersSent) { res.destroy(); return; }
  res.statusCode = status; res.setHeader('Content-Type', type); res.setHeader('Content-Length', Buffer.byteLength(body));
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff');
  if (close) res.setHeader('Connection', 'close'); res.end(head ? undefined : body);
}
function filtered(headers: IncomingHttpHeaders) {
  const result = { ...headers }, nominated = String(headers.connection ?? '').split(',').map(v => v.trim().toLowerCase());
  for (const name of [...nominated, 'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'proxy-connection', 'te', 'trailer', 'transfer-encoding', 'upgrade', 'expect', 'x-sodpub-gateway-key']) delete result[name];
  return result;
}
/** One selected frontend for this entire request. No retry, redirect following, pooling or mid-request target switch. */
export async function proxyGatewayRequest(req: IncomingMessage, res: ServerResponse, target: URL, publicOrigin: URL, expectContinue: boolean): Promise<void> {
  const length = req.headers['content-length'];
  if (length !== undefined && (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length)))) { gatewayReply(res, 400, 'Invalid request length\n', false, true); return; }
  if (length !== undefined && Number(length) > limits.bodyBytes) { gatewayReply(res, 413, 'Request body exceeds 100 MiB\n', false, true); return; }
  if (expectContinue) res.writeContinue();
  const headers = filtered(req.headers);
  for (const key of Object.keys(headers)) if (key === 'forwarded' || key.startsWith('x-forwarded-')) delete headers[key];
  headers.host = target.host; headers['x-forwarded-host'] = publicOrigin.host; headers['x-forwarded-proto'] = publicOrigin.protocol.slice(0, -1);
  headers['x-forwarded-for'] = req.socket.remoteAddress ?? ''; headers.connection = 'close';
  await new Promise<void>(resolve => {
    const upstream = (target.protocol === 'https:' ? https : http).request({ protocol: target.protocol, hostname: target.hostname.replace(/^\[|\]$/g, ''),
      port: target.port || undefined, path: req.url, method: req.method, headers, agent: false });
    let incoming: IncomingMessage | undefined, upstreamClosed = false, incomingClosed = false, clientSettled = res.destroyed || res.writableFinished, bytes = 0, failed = false;
    const timer = setTimeout(() => { failed = true; req.unpipe(upstream); req.pause(); upstream.destroy(); incoming?.destroy();
      if (res.headersSent) res.destroy(); else gatewayReply(res, 504, 'Request timed out\n', false, true); }, limits.requestMs); timer.unref();
    const settle = () => {
      if (!upstreamClosed || incoming && !incomingClosed || !clientSettled) return;
      clearTimeout(timer); req.unpipe(upstream); req.off('data', count); req.off('aborted', abort); req.off('error', abort);
      res.off('close', clientClose); res.off('finish', clientFinish); res.off('error', abort); resolve();
    };
    const abort = () => { upstream.destroy(); incoming?.destroy(); };
    const clientClose = () => { clientSettled = true; if (!res.writableFinished) abort(); settle(); };
    const clientFinish = () => { clientSettled = true; if (!req.complete) req.destroy(); settle(); };
    const count = (part: Buffer) => {
      bytes += part.length; if (failed || bytes <= limits.bodyBytes) return;
      failed = true; req.unpipe(upstream); req.pause(); gatewayReply(res, 413, 'Request body exceeds 100 MiB\n', false, true); upstream.destroy(); incoming?.destroy();
    };
    upstream.setTimeout(limits.requestMs, () => upstream.destroy());
    upstream.once('response', message => {
      incoming = message; const responseHeaders = filtered(message.headers); responseHeaders.connection = 'close';
      // Preserve ordinary frontend MIME/cache/authentication fields and content bytes. Only a same-target absolute redirect is rebased.
      if (responseHeaders.location) { try { const location = new URL(responseHeaders.location); if (location.origin === target.origin)
        responseHeaders.location = publicOrigin.origin + location.pathname + location.search + location.hash; } catch { /* Relative locations retain their semantics. */ } }
      message.once('error', () => res.destroy()); message.once('close', () => { incomingClosed = true; settle(); });
      if (!res.destroyed && !res.headersSent) { res.writeHead(message.statusCode ?? 502, responseHeaders); message.pipe(res); } else message.resume();
    });
    const protocolSwitch = (message: IncomingMessage, socket: import('node:stream').Duplex) => {
      incoming = message; message.once('error', () => {}); socket.once('error', () => {});
      socket.once('close', () => { incomingClosed = true; settle(); }); gatewayReply(res, 502, 'Protocol switch unavailable\n', false, true); socket.destroy();
    };
    upstream.once('upgrade', protocolSwitch); upstream.once('connect', protocolSwitch);
    upstream.once('error', () => { req.unpipe(upstream); if (!incoming && !failed) gatewayReply(res, 502, 'Service temporarily unavailable\n', false, true);
      else if (incoming && !incoming.complete) res.destroy(); });
    upstream.once('close', () => { upstreamClosed = true; if (!incoming && !res.writableEnded) gatewayReply(res, 502, 'Service temporarily unavailable\n', false, true); settle(); });
    req.on('data', count); req.once('aborted', abort); req.once('error', abort); res.once('close', clientClose); res.once('finish', clientFinish); res.once('error', abort); req.pipe(upstream);
  });
}
