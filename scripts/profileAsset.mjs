import { Store, Writer } from 'n3';
import { RdfXmlParser } from 'rdfxml-streaming-parser';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** The removed fork shares this exact commit with upstream. Hashes/base IRIs stay locked. */
export const profileDownloadUrl = (entry) => {
  const prefix = 'https://raw.githubusercontent.com/init-dcat-ap-de/DCAT-AP/7600adb91abd4d724625de3325f856806065da73/';
  return [prefix + 'releases/3.0.0/shacl/dcat-ap-SHACL.ttl', prefix + 'README.md'].includes(entry.url)
    ? entry.url.replace('/init-dcat-ap-de/', '/SEMICeu/') : entry.url;
};

/** Import already-normalized snapshots; verify the entire source before writing. */
export const importLockedProfile = async (lock, source, destination) => {
  const assets = [];
  const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
  for (const entry of lock.files) {
    if (!entry.file || path.basename(entry.file) !== entry.file || /[\\/]/.test(entry.file) || ['.', '..'].includes(entry.file)) throw new Error('Invalid profile filename');
    const bytes = await readFile(path.join(source, entry.file));
    if (hash(bytes) !== entry.sha256) throw new Error('Source profile hash mismatch: ' + entry.file);
    const target = path.join(destination, entry.file);
    const existing = await readFile(target).catch((error) => { if (error.code !== 'ENOENT') throw error; return null; });
    if (existing && hash(existing) !== entry.sha256) throw new Error('Existing profile hash mismatch: ' + entry.file);
    assets.push({ target, bytes, exists: existing !== null });
  }
  await mkdir(destination, { recursive: true });
  for (const asset of assets) if (!asset.exists) await writeFile(asset.target, asset.bytes, { flag: 'wx' });
};

/** EU endpoints can reorder RDF/XML statements. These locked graphs contain no blank nodes. */
export const prepareProfileAsset = async (bytes, entry) => {
  if (!entry.normalization) return bytes;
  if (entry.normalization !== 'sorted-ground-ntriples-v1' || entry.sourceFormat !== 'application/rdf+xml') throw new Error('Unsupported profile normalization');
  const parser = new RdfXmlParser({ baseIRI: entry.baseIRI });
  const quads = await new Promise((resolve, reject) => {
    const graph = new Store();
    parser.on('data', (quad) => graph.add(quad)).on('error', reject).on('end', () => resolve([...graph]));
    parser.end(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  });
  if (quads.some((quad) => quad.subject.termType !== 'NamedNode' || !['NamedNode', 'Literal'].includes(quad.object.termType) || quad.graph.termType !== 'DefaultGraph')) throw new Error('Ground RDF normalization cannot process blank nodes, quoted triples or named graphs');
  const writer = new Writer({ format: 'N-Triples' });
  return Buffer.from(quads.map((quad) => writer.quadsToString([quad]).trimEnd()).sort().join('\n') + '\n', 'utf8');
};
