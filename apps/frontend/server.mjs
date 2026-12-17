import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { isIP } from 'node:net';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { pipeline } from 'node:stream/promises';
import { FrontendServerError, staticDirectory, staticFile, staticSegments, staticText } from './serverFiles.mjs';
import { runFrontend } from './serverSupervision.mjs';
/** @typedef {import('node:http').IncomingMessage} Incoming */
/** @typedef {import('node:http').ServerResponse} Response */
/** @typedef {{host:string, port:number, apiOrigin:URL}} FrontendOptions */
const bodyLimit = 100 * 1024 * 1024, idleTimeout = 300_000;
const runtimeScript = 'window.__SODPUB_FRONTEND_RUNTIME__ = ' + JSON.stringify({ schemaVersion: 'sodpub-frontend-runtime-1', apiBaseUrl: '' }) + ';\n';
const mime = new Map(Object.entries({ '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.ico':'image/x-icon', '.webp':'image/webp', '.woff':'font/woff', '.woff2':'font/woff2', '.txt':'text/plain; charset=utf-8', '.webmanifest':'application/manifest+json' }));
/** @param {string[]} args @returns {FrontendOptions} */
export function frontendOptions(args) {
  /** @type {Map<string,string>} */
  const values = new Map();
  if (args.length % 2) throw new FrontendServerError('frontend-invalid-options');
  for (let i = 0; i < args.length; i += 2) {
    if (!['--host','--port','--api-origin'].includes(args[i]) || values.has(args[i]) || !args[i+1] || args[i+1].startsWith('--')) throw new FrontendServerError('frontend-invalid-options');
    values.set(args[i], args[i+1]);
  }
  const host = values.get('--host') ?? '127.0.0.1', portText = values.get('--port') ?? '5173', apiOrigin = new URL(values.get('--api-origin') ?? 'http://127.0.0.1:8080');
  if ((!isIP(host) && host !== 'localhost') || !/^\d{1,5}$/.test(portText) || Number(portText) < 1 || Number(portText) > 65535
    || !['http:','https:'].includes(apiOrigin.protocol) || apiOrigin.username || apiOrigin.password || apiOrigin.pathname !== '/' || apiOrigin.search || apiOrigin.hash) throw new FrontendServerError('frontend-invalid-options');
  return { host, port: Number(portText), apiOrigin };
}
/** @param {Response} res @param {number} status @param {string} body @param {boolean} [head] @param {boolean} [close] @param {string} [type] */
function reply(res, status, body, head = false, close = false, type = 'text/plain; charset=utf-8') {
  if (res.destroyed || res.writableEnded) return;
  if (res.headersSent) { res.destroy(); return; }
  res.statusCode = status; res.setHeader('Content-Type', type); res.setHeader('Content-Length', Buffer.byteLength(body));
  res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff'); if (close) res.setHeader('Connection','close'); res.end(head ? undefined : body);
}
/** @param {import('node:http').IncomingHttpHeaders} headers */
function forwardedHeaders(headers) {
  const result = { ...headers }, nominated = String(headers.connection ?? '').split(',').map(v => v.trim().toLowerCase());
  for (const name of [...nominated, 'connection','keep-alive','proxy-authenticate','proxy-authorization','proxy-connection','te','trailer','transfer-encoding','upgrade','expect']) delete result[name];
  return result;
}
/** One fixed upstream, streamed upload/download, no redirect following, pooling or retry.
 * @param {Incoming} req @param {Response} res @param {FrontendOptions} options @param {boolean} expectContinue */
async function proxy(req, res, options, expectContinue) {
  const length = req.headers['content-length'];
  if (length !== undefined && (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length)))) { reply(res,400,'Invalid request length\n',false,true); return; }
  if (length !== undefined && Number(length) > bodyLimit) { reply(res,413,'Request body exceeds 100 MiB\n',false,true); return; }
  if (expectContinue) res.writeContinue();
  const headers = forwardedHeaders(req.headers);
  for (const key of Object.keys(headers)) if (key === 'forwarded' || key.startsWith('x-forwarded-')) delete headers[key];
  headers.host = options.apiOrigin.host;
  headers['x-forwarded-proto'] = 'http'; headers['x-forwarded-for'] = req.socket.remoteAddress ?? '';
  return new Promise((resolve) => {
    const transport = options.apiOrigin.protocol === 'https:' ? https : http;
    const upstream = transport.request({ protocol:options.apiOrigin.protocol, hostname:options.apiOrigin.hostname.replace(/^\[|\]$/g,''), port:options.apiOrigin.port || undefined,
      path:req.url, method:req.method, headers, agent:false });
    /** @type {Incoming | undefined} */ let incoming;
    let upstreamClosed = false, responseClosed = false, bytes = 0, limited = false;
    const settle = () => {
      if (!upstreamClosed || incoming && !responseClosed) return;
      req.unpipe(upstream); req.off('data', count); res.off('close', clientClosed);
      resolve(undefined);
    };
    const aborted = () => upstream.destroy();
    const clientClosed = () => { if (!res.writableFinished) upstream.destroy(); };
    /** @param {Buffer} part */
    const count = part => {
      bytes += part.length; if (limited || bytes <= bodyLimit) return; limited = true;
      req.unpipe(upstream); req.pause(); reply(res,413,'Request body exceeds 100 MiB\n',false,true);
      res.once('finish', () => req.destroy()); upstream.destroy();
    };
    upstream.setTimeout(idleTimeout, () => upstream.destroy(new FrontendServerError('frontend-upstream-timeout')));
    upstream.once('response', message => {
      incoming = message; const responseHeaders = forwardedHeaders(message.headers);
      if (!req.readableEnded) responseHeaders.connection = 'close';
      if (!res.destroyed && !res.headersSent) { res.writeHead(message.statusCode ?? 502, responseHeaders); message.pipe(res); } else message.resume();
      message.once('error', () => res.destroy()); message.once('close', () => { responseClosed = true; settle(); });
    });
    // An unsolicited upstream protocol switch must not leave an untracked raw socket alive.
    /** @param {Incoming} message @param {import('node:stream').Duplex} socket */
    const rejectSwitch = (message,socket) => {
      incoming = message; message.once('error',()=>{}); socket.once('error',()=>{});
      socket.once('close',()=>{responseClosed=true;settle();});
      reply(res,502,'API protocol switch not supported\n',false,true); socket.destroy();
    };
    upstream.once('upgrade',rejectSwitch); upstream.once('connect',rejectSwitch);
    upstream.once('error', () => { req.unpipe(upstream); req.resume(); if (!incoming && !limited) reply(res,502,'API unavailable\n',false,true); else if (incoming && !incoming.complete) res.destroy(); });
    upstream.once('close', () => { upstreamClosed = true; if (!incoming && !res.writableEnded) reply(res,502,'API unavailable\n',false,true); settle(); });
    req.on('data',count); req.once('aborted',aborted); req.once('error',aborted); res.once('close',clientClosed); res.once('error',aborted); req.pipe(upstream);
  });
}
/** @param {string} root @param {Incoming} req @param {Response} res @param {string} pathname */
async function asset(root, req, res, pathname) {
  let segments;
  try { segments = staticSegments(pathname); } catch { reply(res,400,'Invalid path\n',req.method === 'HEAD',true); return; }
  if (!segments.length) segments = ['index.html'];
  let selected;
  try { selected = await staticFile(root,segments); }
  catch (error) {
    const missing = ['ENOENT','ENOTDIR'].includes(String(/** @type {NodeJS.ErrnoException} */ (error).code));
    if (missing && !path.posix.extname(segments.at(-1) ?? '') && !['assets','brand'].includes(segments[0]) && String(req.headers.accept ?? '').includes('text/html')) {
      segments = ['index.html']; selected = await staticFile(root,segments);
    } else { reply(res,404,'Not found\n',req.method === 'HEAD'); return; }
  }
  try {
    res.statusCode = 200; res.setHeader('Content-Type',mime.get(path.posix.extname(segments.at(-1) ?? '').toLowerCase()) ?? 'application/octet-stream');
    res.setHeader('Content-Length',selected.bytes); res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control',segments[0] === 'assets' ? 'public, max-age=31536000, immutable' : 'no-store');
    if (req.method === 'HEAD' || !selected.bytes) { res.end(); return; }
    await pipeline(selected.handle.createReadStream({autoClose:false,emitClose:false,start:0,end:selected.bytes-1}),res);
  } finally { await selected.handle.close(); }
}
/** Static frontend availability only; no API/core/dependency or build-file verifier is invoked.
 * @param {FrontendOptions} options */
export async function startFrontend(options) {
  const root = await staticDirectory(fileURLToPath(new URL('./dist/',import.meta.url)));
  const index = await staticText(root,'index.html',256*1024);
  if (!/<script\s+src="\/sodpub-runtime\.js"\s*><\/script>/.test(index)) throw new FrontendServerError('frontend-build-runtime-hook-missing');
  /** @type {Set<Promise<void>>} */
  const active = new Set(); let stopping = false;
  /** @param {Incoming} req @param {Response} res @param {boolean} [expectContinue] */
  const handle = (req,res,expectContinue = false) => {
    if (stopping || active.size >= 128) { reply(res,503,'Frontend busy or stopping\n',req.method === 'HEAD',true); return; }
    /** @type {Promise<void>} */
    const task = (async () => {
      const url = req.url ?? '';
      if (!url.startsWith('/') || url.startsWith('//') || url.length > 8192 || /[\u0000-\u0020\u007f#]/.test(url)) { reply(res,400,'Invalid request target\n',false,true); return; }
      const pathname = url.split('?')[0];
      if (['CONNECT','TRACE'].includes(req.method ?? '')) { reply(res,405,'Method not allowed\n',false,true); return; }
      if (pathname === '/api' || pathname.startsWith('/api/')) { await proxy(req,res,options,expectContinue); return; }
      if (!['GET','HEAD'].includes(req.method ?? '')) { res.setHeader('Allow','GET, HEAD'); reply(res,405,'Method not allowed\n',false,true); return; }
      if (req.headers['transfer-encoding'] || req.headers['content-length'] && req.headers['content-length'] !== '0') { reply(res,400,'Static request body not supported\n',req.method === 'HEAD',true); return; }
      if (pathname === '/healthz') { reply(res,200,'ok\n',req.method === 'HEAD'); return; }
      if (pathname === '/sodpub-runtime.js') { reply(res,200,runtimeScript,req.method === 'HEAD',false,'text/javascript; charset=utf-8'); return; }
      await asset(root,req,res,pathname);
    })().catch(() => reply(res,500,'Frontend request unavailable\n',req.method === 'HEAD',true)).finally(() => active.delete(task));
    active.add(task);
  };
  const server = http.createServer({maxHeaderSize:16*1024,headersTimeout:30_000,requestTimeout:idleTimeout,keepAliveTimeout:5_000},handle);
  server.maxConnections = 256; server.maxHeadersCount = 100;
  server.setTimeout(idleTimeout,socket => socket.destroy());
  server.on('checkContinue',(req,res)=>handle(req,res,true));
  server.on('checkExpectation',(_req,res)=>reply(res,417,'Expectation not supported\n',false,true));
  server.on('connect',(_req,socket)=>socket.destroy()); server.on('upgrade',(_req,socket)=>socket.destroy());
  /** @type {Promise<void> | undefined} */ let stopPromise;
  const stop = () => stopPromise ??= (async () => {
    stopping = true;
    await new Promise((resolve,reject) => { server.close(error => error ? reject(error) : resolve(undefined)); server.closeIdleConnections(); });
    while (active.size) await Promise.allSettled([...active]);
  })();
  await new Promise((resolve,reject) => {
    const failed = (/** @type {Error} */ error) => reject(error); server.once('error',failed);
    server.listen(options.port,options.host,()=>{server.off('error',failed);resolve(undefined);});
  });
  return {server,stop};
}
async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') { process.stdout.write('node apps/frontend/server.mjs [--host 127.0.0.1] [--port 5173] [--api-origin http://127.0.0.1:8080]\nRequires the co-located compiled dist with its runtime hook. No build/install/API startup.\n'); return; }
  const options = frontendOptions(args); await runFrontend(options,()=>startFrontend(options));
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error=>{process.stderr.write((error instanceof FrontendServerError?error.message:'frontend-start-unavailable')+'\n');process.exitCode=1;});
}
