// @ts-check
/**
 * One row of data.json: the first day of a US Congress and the median age of
 * its two chambers, in years.
 * @typedef {{ date: string, Senate: number, House: number }} Row
 * @example
 * { date: '1919-01-03', Senate: 56.8, House: 49.7 }
 */

var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;

/** @type {dbox.ChartConfig} */
var config = {
  size: {
    width: width,
    height: phone ? 320 : 400,
    margin: { top: 16, right: phone ? 24 : 120, bottom: 48, left: 56 }
  },
  xAxis: { enabled: true, scale: 'time', text: 'First day of the Congress' },
  yAxis: { enabled: true, scale: 'linear', minZero: false, text: 'Median age (years)' },
  legendEnabled: false
};

d3.json('data.json', function (error, json) {
  if (error) throw error;
  // d3.json hands back untyped JSON; the rows are what data.json holds.
  var rows = /** @type {Row[]} */ (/** @type {unknown} */ (json));

  dbox
    .chart(config)
    .bindTo('#chart')
    .data({ raw: rows })
    .layer(dbox.timeline)
    .x('date')
    .series(['Senate', 'House'])
    .colors(['#2a78d6', '#eb6834'])
    .labels('last')
    .end()
    .draw();
});
