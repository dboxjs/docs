---
title: Migrating from 0.1.9
slug: /migrating-from-0-1-9
description: What changes when a page or app moves from dbox 0.1.9 to 0.2.2, which workarounds to delete, and how stacked values now show.
---

# Migrating from 0.1.9

dbox 0.2.0 changed how every chart looks. 0.2.1 fixed three ways a page could fail to load or draw. 0.2.2 adds TypeScript declarations and changes no behaviour. This page is for a page or an app that runs 0.1.9 and moves to 0.2.2: what you will see, what to delete, and the one default that now shows something it did not.

The site teaches 0.2.1 and later, so none of its examples need the workarounds below.

## What looks different, and why

0.2.0 is an editorial default look. A chart drawn with no `addStyle` takes the page's typeface and colours, light or dark. What follows is what a host sees, with the reason where the release notes give one.

- **Type and colour come from the page.** Text is in `currentColor` at three levels, axes are 1 px, the grid is a hairline, and weights are 400 except titles. A page that relied on dbox's grey 600-weight text or 3 px axes sees lighter text. The nine `--dbox-*` variables tune it: see [Theming](./guides/theming.mdx).
- **Labels are fitted, not cut mid-word.** A name that does not fit loses whole words from its end and gains an ellipsis; a crowded set of x labels is thinned, and up to 12 categories that don't fit go on two rows. See [Legends](./guides/legends.mdx) and [Columns](./charts/columns.mdx).
- **The key is plain by default.** A single series draws no key. A key that does not fit the right margin moves under the chart, and the SVG grows to hold it ([Narrow screens](./guides/narrow-screens.mdx)). Checkboxes appear only when you ask with `legendType('checkbox')` ([Legends](./guides/legends.mdx)).
- **Timelines.** Lines are 2 px, markers show on hover only, and no values print unless you ask with `labels('last')` or `labels('all')` ([Timeline](./charts/timeline.mdx)).
- **Heatmaps.** Cells are square with no gaps, and values print only with `labels(true)` ([Heatmap](./charts/heatmap.mdx)).
- **Bars.** A bar is two thirds of its slot, 56 px thick at most. Values sit at their own end of the bar, and inside it when they would leave the plot ([Bars](./charts/bars.mdx)).
- **Spineplots.** Shares are percentages, on the value axis and in the segments ([Spineplot](./charts/spineplot.mdx)).
- **Maps.** Text uses the page's font and the tiles load over https. Region labels are opt-in. A legend title of "Porcentaje" no longer caps the top class at 100. dbox has a `map.max` option in its code for that, but there is no typed replacement in 0.2.2: a host that capped its colour scale with the old title check has no typed option, and this site does not show one ([Map](./charts/map.mdx)).
- **Tooltips.** A default card in the page's font. dbox injects one `.d3-tip` rule inside `:where()`, so any rule of your own still wins ([Tooltips](./guides/tooltips.mdx)).
- **Margins.** With a y axis title and a top margin under 26 px, the top margin becomes about 26 (the title's measured height plus 10).
- **The Spanish scroll hint is gone.** Its text is now set by `legendScrollHint(text)`, which is not in the 0.2.2 types.

## Overrides to remove

Each of these fought the 0.1.9 look. Delete it, look at the chart on the page's own typeface and colours, and add back only what you still want.

- **Style objects that restored or restyled the old text and axes.** Colours, weights and axis widths that matched 0.1.9's grey text or 3 px axes now make the chart look heavier than the page. Theme through the nine variables instead.
- **A `.d3-tip` rule written with extra weight, or with `!important`, to beat dbox's tooltip.** dbox's rule sits inside `:where()`, so a plain `.d3-tip` rule of your own already wins.

## Since 0.2.1: no `window.require`, and `.end()` works

A page that loaded dbox with script tags alone threw `ReferenceError: require is not defined`, and dbox stayed empty. The bundle called `require` for d3-tip and Leaflet at load time, even as a browser global, in 0.1.9 and in 0.2.0. From 0.2.1 they are imports, so the bundle takes them from the page (`d3.tip` and `L`), as it takes d3 and lodash. If you added a stand-in, remove it once every build you ship is on 0.2.1 or later; a host that still ships 0.1.9 or 0.2.0 anywhere keeps it until then:

<!-- migration: remove -->
```js
// Remove this: dbox 0.2.1 and later do not call require.
window.require = function (name) {
  if (name === 'd3-tip') return d3.tip;
  if (name === 'leaflet') return window.L;
  throw new Error('require(' + name + ')');
};
```

What dbox needs instead is the five globals before it, in order: d3, lodash, topojson, d3-tip and Leaflet. [Getting started](./getting-started.mdx) has the tags.

Two more changes of 0.2.1:

- **`.end()` works.** In 0.2.0 none of the layers had one, so the chain the README teaches, `chart.layer(dbox.bars).x(...).end().draw()`, threw a `TypeError`. From 0.2.1, `Chart.layer` gives any layer that has no `.end()` one that returns the chart. If you left `.end()` out to get round that, you can put it back.
- **Bundlers.** `package.json` named a file, `dist/dbox.mjs`, in its `module` and `jsnext:main` fields that was never built, so bundlers that read those fields failed. Both fields are gone, and bundlers use `main`, the UMD build.

## Stacked values now show

In a stacked bar chart, dbox now writes each segment's value on the segment. This is what the bars package ships in 0.2.0, and the 0.2.x core bundles it.

- **Where it shows.** A value is centred in its segment, in an ink that reads on the segment's colour. It shows only where the segment is at least 24 px wide and 18 px tall and the text fits inside with 6 px to spare. A segment with a zero or missing value gets none.
- **How it reads.** Numbers go through dbox's formatter for numbers printed on marks, which shortens large values. The shortening follows the axis ticks, not the value: on a linear axis dbox takes the mean of the axis's ticks to choose the unit (`utils.format` in core's `lib/helper.js`). See [Number formats](./guides/formats.mdx) for how the number reads.
- **No switch.** Every stacked chart, stacked along either axis, draws them. The types declare no option to turn them off.
- **What it was.** Before 0.2.0 the values took the segment's own fill, so they could not be seen. The release notes call them invisible or misplaced.

[Stacked](./charts/stacked.mdx) shows it, and on a phone only the segments tall enough to hold a number carry one. If your page drew its own numbers on stacked segments, check that you do not now show two.
