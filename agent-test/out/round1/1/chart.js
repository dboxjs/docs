var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;
var config = {
  size: { width: width, height: phone ? 320 : 400,
    margin: { top: 16, right: phone ? 24 : 120, bottom: 48, left: 56 } },
  xAxis: { enabled: true, scale: 'time', text: 'Month' },
  yAxis: { enabled: true, scale: 'linear', text: 'Rainfall (mm)' },
  legendEnabled: false
};
dbox.chart(config).bindTo('#chart').data({ raw: rainfall })
  .layer(dbox.timeline).x('month').series(['rain_mm']).colors(['#2a78d6']).labels('last')
  .end().draw();
