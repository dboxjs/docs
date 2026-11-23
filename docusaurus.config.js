const fs = require('fs');
const path = require('path');
const { themes } = require('prism-react-renderer');

// The text at the top of llms.txt, built here from the repo's own files so
// nothing is pasted: the rules from the rules page, and the script and
// stylesheet tags (pinned URLs) from the columns example and the map example.
// The rules keep every line; the evidence comments are dropped, because they
// cite core's repo files, which a reader of llms.txt cannot open.
function llmsRootContent() {
  const read = (...p) => fs.readFileSync(path.join(__dirname, ...p), 'utf8');
  const rules = read('docs', 'rules-for-code.md')
    .match(/<!-- rules:start -->([\s\S]*?)<!-- rules:end -->/)[1]
    .replace(/\n[ \t]*<!-- evidence:[\s\S]*?-->/g, '')
    .trim();
  const scripts = [...read('static', 'examples', 'columns', 'index.html').matchAll(/<script src="https:[^"]+"><\/script>/g)]
    .map((m) => m[0]);
  const css = read('static', 'examples', 'map', 'index.html').match(/<link rel="stylesheet" href="https:[^"]*leaflet\.css">/)[0];
  return [
    'dbox is a chart library on d3 v4: you describe a chart in a few chained calls and it draws SVG into an element.',
    '',
    '## Load order',
    '',
    'Load these in this order, before your chart code. Leaflet\'s stylesheet is needed only for the map.',
    '',
    '```html',
    css,
    ...scripts,
    '```',
    '',
    '## Rules',
    '',
    rules,
    '',
    '## Where to look',
    '',
    'Each link below is a page as plain markdown. Start with Getting started for a working chart, then the page for the chart you need. The Reference pages list every method and option dbox declares.',
  ].join('\n');
}

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'dbox',
  tagline: 'Charts on d3 v4',
  favicon: 'img/logo.png',
  url: 'https://dboxjs.github.io',
  baseUrl: '/docs/',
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
        description: 'dbox is a chart library on d3 v4. These are its docs as plain text: the rules for writing dbox code, then a link to every page.',
        generateMarkdownFiles: true,
        excludeImports: true,
        rootContent: llmsRootContent(),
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
  themeConfig: {
    navbar: {
      title: 'dbox',
      logo: { alt: 'dbox', src: 'img/logo.png' },
      items: [
        { href: 'https://github.com/dboxjs', label: 'GitHub', position: 'right' },
      ],
    },
    prism: { theme: themes.github, darkTheme: themes.dracula },
  },
};

module.exports = config;
