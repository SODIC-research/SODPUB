import { lstat, open } from 'node:fs/promises';
import path from 'node:path';
import { isIP } from 'node:net';
import { CONFIG_SCHEMA, LIMITS, type Config, type Target } from './protocol.js';

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, allowed: string[]) => Object.keys(value).every(key => allowed.includes(key));
const integer = (value: unknown, min: number, max: number): value is number => Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= max;
function target(value: unknown): Target {
  if (!object(value) || typeof value.id !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(value.id)
    || typeof value.label !== 'string' || !value.label.trim() || value.label.length > 120 || /[\u0000-\u001f\u007f]/u.test(value.label)
    || typeof value.enabled !== 'boolean') throw new Error('Each target requires a unique short id, label and explicit enabled flag');
  const base = { id: value.id, label: value.label, enabled: value.enabled };
  if (value.type === 'tcp') {
    if (!exact(value, ['id', 'label', 'enabled', 'type', 'host', 'port']) || typeof value.host !== 'string'
      || !(isIP(value.host) || /^[a-z0-9](?:[a-z0-9._-]{0,251}[a-z0-9])?$/i.test(value.host)) || !integer(value.port, 1, 65535)) throw new Error('Invalid TCP target: ' + value.id);
    return { ...base, type: 'tcp', host: value.host, port: value.port };
  }
  if (value.type !== 'http' || !exact(value, ['id', 'label', 'enabled', 'type', 'url', 'expectedStatus', 'containsText', 'jsonEquals'])
    || typeof value.url !== 'string' || value.url.length > 2048 || /[\u0000-\u0020\u007f]/u.test(value.url)) throw new Error('Invalid HTTP target: ' + value.id);
  const url = new URL(value.url);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.href.includes('?') || url.href.includes('#') || url.href.length > 2048 || !integer(value.expectedStatus ?? 200, 200, 599)) throw new Error('Use bounded public HTTP(S) health URLs without credentials, query or fragment');
  if (value.containsText !== undefined && (typeof value.containsText !== 'string' || !value.containsText || value.containsText.length > 160)) throw new Error('Invalid text expectation: ' + value.id);
  if (value.jsonEquals !== undefined && (!object(value.jsonEquals) || !Object.keys(value.jsonEquals).length || Object.keys(value.jsonEquals).length > 4
    || Object.entries(value.jsonEquals).some(([key, expected]) => !/^[a-z][a-z0-9_-]{0,31}$/i.test(key) || !(typeof expected === 'boolean' || typeof expected === 'string' && expected.length <= 160)))) throw new Error('Invalid JSON expectation: ' + value.id);
  if (value.containsText !== undefined && value.jsonEquals !== undefined) throw new Error('Choose one body interpretation: ' + value.id);
  return { ...base, type: 'http', url: url.href, expectedStatus: Number(value.expectedStatus ?? 200),
    ...(value.containsText === undefined ? {} : { containsText: value.containsText as string }),
    ...(value.jsonEquals === undefined ? {} : { jsonEquals: { ...value.jsonEquals as Record<string, string | boolean> } }) };
}
export function normalizeConfig(value: unknown): Config {
  if (!object(value) || !exact(value, ['schemaVersion', 'intervalMs', 'timeoutMs', 'targets']) || value.schemaVersion !== CONFIG_SCHEMA
    || !integer(value.intervalMs, 5000, 300000) || !integer(value.timeoutMs, 500, 10000)
    || !Array.isArray(value.targets) || !value.targets.length || value.targets.length > LIMITS.targets) throw new Error('Invalid bounded monitor configuration');
  const targets = value.targets.map(target);
  if (new Set(targets.map(entry => entry.id)).size !== targets.length) throw new Error('Distinct monitor target ids required');
  return { schemaVersion: CONFIG_SCHEMA, intervalMs: value.intervalMs, timeoutMs: value.timeoutMs, targets };
}
/** Only the explicitly selected configuration file is read; no API data root. */
export async function readConfig(file: string) {
  const full = path.resolve(file), before = await lstat(full);
  if (!before.isFile() || before.isSymbolicLink() || before.size > LIMITS.configBytes) throw new Error('Monitor configuration must be a regular file of at most 64 KiB');
  const handle = await open(full, 'r');
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.dev !== before.dev || info.ino !== before.ino || info.size !== before.size) throw new Error('Configuration changed while opening');
    const bytes = Buffer.alloc(LIMITS.configBytes + 1); let length = 0;
    while (length < bytes.length) { const read = await handle.read(bytes, length, bytes.length - length, length); if (!read.bytesRead) break; length += read.bytesRead; }
    const after = await handle.stat();
    if (length !== info.size || length > LIMITS.configBytes || after.size !== info.size || after.mtimeMs !== info.mtimeMs) throw new Error('Configuration changed or exceeded its limit');
    let value: unknown;
    try { value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length)).replace(/^\uFEFF/u, '')); }
    catch { throw new Error('Monitor configuration must contain valid UTF-8 JSON'); }
    return normalizeConfig(value);
  } finally { await handle.close(); }
}
export function listenerSettings(env: NodeJS.ProcessEnv) {
  const host = env.SODPUB_STATUS_HOST ?? '127.0.0.1', portText = env.SODPUB_STATUS_PORT ?? '5174', key = env.SODPUB_STATUS_KEY ?? '';
  if (!(isIP(host) || host === 'localhost') || !/^[1-9][0-9]{0,4}$/.test(portText) || !integer(Number(portText), 1, 65535)) throw new Error('Invalid monitor listener host/port');
  if (key && !/^[!-~]{32,256}$/.test(key)) throw new Error('Monitor key requires 32 to 256 visible ASCII characters without spaces');
  const loopback = host === 'localhost' || host === '::1' || isIP(host) === 4 && host.startsWith('127.');
  if (!loopback && !key) throw new Error('Set SODPUB_STATUS_KEY before binding outside loopback');
  return { host, port: Number(portText), key };
}
