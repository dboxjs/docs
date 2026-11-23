import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function readPin() {
  const pin = process.env.DBOX_PIN
    ? JSON.parse(process.env.DBOX_PIN)
    : JSON.parse(fs.readFileSync(path.join(root, 'dbox.pin.json'), 'utf8'));
  if (!['npm', 'gh', 'path'].includes(pin.source)) {
    throw new Error('dbox pin: unknown source ' + JSON.stringify(pin.source));
  }
  if (pin.source === 'gh' && !pin.ref) throw new Error('dbox pin: gh needs a ref');
  if (pin.source === 'path' && !pin.path) throw new Error('dbox pin: path needs a path');
  if (!pin.version) throw new Error('dbox pin: version is required');
  return pin;
}

export function dboxUrl(pin, file) {
  if (pin.source === 'gh') {
    return `https://cdn.jsdelivr.net/gh/dboxjs/core@${pin.ref}/${file}`;
  }
  return `https://cdn.jsdelivr.net/npm/@dboxjs/core@${pin.version}/${file}`;
}
