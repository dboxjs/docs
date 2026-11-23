var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;

var config = {
  size: {
    width: width,
    height: 26 * 22 + 64,
    margin: { top: 16, right: 24, bottom: 48, left: phone ? 120 : 150 }
  },
  xAxis: { enabled: true, scale: 'linear', minZero: true, text: 'Inflation (%)' },
  yAxis: { enabled: true, scale: 'band', text: '' },
  legendEnabled: false
};

d3.csv('prices.csv', function (error, rows) {
  if (error) throw error;
  rows.forEach(function (d) { d.inflation_pct = +d.inflation_pct; });
  // The first row is drawn at the bottom, so sort ascending to put the highest on top.
  rows.sort(function (a, b) { return a.inflation_pct - b.inflation_pct; });

  dbox
    .chart(config)
    .bindTo('#chart')
    .data({ raw: rows })
    .layer(dbox.bars)
    .y('country')
    .x('inflation_pct')
    .fill('country')
    .colors(['#2a78d6'])
    .end()
    .draw();
});
