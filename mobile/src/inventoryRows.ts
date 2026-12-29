import type { Data } from './model';
export const schema = `
 PRAGMA journal_mode=WAL;
 PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS collection(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS belongings(id TEXT PRIMARY KEY,room TEXT NOT NULL,shelf TEXT NOT NULL,barcode TEXT NOT NULL,kind TEXT NOT NULL,body TEXT NOT NULL) WITHOUT ROWID;
 CREATE INDEX IF NOT EXISTS by_location ON belongings(room,shelf);
 CREATE INDEX IF NOT EXISTS by_barcode ON belongings(barcode) WHERE barcode<>'';
 CREATE INDEX IF NOT EXISTS by_kind ON belongings(kind);
`;
export type StoredRow = { id: string; body: string };
type Db = { runAsync: (sql: string, ...values: (string | number)[]) => Promise<{ changes: number }> };

export async function applyChanges(db: Db, previous: Data | undefined, data: Data, revision: number) {
  const { items, ...rest } = data;
  const body = JSON.stringify({ ...rest, order: items.map((i) => i.id) });
  const result =
    revision === 0
      ? await db.runAsync('INSERT INTO collection(id,revision,body) VALUES(1,1,?)', body)
      : await db.runAsync(
          'UPDATE collection SET body=?,revision=revision+1 WHERE id=1 AND revision=?',
          body,
          revision,
        );
  if (result.changes !== 1) throw Error('Collection changed in another session');
  const old = new Map(previous?.items.map((i) => [i.id, i]));
  for (const i of items) {
    const existing = old.get(i.id);
    old.delete(i.id);
    if (existing === i) continue;
    await db.runAsync(
      'INSERT OR REPLACE INTO belongings(id,room,shelf,barcode,kind,body) VALUES(?,?,?,?,?,?)',
      i.id,
      i.room,
      i.shelf,
      i.barcode,
      i.kind,
      JSON.stringify(i),
    );
  }
  for (const id of old.keys()) await db.runAsync('DELETE FROM belongings WHERE id=?', id);
}
export function decodeRows(body: string, rows: StoredRow[]) {
  const { order, ...rest } = JSON.parse(body);
  const records = new Map(rows.map((row) => [row.id, row.body]));
  if (!Array.isArray(order) || order.length !== records.size) throw Error('Incomplete collection');
  const items = order.map((id) => {
    const value = records.get(id);
    if (!value) throw Error('Missing item');
    records.delete(id);
    const item = JSON.parse(value);
    if (item.id !== id) throw Error('Incorrect item');
    return item;
  });
  return { ...rest, items };
}
