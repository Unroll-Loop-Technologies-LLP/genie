import { matchesTerm } from './languages';
import {
  addOnce,
  available,
  away,
  byId,
  create,
  date,
  lower,
  move,
  owned,
  plan,
  type Data,
  type Item,
} from './model';
import { norm, suggest } from './discovery';

const aliases: Record<string, string[]> = {
  sony: ['camera', 'कैमरा', 'batteries', 'battery', 'lens'],
  passport: ['पासपोर्ट'],
  adapter: ['अडैप्टर', 'एडाप्टर', 'एडॉप्टर'],
  milk: ['दूध', 'doodh'],
  atta: ['आटा'],
  rice: ['चावल', 'chawal'],
  charger: ['चार्जर'],
  keys: ['चाबी', 'chabi'],
};
const pronoun = /^(?:it|this|that|that one|isko|ise|इसे|इसको)$/i;
const includesTerm = (text: string, term: string) =>
  !!term && (' ' + text + ' ').includes(' ' + term + ' ');
const cleanTarget = (s: string) =>
  s.replace(/^(?:(?:my|the|a|an|mera|meri|mere|मेरा|मेरी|the new)\s+)+/i, '').trim();
export function search(d: Data, query: string, prior?: Item, strict = false): Item[] {
  const q = norm(query);
  if (!q) return [];
  if (
    !strict &&
    prior &&
    /^(?:where is it|where did i put it|where is that|isko kahan rakha|ये कहाँ है)$/.test(q)
  )
    return [prior];
  if (pronoun.test(q)) return prior ? [prior] : [];
  const preferred = d.prefs.find((p) => includesTerm(q, norm(p.phrase)));
  if (preferred && (!strict || norm(preferred.phrase) === q))
    return d.items.filter((i) => i.id === preferred.id);
  if (!strict) {
    if (/lent|borrow|उधार/.test(q)) return d.items.filter((i) => i.borrower);
    if (/warrant|वारंटी/.test(q))
      return d.items.filter(
        (i) => owned(i) && i.warranty && i.warranty >= date() && i.warranty <= date(30),
      );
    if (/duplicate/.test(q))
      return d.items.filter((i) => d.items.some((x) => x !== i && norm(x.name) === norm(i.name)));
  }
  const target = cleanTarget(
    q.replace(
      /^(?:where is|where s|find|show me|where did i put|where are|locate|do i own|i need) /,
      '',
    ),
  );
  if (!strict) {
    const exactName = d.items.filter((i) => owned(i) && norm(i.name) === target);
    if (exactName.length) return exactName;
  }

  const matches = d.items.filter((i) => {
    const name = norm(i.name);
    const synonym = Object.entries(aliases).some(
      ([key, words]) =>
        (i.id === key || includesTerm(name, key)) &&
        words.some((w) => (strict ? q === w : includesTerm(q, w))),
    );
    if (synonym || includesTerm(name, q) || norm(i.barcode) === q) return true;
    if (strict) return false;
    return (
      includesTerm(q, name) ||
      matchesTerm(i.id, q, d.language) ||
      includesTerm(name, target) ||
      (/(?:kahan|kahaan|कहाँ|कहां)/.test(q) &&
        includesTerm(name, cleanTarget(q.split(/(?:kahan|kahaan|कहाँ|कहां)/)[0].trim()))) ||
      [i.note, i.room, i.shelf, i.borrower, i.receipt].some(
        (x) => x && (norm(x).includes(q) || includesTerm(q, norm(x))),
      )
    );
  });
  const current = matches.filter(owned);
  return current.length && !/returned|replaced|history/.test(q) ? current : matches;
}

type Step = { label: string; run: (d: Data) => void };
type Answer = { items: Item[]; steps: Step[]; error?: string };
function destination(d: Data, text: string, current = '') {
  const value = text.trim().replace(/^(?:the|my)\s+/i, '');
  const room = [...d.rooms]
    .sort((a, b) => b.length - a.length)
    .find(
      (r) =>
        lower(value) === lower(r) ||
        lower(value).startsWith(lower(r) + ' ') ||
        lower(value).startsWith(lower(r) + ','),
    );
  if (room) return { room, shelf: value.slice(room.length).replace(/^[ ,:.-]+/, '') };
  if (
    current &&
    d.rooms.includes(current) &&
    /pouch|bag|drawer|box|shelf|rack|cabinet|cupboard|wardrobe|पाउच|बैग/i.test(value)
  )
    return { room: current, shelf: value };
}
// Instructions and their arguments must come from the user's text. A model hint is search-only.
export function answer(d: Data, query: string, prior?: Item, hint?: string): Answer {
  const input = query
    .trim()
    .replace(/[.!।]+$/, '')
    .replace(/^(?:please|can you|could you)\s+/i, '');
  const steps: Step[] = [];
  let items: Item[] = [],
    last = prior;
  const stop = (error: string): Answer => ({ items, steps: [], error });
  const find = (): Answer => {
    const matches = hint ? search(d, hint, prior, true) : [];
    return { items: matches.length ? matches : search(d, query, prior), steps: [] };
  };
  if (
    input.length > 480 ||
    /\b(?:never|dont|don['’]t|not|avoid|if|unless|mat|nahi)\b|नहीं|मत |[?]/i.test(input)
  )
    return find();
  const parts = input.split(/\s*(?:;|\band then\b|\bthen\b|\band\b)\s*/i);
  if (parts.length > 5) return stop('Try up to five steps at once.');
  const changed = new Set<string>();
  for (const part of parts) {
    const text = part.trim().replace(/,$/, '');
    const task = text.match(/^remind me (?:to |about )?(.+)$/i);
    if (task) {
      const content = task[1].replace(/\b(it|that)\b/i, () => last?.name || 'it');
      if (/\bit\b/i.test(content) && !last) return stop('Which item should I remind you about?');
      if (d.tasks.some((v) => lower(v) === lower(content)))
        return stop('That reminder is already in Activity.');
      steps.push({ label: 'Activity reminder · ' + content, run: (x) => addOnce(x.tasks, content) });
      continue;
    }
    const shopping = text.match(/^add (.+?) to (?:my |the )?shopping list$/i);
    if (shopping) {
      const name = pronoun.test(shopping[1]) ? last?.name : cleanTarget(shopping[1]);
      if (!name) return stop('Name the product to add to your shopping list.');
      if (d.list.some((v) => lower(v) === lower(name))) return stop('Already on your shopping list.');
      steps.push({ label: 'Shopping list · ' + name, run: (x) => addOnce(x.list, name) });
      continue;
    }
    const add = text.match(/^(?:add|record) (.+?) (?:in|at) (.+)$/i);
    if (add) {
      const name = cleanTarget(add[1]),
        place = destination(d, add[2]);
      if (!name || pronoun.test(name) || !place || /shopping list/i.test(name))
        return stop('Give the product name and an existing room.');
      if (d.items.some((i) => owned(i) && norm(i.name) === norm(name)))
        return stop('That product is already in inventory. Add a second one manually.');
      const kind = suggest(d, name).kind;
      steps.push({
        label: 'Add ' + name + ' · ' + add[2],
        run: (x) => {
          x.items.unshift(create(name, { ...place, kind }));
        },
      });
      continue;
    }
    const relocate =
      text.match(/^(?:move|put|store|keep|i put|i moved) (.+?) (?:to|in|into|at|on) (.+)$/i) ||
      text.match(
        /^(?:maine |मैंने )?(.+?) ((?:\S+ )?(?:pouch|drawer|bag|बैग|पाउच)) (?:mein|me|में) (?:rakha|रखा)(?: hai| है)?$/i,
      );
    const loan = text.match(/^(?:lend|loan|i lent) (.+?) to (.+)$/i);
    const back = text.match(/^(?:mark (.+?) (?:as )?returned|i got (.+?) back)$/i);
    const pack = text.match(/^pack (.+?)(?: for (.+))?$/i);
    const action = relocate || loan || pack || back;
    if (!action)
      return steps.length ? stop('I could not match every step. Nothing will change.') : find();
    const target = cleanTarget(action[1] || action[2]);
    const results = search(d, target, last, true);
    items = [...new Set([...items, ...results])];
    if (results.length !== 1)
      return stop(
        results.length
          ? 'More than one match. Use the full product name.'
          : 'Name one existing product to continue.',
      );
    const item = results[0],
      id = item.id;
    last = item;
    if (
      changed.has(id) ||
      away(d, id) ||
      item.state !== 'Owned' ||
      (back ? !item.borrower : !available(item))
    )
      return stop('Check availability, location or loan status before making this change.');
    changed.add(id);
    if (relocate) {
      const place = destination(d, relocate[2], item.room);
      if (!place) return stop('Use a room in Spaces, followed by an optional shelf or container.');
      steps.push({
        label: 'Move ' + item.name + ' → ' + [place.room, place.shelf].filter(Boolean).join(' · '),
        run: (x) => move(byId(x, id), place.room, place.shelf),
      });
    } else if (loan) {
      const borrower = loan[2].trim();
      steps.push({
        label: 'Lend ' + item.name + ' to ' + borrower,
        run: (x) => {
          byId(x, id).borrower = borrower;
        },
      });
    } else if (back) {
      steps.push({
        label: 'End loan · ' + item.name + ' from ' + item.borrower,
        run: (x) => {
          byId(x, id).borrower = '';
        },
      });
    } else if (pack) {
      const trips = d.trips.filter(
        (t) => t.active && (!pack[2] || includesTerm(norm(t.name), norm(pack[2]))),
      );
      if (trips.length !== 1) return stop('Name one active trip to pack for.');
      const trip = trips[0],
        bag = trip.list.find((p) => p.id === id)?.bag || trip.bags[0];
      if (!bag) return stop('Create a bag for this trip first.');
      steps.push({
        label: 'Pack ' + item.name + ' · ' + trip.name + ' · ' + bag,
        run: (x) => {
          const t = x.trips.find((t) => t.id === trip.id)!,
            i = byId(x, id);
          plan(t, [id]);
          const p = t.list.find((p) => p.id === id)!;
          Object.assign(p, {
            home: JSON.stringify([i.room, i.shelf]),
            bag,
            packed: true,
            back: false,
            place: '',
          });
          move(i, t.name, bag);
        },
      });
    }
  }
  return { items, steps };
}
