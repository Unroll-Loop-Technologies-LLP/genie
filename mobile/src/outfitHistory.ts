// Standalone outfit history, repeat avoidance, and occasion-based ranking.
// Pure, deterministic helper — zero UI or storage side effects.

export type OutfitLogEntry = {
  id: string;
  outfitId: string;
  itemIds: string[];
  occasion: string;
  /** ISO date string YYYY-MM-DD */
  date: string;
};

export type OutfitCandidate = {
  outfitId: string;
  name: string;
  itemIds: string[];
  occasions: string[];
  available: boolean;
};

export type RankedOutfit = OutfitCandidate & {
  score: number;
  lastWornDaysAgo: number | null;
  repeatWarning: string;
};

const DAY_MS = 86_400_000;

function toEpochDays(isoDate: string): number {
  const t = Date.parse(isoDate + 'T00:00:00Z');
  return Number.isNaN(t) ? 0 : Math.floor(t / DAY_MS);
}

export function daysBetween(earlierIso: string, laterIso: string): number {
  return toEpochDays(laterIso) - toEpochDays(earlierIso);
}

export function recordOutfitWear(
  history: OutfitLogEntry[],
  entry: Omit<OutfitLogEntry, 'id'> & { id?: string },
): OutfitLogEntry[] {
  const id = entry.id ?? `${entry.outfitId}-${entry.date}-${history.length + 1}`;
  return [{ ...entry, id }, ...history];
}

export function rankOutfitsForOccasion(
  candidates: OutfitCandidate[],
  history: OutfitLogEntry[],
  occasion: string,
  todayIso: string,
  cooldownDays = 14,
): RankedOutfit[] {
  const normOcc = occasion.trim().toLowerCase();

  return candidates
    .filter((c) => c.available)
    .map((c) => {
      let score = 100;
      const occMatch = c.occasions.some((o) => o.trim().toLowerCase() === normOcc);
      if (occMatch) score += 30;

      // Exact outfit repeat penalty
      const exactWears = history
        .filter((h) => h.outfitId === c.outfitId)
        .map((h) => daysBetween(h.date, todayIso))
        .filter((d) => d >= 0)
        .sort((a, b) => a - b);

      const lastWornDaysAgo = exactWears.length ? exactWears[0] : null;
      let repeatWarning = '';

      if (lastWornDaysAgo !== null && lastWornDaysAgo < cooldownDays) {
        score -= 40 + (cooldownDays - lastWornDaysAgo) * 2;
        repeatWarning =
          lastWornDaysAgo === 0
            ? 'Worn today'
            : `Worn ${lastWornDaysAgo} day${lastWornDaysAgo === 1 ? '' : 's'} ago`;
      }

      // Same occasion recent wear penalty
      const sameOccRepeat = history.some(
        (h) =>
          h.outfitId === c.outfitId &&
          h.occasion.trim().toLowerCase() === normOcc &&
          daysBetween(h.date, todayIso) >= 0 &&
          daysBetween(h.date, todayIso) < cooldownDays * 3,
      );
      if (sameOccRepeat) {
        score -= 20;
        if (!repeatWarning) repeatWarning = `Worn at a recent ${occasion}`;
      }

      // Shared individual item overlap penalty (e.g., same top worn within 7 days)
      const recentItems = new Set<string>();
      for (const h of history) {
        const ago = daysBetween(h.date, todayIso);
        if (ago >= 0 && ago < 7) {
          for (const id of h.itemIds) recentItems.add(id);
        }
      }
      const overlap = c.itemIds.filter((id) => recentItems.has(id)).length;
      score -= overlap * 8;

      return { ...c, score, lastWornDaysAgo, repeatWarning };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}
