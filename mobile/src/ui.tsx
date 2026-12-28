import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, {
  Defs,
  LinearGradient as Gradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { symbols, type SymbolName } from './symbols';

export const c = {
  ink: '#191C20',
  muted: '#404750',
  blue: '#005284',
  slate: '#48617A',
  sky: '#C6DFFD',
  warm: '#774100',
  amber: '#9A5600',
  white: '#ffffff',
  rule: '#C0C7D166',
};
export const shadow = '0px 12px 28px -8px rgba(0,82,132,0.14)';
const headline = { fontFamily: 'Headline', color: c.ink };
const label = { fontFamily: 'Medium', color: c.ink };
export const s = StyleSheet.create({
  page: { ...headline, fontSize: 24, lineHeight: 30, letterSpacing: -0.25 },
  large: { ...headline, fontSize: 28, lineHeight: 34, letterSpacing: -0.35 },
  metric: { ...headline, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  room: { ...headline, fontSize: 16, lineHeight: 22, letterSpacing: -0.1 },
  body: { fontFamily: 'Regular', fontSize: 14, lineHeight: 20, color: c.ink },
  small: { fontFamily: 'Regular', fontSize: 12, lineHeight: 17, letterSpacing: 0.1, color: c.muted },
  title: { ...label, fontSize: 14, lineHeight: 20 },
  label: { ...label, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  tag: { ...label, fontSize: 12, lineHeight: 14, letterSpacing: 0.6, color: c.slate },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  glass: {
    borderWidth: 1,
    borderColor: '#FFFFFFEB',
    backgroundColor: '#FFFFFFB3',
    borderRadius: 22,
    boxShadow: shadow,
  },
  pill: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignItems: 'center',
    borderRadius: 60,
  },
  divider: { borderTopWidth: 1, borderColor: c.rule },
});
export function Icon({
  name,
  size = 20,
  color = c.blue,
}: {
  name: SymbolName;
  size?: number;
  color?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 -960 960 960"
      accessible={Platform.OS === 'web' ? undefined : false}
    >
      <Path d={symbols[name]} fill={color} />
    </Svg>
  );
}
export function Tap({
  onPress,
  children,
  style,
  label,
  testID,
}: {
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  label?: string;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={3}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.72, transform: [{ scale: 0.98 }] }]}
    >
      {children}
    </Pressable>
  );
}
export type Tone = 'blue' | 'warm' | 'sky' | 'slate';
export function Badge({
  name,
  tone = 'blue',
  box = 40,
  size = 20,
  square = false,
}: {
  name: SymbolName;
  tone?: Tone;
  box?: number;
  size?: number;
  square?: boolean;
}) {
  const [backgroundColor, color] = {
    blue: ['#0052841A', c.blue],
    warm: ['#9A56001A', c.amber],
    sky: ['#C6DFFDBF', c.blue],
    slate: ['#C6DFFDB3', c.slate],
  }[tone];
  return (
    <View
      style={[
        s.center,
        { width: box, height: box, borderRadius: square ? 18 : box / 2, backgroundColor },
      ]}
    >
      <Icon name={name} size={size} color={color} />
    </View>
  );
}
export function Round({
  name,
  onPress,
  label,
}: {
  name: SymbolName;
  onPress: () => void;
  label: string;
}) {
  return (
    <Tap label={label} onPress={onPress} style={[s.center, s.glass, { width: 44, height: 44 }]}>
      <Icon name={name} color={c.ink} />
      {name === 'notifications' && (
        <View
          style={{
            position: 'absolute',
            top: 9,
            right: 9,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: c.amber,
            borderWidth: 1,
            borderColor: c.white,
          }}
        />
      )}
    </Tap>
  );
}
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={[s.tag, { paddingLeft: 4, color: c.muted }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}
export function Row({
  icon,
  title,
  note,
  tone,
  index = 0,
  onPress,
}: {
  icon: SymbolName;
  title: string;
  note?: string;
  tone?: Tone;
  index?: number;
  onPress: () => void;
}) {
  return (
    <Tap label={title} onPress={onPress} style={[s.row, index > 0 && s.divider, { paddingVertical: 12 }]}>
      <Badge name={icon} tone={tone} size={18} box={32} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.title}>{title}</Text>
        {!!note && <Text style={s.small}>{note}</Text>}
      </View>
      <Icon name="chevron_right" size={18} color={c.slate} />
    </Tap>
  );
}

export const Motion = createContext(false);
export function useMotion() {
  const [motion, set] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (live) set(!v);
      })
      .catch(() => {
        if (live) set(false);
      });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => set(!v));
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return motion;
}
export const driver = Platform.OS !== 'web';
export function useFloat(ms: number) {
  const motion = useContext(Motion);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!motion) {
      v.setValue(0);
      return;
    }
    const step = (toValue: number) =>
      Animated.timing(v, {
        toValue,
        duration: ms / 2,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: driver,
        isInteraction: false,
      });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
    loop.start();
    return () => loop.stop();
  }, [ms, v, motion]);
  return v;
}
export function Rise({
  n = 0,
  children,
  style,
}: {
  n?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const motion = useContext(Motion);
  const v = useRef(new Animated.Value(motion ? 0 : 1)).current;
  useEffect(() => {
    if (!motion) {
      v.setValue(1);
      return;
    }
    const a = Animated.timing(v, {
      toValue: 1,
      delay: n === -1 ? 120 : n ? 50 + (n - 1) * 60 : 0,
      duration: n === -1 ? 600 : n ? 560 : 520,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: driver,
    });
    a.start();
    return () => a.stop();
  }, [v, motion, n]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v,
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [n === -1 ? 24 : 14, 0] }) },
            { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
function Mist({ style, tint, reverse = false }: { style: ViewStyle; tint: string; reverse?: boolean }) {
  const v = useFloat(reverse ? 18000 : 14000);
  const id = 'fog' + useId().replace(/[^a-z0-9]/gi, '');
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          transform: [
            { translateX: Animated.multiply(v, reverse ? -16 : 18) },
            { translateY: Animated.multiply(v, reverse ? -12 : 14) },
            { scale: Animated.add(1, Animated.multiply(v, 0.06)) },
          ],
        },
        style,
      ]}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id}>
            <Stop stopColor={tint} offset="0" />
            <Stop stopColor={tint} stopOpacity={0} offset="1" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={'url(#' + id + ')'} />
      </Svg>
    </Animated.View>
  );
}
export function Backdrop() {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: '#F7F9FF', overflow: 'hidden' }]}
    >
      <LinearGradient
        style={StyleSheet.absoluteFill}
        colors={['#F7F9FF', '#E1EDFE', '#C8DDEF']}
        locations={[0, 0.45, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <Mist tint="#0E6BA8" style={{ width: 440, height: 440, top: -172, left: -156, opacity: 0.22 }} />
      <Mist
        reverse
        tint={c.sky}
        style={{ width: 410, height: 410, top: 147, right: -141, opacity: 0.7 }}
      />
      <Mist tint={c.amber} style={{ width: 390, height: 390, bottom: 13, left: -51, opacity: 0.16 }} />
    </View>
  );
}
export const tabs = ['Home', 'Spaces', 'Add', 'Ask AI', 'Profile'] as const;
export type Tab = (typeof tabs)[number];
function DockButton({
  index,
  active,
  focus,
  setFocus,
  onPress,
}: {
  index: number;
  active: boolean;
  focus: number;
  setFocus: (i: number) => void;
  onPress: () => void;
}) {
  const motion = useContext(Motion);
  const v = useRef(new Animated.Value(0)).current;
  const distance = focus < 0 ? 5 : Math.abs(focus - index);
  useEffect(() => {
    const a = Animated.spring(v, {
      toValue: !motion ? 0 : distance === 0 ? 1 : distance === 1 ? 0.45 : 0,
      useNativeDriver: driver,
      speed: 30,
      bounciness: 4,
    });
    a.start();
    return () => a.stop();
  }, [distance, motion, v]);
  const name: SymbolName = (
    [
      active ? 'home-fill' : 'home',
      active ? 'grid_view-fill' : 'grid_view',
      'add',
      active ? 'auto_awesome-fill' : 'auto_awesome',
      'person',
    ] as const
  )[index];
  return (
    <Pressable
      accessibilityLabel={tabs[index]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onHoverIn={() => setFocus(index)}
      onHoverOut={() => setFocus(-1)}
      onPressIn={() => setFocus(index)}
      onPressOut={() => setFocus(-1)}
      onPress={onPress}
      style={[s.center, { flex: 1, height: 56, top: [10, 0, -6, 0, 10][index] }]}
    >
      <Animated.View
        style={[
          s.center,
          {
            width: 44,
            height: 44,
            transform: [
              { translateY: Animated.multiply(v, -6) },
              { scale: Animated.add(1, Animated.multiply(v, 0.26)) },
            ],
          },
          index === 2 && {
            backgroundColor: c.blue,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: c.white,
            boxShadow: '0px 8px 18px rgba(0,82,132,.28)',
          },
        ]}
      >
        <Icon
          name={name}
          size={index === 2 || index === 0 ? 24 : 23}
          color={index === 2 ? c.white : active ? c.blue : c.slate}
        />
        {active && (
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              width: 32,
              height: 4,
              borderRadius: 4,
              backgroundColor: c.blue,
              boxShadow: '0px 0px 9px #00528477',
              transform: [{ rotate: (index - 2) * 5 + 'deg' }],
            }}
          />
        )}
      </Animated.View>
    </Pressable>
  );
}
export function Dock({ active, select }: { active: Tab; select: (tab: Tab) => void }) {
  const [focus, setFocus] = useState(-1);
  return (
    <Rise
      n={-1}
      style={{
        position: 'absolute',
        bottom: 0,
        width: '100%',
        height: 92,
        justifyContent: 'center',
        pointerEvents: 'box-none',
      }}
    >
      <Svg
        width="100%"
        height={92}
        style={StyleSheet.absoluteFill}
        viewBox="0 0 430 92"
        preserveAspectRatio="none"
        pointerEvents="none"
      >
        <Defs>
          <Gradient id="arch" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="white" stopOpacity={0.98} />
            <Stop offset=".55" stopColor="#F4FAFF" stopOpacity={0.98} />
            <Stop offset="1" stopColor={c.sky} stopOpacity={0.96} />
          </Gradient>
        </Defs>
        <Path d="M0 31.3 Q215 -1.8 430 31.3 L430 88.3 Q215 57 0 88.3Z" fill="url(#arch)" />
        <Path d="M0 31.3 Q215 -1.8 430 31.3" stroke="white" strokeWidth={1.5} fill="none" />
        <Path d="M0 88.3 Q215 57 430 88.3" stroke={c.blue} strokeOpacity={0.14} fill="none" />
      </Svg>
      <View style={{ flexDirection: 'row', paddingHorizontal: 12 }}>
        {tabs.map((tab, i) => (
          <DockButton
            key={tab}
            index={i}
            active={active === tab}
            focus={focus}
            setFocus={setFocus}
            onPress={() => select(tab)}
          />
        ))}
      </View>
    </Rise>
  );
}
