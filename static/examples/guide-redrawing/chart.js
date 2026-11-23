// @ts-check
/**
 * One row of data.csv, converted by the row function below: both columns are numbers.
 * @typedef {{ year: number, km2: number }} Row
 * @example
 * { year: 1995, km2: 29059 }
 */

var width = Math.max(300, document.getElementById('chart').clientWidth);

/** @type {dbox.ChartConfig} */
var config = {
  size: {
    width: width,
    height: 300,
    margin: { top: 16, right: 24, bottom: 48, left: 56 }
  },
  xAxis: { enabled: true, scale: 'band', text: 'Year' },
  yAxis: { enabled: true, scale: 'linear', minZero: true, text: 'Area cleared (km²)' },
  legendEnabled: false
};

// The periods the button steps through: the first and last year of each.
var PERIODS = [[1988, 2002], [2003, 2013], [2014, 2024]];
var step = 0;

/** @type {Row[]} */
var all = [];
/** @type {dbox.Chart | null} */
var chart = null;

function draw() {
  var years = PERIODS[step];
  var rows = all.filter(function (row) { return row.year >= years[0] && row.year <= years[1]; });

  // destroy() empties #chart. Drawing again also clears it, so it is not
  // needed here; it is what to call when the chart should go and nothing replaces it.
  if (chart) chart.destroy();
  chart = dbox
    .chart(config)
    .bindTo('#chart')
    .data({ raw: rows })
    .layer(dbox.bars)
    .x('year')
    .y('km2')
    .fill('year')
    .colors(['#2a78d6'])
    .end();
  chart.draw();
}

var button = /** @type {HTMLButtonElement} */ (document.getElementById('next'));
button.addEventListener('click', function () {
  step = (step + 1) % PERIODS.length;
  draw();
});

d3.csv('data.csv', function (d) { return { year: +d.year, km2: +d.km2 }; }, function (error, rows) {
  if (error) throw error;
  all = rows;
  draw();
});
