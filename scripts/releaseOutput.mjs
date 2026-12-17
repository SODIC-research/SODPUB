import { mkdir } from 'node:fs/promises';
import path from 'node:path';

export async function reserveReleaseOutput(root, version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid release version');
  const parent = path.resolve(root, 'data', 'releases');
  await mkdir(parent, { recursive: true });
  const output = path.join(parent, version);
  try { await mkdir(output); }
  catch (error) {
    if (error.code === 'EEXIST') throw new Error(`Release output already exists for ${version}; existing evidence will not be overwritten. Prepare a new version or inspect the existing snapshot.`);
    throw error;
  }
  return output;
}
