# dbox docs

Documentation site for [dbox](https://github.com/dboxjs), a d3 v4 chart library. Built with Docusaurus 3.10.2 in docs-only mode and served at https://dboxjs.github.io/docs/.

## Run, build, test

Node 20 or later (CI uses 22; see `.nvmrc`).

```sh
npm install
npm start        # dev server
npm run build    # static site into build/
npm run serve    # serve build/ locally
npm test         # Playwright, against the built site on port 3210
```

`npm test` serves `build/`, so run `npm run build` first.
