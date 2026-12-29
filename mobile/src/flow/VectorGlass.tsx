import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import type { SceneState } from './timeline';
import { clamp } from './math';

export type GlassProps = { frame: SceneState; scale: number };
// Sample the top edge of the shader's smooth union for native SVG and WebGL fallback.
function contour({ x, rise, sx }: SceneState) {
  const sy = 1 + (sx - 1) * 0.35;
  let path = 'M136 584';
  for (let px = 138; px <= 942; px += 3) {
    const corner = Math.max(0, Math.abs(px - 540) - 358);
    const edge = 584 - Math.sqrt(46 * 46 - corner * corner);
    let lo = 470,
      hi = edge;
    const dx = (px - x) / sx;
    if (Math.abs(dx) < 84)
      for (let k = 0; k < 10; k++) {
        const y = (lo + hi) * 0.5,
          bar = Math.hypot(corner, 584 - y) - 46,
          bead = (Math.hypot(dx, (y - 572 + 46 * rise) * sy) - 46) / sy;
        const h = clamp(0.5 + (0.5 * (bead - bar)) / 38);
        if (bead + (bar - bead) * h - 38 * h * (1 - h) > 0) lo = y;
        else hi = y;
      }
    if (corner > 0 || px === 183 || px === 897 || Math.abs(dx) < 92)
      path += 'L' + px + ' ' + hi.toFixed(1);
  }
  return path + 'L944 584V616A46 46 0 0 1 898 662H182A46 46 0 0 1 136 616Z';
}
export function VectorGlass({ frame, scale }: GlassProps) {
  const d = contour(frame),
    { x, rise, sx, acc, tap, sw } = frame;
  const tint = 'rgb(' + acc.map((v) => Math.floor(v * 255)).join(',') + ')';
  const y = 572 - 46 * rise;
  return (
    <Svg
      style={{ position: 'absolute', left: 0, top: 0 }}
      pointerEvents="none"
      width={880 * scale}
      height={224 * scale}
      viewBox="100 460 880 224"
    >
      <Defs>
        <ClipPath id="dockCut">
          <Path d={d} />
        </ClipPath>
        <LinearGradient id="dockBase" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset=".38" stopColor="#F7FCFF" />
          <Stop offset=".73" stopColor="#E0EFFF" />
          <Stop offset="1" stopColor="#C6DFFD" />
        </LinearGradient>
        <LinearGradient id="dockEdge" x1="0%" y1="30%" x2="8%" y2="100%">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity=".91" />
          <Stop offset=".5" stopColor="#F5FAFF" stopOpacity=".42" />
          <Stop offset="1" stopColor="#8BB7D5" stopOpacity=".45" />
        </LinearGradient>
        <RadialGradient id="dockAccent" cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor={tint} stopOpacity=".63" />
          <Stop offset=".22" stopColor={tint} stopOpacity=".39" />
          <Stop offset=".56" stopColor={tint} stopOpacity=".24" />
          <Stop offset="1" stopColor={tint} stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="dockSweep">
          <Stop offset="0" stopColor="white" stopOpacity="0" />
          <Stop offset=".5" stopColor="white" stopOpacity=".46" />
          <Stop offset="1" stopColor="white" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={d} fill="url(#dockBase)" fillOpacity={0.79} />
      <G clipPath="url(#dockCut)">
        <Ellipse cx={x} cy={y + 22} rx={240 * sx} ry={195} fill="url(#dockAccent)" />
        <Ellipse cx={x - 14} cy={y - 21} rx={9} ry={3.8} fill="#ffffffbb" opacity={rise} />
        {tap[1] >= 0 && tap[1] < 0.45 && (
          <Circle
            cx={tap[0]}
            cy={600}
            r={20 + tap[1] * 90}
            stroke="#005284"
            strokeOpacity={0.52 * (1 - tap[1] / 0.45)}
            strokeWidth={4}
            fill="none"
          />
        )}
        {sw > 0 && sw < 1 && (
          <Rect
            x={70 + 808 * sw}
            y={460}
            width={132}
            height={215}
            fill="url(#dockSweep)"
            opacity={Math.sin(Math.PI * sw)}
          />
        )}
      </G>
      <Path d={d} stroke="url(#dockEdge)" strokeWidth={3.3} fill="none" />
    </Svg>
  );
}
