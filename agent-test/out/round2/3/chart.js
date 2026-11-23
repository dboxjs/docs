var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;
var REGIONS = ['East Asia & Pacific','Europe & Central Asia','Latin America & Caribbean','Middle East & North Africa','North America','South Asia','Sub-Saharan Africa'];
var COLORS = ['#2a78d6','#eb6834','#1baf7a','#eda100','#e87ba4','#6250d6','#8a8a8a'];
var present = REGIONS.filter(function (r) { return ROWS.some(function (d) { return d.region === r; }); });
var config = {
  size: { width: width, height: phone ? 320 : 420, margin: { top: 16, right: phone ? 24 : 200, bottom: 48, left: 56 } },
  xAxis: { enabled: true, scale: 'linear', minZero: true, text: 'Fertility rate (births per woman)' },
  yAxis: { enabled: true, scale: 'linear', minZero: true, text: 'Urban population (%)' },
  legendEnabled: true,
  legendTitle: 'Region'
};
dbox.chart(config).bindTo('#chart').data({ raw: ROWS })
  .legend(present.map(function (n) { return { name: n, active: true }; }))
  .layer(dbox.scatter).x('fertility').y('urban_pct').fill('region').figure()
  .colors(COLORS).end().draw();
