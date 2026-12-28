import { View, Text } from 'react-native';
import type { Outfit } from './Avatar';
import type { Selection } from './Accessories';
import { wardrobe } from './model';
import { kindOf } from './wearables';
import { s } from './ui';
import { StudioFrame } from './StudioFrame';

export const modes = ['2D', '3D', 'Pixel'] as const;
export type Mode = (typeof modes)[number];

export function Studio({
  look,
  selection,
  pixel,
}: {
  look: Outfit;
  selection: Selection;
  pixel: boolean;
}) {
  const separate = look.mode === 'separates';
  const fit = {
    colour: wardrobe[separate ? look.top : look.dress]?.[3],
    bottom: separate ? wardrobe[look.bottom]?.[3] : null,
    pieces: selection.pieces.map((i) => [kindOf(i), selection.swapped.includes(i.id) ? -1 : 1]),
  };
  const code: string = require('../assets/studio.json').code;
  const style = separate
    ? 'rose'
    : look.dress === 'teal'
      ? 'teal'
      : look.dress === 'rose'
        ? 'rose'
        : 'blue';
  const shoes = ['gold', 'tan', 'white', 'black'].find((k) => k === look.shoe) ?? 'gold';
  // Never pass personal photos, notes, names or IDs into the web view.
  const options = JSON.stringify(fit).replace(/</g, '\\u003c');
  const html = `<!doctype html><html><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
    <style>
      *{box-sizing:border-box}body{margin:0;color:#19517a;font:12px system-ui;
      background:radial-gradient(ellipse at 50% 30%,#fff,#e7f3ff);height:100vh;overflow:hidden}
      canvas{display:block;touch-action:none;height:100%;margin:auto;cursor:grab;position:relative}
      canvas:active{cursor:grabbing}#pixels{image-rendering:pixelated}#${pixel ? 'model' : 'pixels'}{display:none}
      #notice{position:absolute;left:10%;top:40%;width:80%;text-align:center}
      nav{position:absolute;right:8px;bottom:8px;display:grid;gap:6px}
      button,output{border:0;background:#ffffffe6;border-radius:18px;padding:9px;color:#155677;font-weight:600;font-size:12px}
      output{position:absolute;top:10px;left:10px}
      body:before{content:'';position:absolute;bottom:3.5%;left:33%;width:34%;height:5%;background:radial-gradient(ellipse,#233c5d30,transparent 70%)}
    </style></head><body>
    <canvas id="model" aria-label="3D avatar"></canvas><canvas id="pixels" width="64" height="128" aria-label="Pixel avatar"></canvas>
    <output id="degrees"></output>
    <nav><button data-angle="0">Front</button><button data-angle="90">Side</button><button data-angle="180">Back</button></nav>
    <div hidden>
      <input type="range" id="angle" min="-180" max="180" value="-12">
      <input id="tone" value="#b86a48"><input id="look" value="${style}"><input id="shoes" value="${shoes}">
      <button id="save2d"></button><button id="save3d"></button>
    </div>
    <div id="notice"></div>
    <script>globalThis.genieFit=${options};\n${code.replace(/<\/script/gi, '<\\/script')}
    if(!renderer)el('notice').textContent='WebGL 2 is unavailable. Choose 2D to continue.'
    </script></body></html>`;
  return (
    <View style={{ gap: 7 }}>
      <View style={{ borderRadius: 18, overflow: 'hidden', height: 318, backgroundColor: '#eff7ff' }}>
        <StudioFrame html={html} />
      </View>
      <Text style={s.small}>
        Drag to rotate. These are illustrated styles. Use 2D for custom pieces and photos.
      </Text>
    </View>
  );
}
