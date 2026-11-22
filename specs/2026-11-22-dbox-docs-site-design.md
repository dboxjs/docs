# dbox documentation site: design

**Date:** 2026-11-22. **Status:** draft, waiting for Alecs's approval.

## Why

dbox is the d3 chart library Vpress draws with. Its 0.2.0 release (the restyle) is merged and tagged on GitHub, and goes to npm once Alecs runs the publish script.

Nothing documents it. There are three stale attempts, and none of them is published:
- `core/docs`, a docsify page covering only the chart and bars;
- this repo, 38 lines written between 2017 and 2020;
- `dboxjs/website`, from 2018.

Alecs wants two kinds of reader to be able to understand and use dbox:
- **people:** developers putting a chart on a page, and Vpress contributors working on its charts;
- **agents:** coding agents writing code that uses dbox, inside Vpress or anywhere else.

Today dbox's real users are Vpress and the people and agents working on it. It had 68 npm downloads in the last month.

This is the first of three projects, in an order agreed on 2026-11-22. The second is Vpress's agent contract: a schema for a chart's settings, declared inputs on its REST API, and a way for agents to call it. The third is Vpress's own docs.

## Goals

1. **People can start from the site alone.** Someone new to dbox can draw each supported chart type on their own page, with the right scripts loaded, using only the site.
2. **Agents get it right the first time.** A coding agent given only the site's `llms.txt`, or the npm package's types, writes dbox 0.2 code that draws on the first try and uses no options that don't exist.
3. **A machine keeps it true.** Every example and every documented option is checked on every change, so the site can't quietly drift from the code. This is the cost of a separate repo, and the drift guards below pay it.
4. **It's published** on GitHub Pages under the dboxjs org.

## Non-goals

- **The two Vpress projects:** Vpress's docs and its agent contract.
- **Changing what dbox does.** Writing the types will turn up bugs and gaps. Those get filed as issues on `dboxjs/core`, not fixed here: the types describe what dbox does today.
- **Other dbox work:** the d3 7 upgrade (#74) and #75 item 9 (inline styles to class rules).
- **Packages outside 0.2.0.** These get one page that lists them as not maintained:
  - treemap, radar and distro;
  - the old `map`, area and stacked-area;
  - cli and layer-scaffold.
- **Things left for later:**
  - versioned docs, until a 0.3 exists;
  - translations: the site is English only;
  - a blog or a marketing landing page;
  - a hosted search service.

## Anti-goals: failures even if the site works

- An example on the site that doesn't run, or a documented option that dbox ignores.
- An agent that reads the site and writes 0.1.9-style code.
- Code that works only because the docs page loads something the reader's page won't.
- A hand-written reference that goes stale the way the 2020 docs did.
- Presenting radar, distro or treemap as working.

## Constraints

- **Where it lives:** github.com/dboxjs/docs, this repo. The new site replaces its docsify content and keeps its git history. Alecs picked this over docs inside core and over one site shared with Vpress (see Approaches).
- **Tools:** Docusaurus 3.10.2, which needs Node 20 or later.
  - **Why not v4:** as of 2026-11-22 there is no v4 release, only nightly canaries (`4.0.0-canary-*`). They have no release notes and can break overnight, so a published site doesn't run on them.
  - **Getting ready for v4:** 3.10 is the last v3 and has a `future.v4` flag that turns on v4's breaking changes ahead of time:
    - `removeLegacyPostBuildHeadAttribute`;
    - `useCssCascadeLayers`;
    - `siteStorageNamespacing`;
    - `fasterByDefault`, the Rspack/SWC build, which needs `@docusaurus/faster`;
    - `mdx1CompatDisabledByDefault`.
  - **The setting:** the site sets `future: { v4: true }` from the first commit. Moving to v4 when it's stable should then be a version bump. The update bot (below) watches Docusaurus as well as dbox, and its v4 pull request has to pass the same CI.
- **Hosting:** GitHub Pages, deployed by a GitHub Actions workflow. The default URL is https://dboxjs.github.io/docs/. A custom domain can come later (a CNAME file and a `url`/`baseUrl` change).
- **How dbox loads:** dbox 0.2 is a UMD bundle on d3 v4. It expects these globals on the page before it loads:
  - `d3` (v4);
  - `_` (lodash);
  - `topojson`;
  - `textures`;
  - `L` (Leaflet);
  - d3-tip.

  The quickstart and every example must load them exactly as a reader's page would.
- **Releases the site waits on:**
  - dbox 0.2.0 isn't on npm yet. It waits on Alecs turning on npm two-factor and running `release/publish.sh`.
  - The types (below) need a 0.2.1 release.
  - Until both are on npm, the site builds against git tags (`github:dboxjs/core#v0.2.x`). How is the builder's call.
- **Approvals:** these each need Alecs's OK at the time:
  - pushing;
  - changing repo settings (turning on Pages, archiving repos);
  - publishing to npm.

## Approaches considered

1. **Docs inside core** (`core/website/`), published to Pages from core.
   - For: types, examples and docs change in one commit, and a broken doc fails core's tests.
   - Against: the URL is `dboxjs.github.io/core` until there's a domain, and core gets docs build steps.
2. **This repo, rebuilt in Docusaurus. Picked.**
   - For: the docs stay apart from the code, with their own URL.
   - Against: being apart from the code is how the 2020 docs went stale. The drift guards below exist to pay that cost.
3. **One site shared with Vpress, under vpressio.**
   - For: one search and one `llms.txt`.
   - Against: it folds an independent MIT library into Vpress's brand and release schedule, and puts dbox's reference far from its code.

## Design

### Drift guards: what makes a separate repo safe

- **The types live in core and ship in the npm package, not in this repo.**
  - **What they cover:** core's chart methods and config, and the methods and options of each of the six chart packages' layers.
  - **Where they go:** a declarations file in core (for example `index.d.ts`), with `"types"` set in `package.json`.
  - **How they're checked:** `test/visual/cases.js` gets `// @ts-check`, and `npm test` gets a `tsc --noEmit --checkJs` step. Those 12 gallery cases are what the 92 browser tests already draw, so a declaration that doesn't match real use fails core's suite.
  - **Release:** the types ship as dbox 0.2.1.
- **The types declare only the public surface.** `chart.js` has 28 methods, and some are internal: `init`, `scales`, `setScales`, `loadData`, `initLayers`, `drawSVG`, `drawLayers`, `drawLegend`, `drawGrid`, `drawAxes`, `updateAxis`, `mapData` and `getDomains` look that way. Internal methods stay out, because declaring one makes it API.
- **The reference is generated from those types, never written by hand.** TypeDoc renders them to markdown, either through docusaurus-plugin-typedoc or a build script (builder's call). The prose pages link into it.
- **This repo pins dbox to an exact published version.** Every example page is a real file, and CI (GitHub Actions, on every pull request and on master) checks each one in two ways:
  - it type-checks against the pinned version's types;
  - it opens in Playwright Chromium, which requires three things:
    - an SVG with marks;
    - no page errors;
    - a screenshot that matches the committed one.

  Dependabot or Renovate opens a pull request when dbox publishes a release. If the release breaks an example, that pull request goes red.
- **A weekly scheduled run against core's master**, so a breaking change shows up before it's released. It reports and never blocks.

### Examples

- **Which ones:**
  - one per chart type in 0.2.0: columns, bars (horizontal), stacked, grouped, timeline, heatmap, scatter, spineplot, and the Leaflet map;
  - a few for the guides: theming, a dark page, a narrow screen, legends, tooltips.
- **Where they come from:** ported from core's gallery cases (`test/visual/cases.js`) and fixtures.
  - The data is real, from the Vpress replications: INPE PRODES, HadCRUT5, IBGE census 2022, The Economist's Big Mac index, FiveThirtyEight, OWID and Banxico.
  - Each is rewritten as a standalone page a reader can copy: no test-harness globals, with the data inline or in a small JSON or CSV file beside it.
  - Each keeps its source attribution.
- **How they're shown:** each example is a static HTML page in `static/examples/<name>/`. The page holds:
  - script tags for the globals;
  - dbox at the pinned version;
  - the example code.

  The doc page shows it in an iframe, with the code beside it read from that same file: one source, never copied. The iframe keeps d3 v4's globals away from Docusaurus's React app, and shows exactly what a reader's page needs.
- **For agents that can't run a browser:** each example also links its expected PNG (the CI screenshot).
- **The map example ships its own topojson:** dbox's 32 Mexican states, keyed by INEGI code. Vpress's `/topojsons/mx_edos.json` doesn't exist anywhere.

### Site map, for people

- **Introduction:**
  - what dbox is;
  - how a chart is put together: `dbox.chart(config).bindTo(el).data(...).layer(dbox.bars)…end().draw()`;
  - when to choose it and when not to: it's on d3 v4, small, and made for editorial charts.
- **Getting started:** two ways in, then a first chart in under 20 lines.
  - Script tags from a CDN, at pinned versions.
  - npm with a bundler, including how to provide the globals.
- **Charts:** one page per type, with:
  - the example;
  - its code;
  - the data shape it expects;
  - the options it uses;
  - what it does on a phone;
  - its known limits.
- **Guides:**
  - **Theming** with the `--dbox-*` CSS variables: `--dbox-text`, `--dbox-text-secondary`, `--dbox-text-muted`, `--dbox-axis`, `--dbox-grid`, `--dbox-surface`, `--dbox-tooltip-bg`, `--dbox-tooltip-text` and `--dbox-tooltip-border`. It also covers what dbox reads from the page when they're unset.
  - **Dark pages.**
  - **Narrow screens:** keys move under the chart.
  - **Legends,** including checkbox legends.
  - **Tooltips.**
  - **Number and date formats.**
  - **Redrawing, and `destroy`.**
- **Migrating from 0.1.9:**
  - what looks different, and why;
  - which host overrides to remove;
  - the changed default: stacked values now show. Alecs hasn't confirmed this default yet. The page describes whatever ships.
- **Reference:** generated, as above.
- **Known limitations:**
  - the ":00" year tick in some time zones, from d3 4.13;
  - long names are shortened with "…", not wrapped;
  - on a phone, the map legend covers part of the Yucatán;
  - a key under the chart makes the SVG taller than its box;
  - the tooltip is a white card on a dark page that doesn't declare `color-scheme`;
  - the packages that aren't maintained.
- **Contributing:**
  - the 7 repos;
  - `build.sh` and the chart symlinks;
  - running the tests and the gallery;
  - releasing.

### For agents

- **Index files:** `llms.txt` lists every page in one line each, and `llms-full.txt` holds every page in one file. Both are generated at build, by docusaurus-plugin-llms or an equivalent (builder's call). Every page also gets a raw `.md` URL.
- **A "Rules for code" page,** repeated in AGENTS.md. Every rule is checked against the code before it's written down. Candidates:
  - Load the globals before dbox.
  - Use only d3 v4 APIs.
  - Close each layer with `.end()` before `.draw()`.
  - Make colours follow the entity, not its rank.
  - Theme with the `--dbox-*` variables, not inline overrides.
  - Destroy before redrawing into the same element.
  - Don't copy 0.1.9 workarounds.
  - Don't use radar or distro.
  - Don't use options that aren't in the types.
- **An AGENTS.md** in core and in this repo, kept short:
  - what the repo is;
  - how to build and test it;
  - the rules;
  - a pointer to `llms.txt`.
- **Code first:** every chart page opens with a complete, runnable example before any prose, and states its data shape as one typed example row.

### Look

The Docusaurus classic theme, lightly themed, in light and dark. It uses dbox's own type and colours as the gallery does, including the categorical order in `cases.js`. There's no custom design system. Search is local: @easyops-cn/docusaurus-search-local or an equivalent.

### Retiring the old docs

Each of these needs Alecs's OK at the time:
- `core/docs` (docsify) is replaced by a README that points to the site.
- `dboxjs/website` and `dboxjs/pkg-dbox-examples` are archived.
- This repo's docsify files are replaced, keeping their history.

### Order of work

1. **Types in core:** the declarations, the `tsc` check over the gallery cases, and the 0.2.1 release notes. Publishing waits on Alecs.
2. **The site in this repo:** scaffold, examples, CI, pages, the agent files, and the Pages workflow. It can start against git tags while step 1 is reviewed.
3. **Acceptance:** the agent test below, then retiring the old docs with Alecs's OK.

## What success looks like

- **An agent test, run before calling it done.** A fresh agent session gets only the site's `llms.txt` and a CSV, for 3 different chart types. Each time, it writes a page that draws the right chart with dbox 0.2, with no errors, on the first attempt.
- **A people test.** Someone with no dbox background gets a chart onto a page from Getting started alone.
- **CI works both ways.** It's green, and it goes red when an example or a documented option breaks.

## Decided in conversation

- Docusaurus (Alecs's request).
- This repo, option 2 (Alecs's pick).
- The order of the three projects: dbox docs, the Vpress agent contract, then the Vpress docs.

## Claude's calls (Alecs can overrule any)

- Docusaurus 3.10.2 with `future.v4` on, rather than a v4 canary. Alecs asked on 2026-11-22 to consider a newer version.
- English only.
- Start at 0.2, with no versioning.
- Types in core, shipped as 0.2.1.
- Only the public surface is typed.
- Examples in iframes, ported from the gallery with its real data.
- A generated reference.
- A pinned dbox version, bot bumps, and a weekly run against master.
- The default GitHub Pages URL.
- Local search.
- The agent test as the acceptance bar.

## Left to the builder

- TypeDoc through a plugin or a script.
- Which llms.txt plugin.
- Which CDN.
- Folder and file names.
- How to build against git tags before npm has 0.2.x.
- The screenshot tolerance.
- The exact theme colours.
