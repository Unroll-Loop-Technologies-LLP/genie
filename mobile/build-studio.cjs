// Package the same offline renderer as the standalone avatar studio.
const fs = require('node:fs');
const path = require('node:path');
const studio = path.resolve(__dirname, '../docs/product/avatar-lab');
const read = (name) => fs.readFileSync(path.join(studio, name), 'utf8');
const code = [
  read('three-local.js'),
  fs.readFileSync(path.join(__dirname, 'studio-wearables.js'), 'utf8'),
  'globalThis.genieFit.equip= equip',
  fs.readFileSync(path.join(__dirname, 'studio-renderer.js'), 'utf8'),
].join(';\n');
fs.writeFileSync(path.join(__dirname, 'assets/studio.json'), JSON.stringify({ code }));
fs.copyFileSync(
  path.join(studio, 'THREE-LICENSE.txt'),
  path.join(__dirname, 'assets/THREE-LICENSE.txt'),
);
