#!/bin/sh
# Rebuild ../coach3d.js. Needs: npm i three esbuild
cd "$(dirname "$0")/.." && npx esbuild src/coach3d.js --bundle --minify --format=iife --outfile=coach3d.js
