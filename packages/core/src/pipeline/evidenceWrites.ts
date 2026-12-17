import { effectiveEvidenceProfile, evidenceReferencePath, type EvidenceProfileId } from '../evidenceProfile.js';
import { artifactRelativePath, writeArtifactFile } from './artifactWrites.js';
import { safeJsonWrite } from '../fs.js';
type Context = { jobDir: string; evidenceProfile?: EvidenceProfileId };

function selected(input: Context, file: string) {
  return effectiveEvidenceProfile(input.evidenceProfile) === 'full'
    || !evidenceReferencePath(artifactRelativePath(input.jobDir, file));
}

/** Factories are deliberately lazy: excluded references are neither constructed nor written. */
export async function writeEvidenceJson(input: Context, file: string, produce: () => unknown) {
  if (selected(input, file)) await safeJsonWrite(file, await produce());
}

export async function writeEvidenceFile(
  input: Context, file: string, produce: () => string | Uint8Array | Promise<string | Uint8Array>,
  encoding: BufferEncoding = 'utf8'
) {
  if (selected(input, file)) await writeArtifactFile(file, await produce(), encoding);
}
