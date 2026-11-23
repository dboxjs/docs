---
slug: /
title: dbox
description: dbox is a small chart library on d3 v4, made for editorial charts. What it is, the chain you write, and when to choose it.
---

# dbox

dbox is a chart library on d3 v4. You describe a chart in a few chained calls and dbox draws it as SVG into an element on your page. It is small, and it is made for editorial charts: one chart, one message, a title and a source line around it.

A chart is a configuration object and a chain:

```js
dbox
  .chart(config)
  .bindTo('#el')
  .data({ raw: rows })
  .layer(dbox.bars)
  .x('year')
  .y('km2')
  .end()
  .draw();
```

- `dbox.chart(config)` makes the chart. The config holds the size, the axes and the legend.
- `bindTo('#el')` names the element to draw into.
- `data({ raw: rows })` gives it an array of rows. `data({ csv: 'file.csv' })` loads a CSV file instead.
- `layer(dbox.bars)` adds a layer, here bars. `x` and `y` name the row fields each axis shows. `end()` goes back to the chart.
- `draw()` draws it.

There are nine chart types, one page each under Charts: bars, columns, grouped bars, stacked bars, timeline, heatmap, scatter, spineplot and a Leaflet map. The Guides cover what every chart shares: legends, tooltips, formats, theming, dark pages, narrow screens and redrawing.

## When to choose dbox

- Your page already uses d3 v4, or you can load it. dbox is a UMD bundle on d3 v4, and it reads d3, lodash, topojson, d3-tip and Leaflet as globals, or as imports with a bundler.
- You want a chart from one chain, with sensible axes, labels and a legend, and no scales to write yourself.
- The chart is for reading, not for exploring: a bar chart, a timeline, a heatmap in an article.

## When not to

- You need d3 7, or any newer version of d3. dbox needs d3 v4.
- You need a chart type outside the nine, such as a treemap, a radar chart or an area chart. Those exist in older dbox packages that are not maintained, and this site does not teach them.
- You need a chart the reader reshapes, with brushing, zooming or a legend that hides series. dbox draws once.

Next: [Getting started](./getting-started.mdx).
