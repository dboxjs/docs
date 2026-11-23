# AGENTS.md

This repo is the documentation site for dbox, a d3 v4 chart library. It is Docusaurus 3.10.2 in docs-only mode, served at https://dboxjs.github.io/docs/. The site teaches dbox 0.2.1 or later, and its examples pin `@dboxjs/core` 0.2.2.

## Run it

- `npm ci` installs.
- `npm run fetch-dbox` fetches the pinned dbox into `vendor/`; the build and the typecheck run it first.
- `npm run build` builds into `build/`. `npm test` runs Playwright (use `--workers=2`) against that build, so build first.
- `npm run typecheck` checks every example's `chart.js` against dbox's types and d3 v4.

## Add an example

1. Create `static/examples/<name>/` with `index.html` (copy the script tags from an existing example) and `chart.js`.
2. Add a row for it to `tests/examples.table.js`.
3. On a page, add `<Example name="<name>" />` and two marker lines, `{/* example: <name>/chart.js */}` and `{/* example: <name>/index.html */}`, each closed by `{/* /example */}`. `npm run sync-examples` fills the blocks; `npm run check:examples` verifies.
4. Record `expected.png` on Linux, from the repo root, with Docker:
   `docker run --rm --ipc=host -v "$PWD":/work -v dbox-docs-nm:/work/node_modules -v /path/to/core:/wt-0.2.2/core:ro -w /work mcr.microsoft.com/playwright:v1.63.0-noble bash -c 'npm ci && npm run build && npx playwright test tests/examples.spec.js --project=desktop --update-snapshots=missing --workers=2'`
   `--update-snapshots=missing` writes only the new image; plain `--update-snapshots` rewrites them all.
   The `-v /path/to/core` mount is needed only while `dbox.pin.json` is a `path` pin: it must be a dbox checkout at 0.2.2 (it has `index.d.ts`), mounted where `../../wt-0.2.2/core` resolves from `/work`. Drop it for an npm or gh pin.
   Then rebuild on the host. On a Linux host the container leaves `build/`, `docs/reference/`, `.reference/` and `vendor/` owned by root: run `sudo chown -R "$(id -u):$(id -g)" build docs/reference .reference vendor` first.

## Rules for dbox code

<!-- rules:start -->
- Load d3 4, lodash, topojson, d3-tip and Leaflet, in that order, before dbox.
  <!-- evidence: packaging.spec.js, with plain.html -->
- Use only d3 v4 APIs.
  <!-- evidence: dependencies.d3 is ^4.13.0 -->
- End a layer's settings with `.end()` to get back to the chart, then `.draw()`. This works from 0.2.1 on.
  <!-- evidence: packaging.spec.js -->
- Make colours follow the entity, not its rank. With a legend of two or more names, an array of colours goes to the legend's names in order, so list the names and the colours in the same order. With no legend, an array goes out in the order each category is first drawn: bars then need a `d3.scaleOrdinal()` with its domain set (one colour for every bar can stay an array), and timeline, scatter and spineplot take only an array, so keep the order of the data stable. Heatmap and leaflet take their colours from the lowest value to the highest. Keep a filtered-out series in the legend and its colour in the array.
  <!-- evidence: test/visual/api.spec.js "an array of colours goes to the legend names in order, whatever order the data draws in" (scatter, timeline, stacked bars) and "with no legend an array of colours goes out in the order each category is first drawn"; "bars colour their marks with a d3 scale"; the one-colour array is the gallery's columns case (test/visual/cases.js, colors(F.r01.map(() => BLUE))); the legend sets the shared colour domain in lib/chart.js drawLegend (when it has two or more entries); spineplot and grouped bars behave as scatter and bars do (measured by hand); heatmap builds a linear or quantile scale over its colours and leaflet a d3.scaleQuantize, so both run lowest value to highest (heatmap.js colorScale, leaflet.js scales); the scale verdicts are in test/types/api-verdicts.json -->
- Theme with the CSS variables `--dbox-text`, `--dbox-text-secondary`, `--dbox-text-muted`, `--dbox-axis`, `--dbox-grid`, `--dbox-surface`, `--dbox-tooltip-bg`, `--dbox-tooltip-text` and `--dbox-tooltip-border`. Set the first six on the chart's container or an ancestor. Set the three tooltip variables on `:root` (or `body`): tooltips are appended to `document.body`, so a variable on the container never reaches them.
  <!-- evidence: test/visual/api.spec.js "the --dbox-axis, --dbox-text-muted and --dbox-text variables restyle a chart" sets three of them and checks the axis stroke, the tick label fill and the legend title fill; the rest are read in lib/chart.js:24-31 and :69; the tooltip style is lib/chart.js:190-198, and d3-tip appends the tooltip to document.body (d3-tip/dist/index.js:20,30), hence :root for the three tooltip variables -->
- Don't copy 0.1.9 workarounds, such as a `window.require` stand-in.
  <!-- evidence: packaging.spec.js -->
- Don't use radar, distro or treemap: they are not maintained.
  <!-- evidence: test/visual/helpers.js notes -->
- Use only methods and options in `index.d.ts`.
  <!-- evidence: npm run typecheck -->
<!-- rules:end -->

The build writes `build/llms.txt`, served at https://dboxjs.github.io/docs/llms.txt: the load order, these rules and a link to every page.
