import { checkRelease, root } from './checkRelease.mjs';
import { reserveReleaseOutput } from './releaseOutput.mjs';
import { observeSourceSnapshot, writeSourceSnapshot } from './sourceSnapshot.mjs';

const { version } = await checkRelease();
const output = await reserveReleaseOutput(root, version);
const manifest = await observeSourceSnapshot(root, version);
const result = await writeSourceSnapshot(root, output, manifest);
console.log(JSON.stringify({ version, archive: result.archive, files: result.files, sha256: result.sha256 }, null, 2));
