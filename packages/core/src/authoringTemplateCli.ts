import { inspectAuthoringAdoption } from './authoringTemplateInspection.js';
async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'help' || command === '--help') { console.log('node packages/core/dist/authoringTemplateCli.js inspect --note <private-adoption.json> --sha256 <external-note-sha256>\nRead-only current-tool reconstruction of one retained editor-input transition. No API, save, validation, approval or captured-code execution.'); return; }
  if (command !== 'inspect' || args.length !== 4) throw new Error('Use inspect with --note and --sha256; see --help');
  const options = new Map<string, string>();
  for (let i = 0; i < args.length; i += 2) {
    if (!['--note', '--sha256'].includes(args[i]) || options.has(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error('Unknown, duplicate or incomplete authoring option');
    options.set(args[i], args[i + 1]);
  }
  if (!options.has('--note') || !options.has('--sha256')) throw new Error('Both authoring options are required');
  const result = await inspectAuthoringAdoption(options.get('--note')!, options.get('--sha256')!);
  console.log(JSON.stringify(result, null, 2)); if (result.status !== 'matched') process.exitCode = 2;
}
void main().catch(error => { console.error(error instanceof Error ? error.message : 'Authoring inspection failed'); process.exitCode = 1; });
