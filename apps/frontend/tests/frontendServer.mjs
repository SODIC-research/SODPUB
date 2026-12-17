import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build, preview } from 'vite';

// Test the shipped bundles rather than hundreds of development-module requests.
// Keep test API credentials and artifacts out of the normal distribution directory.
const output = await mkdtemp(path.join(tmpdir(), 'sodpub-browser-assets-'));
const assertOutput = () => {
  if (path.resolve(path.dirname(output)) !== path.resolve(tmpdir()) || !path.basename(output).startsWith('sodpub-browser-assets-')) throw new Error('Unexpected browser build directory');
};
assertOutput();
try {
  await build({ build: { outDir: output, emptyOutDir: true } });
  const server = await preview({ build: { outDir: output }, preview: { host: '127.0.0.1', port: 5187, strictPort: true } });
  let closing = false;
  const shutdown = async () => {
    if (closing) return; closing = true;
    server.httpServer.closeAllConnections?.();
    await new Promise(resolve => server.httpServer.close(resolve));
    assertOutput(); await rm(output, { recursive: true, force: true }); process.exit(0);
  };
  process.once('SIGTERM', () => void shutdown()); process.once('SIGINT', () => void shutdown());
} catch (error) {
  assertOutput(); await rm(output, { recursive: true, force: true }); throw error;
}
