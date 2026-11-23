// Copies each example file into the .mdx pages that show it, so the code on a
// page is always the file its iframe runs. A block is written as
//
//   {/* example: columns/chart.js */}
//   ```js title="chart.js"
//   …static/examples/columns/chart.js…
//   ```
//   {/* /example */}
//
// Every <Example name="X" /> on a page needs exactly one X/chart.js block and
// one X/index.html block, and every block must belong to an example on the
// page. A comment that looks like a marker but isn't one fails, so a typo
// can't leave a block unsynced. Each of these fails both modes.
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
const END = '{/* /example */}';
const BLOCK = /(\{\/\* example: ([^\s/]+)\/(\S+) \*\/\}\n)([\s\S]*?)(\{\/\* \/example \*\/\})/g;
const VALID_START = /^\{\/\* example: [^\s/]+\/\S+ \*\/\}$/;
// Anything that starts like a marker, to the end of its comment or its line.
const MARKERISH = /\{\/\*\s*\/?\s*example(?:(?!\*\/\})[^\n])*(?:\*\/\})?/gi;
const EXAMPLE_TAG = /<Example\b[^>]*>/g;
const EXAMPLE_NAME = /\bname=(?:"([^"]+)"|'([^']+)')/;
const REQUIRED = ['chart.js', 'index.html'];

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
  const blocks = [];

  const synced = text.replace(BLOCK, (whole, open, example, rest, inner, close) => {
    const name = `${example}/${rest}`;
    blocks.push({ example, rest, name });
    if (inner.includes(START)) {
      problems.push(`${name} has no ${END} before the next block`);
      return whole;
    }
    try {
      const fresh = fenced(name);
      if (inner !== fresh) stale.push(`${rel}: ${name}`);
      return open + fresh + close;
    } catch (err) {
      problems.push(err.message);
      return whole;
    }
  });

  // Markers, outside the blocks' contents: each must be a start or an end.
  const outside = text.replace(BLOCK, (whole, open, example, rest, inner, close) => open + close);
  for (const [marker] of outside.matchAll(MARKERISH)) {
    if (marker !== END && !VALID_START.test(marker)) problems.push(`not a valid marker: ${marker}`);
  }
  const starts = outside.split(START).length - 1;
  if (!problems.length && starts !== blocks.length) {
    problems.push(`${starts - blocks.length} example marker(s) without a ${END}`);
  }

  // Blocks and the page's <Example>s must match one to one.
  const names = new Set();
  for (const [tag] of text.matchAll(EXAMPLE_TAG)) {
    const m = tag.match(EXAMPLE_NAME);
    if (m) names.add(m[1] || m[2]);
    else problems.push(`an <Example> needs a literal name="…": ${tag}`);
  }
  for (const b of blocks) {
    if (!names.has(b.example)) problems.push(`${b.name} names an example that is not on the page`);
  }
  for (const example of names) {
    for (const required of REQUIRED) {
      const n = blocks.filter((b) => b.example === example && b.rest === required).length;
      if (n === 0) problems.push(`no ${example}/${required} block for <Example name="${example}">`);
      if (n > 1) problems.push(`${n} ${example}/${required} blocks; keep one`);
    }
  }

  if (problems.length) errors.push(...problems.map((p) => `${rel}: ${p}`));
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
