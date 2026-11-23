var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;
var REGIONS = ['East Asia & Pacific', 'Europe & Central Asia', 'Latin America & Caribbean', 'Middle East & North Africa', 'North America', 'South Asia', 'Sub-Saharan Africa'];
var COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#6250d6', '#8a6d3b'];
var config = {
  size: { width: width, height: phone ? 320 : 420, margin: { top: 16, right: phone ? 24 : 180, bottom: 48, left: 56 } },
  xAxis: { enabled: true, scale: 'linear', minZero: true, text: 'Urban population (%)' },
  yAxis: { enabled: true, scale: 'linear', minZero: true, text: 'Fertility (births per woman)' },
  legendEnabled: true,
  legendTitle: 'Region'
};
dbox
  .chart(config)
  .bindTo('#chart')
  .data({ raw: ROWS })
  .legend(REGIONS.map(function (n) { return { name: n, active: true }; }))
  .layer(dbox.scatter)
  .x('urban_pct')
  .y('fertility')
  .fill('region')
  .figure()
  .colors(COLORS)
  .end()
  .draw();
