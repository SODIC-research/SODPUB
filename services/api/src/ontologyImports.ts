import { mkdir, readdir, realpath, lstat, readFile, writeFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { inspectOntology, ontologyHierarchyMode, readCheckpointBytes, reconstructOntologyBundle, ONTOLOGY_BUNDLE_VERSION, ONTOLOGY_BUNDLE_LIMITS } from '@sodpub/core';
import { withMetadataLock } from './metadataMutation.js';
import { markPackageStale } from './packageRefresh.js';

const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export function previewOntology(input: Record<string, unknown>) {
  if (typeof input.turtle !== 'string' || typeof input.baseIRI !== 'string') throw new Error('Turtle and base IRI required');
  if (input.hierarchyMode !== undefined && input.hierarchyMode !== 'direct' && input.hierarchyMode !== 'named-rdfs' && input.hierarchyMode !== 'named-equivalence' && input.hierarchyMode !== 'named-disjointness') throw new Error('Choose direct, named-rdfs, named-equivalence or named-disjointness inspection');
  const inspection = inspectOntology(input.turtle, input.baseIRI, input.hierarchyMode === 'named-rdfs' || input.hierarchyMode === 'named-equivalence' || input.hierarchyMode === 'named-disjointness' ? input.hierarchyMode : undefined);
  return { importId: hash(JSON.stringify([inspection.sourceSha256, inspection.baseIRI, ...(inspection.hierarchy ? [inspection.hierarchy.methodVersion] : [])])), inspection };
}
export async function ontologyImportDirectory(jobDir: string, create: boolean) {
  const job = await realpath(jobDir), metadata = await realpath(path.join(job, 'metadata'));
  const inside = (location: string) => { const relative = path.relative(job, location); if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) throw new Error('Invalid ontology directory'); };
  inside(metadata);
  const directory = path.join(metadata, 'ontology-imports');
  const resolved = await realpath(directory).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (resolved) inside(resolved);
  else if (create) await mkdir(directory);
  return directory;
}
/** Internal composition helper; the caller must hold the job metadata lock. */
export const readOntologyImportsUnlocked = async (jobDir: string) => {
  const directory = await ontologyImportDirectory(jobDir, false);
  const entries = await readdir(directory).catch(error => { if (error.code === 'ENOENT') return []; throw error; });
  const ids = entries.filter(name => /^[a-f0-9]{64}\.json$/.test(name)).sort();
  const imports = [];
  for (const name of ids.slice(0, 20)) {
    const importId = name.slice(0, -5);
    try {
      const file = path.join(directory, name), info = await lstat(file);
      if (!info.isFile() || info.isSymbolicLink() || info.size > ONTOLOGY_BUNDLE_LIMITS.recordBytes) throw new Error();
      const bytes = await readCheckpointBytes(file, ONTOLOGY_BUNDLE_LIMITS.recordBytes), record = JSON.parse(bytes.toString('utf8'));
      if (record.schemaVersion !== ONTOLOGY_BUNDLE_VERSION && bytes.length > 2 * 1024 * 1024) throw new Error();
      const preview = record.schemaVersion === ONTOLOGY_BUNDLE_VERSION ? reconstructOntologyBundle(record)
        : previewOntology({ turtle: record.turtle, baseIRI: record.baseIRI, hierarchyMode: record.hierarchyMode });
      if (preview.importId !== importId) throw new Error();
      imports.push({ importId, status: 'available' as const, inspection: preview.inspection, recordSha256: createHash('sha256').update(bytes).digest('hex'),
        sourceName: typeof record.sourceName === 'string' ? record.sourceName.slice(0, 200) : null,
        actor: typeof record.actor === 'string' ? record.actor.slice(0, 200) : null,
        timestamp: typeof record.timestamp === 'string' ? record.timestamp.slice(0, 40) : null });
    } catch { imports.push({ importId, status: 'unavailable' as const }); }
  }
  return { schemaVersion: 'sodpub-ontology-imports-1', total: ids.length, imports };
};
export const readOntologyImports = (jobDir: string) => withMetadataLock(jobDir, () => readOntologyImportsUnlocked(jobDir));
export const saveOntologyImport = (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  if (input.confirmed !== true || typeof input.actor !== 'string' || !input.actor.trim() || input.actor.length > 200
    || typeof input.sourceName !== 'string' || !input.sourceName.trim() || input.sourceName.length > 200) throw new Error('Confirmation, source name and actor required');
  const preview = previewOntology(input);
  if (input.importId !== preview.importId) throw new Error('Ontology preview changed; inspect it again');
  const directory = await ontologyImportDirectory(jobDir, true), target = path.join(directory, preview.importId + '.json');
  const existing = await lstat(target).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
  if (existing) {
    if (!existing.isFile() || existing.isSymbolicLink() || existing.size > 2 * 1024 * 1024) throw new Error('Invalid existing import');
    const stored = JSON.parse(await readFile(target, 'utf8'));
    if (previewOntology(stored).importId !== preview.importId) throw new Error('Existing import is damaged');
    return { ...preview, alreadyImported: true };
  }
  if ((await readdir(directory)).filter(name => /^[a-f0-9]{64}\.json$/.test(name)).length >= 20) throw new Error('At most 20 ontology imports per job');
  const contents = JSON.stringify({ ...preview, turtle: input.turtle, baseIRI: preview.inspection.baseIRI,
    ...(preview.inspection.hierarchy ? { hierarchyMode: ontologyHierarchyMode(preview.inspection.hierarchy) } : {}), sourceName: input.sourceName.trim(), actor: input.actor.trim(), timestamp: new Date().toISOString() }, null, 2);
  if (Buffer.byteLength(contents) > 2 * 1024 * 1024) throw new Error('Ontology record exceeds 2 MiB');
  await markPackageStale(jobDir, 'Ontology source imported; refresh ZIP to include evidence');
  const temporary = path.join(directory, randomUUID() + '.tmp');
  try {
    await writeFile(temporary, contents, { flag: 'wx' });
    await rename(temporary, target);
  } finally { await rm(temporary, { force: true }); }
  return { ...preview, alreadyImported: false };
});
