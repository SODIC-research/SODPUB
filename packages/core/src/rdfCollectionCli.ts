import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readRdfArtifactFile } from './composedRdfBundleCli.js';
import { inspectPortableRdfCollection } from './rdfCollection.js';
import { RDF_COLLECTION_LIMITS } from './rdfCollectionContract.js';
import { ComposedRdfBundleError, isComposedRdfBundleHash } from './composedRdfBundleContract.js';

const usage = 'Usage: node packages/core/dist/rdfCollectionCli.js <collection.zip> [--collection-sha256 <hash>]';
export async function runRdfCollectionCli(args: string[]) {
  if (args.length === 1 && args[0] === '--help') { process.stdout.write(usage + '\n'); return 0; }
  if (![1, 3].includes(args.length) || !args[0] || args[0].startsWith('--')
    || args.length === 3 && (args[1] !== '--collection-sha256' || !isComposedRdfBundleHash(args[2]))) { process.stderr.write(usage + '\n'); return 2; }
  try {
    const bytes = await readRdfArtifactFile(path.resolve(args[0]), RDF_COLLECTION_LIMITS.bytes);
    const report = await inspectPortableRdfCollection(bytes, value => createHash('sha256').update(value).digest('hex'), args[2]);
    process.stdout.write(JSON.stringify(report, null, 2) + '\n'); return 0;
  } catch (error) {
    process.stderr.write(JSON.stringify({ error: error instanceof ComposedRdfBundleError ? error.code : 'bundle-file-unavailable' }) + '\n'); return 1;
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await runRdfCollectionCli(process.argv.slice(2));
