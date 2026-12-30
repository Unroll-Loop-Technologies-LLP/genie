import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

const NATIVE = Platform.OS !== 'web';

type StickerProps = {
  size?: number;
  reduced?: boolean;
  autoPlay?: boolean;
};

/**
 * Animated sticker-style Mailbox:
 * rests with coral flag horizontal, opens lid, slides Mango-flap letter in,
 * then squashes slightly and springs the flag UP with a happy blink!
 */
export function MailboxSticker({ size = 84, reduced = false, autoPlay = true }: StickerProps) {
  const flag = useRef(new Animated.Value(0)).current;
  const letterX = useRef(new Animated.Value(-16)).current;
  const letterOpacity = useRef(new Animated.Value(0)).current;
  const lidScaleY = useRef(new Animated.Value(1)).current;
  const bounce = useRef(new Animated.Value(0)).current;
  const running = useRef(false);

  const play = () => {
    if (reduced || running.current) return;
    running.current = true;
    flag.setValue(0);
    letterX.setValue(-16);
    letterOpacity.setValue(0);
    lidScaleY.setValue(1);
    bounce.setValue(0);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(lidScaleY, {
          toValue: 0.14,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: NATIVE,
        }),
        Animated.timing(letterOpacity, {
          toValue: 1,
          duration: 160,
          useNativeDriver: NATIVE,
        }),
        Animated.timing(letterX, {
          toValue: 16,
          duration: 520,
          delay: 120,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: NATIVE,
        }),
      ]),
      Animated.parallel([
        Animated.timing(letterOpacity, {
          toValue: 0,
          duration: 120,
          useNativeDriver: NATIVE,
        }),
        Animated.spring(lidScaleY, {
          toValue: 1,
          friction: 5,
          tension: 120,
          useNativeDriver: NATIVE,
        }),
        Animated.spring(flag, {
          toValue: 1,
          friction: 4,
          tension: 140,
          useNativeDriver: NATIVE,
        }),
        Animated.sequence([
          Animated.timing(bounce, {
            toValue: -4,
            duration: 110,
            useNativeDriver: NATIVE,
          }),
          Animated.spring(bounce, {
            toValue: 0,
            friction: 4,
            useNativeDriver: NATIVE,
          }),
        ]),
      ]),
      Animated.delay(700),
      Animated.timing(flag, {
        toValue: 0,
        duration: 320,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: NATIVE,
      }),
    ]).start(() => {
      running.current = false;
    });
  };

  useEffect(() => {
    if (autoPlay && !reduced) {
      const t = setTimeout(play, 260);
      return () => clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, reduced]);

  const flagRotate = flag.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-90deg'],
  });

  return (
    <Pressable onPress={play} accessibilityLabel="Animated mailbox sticker" hitSlop={8}>
      <Animated.View
        style={{
          width: size,
          height: size,
          transform: [{ translateY: bounce }],
        }}
      >
        <Svg width={size} height={size} viewBox="-4 -4 72 72">
          <Defs>
            <ClipPath id="rn-mb-clip">
              <Path d="M-20 0H28V41H-20Z" />
            </ClipPath>
          </Defs>
          {/* Die-cut sticker border */}
          <G stroke="#FFFFFF" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
            <Rect x="28" y="40" width="9" height="21" rx="3" fill="#FFFFFF" />
            <Path d="M20 14H46C55 14 60 21 60 29V42Q60 45 57 45H17Z" fill="#FFFFFF" />
            <Path d="M4 28C4 19 10 13 18 13S32 19 32 28V42Q32 45 29 45H7Q4 45 4 42Z" fill="#FFFFFF" />
          </G>
          {/* Post */}
          <Rect x="28" y="40" width="9" height="21" rx="3" fill="#925B37" />
          {/* Iris body */}
          <Path d="M20 14H46C55 14 60 21 60 29V42Q60 45 57 45H17Z" fill="#5037DC" />
          <Path d="M4 28C4 19 10 13 18 13S32 19 32 28V42Q32 45 29 45H7Q4 45 4 42Z" fill="#3823B0" />
          <Path d="M8 28C8 21.5 12 17 18 17S28 21.5 28 28V41H8Z" fill="#1B1731" />
          {/* Face */}
          <Ellipse cx="37.3" cy="35.8" rx="2.6" ry="1.7" fill="#FFABC0" opacity="0.7" />
          <Ellipse cx="52.7" cy="35.8" rx="2.6" ry="1.7" fill="#FFABC0" opacity="0.7" />
          <Ellipse cx="39.5" cy="32" rx="2.2" ry="2.8" fill="#1B1731" />
          <Circle cx="40.2" cy="31" r="0.85" fill="#FFFFFF" />
          <Ellipse cx="50.5" cy="32" rx="2.2" ry="2.8" fill="#1B1731" />
          <Circle cx="51.2" cy="31" r="0.85" fill="#FFFFFF" />
          <Path
            d="M42.6 36Q45 38.7 47.4 36"
            fill="none"
            stroke="#1B1731"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          {/* Hinge */}
          <Circle cx="52" cy="21" r="2.7" fill="#FFD15C" />
        </Svg>

        {/* Animated Lid */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size,
            height: size,
            transform: [{ scaleY: lidScaleY }],
          }}
        >
          <Svg width={size} height={size} viewBox="-4 -4 72 72">
            <Path d="M4 28C4 19 9.5 13 17 13S30 19 30 28V42Q30 45 27 45H7Q4 45 4 42Z" fill="#A89CFF" />
            <Path d="M14 24h6" stroke="#3823B0" strokeWidth="3.4" strokeLinecap="round" />
          </Svg>
        </Animated.View>

        {/* Animated Letter */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size,
            height: size,
            opacity: letterOpacity,
            transform: [{ translateX: letterX }],
          }}
        >
          <Svg width={size} height={size} viewBox="-4 -4 72 72">
            <Rect x="1" y="24" width="22" height="15" rx="3" fill="#FFF4DA" stroke="#FFFFFF" strokeWidth="2" />
            <Path d="M2 25l10 8 10-8" fill="none" stroke="#FFD15C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Animated.View>

        {/* Animated Flag (hinged near right edge, rotates UP -90deg) */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size,
            height: size,
            transform: [
              { translateX: (size * (52 + 4)) / 72 - size / 2 },
              { translateY: (size * (21 + 4)) / 72 - size / 2 },
              { rotate: flagRotate },
              { translateX: -(size * (52 + 4)) / 72 + size / 2 },
              { translateY: -(size * (21 + 4)) / 72 + size / 2 },
            ],
          }}
        >
          <Svg width={size} height={size} viewBox="-4 -4 72 72">
            <Path d="M52 21H62" stroke="#FFE5A1" strokeWidth="3.4" strokeLinecap="round" />
            <Path d="M56 15.5H63.5Q65 15.5 65 17V21.5Q65 23 63.5 23H56Z" fill="#FF6B5E" stroke="#FFFFFF" strokeWidth="1.6" />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

function FloatingSticker({
  children,
  size = 76,
  reduced = false,
  tilt = '-3deg',
}: {
  children: React.ReactNode;
  size?: number;
  reduced?: boolean;
  tilt?: string;
}) {
  const bob = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: -5,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: NATIVE,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: NATIVE,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, bob]);

  const onPress = () => {
    if (reduced) return;
    pop.setValue(0.86);
    Animated.spring(pop, {
      toValue: 1,
      friction: 4,
      tension: 140,
      useNativeDriver: NATIVE,
    }).start();
  };

  return (
    <Pressable onPress={onPress} hitSlop={8}>
      <Animated.View
        style={{
          width: size,
          height: size,
          transform: [{ translateY: bob }, { scale: pop }, { rotate: tilt }],
        }}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function PlugBatterySticker({ size = 80, reduced = false }: StickerProps) {
  return (
    <FloatingSticker size={size} reduced={reduced} tilt="-4deg">
      <Svg width={size} height={size} viewBox="-4 -4 72 72">
        <Rect x="10" y="14" width="44" height="38" rx="14" fill="#5037DC" stroke="#FFFFFF" strokeWidth="5.5" />
        <Rect x="22" y="6" width="6" height="10" rx="3" fill="#FFD15C" stroke="#FFFFFF" strokeWidth="2.5" />
        <Rect x="36" y="6" width="6" height="10" rx="3" fill="#FFD15C" stroke="#FFFFFF" strokeWidth="2.5" />
        <Path d="M32 52V60" stroke="#A89CFF" strokeWidth="6" strokeLinecap="round" />
        <Ellipse cx="23" cy="36" rx="2.6" ry="1.7" fill="#FFABC0" opacity="0.7" />
        <Ellipse cx="41" cy="36" rx="2.6" ry="1.7" fill="#FFABC0" opacity="0.7" />
        <Circle cx="25" cy="31" r="2.6" fill="#FFFFFF" />
        <Circle cx="39" cy="31" r="2.6" fill="#FFFFFF" />
        <Path d="M28 38Q32 42 36 38" stroke="#FFD15C" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      </Svg>
    </FloatingSticker>
  );
}

export function ChatBubbleSticker({ size = 78, reduced = false }: StickerProps) {
  return (
    <FloatingSticker size={size} reduced={reduced} tilt="4deg">
      <Svg width={size} height={size} viewBox="-4 -4 72 72">
        <Path
          d="M12 12H52C57 12 60 15 60 20V38C60 43 57 46 52 46H26L14 56V46H12C7 46 4 43 4 38V20C4 15 7 12 12 12Z"
          fill="#5037DC"
          stroke="#FFFFFF"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <Circle cx="22" cy="29" r="3.6" fill="#FFD15C" />
        <Circle cx="32" cy="29" r="3.6" fill="#EFEDFF" />
        <Circle cx="42" cy="29" r="3.6" fill="#FFD15C" />
      </Svg>
    </FloatingSticker>
  );
}

export function CalendarSticker({ size = 84, reduced = false }: StickerProps) {
  return (
    <FloatingSticker size={size} reduced={reduced} tilt="-3deg">
      <Svg width={size} height={size} viewBox="-4 -4 72 72">
        <Rect x="8" y="14" width="48" height="44" rx="12" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="6" />
        <Rect x="8" y="14" width="48" height="44" rx="12" fill="#EFEDFF" />
        <Path d="M8 26V22C8 17.5 11.5 14 16 14H48C52.5 14 56 17.5 56 22V26H8Z" fill="#5037DC" />
        <Rect x="20" y="8" width="6" height="12" rx="3" fill="#FFD15C" stroke="#FFFFFF" strokeWidth="2" />
        <Rect x="38" y="8" width="6" height="12" rx="3" fill="#FFD15C" stroke="#FFFFFF" strokeWidth="2" />
        <Circle cx="24" cy="39" r="2.6" fill="#1B1731" />
        <Circle cx="40" cy="39" r="2.6" fill="#1B1731" />
        <Ellipse cx="20" cy="44" rx="2.5" ry="1.6" fill="#FFABC0" opacity="0.7" />
        <Ellipse cx="44" cy="44" rx="2.5" ry="1.6" fill="#FFABC0" opacity="0.7" />
        <Path d="M27.5 45Q32 49 36.5 45" stroke="#1B1731" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </Svg>
    </FloatingSticker>
  );
}

export function ShieldSticker({ size = 76, reduced = false }: StickerProps) {
  return (
    <FloatingSticker size={size} reduced={reduced} tilt="3deg">
      <Svg width={size} height={size} viewBox="-4 -4 72 72">
        <Path
          d="M32 6L54 14V30C54 45 43 54 32 58C21 54 10 45 10 30V14L32 6Z"
          fill="#5037DC"
          stroke="#FFFFFF"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <Path
          d="M23 32L29 38L42 25"
          fill="none"
          stroke="#FFD15C"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </FloatingSticker>
  );
}

export function MagicLampSticker({ size = 86, reduced = false }: StickerProps) {
  return (
    <FloatingSticker size={size} reduced={reduced} tilt="-3deg">
      <Svg width={size} height={size} viewBox="-4 -4 72 72">
        {/* Golden Sparkle */}
        <Path
          d="M44 4C45.3 9.5 47 11.2 52.5 12.5C47 13.8 45.3 15.5 44 21C42.7 15.5 41 13.8 35.5 12.5C41 11.2 42.7 9.5 44 4Z"
          fill="#FFD15C"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Lamp body */}
        <Path
          d="M12 36C12 28 21 24 31 24C41 24 46 28 50 28L58 24C56 34 48 44 31 44C21 44 12 41 12 36Z"
          fill="#FFD15C"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <Path d="M22 44H40L43 52H19Z" fill="#E8B229" stroke="#FFFFFF" strokeWidth="3.5" strokeLinejoin="round" />
        <Circle cx="31" cy="22" r="4" fill="#5037DC" stroke="#FFFFFF" strokeWidth="2.5" />
        <Circle cx="26" cy="34" r="2.2" fill="#1B1731" />
        <Circle cx="35" cy="34" r="2.2" fill="#1B1731" />
        <Path d="M28 39Q30.5 41.5 33 39" stroke="#1B1731" strokeWidth="2" strokeLinecap="round" fill="none" />
      </Svg>
    </FloatingSticker>
  );
}
