import { Language } from './src/Language';
import React, { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { Backdrop, Motion, Rise, useMotion } from './src/ui';
import { Dock, type Tab } from './src/flow/Dock';
import { committed, replaceLocal } from './src/autoSync';
import { loadCollection, saveCollection } from './src/storage';
import { DeviceLock } from './src/DeviceLock';
import { HalftoneSplash } from './src/HalftoneSplash';
import { OnboardingStory } from './src/OnboardingStory';
import { produce } from 'immer';
import { s, Tap, Icon } from './src/ui';
import { Button, Context, type Route, type Page, type Update } from './src/parts';
import { type Data } from './src/model';
import { Home, Directory, Search } from './src/Dashboard';
import { Editor, Spaces, Browse, Move } from './src/Collection';
import { ItemView } from './src/ItemView';
import { Capture } from './src/Capture';
import { Trips, TripView } from './src/Travel';
import { Wardrobe, Events } from './src/Wardrobe';
import { Kitchen } from './src/Kitchen';
import { Ask } from './src/Ask';
import { Activity, Family, Assistants, Preferences, Plans, Privacy } from './src/Account';
const screens: Record<Page, React.ComponentType> = {
  Home,
  'All features': Directory,
  Profile: Directory,
  'Ask Genie': Ask,
  Inventory: Browse,
  Check: Browse,
  Spaces,
  Space: Spaces,
  Move,
  Add: Editor,
  Edit: Editor,
  Photo: Editor,
  Scan: Capture,
  Import: Capture,
  Speak: Capture,
  Review: Capture,
  Purchases: Capture,
  Details: ItemView,
  Handover: ItemView,
  Lend: ItemView,
  Trips,
  Trip: TripView,
  Pack: TripView,
  'Flight check': TripView,
  Wardrobe,
  Events,
  Pantry: Kitchen,
  'Shopping list': Kitchen,
  Family,
  Assistants,
  Preferences,
  Language,
  Plans,
  Privacy,
  Activity,
  Help: Preferences,
};
const home: Route = { page: 'Home', id: '', arg: '' };
let writes: Promise<void> = Promise.resolve();
function Inventory({ onReady }: { onReady?: () => void }) {
  const [d, setData] = useState<Data | null>(null);
  const current = useRef<Data | null>(null);
  const [attempt, retry] = useState(0);
  const [replacing, setReplacing] = useState(false);
  const [warning, warn] = useState('');
  const [stack, navigate] = useState([home]);
  const [toast, setToast] = useState<{ msg: string; undo: boolean } | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [keyboard, setKeyboard] = useState(false);
  const history = useRef<Data[]>([]);
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollPending = useRef(false);
  const motion = useMotion();
  const r = stack[stack.length - 1],
    page = r.page,
    chat = page === 'Ask Genie';
  const Screen = screens[page];
  const active: Tab =
    chat || page === 'Speak'
      ? 'Ask Genie'
      : [
            'All features',
            'Profile',
            'Family',
            'Privacy',
            'Plans',
            'Preferences',
            'Language',
            'Assistants',
            'Help',
          ].includes(page)
        ? 'Profile'
        : Screen === Spaces || Screen === ItemView || Screen === Browse
          ? 'Spaces'
          : page === 'Add'
            ? 'Add'
            : 'Home';
  useEffect(() => {
    let live = true;
    warn('');
    writes
      .then(loadCollection)
      .then(async (value) => {
        if (!live) return;
        await committed(value);
        if (!live) return;
        current.current = value;
        setData(current.current);
      })
      .catch(() => {
        if (live) warn('Cannot read your local collection. Existing data was left untouched.');
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);
  const notice = (msg: string) => setToast({ msg, undo: false });
  const persist = (next: Data) => {
    current.current = next;
    setData(next);
    writes = writes
      .then(() => saveCollection(next))
      .then(() => committed(next))
      .then(() => warn(''))
      .catch(() => {
        const msg = 'Not saved. Check storage or another open window. Export before closing.';
        warn(msg);
        notice(msg);
      });
  };
  function change(label: string, fn: Update) {
    const before = current.current!;
    const next = produce(before, (x) => {
      fn(x);
      x.history.unshift({ label, when: new Date().toISOString() });
      x.history.length = Math.min(80, x.history.length);
    });
    history.current = [...history.current.slice(-11), before];
    persist(next);
    setToast({ msg: label, undo: true });
  }
  const undo = () => {
    const before = history.current.pop();
    if (!before) return;
    persist(before);
    navigate([home]);
    notice('Last change undone');
  };
  const reset = async (next: Data) => {
    if (replacing) return;
    setReplacing(true);
    try {
      await writes;
      await replaceLocal(next, async () => {
        await saveCollection(next);
        await committed(next);
      });
    } catch {
      notice('Could not replace the collection. Check storage or wait for sync to finish.');
      return;
    } finally {
      setReplacing(false);
    }
    warn('');
    current.current = next;
    setData(next);
    history.current = [];
    setQuestions([]);
    navigate([home]);
    notice('Local collection replaced');
  };
  const go = (page: Page, id = '', arg = '') => {
    Keyboard.dismiss();
    scrollPending.current = false;
    setToast(null);
    const target = { page, id, arg };
    if (page === 'Home') {
      navigate([home]);
      ref.current?.scrollTo({ y: 0 });
      return;
    }
    if (JSON.stringify(r) === JSON.stringify(target)) {
      ref.current?.scrollTo({ y: 0 });
      return;
    }
    navigate((old) => [home, ...old.slice(1).slice(-22), target]);
  };
  const back = () => {
    Keyboard.dismiss();
    setToast((t) => (t?.undo ? t : null));
    navigate((a) => (a.length > 1 ? a.slice(0, -1) : a));
  };
  const ask = (q: string) => {
    if (!chat) go('Ask Genie');
    if (!q.trim()) return;
    scrollPending.current = true;
    setQuestions((old) => [...old, q.trim()]);
  };
  const select = (tab: Tab) => go(tab);
  useEffect(() => {
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === 'Home') return false;
      back();
      return true;
    });
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => {
      backSub.remove();
      show.remove();
      hide.remove();
    };
  }, [page]);
  useEffect(() => {
    if ((d && motion !== null) || !!warning) onReady?.();
  }, [d, motion, warning, onReady]);
  if (replacing)
    return (
      <View style={[s.center, { flex: 1 }]}>
        <Text style={s.body}>Saving collection…</Text>
      </View>
    );
  if (!d || motion === null)
    return (
      <View style={[s.center, { flex: 1, backgroundColor: '#FAF9F6' }]}>
        {!!warning && (
          <>
            <Text style={s.body}>{warning}</Text>
            <Button title="Retry" run={() => retry((n) => n + 1)} />
          </>
        )}
      </View>
    );
  return (
    <Motion.Provider value={motion}>
      <Context.Provider
        value={{
          d,
          r,
          go,
          back,
          change,
          undo,
          canUndo: history.current.length > 0,
          reset,
          ask,
          questions,
          notice,
          scrollTop: () => ref.current?.scrollTo({ y: 0, animated: motion }),
          warning,
        }}
      >
        <StatusBar style="dark" />
        <Backdrop />
        <SafeAreaView style={{ flex: 1, alignItems: 'center' }}>
          <KeyboardAvoidingView
            style={{ flex: 1, width: '100%', maxWidth: 430 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={{ flex: 1 }}>
              <ScrollView
                key={JSON.stringify(r)}
                ref={ref}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                onContentSizeChange={() => {
                  if (chat && scrollPending.current) {
                    scrollPending.current = false;
                    requestAnimationFrame(() => ref.current?.scrollToEnd({ animated: motion }));
                  }
                }}
                contentContainerStyle={{
                  gap: page === 'Home' ? 24 : 20,
                  padding: 20,
                  paddingBottom: (keyboard ? 22 : 126) + (chat ? 74 : 0),
                }}
              >
                <Screen />
              </ScrollView>
              {(!keyboard || chat) && (
                <LinearGradient
                  pointerEvents="none"
                  colors={['#C8DDEF00', chat ? '#D2E4F6FF' : '#D2E4F6D9', '#C8DDEF']}
                  locations={[0, chat ? 0.29 : 0.52, 1]}
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: keyboard ? 86 : chat ? 202 : 118,
                  }}
                />
              )}
              {chat && (
                <Rise style={{ position: 'absolute', bottom: keyboard ? 8 : 106, left: 16, right: 16 }}>
                  <BlurView
                    tint="light"
                    intensity={60}
                    style={{ overflow: 'hidden', borderRadius: 60, backgroundColor: '#FFFFFFD9' }}
                  >
                    <Search chat open={go} ask={ask} />
                  </BlurView>
                </Rise>
              )}
              {!!toast && (
                <View
                  style={[
                    s.glass,
                    s.row,
                    {
                      position: 'absolute',
                      bottom: keyboard ? 78 : chat ? 182 : 113,
                      left: 12,
                      right: 12,
                      padding: 14,
                      backgroundColor: '#123A55',
                    },
                  ]}
                >
                  <Text numberOfLines={2} style={[s.label, { flex: 1, color: 'white' }]}>
                    {toast.msg}
                  </Text>
                  {toast.undo && (
                    <Tap label="Undo" onPress={undo}>
                      <Text style={[s.title, { color: '#BCE4FF' }]}>Undo</Text>
                    </Tap>
                  )}
                  <Tap label="Dismiss" onPress={() => setToast(null)}>
                    <Icon name="close" size={18} color="white" />
                  </Tap>
                </View>
              )}
              {!keyboard && <Dock active={active} select={select} />}
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Context.Provider>
    </Motion.Provider>
  );
}
export default function App() {
  const [ready, error] = useFonts({
    Headline: require('@expo-google-fonts/mulish/700Bold/Mulish_700Bold.ttf'),
    Regular: require('@expo-google-fonts/instrument-sans/400Regular/InstrumentSans_400Regular.ttf'),
    Medium: require('@expo-google-fonts/instrument-sans/600SemiBold/InstrumentSans_600SemiBold.ttf'),
    Mono: require('@expo-google-fonts/source-code-pro/500Medium/SourceCodePro_500Medium.ttf'),
  });
  const [lockState, setLockState] = useState({ ready: false, needsUnlock: false });
  const [dataReady, setDataReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 4500);
    return () => clearTimeout(t);
  }, []);
  const splashReady =
    timedOut || (ready && lockState.ready && (lockState.needsUnlock || dataReady));
  if (error) return <Text>{error.message}</Text>;
  return (
    <View style={{ flex: 1, backgroundColor: '#FAF9F6' }}>
      {ready ? (
        <SafeAreaProvider>
          <DeviceLock onState={setLockState}>
            <Inventory onReady={() => setDataReady(true)} />
            <OnboardingStory ready={splashReady && !lockState.needsUnlock} />
          </DeviceLock>
        </SafeAreaProvider>
      ) : null}
      <HalftoneSplash ready={splashReady} />
    </View>
  );
}
