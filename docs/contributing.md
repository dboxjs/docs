---
title: Contributing
description: The seven dbox repositories, how core is built from them, how to run its tests and gallery, and the order a release goes out in.
---

# Contributing

dbox is seven repositories in the dboxjs organisation on GitHub. Core holds the chart object, the tests and the one file people load. Each chart type is its own package, and core bundles them.

| Repository | What it holds |
|---|---|
| [core](https://github.com/dboxjs/core) | `@dboxjs/core`: the chart, the declarations (`index.d.ts`), the tests and the built `dist/dbox.js` |
| [bars](https://github.com/dboxjs/bars) | the bars layer: columns, bars, grouped and stacked |
| [timeline](https://github.com/dboxjs/timeline) | the timeline layer |
| [heatmap](https://github.com/dboxjs/heatmap) | the heatmap layer |
| [scatter](https://github.com/dboxjs/scatter) | the scatter layer |
| [spineplot](https://github.com/dboxjs/spineplot) | the spineplot layer |
| [leaflet](https://github.com/dboxjs/leaflet) | the Leaflet map layer |

The other repositories in the organisation are the [packages not maintained](./not-maintained.md). The site you are reading lives in a repository of its own, [docs](https://github.com/dboxjs/docs).

## Building core

Core's `dist/dbox.js` is one UMD bundle that holds core and the chart packages. To build it, clone core and the chart repos side by side, and link each chart package into core's `node_modules/@dboxjs/`: `bars`, `heatmap`, `leaflet`, `scatter`, `spineplot` and `timeline`, each pointing at a sibling checkout.

Nothing in core checks those links. If `npm install` has put a published package where a link should be, the build bundles that copy without a word, and core's `package.json` asks npm for `@dboxjs/leaflet` `^0.1.2`, an older map layer. Running `npm install` replaces the links with the published copies, so link them again afterwards, and check before every build with:

```
ls -l node_modules/@dboxjs
```

Then the build is three commands:

1. `npx rollup -c rollup.config.js`
2. `npx prettier@2.8.8 --single-quote --write dist/dbox.js`
3. `npx uglifyjs ./dist/dbox.js -c -m -o ./dist/dbox.min.js`

The built `dist` is committed.

## Tests and the gallery

dbox measures rendered text to fit labels, so core is tested in a real browser, Chromium through Playwright, with screenshots recorded per platform.

- `npm test` type-checks the gallery against `index.d.ts`, then runs the Playwright tests.
- `DBOX_TEST_PORT` sets the port the tests serve on, `8766` by default. A second checkout, such as a git worktree, needs its own, or it tests the other one's files: `DBOX_TEST_PORT=8768 npm test`.
- `npm run gallery` serves the core folder so you can open the gallery by hand, at `/test/visual/gallery.html`, with `?chart=` and a case name. The cases are in `test/visual/cases.js`, and the API cases are in `test/visual/api.spec.js`.
- `npm run test:update` re-records the screenshots after a change you meant.

## Releasing

A release goes out in this order. Publishing the charts first lets core's lockfile name the versions that built `dist`. The bundle itself does not need them published.

1. Merge the change into each repo's `master`, and bump the version.
2. Put the notes in `CHANGELOG.md` for core, and for each chart package that changed.
3. Rebuild core's `dist` and run `npm test`.
4. Publish the chart packages to npm, one at a time, in this order: bars, timeline, heatmap, scatter, spineplot, then leaflet. Each is published from its own version tag, with no uncommitted changes.
5. In core, change the chart ranges in `package.json` to the released chart versions. That is a manual step, done before the release script runs, which never edits `package.json`. The script then refreshes core's lockfile (`npm install --package-lock-only`) and stops if a chart in it is not at the release version, or if the lockfile changed anywhere else. It commits `package.json`, the lockfile and `CHANGELOG.md` as the release commit and tags it, so a fresh `npm ci` rebuilds the same `dist`.
6. Publish `@dboxjs/core` from that tag.
7. Push core's commit and tag to GitHub.

Publishing to npm asks for a two-factor code for each package, so it is done by an npm maintainer of `@dboxjs/core` in their own terminal. A step that is already done, a package already on npm or a tag already made, is skipped on a second run.

When a release changes what the docs show, the docs repository follows: its `dbox.pin.json` names the version it loads, and the screenshots are re-recorded if `dist` changed.
