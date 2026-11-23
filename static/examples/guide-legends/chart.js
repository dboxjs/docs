// @ts-check
/**
 * One row of data.json: a region of Brazil, its people by colour or race in
 * millions, and the total. The file is wide, one row per region and one column
 * per race, which is the shape stackBy takes.
 * @typedef {{ area: string, total: number, White: number, Pardo: number, Black: number, Asian: number, Indigenous: number }} Row
 * @example
 * { area: 'South', total: 29.94, White: 21.73, Black: 1.51, Asian: 0.12, Pardo: 6.5, Indigenous: 0.08 }
 */

var width = Math.max(300, document.getElementById('chart').clientWidth);

// The series, in the order of the legend. Each keeps its colour whether or not it is shown.
var RACES = ['White', 'Pardo', 'Black', 'Asian', 'Indigenous'];
var COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4'];

// Which series are drawn. The legend shows this; dbox does not change it.
var shown = { White: true, Pardo: true, Black: true, Asian: true, Indigenous: true };

/** @type {dbox.ChartConfig} */
var config = {
  size: {
    width: width,
    height: 360,
    // The checkbox legend stays at the right of the plot, however narrow the chart.
    // It starts 10 px inside the margin and has a 160 px click area, so 170 px
    // holds the boxes, the longest label (Indigenous) and that area.
    margin: { top: 16, right: 170, bottom: 48, left: 56 }
  },
  xAxis: { enabled: true, scale: 'band', text: 'Region' },
  yAxis: { enabled: true, scale: 'linear', minZero: true, text: 'People (millions)' },
  legendEnabled: true,
  legendTitle: 'Colour or race'
};

/** @type {Row[]} */
var rows = [];

function draw() {
  var names = RACES.filter(function (name) { return shown[name]; });
  var chart = dbox.chart(config).bindTo('#chart').data({ raw: rows });

  chart
    .legend(RACES.map(function (name) { return { name: name, active: shown[name] }; }))
    .legendType('checkbox')
    .layer(dbox.bars)
    .stackBy(names)
    .x('area')
    .fill('area')
    // The colours of the shown series only, in the same order, so each keeps its own.
    .colors(names.map(function (name) { return COLORS[RACES.indexOf(name)]; }))
    .end()
    .draw();

  // dbox draws the boxes and their ticks but does not filter: a click changes
  // nothing on its own. Listen to the rows, flip the series, draw again.
  d3.selectAll('#chart .legend-checkbox').on('click', function (d) {
    var name = /** @type {{ name: string }} */ (d).name;
    // Keep one series: a stack of none has nothing to draw.
    if (shown[name] && names.length === 1) return;
    shown[name] = !shown[name];
    chart.destroy();
    draw();
  });
}

d3.json('data.json', function (error, json) {
  if (error) throw error;
  // d3.json hands back untyped JSON; the rows are what data.json holds.
  rows = /** @type {Row[]} */ (/** @type {unknown} */ (json));
  draw();
});
