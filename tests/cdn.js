const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const BLANK_TILE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);
const TYPES = { js: 'application/javascript', css: 'text/css', png: 'image/png', json: 'application/json' };

function typeOf(file) {
  return TYPES[path.extname(file).slice(1)] || 'application/octet-stream';
}

// Answers every off-site request from the repo, so tests never reach the network.
async function routeCdn(page) {
  const { readPin, dboxUrl } = await import('../scripts/pin.mjs');
  const pinned = dboxUrl(readPin(), '');
  const errors = [];

  page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => {
    const url = new URL(route.request().url());

    if (url.hostname === 'cdn.jsdelivr.net') {
      if (/^\/(npm\/@dboxjs\/core|gh\/dboxjs\/core)@/.test(url.pathname)) {
        if (!url.href.startsWith(pinned)) {
          const requested = url.pathname.match(/@dboxjs\/core@[^/]+|dboxjs\/core@[^/]+/)[0].replace(/^dboxjs/, '@dboxjs');
          errors.push(`@dboxjs/core ${requested.split('@').pop()} is requested, the pin is ${pinned}`);
          return route.fulfill({ status: 404, body: 'not the pinned dbox' });
        }
        const file = path.join(root, 'vendor', 'dbox', url.href.slice(pinned.length));
        if (fs.existsSync(file)) {
          return route.fulfill({ body: fs.readFileSync(file), contentType: typeOf(file) });
        }
        errors.push(url.href);
        return route.fulfill({ status: 404, body: 'not vendored' });
      }
      const m = url.pathname.match(/^\/npm\/((?:@[^/]+\/)?[^@/]+)@([^/]+)\/(.+)$/);
      if (m) {
        const [, name, ver, file] = m;
        const pkgFile = path.join(root, 'node_modules', name, 'package.json');
        const installed = fs.existsSync(pkgFile) ? JSON.parse(fs.readFileSync(pkgFile, 'utf8')).version : 'not installed';
        if (ver !== installed) {
          errors.push(`${name}@${ver} is pinned, the repo tests ${installed}`);
          return route.fulfill({ status: 404, body: 'version mismatch' });
        }
        const local = path.join(root, 'node_modules', name, file);
        if (fs.existsSync(local)) {
          return route.fulfill({ body: fs.readFileSync(local), contentType: typeOf(local) });
        }
        errors.push(url.href);
        return route.fulfill({ status: 404, body: 'no such file' });
      }
    }

    if (/(^|\.)tile[^/]*\.|tiles?\.|\/\d+\/\d+\/\d+\.(png|jpg)/i.test(url.href) && /\.(png|jpe?g)(\?|$)/i.test(url.pathname)) {
      return route.fulfill({ body: BLANK_TILE, contentType: 'image/png' });
    }

    errors.push(url.href);
    return route.abort();
  });

  return { errors };
}

module.exports = { routeCdn, BLANK_TILE };
