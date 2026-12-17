import { fork } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { watch } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { createDevelopmentSourceObserver } from './developmentSources.mjs';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const protocol = 'sodpub-development-1';
const bounded = async (promise, milliseconds, label) => {
  let timer;
  try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(label)), milliseconds); })]); }
  finally { clearTimeout(timer); }
};

/** Own direct forks, never a shell/watch wrapper. Replacement requires ack AND actual exit. */
export function startDevelopment(options = {}) {
  const environment = options.env ?? process.env;
  const startupTimeoutMs = options.startupTimeoutMs ?? 60_000;
  const debounceMs = options.debounceMs ?? 600;
  const emit = options.onEvent ?? (() => {});
  const log = options.log ?? (message => console.log('[SODPUB dev] ' + message));
  const watchers = [], children = new Set();
  let current, frontend, stopping = false, failed = false, timer, restarting, pending = false, forcePending = false, sourceObserver, stopPromise;
  let resolveDone;
  const done = new Promise(resolve => { resolveDone = resolve; });
  const closeWatchers = () => { clearTimeout(timer); for (const watcher of watchers) watcher.close(); watchers.length = 0; };
  const fail = error => {
    if (failed) return;
    failed = true; pending = false; closeWatchers();
    log(error.message + ' No replacement will start. Inspect ownership if shutdown is unconfirmed.');
    emit({ type: 'blocked', error: error.message });
    void stop().catch(() => {});
  };
  const launch = (role, entry, cwd, execArgv, args = []) => {
    const session = randomUUID();
    const child = fork(entry, args, { cwd, execArgv, env: { ...environment, SODPUB_DEVELOPMENT_SESSION: session },
      // libuv otherwise groups Windows children into a kill-on-parent-exit job. A hidden
      // detached fork can receive IPC disconnect and drain instead of being terminated.
      detached: true, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    // Detached Windows processes cannot safely inherit an interactive console handle.
    // Keep output visible through parent-owned pipes instead.
    child.stdout.pipe(process.stdout, { end: false }); child.stderr.pipe(process.stderr, { end: false });
    let resolveReady, rejectReady, resolveExit, exit, expected = false, acknowledgement, requestId, closePromise;
    const ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
    void ready.catch(() => {});
    const exited = new Promise(resolve => { resolveExit = resolve; });
    const state = { child, ready, exited, role, async close() {
      if (closePromise) return closePromise;
      expected = true;
      // Bound transmission as well as draining; an IPC callback is not a timeout guarantee.
      const timeout = state.shutdownTimeoutMs ?? 305_000;
      closePromise = bounded((async () => {
        if (!exit) {
          requestId = randomUUID();
          if (!child.connected) throw new Error(role + ' lost its private shutdown channel.');
          await new Promise((resolve, reject) => child.send({ protocol, session, type: 'stop', requestId }, error => error ? reject(error) : resolve()));
        }
        // The child reads dotenv itself. Its ready message reports its validated effective deadline.
        const result = await exited;
        if (result.code !== 0 || result.signal || !acknowledgement) throw new Error(role + ' exited without confirmed clean shutdown.');
        emit({ type: 'released', role, pid: child.pid });
      })(), timeout + 5_000, role + ' shutdown timed out; its process/claim may still exist.');
      return closePromise;
    } };
    children.add(state);
    emit({ type: 'spawned', role, pid: child.pid });
    child.on('message', message => {
      if (message?.protocol !== protocol || message.session !== session || message.pid !== child.pid) return;
      if (message.type === 'ready') {
        if (!Number.isInteger(message.port) || message.port < 1 || message.port > 65535 ||
          !Number.isInteger(message.shutdownTimeoutMs) || message.shutdownTimeoutMs < 1000 || message.shutdownTimeoutMs > 300000) return;
        state.shutdownTimeoutMs = message.shutdownTimeoutMs;
        emit({ type: 'ready', role, pid: child.pid, port: message.port }); resolveReady(message);
      }
      if (message.type === 'stopped' && message.requestId === requestId && message.clean === true) acknowledgement = true;
    });
    child.once('error', error => { rejectReady(error); if (!stopping) fail(error); });
    child.once('exit', (code, signal) => {
      exit = { code, signal }; children.delete(state);
      emit({ type: 'exited', role, pid: child.pid, code, signal });
      resolveExit(exit); rejectReady(new Error(role + ' exited before readiness.'));
      if (!expected && !stopping) fail(new Error(role + ' exited unexpectedly (code ' + code + ', signal ' + signal + ').'));
    });
    return state;
  };
  const api = async () => {
    const state = launch('api', options.apiEntry ?? path.join(workspace, 'services/api/src/index.ts'),
      options.apiCwd ?? path.join(workspace, 'services/api'), ['--import', import.meta.resolve('tsx')]);
    current = state;
    await bounded(state.ready, startupTimeoutMs, 'API startup timed out.');
    return state;
  };
  async function stop() {
    if (stopPromise) return stopPromise;
    stopping = true; pending = false; closeWatchers();
    log('Stopping development services…');
    stopPromise = (async () => {
      const outcomes = await Promise.allSettled([...children].map(child => child.close()));
      const errors = outcomes.filter(outcome => outcome.status === 'rejected').map(outcome => outcome.reason);
      // A missed deadline must never launch another writer or force-clear ownership.
      for (const state of children) {
        state.child.unref(); state.child.channel?.unref();
        state.child.stdout.destroy(); state.child.stderr.destroy();
      }
      const code = failed || errors.length ? 1 : 0;
      emit({ type: 'closed', code }); resolveDone({ code });
      if (errors.length) throw new AggregateError(errors, 'Development shutdown is unconfirmed. Inspect remaining processes and ownership.');
    })();
    return stopPromise;
  }
  const restart = (force = true) => {
    if (stopping || failed) return;
    pending = true; forcePending ||= force; clearTimeout(timer);
    timer = setTimeout(() => {
      if (restarting) return;
      restarting = (async () => {
        await ready;
        while (pending && !stopping && !failed) {
          const forced = forcePending; pending = false; forcePending = false;
          const changed = await sourceObserver.changed();
          if (stopping || failed) break;
          if (!forced && !changed) continue;
          log('Draining API before reload…');
          await current?.close();
          // Changes while draining share this replacement. No simultaneous API children.
          clearTimeout(timer); pending = false; forcePending = false;
          if (!stopping && !failed) await api();
        }
      })().catch(fail).finally(() => { restarting = undefined; });
    }, debounceMs);
  };
  const ready = (async () => {
    const watchPaths = options.watchPaths ?? [
      { directory: path.join(workspace, 'services/api/src'), accept: name => /\.(ts|js|json)$/.test(name) },
      { directory: path.join(workspace, 'packages/core'), accept: name => /^dist[\\/].*\.(js|json)$/.test(name), descend: name => name === 'dist' || /^dist[\\/]/.test(name) }
    ];
    try {
      sourceObserver = await createDevelopmentSourceObserver(watchPaths);
      if (stopping || failed) return;
      for (const { directory, accept = () => true } of watchPaths) {
        const watcher = watch(directory, { recursive: true }, (_event, filename) => {
          if (!filename || accept(String(filename))) restart(false);
        });
        watcher.on('error', fail); watchers.push(watcher);
      }
      const starting = [api()];
      if (options.frontend !== false) {
        frontend = launch('frontend', fileURLToPath(new URL('./developmentFrontend.mjs', import.meta.url)),
          path.join(workspace, 'apps/frontend'), [], options.frontendPort === undefined ? [] : [String(options.frontendPort)]);
        starting.push(bounded(frontend.ready, startupTimeoutMs, 'Frontend startup timed out.'));
      }
      await Promise.all(starting);
      log('Ready. Source/core-build changes reload the API. Enter r to reload or q to stop cleanly.');
    } catch (error) { if (!stopping) { fail(error); throw error; } }
  })();
  void ready.catch(() => {});
  return { ready, stop, restart, done };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arguments_ = process.argv.slice(2);
  if (arguments_.some(argument => argument !== '--api-only')) throw new Error('Usage: node scripts/development.mjs [--api-only]');
  const development = startDevelopment({ frontend: !arguments_.includes('--api-only') });
  const stop = () => { void development.stop().catch(error => console.error(error.message)); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  if (process.send) process.on('disconnect', stop);
  const input = createInterface({ input: process.stdin });
  input.on('line', line => { if (line.trim() === 'q') stop(); else if (line.trim() === 'r') development.restart(); });
  const result = await development.done; input.close(); process.exitCode = result.code;
  if (process.connected) process.disconnect();
}
