import fs from 'node:fs';
import path from 'node:path';
import { root } from './pin.mjs';

// TypeDoc reads a copy of the pinned declarations, so the reference always
// documents the dbox version the site is pinned to.
const out = path.join(root, '.reference');
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(root, 'vendor', 'dbox', 'index.d.ts'), path.join(out, 'dbox.d.ts'));
