var rows = [{"country": "China", "inflation_pct": 2.0}, {"country": "Saudi Arabia", "inflation_pct": 2.5}, {"country": "Japan", "inflation_pct": 2.5}, {"country": "Indonesia", "inflation_pct": 4.2}, {"country": "Korea, Rep.", "inflation_pct": 5.1}, {"country": "France", "inflation_pct": 5.2}, {"country": "Australia", "inflation_pct": 6.6}, {"country": "India", "inflation_pct": 6.7}, {"country": "Canada", "inflation_pct": 6.8}, {"country": "Germany", "inflation_pct": 6.9}, {"country": "South Africa", "inflation_pct": 7.0}, {"country": "United Kingdom", "inflation_pct": 7.9}, {"country": "Mexico", "inflation_pct": 7.9}, {"country": "United States", "inflation_pct": 8.0}, {"country": "Italy", "inflation_pct": 8.2}, {"country": "Peru", "inflation_pct": 8.3}, {"country": "Spain", "inflation_pct": 8.4}, {"country": "Brazil", "inflation_pct": 9.3}, {"country": "Colombia", "inflation_pct": 10.2}, {"country": "Chile", "inflation_pct": 11.6}, {"country": "Russian Federation", "inflation_pct": 13.7}, {"country": "Egypt, Arab Rep.", "inflation_pct": 13.9}, {"country": "Poland", "inflation_pct": 14.4}, {"country": "Nigeria", "inflation_pct": 18.8}, {"country": "Turkiye", "inflation_pct": 72.3}, {"country": "Argentina", "inflation_pct": 72.4}];
var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;
var config = {
  size: { width: width, height: phone ? 700 : 760, margin: { top: 16, right: 24, bottom: 48, left: 130 } },
  xAxis: { enabled: true, scale: 'linear', minZero: false, text: 'Inflation (%)' },
  yAxis: { enabled: true, scale: 'band', text: '' },
  legendEnabled: false
};
var colors = d3.scaleOrdinal()
  .domain(rows.map(function (d) { return d.country; }))
  .range(rows.map(function () { return '#2a78d6'; }));
dbox.chart(config).bindTo('#chart').data({ raw: rows })
  .layer(dbox.bars).y('country').x('inflation_pct').fill('country').colors(colors)
  .end().draw();
