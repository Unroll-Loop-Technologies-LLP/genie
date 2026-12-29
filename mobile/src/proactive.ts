// Standalone proactive recommendations & reminder engine.
// Generates prioritized, dismissible, auto-resolving nudges from local inventory state.

export type ProactiveItem = {
  id: string;
  name: string;
  warrantyUntil?: string; // ISO YYYY-MM-DD
  confirmed?: boolean;
  location?: string;
  kind?: 'item' | 'pantry';
  stockStatus?: 'available' | 'low' | 'finished';
  expiryDate?: string; // ISO YYYY-MM-DD
};

export type ProactiveTrip = {
  id: string;
  name: string;
  startDate: string; // ISO YYYY-MM-DD
  unpackedCount: number;
};

export type RecommendationKind =
  | 'warranty_expiring'
  | 'pantry_low'
  | 'pantry_expiring'
  | 'trip_unpacked'
  | 'location_unverified';

export type Recommendation = {
  id: string;
  kind: RecommendationKind;
  priority: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  targetId: string;
};

const DAY_MS = 86_400_000;
function daysUntil(targetIso: string, todayIso: string): number | null {
  const a = Date.parse(todayIso + 'T00:00:00Z');
  const b = Date.parse(targetIso + 'T00:00:00Z');
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / DAY_MS);
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 } as const;

export function buildRecommendations(
  items: ProactiveItem[],
  trips: ProactiveTrip[],
  todayIso: string,
  dismissedIds: Set<string> = new Set(),
): Recommendation[] {
  const out: Recommendation[] = [];

  for (const item of items) {
    // 1. Expiring warranties within 30 days
    if (item.warrantyUntil) {
      const left = daysUntil(item.warrantyUntil, todayIso);
      const id = `warranty:${item.id}:${item.warrantyUntil}`;
      if (left !== null && left >= 0 && left <= 30 && !dismissedIds.has(id)) {
        out.push({
          id,
          kind: 'warranty_expiring',
          priority: left <= 7 ? 'high' : 'medium',
          title: `${item.name} warranty expires in ${left} day${left === 1 ? '' : 's'}`,
          detail: `Recorded through ${item.warrantyUntil}. Check if you need brand support.`,
          targetId: item.id,
        });
      }
    }

    // 2. Low / finished pantry stock
    if (item.kind === 'pantry' && (item.stockStatus === 'low' || item.stockStatus === 'finished')) {
      const id = `pantry:${item.id}:${item.stockStatus}`;
      if (!dismissedIds.has(id)) {
        out.push({
          id,
          kind: 'pantry_low',
          priority: item.stockStatus === 'finished' ? 'high' : 'medium',
          title: `${item.name} is ${item.stockStatus === 'finished' ? 'finished' : 'running low'}`,
          detail: 'Add to your shopping list in one tap.',
          targetId: item.id,
        });
      }
    }

    // 3. Pantry expiry within 5 days
    if (item.expiryDate && item.stockStatus !== 'finished') {
      const left = daysUntil(item.expiryDate, todayIso);
      const id = `expiry:${item.id}:${item.expiryDate}`;
      if (left !== null && left >= 0 && left <= 5 && !dismissedIds.has(id)) {
        out.push({
          id,
          kind: 'pantry_expiring',
          priority: left <= 2 ? 'high' : 'medium',
          title: `${item.name} expires in ${left} day${left === 1 ? '' : 's'}`,
          detail: `Label date: ${item.expiryDate}.`,
          targetId: item.id,
        });
      }
    }

    // 4. Unverified suggested location
    if (item.confirmed === false && item.location) {
      const id = `verify:${item.id}`;
      if (!dismissedIds.has(id)) {
        out.push({
          id,
          kind: 'location_unverified',
          priority: 'low',
          title: `Confirm location for ${item.name}`,
          detail: `Suggested: ${item.location}.`,
          targetId: item.id,
        });
      }
    }
  }

  // 5. Upcoming trips within 7 days with unpacked items
  for (const trip of trips) {
    if (trip.unpackedCount <= 0) continue;
    const left = daysUntil(trip.startDate, todayIso);
    const id = `trip:${trip.id}:${trip.startDate}`;
    if (left !== null && left >= 0 && left <= 7 && !dismissedIds.has(id)) {
      out.push({
        id,
        kind: 'trip_unpacked',
        priority: left <= 2 ? 'high' : 'medium',
        title: `${trip.unpackedCount} item${trip.unpackedCount === 1 ? '' : 's'} left to pack for ${trip.name}`,
        detail: left === 0 ? 'Departs today.' : `Departs in ${left} day${left === 1 ? '' : 's'}.`,
        targetId: trip.id,
      });
    }
  }

  return out.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.title.localeCompare(b.title));
}
