import type { Express, NextFunction, Request, Response } from 'express';

/** Track handler completion even if the HTTP client disconnects before its async work ends. */
export function trackApiActivity(app: Express) {
  const pending = new Set<Promise<unknown>>();
  let stopping = false;
  const diagnostics = new Set(['/health', '/api/auth/config', '/api/auth/session', '/api/ops/data-ownership']);
  const follow = (result: unknown, next: NextFunction) => {
    if (!result || typeof (result as Promise<unknown>).then !== 'function') return result;
    const task = Promise.resolve(result).catch(next); pending.add(task);
    void task.finally(() => pending.delete(task)).catch(() => undefined);
    return task;
  };
  const wrap = (input: unknown): unknown => {
    if (Array.isArray(input)) return input.map(wrap);
    if (typeof input !== 'function') return input;
    if (input.length === 4) return (error: unknown, req: Request, res: Response, next: NextFunction) => follow(input(error, req, res, next), next);
    return (req: Request, res: Response, next: NextFunction) => {
      if (stopping && !diagnostics.has(req.originalUrl.split('?')[0])) {
        if (!res.headersSent) res.set('Cache-Control', 'no-store').status(503).json({ error: 'data-owner-unavailable' });
        return;
      }
      // Callback middleware (notably multipart uploads) can still be writing after client close.
      // Wait for next(), response completion, or its returned promise; close alone is insufficient.
      let done = () => {};
      if (input.length >= 3) {
        let resolve!: () => void;
        const completion = new Promise<void>(finish => { resolve = finish; }); pending.add(completion);
        done = () => { res.off('finish', done); pending.delete(completion); resolve(); };
        res.once('finish', done);
      }
      const continueRequest: NextFunction = (error?: unknown) => { done(); return next(error); };
      try {
        const result = follow(input(req, res, continueRequest), continueRequest);
        if (result && typeof (result as Promise<unknown>).then === 'function') void Promise.resolve(result).finally(done).catch(() => undefined);
        return result;
      } catch (error) { done(); throw error; }
    };
  };
  const methods = new Set(['use', 'get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'all']);
  const routes = new Proxy(app, { get(target, key, receiver) {
    const original = Reflect.get(target, key, receiver);
    if (typeof key !== 'string' || !methods.has(key)) return original;
    return (...args: unknown[]) => {
      // Express also uses get(setting) to read application settings.
      const mapped = key === 'use' ? args.map(wrap) : args.length === 1 ? args : [args[0], ...args.slice(1).map(wrap)];
      const result = Reflect.apply(original, target, mapped);
      return result === app ? routes : result;
    };
  } });
  return { routes, stop() { stopping = true; }, async drain() { while (pending.size) await Promise.allSettled([...pending]); } };
}
