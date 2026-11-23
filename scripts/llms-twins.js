// Runs after every build as the postbuild npm script (the plugins' own postBuild
// hooks run concurrently, so none can wait for the llms plugin's files).
// After the llms plugin has written build/llms.txt, build/llms-full.txt and the
// raw .md twins, make them fetchable and honest. Edits build output only.
//   - pathname:/// links (Docusaurus's way to link a static file) become absolute URLs;
//   - an <Example name="X" ... /> tag becomes one line linking the live example;
//   - each llms file gets its own description.
const fs = require('fs');
const path = require('path');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['assets', 'examples', 'img'].includes(e.name) && path.dirname(full) === dir && dir.endsWith('build')) continue;
      walk(full, out);
    } else if (e.name.endsWith('.md') || /^llms.*\.txt$/.test(e.name)) {
      out.push(full);
    }
  }
  return out;
}

function fixText(text, base) {
  return text
    .replace(/<Example\s+name="([^"]+)"[^>]*\/>/g, (_, name) =>
      `The live example: ${base}examples/${name}/index.html. Its \`chart.js\`, its data and its \`expected.png\` (the expected image) sit beside it in ${base}examples/${name}/.`)
    .replace(/pathname:\/\/\//g, base);
}

function fixBuild(outDir, { siteUrl, baseUrl, descriptions }) {
  const base = siteUrl + baseUrl;
  for (const file of walk(outDir)) {
    let text = fixText(fs.readFileSync(file, 'utf8'), base);
    const desc = descriptions[path.basename(file)];
    if (desc) text = text.replace(/^> .*$/m, '> ' + desc);
    fs.writeFileSync(file, text);
  }
}

const DESCRIPTIONS = {
  'llms.txt': 'dbox is a chart library on d3 v4. This file has the load order, the chain and the rules for writing dbox code, then a link to every page as plain markdown.',
  'llms-full.txt': 'dbox is a chart library on d3 v4. This file has the load order, the chain and the rules for writing dbox code, then the full text of every page.',
};

if (require.main === module) {
  const config = require('../docusaurus.config.js');
  fixBuild(path.join(__dirname, '..', 'build'), { siteUrl: config.url, baseUrl: config.baseUrl, descriptions: DESCRIPTIONS });
}

module.exports = { fixBuild, fixText };
