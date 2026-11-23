// One row per example in static/examples/<name>/.
//   marks:  a selector, inside #chart, for the marks that plot the data;
//   min:    how many data points the chart plots, so at least this many marks;
//   height: the iframe height the doc page gives the example, in px.
/** @type {Array<{ name: string, marks: string, min: number, height: number }>} */
const EXAMPLES = [
  { name: 'columns', marks: 'svg rect.bar', min: 38, height: 460 },
];

module.exports = { EXAMPLES };
