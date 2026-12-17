import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readdir, realpath } from 'node:fs/promises';
import path from 'node:path';
import { SODPUB_VERSION, INSTALLATION_RUNTIME_LIMITS as limits, isInstallationRuntimeRequest, escapeRuntimeComposeValues, preservationHash, preservationText,
  isDeploymentObservation, immutableImportedImageMatches, type InstallationRuntimeRequest, type InstallationMaterialization,
  type RuntimeService, type RuntimeMountSource, type PreservationProof, type DeploymentImage, type DeploymentEngine } from '@sodpub/core';
import { observeDeploymentEngine, probeDeploymentImage } from '../../../packages/core/dist/deploymentDocker.js';
import { verifyInstallationMaterialization } from './installationMaterialization.js';
import { InstallationPreservationError, readPreservationFile, writePreservationFile, reservePreservationOutput } from './installationPreservationFiles.js';

const json = (v: unknown) => Buffer.from(JSON.stringify(v, null, 2) + '\n');
const hash = (v: Uint8Array) => createHash('sha256').update(v).digest('hex');
const parse = (v: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(v));
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function fail(message = 'Runtime recipe evidence or explicit target mapping differs'): never { throw new InstallationPreservationError(message); }
const contains = (a: string, b: string) => { const r = path.relative(a, b); return r === '' || r !== '..' && !r.startsWith('..' + path.sep) && !path.isAbsolute(r); };
const overlap = (a: string, b: string) => contains(a, b) || contains(b, a);
const proof = (bytes: Buffer): PreservationProof => ({ bytes: bytes.length, sha256: hash(bytes) });
const hostString = (file: string) => file.split(path.sep).join('/');
type ExternalMount = { service: string; target: string; kind: 'host-file' | 'host-directory' | 'external-volume';
  source: string; state: 'pinned-file' | 'directory-content-unmeasured' | 'volume-content-unmeasured'; proof: PreservationProof | null };
type RuntimeManifest = { schemaVersion: 'sodpub-installation-runtime-1'; runtimeId: string; createdAt: string; version: string;
  collector: { node: string; platform: string; arch: string; executionMode: 'typescript-source' | 'compiled-js' };
  request: PreservationProof; installation: { directory: string; manifestSha256: string; materializationId: string; installationId: string };
  projectName: string; dockerContext: string; expectedEngineId: string; actor: string; rationale: string;
  compose: PreservationProof; emptyEnvironment: PreservationProof; services: Array<{ name: string; role: RuntimeService['role']; image: DeploymentImage; platform: string; capturedBuildBindings: string[] }>;
  externalMounts: ExternalMount[]; newDirectories: string[]; originalGaps: InstallationMaterialization['gaps']; scope: typeof scope };
const scope = { configuration: 'explicit-request-not-original-config-migration', images: 'available-preserved-immutable-ids',
  filesystem: 'explicit-local-bind-host', newDirectories: 'initially-empty-not-restored', externalState: 'not-restored-or-measured',
  nativeCompose: 'not-checked-by-render-or-verify', servicesStarted: false, imagesLoaded: false, signature: 'none' } as const;

async function checkedPath(input: string, kind: 'file' | 'directory') {
  const absolute = path.resolve(input); let current = absolute;
  for (;;) {
    const info = await lstat(current);
    if (info.isSymbolicLink() || (current === absolute && kind === 'file' ? !info.isFile() || info.nlink !== 1 : !info.isDirectory())) fail('Runtime mount path is linked or has another object type');
    const parent = path.dirname(current); if (parent === current) break; current = parent;
  }
  const resolved = await realpath(absolute); if (path.relative(resolved, absolute) !== '') fail(); return resolved;
}
async function requestInput(file: string, sha256: string, confirmedStopped: boolean, localBindHost: boolean, signal: AbortSignal) {
  if (!confirmedStopped || !localBindHost || !preservationHash(sha256)) fail('Exact request pin, stopped target and local daemon bind-host declarations are required');
  const requestFile = path.resolve(file), raw = await readPreservationFile(requestFile, limits.requestBytes, signal, true), request = parse(raw.bytes);
  if (raw.proof.sha256 !== sha256 || !isInstallationRuntimeRequest(request)) return fail('Runtime request schema or bytes disagree with the selected pin');
  const installationDirectory = await checkedPath(path.resolve(path.dirname(requestFile), request.installation.directory), 'directory');
  const installation = (await verifyInstallationMaterialization({ directory: installationDirectory, manifestSha256: request.installation.manifestSha256, confirmedStopped: true, signal })).materialization;
  const captured = parse((await readPreservationFile(path.join(installationDirectory, 'preserved/deployment/capture.json'), limits.metadataBytes, signal, true)).bytes);
  if (!isDeploymentObservation(captured) || captured.installationId !== installation.preservation.installationId) return fail();
  const images = new Map<string, DeploymentImage>();
  for (const row of captured.containers) if (row.image && installation.images.some(i => i.imageId === row.image!.id)) {
    const previous = images.get(row.image.id); if (previous && !immutableImportedImageMatches(previous, row.image)) fail(); images.set(row.image.id, row.image);
  }
  const selected = request.services.map(service => {
    const image = images.get(service.imageId); if (!image || image.os !== 'linux') return fail('Every runtime service needs an available preserved Linux image');
    return { name: service.name, role: service.role, image, platform: [image.os, image.architecture, image.variant].filter(Boolean).join('/'),
      capturedBuildBindings: captured.containers.filter(c => c.image?.id === image.id && c.selection.component === service.role && c.build.state === 'captured').map(c => c.selection.id).sort() };
  });
  return { requestFile, raw, request, installationDirectory, installation, selected };
}
type Input = Awaited<ReturnType<typeof requestInput>>;
async function hostInputs(input: Input, signal: AbortSignal) {
  const items = new Map<string, { path: string; proof: PreservationProof | null }>();
  for (const service of input.request.services) for (const mount of service.mounts) {
    signal.throwIfAborted(); const source = mount.source;
    if (source.kind !== 'host-file' && source.kind !== 'host-directory') continue;
    const file = await checkedPath(path.resolve(path.dirname(input.requestFile), source.path), source.kind === 'host-file' ? 'file' : 'directory');
    if (overlap(file, input.installationDirectory) || overlap(file, input.requestFile)) fail('External host mappings must be separate from the installation and request');
    const retained = source.kind === 'host-file' ? (await readPreservationFile(file, 4 * 1024 ** 2, signal)).proof : null;
    if (source.kind === 'host-file' && retained!.sha256 !== source.sha256) fail('External file does not match the declared pin');
    items.set(service.name + ':' + mount.target, { path: file, proof: retained });
  }
  return items;
}
function newDirectories(input: Input) {
  return [...new Set(input.request.services.flatMap(s => s.mounts).flatMap(m => m.source.kind === 'new-directory' ? [m.source.id] : []))].sort();
}
async function checkFreshDirectories(directory: string, ids: string[], signal: AbortSignal) {
  if (!ids.length) return;
  const state = await checkedPath(path.join(directory, 'state'), 'directory');
  if (!equal((await readdir(state)).sort(), ids)) fail('Unexpected first-start state directories');
  for (const id of ids) {
    signal.throwIfAborted(); const target = await checkedPath(path.join(state, id), 'directory');
    if ((await readdir(target)).length) fail('First-start directory is no longer empty; use operational observations after startup');
  }
}
async function definition(input: Input, output: string, signal: AbortSignal) {
  const external = await hostInputs(input, signal), externalMounts: ExternalMount[] = [], volumes: Record<string, unknown> = Object.create(null);
  const services: Record<string, unknown> = Object.create(null);
  const resolve = (service: RuntimeService, target: string, source: RuntimeMountSource) => {
    if (source.kind === 'external-volume') {
      const key = 'external-' + Object.keys(volumes).length; volumes[key] = { external: true, name: source.name };
      externalMounts.push({ service: service.name, target, kind: source.kind, source: source.name, state: 'volume-content-unmeasured', proof: null });
      return { type: 'volume', source: key, target, volume: { nocopy: true } };
    }
    let file: string;
    if (source.kind === 'api-data') { if (!input.installation.apiData) fail('API snapshot data is unavailable; select an explicitly new directory for a fresh installation'); file = path.join(input.installationDirectory, input.installation.apiData.directory); }
    else if (source.kind === 'new-directory') file = path.join(output, 'state', source.id);
    else if (source.kind === 'configuration') { const value = input.installation.configuration.find(v => v.id === source.id); if (!value) return fail('Selected materialized configuration is unavailable'); file = path.join(input.installationDirectory, ...value.path.split('/')); }
    else if (source.kind === 'profile') { const value = input.installation.profiles.find(v => v.id === source.id); if (!value) return fail('Selected materialized profile is unavailable'); file = path.join(input.installationDirectory, ...value.directory.split('/')); }
    else {
      const value = external.get(service.name + ':' + target)!; file = value.path;
      externalMounts.push({ service: service.name, target, kind: source.kind, source: file, state: source.kind === 'host-file' ? 'pinned-file' : 'directory-content-unmeasured', proof: value.proof });
    }
    return { type: 'bind', source: hostString(file), target, bind: { create_host_path: false } };
  };
  for (const service of input.request.services) {
    const selected = input.selected.find(s => s.name === service.name)!;
    const s: Record<string, unknown> = { image: service.imageId, platform: selected.platform, pull_policy: 'never', init: true,
      read_only: service.readOnly, restart: service.restart, stop_grace_period: service.stopGraceSeconds + 's', environment: service.environment };
    if (service.command !== null) s.command = service.command;
    if (service.entrypoint !== null) s.entrypoint = service.entrypoint;
    if (service.user !== null) s.user = service.user;
    if (service.workingDirectory !== null) s.working_dir = service.workingDirectory;
    if (service.tmpfsMiB) s.tmpfs = ['/tmp:mode=1777,size=' + service.tmpfsMiB + 'm'];
    if (service.mounts.length) s.volumes = service.mounts.map(m => ({ ...resolve(service, m.target, m.source), read_only: m.readOnly }));
    if (service.ports.length) s.ports = service.ports.map(p => ({ target: p.target, published: String(p.published), host_ip: p.hostIp, protocol: p.protocol }));
    if (service.dependsOn.length) s.depends_on = Object.fromEntries(service.dependsOn.map(d => [d.service, { condition: d.condition, required: true }]));
    const health = service.healthcheck;
    if (health) s.healthcheck = { test: health.test, interval: health.intervalSeconds + 's', timeout: health.timeoutSeconds + 's', retries: health.retries, start_period: health.startPeriodSeconds + 's' };
    services[service.name] = s;
  }
  const literal: Record<string, unknown> = { name: input.request.projectName, services };
  if (Object.keys(volumes).length) literal.volumes = volumes;
  return { bytes: json(escapeRuntimeComposeValues(literal)), literal, externalMounts };
}
const collector = (): RuntimeManifest['collector'] => ({ node: process.version, platform: process.platform, arch: process.arch,
  executionMode: path.extname(import.meta.filename) === '.ts' ? 'typescript-source' : 'compiled-js' });
function manifest(input: Input, rendered: Awaited<ReturnType<typeof definition>>, metadata: Pick<RuntimeManifest, 'runtimeId' | 'createdAt' | 'collector'>): RuntimeManifest {
  return { schemaVersion: 'sodpub-installation-runtime-1', runtimeId: metadata.runtimeId, createdAt: metadata.createdAt, version: SODPUB_VERSION, collector: metadata.collector,
    request: input.raw.proof, installation: { directory: input.installationDirectory, manifestSha256: input.request.installation.manifestSha256,
      materializationId: input.installation.materializationId, installationId: input.installation.preservation.installationId },
    projectName: input.request.projectName, dockerContext: input.request.dockerContext, expectedEngineId: input.request.expectedEngineId, actor: input.request.actor, rationale: input.request.rationale,
    compose: proof(rendered.bytes), emptyEnvironment: proof(Buffer.alloc(0)), services: input.selected, externalMounts: rendered.externalMounts,
    newDirectories: newDirectories(input), originalGaps: input.installation.gaps, scope };
}
export async function renderInstallationRuntime(options: { requestFile: string; requestSha256: string; output: string; confirmedStopped: boolean; localBindHost: boolean; signal: AbortSignal }) {
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]);
  const input = await requestInput(options.requestFile, options.requestSha256, options.confirmedStopped, options.localBindHost, signal), external = await hostInputs(input, signal);
  const directory = await reservePreservationOutput(options.output, [input.requestFile, input.installationDirectory, ...[...external.values()].map(v => v.path)]);
  const directories = newDirectories(input);
  if (directories.length) { await mkdir(path.join(directory, 'state'), { mode: 0o700 }); for (const id of directories) { signal.throwIfAborted(); await mkdir(path.join(directory, 'state', id), { mode: 0o700 }); } }
  const rendered = await definition(input, directory, signal), value = manifest(input, rendered, { runtimeId: randomUUID(), createdAt: new Date().toISOString(), collector: collector() });
  await writePreservationFile(path.join(directory, 'runtime-request.json'), input.raw.bytes);
  await writePreservationFile(path.join(directory, 'compose.json'), rendered.bytes);
  await writePreservationFile(path.join(directory, 'empty.env'), Buffer.alloc(0));
  // Before sealing, re-read the operator-selected request and complete prepared target; no source path is executed.
  const again = await requestInput(options.requestFile, options.requestSha256, true, true, signal), repeated = await definition(again, directory, signal);
  if (!equal(manifest(again, repeated, value), value)) fail('Runtime inputs changed before finalization');
  for (const [file, expected] of [['runtime-request.json', input.raw.proof], ['compose.json', value.compose], ['empty.env', value.emptyEnvironment]] as const)
    if (!equal((await readPreservationFile(path.join(directory, file), limits.metadataBytes, signal)).proof, expected)) fail('Runtime output changed before finalization');
  await checkFreshDirectories(directory, directories, signal);
  const stored = await writePreservationFile(path.join(directory, 'runtime.json'), json(value));
  await writePreservationFile(path.join(directory, 'runtime.sha256'), Buffer.from(stored.sha256 + '  runtime.json\n'));
  return { directory, manifestSha256: stored.sha256, runtime: value };
}
export async function verifyInstallationRuntime(options: { requestFile: string; requestSha256: string; directory: string; manifestSha256: string; confirmedStopped: boolean; localBindHost: boolean; signal: AbortSignal }) {
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]);
  if (!preservationHash(options.manifestSha256)) fail('An exact runtime manifest pin is required');
  const directory = await checkedPath(options.directory, 'directory'), raw = await readPreservationFile(path.join(directory, 'runtime.json'), limits.metadataBytes, signal, true), value = parse(raw.bytes);
  if (raw.proof.sha256 !== options.manifestSha256 || !object(value) || typeof value.runtimeId !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value.runtimeId)
    || typeof value.createdAt !== 'string' || value.createdAt.length > 40 || !Number.isFinite(Date.parse(value.createdAt)) || !object(value.collector)
    || Object.keys(value.collector).length !== 4 || !['node', 'platform', 'arch'].every(k => preservationText((value.collector as Record<string, unknown>)[k], 40))
    || !['compiled-js', 'typescript-source'].includes(String(value.collector.executionMode))) return fail();
  const input = await requestInput(options.requestFile, options.requestSha256, options.confirmedStopped, options.localBindHost, signal);
  const external = await hostInputs(input, signal);
  if ([input.requestFile, input.installationDirectory, ...[...external.values()].map(v => v.path)].some(p => overlap(p, directory))) fail();
  const rendered = await definition(input, directory, signal), expected = manifest(input, rendered, value as unknown as RuntimeManifest);
  if (!equal(value, expected)) fail('Runtime recipe does not match current explicit inputs');
  for (const [file, expectedProof] of [['runtime-request.json', input.raw.proof], ['compose.json', expected.compose], ['empty.env', expected.emptyEnvironment]] as const)
    if (!equal((await readPreservationFile(path.join(directory, file), limits.metadataBytes, signal)).proof, expectedProof)) fail();
  const checksum = await readPreservationFile(path.join(directory, 'runtime.sha256'), 128, signal, true);
  if (checksum.bytes.toString('utf8') !== raw.proof.sha256 + '  runtime.json\n') fail();
  const entries = (await readdir(directory)).sort(), expectedEntries = ['runtime-request.json', 'compose.json', 'empty.env', 'runtime.json', 'runtime.sha256', ...(expected.newDirectories.length ? ['state'] : [])].sort();
  if (!equal(entries, expectedEntries)) fail('Unexpected runtime output entries');
  await checkFreshDirectories(directory, expected.newDirectories, signal);
  if (!equal((await readPreservationFile(path.join(directory, 'runtime.json'), limits.metadataBytes, signal)).proof, raw.proof)) fail('Runtime manifest changed during verification');
  return { directory, manifestSha256: raw.proof.sha256, runtime: expected, literal: rendered.literal };
}

/** Fixed native Compose config invocation, never up/run/build/pull, with bounded private output and owned-child cancellation. */
async function nativeQuery(request: InstallationRuntimeRequest, directory: string, command: 'config' | 'version', signal: AbortSignal): Promise<Buffer> {
  const scope = AbortSignal.any([signal, AbortSignal.timeout(limits.commandMs)]); scope.throwIfAborted();
  const environment = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith('COMPOSE_')));
  const args = command === 'version' ? ['--context', request.dockerContext, 'compose', 'version', '--format', 'json']
    : ['--context', request.dockerContext, 'compose', '--project-name', request.projectName, '--project-directory', directory,
      '--env-file', path.join(directory, 'empty.env'), '--file', path.join(directory, 'compose.json'), 'config', '--format', 'json'];
  const child = spawn('docker', args,
    { shell: false, windowsHide: true, cwd: directory, env: environment, stdio: ['ignore', 'pipe', 'pipe'] });
  const parts: Buffer[] = []; let bytes = 0, stderr = 0, bad = false, closed = false, timer: ReturnType<typeof setTimeout> | undefined;
  const completion = new Promise<number | null>(resolve => child.once('close', code => { closed = true; resolve(code); }));
  const stop = () => { bad = true; if (!closed) child.kill('SIGTERM'); child.stdout.destroy(); child.stderr.destroy();
    if (!closed && !timer) { timer = setTimeout(() => { if (!closed) child.kill('SIGKILL'); }, 1000); timer.unref(); } };
  child.on('error', stop); child.stdout.on('error', stop); child.stderr.on('error', stop);
  child.stdout.on('data', (part: Buffer) => { bytes += part.length; if (bytes > limits.metadataBytes) stop(); else parts.push(part); });
  child.stderr.on('data', (part: Buffer) => { stderr += part.length; if (stderr > 65536) stop(); });
  scope.addEventListener('abort', stop, { once: true }); if (scope.aborted) stop();
  try { const code = await completion; if (bad || scope.aborted || code !== 0) fail('Native Compose configuration is unavailable'); return Buffer.concat(parts, bytes); }
  finally { scope.removeEventListener('abort', stop); if (timer) clearTimeout(timer); }
}
function nativeMatches(value: unknown, literal: Record<string, unknown>) {
  const stable = (v: unknown): unknown => Array.isArray(v) ? v.map(stable) : object(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, stable(x)])) : v;
  const same = (a: unknown, b: unknown) => equal(stable(a), stable(b));
  if (!object(value) || Object.keys(value).some(k => !['name', 'services', 'networks', 'volumes'].includes(k)) || value.name !== literal.name || !object(value.services) || !object(literal.services)
    || !equal(Object.keys(value.services).sort(), Object.keys(literal.services).sort())) return false;
  if (!object(value.networks) || !equal(Object.keys(value.networks), ['default']) || !object(value.networks.default)
    || Object.keys(value.networks.default).some(k => k !== 'name') || value.networks.default.name !== String(literal.name) + '_default') return false;
  for (const [name, expected] of Object.entries(literal.services)) {
    const actual = value.services[name]; if (!object(actual) || !object(expected)) return false;
    if (Object.keys(actual).some(k => !Object.hasOwn(expected, k) && k !== 'networks')) return false;
    if (!object(actual.networks) || !equal(Object.keys(actual.networks), ['default']) || !(actual.networks.default === null || object(actual.networks.default) && Object.keys(actual.networks.default).length === 0)) return false;
    for (const key of ['image', 'platform', 'pull_policy', 'init', 'read_only', 'restart', 'stop_grace_period', 'user', 'working_dir'])
      if (Object.hasOwn(expected, key) && !equal(actual[key], expected[key])) return false;
    for (const key of ['command', 'entrypoint']) if (expected[key] !== undefined && !same(actual[key], expected[key])) return false;
    if (!same(actual.environment ?? {}, expected.environment)) return false;
    if (object(expected.healthcheck)) {
      const h = actual.healthcheck, e = expected.healthcheck;
      if (!object(h) || h.disable === true || !same(h.test, e.test) || h.interval !== e.interval || h.timeout !== e.timeout || h.retries !== e.retries || (h.start_period ?? '0s') !== e.start_period) return false;
    }
    const dependencies = (v: unknown) => object(v) ? Object.fromEntries(Object.entries(v).map(([k, d]) => [k, object(d) ? { condition: d.condition, required: d.required ?? true, restart: d.restart ?? false } : null])) : {};
    if (!same(dependencies(actual.depends_on), dependencies(expected.depends_on))) return false;
    const ports = (v: unknown) => Array.isArray(v) ? v.map(p => object(p) ? [p.target, String(p.published), p.host_ip, p.protocol] : null).sort() : [];
    if (!same(ports(actual.ports), ports(expected.ports))) return false;
    const mounts = (v: unknown) => Array.isArray(v) ? v.map(m => object(m) ? [m.type, m.type === 'bind' && typeof m.source === 'string' ? path.resolve(m.source) : m.source, m.target, m.read_only ?? false,
      m.type === 'bind' && object(m.bind) ? m.bind.create_host_path ?? false : m.type === 'volume' && object(m.volume) ? m.volume.nocopy ?? false : null] : null).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : [];
    if (!same(mounts(actual.volumes), mounts(expected.volumes))) return false;
    const tmpfs = (v: unknown) => Array.isArray(v) ? v.map(entry => {
      if (typeof entry !== 'string') return null;
      const [target, options, ...rest] = entry.split(':'); if (rest.length || target !== '/tmp' || !options) return null;
      const entries = options.split(',').map(option => {
        const match = /^size=(\d+)([kmgt]?)$/i.exec(option); return match ? 'size=' + Number(match[1]) * 1024 ** (match[2] ? 'kmgt'.indexOf(match[2].toLowerCase()) + 1 : 0) : option;
      }).sort();
      return [target, entries];
    }) : [];
    // Invalid native forms must not compare equal to a valid requested form.
    if (!same(tmpfs(actual.tmpfs), tmpfs(expected.tmpfs))) return false;
  }
  const volumes = (v: unknown) => object(v) ? Object.entries(v).map(([key, entry]) => object(entry) ? [key, entry.external, entry.name] : null).sort() : [];
  return equal(volumes(value.volumes), volumes(literal.volumes));
}
export async function checkInstallationRuntime(options: Parameters<typeof verifyInstallationRuntime>[0] & { output: string }) {
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(limits.operationMs)]), verified = await verifyInstallationRuntime({ ...options, signal });
  const requestRaw = await readPreservationFile(path.resolve(options.requestFile), limits.requestBytes, signal, true), request = parse(requestRaw.bytes);
  if (requestRaw.proof.sha256 !== options.requestSha256 || !isInstallationRuntimeRequest(request)) return fail();
  const directory = await reservePreservationOutput(options.output, [verified.directory, path.resolve(options.requestFile), verified.runtime.installation.directory,
    ...verified.runtime.externalMounts.filter(m => m.kind !== 'external-volume').map(m => m.source)]);
  const rows: Array<{ service: string; imageId: string; state: 'matched' | 'different' | 'not-listed' | 'unavailable' }> = [];
  let before: DeploymentEngine | null = null, after: DeploymentEngine | null = null, native: PreservationProof | null = null, composeVersionProof: PreservationProof | null = null,
    composeVersion: string | null = null, matches = false, error: 'unavailable' | 'interrupted' | null = null;
  try {
    before = await observeDeploymentEngine(request.dockerContext, signal); if (before.id !== request.expectedEngineId) fail('Selected context points at another daemon');
    const versionRaw = await nativeQuery(request, verified.directory, 'version', signal);
    composeVersionProof = await writePreservationFile(path.join(directory, 'compose-version.json'), versionRaw);
    const version = parse(versionRaw); if (!object(version) || !preservationText(version.version, 128)) fail('Compose version response is unavailable'); composeVersion = version.version;
    const raw = await nativeQuery(request, verified.directory, 'config', signal);
    native = await writePreservationFile(path.join(directory, 'native-compose.json'), raw);
    // Compose config re-escapes dollars in serialized output, including JSON. Compare that wire representation;
    // never resolve host variables or accept both representations heuristically for literal credentials/commands.
    const value = parse(raw); matches = nativeMatches(value, escapeRuntimeComposeValues(verified.literal) as Record<string, unknown>);
    for (const selected of verified.runtime.services) {
      signal.throwIfAborted();
      try { const observed = await probeDeploymentImage(request.dockerContext, selected.image.id, signal); rows.push({ service: selected.name, imageId: selected.image.id,
        state: observed.image ? immutableImportedImageMatches(observed.image, selected.image) ? 'matched' : 'different' : 'not-listed' }); }
      catch { signal.throwIfAborted(); rows.push({ service: selected.name, imageId: selected.image.id, state: 'unavailable' }); }
    }
    after = await observeDeploymentEngine(request.dockerContext, signal); if (!equal(before, after)) fail('Daemon changed during runtime configuration check');
    // Recheck all explicit files, empty directories and before-start target after the native reader.
    await verifyInstallationRuntime({ ...options, signal });
  } catch { error = signal.aborted ? 'interrupted' : 'unavailable'; }
  const value = { schemaVersion: 'sodpub-installation-runtime-check-1', checkId: randomUUID(), observedAt: new Date().toISOString(), runtimeId: verified.runtime.runtimeId,
    runtimeManifestSha256: verified.manifestSha256, request: requestRaw.proof, engineBefore: before, engineAfter: after, composeVersion, composeVersionProof, nativeConfiguration: native,
    nativeModelMatches: matches, expectedServices: verified.runtime.services.length, images: rows,
    selectedConfigurationConfirmed: error === null && matches && before !== null && after !== null && equal(before, after) && rows.length === verified.runtime.services.length && rows.every(r => r.state === 'matched'),
    error, originalGaps: verified.runtime.originalGaps, externalMounts: verified.runtime.externalMounts,
    scope: 'native-config-and-selected-image-responses-only; local-bind-host-asserted; no-load-build-start-or-external-content-verification' };
  const stored = await writePreservationFile(path.join(directory, 'check.json'), json(value));
  await writePreservationFile(path.join(directory, 'check.sha256'), Buffer.from(stored.sha256 + '  check.json\n'));
  return { directory, sha256: stored.sha256, check: value };
}
