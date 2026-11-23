// Copies each example file into the .mdx pages that show it, so the code on a
// page is always the file its iframe runs. A block is written as
//
//   {/* example: columns/chart.js */}
//   ```js title="chart.js"
//   …static/examples/columns/chart.js…
//   ```
//   {/* /example */}
//
// Usage: node scripts/sync-examples.mjs [--check] [--root <dir>]
//   --check  writes nothing; exits 1 and names each stale block.
//   --root   the site folder holding docs/ and static/examples/ (default: this repo).
import fs from 'node:fs';
import path from 'node:path';
import { root as repoRoot } from './pin.mjs';

const args = process.argv.slice(2);
const check = args.includes('--check');
const at = args.indexOf('--root');
const root = at === -1 ? repoRoot : path.resolve(args[at + 1]);

const START = '{/* example: ';
const BLOCK = /(\{\/\* example: (\S+) \*\/\}\n)([\s\S]*?)(\{\/\* \/example \*\/\})/g;

function mdxFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return mdxFiles(full);
    return entry.name.endsWith('.mdx') ? [full] : [];
  });
}

// The file as a fenced block, its language taken from the extension. The fence
// is longer than any run of backticks in the file, so the file can't close it.
function fenced(name) {
  const file = path.join(root, 'static', 'examples', name);
  if (!fs.existsSync(file)) throw new Error(`no such example file: static/examples/${name}`);
  let text = fs.readFileSync(file, 'utf8');
  if (!text.endsWith('\n')) text += '\n';
  const longest = Math.max(2, ...(text.match(/`+/g) || []).map((run) => run.length));
  const fence = '`'.repeat(longest + 1);
  return `${fence}${path.extname(name).slice(1)} title="${path.basename(name)}"\n${text}${fence}\n`;
}

const stale = [];
const errors = [];
const docs = path.join(root, 'docs');

for (const file of mdxFiles(docs)) {
  const rel = path.relative(root, file);
  const text = fs.readFileSync(file, 'utf8');
  const problems = [];
  let blocks = 0;

  const synced = text.replace(BLOCK, (whole, open, name, inner, close) => {
    blocks += 1;
    if (inner.includes(START)) {
      problems.push(`${rel}: ${name} has no {/* /example */} before the next block`);
      return whole;
    }
    try {
      const fresh = fenced(name);
      if (inner !== fresh) stale.push(`${rel}: ${name}`);
      return open + fresh + close;
    } catch (err) {
      problems.push(`${rel}: ${err.message}`);
      return whole;
    }
  });

  const starts = text.split(START).length - 1;
  if (!problems.length && starts !== blocks) problems.push(`${rel}: ${starts - blocks} example marker(s) without a {/* /example */}`);

  if (problems.length) errors.push(...problems);
  else if (!check && synced !== text) {
    fs.writeFileSync(file, synced);
    console.log(`synced ${rel}`);
  }
}

for (const err of errors) console.error(`sync-examples: ${err}`);
if (check) {
  for (const s of stale) console.log(`stale: ${s}`);
  if (stale.length) console.log('Run npm run sync-examples to update them.');
}
if (errors.length || (check && stale.length)) process.exit(1);
