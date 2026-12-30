import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarSticker,
  ChatBubbleSticker,
  MagicLampSticker,
  MailboxSticker,
  PlugBatterySticker,
  ShieldSticker,
} from './CuteStickers';

const STORAGE_KEY = 'genie.onboarding.v1';
const NATIVE = Platform.OS !== 'web';

const TOTAL_BEATS = 6;

const TRY_PROMPTS = [
  {
    chip: 'मेरा चार्जर कहाँ है?',
    reply: 'Front pocket of your blue backpack · Confirmed yesterday, 8:15 pm',
  },
  {
    chip: "Where's my camera?",
    reply: 'Office · Top Shelf with 2 NP-FZ100 spare batteries · Confirmed',
  },
  {
    chip: 'Warranties expiring?',
    reply: 'Sony A7 IV Kit warranty valid until 2028-02-25 · Receipt saved',
  },
];

export async function resetOnboarding() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export function OnboardingStory({ ready }: { ready: boolean }) {
  const [checked, setChecked] = useState(false);
  const [visible, setVisible] = useState(false);
  const [beat, setBeat] = useState(0);
  const [tryIdx, setTryIdx] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduced)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (!alive) return;
        setVisible(value !== 'done');
        setChecked(true);
      })
      .catch(() => {
        if (!alive) return;
        setVisible(false);
        setChecked(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!visible || reduced) {
      slide.setValue(0);
      return;
    }
    slide.setValue(18);
    Animated.spring(slide, {
      toValue: 0,
      friction: 7,
      tension: 90,
      useNativeDriver: NATIVE,
    }).start();
  }, [beat, visible, reduced, slide]);

  const finish = () => {
    AsyncStorage.setItem(STORAGE_KEY, 'done').catch(() => {});
    Animated.timing(fade, {
      toValue: 0,
      duration: reduced ? 60 : 220,
      easing: Easing.out(Easing.ease),
      useNativeDriver: NATIVE,
    }).start(() => setVisible(false));
  };

  if (!ready || !checked || !visible) return null;

  const go = (next: number) => setBeat(Math.max(0, Math.min(TOTAL_BEATS - 1, next)));

  return (
    <Animated.View
      accessibilityViewIsModal
      style={[styles.overlay, { opacity: fade }]}
    >
      <LinearGradient
        colors={['#FAF9F6', '#EFEDFF', '#FAF9F6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.topbar}>
        <View style={styles.dots} accessibilityRole="tablist">
          {Array.from({ length: TOTAL_BEATS }).map((_, i) => (
            <Pressable
              key={i}
              onPress={() => go(i)}
              accessibilityLabel={`Step ${i + 1} of ${TOTAL_BEATS}`}
              hitSlop={8}
              style={[styles.dot, i === beat && styles.dotActive]}
            />
          ))}
        </View>
        <Pressable
          onPress={finish}
          accessibilityRole="button"
          accessibilityLabel="Skip"
          style={styles.skipBtn}
        >
          <Text style={styles.skipText}>Skip →</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.stage, { transform: [{ translateY: slide }] }]}>
          {beat === 0 && (
            <View style={styles.center}>
              <PlugBatterySticker size={96} reduced={reduced} />
              <View style={styles.slabStack}>
                <View style={[styles.slab, styles.slabPaper, { transform: [{ rotate: '-2deg' }] }]}>
                  <Text style={styles.slabTextInk}>You just bought it.</Text>
                </View>
                <View style={[styles.slab, styles.slabInk, { transform: [{ rotate: '1.5deg' }] }]}>
                  <Text style={styles.slabTextLight}>You kept it safe.</Text>
                </View>
                <View style={[styles.slab, styles.slabMango, { transform: [{ rotate: '-1deg' }] }]}>
                  <Text style={styles.slabTextInk}>Wait… where did it go?</Text>
                </View>
              </View>
              <Text style={styles.caption}>
                Chargers vanish into backpacks. Warranties hide in old bills. Pantry packs run out
                right before dinner.
              </Text>
              <View style={styles.pillRow}>
                {['65W Charger', 'Spare battery', 'Warranty PDF', 'Travel adapter'].map((p) => (
                  <View key={p} style={styles.pill}>
                    <Text style={styles.pillText}>{p}</Text>
                  </View>
                ))}
              </View>
              <Pressable style={styles.btnIris} onPress={() => go(1)}>
                <Text style={styles.btnIrisText}>Ask Genie instead →</Text>
              </Pressable>
            </View>
          )}

          {beat === 1 && (
            <View style={styles.center}>
              <ChatBubbleSticker size={90} reduced={reduced} />
              <View style={styles.slabStack}>
                <View style={[styles.slab, styles.slabPaper, { transform: [{ rotate: '1.5deg' }] }]}>
                  <Text style={styles.slabTextInk}>No folders to dig.</Text>
                </View>
                <View style={[styles.slab, styles.slabIris, { transform: [{ rotate: '-1.5deg' }] }]}>
                  <Text style={styles.slabTextLight}>Just speak how you speak.</Text>
                </View>
              </View>
              <Text style={styles.caption}>
                Tap a question to see Genie answer in English, Hindi, or Hinglish:
              </Text>
              <View style={styles.chipCol}>
                {TRY_PROMPTS.map((item, idx) => (
                  <Pressable
                    key={item.chip}
                    onPress={() => setTryIdx(idx)}
                    style={[styles.tryChip, idx === tryIdx && styles.tryChipActive]}
                  >
                    <Text style={[styles.tryChipText, idx === tryIdx && styles.tryChipTextActive]}>
                      {item.chip}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.replyCard}>
                <Text style={styles.replyText}>{TRY_PROMPTS[tryIdx].reply}</Text>
              </View>
              <Pressable style={styles.btnIris} onPress={() => go(2)}>
                <Text style={styles.btnIrisText}>See how Genie confirms →</Text>
              </Pressable>
            </View>
          )}

          {beat === 2 && (
            <View style={styles.center}>
              <View style={styles.slabStack}>
                <View style={[styles.slab, styles.slabPaper, { transform: [{ rotate: '-1.5deg' }] }]}>
                  <Text style={styles.slabTextInk}>No guessing.</Text>
                </View>
                <View style={[styles.slab, styles.slabIris, { transform: [{ rotate: '1.5deg' }] }]}>
                  <Text style={styles.slabTextLight}>Confirmed vs. suggested.</Text>
                </View>
              </View>
              <View style={styles.extractCard}>
                <View style={styles.cardStickerCorner}>
                  <MailboxSticker size={76} reduced={reduced} autoPlay />
                </View>
                <View style={styles.extractHead}>
                  <Text style={styles.badge}>Extracted record</Text>
                  <Text style={[styles.statusBadge, confirmed && styles.statusConfirmed]}>
                    {confirmed ? 'Confirmed' : 'Needs confirm'}
                  </Text>
                </View>
                <Text style={styles.cardTitle}>Sony A7 IV Kit & 2 batteries</Text>
                <Text style={styles.cardBody}>
                  Last recorded in Office · Top Shelf. Actions stay behind a tap — verify or move it
                  anytime.
                </Text>
                <View style={styles.btnRow}>
                  <Pressable
                    style={styles.btnMangoSm}
                    onPress={() => {
                      setConfirmed(true);
                      setTimeout(() => go(3), reduced ? 0 : 420);
                    }}
                  >
                    <Text style={styles.btnMangoText}>Found it</Text>
                  </Pressable>
                  <Pressable style={styles.btnGhostSm} onPress={() => go(3)}>
                    <Text style={styles.btnGhostText}>Move item</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}

          {beat === 3 && (
            <View style={styles.center}>
              <MailboxSticker size={96} reduced={reduced} autoPlay />
              <Text style={styles.kicker}>OPTIONAL · GMAIL PERMISSION</Text>
              <Text style={styles.title}>Why Genie asks for Gmail (read-only)</Text>
              <View style={styles.infoCard}>
                <Text style={styles.bullet}>
                  • <Text style={styles.bold}>Find purchases automatically:</Text> Only searches
                  order confirmations from supported stores when you tap Scan Gmail.
                </Text>
                <Text style={styles.bullet}>
                  • <Text style={styles.bold}>Private & on-device:</Text> Uses read-only access
                  (`gmail.readonly`), skips attachments, and keeps email bodies & tokens out of Genie
                  sync.
                </Text>
                <Text style={styles.bullet}>
                  • <Text style={styles.bold}>Zero pressure:</Text> You can skip this and add items
                  manually or import TXT/CSV bills anytime.
                </Text>
              </View>
              <View style={styles.btnRow}>
                <Pressable style={styles.btnGhost} onPress={() => go(4)}>
                  <Text style={styles.btnGhostText}>Skip for now</Text>
                </Pressable>
                <Pressable style={styles.btnIris} onPress={() => go(4)}>
                  <Text style={styles.btnIrisText}>Got it →</Text>
                </Pressable>
              </View>
            </View>
          )}

          {beat === 4 && (
            <View style={styles.center}>
              <CalendarSticker size={94} reduced={reduced} />
              <Text style={styles.kicker}>OPTIONAL · CALENDAR PERMISSION</Text>
              <Text style={styles.title}>Why Genie asks for Calendar (read-only)</Text>
              <View style={styles.infoCard}>
                <Text style={styles.bullet}>
                  • <Text style={styles.bold}>Plan outfits & trips:</Text> Reads upcoming events
                  (weddings, flights, meetings) to suggest what to wear and pack.
                </Text>
                <Text style={styles.bullet}>
                  • <Text style={styles.bold}>Read-only only:</Text> Uses
                  `calendar.events.owned.readonly` — Genie never creates, edits, or deletes your events.
                </Text>
                <Text style={styles.bullet}>
                  • <Text style={styles.bold}>Connect only if you want:</Text> Manual trip and
                  outfit planning always works with zero connected accounts.
                </Text>
              </View>
              <View style={styles.btnRow}>
                <Pressable style={styles.btnGhost} onPress={() => go(5)}>
                  <Text style={styles.btnGhostText}>Skip for now</Text>
                </Pressable>
                <Pressable style={styles.btnIris} onPress={() => go(5)}>
                  <Text style={styles.btnIrisText}>Almost done →</Text>
                </Pressable>
              </View>
            </View>
          )}

          {beat === 5 && (
            <View style={styles.center}>
              <View style={styles.dualStickers}>
                <ShieldSticker size={74} reduced={reduced} />
                <MagicLampSticker size={92} reduced={reduced} />
              </View>
              <View style={styles.slabStack}>
                <View style={[styles.slab, styles.slabPaper, { transform: [{ rotate: '-1.5deg' }] }]}>
                  <Text style={styles.slabTextInk}>Everything you own,</Text>
                </View>
                <View style={[styles.slab, styles.slabMango, { transform: [{ rotate: '1.5deg' }] }]}>
                  <Text style={styles.slabTextInk}>one question away.</Text>
                </View>
              </View>
              <Text style={styles.caption}>
                Stored locally on your device with SQLCipher. Encrypted backups and cloud sync are
                strictly opt-in. Connect Gmail or Calendar later from Profile whenever you choose.
              </Text>
              <Pressable style={styles.btnMango} onPress={finish}>
                <Text style={styles.btnMangoText}>Start using Genie</Text>
              </Pressable>
            </View>
          )}
        </Animated.View>
      </ScrollView>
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
    zIndex: 90,
    backgroundColor: '#FAF9F6',
  },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 99,
    backgroundColor: 'rgba(80, 55, 220, 0.22)',
  },
  dotActive: {
    width: 26,
    backgroundColor: '#5037DC',
  },
  skipBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(80, 55, 220, 0.2)',
  },
  skipText: {
    color: '#1B1731',
    fontWeight: '700',
    fontSize: 13,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingBottom: 38,
  },
  stage: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  center: {
    alignItems: 'center',
    gap: 16,
  },
  slabStack: {
    alignItems: 'center',
    gap: 8,
  },
  slab: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 16,
    shadowColor: '#1B1731',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  slabPaper: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(80, 55, 220, 0.18)',
  },
  slabInk: {
    backgroundColor: '#1B1731',
  },
  slabIris: {
    backgroundColor: '#5037DC',
  },
  slabMango: {
    backgroundColor: '#FFD15C',
  },
  slabTextInk: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1B1731',
    textAlign: 'center',
  },
  slabTextLight: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  kicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: '#5037DC',
    textAlign: 'center',
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: '#1B1731',
    textAlign: 'center',
    lineHeight: 29,
  },
  caption: {
    fontSize: 15,
    lineHeight: 22,
    color: '#463F66',
    textAlign: 'center',
    maxWidth: 340,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(80, 55, 220, 0.18)',
  },
  pillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1B1731',
  },
  chipCol: {
    width: '100%',
    gap: 8,
  },
  tryChip: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(80, 55, 220, 0.2)',
    alignItems: 'center',
  },
  tryChipActive: {
    backgroundColor: '#5037DC',
    borderColor: '#5037DC',
  },
  tryChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1B1731',
  },
  tryChipTextActive: {
    color: '#FFFFFF',
  },
  replyCard: {
    width: '100%',
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FFD15C',
  },
  replyText: {
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '600',
    color: '#1B1731',
    textAlign: 'center',
  },
  extractCard: {
    width: '100%',
    marginTop: 28,
    padding: 20,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#5037DC',
    gap: 10,
  },
  cardStickerCorner: {
    position: 'absolute',
    top: -48,
    right: -4,
  },
  extractHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 52,
  },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#5037DC',
    textTransform: 'uppercase',
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1B1731',
    backgroundColor: '#FFD15C',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  statusConfirmed: {
    backgroundColor: '#D8F5E3',
    color: '#0D5E32',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1B1731',
  },
  cardBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#463F66',
  },
  infoCard: {
    width: '100%',
    padding: 18,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(80, 55, 220, 0.2)',
    gap: 12,
  },
  bullet: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#2B2547',
  },
  bold: {
    fontWeight: '800',
    color: '#1B1731',
  },
  dualStickers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  btnIris: {
    backgroundColor: '#5037DC',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 99,
  },
  btnIrisText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  btnMango: {
    backgroundColor: '#FFD15C',
    paddingHorizontal: 26,
    paddingVertical: 15,
    borderRadius: 99,
  },
  btnMangoSm: {
    backgroundColor: '#FFD15C',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 99,
  },
  btnMangoText: {
    color: '#1B1731',
    fontWeight: '800',
    fontSize: 15,
  },
  btnGhost: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(80, 55, 220, 0.25)',
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 99,
  },
  btnGhostSm: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(80, 55, 220, 0.25)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 99,
  },
  btnGhostText: {
    color: '#1B1731',
    fontWeight: '700',
    fontSize: 14,
  },
});
