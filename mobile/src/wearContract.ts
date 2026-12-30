// Shared phone <-> Wear OS message contract (version 1).
// Mirrors watch-wearos/app/src/main/java/com/unrollloop/genie/wear/WearContract.kt.
// Zero secrets, zero OAuth tokens, and zero SQLCipher DB ever leave the phone.

export const WEAR_PATHS = {
  ASK: '/genie/ask',
  ASK_REPLY: '/genie/ask/reply',
  CONFIRM: '/genie/confirm',
  CHECKLIST: '/genie/checklist',
  CHECKLIST_TOGGLE: '/genie/checklist/toggle',
  CAPTURE: '/genie/capture',
  STATUS: '/genie/status',
} as const;

export type WearPath = (typeof WEAR_PATHS)[keyof typeof WEAR_PATHS];

export type WearChecklistItem = {
  id: string;
  label: string;
  kind: 'trip' | 'pantry';
  done: boolean;
};

export type WearStatus = {
  lowPantryCount: number;
  expiringWarrantyCount: number;
  activeTripName: string;
  activeTripPacked: number;
  activeTripTotal: number;
};

export type WearAskReply = {
  id: string;
  item: string;
  location: string;
  confirmed: boolean;
};

export type WearResult =
  | { path: typeof WEAR_PATHS.ASK_REPLY; payload: WearAskReply | null }
  | { path: typeof WEAR_PATHS.STATUS; payload: WearStatus }
  | { path: typeof WEAR_PATHS.CHECKLIST; payload: { items: WearChecklistItem[] } }
  | { path: typeof WEAR_PATHS.CONFIRM; payload: { ok: boolean; id: string } }
  | { path: typeof WEAR_PATHS.CHECKLIST_TOGGLE; payload: { ok: boolean; id: string; done: boolean } }
  | { path: typeof WEAR_PATHS.CAPTURE; payload: { ok: boolean; queued: boolean } };

export type WearInventoryItem = {
  id: string;
  name: string;
  location: string;
  confirmed: boolean;
  keywords?: string[];
};

export type WearPhoneState = {
  items: WearInventoryItem[];
  checklist: WearChecklistItem[];
  status: WearStatus;
  onConfirm?: (id: string) => void;
  onToggleChecklist?: (id: string, done: boolean) => void;
  onCapture?: (text: string) => void;
};

const MAX_TEXT = 160;
const MAX_CHECKLIST = 12;

function cleanText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, MAX_TEXT);
}

function cleanId(value: unknown): string {
  if (typeof value !== 'string') return '';
  const s = value.trim();
  return /^[a-zA-Z0-9_-]{1,64}$/.test(s) ? s : '';
}

function scoreMatch(item: WearInventoryItem, query: string): number {
  const q = query.toLowerCase();
  const name = item.name.toLowerCase();
  const loc = item.location.toLowerCase();
  const kw = (item.keywords || []).join(' ').toLowerCase();
  if (name === q) return 100;
  if (name.includes(q)) return 80;
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  let score = 0;
  for (const t of tokens) {
    if (name.includes(t)) score += 20;
    if (kw.includes(t)) score += 15;
    if (loc.includes(t)) score += 10;
  }
  return score;
}

export function handleWearMessage(
  path: string,
  rawPayload: unknown,
  state: WearPhoneState,
): WearResult | null {
  const payload = rawPayload && typeof rawPayload === 'object' ? (rawPayload as Record<string, unknown>) : {};

  switch (path) {
    case WEAR_PATHS.STATUS:
      return { path: WEAR_PATHS.STATUS, payload: state.status };

    case WEAR_PATHS.CHECKLIST:
      return {
        path: WEAR_PATHS.CHECKLIST,
        payload: { items: state.checklist.slice(0, MAX_CHECKLIST) },
      };

    case WEAR_PATHS.ASK: {
      const q = cleanText(payload.q);
      if (!q) return { path: WEAR_PATHS.ASK_REPLY, payload: null };
      let best: WearInventoryItem | null = null;
      let bestScore = 0;
      for (const item of state.items) {
        const s = scoreMatch(item, q);
        if (s > bestScore) {
          bestScore = s;
          best = item;
        }
      }
      if (!best || bestScore === 0) return { path: WEAR_PATHS.ASK_REPLY, payload: null };
      return {
        path: WEAR_PATHS.ASK_REPLY,
        payload: {
          id: best.id,
          item: best.name.slice(0, 60),
          location: best.location.slice(0, 80),
          confirmed: Boolean(best.confirmed),
        },
      };
    }

    case WEAR_PATHS.CONFIRM: {
      const id = cleanId(payload.id);
      if (!id || !state.items.some((i) => i.id === id)) {
        return { path: WEAR_PATHS.CONFIRM, payload: { ok: false, id } };
      }
      state.onConfirm?.(id);
      return { path: WEAR_PATHS.CONFIRM, payload: { ok: true, id } };
    }

    case WEAR_PATHS.CHECKLIST_TOGGLE: {
      const id = cleanId(payload.id);
      const done = Boolean(payload.done);
      if (!id || !state.checklist.some((c) => c.id === id)) {
        return { path: WEAR_PATHS.CHECKLIST_TOGGLE, payload: { ok: false, id, done } };
      }
      state.onToggleChecklist?.(id, done);
      return { path: WEAR_PATHS.CHECKLIST_TOGGLE, payload: { ok: true, id, done } };
    }

    case WEAR_PATHS.CAPTURE: {
      const text = cleanText(payload.text);
      if (!text) return { path: WEAR_PATHS.CAPTURE, payload: { ok: false, queued: false } };
      state.onCapture?.(text);
      return { path: WEAR_PATHS.CAPTURE, payload: { ok: true, queued: true } };
    }

    default:
      return null;
  }
}
