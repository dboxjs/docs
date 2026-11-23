const { themes } = require('prism-react-renderer');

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
