// @ts-check
// What the npm section of Getting started shows: no script tags, only imports.
import * as dbox from '@dboxjs/core';

var rows = [
  { year: 1995, km2: 29059 },
  { year: 2004, km2: 27772 },
  { year: 2012, km2: 4571 }
];

dbox
  .chart({
    size: { width: 600, height: 300, margin: { top: 16, right: 24, bottom: 48, left: 56 } },
    xAxis: { enabled: true, scale: 'band', text: 'Year' },
    yAxis: { enabled: true, scale: 'linear', minZero: true, text: 'Area cleared (km²)' },
    legendEnabled: false
  })
  .bindTo('#chart')
  .data({ raw: rows })
  .layer(dbox.bars)
  .x('year')
  .y('km2')
  .end()
  .draw();
