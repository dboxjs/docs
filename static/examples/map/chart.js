// @ts-check
/**
 * One row of data.json: a Mexican state, matched to its shape by its INEGI
 * code, and the remittances it received in 2025, in US$ millions.
 * @typedef {{ inegi: number, state: string, abbr: string, usd_m: number }} Row
 * @example
 * { inegi: 14, state: 'Jalisco', abbr: 'JAL', usd_m: 5193 }
 */

var width = Math.max(300, document.getElementById('chart').clientWidth);
// Zoom 5 draws the country about 720 px wide, centred, with the legend over the
// right 125 px, so it needs a frame of about 1000 px; below that, zoom 4.
var big = width >= 1000;
var height = big ? 480 : 360;

// Leaflet draws into an element of its own, which needs a size before it does.
var wrapper = document.createElement('div');
wrapper.id = 'leaflet-wrapper';
wrapper.style.width = width + 'px';
wrapper.style.height = height + 'px';
document.getElementById('chart').appendChild(wrapper);

/** @type {dbox.ChartConfig} */
var config = {
  size: { width: width, height: height, margin: { top: 0, right: 0, bottom: 0, left: 0 } },
  // An element id, without the #.
  bindTo: 'leaflet-wrapper',
  xAxis: { enabled: false },
  yAxis: { enabled: false },
  map: {
    topojson: {
      url: 'mx-states.json',
      center: [23.6, -102.5],
      objects: ['states'],
      zoom: big ? 5 : 4,
      minZoom: 3,
      maxZoom: 10,
      // The value a shape is matched on: its INEGI code.
      parser: function (feature) { return feature.properties.state_code; },
      id: function (feature) { return 'estado-' + feature.id; }
    },
    formatLegend: function (value) { return d3.format(',')(value); }
  }
};

d3.json('data.json', function (error, json) {
  if (error) throw error;
  // d3.json hands back untyped JSON; the rows are what data.json holds.
  var rows = /** @type {Row[]} */ (/** @type {unknown} */ (json));

  dbox
    .chart(config)
    .data({ raw: rows })
    .layer(dbox.leaflet)
    .id('inegi')
    .fill('usd_m')
    .opacity(0.9)
    .colors(['#cfe2fb', '#86b6ef', '#4a93e8', '#2a78d6', '#184f95'])
    .colorLegend('Remittances, US$ millions')
    .end()
    .draw();
});
