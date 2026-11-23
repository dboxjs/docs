// @ts-check
/**
 * One row of data.json: a country and how much more (positive) or less
 * (negative) a Big Mac costs there than in the US, in percent.
 * @typedef {{ country: string, vs_dollar_pct: number }} Row
 * @example
 * { country: 'Japan', vs_dollar_pct: -50.4 }
 */

var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;

/** @type {dbox.ChartConfig} */
var config = {
  size: {
    width: width,
    height: phone ? 460 : 520,
    margin: { top: 16, right: 24, bottom: 48, left: 96 }
  },
  xAxis: { enabled: true, scale: 'linear', minZero: false, text: '% more or less than in the US' },
  yAxis: { enabled: true, scale: 'band', text: '' },
  legendEnabled: false
};

d3.json('data.json', function (error, json) {
  if (error) throw error;
  // d3.json hands back untyped JSON; the rows are what data.json holds.
  var rows = /** @type {Row[]} */ (/** @type {unknown} */ (json));

  // Colour follows the sign: red above the US price, blue below. A scale is
  // allowed here, but only with its domain set, one entry per country.
  var colors = d3
    .scaleOrdinal()
    .domain(rows.map(function (d) { return d.country; }))
    .range(rows.map(function (d) { return d.vs_dollar_pct > 0 ? '#e34948' : '#2a78d6'; }));

  dbox
    .chart(config)
    .bindTo('#chart')
    .data({ raw: rows })
    .layer(dbox.bars)
    .y('country')
    .x('vs_dollar_pct')
    .fill('country')
    .colors(colors)
    .end()
    .draw();
});
