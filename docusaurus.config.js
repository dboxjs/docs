const fs = require('fs');
const path = require('path');
const { themes } = require('prism-react-renderer');
const lightTheme = require('./prism-light');

// SITE_URL points a local preview at itself (llms.txt and the .md twins link to it);
// unset or empty, it is the published site.
const SITE_URL = (process.env.SITE_URL || 'https://dboxjs.github.io').replace(/\/+$/, '');
const BASE_URL = '/docs/';

// Reads a repo file and returns the first match of a pattern, or throws an error
// that names the file and what is missing (not "Cannot read properties of null").
function take(file, pattern, what) {
  const text = fs.readFileSync(path.join(__dirname, file), 'utf8');
  const m = text.match(pattern);
  if (!m) throw new Error(`llms.txt root content: ${file} has no ${what}`);
  return m;
}

// The text at the top of llms.txt and llms-full.txt, built here from the repo's
// own files so nothing is pasted: the chain from the introduction, the rules from
// the rules page, the script tags from the columns example and the stylesheet from
// the map example. The rules keep every line; the evidence comments are dropped,
// because they cite core's repo files, which a reader of llms.txt cannot open.
function llmsRootContent() {
  const chain = take('docs/intro.md', /```js\n([\s\S]*?)```/, 'js code block (the chain)')[1];
  const rules = take('docs/rules-for-code.md', /<!-- rules:start -->([\s\S]*?)<!-- rules:end -->/, 'rules:start and rules:end markers')[1]
    .replace(/\n[ \t]*<!-- evidence:[\s\S]*?-->/g, '')
    .trim();
  const html = fs.readFileSync(path.join(__dirname, 'static/examples/columns/index.html'), 'utf8');
  const scripts = html.match(/<script src="https:[^"]+"><\/script>/g) || [];
  if (scripts.length !== 6) throw new Error(`llms.txt root content: static/examples/columns/index.html has ${scripts.length} pinned script tags, not 6`);
  const css = take('static/examples/map/index.html', /<link rel="stylesheet" href="https:[^"]*leaflet\.css">/, 'leaflet.css link')[0];
  return [
    'dbox is a chart library on d3 v4: you describe a chart in a few chained calls and it draws SVG into an element.',
    '',
    '## Load order',
    '',
    'Put these tags at the end of `<body>`, in this order, before your chart code. The stylesheet goes in `<head>` and is needed only for the map.',
    '',
    '```html',
    css,
    ...scripts,
    '```',
    '',
    '## The chain',
    '',
    '```js',
    chain.trimEnd(),
    '```',
    '',
    'A map binds to a bare element id in `config.bindTo` instead of the `.bindTo(\'#el\')` call (see [Map](' + SITE_URL + BASE_URL + 'charts/map.md)).',
    '',
    '## Rules',
    '',
    rules,
    '',
    '## Where to look',
    '',
    `Start with [Getting started](${SITE_URL}${BASE_URL}getting-started.md) for a working chart, then the page for the chart you need. The Reference pages are \`index.d.ts\` as pages: every method and option dbox declares, and no others.`,
  ].join('\n');
}

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'dbox',
  tagline: 'Charts on d3 v4',
  favicon: 'img/logo.png',
  url: SITE_URL,
  baseUrl: BASE_URL,
  organizationName: 'dboxjs',
  projectName: 'docs',
  trailingSlash: false,
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {
    format: 'detect',
    hooks: { onBrokenMarkdownLinks: 'throw' },
  },
  future: { v4: true },
  i18n: { defaultLocale: 'en', locales: ['en'] },
  plugins: [
    [
      'docusaurus-plugin-typedoc',
      {
        entryPoints: ['.reference/dbox.d.ts'],
        tsconfig: 'tsconfig.reference.json',
        out: 'docs/reference',
        readme: 'none',
        name: 'dbox API reference',
        disableSources: true,
        hideBreadcrumbs: true,
        sidebar: { autoConfiguration: false },
      },
    ],
    [
      'docusaurus-plugin-llms',
      {
        title: 'dbox',
        // Replaced per file by scripts/llms-twins.js, which npm run build runs afterwards.
        description: 'dbox is a chart library on d3 v4.',
        generateMarkdownFiles: true,
        excludeImports: true,
        // The Example tag stays in the output, so the post-build step can turn it into a link.
        preserveComponents: ['Example'],
        // Intro, getting started, rules, charts, guides, migration, limitations, reference, not maintained, contributing.
        includeOrder: ['intro.md', 'getting-started.mdx', 'rules-for-code.md', 'charts/**', 'guides/**', 'migrating-from-0.1.9.md', 'known-limitations.md', 'reference/**', 'not-maintained.md', 'contributing.md'],
        rootContent: llmsRootContent(),
        fullRootContent: llmsRootContent(),
      },
    ],
  ],
  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        blog: false,
        docs: { routeBasePath: '/', sidebarPath: './sidebars.js' },
        theme: { customCss: './src/css/custom.css' },
      }),
    ],
  ],
  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      { hashed: true, docsRouteBasePath: '/', indexBlog: false },
    ],
  ],
  themeConfig: {
    navbar: {
      // The logo carries the lettering, so no title beside it; its alt text names the link.
      logo: { alt: 'dbox', src: 'img/logo.png' },
      items: [
        { href: 'https://github.com/dboxjs', label: 'GitHub', position: 'right' },
      ],
    },
    prism: { theme: lightTheme, darkTheme: themes.vsDark },
  },
};

module.exports = config;
