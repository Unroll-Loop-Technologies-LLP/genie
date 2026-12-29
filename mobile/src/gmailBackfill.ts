// Standalone resumable historical Gmail backfill coordinator.
// Processes pages with checkpointing, retry backoff, dedupe, and AbortSignal cancellation.

export type BackfillCheckpoint = {
  nextPageToken: string;
  pagesDone: number;
  totalChecked: number;
  totalMatched: number;
  completed: boolean;
  seenIds: string[];
};

export type BackfillPageResult = {
  nextPageToken: string;
  checked: number;
  matched: number;
  messageIds: string[];
};

export function createCheckpoint(existing?: Partial<BackfillCheckpoint>): BackfillCheckpoint {
  return {
    nextPageToken: existing?.nextPageToken ?? '',
    pagesDone: existing?.pagesDone ?? 0,
    totalChecked: existing?.totalChecked ?? 0,
    totalMatched: existing?.totalMatched ?? 0,
    completed: existing?.completed ?? false,
    seenIds: existing?.seenIds ? [...existing.seenIds] : [],
  };
}

export async function runBackfill(
  initial: BackfillCheckpoint,
  fetchPage: (pageToken: string, signal: AbortSignal) => Promise<BackfillPageResult>,
  options: {
    maxPages?: number;
    maxSeen?: number;
    signal: AbortSignal;
    onCheckpoint?: (cp: BackfillCheckpoint) => void;
    onRetryWait?: (attempt: number, ms: number) => Promise<void>;
  },
): Promise<BackfillCheckpoint> {
  const maxPages = Math.max(1, options.maxPages ?? 10);
  const maxSeen = Math.max(100, options.maxSeen ?? 5000);
  const seen = new Set(initial.seenIds);
  let cp = createCheckpoint(initial);
  let pagesThisRun = 0;

  while (!cp.completed && pagesThisRun < maxPages && !options.signal.aborted) {
    let page: BackfillPageResult | undefined;
    let attempt = 0;
    while (attempt < 3) {
      try {
        page = await fetchPage(cp.nextPageToken, options.signal);
        break;
      } catch (err) {
        if (options.signal.aborted) return cp;
        attempt++;
        if (attempt >= 3) throw err;
        const backoffMs = Math.min(8000, 500 * 2 ** (attempt - 1));
        if (options.onRetryWait) await options.onRetryWait(attempt, backoffMs);
      }
    }
    if (!page) break;

    let newMatches = 0;
    for (const id of page.messageIds) {
      if (!seen.has(id)) {
        seen.add(id);
        newMatches++;
      }
    }

    cp = {
      nextPageToken: page.nextPageToken || '',
      pagesDone: cp.pagesDone + 1,
      totalChecked: cp.totalChecked + page.checked,
      totalMatched: cp.totalMatched + (page.messageIds.length ? newMatches : page.matched),
      completed: !page.nextPageToken,
      seenIds: [...seen].slice(-maxSeen),
    };
    pagesThisRun++;
    options.onCheckpoint?.(cp);
  }

  return cp;
}
