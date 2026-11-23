// @ts-check
/**
 * One row of data.csv, as the bars layer draws it. The CSV is text; the layer
 * turns its x and y columns into numbers, so the year arrives as a number.
 * @typedef {{ year: number, km2: number }} Row
 * @example
 * { year: 1995, km2: 29059 }
 */

var width = Math.max(300, document.getElementById('chart').clientWidth);

/** @type {dbox.ChartConfig} */
var config = {
  size: {
    width: width,
    height: 360,
    margin: { top: 44, right: 24, bottom: 48, left: 56 }
  },
  xAxis: { enabled: true, scale: 'band', text: 'Year' },
  yAxis: { enabled: true, scale: 'linear', minZero: true, text: 'Area cleared (km²)' },
  legendEnabled: false
};

// There is no tooltip code here: hovering a column shows dbox's own.
dbox
  .chart(config)
  .bindTo('#chart')
  .data({ csv: 'data.csv' })
  .layer(dbox.bars)
  .x('year')
  .y('km2')
  .fill('year')
  .colors(['#2a78d6'])
  .end()
  .draw();
