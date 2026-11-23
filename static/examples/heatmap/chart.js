// @ts-check
/**
 * One row of data.json: one year of the global temperature record, placed by
 * its decade and its year within the decade.
 * @typedef {{ decade: string, yr: string, anomaly: number }} Row
 * @example
 * { decade: '1850s', yr: '+0', anomaly: -0.426 }
 */

var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;

/** @type {dbox.ChartConfig} */
var config = {
  size: {
    width: width,
    height: phone ? 260 : 300,
    margin: { top: 4, right: 0, bottom: 30, left: 34 }
  },
  xAxis: { enabled: false },
  yAxis: { enabled: false },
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
    .layer(dbox.heatmap)
    .x('decade')
    .y('yr')
    .fill('anomaly')
    .colorLegend('°C vs 1961–1990')
    .sortBy({ x: 'asc', y: 'desc' })
    .colors(['#184f95', '#86b6ef', '#f0efec', '#f29b8f', '#b3261e'])
    .colorScale('diverging', { midpoint: 0 })
    .end()
    .draw();
});
