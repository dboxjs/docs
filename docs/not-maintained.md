---
title: Packages not maintained
description: The dbox packages and repos nobody maintains, with what each one is and what was last seen. Check here before you reach for treemap, radar, distro or the old map.
---

# Packages not maintained

These packages are not maintained, and this site has no example of any of them. None is in the types dbox 0.2.2 declares. Don't use them in new code; the [rules for code](./rules-for-code.md) say the same. Each line says what the package is, and what was last seen when this page was written on 2026-11-23: the last commit of its repo in the dboxjs GitHub organisation and what npm holds. Where nobody checked whether it draws, it says so.

- `treemap`: a treemap layer, `@dboxjs/treemap` 0.1.0 on npm, repo last changed 2020-07-20. dbox still exports it as `dbox.treemap`. Core's visual tests show it before and after the 0.2 restyle only: it draws no labels and was not restyled.
- `radar`: a radar layer, `@dboxjs/radar` 0.0.3 on npm, repo last changed 2020-08-24. dbox still exports it as `dbox.radar`. With its documented calls it draws nothing, in 0.1.9 or in 0.2.
- `distro`: a violin chart, `@dboxjs/distro` 0.1.0 on npm, repo last changed 2020-07-20. dbox still exports it as `dbox.distro`. With its documented calls it throws in `d3.axis`, in 0.1.9 and in 0.2.
- `map`: the old map layer, `@dboxjs/map` 0.0.3 on npm, repo last changed 2020-07-20. dbox still exports it as `dbox.map`. The map on this site is the Leaflet layer, `dbox.leaflet`, which is a different package. Core's tests do not draw `dbox.map`, and nobody checked whether it draws.
- `area`: a repo with one commit, from 2017-08-31, and a README that holds only its title. There is no `@dboxjs/area` on npm, and dbox does not export it.
- `stacked-area`: a stacked area layer, `@dboxjs/stacked-area` 0.0.1 on npm, repo last changed 2020-08-24. dbox does not export it. Not checked whether it draws.
- `cli`: a repo with a licence and a README that holds only its title, last changed 2017-08-04. There is no `@dboxjs/cli` on npm.
- `layer-scaffold`: a starting point for a new layer, with a `layer.js` and a `package.json`, repo last changed 2018-10-18. There is no `@dboxjs/layer-scaffold` on npm. Not checked whether it still works.

The maintained packages are core, bars, timeline, heatmap, scatter, spineplot and leaflet; see [Contributing](./contributing.md).
