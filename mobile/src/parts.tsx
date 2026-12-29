import { hasPiece, PieceImage } from './Piece';
import { createContext, useContext, type ReactNode } from 'react';
import { Text, TextInput, View, ScrollView, Image, Platform, Share } from 'react-native';
import { Badge, c, Icon, Rise, Round, Row, s, Tap } from './ui';
import { type Data, type Item, icon, status } from './model';
import type { SymbolName } from './symbols';

export type Page =
  | 'Home'
  | 'All features'
  | 'Ask Genie'
  | 'Profile'
  | 'Add'
  | 'Scan'
  | 'Import'
  | 'Speak'
  | 'Photo'
  | 'Check'
  | 'Spaces'
  | 'Space'
  | 'Inventory'
  | 'Move'
  | 'Details'
  | 'Lend'
  | 'Edit'
  | 'Handover'
  | 'Purchases'
  | 'Review'
  | 'Pantry'
  | 'Shopping list'
  | 'Wardrobe'
  | 'Events'
  | 'Trips'
  | 'Trip'
  | 'Flight check'
  | 'Pack'
  | 'Activity'
  | 'Family'
  | 'Assistants'
  | 'Plans'
  | 'Privacy'
  | 'Language'
  | 'Preferences'
  | 'Help';
export type Route = { page: Page; id: string; arg: string };
export type Update = (d: Data) => void;
export type API = {
  d: Data;
  r: Route;
  go: (page: Page, id?: string, arg?: string) => void;
  back: () => void;
  change: (label: string, fn: Update) => void;
  reset: (d: Data) => void;
  undo: () => void;
  canUndo: boolean;
  ask: (q: string) => void;
  questions: string[];
  notice: (msg: string) => void;
  scrollTop: () => void;
  warning: string;
};
export const Context = createContext<API | null>(null);
export const useGenie = () => useContext(Context)!;
export const wrap = { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' } as const;
export function Header({
  title,
  subtitle,
  right,
}: {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  const { r, back, go } = useGenie();
  return (
    <Rise style={s.row}>
      <Round name="arrow_back" label="Go back" onPress={back} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text accessibilityRole="header" style={s.page}>
          {title || r.page}
        </Text>
        {!!subtitle && <Text style={s.small}>{subtitle}</Text>}
      </View>
      {right ?? <Round name="grid_view" label="All features" onPress={() => go('All features')} />}
    </Rise>
  );
}
export function Card({
  children,
  tight = false,
  delay = 1,
}: {
  children: ReactNode;
  tight?: boolean;
  delay?: number;
}) {
  return (
    <Rise
      n={delay}
      style={[s.glass, { paddingHorizontal: 16, paddingVertical: tight ? 2 : 16, gap: tight ? 0 : 12 }]}
    >
      {children}
    </Rise>
  );
}
export function Copy({ children, warm = false }: { children: ReactNode; warm?: boolean }) {
  return (
    <Text selectable style={[s.body, { color: warm ? c.warm : c.muted }]}>
      {children}
    </Text>
  );
}
export function Heading({ children }: { children: ReactNode }) {
  return <Text style={s.room}>{children}</Text>;
}
export function Button({
  title,
  run,
  icon,
  quiet = false,
  warn = false,
}: {
  title: string;
  run: () => void;
  icon?: SymbolName;
  quiet?: boolean;
  warn?: boolean;
}) {
  const fg = quiet ? (warn ? c.warm : c.blue) : 'white';
  return (
    <Tap
      label={title}
      style={[
        s.pill,
        s.center,
        {
          gap: 7,
          minHeight: quiet ? 38 : 46,
          backgroundColor: quiet ? (warn ? '#FFE9CD' : '#D9EBFF') : warn ? c.warm : c.blue,
        },
      ]}
      onPress={run}
    >
      {icon && <Icon name={icon} color={fg} size={18} />}
      <Text style={[s.label, { color: fg, flexShrink: 1, textAlign: 'center' }]}>{title}</Text>
    </Tap>
  );
}
export function Chip({ title, run, on = false }: { title: string; run: () => void; on?: boolean }) {
  return (
    <Tap
      label={title}
      onPress={run}
      style={[
        s.pill,
        {
          minHeight: 34,
          maxWidth: '100%',
          backgroundColor: on ? c.blue : '#FFFFFFD9',
          borderWidth: 1,
          borderColor: 'white',
        },
      ]}
    >
      <Text style={[s.label, { color: on ? 'white' : c.blue, flexShrink: 1 }]}>{title}</Text>
    </Tap>
  );
}
export function Choices<T extends string>({
  values,
  value,
  set,
  scroll = false,
}: {
  values: readonly T[];
  value: string;
  set: (x: T) => void;
  scroll?: boolean;
}) {
  const chips = values.map((v) => <Chip key={v} title={v} on={value === v} run={() => set(v)} />);
  return scroll ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {chips}
    </ScrollView>
  ) : (
    <View style={wrap}>{chips}</View>
  );
}
export function Field({
  label,
  value,
  set,
  hint,
  multi = false,
  submit,
}: {
  label: string;
  value: string;
  set: (x: string) => void;
  hint?: string;
  multi?: boolean;
  submit?: () => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholder={hint}
        placeholderTextColor={c.slate}
        value={value}
        onChangeText={set}
        multiline={multi}
        maxLength={multi ? 1000000 : 140}
        onSubmitEditing={submit}
        style={[
          s.body,
          {
            borderRadius: 15,
            borderWidth: 1,
            borderColor: '#BDD4ED',
            backgroundColor: '#FFFFFFDD',
            paddingHorizontal: 13,
            paddingVertical: 10,
            minHeight: multi ? 96 : 44,
            textAlignVertical: multi ? 'top' : 'center',
          },
        ]}
      />
    </View>
  );
}
export function Items({
  items,
  empty = 'No matches here yet.',
  action,
}: {
  items: Item[];
  empty?: string;
  action?: (i: Item) => void;
}) {
  const { go } = useGenie();
  return (
    <Card tight={!!items.length}>
      {!items.length ? (
        <Copy>{empty}</Copy>
      ) : (
        items.map((i, n) => (
          <Tap
            key={i.id}
            onPress={() => (action ? action(i) : go('Details', i.id))}
            style={[s.row, n > 0 && s.divider, { paddingVertical: 12 }]}
          >
            {hasPiece(i) ? (
              <View
                style={[s.center, { width: 40, height: 44, borderRadius: 10, backgroundColor: 'white' }]}
              >
                <PieceImage item={i} width={36} height={40} />
              </View>
            ) : i.photo ? (
              <Image source={{ uri: i.photo }} style={{ width: 40, height: 40, borderRadius: 12 }} />
            ) : (
              <Badge name={icon(i)} tone={i.verified ? 'sky' : 'warm'} square />
            )}
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={s.title}>{i.name}</Text>
              <Text style={s.small}>{status(i)}</Text>
            </View>
            <Icon name="chevron_right" size={18} />
          </Tap>
        ))
      )}
    </Card>
  );
}
export function Links({ links }: { links: readonly (readonly [SymbolName, string, Page, string?])[] }) {
  const { go } = useGenie();
  return (
    <Card tight>
      {links.map(([icon, title, page, note], i) => (
        <Row
          key={title}
          index={i}
          title={title}
          icon={icon}
          tone={i % 2 ? 'sky' : 'blue'}
          note={note}
          onPress={() => go(page)}
        />
      ))}
    </Card>
  );
}
export async function share(title: string, message: string) {
  if (Platform.OS !== 'web') return Share.share({ title, message });
  if (navigator.share) return navigator.share({ title, text: message });
  await navigator.clipboard.writeText(message);
}
