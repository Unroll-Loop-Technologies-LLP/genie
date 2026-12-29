import { useProfile } from './AvatarContext';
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
  const { profile, dimensions } = useProfile();
  const fit = {
    head: require('../assets/heads.json')[profile.sex],
    portrait: profile.face ? undefined : require('../assets/studio.json').portraits[profile.sex],
    sex: profile.sex,
    dimensions,
    face: profile.face,
    style: separate ? look.top : look.dress,
    pants: look.bottom,
    shoes: look.shoe,
    pixel,
    colour: wardrobe[separate ? look.top : look.dress]?.[3],
    bottom: separate ? wardrobe[look.bottom]?.[3] : null,
    pieces: selection.pieces.map((i) => [kindOf(i), selection.swapped.includes(i.id) ? -1 : 1]),
  };
  const code: string = require('../assets/studio.json').code;
  // Only the local portrait crop and style options reach the sandbox.
  const options = JSON.stringify(fit).replace(/</g, '\\u003c');
  const html = `<!doctype html><html><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
    <style>
      *{box-sizing:border-box}body{margin:0;color:#19517a;font:12px system-ui;
      background:radial-gradient(ellipse at 50% 30%,#fff,#e7f3ff);height:100vh;overflow:hidden}
      canvas{display:block;touch-action:none;height:100%;margin:auto;cursor:grab;position:relative}
      canvas:active{cursor:grabbing}#pixels{image-rendering:pixelated}#${pixel ? 'model' : 'pixels'}{display:none}
      #notice{position:absolute;left:10%;top:40%;width:80%;text-align:center}
      nav{position:absolute;right:8px;bottom:8px;display:grid;gap:6px}
      button,output{border:0;background:#ffffffe6;border-radius:18px;padding:9px;color:#155677;font-weight:600;font-size:12px}
      output{position:absolute;top:10px;left:10px}
      body:before{content:'';position:absolute;bottom:.4%;left:33%;width:34%;height:5.6%;background:radial-gradient(ellipse,#233c5d30,transparent 70%)}
    </style></head><body>
    <canvas id="model" aria-label="3D avatar"></canvas><canvas id="pixels" width="64" height="128" aria-label="Pixel avatar"></canvas>
    <output id="degrees"></output>
    <nav><button data-angle="0">Front</button><button data-angle="90">Side</button><button data-angle="180">Back</button></nav>
    <div hidden>
      <input type="range" id="angle" min="-180" max="180" value="-18">
    </div>
    <div id="notice"></div>
    <script>globalThis.genieFit=${options};\n${code.replace(/<\/script/gi, '<\\/script')}
    </script></body></html>`;
  return (
    <View style={{ gap: 7 }}>
      <View style={{ borderRadius: 18, overflow: 'hidden', height: 390, backgroundColor: '#eff7ff' }}>
        <StudioFrame html={html} />
      </View>
      <Text style={s.small}>Drag to turn. Use 2D for your own clothing photos.</Text>
    </View>
  );
}
