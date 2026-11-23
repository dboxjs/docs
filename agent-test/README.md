# Agent test (Task B14)

Fresh agents are given a CSV and the docs' `llms.txt`, and write a dbox page. `tests/agent.spec.js` opens each page and checks that it draws. It runs only with `AGENT_TEST=1`:

```sh
npm run build                                   # or: SITE_URL=http://127.0.0.1:3210 npm run build, for a preview agents can follow
npm run serve -- --port 3210 --host 127.0.0.1   # the preview the agents read
AGENT_TEST=1 AGENT_ROUND=round1 npx playwright test tests/agent.spec.js --project=desktop --workers=2
```

Each agent writes `agent-test/out/<round>/<n>/index.html` (plus the files it loads, with a copy of its CSV beside it): n = 1 `rainfall.csv` as a timeline, 2 `prices.csv` as bars, 3 `countries.csv` as a scatter. The test serves each directory on its own port (3240, 3241, 3242), opens `index.html` through `routeCdn` and expects no page errors, no request outside the pinned jsDelivr URLs and the page's own server, and marks of the chart type at least the CSV's data rows: `svg rect.bar` for bars, `svg circle[class^="scatter-"]` for a scatter, and for a timeline the larger of `svg circle.dot` and the points in the longest `svg path` (dbox draws a dot per point; a page that turns dots off still draws its line).

Without `AGENT_TEST=1` the tests skip with a reason; with it and an empty `out/`, they fail naming the missing `index.html`.

## The CSVs

All three come from public data, none from the examples' data (`static/examples/*/data.*`). Retrieved 2026-11-23.

### rainfall.csv (48 rows, 2021-01 to 2024-12)

- Source: Open-Meteo Historical Weather API (ERA5 reanalysis), https://archive-api.open-meteo.com/v1/archive, `daily=precipitation_sum`, latitude -33.45, longitude -70.67 (Santiago, Chile), timezone America/Santiago.
- Licence: CC BY 4.0 (Open-Meteo's data licence; the underlying reanalysis is Copernicus ERA5).
- Steps: daily precipitation (mm) for 2021-01-01 to 2024-12-31, null days counted as 0, summed per calendar month; the month is written as its first day (`2021-01-01`), columns `month,rain_mm`, rain rounded to 0.1 mm.

### prices.csv (26 rows)

- Source: World Bank, World Development Indicators, FP.CPI.TOTL.ZG (inflation, consumer prices, annual %), https://api.worldbank.org/v2/country/all/indicator/FP.CPI.TOTL.ZG?format=json&date=2022 (API data last updated 2026-11-11).
- Licence: CC BY 4.0 (World Bank Open Data).
- Steps: year 2022; kept 26 countries (the G20 members plus Chile, Colombia, Peru, Poland, Spain, Egypt, Nigeria; the EU and the African Union are not countries here), all of which have a value; names as the World Bank gives them (`Turkiye`); sorted by inflation, highest first; columns `country,inflation_pct`, rounded to 0.1.

### countries.csv (94 rows)

- Source: World Bank, World Development Indicators, 2022 values of SP.DYN.TFRT.IN (fertility rate, births per woman), SP.URB.TOTL.IN.ZS (urban population, % of total) and SP.POP.TOTL (population), with each country's region from https://api.worldbank.org/v2/country (API data last updated 2026-11-11).
- Licence: CC BY 4.0 (World Bank Open Data).
- Steps: joined by country code; dropped the aggregates (rows with no region, such as "World"); kept countries with a value for all three indicators and a 2022 population of at least 10 million (to keep it under 200 rows; it was 217 without the filter); population is used only for that filter and is not a column; the region "Middle East, North Africa, Afghanistan & Pakistan" is shortened to "Middle East & North Africa"; sorted by name; columns `country,region,fertility,urban_pct`. Names with a comma (`"Korea, Rep."`) are quoted, as the World Bank writes them.
- The gallery scatter example plots GDP per capita against life expectancy; this one uses different measures on purpose.

## Step 1: CI goes red when it should

Each break was made on `static/examples/columns/` or `docs/charts/columns.mdx`, the check run, then the file restored with `git checkout -- <file>` and `git status` confirmed clean. 2026-11-23.

| Break | Check | Red output (first error) |
|---|---|---|
| `columns/chart.js`: the `.fill('year')` call replaced by `.stackBy(5)` (a number where the type says `string[]`) | `npm run typecheck` | `static/examples/columns/chart.js(31,12): error TS2345: Argument of type 'number' is not assignable to parameter of type 'string[]'.` |
| `columns/chart.js`: `.y('km2')` changed to `.y('km')` (rebuilt first, since the tests serve `build/`) | `npx playwright test tests/examples.spec.js -g "columns draws"` | `columns draws with no errors` red: `expect(errors).toEqual([])`, first of 117 errors `Error: <rect> attribute y: Expected length, "NaN".` |
| `columns.mdx`: one character of the code block's colour changed by hand (`#2a78d6` to `#2a78d7`) | `npm run check:examples` | `stale: docs/charts/columns.mdx: columns/chart.js`, then `Run npm run sync-examples to update them.` |
| `columns/index.html`: `d3@4.13.0` changed to `d3@4.12.0` | `npx playwright test tests/pins.spec.js` | `every global is the version the repo tests` red: `static/examples/columns/index.html d3`, `Expected: "4.13.0"`, `Received: "4.12.0"` |

After the four restores the full suite was run once, green (below, in the report).

## SITE_URL: a preview agents can follow

`llms.txt` and the `.md` twins link to absolute URLs under `https://dboxjs.github.io/docs/`, which is not live yet. Build with `SITE_URL=http://127.0.0.1:3210` and they link to the local preview instead (`docusaurus.config.js` reads it for `url`; `scripts/llms-twins.js` takes its links from the config). Unset, nothing changes, and `tests/agents.spec.js` still pins the published URL. `npm run check:site-url` builds with the override, checks `llms.txt`, `getting-started.md` and `charts/columns.md`, then rebuilds with the default.

## Round 1

(The controller fills this in: date, quota check, the three agents' prompts, each page's result, what failed and which docs page was fixed.)

## Round 2

(Same, with three new agents, after any docs fix.)
