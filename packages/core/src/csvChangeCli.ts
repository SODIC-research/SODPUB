import { replayCsvChange } from './csvChangeReplay.js';
async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === '--help' || command === 'help') {
    console.log('node packages/core/dist/csvChangeCli.js replay --report <private-comparison.json> --revision <original-report-revision> --baseline-csv <original-baseline.csv> --candidate-csv <original-incoming.csv>\nRead-only current-tool reproduction of the original comparison inputs and key selection. No API, CSV application, upload or approval.'); return;
  }
  if (command !== 'replay' || args.length % 2) throw new Error('Use replay with complete named option/value pairs; see --help');
  const options = new Map<string, string>(), allowed = ['--report', '--revision', '--baseline-csv', '--candidate-csv'];
  for (let i = 0; i < args.length; i += 2) {
    if (!allowed.includes(args[i]) || options.has(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error('Unknown, duplicate or incomplete comparison option');
    options.set(args[i], args[i + 1]);
  }
  if (options.size !== allowed.length) throw new Error('All four comparison options are required');
  const result = await replayCsvChange({ report: options.get('--report')!, revision: options.get('--revision')!, baselineCsv: options.get('--baseline-csv')!, candidateCsv: options.get('--candidate-csv')! });
  console.log(JSON.stringify(result, null, 2)); if (result.status !== 'matched') process.exitCode = 2;
}
void main().catch(error => { console.error(error instanceof Error ? error.message : 'CSV comparison replay failed'); process.exitCode = 1; });
