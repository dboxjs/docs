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
const cdnManager = managers.find((m) => m !== dboxManager);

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
  expect(managers).toHaveLength(2);
  for (const m of managers) {
    expect(m.customType).toBe('regex');
    expect(m.datasourceTemplate).toBe('npm');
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
  for (const f of [...examples, 'tests/fixtures/example-pins.html']) {
    expect(watchedFiles, f + ' is watched').toContain(f);
    const got = extract(dboxManager, fs.readFileSync(path.join(root, f), 'utf8'));
    expect(got, f).toEqual([{ depName: '@dboxjs/core', currentValue: '0.2.2' }]);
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
