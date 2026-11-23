# dbox docs site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dbox 0.2.2 ships TypeScript declarations that core's tests hold to the code. A Docusaurus site in this repo teaches dbox to people and agents from checked examples.

**Architecture:** There are two parts.
- **Part A, in core:** core gets `index.d.ts`. A `tsc --checkJs` step runs over the gallery cases and over new API cases, so the types match real use, and a gate test proves every declared method exists at runtime.
- **Part B, in this repo:** a Docusaurus 3.10.2 site with `future.v4`.
  - Every example is a standalone page in `static/examples/<name>/`, pinned to exact versions on jsDelivr.
  - Each example is type-checked against the pinned dbox types and opened in Playwright, which checks marks, page errors and a screenshot.
  - Doc pages show each example in an iframe. A sync script copies its code into the markdown, and a check fails CI if the copy drifts. This puts the code in `llms-full.txt` and the raw `.md` pages, where agents read it.

**Tech Stack:**
- **Docs:**
  - Docusaurus 3.10.2 with `@docusaurus/faster`;
  - docusaurus-plugin-llms 0.6.2;
  - @easyops-cn/docusaurus-search-local 0.55.3;
  - docusaurus-plugin-typedoc with typedoc-plugin-markdown and typedoc.
- **Types and tests:**
  - TypeScript 5.9.3;
  - @types/d3 4.13.x in the docs repo only;
  - @playwright/test 1.63.0;
  - esbuild, for the bundler check.
- **Infrastructure:**
  - GitHub Actions and GitHub Pages;
  - Renovate.

**Spec:** `specs/2026-11-22-dbox-docs-site-design.md` (in this repo, approved 2026-11-22).

## Global Constraints

**Versions and libraries**
- Docusaurus `3.10.2` exactly, with `future: { v4: true }` from the first commit. Node 20 or later; CI uses Node 22.
- dbox 0.2 is a UMD bundle on d3 v4. Every example loads these globals before dbox, in this order: `d3` (4.13.0), `_` (lodash), `topojson`, d3-tip, `L` (Leaflet).
- The site teaches dbox 0.2.1 or later, never 0.2.0 or 0.1.9 code. Examples pin `@dboxjs/core` 0.2.2, the release with the types.
- **The globals' versions:**
  - each is pinned to the exact version core's lockfile resolves: d3 `4.13.0`, topojson `2.2.0`, d3-tip `0.9.1`, leaflet `1.3.1`;
  - lodash is the exception, at `4.17.21`, the last 4.x with the security fixes.
- jsDelivr is the CDN, for example `https://cdn.jsdelivr.net/npm/d3@4.13.0/build/d3.min.js`.

**Site**
- The URL is `https://dboxjs.github.io/docs/`, with `url: 'https://dboxjs.github.io'` and `baseUrl: '/docs/'`.
- English only. No versioned docs, no blog, no landing page. The site runs in docs-only mode, with `routeBasePath: '/'`.
- **Not maintained:** never present these as working:
  - treemap, radar and distro;
  - the old `map`, area and stacked-area;
  - cli and layer-scaffold.
- **Theme variables:**
  - `--dbox-text`, `--dbox-text-secondary`, `--dbox-text-muted`;
  - `--dbox-axis`, `--dbox-grid`, `--dbox-surface`;
  - `--dbox-tooltip-bg`, `--dbox-tooltip-text`, `--dbox-tooltip-border`.
- **Categorical order, from core's `cases.js`:** `#2a78d6`, `#eb6834`, `#1baf7a`, `#eda100`, `#e87ba4`, `#6250d6`. Red/blue for polarity is `#e34948` / `#2a78d6`.
- **Data sources,** kept with every example built on them: INPE PRODES, HadCRUT5, IBGE census 2022, The Economist's Big Mac index, FiveThirtyEight, OWID and Banxico.

**Types: what may be declared**
- A method or option goes in the types only when both hold:
  - it exists in the code;
  - a gallery case, an API case, a docs example or a test exercises it.
- Leave out:
  - internals: `init`, `scales`, `setScales`, `loadData`, `initLayers`, `drawSVG`, `drawLayers`, `drawLegend`, `drawGrid`, `drawAxes`, `updateAxis`, `mapData`, `getDomains`, `config`, `size`, `grid`, `axes`, `getLayer`, `dispatch`, a layer's `data`/`draw`/`drawLabels`, and anything starting with `_`;
  - the deprecated top-level `decimals`, `formatPreffix` and `formatSuffix`.
- **No changes to dbox's behavior in Part A.** If a behavior a guide needs doesn't work, leave it out of the types and add it to the issue draft.

**Needs Alecs's OK at the time**
- Pushing, merging, tagging, opening PRs, publishing to npm.
- Changing repo or org settings: Pages, Renovate app, archiving.
- Filing issues.
- Nothing goes to WordPress.org.

**Don't touch**
- Core's main checkout `~/code/dboxjs/core`: master, with 3 uncommitted release files.
- The chart repos at their `v0.2.0` HEAD.
- The server on port 8766 (pid 24013). Core tests in this plan run with `DBOX_TEST_PORT=8768`.

**Shell and commits**
- A Bash hook rejects a lone quote mark anywhere in a command. Commit with `git commit -F <file>`, from a message file in the scratchpad.
- Commit messages are Conventional Commits and end with the two trailer lines:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_012vWnwtr2a95J66sbUFg4Ze
  ```

## Review Focus

These failure modes are not in the spec's success list. Each line names the input, what a reader would expect, and which task's test pins it.

1. **CSV numbers arrive as strings.** `d3.csv` and `data({ csv })` give strings. Expected: bars and axes size by number, not text order. Task A3, `csvBars`: the tallest bar is 1995 (29059 km²).
2. **Scripts in the wrong order, or one missing.** For example, dbox before d3-tip, or d3-tip left out. Expected: every page the site shows loads all five globals, in order, before dbox. Task B2, the pins test checks order and presence in every example.
3. **d3 v5+ code against d3 v4.** For example, `d3.csv(url).then(...)`, which fails silently at runtime. Expected: an example written that way fails CI. Task B2: `types/misuse.js` holds it as an `@ts-expect-error` under @types/d3 4.
4. **Base URL.** Iframes, "open on its own" links and expected-image links break under `/docs/`, or under a later custom domain. Expected: every one resolves in the built site. Task B3: the site test requests each one and expects 200.
5. **The site's dark toggle doesn't reach the iframe.** A light chart then sits inside a dark site. Expected: the example follows the site's colour mode. Task B12: in dark mode, the iframe body's computed background is dark.

---

## Part A: dbox 0.2.2 types, in core

Work happens in `~/code/dboxjs/wt-0.2.2/core`, on branch `feat/0.2.2-types`, made from `fix/0.2.1-loading`. Run core's tests as `DBOX_TEST_PORT=8768 npx playwright test …`.

### Task A1: Declarations and the type check

**Files:**
- Create:
  - `~/code/dboxjs/release/worktree-0.2.2.sh`;
  - `index.d.ts`;
  - `test/tsconfig.json`;
  - `test/visual/globals.d.ts`;
  - `test/types/misuse.js`.
- Modify:
  - `test/visual/cases.js`: add `// @ts-check` as line 1, and put `// @ts-expect-error not maintained, so not typed` above the `c.layer(dbox.treemap)`, `c.layer(dbox.distro)` and `c.layer(dbox.radar)` lines;
  - `package.json`;
  - `package-lock.json`, with `npm install --package-lock-only`;
  - `test/visual/packaging.spec.js`.

**Interfaces:**
- **Produces:** the `dbox` UMD global and module types. Every later task uses these names:

```ts
export as namespace dbox;
export type Row = Record<string, any>;
export interface Margin { top: number; right: number; bottom: number; left: number }
export interface Size { width: number; height: number; margin: Margin }
export interface AxisConfig { enabled: boolean; scale?: 'band' | 'linear' | 'time'; text?: string; minZero?: boolean }
export interface TopojsonConfig { url: string; center: [number, number]; objects: string[]; zoom: number; minZoom?: number; maxZoom?: number;
  parser: (feature: any) => string | number; id: (feature: any) => string }
export interface MapConfig { topojson: TopojsonConfig; formatLegend?: (value: number) => string }
export interface ChartConfig { size: Size; xAxis?: AxisConfig; yAxis?: AxisConfig; legendEnabled?: boolean; legendTitle?: string;
  bindTo?: string; map?: MapConfig; events?: { load?: (chart: Chart) => void } }
export interface RawData { raw: Row[] }
export type ChartData = RawData;
export interface LegendItem { name: string; active: boolean }
export interface ColorScale { (key: string): string; domain(): string[]; range(): string[] }
export type Colors = string[] | ColorScale;
export interface LayerFactory<L> { readonly __layer?: L }   // opaque: a layer is only ever passed to chart.layer()
export interface Layer { end(): Chart }
export interface Chart { bindTo(selector: string): Chart; data(data: ChartData): Chart; legend(items: LegendItem[]): Chart;
  legendType(type: 'checkbox'): Chart; layer<L>(factory: LayerFactory<L>): L & Layer; draw(): Chart }
export interface Bars { x(column: string): this; y(column: string): this; fill(column: string): this; colors(colors: Colors): this;
  stackBy(columns: string[]): this; groupBy(columns: string[]): this }
export interface Timeline { x(column: string): this; series(names: string[]): this; colors(colors: Colors): this; labels(mode: 'last' | 'all'): this }
export interface Heatmap { x(column: string): this; y(column: string): this; fill(column: string): this; colors(colors: string[]): this;
  colorLegend(title: string): this; sortBy(order: { x?: 'asc' | 'desc'; y?: 'asc' | 'desc' }): this;
  colorScale(type: 'diverging', options: { midpoint: number }): this; labels(on: boolean): this }
export interface Scatter { x(column: string): this; y(column: string): this; fill(column: string): this; figure(): this; colors(colors: Colors): this }
export interface Spineplot { stackBy(columns: string[]): this; fill(column: string): this; value(column: string): this;
  category(column: string): this; colors(colors: Colors): this }
export interface Leaflet { id(column: string): this; fill(column: string): this; opacity(value: number): this; colors(colors: string[]): this;
  colorLegend(title: string): this }
export function chart(config: ChartConfig): Chart;
export const bars: LayerFactory<Bars>;  // likewise timeline, heatmap, scatter, spineplot, leaflet
```

Give each member a one-line `/** … */` comment. Take it from the method's JSDoc in the code where one exists; TypeDoc renders these in Task B9. `radar`, `distro`, `treemap` and `map` exist at runtime and are not declared.

- [ ] **Step 1: Make the worktree**

Write `~/code/dboxjs/release/worktree-0.2.2.sh` and run it. It does what the 0.2.1 setup did, which lived in a scratchpad and is gone:
- runs `git -C ~/code/dboxjs/core worktree add -b feat/0.2.2-types ~/code/dboxjs/wt-0.2.2/core fix/0.2.1-loading`;
- gives the worktree a `node_modules` made of symlinks to each entry of `~/code/dboxjs/core/node_modules`, except `@dboxjs` and `.bin`;
- makes `@dboxjs/{bars,heatmap,scatter,spineplot,timeline}` symlinks to `~/code/dboxjs/<repo>`;
- makes `@dboxjs/leaflet` a symlink to `~/code/dboxjs/wt-0.2.1/leaflet`;
- makes `@dboxjs/{distro,map,radar,treemap}` symlinks to core's installed copies;
- makes `.bin` a real directory of symlinks to core's `.bin` entries;
- runs `npm install --prefix ~/code/dboxjs/wt-0.2.2/tools typescript@5.9.3`, then symlinks `typescript` into the overlay and `tsc` into `.bin`.

Expected: `git -C ~/code/dboxjs/wt-0.2.2/core log --oneline -1` shows `178371d`, and `node_modules/.bin/tsc -v` prints `Version 5.9.3`.

- [ ] **Step 2: Write the misuse file, then watch the type check fail**

`test/types/misuse.js` is a `// @ts-check` IIFE. Put `// @ts-expect-error` above each of these lines:

```js
var size = { width: 600, height: 400, margin: { top: 0, right: 0, bottom: 0, left: 0 } };
var c = dbox.chart({ size: size });
// @ts-expect-error  a method no layer has
c.layer(dbox.bars).nope('x');
// @ts-expect-error  radar is not maintained, so not typed
c.layer(dbox.radar);
// @ts-expect-error  columns are named by string
c.layer(dbox.bars).x(5);
// @ts-expect-error  an axis scale the types don't declare
dbox.chart({ size: size, xAxis: { enabled: true, scale: 'log' } });
// @ts-expect-error  the deprecated top-level format keys
dbox.chart({ size: size, decimals: 1 });
// @ts-expect-error  timeline label modes are last and all
c.layer(dbox.timeline).labels('some');
```

Every line must fail for the reason its comment gives and no other, so no undefined names.

If TypeScript reports one of these directives as unused, the check doesn't catch that mistake in a `.js` file. That can happen for the excess `decimals` key, because object literals in JS can be open-ended. In that case:
- move the line to `test/types/misuse.ts`, and add that file to `files`;
- write the finding into Task A4's issue draft. The docs examples then annotate their config objects with `/** @type {dbox.ChartConfig} */` (Task B3).

`test/tsconfig.json`:
- `compilerOptions`: `{ allowJs: true, checkJs: true, noEmit: true, target: 'es2017', lib: ['dom', 'es2017'], types: [], strict: false }`;
- `files`: `../index.d.ts`, `visual/globals.d.ts`, `visual/cases.js`, `types/misuse.js`.

`globals.d.ts`:
- declares `var d3: any`;
- extends `interface Window` with `dbox: typeof dbox`, `FIXTURES: any`, `GALLERY: any`, `__drawn: boolean`, `__errors: string[]`, `__redraw: () => void`, `GALLERY_CASES: string[]`.

In `package.json`, add scripts `"typecheck": "tsc -p test/tsconfig.json"` and `"test": "npm run typecheck && playwright test"`.

Run: `npm run typecheck` with `index.d.ts` still absent.
Expected: FAIL. `../index.d.ts` is not found, and `dbox` is unknown.

- [ ] **Step 3: Write `index.d.ts` as in Interfaces, then run the check**

Run: `npm run typecheck`
Expected: PASS, with 0 errors. That means:
- `cases.js` matches the types;
- every `@ts-expect-error` in `misuse.js` is still needed, so none is reported as unused.

- [ ] **Step 4: Write the packaging test that the package ships the types**

Add a test named `the package ships its declarations` to `packaging.spec.js`. It runs `npm pack --dry-run --json` from Node with `child_process.execSync` and asserts:
- the listed files include `index.d.ts`;
- `require('../../package.json').types === 'index.d.ts'`.

Run: `DBOX_TEST_PORT=8768 npx playwright test test/visual/packaging.spec.js --project=desktop`
Expected: FAIL, because `index.d.ts` is not in `files`.

- [ ] **Step 5: Ship the declarations, then run the full suite**

Add `"types": "index.d.ts"` to `package.json`, and add `index.d.ts` to `files`. Add `typescript` `5.9.3` to devDependencies, then run `npm install --package-lock-only --ignore-scripts`.

Run: `DBOX_TEST_PORT=8768 npm test`
Expected: the type check passes, then Playwright reports 100 passed: the 98 from 0.2.1 plus the new test on both projects.

- [ ] **Step 6: Commit**

`git add index.d.ts test/tsconfig.json test/visual/globals.d.ts test/types/misuse.js test/visual/cases.js test/visual/packaging.spec.js package.json package-lock.json`. The message: `feat(types): declare the public API, checked against the gallery`.

### Task A2: Gate test, every declared method exists at runtime

**Files:**
- Create: `test/visual/types.spec.js`.

**Interfaces:**
- **Consumes:** `index.d.ts` from A1. Interfaces `Chart`, `Layer`, `Bars`, `Timeline`, `Heatmap`, `Scatter`, `Spineplot`, `Leaflet`; exported `chart` and the six factories.
- **Produces:** `test-results/undeclared.json`, which Task A4 reads. It maps each interface name to the runtime methods that are not declared and not internal.

- [ ] **Step 1: Write the test**

`declared methods exist on dbox, the chart and every layer`:
- **Reading the declarations, in Node:** `typescript.createSourceFile` reads `index.d.ts`. Collect the `MethodSignature` names of each interface above, and the exported `function`/`const` names.
- **Checking them, in the browser:** on `/test/visual/plain.html`, evaluate:
  - `typeof dbox[name] === 'function'` for each export;
  - each Chart method on `dbox.chart({ size: … })`;
  - for each layer interface, its methods plus `Layer`'s, on `dbox.chart(cfg).layer(dbox.<factory>)`. The factory is the interface name lowercased.
- **Assert:** `expect(missing).toEqual([])`, where `missing` is a list of `Interface.method` strings.
- **Write the list:** after asserting, write `test-results/undeclared.json`. Per interface, it lists the runtime function-valued own properties that are not declared and not internal (the Global Constraints list).

- [ ] **Step 2: Watch it fail on a declaration that doesn't exist**

Temporarily add `label(on: boolean): this;` to `Bars` in `index.d.ts`.

Run: `DBOX_TEST_PORT=8768 npx playwright test test/visual/types.spec.js --project=desktop`
Expected: FAIL, with `missing` equal to `['Bars.label']`.

- [ ] **Step 3: Remove the temporary line, then run again**

Expected: PASS. `test-results/undeclared.json` lists, for example, `Bars.maxThickness`, `Scatter.regression` and `Spineplot.orientation`.

- [ ] **Step 4: Commit**

`test(types): every declared method exists at runtime`

### Task A3: API cases for what the guides need

**Files:**
- Create:
  - `test/visual/api.html`: `plain.html`'s script tags, then `api-cases.js`;
  - `test/visual/api-cases.js`;
  - `test/visual/api.spec.js`;
  - `test/visual/fixtures/prodes.csv`: the `r01` rows from `fixtures.js`, as `year,km2` CSV with 38 rows.
- Modify:
  - `index.d.ts`;
  - `test/tsconfig.json`: add `visual/api-cases.js`;
  - `test/visual/globals.d.ts`: add `API_CASES: Record<string, () => void>` to `Window`.

**Interfaces:**
- **Produces:** at most these additions to `index.d.ts`, each only if its runtime test passes unchanged:
  - `Chart.destroy(): void`;
  - `Bars.tip(html: (row: Row) => string): this`;
  - `CsvData { csv: string }`, with `ChartData = RawData | CsvData`;
  - `AxisConfig.decimals?: number`, `formatPreffix?: string`, `formatSuffix?: string`.

  Each one is written up in `test-results/api-verdicts.json` as kept or dropped. Task A4 reads that file.
- **Consumes:** the Task A1 types.

Each case is a function on `window.API_CASES` that draws into `#chart`, written exactly as a guide would show it. The type check proves it is declared. The spec proves it does what the guide says.

- [ ] **Step 1: Write the cases and specs**

The 3 rows the cases share are `[{ year: '2020', km2: 3 }, { year: '2021', km2: 5 }, { year: '2022', km2: 4 }]`.

| API case | What it draws | `api.spec.js` asserts |
|---|---|---|
| `drawTwice` | Bars from the 3 rows, `draw()` twice, no `destroy` | Records `#chart svg` count into the verdicts. Rule "destroy before redrawing" is kept only if the count is greater than 1 |
| `destroyThenRedraw` | The same, with `c.destroy()` between the two `draw()` calls | `#chart svg` count is 1 |
| `customTip` | 3 rows; `.tip(function (d) { return '<b>' + d.year + '</b>'; })` | Hovering the first `rect.bar` shows a `.d3-tip` containing `2020` (the first row's year) |
| `csvBars` | `.data({ csv: 'fixtures/prodes.csv' })`, `.x('year').y('km2')` | 38 `rect.bar`. The tallest rect's datum `year` is `1995` |
| `axisFormats` | yAxis `{ enabled: true, scale: 'linear', minZero: true, decimals: 1, formatPreffix: '$', formatSuffix: ' M' }` | Every y tick label starts with `$` and ends with ` M` |

- [ ] **Step 2: Run the type check and watch it fail**

Run: `npm run typecheck`
Expected: FAIL. There is one error per undeclared member: `destroy`, `tip`, `csv`, `decimals`, `formatPreffix`, `formatSuffix`.

- [ ] **Step 3: Run the runtime specs**

Run: `DBOX_TEST_PORT=8768 npx playwright test test/visual/api.spec.js`

Record each case as kept (passes) or dropped (fails) in `test-results/api-verdicts.json`. Don't change dbox to make one pass.

- [ ] **Step 4: Declare the kept ones**

Add the kept members to `index.d.ts`. Delete each dropped case from `api-cases.js` and its test from `api.spec.js`.

Run: `DBOX_TEST_PORT=8768 npm test`
Expected: the type check passes, and all tests pass, including Task A2's gate test with the new members.

- [ ] **Step 5: Commit**

`feat(types): declare destroy, bar tooltips, CSV data and axis formats where tests show they work`. Adjust the subject to what was kept.

### Task A4: Core's AGENTS.md, release notes and the issue draft

**Files:**
- Create:
  - `AGENTS.md` in core;
  - `~/code/dboxjs/release/RELEASE-0.2.1.md`;
  - `~/code/dboxjs/release/RELEASE-0.2.2.md`;
  - `~/code/dboxjs/release/ISSUE-untyped-options.md`.
- Don't edit core's `CHANGELOG.md` on a branch: master's copy has the uncommitted 0.2.0 entry, and an edit here would conflict. The release notes go into the changelog at release time.

**Interfaces:**
- **Consumes:** `test-results/undeclared.json` (Task A2) and `test-results/api-verdicts.json` (Task A3).
- **Produces:** the rules block that Task B10 copies verbatim into the site's Rules page. Its markers are `<!-- rules:start -->` and `<!-- rules:end -->`.

- [ ] **Step 1: Write the rules block, each rule with its evidence**

Keep only rules whose evidence holds. Put the evidence in an HTML comment after each rule.

| Rule | Evidence |
|---|---|
| Load d3 4, lodash, topojson, d3-tip and Leaflet, in that order, before dbox. | `packaging.spec.js` with `plain.html` |
| Use only d3 v4 APIs. | `dependencies.d3` is `^4.13.0` |
| End a layer's settings with `.end()` to get back to the chart, then `.draw()`. This works from 0.2.1 on. | `packaging.spec.js` |
| Make colours follow the entity, not its rank: pass a `d3.scaleOrdinal()` with an explicit domain. | The `bars` gallery case |
| Theme with the `--dbox-*` variables, not inline overrides. | `contract.spec.js` |
| Call `chart.destroy()` before drawing into the same element again. Only if `drawTwice` counted more than 1. | `api.spec.js` |
| Don't copy 0.1.9 workarounds, such as a `window.require` stand-in. | `packaging.spec.js` |
| Don't use radar, distro or treemap: they are not maintained. | `test/visual/helpers.js` notes |
| Use only methods and options in `index.d.ts`. | `npm run typecheck` |

- [ ] **Step 2: Write the rest of `AGENTS.md`**

Keep it under 60 lines:
- what the repo is;
- how to build: `build.sh`, which needs the chart symlinks;
- how to test: `npm test`, plus `DBOX_TEST_PORT`;
- the rules block;
- a pointer to `https://dboxjs.github.io/docs/llms.txt`.

- [ ] **Step 3: Write the two release notes and the issue draft**

- **`RELEASE-0.2.1.md`:** the three fixes, from commit 178371d's message, and the merge steps under Release checkpoints.
- **`RELEASE-0.2.2.md`:** the types, with the kept and dropped API members from Task A3.
- **`ISSUE-untyped-options.md`:** title "Options that exist but no test or example exercises". It is one checklist per interface from `undeclared.json`, plus the dropped Task A3 cases, plus the config keys read in code but not declared: `tooltip`, `plotOptions`, axis `ticks`/`domain`/`dropdown`, `data.tsv`/`data.json`. It closes with the rule from the spec: an option joins the types when a test or example exercises it.

- [ ] **Step 4: Check and commit in core**

Run: `DBOX_TEST_PORT=8768 npm test`
Expected: all pass.

Commit `AGENTS.md` with `docs: add AGENTS.md with the rules for code`. The files in `~/code/dboxjs/release/` stay outside any repo, as `RELEASE-0.2.0.md` does.

---

## Part B: the site, in this repo

Work happens in a worktree of `~/code/dboxjs/docs` at `~/code/dboxjs/wt-site/docs`, on branch `site/docusaurus`, made from `design/docusaurus-site`. Relative paths in `dbox.pin.json` are resolved from the repo root. From this worktree, `../../wt-0.2.2/core` is Task A's core.

The site's tests are Playwright tests in `tests/`, run against the built site. `playwright.config.js` sets:
- `webServer`: `npm run serve -- --port 3210 --no-open`, with `reuseExistingServer: false`;
- `baseURL`: `http://127.0.0.1:3210`;
- projects `desktop` (1280×900) and `phone` (390×844).

So run `npm run build` before `npx playwright test`.

### Task B1: Scaffold Docusaurus 3.10.2, replacing docsify

**Files:**
- Create:
  - `package.json`;
  - `docusaurus.config.js`;
  - `sidebars.js`;
  - `docs/intro.md`, with `slug: /`;
  - `src/css/custom.css`;
  - `static/img/logo.png`, moved from `_media/logo.png`;
  - `.gitignore`: `node_modules`, `build`, `.docusaurus`, `vendor`, `.reference`, `docs/reference`, `test-results`, `.DS_Store`;
  - `.nvmrc`, set to `22`;
  - `playwright.config.js`;
  - `tests/site.spec.js`.
- Delete, with `git rm`: `index.html`, `_coverpage.md`, `_sidebar.md`, `quickstart.md`, `.nojekyll`, `_media/`, and the empty `package-lock.json`.
- Rewrite: `README.md`, saying what the site is and how to run, build and test it.

**Interfaces:**
- **Produces:** the `docs/` folder and sidebar categories that later tasks add to:
  - `Charts` (`docs/charts/`);
  - `Guides` (`docs/guides/`);
  - `Reference` (`docs/reference/`, generated).

  It also produces the npm scripts `start`, `build`, `serve` and `test`.

**The configuration to set:**
- **Site:**
  - `title: 'dbox'`;
  - `url`/`baseUrl` as in Global Constraints;
  - `organizationName: 'dboxjs'`, `projectName: 'docs'`;
  - `trailingSlash: false`;
  - `onBrokenLinks: 'throw'` and `markdown.hooks.onBrokenMarkdownLinks: 'throw'`;
  - `future: { v4: true }`.
- **Preset classic:**
  - `blog: false`;
  - `docs.routeBasePath: '/'`;
  - `docs.sidebarPath`.
- **devDependencies,** exact versions: `@docusaurus/core`, `@docusaurus/preset-classic` and `@docusaurus/faster` at `3.10.2`, `@playwright/test` at `1.63.0`.
- **`engines.node`:** `>=20`.

- [ ] **Step 1: Write the smoke test**

`tests/site.spec.js` holds `the home page is the dbox introduction`. It does `page.goto('/docs/')` and asserts:
- the response status is 200;
- `h1` contains `dbox`.

Run: `npx playwright test tests/site.spec.js`
Expected: FAIL. There is no `serve` script, so the web server doesn't start.

- [ ] **Step 2: Scaffold, configure, then build**

Write the files above. The intro is a two-line placeholder; Task B8 writes it. Then run `npm install`.

Run: `npm run build`
Expected: `[SUCCESS] Generated static files in "build"`, with no broken-link errors.

- [ ] **Step 3: Run the smoke test**

Run: `npx playwright test tests/site.spec.js`
Expected: PASS on both projects.

- [ ] **Step 4: Commit**

`feat: replace the docsify site with Docusaurus 3.10.2`

### Task B2: The pinned dbox, the CDN router and the example type check

**Files:**
- Create:
  - `dbox.pin.json`;
  - `scripts/pin.mjs`;
  - `scripts/fetch-dbox.mjs`;
  - `tests/cdn.js`;
  - `tests/pins.spec.js`;
  - `tsconfig.examples.json`;
  - `types/globals.d.ts`;
  - `types/misuse.js`.
- Modify: `package.json`.

**Interfaces:**
- **Produces:**
  - **`dbox.pin.json`:** one of three forms:
    - `{ "source": "npm", "version": "0.2.2" }`;
    - `{ "source": "gh", "ref": "<sha>", "version": "0.2.2" }`;
    - `{ "source": "path", "path": "../../wt-0.2.2/core", "version": "0.2.2" }`.

    The `DBOX_PIN` environment variable, holding JSON, overrides the file.
  - **`scripts/pin.mjs`** exports:
    - `readPin(): Pin`;
    - `dboxUrl(pin: Pin, file: string): string`. It gives `npm` and `path` pins the URL `https://cdn.jsdelivr.net/npm/@dboxjs/core@${version}/${file}`, and `gh` pins `https://cdn.jsdelivr.net/gh/dboxjs/core@${ref}/${file}`.
  - **`npm run fetch-dbox`** writes `vendor/dbox/package.json`, `vendor/dbox/index.d.ts`, `vendor/dbox/dist/dbox.js` and `vendor/dbox/dist/dbox.min.js`. It fetches `npm` and `gh` pins from their `dboxUrl`, and copies `path` pins. It runs as `prebuild`, `prestart` and `pretypecheck`.
  - **`tests/cdn.js`** exports `routeCdn(page): { errors: string[] }`:
    - requests for `@dboxjs/core` on the npm or gh path are answered from `vendor/dbox/<file>`;
    - `cdn.jsdelivr.net/npm/<name>@<ver>/<file>` is answered from `node_modules/<name>/<file>`, but only when `<ver>` equals the installed version; otherwise it answers 404 and pushes `"<name>@<ver> is pinned, the repo tests <installed>"`;
    - map tiles get the blank 1×1 PNG from core's `helpers.js`;
    - any other off-site request is aborted, and pushes the URL.
  - **`npm run typecheck`** runs `tsc -p tsconfig.examples.json`.
- **devDependencies,** exact versions:
  - d3 `4.13.0`, lodash `4.17.21`, topojson `2.2.0`, d3-tip `0.9.1`, leaflet `1.3.1`;
  - typescript `5.9.3`;
  - @types/d3: the newest `4.13.x`.

**The type-check setup:**
- **`tsconfig.examples.json`:**
  - `compilerOptions`: `{ allowJs: true, checkJs: true, noEmit: true, target: 'es2017', lib: ['dom', 'es2017'], types: [], strict: false }`;
  - `include`: `["static/examples/**/chart.js", "types/*.d.ts", "types/misuse.js"]`.
- **`types/globals.d.ts`:**
  - `/// <reference path="../vendor/dbox/index.d.ts" />`;
  - `declare const d3: typeof import('d3');`.

- [ ] **Step 1: Write the pins test and the misuse file**

**`tests/pins.spec.js`:** a Node-only test. It reads every `static/examples/*/index.html`, plus a fixture, `tests/fixtures/example-pins.html`. The fixture keeps the test meaningful before Task B3 adds the first example. It holds four tests:
- **`every example loads the five globals, in order, before dbox`:** the `script[src]` order is d3, lodash, topojson, d3-tip, leaflet, then the `@dboxjs/core` URL, then `chart.js`.
- **`every global is the version the repo tests`:** each jsDelivr `<name>@<ver>` equals the exact version in `package.json`.
- **`dbox is the pinned version`:** the core URL equals `dboxUrl(readPin(), 'dist/dbox.min.js')`.
- **`CI never builds against a local path`:** `process.env.CI` implies `readPin().source !== 'path'`.

**`types/misuse.js`:** `// @ts-check`, with an `@ts-expect-error` above `d3.csv('data.csv').then(function () {});`.

Run: `npx playwright test tests/pins.spec.js` and `npm run typecheck`
Expected: both FAIL, because `scripts/pin.mjs` doesn't exist and `vendor/dbox` is missing.

- [ ] **Step 2: Implement `pin.mjs`, `fetch-dbox.mjs`, `cdn.js` and the type-check config**

Set `dbox.pin.json` to the `path` form, pointing at Task A's worktree. The fixture example uses `dboxUrl` of that pin.

- [ ] **Step 3: Run both again**

Run: `npm run fetch-dbox && npm run typecheck && npx playwright test tests/pins.spec.js`
Expected: PASS. The `@ts-expect-error` on `.then` is used, so @types/d3 4 is in force.

- [ ] **Step 4: Commit**

`feat: pin dbox and its globals, and type-check examples against them`

### Task B3: The Example component, code sync, and the first chart page (columns)

**Files:**
- Create:
  - `src/components/Example.jsx`;
  - `scripts/sync-examples.mjs`;
  - `tests/sync-examples.spec.js`;
  - `tests/examples.spec.js`;
  - `tests/examples.table.js`;
  - `static/examples/columns/index.html`, `chart.js`, `data.csv`, `expected.png`;
  - `docs/charts/columns.mdx`.
- Modify:
  - `tests/site.spec.js`;
  - `package.json`: add the scripts `sync-examples` and `check:examples`, the latter being `node scripts/sync-examples.mjs --check`.

**Interfaces:**
- **Consumes:** `routeCdn` (Task B2) and the dbox types.
- **Produces:**
  - **`<Example name="columns" height={460} />`:**
    - an iframe with `src` `useBaseUrl('/examples/<name>/index.html')` and `title` `"<name> example"`;
    - inline style `colorScheme` set from `useColorMode().colorMode`;
    - two links under it: "Open the example on its own", and "Expected image" pointing at `/examples/<name>/expected.png`.

    Always name `index.html`. With `trailingSlash: false`, a request for `/examples/<name>/` can be redirected, and the page's relative `chart.js` then resolves one folder up.

    Use plain `<a>`, not `@docusaurus/Link`. The broken-link checker doesn't know static files; the site test checks these links instead.
  - **Sync markers in `.mdx`:**
    - `{/* example: <name>/<file> */}` … `{/* /example */}`;
    - `sync-examples` replaces what's between them with a fenced block of that file, its language taken from the extension;
    - `--check` exits 1 and names each stale block.
  - **`tests/examples.table.js`:** exports `EXAMPLES: Array<{ name: string, marks: string, min: number, height: number }>`. `marks` is a selector; `min` is the number of data points the chart plots.
  - **The chart page template that Tasks B4 and B5 follow:**
    1. front matter `title` and `description`;
    2. the `Example` import, then `<Example>`;
    3. the `chart.js` sync block;
    4. `<details><summary>index.html</summary>`, holding the `index.html` sync block;
    5. sections `## Data`, `## Options used`, `## On a phone` and `## Known limits`.

    `## Data` gives the source and links the data file. Each item in `## Options used` links into `/reference`, once Task B9 exists; until then it is plain text.

**The example page:**
- **`index.html`:**
  - `<style>:root{color-scheme:light dark}body{margin:0;padding:16px;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;background:Canvas;color:CanvasText}</style>`;
  - `<div id="chart"></div>`;
  - a source line;
  - the five global scripts, then dbox from `dboxUrl`, then `chart.js`;
  - no test-harness globals.
- **`chart.js`:**
  - opens with `// @ts-check`;
  - then a JSDoc `@typedef` of one row, `{{ year: string, km2: number }}`, with an `@example` row: this is the "one typed example row";
  - then the chart, built from the `columns` gallery case.
- **Width** comes from `#chart`'s `clientWidth`, with a floor of 300. Data comes from `data({ csv: 'data.csv' })` if Task A3 kept CSV. Otherwise it is `d3.csv('data.csv', function (error, rows) { … })` in d3 v4's callback style, with `+row.km2` coercion.

- [ ] **Step 1: Write the sync script's test**

`tests/sync-examples.spec.js` works on a temporary docs folder with one `.mdx` holding a stale block. It holds two tests:
- `sync replaces a stale block with the file`: after the sync, the block equals the file's text, fenced as `js`;
- `--check fails on a stale block and passes on a fresh one`: exit codes 1, then 0.

Run: `npx playwright test tests/sync-examples.spec.js`
Expected: FAIL, because the script is missing.

- [ ] **Step 2: Implement `sync-examples.mjs`, then run the test**

Expected: PASS.

- [ ] **Step 3: Write the example tests**

`tests/examples.spec.js` loops over `EXAMPLES`:
- **`<name> draws with no errors`:**
  - set `routeCdn(page)`, add `pageerror` and console errors, then `goto('/docs/examples/<name>/index.html')`;
  - wait until `#chart` has at least `min` of `marks`, or 15 s pass;
  - wait 700 ms for transitions;
  - assert: the errors list is empty, and the count is at least `min`.
- **`<name> looks like expected.png`:**
  - desktop project only;
  - `test.skip(process.platform !== 'linux', 'screenshots are recorded in the Playwright Linux image')`;
  - `toHaveScreenshot` with `maxDiffPixelRatio: 0.01`;
  - `snapshotPathTemplate` in the config: `static/examples/{arg}{ext}`, with arg `<name>/expected`.

Put `{ name: 'columns', marks: 'svg rect.bar', min: 38, height: 460 }` in the table.

Add `every chart page's iframe and image links resolve` to `site.spec.js`. On each `/docs/charts/*` page, each iframe `src` and each "Open…" and "Expected image" `href` returns 200 under the request fixture.

Run: `npm run build && npx playwright test tests/examples.spec.js tests/site.spec.js`
Expected: FAIL, because the example and the page are missing.

- [ ] **Step 4: Write the columns example and page, then run the checks**

Run: `npm run sync-examples && npm run check:examples && npm run typecheck && npm run build && npx playwright test`
Expected: all PASS. The screenshot test is skipped on macOS.

- [ ] **Step 5: Record the Linux screenshot**

Docker must be running; check with `docker info`, and if it isn't, ask Alecs to start Docker Desktop. Then:

```bash
docker run --rm --ipc=host -v "$PWD":/work -v dbox-docs-nm:/work/node_modules -w /work \
  mcr.microsoft.com/playwright:v1.63.0-noble \
  bash -c 'npm ci && npm run build && npx playwright test tests/examples.spec.js --project=desktop --update-snapshots'
```

The `path` pin must resolve inside the container. Add `-v ~/code/dboxjs/wt-0.2.2/core:/wt-0.2.2/core`: from `/work`, the pin's `../../wt-0.2.2/core` is `/wt-0.2.2/core`.

Expected: `static/examples/columns/expected.png` is written. Look at it before committing.

- [ ] **Step 6: Commit**

`feat: examples in iframes with their code synced into the page; columns`

### Task B4: The bar family, bars, stacked, grouped and spineplot

**Files:**
- Create:
  - `static/examples/{bars,stacked,grouped,spineplot}/{index.html,chart.js,data.json,expected.png}`;
  - `docs/charts/{bars,stacked,grouped,spineplot}.mdx`.
- Modify: `tests/examples.table.js`.

**Interfaces:**
- **Consumes:** the B3 page template, `Example`, the sync markers, and `EXAMPLES`.

Port each from the gallery case of the same name in core's `test/visual/cases.js`:
- Data comes from `fixtures.js`: `r07` for bars, and `r06` reshaped wide for stacked, grouped and spineplot. Write it as `data.json`, pre-reshaped, so `chart.js` needs no `wideByArea`.
- `chart.js` loads it with `d3.json('data.json', function (error, rows) { … })`, then `data({ raw: rows })`.
- The legend items come from `key(names)` written out inline.
- Colours are the categorical order. For bars, the polarity scale with an explicit domain.

- [ ] **Step 1: Add the four rows to `EXAMPLES`**

Set `marks` and `min` to the number of plotted data points: rows for bars, rows × series for stacked, grouped and spineplot. Read the selector from the drawn DOM.

Run: `npm run build && npx playwright test tests/examples.spec.js`
Expected: FAIL for the four new names.

- [ ] **Step 2: Write the four examples and pages, then run the checks**

Run: `npm run sync-examples && npm run check:examples && npm run typecheck && npm run build && npx playwright test`
Expected: all PASS.

- [ ] **Step 3: Record and look at the four screenshots**

Use the Task B3 Step 5 command.

- [ ] **Step 4: Commit**

`feat: bars, stacked, grouped and spineplot pages`

### Task B5: Timeline, heatmap, scatter and the Leaflet map

**Files:**
- Create:
  - `static/examples/{timeline,heatmap,scatter,map}/…`, the same four files each as in Task B4;
  - `static/examples/map/mx-states.json`, copied from core's `test/visual/vendor/mx-states.json`;
  - `docs/charts/{timeline,heatmap,scatter,map}.mdx`.
- Modify: `tests/examples.table.js`.

**What's specific to each example:**
- **Map:**
  - add the Leaflet CSS from jsDelivr to `index.html`; `pins.spec.js` must accept the stylesheet too;
  - keep `bindTo: 'leaflet-wrapper'`, an element id without `#`, as the gallery has it;
  - its `## Known limits` include: "on a phone, the legend covers part of the Yucatán".
- **The topojson's source:** find its provenance in core's history (`git log --follow test/visual/vendor/mx-states.json`). Put the source in the page's Data section; if no source is recorded, say that, and ask Alecs before publishing.
- **Timeline:** calls `.labels('last')`.
- **Heatmap:** calls `.colorScale('diverging', { midpoint: 0 })`.
- **The gallery's feature checks:** drop them, such as `if (tl.labels)`. The pinned version has these methods.

- [ ] **Step 1: Add the four rows to `EXAMPLES`; map's row is `{ marks: 'path.leaflet-interactive', min: 32 }`**

Run: `npm run build && npx playwright test tests/examples.spec.js`
Expected: FAIL for the four new names.

- [ ] **Step 2: Write the four examples and pages, then run the checks**

Run: `npm run sync-examples && npm run check:examples && npm run typecheck && npm run build && npx playwright test`
Expected: all PASS. The map gets no tile requests through, because `routeCdn` answers tiles.

- [ ] **Step 3: Record and look at the four screenshots, then commit**

`feat: timeline, heatmap, scatter and map pages`

### Task B6: Guides, theming, dark pages and narrow screens

**Files:**
- Create:
  - `docs/guides/{theming,dark-pages,narrow-screens}.mdx`;
  - `static/examples/guide-theming/…`;
  - `static/examples/guide-dark/…`.
- Modify: `tests/examples.table.js` and `tests/examples.spec.js`.

**The examples and their checks:**
- **`guide-theming`:** the `stacked` chart, with `#chart` setting all nine `--dbox-*` variables to visibly different values. Check: `guide-theming uses the variables`. Each of `--dbox-axis`, `--dbox-grid` and `--dbox-text` matches the computed `stroke` or `fill` of at least one element.
- **`guide-dark`:** `columns` on a page with `body { background: #1a1a19; color: #f0efec }` and no `addStyle`. Check: `guide-dark has readable text`. The axis tick text's contrast against the body background is at least 4.5:1.
- **The narrow-screens guide:**
  - **Uses:** the existing `stacked` example on the `phone` project; no new example.
  - **Check:** `on a phone the legend sits under the plot`. At 390 px, the legend's top is below the plot area's bottom.
  - **The text** states the known limit: a key under the chart makes the SVG taller than its box.
- **The theming guide** also says what dbox reads from the page when the variables are unset. Read it from core's `lib/helper.js` `mergeStyle` and the injected tooltip style.

- [ ] **Step 1: Add the two rows and three named tests, then run them**

Expected: FAIL.

- [ ] **Step 2: Write the examples and the three guides, then run the checks**

Run: `npm run sync-examples && npm run check:examples && npm run typecheck && npm run build && npx playwright test`
Expected: all PASS.

- [ ] **Step 3: Record and look at the screenshots, then commit**

`feat: theming, dark page and narrow screen guides`

### Task B7: Guides, legends, tooltips, number formats and redrawing

**Files:**
- Create:
  - `docs/guides/{legends,tooltips,formats,redrawing}.mdx`;
  - `static/examples/guide-{legends,tooltips,formats,redrawing}/…`.
- Modify: `tests/examples.table.js` and `tests/examples.spec.js`.

**Interfaces:**
- **Consumes:** only the API members Task A3 kept. A guide whose member was dropped says what dbox does today and links the issue draft's topic. No example uses a dropped member: the type check enforces this.

**The examples and their checks:**
- **`guide-legends`:** `stacked` with `.legendType('checkbox')`. Check: `unticking a legend entry hides its series`. After clicking the first checkbox, that series' marks count is 0.
- **`guide-tooltips`:** bars with `.tip(fn)`. Check: `hovering shows the custom tooltip`. The `.d3-tip` text is the function's output. The page also shows the `--dbox-tooltip-*` variables, and the known limit: a white card on a dark page that doesn't declare `color-scheme`.
- **`guide-formats`:** the y axis with `decimals`, `formatPreffix` and `formatSuffix`. Check: `ticks carry the prefix and suffix`. The guide covers dates with timeline's time scale, and the known limit: a ":00" year tick in some time zones, from d3 4.13.
- **`guide-redrawing`:** a button that calls `chart.destroy()` and draws again with new data. Check: `redrawing leaves one chart`. After two clicks, `#chart svg` count is 1.

- [ ] **Step 1: Add the four rows and named tests, then run them**

Expected: FAIL.

- [ ] **Step 2: Write the examples and guides, then run the checks**

Run: `npm run sync-examples && npm run check:examples && npm run typecheck && npm run build && npx playwright test`
Expected: all PASS.

- [ ] **Step 3: Record and look at the screenshots, then commit**

`feat: legend, tooltip, format and redraw guides`

### Task B8: Introduction and Getting started, with a bundler check

**Files:**
- Rewrite: `docs/intro.md`.
- Create:
  - `docs/getting-started.mdx`;
  - `tests/bundler/entry.js`;
  - `tests/bundler/index.html`;
  - `tests/bundler.spec.js`.
- Modify: `package.json`, adding esbuild at an exact version.

**What the pages hold:**
- **Intro:**
  - what dbox is;
  - the chain `dbox.chart(config).bindTo('#el').data({ raw: rows }).layer(dbox.bars).x('year').y('km2').end().draw()`;
  - when to choose it: on d3 v4, small, made for editorial charts;
  - when not to: you need d3 7 or a chart type outside the nine.
- **Getting started:**
  - **Script tags:** the columns example's `index.html` and `chart.js` through sync markers, under 20 lines of chart code.
  - **npm:** `npm install @dboxjs/core@0.2.2`, then `import * as dbox from '@dboxjs/core'`, plus `import 'leaflet/dist/leaflet.css'` for maps. With a bundler, the globals come from core's dependencies; say so only if the bundler check passes.

**The bundler check:**
- **The entry:** `tests/bundler/entry.js` imports `@dboxjs/core` and draws the columns chart from inline rows.
- **`tests/bundler.spec.js`, test `an npm install with a bundler draws`:**
  1. runs `esbuild tests/bundler/entry.js --bundle --format=iife --alias:@dboxjs/core=./vendor/dbox --outfile=test-results/bundle.js`;
  2. serves `tests/bundler/index.html`, which loads only `bundle.js`;
  3. asserts that `rect.bar` count is 3 and there are no page errors.

- [ ] **Step 1: Write the bundler test, then run it**

Expected: FAIL, because the entry is missing.

- [ ] **Step 2: Write the entry and the pages, then run the test**

Expected: PASS.

If the check fails, debug with superpowers:systematic-debugging. Don't change dbox from this repo. Then:
- the npm section says what works;
- the failure goes into the issue draft;
- tell Alecs.

- [ ] **Step 3: Run the full checks, then commit**

Run: `npm run check:examples && npm run typecheck && npm run build && npx playwright test`

Commit: `feat: introduction and getting started, with a bundler check`

### Task B9: The generated reference

**Files:**
- Create: `scripts/reference-src.mjs`, which copies `vendor/dbox/index.d.ts` to `.reference/dbox.d.ts`.
- Modify:
  - `docusaurus.config.js`;
  - `sidebars.js`;
  - `package.json`;
  - `tests/site.spec.js`;
  - each chart page's `## Options used`, to link into the reference.

**Interfaces:**
- **Produces:** routes `/docs/reference/` and one page per interface. Later tasks link to these. The test pins two:
  - `/docs/reference/interfaces/Chart`;
  - `/docs/reference/interfaces/Bars`.

**Setup:**
- **docusaurus-plugin-typedoc:**
  - `entryPoints: ['.reference/dbox.d.ts']`;
  - `tsconfig: 'tsconfig.reference.json'`, a file with `include: ['.reference']`;
  - `out: 'docs/reference'`;
  - `readme: 'none'`.
- **devDependencies:** pin the newest mutually compatible versions of `docusaurus-plugin-typedoc`, `typedoc-plugin-markdown` and `typedoc`, exactly.
- **`prebuild`:** `npm run fetch-dbox && node scripts/reference-src.mjs`.

- [ ] **Step 1: Write the reference test**

`the reference documents the chart and every layer`. Both pinned routes return 200. The Chart page lists `draw` and `layer`, and the Bars page lists `stackBy`.

Run it after a build.
Expected: FAIL, with 404s.

- [ ] **Step 2: Configure, link the chart pages, build, then run the full suite**

Expected: all PASS. The build has no broken links.

- [ ] **Step 3: Commit**

`feat: reference generated from dbox's declarations`

### Task B10: For agents, the rules page, llms.txt and AGENTS.md

**Files:**
- Create:
  - `docs/rules-for-code.md`;
  - `AGENTS.md`;
  - `tests/agents.spec.js`.
- Modify:
  - `docusaurus.config.js`, adding `docusaurus-plugin-llms` 0.6.2;
  - `package.json`.

**Interfaces:**
- **Consumes:** the rules block from core's `AGENTS.md` (Task A4), copied with its `<!-- rules:start -->` / `<!-- rules:end -->` markers into both `docs/rules-for-code.md` and this repo's `AGENTS.md`. The page's front matter `description` says what the rules are for.
- **Produces:**
  - `build/llms.txt`;
  - `build/llms-full.txt`;
  - a raw `.md` for every doc page.

  The plugin's root content, its option for text placed at the top of `llms.txt`, holds the getting-started script tags (pinned URLs) and the rules block.

  The plugin generates that text from `docs/rules-for-code.md` and the columns example's `index.html` at config load, by reading the files. It is never pasted.

**The tests in `tests/agents.spec.js`:**
- **`llms.txt lists every page and carries the basics inline`:**
  - it has a link for each built doc route;
  - it contains every rule line between the markers;
  - it contains the five global script URLs and the dbox URL.
- **`llms-full.txt carries every example's code`:** for each `EXAMPLES` name, its whole `chart.js` appears in `llms-full.txt`. Compare with whitespace runs collapsed to one space.
- **`each page has a raw markdown twin`:** `/docs/charts/columns.md` returns 200, and its text contains the columns `chart.js` code.
- **`AGENTS.md and the rules page hold the same rules`:** the blocks between the markers are equal.
- **`core's AGENTS.md holds the same rules`:** runs only when `DBOX_CORE_DIR` is set (the weekly run). It compares against `$DBOX_CORE_DIR/AGENTS.md`.

- [ ] **Step 1: Write the tests, then run them after a build**

Expected: FAIL, with no `llms.txt`.

- [ ] **Step 2: Write the rules page, AGENTS.md and the plugin setup, build, then run the full suite**

`AGENTS.md`, under 50 lines, covers:
- what this repo is;
- `npm ci`, `npm run fetch-dbox`, build and test;
- how an example is added: the files, a table row, sync, then a Linux screenshot;
- the rules block;
- a pointer to `llms.txt`.

Expected: all PASS.

- [ ] **Step 3: Commit**

`feat: rules for code, llms.txt with the basics inline, and AGENTS.md`

### Task B11: Migration, known limitations, packages not maintained, contributing

**Files:**
- Create:
  - `docs/migrating-from-0.1.9.md`;
  - `docs/known-limitations.md`;
  - `docs/not-maintained.md`;
  - `docs/contributing.md`.
- Modify:
  - `sidebars.js`;
  - `tests/site.spec.js`.

**What the pages hold:**
- **Migration:**
  - what looks different and why, from core's 0.2.0 `CHANGELOG.md` entry and `~/code/dboxjs/RESTYLE.md`;
  - the host overrides to remove;
  - since 0.2.1, remove any `window.require` stand-in, and `.end()` works again;
  - the stacked-values default, as it ships. Alecs hasn't confirmed it, so read the shipped bars code and describe that.
- **Known limitations:** each item in the spec's list, each linking the guide or chart page where it shows.
- **Not maintained:** treemap, radar, distro, the old `map`, area, stacked-area, cli, layer-scaffold. One line each on its state, with no examples.
- **Contributing:**
  - the 7 repos: core, bars, timeline, heatmap, scatter, spineplot, leaflet;
  - the `node_modules/@dboxjs/<repo>` symlinks to sibling checkouts that the build needs, and what `build.sh` checks;
  - `npm test`, `npm run gallery`, `DBOX_TEST_PORT`;
  - releasing, in the order of `publish.sh`.

**The tests to add to `tests/site.spec.js`:**
- **`the not-maintained page names every package and no chart page uses one`:**
  - the page text contains all eight names;
  - no `static/examples/*/chart.js` contains `dbox.radar`, `dbox.distro`, `dbox.treemap` or `dbox.map`.
- **`no page teaches a window.require stand-in`:**
  - no built page has `window.require =` in a code block;
  - except the migration page, which shows it only inside a "remove this" block marked `{/* migration: remove */}`.

- [ ] **Step 1: Write the two tests, then run them after a build**

Expected: FAIL.

- [ ] **Step 2: Write the four pages, build, then run the full suite**

Expected: all PASS.

- [ ] **Step 3: Commit**

`docs: migration, known limitations, packages not maintained, contributing`

### Task B12: Look and search

**Files:**
- Modify:
  - `src/css/custom.css`;
  - `docusaurus.config.js`, adding `@easyops-cn/docusaurus-search-local` 0.55.3 with `{ hashed: true, docsRouteBasePath: '/', indexBlog: false }`;
  - `tests/site.spec.js`.

**Theme:**
- The primary colour is the categorical blue `#2a78d6`. Use darker or lighter shades where needed for contrast in each mode.
- The font stack is the gallery's: `system-ui, -apple-system, "Segoe UI", sans-serif`.
- The dark background is `#1a1a19`, as in core's gallery.

**The tests to add to `tests/site.spec.js`:**
- **`links are readable in both modes`:** a doc link's contrast against the page background is at least 4.5:1, in light and in dark mode. Set the mode by `localStorage` `theme`, or by clicking the toggle.
- **`the example follows the site's dark mode`:** on `/docs/charts/columns`, in dark mode, the iframe document's `body` computed background has luminance below 0.2.
- **`search finds a chart page`:** the build has a `search-index*.json`. Typing `heatmap` in the search box lists `/docs/charts/heatmap`.

- [ ] **Step 1: Write the three tests, then run them after a build**

Expected: FAIL.

- [ ] **Step 2: Theme and configure search, build, then run the full suite**

Expected: all PASS. Look at one chart page in each mode in a screenshot.

- [ ] **Step 3: Commit**

`feat: dbox colours in light and dark, and local search`

### Task B13: CI, Pages deploy, weekly run against core master, Renovate

**Files:**
- Create:
  - `.github/workflows/ci.yml`;
  - `.github/workflows/deploy.yml`;
  - `.github/workflows/weekly.yml`;
  - `renovate.json`.

**The workflows:**
- **`ci.yml`:**
  - runs on `pull_request` and on `push` to `master`;
  - the job runs in the container `mcr.microsoft.com/playwright:v1.63.0-noble`, so screenshots match;
  - steps, in order: `npm ci`, `npm run fetch-dbox`, `npm run check:examples`, `npm run typecheck`, `npm run build`, `npx playwright test`;
  - when tests fail, it uploads `test-results/` as an artifact.
- **`deploy.yml`:**
  - runs on `push` to `master` and on `workflow_dispatch`;
  - builds as in `ci.yml`, then `actions/upload-pages-artifact` from `build/`, then `actions/deploy-pages`;
  - permissions: `pages: write` and `id-token: write`.
- **`weekly.yml`:**
  - runs on `schedule: cron '0 9 * * 1'` and on `workflow_dispatch`;
  - checks out `dboxjs/core` at `master` into `core/`;
  - environment: `DBOX_PIN={"source":"path","path":"core","version":"0.2.2"}` and `DBOX_CORE_DIR=core`;
  - runs the CI steps except the pins test, which skips when `DBOX_PIN` is set;
  - never required, and it reports only by failing: GitHub emails a failed scheduled run.
- **`renovate.json`:**
  - `extends: ['config:recommended']`;
  - a regex custom manager for `@dboxjs/core` (datasource npm) over `dbox.pin.json` (`"version": "(?<currentValue>…)"`) and `static/examples/**/index.html`. Write the pattern so a `gh` pin doesn't match it;
  - a second regex manager for the global CDN URLs in `static/examples/**/index.html` (`cdn.jsdelivr.net/npm/<depName>@<currentValue>/`), grouped with the matching devDependency so a bump changes both;
  - `packageRules`:
    - `allowedVersions` `<5` for d3 and @types/d3, `<3` for topojson, `<2` for leaflet, `0.9.x` for d3-tip;
    - one group for `@docusaurus/*`, including its v4 when it ships.

- [ ] **Step 1: Lint the workflows and the Renovate config**

Run:
- `docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:latest -color`
- `npx --yes --package renovate -- renovate-config-validator renovate.json`

Expected: both report no errors.

- [ ] **Step 2: Run the CI steps in the CI image, locally**

Run the docker command from Task B3 Step 5, with `bash -c` running the exact step list of `ci.yml`.
Expected: all PASS.

- [ ] **Step 3: Commit**

`ci: test examples on every change, deploy to Pages, weekly run against core master`

Turning on Pages and installing the Renovate app are settings changes, so they wait for Alecs. See Release checkpoints.

### Task B14: Acceptance

**Files:**
- Create:
  - `tests/agent.spec.js`, which runs only with `AGENT_TEST=1`;
  - `agent-test/README.md`, recording the runs;
  - `agent-test/data/{rainfall.csv,prices.csv,countries.csv}`.

- [ ] **Step 1: Check that CI goes red when it should**

Make each break below, run the suite, see it red, then restore it:
- **An example uses a method that doesn't exist.** Change the columns `chart.js` to call `.stackBy` with a number. Expected: the type check is red.
- **An example is visibly broken.** Change the columns `chart.js` y column to `km`. Expected: `columns draws with no errors` is red.
- **A doc copy of the code goes stale.** Edit the code block in `columns.mdx` by hand. Expected: `check:examples` is red.
- **An example pins a different global.** Change d3 to `4.12.0` in an example. Expected: the pins test is red.

Restore each with `git checkout -- <file>`, and then the full suite is green.

- [ ] **Step 2: Run the agent test against a local preview**

1. Write three CSVs from public data with their sources in `agent-test/README.md`:
   - a monthly series, which wants a timeline;
   - categories with one value, which wants bars;
   - countries with two measures and a region, which wants a scatter.

   They must not be the examples' data.
2. Check the quota with `tail -1 ~/.claude/quota-watch.log`.
3. Start `npm run serve -- --port 3210`.
4. Dispatch three fresh general-purpose subagents in one message. Each gets only these lines:
   - "Here is a CSV: <path>";
   - "dbox's documentation index is http://127.0.0.1:3210/docs/llms.txt, and you may fetch any URL it links to";
   - "Write agent-test/out/<n>/index.html, plus any files it loads, that draws a <chart type> of this data with dbox 0.2";
   - "Don't open it in a browser."

`tests/agent.spec.js` opens each `out/<n>/index.html` with `routeCdn` and expects:
- no page errors;
- the chart type's marks at at least the CSV's row count;
- no request outside jsDelivr's pinned URLs.

Record each result and each agent's output in `agent-test/README.md`.

Expected: 3 of 3 draw on the first attempt. If one fails, fix the docs page that misled it, never the agent's code. Then run the test again with three new subagents, and record both rounds.

- [ ] **Step 3: Commit, then hand over**

Commit with `test: acceptance, CI breaks both ways and the agent test passes on a local preview`. Then report to Alecs:
- the branch and the commits;
- the agent-test record;
- what waits on him: the Release checkpoints below, the people test, and the published-site agent test.

---

## Release checkpoints (Alecs, each at the time)

These are not tasks for a subagent. Each waits on Alecs's OK, and the executor stops at it.

1. **dbox 0.2.0 to npm:** Alecs turns on npm two-factor and runs `~/code/dboxjs/release/publish.sh`.
2. **dbox 0.2.1:**
   - merge `fix/0.2.1-loading` into core's master and into leaflet's master. Core's `package-lock.json` may conflict with publish.sh's lockfile change; take master's, then run `npm install --package-lock-only`;
   - bump core and `@dboxjs/leaflet` to 0.2.1, with `RELEASE-0.2.1.md` in each CHANGELOG;
   - rebuild `dist` with `~/code/dboxjs/build.sh` from the main checkouts;
   - run `npm test`, push and tag;
   - Alecs publishes leaflet, then core.
3. ~~**Before npm has 0.2.2:** push `feat/0.2.2-types` and pin the docs to a `gh` commit.~~ Struck: it cannot work. `fetch-dbox` rejects a version mismatch for a non-path pin, and the types branch still reads 0.1.9; every example's CDN URL would also need rewriting to `/gh/`. The docs CI goes green at checkpoint 4, when npm has 0.2.2.
4. **dbox 0.2.2:** merge `feat/0.2.2-types` after 0.2.1; bump, rebuild and test; Alecs publishes. Then set `dbox.pin.json` to `{ "source": "npm", "version": "0.2.2" }`, and re-record screenshots if dist changed.
5. **The site goes live:** push `site/docusaurus` and open the PR to `master`. Then:
   - **Pages:** set the source to GitHub Actions;
   - **Renovate:** install the app on `dboxjs/docs`;
   - **the agent test:** run it again against `https://dboxjs.github.io/docs/llms.txt`.
6. **The issue:** file `ISSUE-untyped-options.md` on `dboxjs/core`.
7. **Retiring the old docs:**
   - core's `docs/` (docsify) is replaced by a README pointing to the site;
   - `dboxjs/website` and `dboxjs/pkg-dbox-examples` are archived.
8. **The people test:** someone with no dbox background gets a chart onto a page from Getting started alone.
