import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { BUILD_LIMITS, isBuildIdentity, canonicalBuildIdentity, canonicalBuildGroup, type BuildIdentity, type BuildComponent } from './buildIdentityProtocol.js';
import { DEPLOYMENT_LIMITS as limits, isDeploymentContainer, isDeploymentEngine, isDeploymentImage, deploymentText,
  type DeploymentContainer, type DeploymentEngine, type DeploymentImage } from './deploymentObservationProtocol.js';

const digest = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const parse = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: object, keys: string[]) => Object.keys(v).length === keys.length && Object.keys(v).every(key => keys.includes(key));
const lexical = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const absentString = (v: unknown): string | null => v === null || v === '' ? null : typeof v === 'string' ? v : (() => { throw new Error('Invalid projection'); })();
export class DeploymentDockerError extends Error { constructor() { super('Docker observation unavailable'); } }

/** Only the fixed read-only commands below reach this helper. Never expose arbitrary command arguments through the CLI. */
async function docker(context: string, args: string[], maximum: number, signal: AbortSignal): Promise<Buffer> {
  signal.throwIfAborted();
  const overflow = new AbortController(), deadline = AbortSignal.any([signal, overflow.signal, AbortSignal.timeout(limits.commandMs)]);
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = []; let bytes = 0, stderrBytes = 0, failed = false;
    const child = spawn('docker', ['--context', context, ...args], { windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'pipe'], signal: deadline });
    child.stdout.on('data', (part: Buffer) => { bytes += part.length; if (bytes > maximum) { failed = true; parts.length = 0; overflow.abort(); } else if (!failed) parts.push(part); });
    // Docker errors can contain host paths or daemon details: count/discard them, never persist or print them.
    child.stderr.on('data', (part: Buffer) => { stderrBytes += part.length; if (stderrBytes > 65536) { failed = true; overflow.abort(); } });
    child.on('error', () => { failed = true; });
    // Wait for the owned CLI process to close, including cancellation. No retry or container mutation follows.
    child.on('close', code => { if (failed || code !== 0 || deadline.aborted) reject(new DeploymentDockerError()); else resolve(Buffer.concat(parts, bytes)); });
  });
}
const engineFormat = '{"id":{{json .ID}},"serverVersion":{{json .ServerVersion}},"osType":{{json .OSType}},"architecture":{{json .Architecture}},"kernelVersion":{{json .KernelVersion}},"operatingSystem":{{json .OperatingSystem}}}';
const containerFormat = '{"id":{{json .Id}},"name":{{json .Name}},"created":{{json .Created}},"imageId":{{json .Image}},"imageReference":{{json .Config.Image}},'
  + '"compose":{"project":{{json (index .Config.Labels "com.docker.compose.project")}},"service":{{json (index .Config.Labels "com.docker.compose.service")}},"configHash":{{json (index .Config.Labels "com.docker.compose.config-hash")}}},'
  + '"state":{"status":{{json .State.Status}},"running":{{json .State.Running}},"paused":{{json .State.Paused}},"restarting":{{json .State.Restarting}},"oomKilled":{{json .State.OOMKilled}},"dead":{{json .State.Dead}},"exitCode":{{json .State.ExitCode}},"startedAt":{{json .State.StartedAt}},"finishedAt":{{json .State.FinishedAt}},"health":{{if .State.Health}}{{json .State.Health.Status}}{{else}}"none"{{end}}},'
  + '"restartCount":{{json .RestartCount}},"readOnlyRootfs":{{json .HostConfig.ReadonlyRootfs}},"privileged":{{json .HostConfig.Privileged}},"restartPolicy":{"name":{{json .HostConfig.RestartPolicy.Name}},"maximumRetryCount":{{json .HostConfig.RestartPolicy.MaximumRetryCount}}},'
  + '"ports":{{json .NetworkSettings.Ports}},"mounts":[{{range $i,$m := .Mounts}}{{if $i}},{{end}}{"type":{{json $m.Type}},"name":{{json $m.Name}},"destination":{{json $m.Destination}},"readWrite":{{json $m.RW}},"source":{{json $m.Source}}}{{end}}],'
  + '"networks":[{{range $n,$v := .NetworkSettings.Networks}}{"name":{{json $n}},"id":{{json $v.NetworkID}}},{{end}}null]}';
const imageFormat = '{"id":{{json .Id}},"repoDigests":{{json .RepoDigests}},"os":{{json .Os}},"architecture":{{json .Architecture}},"variant":{{json .Variant}},"created":{{json .Created}},"size":{{json .Size}},"layers":{{json .RootFS.Layers}}}';
export async function observeDeploymentClient(context: string, signal: AbortSignal): Promise<string> {
  const value = parse(await docker(context, ['version', '--format', '{{json .Client.Version}}'], 4096, signal));
  if (!deploymentText(value, 80)) throw new DeploymentDockerError(); return value;
}
export async function observeDeploymentEngine(context: string, signal: AbortSignal): Promise<DeploymentEngine> {
  const value = parse(await docker(context, ['info', '--format', engineFormat], limits.dockerJsonBytes, signal));
  if (!isDeploymentEngine(value)) throw new DeploymentDockerError(); return value;
}
export async function observeDeploymentContainer(context: string, target: string, signal: AbortSignal): Promise<DeploymentContainer> {
  const value = parse(await docker(context, ['container', 'inspect', '--format', containerFormat, target], limits.dockerJsonBytes, signal));
  if (!object(value) || !object(value.compose) || !exact(value.compose, ['project', 'service', 'configHash']) || !Array.isArray(value.mounts) || value.mounts.length > 128
    || !Array.isArray(value.networks) || value.networks.length > 65 || value.networks.at(-1) !== null || !(value.ports === null || object(value.ports))) throw new DeploymentDockerError();
  const ports = Object.entries(value.ports ?? {}).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([containerPort, bindings]) => {
    if (bindings !== null && !Array.isArray(bindings) || Array.isArray(bindings) && bindings.length > 16) throw new DeploymentDockerError();
    return { containerPort, bindings: (bindings ?? []).map((binding: unknown) => {
      if (!object(binding) || !exact(binding, ['HostIp', 'HostPort'])) throw new DeploymentDockerError();
      return { hostIp: binding.HostIp, hostPort: binding.HostPort };
    }).sort((a: { hostIp: unknown; hostPort: unknown }, b: { hostIp: unknown; hostPort: unknown }) => lexical(JSON.stringify(a), JSON.stringify(b))) };
  });
  const mounts = value.mounts.map(mount => {
    if (!object(mount) || !exact(mount, ['type', 'name', 'destination', 'readWrite', 'source']) || !deploymentText(mount.source, 8192, true)) throw new DeploymentDockerError();
    return { type: mount.type, name: absentString(mount.name), destination: mount.destination, readWrite: mount.readWrite, sourceSha256: mount.source ? digest(mount.source) : null };
  }).sort((a, b) => lexical(String(a.destination), String(b.destination)));
  const normalized = { ...value, compose: { project: absentString(value.compose.project), service: absentString(value.compose.service), configHash: absentString(value.compose.configHash) },
    ports, mounts, networks: value.networks.slice(0, -1).sort((a, b) => lexical(String(a?.name), String(b?.name))) };
  if (!isDeploymentContainer(normalized)) throw new DeploymentDockerError(); return normalized;
}
/** Private maintenance projection. Other environment values are parsed transiently, never returned, persisted or printed. */
export async function observeDeploymentApiDataSetting(context:string,target:string,signal:AbortSignal):Promise<'/app/data'> {
  if(!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(context)||!/^[a-f0-9]{64}$/.test(target))throw new DeploymentDockerError();
  const value=parse(await docker(context,['container','inspect','--format','{{json .Config.Env}}',target],65536,signal));
  if(!Array.isArray(value)||value.length>512||!value.every(v=>typeof v==='string'&&v.length<=16384))throw new DeploymentDockerError();
  const selected=value.filter(v=>v.startsWith('SODPUB_DATA_DIR='));
  if(selected.length!==1||selected[0]!=='SODPUB_DATA_DIR=/app/data')throw new DeploymentDockerError();
  return '/app/data';
}
export async function observeDeploymentImage(context: string, imageId: string, signal: AbortSignal): Promise<DeploymentImage> {
  const value = parse(await docker(context, ['image', 'inspect', '--format', imageFormat, imageId], limits.dockerJsonBytes, signal));
  if (!object(value)) throw new DeploymentDockerError();
  const normalized = { ...value, variant: absentString(value.variant), repoDigests: value.repoDigests === null ? [] : value.repoDigests, layers: value.layers === null ? [] : value.layers };
  if (!isDeploymentImage(normalized)) throw new DeploymentDockerError(); normalized.repoDigests.sort(); return normalized;
}
/** An exact response proves presence; a bounded successful listing is used only after unavailable exact inspection. */
export async function probeDeploymentImage(context: string, imageId: string, signal: AbortSignal): Promise<{ state: 'present' | 'not-listed'; image: DeploymentImage | null; listedIds: number | null }> {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(context) || !/^sha256:[a-f0-9]{64}$/.test(imageId)) throw new DeploymentDockerError();
  try { return { state: 'present', image: await observeDeploymentImage(context, imageId, signal), listedIds: null }; }
  catch { signal.throwIfAborted(); }
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(await docker(context, ['image', 'ls', '--no-trunc', '--format', '{{json .ID}}'], 2 * 1024 * 1024, signal)).trim();
  const lines = raw ? raw.split(/\r?\n/) : []; if (lines.length > 16384) throw new DeploymentDockerError();
  const ids = new Set<string>(); for (const line of lines) { const id: unknown = JSON.parse(line); if (typeof id !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(id)) throw new DeploymentDockerError(); ids.add(id); }
  if (ids.has(imageId)) throw new DeploymentDockerError();
  return { state: 'not-listed', image: null, listedIds: ids.size };
}

/** Label-filtered project listings are bounded daemon responses, not a global absence proof or an exclusive lock. */
export async function observeDeploymentProject(context: string, project: string, signal: AbortSignal) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(context) || !/^[a-z][a-z0-9-]{0,63}$/.test(project)) throw new DeploymentDockerError();
  const result = { containers: [] as string[], networks: [] as string[], volumes: [] as string[] };
  for (const kind of ['containers', 'networks', 'volumes'] as const) {
    const args = kind === 'containers' ? ['container', 'ls', '--all', '--no-trunc'] : kind === 'networks' ? ['network', 'ls', '--no-trunc'] : ['volume', 'ls'];
    const raw = new TextDecoder('utf-8', { fatal: true }).decode(await docker(context, [...args, '--filter', 'label=com.docker.compose.project=' + project,
      '--format', kind === 'volumes' ? '{{json .Name}}' : '{{json .ID}}'], 2 * 1024 * 1024, signal)).trim();
    const lines = raw ? raw.split(/\r?\n/) : []; if (lines.length > 4096) throw new DeploymentDockerError();
    for (const line of lines) { const value: unknown = JSON.parse(line); if (typeof value !== 'string' || !(kind === 'volumes' ? /^[A-Za-z0-9][A-Za-z0-9_.-]{0,255}$/.test(value) : /^[a-f0-9]{64}$/.test(value))) throw new DeploymentDockerError(); result[kind].push(value); }
    if (new Set(result[kind]).size !== result[kind].length) throw new DeploymentDockerError(); result[kind].sort();
  }
  return result;
}

export const DEPLOYMENT_BUILD_PATHS: Record<BuildComponent, string> = { api: '/app/.sodpub-build/api.json', worker: '/app/.sodpub-build/worker.json',
  frontend: '/usr/share/doc/sodpub/build-identity.json', monitor: '/app/.sodpub-build/monitor.json' };
/** Read a single fixed regular file from Docker's tar stream; no archive entry is extracted or executed. */
function buildFileFromTar(bytes: Buffer, expected: string): Buffer {
  if (bytes.length > limits.tarBytes || bytes.length % 512 !== 0) throw new DeploymentDockerError();
  const text = (part: Buffer) => new TextDecoder('utf-8', { fatal: true }).decode(part).replace(/\0.*$/s, '');
  const octal = (part: Buffer) => { const value = text(part).trim(); if (!/^[0-7]+$/.test(value)) throw new DeploymentDockerError(); const number = parseInt(value, 8); if (!Number.isSafeInteger(number)) throw new DeploymentDockerError(); return number; };
  const fileName = expected.slice(expected.lastIndexOf('/') + 1); let file: Buffer | null = null, ended = false, headers = 0, paxPending = false;
  const sameName = (name: string) => name === fileName || name === './' + fileName;
  for (let offset = 0; offset + 512 <= bytes.length;) {
    const header = bytes.subarray(offset, offset + 512);
    if (header.every(value => value === 0)) { if (bytes.length - offset < 1024 || bytes.subarray(offset).some(value => value !== 0) || paxPending) throw new DeploymentDockerError(); ended = true; break; }
    if (++headers > 32) throw new DeploymentDockerError();
    const checksum = octal(header.subarray(148, 156)); let actual = 0; for (let i = 0; i < 512; i++) actual += i >= 148 && i < 156 ? 32 : header[i];
    if (actual !== checksum || !['ustar', 'ustar '].includes(text(header.subarray(257, 263))) || text(header.subarray(157, 257)) !== '') throw new DeploymentDockerError();
    const size = octal(header.subarray(124, 136)), type = header[156], start = offset + 512, end = start + size, next = start + Math.ceil(size / 512) * 512;
    if (end > bytes.length || next > bytes.length || size > BUILD_LIMITS.manifest || bytes.subarray(end, next).some(value => value !== 0)) throw new DeploymentDockerError();
    const name = text(header.subarray(0, 100)), prefix = text(header.subarray(345, 500));
    if (type === 120) {
      if (paxPending || size > 16384 || prefix) throw new DeploymentDockerError(); paxPending = true;
      const metadata = bytes.subarray(start, end); let position = 0;
      while (position < metadata.length) {
        const space = metadata.indexOf(32, position); if (space < 0 || space - position > 8) throw new DeploymentDockerError();
        const lengthText = metadata.subarray(position, space).toString('ascii'); if (!/^[1-9][0-9]*$/.test(lengthText)) throw new DeploymentDockerError();
        const length = Number(lengthText), last = position + length; if (!Number.isSafeInteger(length) || last > metadata.length || last <= space + 2 || metadata[last - 1] !== 10) throw new DeploymentDockerError();
        const content = new TextDecoder('utf-8', { fatal: true }).decode(metadata.subarray(space + 1, last - 1)), equal = content.indexOf('=');
        const key = content.slice(0, equal), value = content.slice(equal + 1);
        if (equal < 1 || !(['mtime', 'atime', 'ctime'].includes(key) && /^-?[0-9]+(?:\.[0-9]+)?$/.test(value) || key === 'path' && sameName(value))) throw new DeploymentDockerError();
        position = last;
      }
    } else {
      if (type !== 0 && type !== 48 || file !== null || prefix || !sameName(name) || !size) throw new DeploymentDockerError();
      file = Buffer.from(bytes.subarray(start, end)); paxPending = false;
    }
    offset = next;
  }
  if (!ended || !file) throw new DeploymentDockerError(); return file;
}
export function readDeploymentBuild(bytes: Uint8Array): BuildIdentity {
  if (bytes.byteLength > BUILD_LIMITS.manifest) throw new DeploymentDockerError();
  const value = parse(bytes);
  if (!isBuildIdentity(value) || digest(canonicalBuildGroup(value.source)) !== value.source.sha256 || digest(canonicalBuildGroup(value.output)) !== value.output.sha256
    || digest(canonicalBuildIdentity(value)) !== value.identitySha256) throw new DeploymentDockerError();
  return value;
}
export async function copyDeploymentBuild(context: string, containerId: string, component: BuildComponent, signal: AbortSignal): Promise<Buffer> {
  const file = DEPLOYMENT_BUILD_PATHS[component];
  return buildFileFromTar(await docker(context, ['container', 'cp', containerId + ':' + file, '-'], limits.tarBytes, signal), file);
}
