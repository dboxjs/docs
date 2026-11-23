// One row per example in static/examples/<name>/.
//   marks:     a selector, inside #chart, for the marks that plot the data;
//   min:       how many data points the chart plots, so at least this many marks;
//   height:    the iframe height the doc page gives the example, in px;
//   spread:    the axis the marks must spread along: 'x', 'y', 'xy' (both,
//              as pairs) or null for no check (a map);
//   spreadMin: how many distinct rounded mark centres that axis must have,
//              such as one per category; a wrong column that draws every
//              mark in one slot leaves one.
/** @type {Array<{ name: string, marks: string, min: number, height: number, spread: 'x' | 'y' | 'xy' | null, spreadMin?: number }>} */
const EXAMPLES = [
  { name: 'columns', marks: 'svg rect.bar', min: 38, height: 460, spread: 'x', spreadMin: 38 },
  // Horizontal bars: one per country, spread down the y axis.
  { name: 'bars', marks: 'svg rect.bar', min: 20, height: 620, spread: 'y', spreadMin: 20 },
  // 5 regions x 5 races: rects in the division groups (the legend swatches are rects too).
  { name: 'stacked', marks: 'g.division rect', min: 25, height: 560, spread: 'x', spreadMin: 5 },
  // Side by side: every bar has its own x.
  { name: 'grouped', marks: 'g.grouped rect', min: 25, height: 560, spread: 'x', spreadMin: 25 },
  // Region width follows population: one distinct x centre per region (segment heights would keep xy pairs distinct even if the x collapsed).
  { name: 'spineplot', marks: 'g.division rect', min: 25, height: 560, spread: 'x', spreadMin: 5 },
  // 53 Congress terms, 1919 to 2023, two lines: a dot per term and line, one x per term.
  { name: 'timeline', marks: 'svg circle.dot', min: 106, height: 520, spread: 'x', spreadMin: 53 },
  // Warming stripes: 18 decades by up to 10 years in a decade, 176 cells.
  { name: 'heatmap', marks: 'svg rect.grid-cell', min: 176, height: 420, spread: 'xy', spreadMin: 176 },
  // 165 countries, 165 distinct (x, y) pairs measured. A collapsed x leaves 91 and a collapsed y 130, so 150 fails both.
  { name: 'scatter', marks: 'svg circle[class^="scatter-"]', min: 165, height: 560, spread: 'xy', spreadMin: 150 },
  // 32 states drawn as Leaflet paths, 32 distinct centres at every zoom (a wrong zoom is caught by the whole-map check in site.spec.js).
  { name: 'map', marks: 'path.leaflet-interactive', min: 32, height: 500, spread: 'xy', spreadMin: 30 },
  // The stacked chart again, restyled by the nine --dbox-* variables: same 25 segments, 5 regions.
  { name: 'guide-theming', marks: 'g.division rect', min: 25, height: 560, spread: 'x', spreadMin: 5 },
  // The columns chart on a dark page with no addStyle: 38 years, one column each.
  { name: 'guide-dark', marks: 'svg rect.bar', min: 38, height: 460, spread: 'x', spreadMin: 38 },
  // The stacked chart with a static checkbox legend: 5 regions x 4 drawn races (20 segments), and one region column each.
  { name: 'guide-legends', marks: 'g.division rect', min: 20, height: 480, spread: 'x', spreadMin: 5 },
  // The columns chart with dbox's own tooltip on :root variables: 38 years.
  { name: 'guide-tooltips', marks: 'svg rect.bar', min: 38, height: 460, spread: 'x', spreadMin: 38 },
  // 1988-2002 on first draw: 15 years, one column each.
  { name: 'guide-redrawing', marks: 'svg rect.bar', min: 15, height: 450, spread: 'x', spreadMin: 15 },
];

module.exports = { EXAMPLES };
