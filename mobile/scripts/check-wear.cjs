const test = require('node:test');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const path = require('node:path');

const modPath = path.resolve(__dirname, '../src/wearContract.ts');
const built = esbuild.buildSync({
  entryPoints: [modPath],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
});
const m = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(require, m, m.exports);
const { WEAR_PATHS, handleWearMessage } = m.exports;

function fixture() {
  const events = [];
  return {
    events,
    state: {
      items: [
        { id: 'cam-1', name: 'Sony A7 IV Kit', location: 'Office · Top Shelf', confirmed: true, keywords: ['camera'] },
        { id: 'chg-1', name: '65W USB-C Charger', location: 'Blue Backpack', confirmed: false, keywords: ['adapter'] },
      ],
      checklist: [
        { id: 'trip-1', label: 'Travel adapter', kind: 'trip', done: false },
        { id: 'pan-1', label: 'Oats 1kg', kind: 'pantry', done: true },
      ],
      status: {
        lowPantryCount: 2,
        expiringWarrantyCount: 1,
        activeTripName: 'Goa',
        activeTripPacked: 4,
        activeTripTotal: 6,
      },
      onConfirm: (id) => events.push(['confirm', id]),
      onToggleChecklist: (id, done) => events.push(['toggle', id, done]),
      onCapture: (text) => events.push(['capture', text]),
    },
  };
}

test('ASK resolves matching inventory item and returns location', () => {
  const { state } = fixture();
  const res = handleWearMessage(WEAR_PATHS.ASK, { q: 'where is my camera' }, state);
  assert.equal(res.path, WEAR_PATHS.ASK_REPLY);
  assert.equal(res.payload.id, 'cam-1');
  assert.equal(res.payload.location, 'Office · Top Shelf');
  assert.equal(res.payload.confirmed, true);
});

test('ASK returns null for empty or unknown query', () => {
  const { state } = fixture();
  assert.equal(handleWearMessage(WEAR_PATHS.ASK, { q: '   ' }, state).payload, null);
  assert.equal(handleWearMessage(WEAR_PATHS.ASK, { q: 'violin' }, state).payload, null);
});

test('CONFIRM validates ID before invoking callback', () => {
  const { state, events } = fixture();
  assert.equal(handleWearMessage(WEAR_PATHS.CONFIRM, { id: '../bad' }, state).payload.ok, false);
  assert.equal(handleWearMessage(WEAR_PATHS.CONFIRM, { id: 'cam-1' }, state).payload.ok, true);
  assert.deepEqual(events, [['confirm', 'cam-1']]);
});

test('CHECKLIST_TOGGLE validates ID and toggles item', () => {
  const { state, events } = fixture();
  assert.equal(handleWearMessage(WEAR_PATHS.CHECKLIST_TOGGLE, { id: 'missing', done: true }, state).payload.ok, false);
  assert.equal(handleWearMessage(WEAR_PATHS.CHECKLIST_TOGGLE, { id: 'trip-1', done: true }, state).payload.ok, true);
  assert.deepEqual(events, [['toggle', 'trip-1', true]]);
});

test('CAPTURE strips control chars and queues note for phone review', () => {
  const { state, events } = fixture();
  assert.equal(handleWearMessage(WEAR_PATHS.CAPTURE, { text: '' }, state).payload.ok, false);
  assert.equal(handleWearMessage(WEAR_PATHS.CAPTURE, { text: 'Passport\nin\tdrawer' }, state).payload.queued, true);
  assert.deepEqual(events, [['capture', 'Passport in drawer']]);
});

test('STATUS and CHECKLIST return bounded snapshots', () => {
  const { state } = fixture();
  assert.equal(handleWearMessage(WEAR_PATHS.STATUS, {}, state).payload.activeTripName, 'Goa');
  assert.equal(handleWearMessage(WEAR_PATHS.CHECKLIST, {}, state).payload.items.length, 2);
  assert.equal(handleWearMessage('/unknown', {}, state), null);
});
