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

// The series, in the order of the legend, and one colour each. All five colours
// are passed even though White is not drawn: the legend names set the colour
// scale, so each series keeps its own colour.
var RACES = ['White', 'Pardo', 'Black', 'Asian', 'Indigenous'];
var COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4'];

// The series that are drawn: every one but White, which the legend shows unticked.
var DRAWN = RACES.filter(function (name) { return name !== 'White'; });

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
  // A checkbox legend draws no rows without a title.
  legendTitle: 'Colour or race',
  // dbox reads events.onClickLegend on every legend click and throws if there is
  // no events object. Nothing in the types handles the click, so this stays empty.
  events: {}
};

d3.json('data.json', function (error, json) {
  if (error) throw error;
  // d3.json hands back untyped JSON; the rows are what data.json holds.
  var rows = /** @type {Row[]} */ (/** @type {unknown} */ (json));

  dbox
    .chart(config)
    .bindTo('#chart')
    .data({ raw: rows })
    // White is listed and unticked; it is left out of stackBy, so it draws nothing.
    .legend(RACES.map(function (name) { return { name: name, active: name !== 'White' }; }))
    .legendType('checkbox')
    .layer(dbox.bars)
    .stackBy(DRAWN)
    .x('area')
    .fill('area')
    .colors(COLORS)
    .end()
    .draw();
});
