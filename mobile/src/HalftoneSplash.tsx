import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const SIZE = 220;
const CENTER = SIZE / 2;
const SPACING = 16;

type Dot = { key: string; x: number; y: number; dist: number; inner: boolean };

export function HalftoneSplash({ ready }: { ready: boolean }) {
  const [gone, setGone] = useState(false);
  const [phase, setPhase] = useState(0);
  const [reduced, setReduced] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  const dots = useMemo<Dot[]>(() => {
    const out: Dot[] = [];
    for (let y = SPACING; y < SIZE; y += SPACING) {
      for (let x = SPACING; x < SIZE; x += SPACING) {
        const dist = Math.hypot(x - CENTER, y - CENTER);
        if (dist < 32 || dist > 98) continue;
        out.push({ key: `${x}-${y}`, x, y, dist, inner: dist < 58 });
      }
    }
    return out;
  }, []);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduced)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (reduced || gone) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 450,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 450,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();

    let raf = 0;
    const start = Date.now();
    const tick = () => {
      setPhase((Date.now() - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      loop.stop();
      cancelAnimationFrame(raf);
    };
  }, [reduced, gone, pulse]);

  useEffect(() => {
    if (!ready) return;
    const delay = reduced ? 120 : 950;
    const timer = setTimeout(() => {
      Animated.timing(fade, {
        toValue: 0,
        duration: reduced ? 120 : 380,
        easing: Easing.out(Easing.ease),
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => setGone(true));
    }, delay);
    return () => clearTimeout(timer);
  }, [ready, reduced, fade]);

  if (gone) return null;

  return (
    <Animated.View
      pointerEvents={ready ? 'none' : 'auto'}
      accessibilityLabel="Loading Genie"
      style={[styles.overlay, { opacity: fade }]}
    >
      <View style={styles.stage}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} style={StyleSheet.absoluteFill}>
          {dots.map((d) => {
            const wave = reduced ? 0.65 : Math.sin(d.dist * 0.085 - phase * 5.2) * 0.5 + 0.5;
            const falloff = Math.max(0.15, 1 - (d.dist - 32) / 68);
            const r = 1.2 + wave * 2.8 * falloff;
            const opacity = d.inner ? 0.38 + wave * 0.62 : 0.22 + wave * 0.68 * falloff;
            return (
              <Circle
                key={d.key}
                cx={d.x}
                cy={d.y}
                r={r}
                fill={d.inner ? '#FFD15C' : '#5037DC'}
                opacity={opacity}
              />
            );
          })}
        </Svg>
        <Animated.View style={{ transform: [{ scale: pulse }] }}>
          <Svg width={52} height={52} viewBox="0 0 100 100">
            <Path
              fill="#5037DC"
              fillRule="evenodd"
              d="M15 52C15 35 27 23 44 21C53 20 60 16 64 9C65 7 68 8 68 10C69 15 67 21 64 25C77 30 85 40 85 53L50 66ZM34 40a4.1 4.1 0 0 1 8.2 0v8a4.1 4.1 0 0 1-8.2 0ZM56 40a4.1 4.1 0 0 1 8.2 0v8a4.1 4.1 0 0 1-8.2 0Z"
            />
            <Path
              fill="#FFD15C"
              transform="translate(83 20) scale(1.1)"
              d="M-1-9Q0-11 1-9C2-4 4-2 9-1Q11 0 9 1C4 2 2 4 1 9Q0 11-1 9C-2 4-4 2-9 1Q-11 0-9-1C-4-2-2-4-1-9Z"
            />
            <Path
              fill="#FFD15C"
              d="M10 59Q10 56 13 57L50 71L87 57Q90 56 90 59L87 79Q86 83 82 84L54 95Q50 97 46 95L18 84Q14 83 13 79Z"
            />
            <Path
              fill="#FFAA37"
              d="M50 71L87 57Q90 56 90 59L87 79Q86 83 82 84L54 95Q52 96 50 96Z"
            />
          </Svg>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    backgroundColor: '#FAF9F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
