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
];

module.exports = { EXAMPLES };
