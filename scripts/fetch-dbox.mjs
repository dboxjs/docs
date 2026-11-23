import fs from 'node:fs';
import path from 'node:path';
import { dboxUrl, readPin, root } from './pin.mjs';

const FILES = ['package.json', 'index.d.ts', 'dist/dbox.js', 'dist/dbox.min.js'];
const out = path.join(root, 'vendor', 'dbox');
const pin = readPin();

fs.rmSync(out, { recursive: true, force: true });

for (const file of FILES) {
  const dest = path.join(out, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (pin.source === 'path') {
    fs.copyFileSync(path.resolve(root, pin.path, file), dest);
  } else {
    const url = dboxUrl(pin, file);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`fetch-dbox: ${url} answered ${res.status}`);
    fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  }
}

const got = JSON.parse(fs.readFileSync(path.join(out, 'package.json'), 'utf8')).version;
if (got !== pin.version) {
  const msg = `pin says ${pin.version} but the package is ${got}`;
  // A local checkout can lag its release bump; a published pin never may.
  if (pin.source === 'path') console.warn(`fetch-dbox: warning, ${msg}`);
  else throw new Error(`fetch-dbox: ${msg}`);
}
console.log(`dbox ${got} (${pin.source}) -> vendor/dbox`);
