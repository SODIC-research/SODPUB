import { initializeGateway, readGatewayState, appendGatewayChange, gatewayConfiguration, FrontendGatewayError } from './frontendGatewayState.js';
import { startFrontendGateway, observeGateway } from './frontendGateway.js';
const usage = `Independent stable SODPUB frontend entrypoint; no API ownership, deployment start/stop, automatic failover or data access.
node services/api/dist/manageFrontendGateway.js init --config FILE --config-sha256 SHA --output NEW_DIRECTORY --actor NAME --rationale REASON
node services/api/dist/manageFrontendGateway.js serve --directory DIRECTORY --config-sha256 SHA
node services/api/dist/manageFrontendGateway.js inspect --directory DIRECTORY --config-sha256 SHA
node services/api/dist/manageFrontendGateway.js status --directory DIRECTORY --config-sha256 SHA
node services/api/dist/manageFrontendGateway.js apply --directory DIRECTORY --config-sha256 SHA --request FILE --request-sha256 SHA
Initialization is offline and starts in maintenance. Serve needs a separate >=32-byte control key in the configured environment variable.
Apply commits an explicit pinned maintenance/activation intent. Activation queries the actual gateway's drained maintenance state first.
Only status observes process adoption; inspect reads retained selection/history only. Keep all incomplete state. Never infer upstream readiness or application/background drain.`;
async function main() {
  const [command, ...args] = process.argv.slice(2); if (command === '--help' && !args.length) { process.stdout.write(usage + '\n'); return; }
  const common = ['--directory', '--config-sha256'], flags: Record<string, string[]> = {
    init: ['--config', '--config-sha256', '--output', '--actor', '--rationale'], serve: common, inspect: common, status: common, apply: [...common, '--request', '--request-sha256'] };
  if (!command || !Object.hasOwn(flags, command) || args.length !== flags[command].length * 2) throw new Error(usage);
  const values = new Map<string, string>(); for (let i = 0; i < args.length; i += 2) {
    if (!flags[command].includes(args[i]) || values.has(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error(usage); values.set(args[i], args[i + 1]);
  }
  const get = (key: string) => values.get(key)!, controller = new AbortController(), stop = () => { if (!controller.signal.aborted) controller.abort(); };
  const broken = () => { process.exitCode = 1; stop(); }; process.stdout.on('error', broken); process.stderr.on('error', broken);
  for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(name, stop);
  try {
    const options = { directory: get('--directory'), configSha256: get('--config-sha256'), signal: controller.signal };
    if (command === 'init') { process.stdout.write(JSON.stringify(await initializeGateway({ configFile: get('--config'), configSha256: options.configSha256,
      output: get('--output'), actor: get('--actor'), rationale: get('--rationale'), signal: options.signal })) + '\n'); return; }
    if (command === 'serve') {
      const running = await startFrontendGateway(options);
      process.stdout.write(JSON.stringify({ event: 'gateway-listening', ...running.observation() }) + '\n');
      await running.closed; return;
    }
    if (command === 'inspect') {
      const selected = await readGatewayState(options.directory, options.configSha256, options.signal);
      process.stdout.write(JSON.stringify({ gatewayId: selected.config.gatewayId, configSha256: options.configSha256, head: selected.head, selection: selected.record.selection,
        records: selected.records, pending: selected.pending, scope: selected.scope, currentRuntime: 'not-observed' }) + '\n'); return;
    }
    if (command === 'status') {
      const selected = await gatewayConfiguration(options.directory, options.configSha256, options.signal);
      process.stdout.write(JSON.stringify(await observeGateway(selected.config, options.configSha256, options.signal)) + '\n'); return;
    }
    const saved = await appendGatewayChange({ ...options, requestFile: get('--request'), requestSha256: get('--request-sha256'),
      beforeActivation: (config, _head, signal) => observeGateway(config, options.configSha256, signal) });
    process.stdout.write(JSON.stringify(saved) + '\n');
  } finally { for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.off(name, stop); }
}
main().catch(error => { process.stderr.write(error instanceof Error && error.message === usage ? usage + '\n'
  : JSON.stringify({ error: error instanceof FrontendGatewayError ? error.message : 'frontend-gateway-unconfirmed-keep-state-and-inspect' }) + '\n'); process.exitCode = 1; });
