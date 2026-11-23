// File-only: proves renovate.json's regex managers match what they must and
// nothing they must not, by applying them the way Renovate does (global
// regex, named groups, the manager's templates) to this repo's files.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'renovate.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const GLOBALS = ['d3', 'lodash', 'topojson', 'd3-tip', 'leaflet'];
const SKIP = new Set(['node_modules', 'build', 'vendor', '.git', '.docusaurus', '.reference', '.superpowers', 'test-results']);

// File-only: one project is enough.
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'file-only test, runs once');
});

const managers = config.customManagers;
const dboxManager = managers.find((m) => m.depNameTemplate === '@dboxjs/core');
const cdnManager = managers.find((m) => m.matchStrings.some((x) => x.includes('d3|lodash')));
const installManager = managers.find((m) => m.matchStrings.some((x) => x.startsWith('npm install')));
const imageManager = managers.find((m) => m.matchStrings.some((x) => x.includes('playwright')));
const pin = JSON.parse(fs.readFileSync(path.join(root, 'dbox.pin.json'), 'utf8'));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

function files(dir = root) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (SKIP.has(e.name)) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : [path.relative(root, p).split(path.sep).join('/')];
  });
}

function patterns(manager) {
  return manager.managerFilePatterns.map((p) => {
    const m = p.match(/^\/(.*)\/$/);
    expect(m, 'pattern ' + p + ' is a /regex/').toBeTruthy();
    return new RegExp(m[1]);
  });
}

function watched(manager) {
  const res = patterns(manager);
  return files().filter((f) => res.some((re) => re.test(f)));
}

// What Renovate would extract from `text`: [{ depName, currentValue }].
function extract(manager, text) {
  const found = [];
  for (const s of manager.matchStrings) {
    for (const m of text.matchAll(new RegExp(s, 'g'))) {
      found.push({
        depName: (m.groups.depName) || manager.depNameTemplate,
        currentValue: m.groups.currentValue,
      });
    }
  }
  return found;
}

test('the managers are regex managers over npm', () => {
  expect(config.extends).toContain('config:recommended');
  expect(managers).toHaveLength(4);
  for (const m of managers) {
    expect(m.customType).toBe('regex');
    expect(m.datasourceTemplate).toBe(m === imageManager ? 'docker' : 'npm');
  }
});

test('an npm pin in dbox.pin.json is matched', () => {
  expect(watched(dboxManager)).toContain('dbox.pin.json');
  const spaced = '{ "source": "npm", "version": "0.2.2" }';
  const tight = '{"source":"npm","version":"0.2.3"}';
  const reversed = '{"version":"0.2.4","source":"npm"}';
  expect(extract(dboxManager, spaced)).toEqual([{ depName: '@dboxjs/core', currentValue: '0.2.2' }]);
  expect(extract(dboxManager, tight)).toEqual([{ depName: '@dboxjs/core', currentValue: '0.2.3' }]);
  expect(extract(dboxManager, reversed)).toEqual([{ depName: '@dboxjs/core', currentValue: '0.2.4' }]);
});

test('a gh pin and a path pin are not matched', () => {
  const gh = '{"source":"gh","ref":"1a2b3c4","version":"0.2.2"}';
  const ghSpaced = '{ "source": "gh", "ref": "master", "version": "0.2.2" }';
  const local = '{ "source": "path", "path": "../../wt-0.2.2/core", "version": "0.2.2" }';
  expect(extract(dboxManager, gh)).toEqual([]);
  expect(extract(dboxManager, ghSpaced)).toEqual([]);
  expect(extract(dboxManager, local)).toEqual([]);
});

test('the real pin file is matched exactly when it is an npm pin', () => {
  const text = fs.readFileSync(path.join(root, 'dbox.pin.json'), 'utf8');
  const pin = JSON.parse(text);
  const got = extract(dboxManager, text);
  expect(got).toEqual(pin.source === 'npm' ? [{ depName: '@dboxjs/core', currentValue: pin.version }] : []);
});

test('every example and the pins fixture have their dbox URL matched', () => {
  const examples = files().filter((f) => /^static\/examples\/[^/]+\/index\.html$/.test(f));
  expect(examples.length).toBeGreaterThan(10);
  const watchedFiles = watched(dboxManager);
  // A gh pin loads core from /gh/, which this manager leaves alone on purpose.
  const expected = pin.source === 'gh' ? [] : [{ depName: '@dboxjs/core', currentValue: pin.version }];
  for (const f of [...examples, 'tests/fixtures/example-pins.html']) {
    expect(watchedFiles, f + ' is watched').toContain(f);
    expect(extract(dboxManager, read(f)), f).toEqual(expected);
  }
});

test('each global CDN URL is matched with its package and version', () => {
  const examples = files().filter((f) => /^static\/examples\/[^/]+\/index\.html$/.test(f));
  const watchedFiles = watched(cdnManager);
  for (const f of [...examples, 'tests/fixtures/example-pins.html']) {
    expect(watchedFiles, f + ' is watched').toContain(f);
    const got = extract(cdnManager, fs.readFileSync(path.join(root, f), 'utf8'));
    for (const name of GLOBALS) {
      expect(got, f + ' ' + name).toContainEqual({ depName: name, currentValue: pkg.devDependencies[name] });
    }
    // Nothing else: not dbox, which the other manager owns.
    for (const g of got) expect(GLOBALS, f).toContain(g.depName);
  }
});

test('a CDN URL for a package that is not a global is not matched', () => {
  const html = '<script src="https://cdn.jsdelivr.net/npm/@dboxjs/core@0.2.2/dist/dbox.min.js"></script>' +
    '<script src="https://cdn.jsdelivr.net/npm/d3-tip-extra@1.0.0/x.js"></script>';
  expect(extract(cdnManager, html)).toEqual([]);
});

test('a CDN bump and its devDependency share one group per package', () => {
  for (const name of GLOBALS) {
    const rules = config.packageRules.filter((r) => (r.matchPackageNames || []).includes(name) && r.groupName);
    expect(rules, name).toHaveLength(1);
    expect(rules[0].groupName, name).toBeTruthy();
    expect(pkg.devDependencies[name], name + ' is a devDependency').toBeTruthy();
  }
  const groups = GLOBALS.map((n) => config.packageRules.find((r) => (r.matchPackageNames || []).includes(n)).groupName);
  expect(new Set(groups).size, 'one group per package, not one for all').toBe(GLOBALS.length);
});

test('major lines are held where dbox needs them', () => {
  const allowed = (name) => config.packageRules.find((r) => (r.matchPackageNames || []).includes(name)).allowedVersions;
  expect(allowed('d3')).toBe('<5');
  expect(allowed('@types/d3')).toBe('<5');
  expect(allowed('topojson')).toBe('<3');
  expect(allowed('leaflet')).toBe('<2');
  // d3-tip stays on 0.9.x: the regex form is how Renovate spells it.
  const tip = new RegExp(allowed('d3-tip').slice(1, -1));
  expect(allowed('d3-tip')).toMatch(/^\/.*\/$/);
  expect(tip.test('0.9.1')).toBe(true);
  expect(tip.test('0.9.12')).toBe(true);
  expect(tip.test('0.10.0')).toBe(false);
  expect(tip.test('1.0.0')).toBe(false);
});

test('all Docusaurus packages share one group', () => {
  const rule = config.packageRules.find((r) => (r.matchPackageNames || []).some((n) => n.startsWith('@docusaurus/')));
  expect(rule.groupName).toBeTruthy();
  expect(rule.allowedVersions, 'v4 must stay allowed').toBeUndefined();
});

test('the docs file patterns reach the docs: script tags and install lines', () => {
  const page = 'docs/getting-started.mdx';
  for (const m of [dboxManager, cdnManager, installManager]) expect(watched(m), page).toContain(page);
  const cdn = extract(cdnManager, read(page));
  for (const name of GLOBALS) {
    expect(cdn, page + ' ' + name).toContainEqual({ depName: name, currentValue: pkg.devDependencies[name] });
  }
  if (pin.source !== 'gh') {
    expect(extract(dboxManager, read(page)), page).toContainEqual({ depName: '@dboxjs/core', currentValue: pin.version });
  }
});

test('every package in the install lines is matched on the real page, at the version the repo tests', () => {
  const found = extract(installManager, read('docs/getting-started.mdx'));
  const expected = [
    { depName: '@dboxjs/core', currentValue: pin.version },
    ...[...GLOBALS, 'esbuild'].map((n) => ({ depName: n, currentValue: pkg.devDependencies[n] })),
  ];
  expect(found).toHaveLength(expected.length);
  for (const e of expected) expect(found, e.depName).toContainEqual(e);
});

test('the install manager takes each package alone, not a longer name that starts like it', () => {
  const line = 'npm install @dboxjs/core@1.0.0 d3-tip@0.9.1 lodash@4.17.21';
  expect(extract(installManager, line)).toEqual([
    { depName: '@dboxjs/core', currentValue: '1.0.0' },
    { depName: 'd3-tip', currentValue: '0.9.1' },
    { depName: 'lodash', currentValue: '4.17.21' },
  ]);
  expect(extract(installManager, 'npm install d3-tip@0.9.1')).toEqual([{ depName: 'd3-tip', currentValue: '0.9.1' }]);
});

test('every package the install manager reads is in a group, so the page moves with its other files', () => {
  for (const name of [...GLOBALS, 'esbuild']) {
    const rules = config.packageRules.filter((r) => (r.matchPackageNames || []).includes(name) && r.groupName);
    expect(rules, name).toHaveLength(1);
  }
});

test('the Playwright image moves with @playwright/test, and says to re-record the screenshots', () => {
  const imageRe = /mcr\.microsoft\.com\/playwright:(v[^\s`"']+)/;
  const tags = ['ci.yml', 'deploy.yml', 'weekly.yml'].map((w) => {
    const yml = read('.github/workflows/' + w);
    expect(yml, w + ' uses the object form of container').toMatch(/container:\n\s+image: mcr\.microsoft\.com\/playwright:/);
    expect(yml, w).toMatch(/options: --ipc=host/);
    return yml.match(imageRe)[1];
  });
  tags.push(read('AGENTS.md').match(imageRe)[1]);
  expect(new Set(tags).size, 'every place names the same image: ' + tags).toBe(1);
  expect(tags[0].startsWith('v' + pkg.devDependencies['@playwright/test'] + '-'), tags[0]).toBe(true);
  // The AGENTS.md copy is read by the regex manager; the workflows by the built-in one.
  expect(watched(imageManager)).toEqual(['AGENTS.md']);
  expect(extract(imageManager, read('AGENTS.md'))).toEqual([{ depName: 'mcr.microsoft.com/playwright', currentValue: tags[0] }]);
  expect(imageManager.datasourceTemplate).toBe('docker');
  const rule = config.packageRules.find((r) => (r.matchPackageNames || []).includes('@playwright/test'));
  expect(rule.matchPackageNames).toContain('mcr.microsoft.com/playwright');
  expect(rule.groupName).toBeTruthy();
  expect(rule.prBodyNotes.join(' ')).toMatch(/re-recorded/);
});

// config:recommended brings :ignoreModulesAndTests, whose ignorePaths skip **/examples/** and
// **/tests/**, where the pins live. The effective ignore list is the preset's unless the
// config opts the preset out; every file a manager watches must escape it.
const MODULES_AND_TESTS = [
  '**/node_modules/**', '**/bower_components/**', '**/vendor/**', '**/examples/**',
  '**/__tests__/**', '**/test/**', '**/tests/**', '**/__fixtures__/**',
];

function globToRegExp(glob) {
  // Only the shapes the presets use: **/ at the front, /** at the end, a literal between.
  const body = glob.replace(/^\*\*\//, '').replace(/\/\*\*$/, '').replace(/[.+^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|/)' + body + '(/|$)');
}

test('no file a manager watches is under an ignored path', () => {
  const optedOut = (config.ignorePresets || []).includes(':ignoreModulesAndTests');
  const effective = [...(optedOut ? [] : MODULES_AND_TESTS), ...(config.ignorePaths || [])];
  const ignored = effective.map(globToRegExp);
  // The matcher itself flags what the preset would have flagged.
  expect(globToRegExp('**/examples/**').test('static/examples/bars/index.html')).toBe(true);
  expect(globToRegExp('**/tests/**').test('tests/fixtures/example-pins.html')).toBe(true);
  expect(globToRegExp('**/tests/**').test('docs/attests.md')).toBe(false);
  const all = new Set(managers.flatMap((m) => watched(m)));
  expect(all.size, 'the managers watch files').toBeGreaterThan(15);
  for (const f of all) {
    expect(ignored.filter((re) => re.test(f)).length, f + ' is under an ignored path').toBe(0);
  }
  expect(all.has('tests/fixtures/example-pins.html')).toBe(true);
  expect([...all].filter((f) => f.startsWith('static/examples/')).length).toBe(14);
});
