// Checks the SITE_URL override: a build with SITE_URL=http://127.0.0.1:3210 must
// put llms.txt and the .md twins' absolute links under http://127.0.0.1:3210/docs/,
// and not leave a link to the published site. Used to preview the site for an
// agent that cannot reach dboxjs.github.io. It rebuilds the site twice (with the
// override, then with the default), so it is a script, not part of the Playwright
// suite: npm run check:site-url
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { root } from './pin.mjs';

const PREVIEW = 'http://127.0.0.1:3210';
const PUBLISHED = 'https://dboxjs.github.io';
const run = (env) => execSync('npm run build', { cwd: root, stdio: 'ignore', env: { ...process.env, ...env } });
const read = (f) => fs.readFileSync(path.join(root, 'build', f), 'utf8');
const problems = [];

try {
  run({ SITE_URL: PREVIEW });
  for (const file of ['llms.txt', 'getting-started.md', 'charts/columns.md']) {
    const text = read(file);
    const urls = [...text.matchAll(/https?:\/\/[^\s)>"`]+/g)].map((m) => m[0]).filter((u) => !/cdn\.jsdelivr\.net|unpkg|github\.com\/(?!dboxjs\/docs)/.test(u));
    const own = urls.filter((u) => u.startsWith(PREVIEW + '/docs/'));
    if (own.length === 0) problems.push(`${file}: no link under ${PREVIEW}/docs/`);
    if (text.includes(PUBLISHED + '/docs/')) problems.push(`${file}: still links to ${PUBLISHED}/docs/`);
  }
} finally {
  run({ SITE_URL: '' }); // leave build/ as the normal site
}
if (problems.length) {
  console.error('check:site-url FAILED\n' + problems.join('\n'));
  process.exit(1);
}
console.log(`check:site-url ok: llms.txt and the twins link under ${PREVIEW}/docs/ with SITE_URL set`);
