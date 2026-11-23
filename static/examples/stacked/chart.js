// @ts-check
/**
 * One row of data.json: a region of Brazil, its people by colour or race in
 * millions, and the total. The file is wide, one row per region and one column
 * per race, which is the shape stackBy and groupBy take.
 * @typedef {{ area: string, total: number, White: number, Pardo: number, Black: number, Asian: number, Indigenous: number }} Row
 * @example
 * { area: 'South', total: 29.94, White: 21.73, Black: 1.51, Asian: 0.12, Pardo: 6.5, Indigenous: 0.08 }
 */

var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;

// The series, in the order of the legend and the colours.
var RACES = ['White', 'Pardo', 'Black', 'Asian', 'Indigenous'];
var COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4'];

/** @type {dbox.ChartConfig} */
var config = {
  size: {
    width: width,
    height: phone ? 320 : 400,
    // The legend sits to the right of the plot: leave room for it on a wide chart.
    margin: { top: 16, right: phone ? 24 : 120, bottom: 48, left: 56 }
  },
  xAxis: { enabled: true, scale: 'band', text: 'Region' },
  yAxis: { enabled: true, scale: 'linear', minZero: true, text: 'People (millions)' },
  legendEnabled: true,
  legendTitle: 'Colour or race'
};

d3.json('data.json', function (error, json) {
  if (error) throw error;
  // d3.json hands back untyped JSON; the rows are what data.json holds.
  var rows = /** @type {Row[]} */ (/** @type {unknown} */ (json));

  var chart = dbox
    .chart(config)
    .bindTo('#chart')
    .data({ raw: rows })
    .legend(RACES.map(function (name) { return { name: name, active: true }; }));
  chart.legendType('checkbox');

  chart
    .layer(dbox.bars)
    .stackBy(RACES)
    .x('area')
    .fill('area')
    .colors(COLORS)
    .end()
    .draw();
});
