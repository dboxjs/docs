// @ts-check
/**
 * One row of data.json: a country, its region, its GDP per person in 2011
 * international dollars and its life expectancy in years.
 * @typedef {{ country: string, region: string, gdp: number, life: number }} Row
 * @example
 * { country: 'Chile', region: 'South America', gdp: 22741, life: 79.2 }
 */

var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;

// One colour for each region, in the order of the legend.
var REGIONS = ['Africa', 'Asia', 'Europe', 'North America', 'Oceania', 'South America'];
var COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#6250d6'];

/** @type {dbox.ChartConfig} */
var config = {
  size: {
    width: width,
    height: phone ? 320 : 400,
    margin: { top: 16, right: phone ? 24 : 120, bottom: 48, left: 56 }
  },
  xAxis: { enabled: true, scale: 'linear', minZero: true, text: 'GDP per person (2011 international $)' },
  yAxis: { enabled: true, scale: 'linear', minZero: false, text: 'Life expectancy (years)' },
  legendEnabled: true,
  legendTitle: 'Region'
};

d3.json('data.json', function (error, json) {
  if (error) throw error;
  // d3.json hands back untyped JSON; the rows are what data.json holds.
  var rows = /** @type {Row[]} */ (/** @type {unknown} */ (json));

  dbox
    .chart(config)
    .bindTo('#chart')
    .data({ raw: rows })
    .legend(REGIONS.map(function (name) { return { name: name, active: true }; }))
    .layer(dbox.scatter)
    .x('gdp')
    .y('life')
    .fill('region')
    .figure()
    .colors(COLORS)
    .end()
    .draw();
});
