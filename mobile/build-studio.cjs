// Build the offline WebView. No network imports or runtime eval.
const fs = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');
const file = (name) => path.join(__dirname, name);
const read = (name) => fs.readFileSync(file(name), 'utf8');
const engine =
  'BufferGeometry,CatmullRomCurve3,DirectionalLight,DoubleSide,Float32BufferAttribute,Group,HemisphereLight,Mesh,MeshStandardMaterial,OrthographicCamera,Scene,SphereGeometry,TubeGeometry,Vector3,WebGLRenderer,CanvasTexture,SRGBColorSpace';
const contents = [
  'import {' + engine + "} from 'three';const THREE={" + engine + '}',
  read('studio-wearables.js'),
  read('studio-renderer.js'),
].join(';\n');
const code = buildSync({
  stdin: { contents, resolveDir: __dirname },
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2020',
}).outputFiles[0].text;
const portraits = {};
for (const sex of ['Male', 'Female'])
  portraits[sex] =
    'data:image/webp;base64,' +
    fs.readFileSync(file('assets/fitting/face' + sex + '.webp')).toString('base64');
fs.writeFileSync(file('assets/studio.json'), JSON.stringify({ code, portraits }));
fs.copyFileSync(file('node_modules/three/LICENSE'), file('assets/THREE-LICENSE.txt'));
