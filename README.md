# dbox docs

Documentation site for [dbox](https://github.com/dboxjs), a d3 v4 chart library. Built with Docusaurus 3.10.2 in docs-only mode and served at https://dboxjs.github.io/docs/.

## Run, build, test

Node 20 or later (CI uses 22; see `.nvmrc`).

```sh
npm install
npm start        # dev server
npm run build    # static site into build/
npm run serve    # serve build/ as GitHub Pages does, at http://127.0.0.1:3000/docs/ (--port, --host)
npm test         # Playwright, against the built site on port 3210
```

`npm test` runs the same `npm run serve`, on port 3210, so run `npm run build` first. `docusaurus serve` is not used: it redirects the examples' own URLs without the base URL.
