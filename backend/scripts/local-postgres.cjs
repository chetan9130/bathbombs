// Reuse the local catalog across Windows restarts. Never start a server for a hosted URL.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
if (process.platform !== 'win32' || !fs.existsSync('.env.local') || process.env.DATABASE_URL) process.exit(0);
const url = require('dotenv').parse(fs.readFileSync('.env.local')).DATABASE_URL;
if (!url || !url.includes('@127.0.0.1:55432/')) process.exit(0);
const data = path.join(process.env.LOCALAPPDATA, 'Bathbombs', 'pg17');
const bin = ['node_modules', 'node_modules/bb-tools/node_modules']
  .map((root) => path.resolve(root, '@embedded-postgres/windows-x64/native/bin/pg_ctl.exe'))
  .find((file) => fs.existsSync(file));
if (bin && fs.existsSync(path.join(data, 'PG_VERSION'))) {
  const run = (...args) => spawnSync(bin, ['-D', data, ...args], { windowsHide: true, encoding: 'utf8' });
  const socket = require('node:net').connect(55432, '127.0.0.1');
  socket.once('connect', () => socket.destroy());
  socket.once('error', (err) => {
    if (err.code !== 'ECONNREFUSED') throw err;
    const result = run('-l', data + '.log', '-o', '-p 55432 -h 127.0.0.1', 'start');
    if (result.status !== 0) throw Error(result.stderr || 'Could not start local PostgreSQL');
  });
}
