// Standalone on-device semantic, synonym, Hinglish, and typo-tolerant inventory search.
// Zero network calls, zero vector DB required — ideal offline companion for Ask Genie.

export type SearchableItem = {
  id: string;
  name: string;
  location?: string;
  category?: string;
  tags?: string[];
  aliases?: string[];
};

export type SearchHit<T extends SearchableItem> = {
  item: T;
  score: number;
  matchedOn: string[];
};

const SYNONYMS: Record<string, string[]> = {
  passport: ['travel document', 'id', 'visa', 'पासपोर्ट'],
  charger: ['adapter', 'power brick', 'usb-c', 'charging cable', 'चार्जर'],
  battery: ['spare battery', 'cell', 'np-fz100', 'power bank', 'बैटरी'],
  milk: ['doodh', 'dairy', 'दूध'],
  shoes: ['sneakers', 'footwear', 'joota', 'जूते', 'trainers'],
  kurta: ['kurti', 'ethnic', 'कुर्ता', 'कुर्ती'],
  watch: ['smartwatch', 'timepiece', 'घड़ी'],
  receipt: ['bill', 'invoice', 'warranty', 'रसीद'],
  bag: ['backpack', 'pouch', 'luggage', 'suitcase', 'बैग'],
  umbrella: ['chhata', 'rain', 'छाता'],
  glasses: ['sunglasses', 'spectacles', 'chashma', 'चश्मा'],
  keys: ['keychain', 'chabi', 'चाबी'],
};

const STOP_WORDS = new Set([
  'where', 'is', 'my', 'the', 'did', 'i', 'put', 'keep', 'kept', 'find', 'show', 'me',
  'a', 'an', 'in', 'on', 'at', 'of', 'for', 'and', 'with', 'to', 'hai', 'kahan', 'kaha',
  'mera', 'meri', 'mere', 'कहाँ', 'मेरा', 'मेरी', 'है',
]);

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}\d\s-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

// Fast Levenshtein distance capped at maxDist for typo tolerance
function withinEditDistance(a: string, b: string, maxDist = 2): boolean {
  if (Math.abs(a.length - b.length) > maxDist) return false;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let curr = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr.push(val);
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return false;
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length] <= maxDist;
}

function expandConcepts(query: string): Set<string> {
  const norm = normalize(query);
  const terms = new Set(tokenize(query));
  for (const [canonical, list] of Object.entries(SYNONYMS)) {
    const triggers = [canonical, ...list];
    if (triggers.some((t) => norm.includes(normalize(t)))) {
      terms.add(canonical);
      for (const s of list) terms.add(normalize(s));
    }
  }
  return terms;
}

export function semanticSearch<T extends SearchableItem>(
  items: T[],
  query: string,
  limit = 10,
): SearchHit<T>[] {
  const rawTokens = tokenize(query);
  const expanded = expandConcepts(query);
  if (!rawTokens.length && !expanded.size) return [];

  const hits: SearchHit<T>[] = [];
  for (const item of items) {
    const hayName = normalize(item.name);
    const hayLoc = normalize(item.location ?? '');
    const hayMeta = normalize([item.category ?? '', ...(item.tags ?? []), ...(item.aliases ?? [])].join(' '));
    const nameWords = hayName.split(' ').filter(Boolean);
    const matchedOn = new Set<string>();
    let score = 0;

    for (const term of expanded) {
      if (hayName.includes(term)) {
        score += rawTokens.includes(term) ? 14 : 9;
        matchedOn.add(term);
      } else if (hayMeta.includes(term)) {
        score += 7;
        matchedOn.add(term);
      } else if (hayLoc.includes(term)) {
        score += 5;
        matchedOn.add(term);
      } else if (term.length >= 4 && nameWords.some((w) => withinEditDistance(term, w, term.length >= 6 ? 2 : 1))) {
        score += 6;
        matchedOn.add(term + '~');
      }
    }

    if (score > 0) hits.push({ item, score, matchedOn: [...matchedOn] });
  }

  return hits
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, limit);
}
