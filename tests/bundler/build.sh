#!/bin/sh
# Bundles entry.js, with its imports, into bundle.js, which index.html loads.
# --alias:d3=...: dbox require()s d3, and esbuild then takes d3's Node build
# (its main file), which fails on Node-only modules; this is the browser build.
npx esbuild entry.js --bundle --format=iife --alias:d3=d3/build/d3.js --outfile=bundle.js "$@"
