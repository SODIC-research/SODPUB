import { createHash, randomUUID } from 'node:crypto';
import { MONITOR_SCHEMA, LIMITS, type Config, type Snapshot, type TargetObservation, type Event, type Result } from './protocol.js';
import { probe } from './probe.js';

/** Independent operational observations only. No API/job stores, audit writes,
 * credentials, automatic repair or cross-restart continuity are involved. */
export class StatusMonitor {
  private readonly stopped = new AbortController();
  private readonly targets: TargetObservation[];
  private readonly events: Event[] = [];
  private readonly bootId = randomUUID();
  private readonly startedAt = new Date().toISOString();
  private readonly configurationSha256: string;
  private readonly staleAfterMs: number;
  private sequence = 0;
  private skippedPolls = 0;
  private internalFailures = 0;
  private lastRunFailed = false;
  private pending?: Promise<void>;
  private timer?: NodeJS.Timeout;
  private lastCompletedAt?: string;
  constructor(private readonly config: Config, private readonly version: string) {
    this.configurationSha256 = createHash('sha256').update(JSON.stringify(config)).digest('hex');
    this.staleAfterMs = config.intervalMs + Math.ceil(config.targets.filter(target => target.enabled).length / LIMITS.concurrency) * config.timeoutMs + 1000;
    this.targets = config.targets.map(target => ({ id: target.id, label: target.label, enabled: target.enabled, type: target.type,
      endpoint: target.type === 'http' ? target.url : `${target.host.includes(':') ? '[' + target.host + ']' : target.host}:${target.port}`,
      scope: target.type === 'tcp' ? 'tcp-connect' : target.containsText !== undefined ? 'http-text' : target.jsonEquals !== undefined ? 'http-json' : 'http-status',
      state: target.enabled ? 'unknown' : 'disabled', code: target.enabled ? 'waiting' : 'disabled', durationMs: 0,
      samples: 0, passed: 0, failed: 0, consecutiveFailures: 0, stale: false }));
  }
  start() {
    if (this.timer || this.stopped.signal.aborted) throw new Error('Monitor can start only once');
    this.tick(); this.timer = setInterval(() => this.tick(), this.config.intervalMs);
  }
  private tick() {
    if (this.stopped.signal.aborted) return;
    if (this.pending) { this.skippedPolls++; return; }
    this.pending = this.sample().catch(() => { this.internalFailures++; this.lastRunFailed = true; }).finally(() => { this.pending = undefined; });
  }
  private async sample() {
    const enabled = this.config.targets.flatMap((target, index) => target.enabled ? [{ target, index }] : []);
    let cursor = 0;
    const workers = Array.from({ length: Math.min(LIMITS.concurrency, enabled.length) }, async () => {
      while (!this.stopped.signal.aborted && cursor < enabled.length) {
        const selected = enabled[cursor++], result = await probe(selected.target, this.config.timeoutMs, this.stopped.signal);
        if (!this.stopped.signal.aborted) this.observe(selected.index, result);
      }
    });
    const outcomes = await Promise.allSettled(workers);
    const failures = outcomes.filter(outcome => outcome.status === 'rejected').length;
    this.internalFailures += failures; this.lastRunFailed = failures > 0;
    if (!this.stopped.signal.aborted) this.lastCompletedAt = new Date().toISOString();
  }
  private observe(index: number, result: Result) {
    const before = this.targets[index], changed = !before.checkedAt || before.state !== result.state || before.code !== result.code || before.httpStatus !== result.httpStatus;
    const failed = result.state === 'down' || result.state === 'degraded';
    const { httpStatus: _oldStatus, firstFailureAt: _oldFailure, ...base } = before;
    this.targets[index] = { ...base, ...result, samples: before.samples + 1, passed: before.passed + Number(result.state === 'up'),
      failed: before.failed + Number(failed), consecutiveFailures: failed ? before.consecutiveFailures + 1 : 0,
      ...(failed ? { firstFailureAt: before.firstFailureAt ?? result.checkedAt } : {}),
      lastChangedAt: changed ? result.checkedAt : before.lastChangedAt, stale: false };
    if (changed) {
      this.events.push({ sequence: ++this.sequence, at: result.checkedAt, targetId: before.id, state: result.state, code: result.code,
        ...(result.httpStatus === undefined ? {} : { httpStatus: result.httpStatus }) });
      if (this.events.length > LIMITS.events) this.events.shift();
    }
  }
  isResponsive() {
    return !this.stopped.signal.aborted && !this.lastRunFailed && !!this.lastCompletedAt && Date.now() - Date.parse(this.lastCompletedAt) <= this.staleAfterMs;
  }
  snapshot(): Snapshot {
    const now = Date.now();
    return { schemaVersion: MONITOR_SCHEMA, bootId: this.bootId, version: this.version, startedAt: this.startedAt, observedAt: new Date(now).toISOString(),
      configurationSha256: this.configurationSha256, persistence: 'memory', intervalMs: this.config.intervalMs, timeoutMs: this.config.timeoutMs,
      staleAfterMs: this.staleAfterMs, checking: !!this.pending, observerHealthy: this.isResponsive(), ...(this.lastCompletedAt ? { lastCompletedAt: this.lastCompletedAt } : {}),
      skippedPolls: this.skippedPolls, internalFailures: this.internalFailures,
      eventWindow: { scope: 'since-monitor-start', limit: LIMITS.events, firstSequence: this.events[0]?.sequence ?? null, lastSequence: this.sequence, dropped: this.sequence - this.events.length },
      targets: this.targets.map(target => ({ ...target, stale: target.enabled && (!target.checkedAt || now - Date.parse(target.checkedAt) > this.staleAfterMs) })),
      events: this.events.map(event => ({ ...event })) };
  }
  async stop() {
    if (this.timer) clearInterval(this.timer);
    this.stopped.abort(); await this.pending;
  }
}
