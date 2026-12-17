import { inspectCsvReviewJournal } from './csvReviewJournalInspection.js';

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === '--help' || command === 'help') {
    console.log('node packages/core/dist/csvReviewJournalCli.js inspect --snapshot <private-journal.json> --snapshot-sha256 <external-pin> --csv <original-dataset.csv> --proposals <original-suggestions.json> [--submission <original-sealed-review-submission.json>]\nRead-only complete journal inspection using the current trusted tool. No API, restore/import, CSV application, queue or preserved-code execution. Original files are required; preserve the private raw snapshot separately.');
    return;
  }
  if (command !== 'inspect' || args.length % 2) throw new Error('Use inspect with complete named option/value pairs; see --help');
  const options = new Map<string, string>(), allowed = ['--snapshot', '--snapshot-sha256', '--csv', '--proposals', '--submission'];
  for (let i = 0; i < args.length; i += 2) {
    if (!allowed.includes(args[i]) || options.has(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error('Unknown, duplicate or incomplete journal-inspection option');
    options.set(args[i], args[i + 1]);
  }
  for (const key of allowed.slice(0, 4)) if (!options.has(key)) throw new Error('Missing required journal-inspection option: ' + key);
  const report = await inspectCsvReviewJournal({ snapshot: options.get('--snapshot')!, snapshotSha256: options.get('--snapshot-sha256')!,
    originalCsv: options.get('--csv')!, proposals: options.get('--proposals')!, ...(options.has('--submission') ? { sealedSubmission: options.get('--submission')! } : {}) });
  console.log(JSON.stringify(report, null, 2));
}
void main().catch(error => { console.error(error instanceof Error ? error.message : 'CSV review inspection failed'); process.exitCode = 1; });
