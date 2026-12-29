import { useContext, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import { Motion, s, c } from '../ui';
import { XS } from './geometry';
import { clamp } from './math';
import { moveLength, state, type Move } from './timeline';
import { Glass } from './Glass';

const tabs = ['Home', 'Spaces', 'Add', 'Ask Genie', 'Profile'] as const;
export type Tab = (typeof tabs)[number];
// Short, individually stroked paths keep the redraw visible on small screens.
const artwork = [
  ['M5 19L22 5L39 19V36Q39 39 36 39H28V25H16V39H8Q5 39 5 36Z'],
  ['M6 6H18V18H6Z', 'M26 6H38V18H26Z', 'M6 26H18V38H6Z', 'M26 26H38V38H26Z'],
  ['M22 6V38', 'M6 22H38'],
  [
    'M18 7Q20 23 34 24Q20 26 18 40Q16 26 3 24Q16 22 18 7Z',
    'M33 3Q34 11 41 12Q34 13 33 20Q32 13 25 12Q32 11 33 3Z',
  ],
  ['M22 5A8 8 0 1 1 21.99 5', 'M6 39C6 20 38 20 38 39'],
];
const still = (i: number) => state(10, [{ a: i, b: i, ts: 0, d: 1 }]);
function useBead(target: number) {
  const animate = useContext(Motion);
  const [frame, paint] = useState(() => still(target));
  const current = useRef(target);
  const pending = useRef(target);
  const move = useRef<Move | null>(null);
  const raf = useRef(0);
  useEffect(() => {
    pending.current = target;
    function step(now: number) {
      const t = now / 1000;
      let m = move.current;
      const a = current.current,
        b = pending.current;
      if (a !== b && (!m || t >= m.ts + m.d)) {
        m = { a, b, d: moveLength(Math.abs(a - b)), ts: t };
        move.current = m;
        current.current = b;
      }
      if (m && t < m.ts + m.d + 0.92) {
        paint(state(t, [m]));
        raf.current = requestAnimationFrame(step);
      } else {
        move.current = null;
        paint(still(b));
      }
    }
    if (!animate) {
      move.current = null;
      current.current = target;
      paint(still(target));
    } else if (move.current || current.current !== target) raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [target, animate]);
  return frame;
}

export function Dock({ active, select }: { active: Tab; select: (v: Tab) => void }) {
  const { width } = useWindowDimensions();
  const scale = Math.min(width, 430) / 880;
  const frame = useBead(tabs.indexOf(active));
  const [focus, setFocus] = useState(-1);
  const glow = c.sky;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', bottom: 5, width: '100%', height: 224 * scale }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 38 * scale,
          right: 38 * scale,
          top: 80 * scale,
          height: 120 * scale,
          borderRadius: 49 * scale,
          backgroundColor: '#eaf5ff6b',
          boxShadow: '0px 8px 15px -4px rgba(0,72,121,0.24), 0px 2px 4px rgba(0,82,132,0.09)',
        }}
      >
        <BlurView
          intensity={42}
          tint="light"
          style={{ flex: 1, borderRadius: 49 * scale, overflow: 'hidden' }}
        />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: (frame.x - 165) * scale,
          top: 64 * scale,
          width: 130 * scale,
          height: 120 * scale,
          backgroundColor: glow,
          borderRadius: 45,
          opacity: 0.36,
          boxShadow: '0px 3px 27px 7px ' + glow,
        }}
      />
      <Glass frame={frame} scale={scale} />
      {tabs.map((name, i) => {
        const lift = Math.pow(clamp(1 - Math.abs(frame.x - XS[i]) / 96), 1.5) * clamp(frame.rise);
        const opacity = Math.pow(clamp((lift - 0.55) / 0.45), 1.5);
        const draw = frame.cur === i ? frame.draw : 1;
        const add = i === 2;
        const size = (add ? 90 : 52) * scale * (1 + lift * (add ? -0.16 : 0.08));
        return (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ selected: active === name }}
            aria-current={active === name ? 'page' : undefined}
            onFocus={(e) => {
              const el = e.target as unknown as { matches?: (query: string) => boolean };
              if (el.matches?.(':focus-visible') ?? true) setFocus(i);
            }}
            onBlur={() => setFocus(-1)}
            onPress={() => select(name)}
            style={{
              position: 'absolute',
              left: (XS[i] - 175) * scale,
              top: active === name ? 18 * scale : 72 * scale,
              width: 150 * scale,
              bottom: 16 * scale,
              alignItems: 'center',
            }}
          >
            {({ pressed }) => (
              <>
                {focus === i && (
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 5 * scale,
                      height: 124 * scale,
                      width: '100%',
                      borderRadius: 22,
                      borderWidth: 1,
                      borderColor: '#00528477',
                    }}
                  />
                )}
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    bottom: (68 + 72 * lift) * scale - size / 2,
                    width: size,
                    height: size,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? 0.73 : 1,
                    ...(add && {
                      backgroundColor: c.blue,
                      borderRadius: size / 2,
                      borderWidth: 1,
                      borderColor: '#ffffffed',
                      boxShadow: '0px 5px 10px rgba(0,82,132,.23)',
                    }),
                  }}
                >
                  <Svg
                    width={add ? size * 0.61 : size}
                    height={add ? size * 0.61 : size}
                    viewBox="0 0 44 44"
                  >
                    {artwork[i].map((d, k) => (
                      <Path
                        key={k}
                        d={d}
                        fill="none"
                        stroke={add ? c.white : lift > 0.25 || pressed ? c.blue : c.slate}
                        strokeLinejoin="round"
                        strokeWidth={lift > 0.25 ? 3.7 : 3.1}
                        strokeLinecap="round"
                        strokeDasharray={[170, 170]}
                        strokeDashoffset={170 * (1 - draw)}
                      />
                    ))}
                  </Svg>
                </View>
                <Text
                  pointerEvents="none"
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  style={[
                    s.label,
                    {
                      position: 'absolute',
                      bottom: (54 - 9 * (1 - opacity)) * scale,
                      fontSize: Math.max(11, 26 * scale),
                      lineHeight: 32 * scale,
                      opacity: opacity * 0.98,
                      color: c.blue,
                    },
                  ]}
                >
                  {name}
                </Text>
              </>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
