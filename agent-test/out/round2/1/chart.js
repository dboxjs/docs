var rows = [
  { month: "2021-01-01", rain_mm: 72.3 },
  { month: "2021-02-01", rain_mm: 8.3 },
  { month: "2021-03-01", rain_mm: 9.2 },
  { month: "2021-04-01", rain_mm: 5.1 },
  { month: "2021-05-01", rain_mm: 20.6 },
  { month: "2021-06-01", rain_mm: 43.4 },
  { month: "2021-07-01", rain_mm: 4.3 },
  { month: "2021-08-01", rain_mm: 76.8 },
  { month: "2021-09-01", rain_mm: 41.6 },
  { month: "2021-10-01", rain_mm: 15.4 },
  { month: "2021-11-01", rain_mm: 4.8 },
  { month: "2021-12-01", rain_mm: 0.4 },
  { month: "2022-01-01", rain_mm: 0 },
  { month: "2022-02-01", rain_mm: 4.7 },
  { month: "2022-03-01", rain_mm: 0 },
  { month: "2022-04-01", rain_mm: 28.0 },
  { month: "2022-05-01", rain_mm: 0.2 },
  { month: "2022-06-01", rain_mm: 36.8 },
  { month: "2022-07-01", rain_mm: 123.8 },
  { month: "2022-08-01", rain_mm: 51.9 },
  { month: "2022-09-01", rain_mm: 34.7 },
  { month: "2022-10-01", rain_mm: 7.3 },
  { month: "2022-11-01", rain_mm: 7.3 },
  { month: "2022-12-01", rain_mm: 8.9 },
  { month: "2023-01-01", rain_mm: 0.9 },
  { month: "2023-02-01", rain_mm: 0 },
  { month: "2023-03-01", rain_mm: 0 },
  { month: "2023-04-01", rain_mm: 36.8 },
  { month: "2023-05-01", rain_mm: 22.2 },
  { month: "2023-06-01", rain_mm: 125.7 },
  { month: "2023-07-01", rain_mm: 34.6 },
  { month: "2023-08-01", rain_mm: 158.0 },
  { month: "2023-09-01", rain_mm: 69.5 },
  { month: "2023-10-01", rain_mm: 28.8 },
  { month: "2023-11-01", rain_mm: 28.9 },
  { month: "2023-12-01", rain_mm: 0 },
  { month: "2024-01-01", rain_mm: 0 },
  { month: "2024-02-01", rain_mm: 8.4 },
  { month: "2024-03-01", rain_mm: 3.8 },
  { month: "2024-04-01", rain_mm: 9.1 },
  { month: "2024-05-01", rain_mm: 116.6 },
  { month: "2024-06-01", rain_mm: 187.3 },
  { month: "2024-07-01", rain_mm: 0.3 },
  { month: "2024-08-01", rain_mm: 88.2 },
  { month: "2024-09-01", rain_mm: 5.9 },
  { month: "2024-10-01", rain_mm: 26.0 },
  { month: "2024-11-01", rain_mm: 0.5 },
  { month: "2024-12-01", rain_mm: 0 },
];
var width = Math.max(300, document.getElementById('chart').clientWidth);
var phone = width < 600;
var config = {
  size: { width: width, height: phone ? 320 : 400,
    margin: { top: 16, right: phone ? 24 : 120, bottom: 48, left: 56 } },
  xAxis: { enabled: true, scale: 'time', text: 'Month' },
  yAxis: { enabled: true, scale: 'linear', minZero: true, text: 'Rainfall (mm)' },
  legendEnabled: false
};
dbox
  .chart(config)
  .bindTo('#chart')
  .data({ raw: rows })
  .layer(dbox.timeline)
  .x('month')
  .series(['rain_mm'])
  .colors(['#2a78d6'])
  .labels('last')
  .end()
  .draw();
