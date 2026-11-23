// Serves build/ the way GitHub Pages does, for the Playwright tests.
//
// docusaurus serve can't be used for them: its static handler has clean URLs
// on, so it answers /docs/examples/<name>/index.html with a redirect to
// /examples/<name>/index, without the base URL, and the example never loads.
// GitHub Pages serves a file at its own path, serves /x from x.html, and
// redirects a folder without its trailing slash to the folder with it.
//
// Usage: node scripts/serve-build.mjs [--port 3000] [--host 127.0.0.1]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { root } from './pin.mjs';

const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const port = Number(arg('--port', 3000));
const host = arg('--host', '127.0.0.1');

const { baseUrl } = createRequire(import.meta.url)(path.join(root, 'docusaurus.config.js'));
const dir = path.join(root, 'build');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile();
const isDir = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isDirectory();

function send(req, res, status, file) {
  res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

function notFound(req, res) {
  const page = path.join(dir, '404.html');
  if (isFile(page)) return send(req, res, 404, page);
  res.writeHead(404).end('not found');
}

http
  .createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch {
      // A malformed escape such as %E0%A4%A: answer it, do not die.
      res.writeHead(400).end('bad request');
      return;
    }
    if (pathname + '/' === baseUrl) {
      res.writeHead(301, { Location: baseUrl });
      return res.end();
    }
    if (!pathname.startsWith(baseUrl)) return notFound(req, res);
    const file = path.join(dir, pathname.slice(baseUrl.length));
    if (file !== dir && !file.startsWith(dir + path.sep)) return notFound(req, res);

    if (isFile(file)) return send(req, res, 200, file);
    if (isFile(file + '.html')) return send(req, res, 200, file + '.html');
    if (isDir(file) && isFile(path.join(file, 'index.html'))) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { Location: encodeURI(pathname + '/') });
        return res.end();
      }
      return send(req, res, 200, path.join(file, 'index.html'));
    }
    return notFound(req, res);
  })
  .listen(port, host, () => console.log(`build/ at http://${host}:${port}${baseUrl}`));
