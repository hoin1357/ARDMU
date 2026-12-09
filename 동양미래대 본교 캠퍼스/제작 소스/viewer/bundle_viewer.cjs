const { buildSync } = require('esbuild');

function bundleViewer(walking) {
  const entry = walking
    ? "import {startMap} from './scene.js';import {createPlayer} from './player.js';startMap(createPlayer);"
    : "import {startMap} from './scene.js';startMap();";
  return buildSync({
    stdin: { contents: entry, resolveDir: __dirname, sourcefile: 'campus-viewer.js' },
    bundle: true, write: false, format: 'iife', target: 'es2020', minify: true, legalComments: 'inline',
  }).outputFiles[0].text;
}
module.exports = { bundleViewer };
