// Deliberately broken protocol peers. They never open application datasets or listeners.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
const protocol = 'sodpub-development-1', session = process.env.SODPUB_DEVELOPMENT_SESSION;
const send = message => process.send({ protocol, session, pid: process.pid, ...message }, () => {});
await writeFile(path.join(process.env.SODPUB_DATA_DIR, '.api-owner.json'), JSON.stringify({ fixture: true, pid: process.pid }));
process.on('message', message => {
  if (message.type !== 'stop') return;
  if (process.env.SODPUB_DEVELOPMENT_FIXTURE_MODE === 'wrong-ack') {
    send({ type: 'stopped', requestId: 'not-the-request', clean: true });
    process.disconnect();
  } else {
    send({ type: 'stopped', requestId: message.requestId, clean: true });
    // Acknowledgement alone does not authorize replacement. Stay alive until parent disconnects.
  }
});
process.on('disconnect', () => process.exit(0));
send({ type: 'ready', port: 12345, shutdownTimeoutMs: 1000 });
