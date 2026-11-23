---
title: Known limitations
description: Everything dbox 0.2.2 does not do, or does in a way that surprises, each with the page that shows it. Read it before you promise a chart's behaviour.
---

# Known limitations

These are the limits of dbox 0.2.2 that a reader of this site has met, in the examples or in the code. Each item names the page where it shows. A limit that is not here is not known, not absent.

## Drawing and layout

- **A `:00` year tick.** d3 4.13's time formatting can label a year tick `:00` instead of a year in some time zones, for ticks before 1930 (measured with decade ticks: 1890 to 1920 read `:00`, 1930 reads the year). It shows in America/Santiago and Mexico, not in UTC. See [Number formats](./guides/formats.mdx) and [Timeline](./charts/timeline.mdx).
- **Long names are shortened, not wrapped.** A name too wide for its margin loses words from its end and gains an ellipsis, and hovering shows the whole name. A single long word is kept whole. See [Legends](./guides/legends.mdx).
- **On a phone, the map legend covers part of the Yucatán.** It holds for any frame under about 600 px wide. See [Map](./charts/map.mdx).
- **A key under the chart makes the SVG taller than its box.** `size.height` is the plot and its margins; the key is drawn outside it. Leave room on the page. See [Narrow screens](./guides/narrow-screens.mdx).
- **A chart draws once, at the width it finds.** It does not redraw when the window is resized or a phone turns. See [Redrawing](./guides/redrawing.mdx), and the known limits on every chart page, such as [Columns](./charts/columns.mdx).
- **Timeline end labels collide when the right margin is short**, on a phone or whenever the last two values are close. See [Timeline](./charts/timeline.mdx).
- **Spineplot orders its categories alphabetically**, not by the file or by width. See [Spineplot](./charts/spineplot.mdx).
- **Map regions with a value of 0 are not drawn**, and the view stays on the country. See [Map](./charts/map.mdx).

- **A timeline x column must be text `YYYY-MM-DD` or a `Date`.** A year such as `"2020"` or `2020`, or a month such as `"2020-01"`, draws no line and raises no error. Write a year as `2020-01-01`. See [Timeline](./charts/timeline.mdx).

## Dark pages and themes

- **The tooltip is a white card on a dark page that does not declare `color-scheme`.** The tooltip follows `color-scheme`, not the body's colours. Set the three tooltip variables, or declare `color-scheme: dark` (use `light dark` only on a page that switches between the two). See [Dark pages](./guides/dark-pages.mdx) and [Tooltips](./guides/tooltips.mdx).
- **Series colours do not adapt to the page.** Check each colour on the dark background. See [Dark pages](./guides/dark-pages.mdx).
- **The automatic surface colour is read when the chart draws.** If the background changes afterwards, draw again or set `--dbox-surface`. See [Theming](./guides/theming.mdx).

## Options that exist in the code and are not typed

dbox 0.2.2 declares a method or option only when the code has it and a test or an example exercises it. These are in the code and not declared, so this site does not use them.

- **Tooltip content cannot be changed.** Bars have a `tip` method in the code: plain bars ignore it, and grouped and stacked bars call it with a different argument. See [Tooltips](./guides/tooltips.mdx).
- **Prefixes, suffixes and decimals on axes.** The code reads them, but the y axis applies its formatter only when an undeclared `ticks` option is set. See [Number formats](./guides/formats.mdx).
- **The values on bars cannot be turned off or reformatted.** See [Bars](./charts/bars.mdx) and [Columns](./charts/columns.mdx).
- **Timeline, scatter and spineplot take colours only as an array.** A d3 scale is ignored. See [Timeline](./charts/timeline.mdx) and [Scatter](./charts/scatter.mdx).
- **`addStyle`'s deeper options** are neither typed nor documented here. See [Theming](./guides/theming.mdx).

## Legends

- **Checkbox legends draw only.** A click on a row does nothing in the declared API, and without an `events` object it throws. A checkbox legend without `legendTitle` draws no rows. See [Legends](./guides/legends.mdx).
- **A checkbox legend never moves under the chart.** On a phone it takes its 170 px from the plot. See [Legends](./guides/legends.mdx).

## Redrawing

- **Every draw is a full rebuild**, and leaves two `.d3-tip` elements on the page. The scale is chosen from the data each time. See [Redrawing](./guides/redrawing.mdx).

## Number format

- **The default format is Latin:** a comma for thousands and a point for decimals, whatever the reader's locale. See [Number formats](./guides/formats.mdx).

## Packages

- **Treemap, radar, distro, the old map, area, stacked-area, cli and layer-scaffold are not maintained.** See [Packages not maintained](./not-maintained.md).
