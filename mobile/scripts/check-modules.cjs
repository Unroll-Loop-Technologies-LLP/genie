const { test } = require('node:test');
const assert = require('node:assert/strict');
const moduleUnderTest = { exports: {} };
const output = require('esbuild').buildSync({
  stdin: {
    contents: [
      'attributes',
      'outfitHistory',
      'aiMeter',
      'shipments',
      'semanticSearch',
      'proactive',
      'memory',
      'byokProviders',
      'calendarEvents',
      'gmailBackfill',
      'pdfInvoice',
      'outlookMail',
      'productImage',
    ]
      .map((s) => "export * from './src/" + s + "'")
      .join('\n'),
    resolveDir: process.cwd(),
  },
  platform: 'node',
  bundle: true,
  write: false,
  format: 'cjs',
});
new Function('module', 'require', output.outputFiles[0].text)(moduleUnderTest, require);
const {
  extractAttributes,
  recordOutfitWear,
  rankOutfitsForOccasion,
  summarizeUsage,
  reconcileShipments,
  semanticSearch,
  buildRecommendations,
  createMemory,
  appendTurn,
  resolveFollowUp,
  compactMemory,
  validateByokKey,
  interpretWithByok,
  classifyEvent,
  listUpcomingCalendarEvents,
  createCheckpoint,
  runBackfill,
  extractPdfText,
  listOutlookPurchases,
  extractProductImages,
} = moduleUnderTest.exports;

test('extractAttributes parses brand, model, size and colour', () => {
  assert.deepEqual(extractAttributes('Nike Air Zoom Pegasus 40 UK 9 Black'), {
    brand: 'Nike',
    colour: 'Black',
    size: 'UK 9',
  });
  assert.deepEqual(extractAttributes('Fabindia Cotton Kurta Size L Navy Blue'), {
    brand: 'Fabindia',
    colour: 'Navy Blue',
    size: 'L',
  });
  assert.deepEqual(extractAttributes('Sony A7 IV Camera 24-70mm GM II'), {
    brand: 'Sony',
    model: 'A7 IV',
  });
  assert.deepEqual(extractAttributes('Apple MacBook Pro 14" M3 Space Grey'), {
    brand: 'Apple',
    colour: 'Space Grey',
    size: '14"',
    model: 'M3',
  });
});

test('rankOutfitsForOccasion avoids repeats and hides unavailable looks', () => {
  const candidates = [
    { outfitId: 'o1', name: 'Emerald Kurta Set', itemIds: ['t1', 'b1'], occasions: ['Wedding'], available: true },
    { outfitId: 'o2', name: 'Blue Linen Look', itemIds: ['t2', 'b2'], occasions: ['Wedding'], available: true },
    { outfitId: 'o3', name: 'Laundry Outfit', itemIds: ['t3'], occasions: ['Wedding'], available: false },
  ];
  const history = recordOutfitWear([], {
    outfitId: 'o1',
    itemIds: ['t1', 'b1'],
    occasion: 'Wedding',
    date: '2026-12-27',
  });
  const ranked = rankOutfitsForOccasion(candidates, history, 'Wedding', '2026-12-30', 14);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].outfitId, 'o2');
  assert.equal(ranked[1].outfitId, 'o1');
  assert.match(ranked[1].repeatWarning, /Worn 3 days ago/);
});

test('summarizeUsage ignores failed/deduped events and enforces caps cleanly', () => {
  const freeEvents = Array.from({ length: 16 }, (_, i) => ({
    id: 'a' + i,
    kind: 'ask',
    date: '2026-12-30',
    costPaise: 0,
    status: 'succeeded',
  }));
  freeEvents.push({ id: 'f1', kind: 'ask', date: '2026-12-30', costPaise: 500, status: 'failed' });
  const freeSum = summarizeUsage(freeEvents, 'free', '2026-12-30');
  assert.equal(freeSum.asksToday, 16);
  assert.equal(freeSum.remainingAsksToday, 0);
  assert.equal(freeSum.allowed, false);
  assert.equal(freeSum.quarterBillablePaise, 0);

  const paygSum = summarizeUsage(
    [
      { id: 'p1', kind: 'extract', date: '2026-12-10', costPaise: 30000, status: 'succeeded' },
      { id: 'p2', kind: 'extract', date: '2026-12-10', costPaise: 30000, status: 'deduped' },
      { id: 'p3', kind: 'ask', date: '2026-12-20', costPaise: 25000, status: 'succeeded' },
    ],
    'payg',
    '2026-12-30',
    50000,
    false,
  );
  assert.equal(paygSum.quarterBillablePaise, 55000);
  assert.equal(paygSum.discountedAnnualQuarterPaise, 44000);
  assert.equal(paygSum.allowed, false);
});

test('reconcileShipments merges split deliveries idempotently and tracks pending qty', () => {
  const events = [
    {
      eventId: 'e1',
      merchant: 'Amazon',
      reference: 'IN-4125',
      status: 'ordered',
      date: '2026-12-20',
      lines: [
        { name: 'Steel spoon', qty: 2 },
        { name: 'Red kettle', qty: 1 },
      ],
    },
    {
      eventId: 'e2',
      merchant: 'Amazon',
      reference: 'IN-4125',
      status: 'delivered',
      date: '2026-12-22',
      lines: [{ name: 'Steel spoon', qty: 1 }],
    },
    {
      eventId: 'e2', // duplicate replay must not double-count
      merchant: 'Amazon',
      reference: 'IN-4125',
      status: 'delivered',
      date: '2026-12-22',
      lines: [{ name: 'Steel spoon', qty: 1 }],
    },
  ];
  const [order] = reconcileShipments(events);
  assert.equal(order.complete, false);
  assert.equal(order.hasMissing, true);
  const spoon = order.lines.find((l) => l.name === 'Steel spoon');
  assert.equal(spoon.delivered, 1);
  assert.equal(spoon.pending, 1);
  assert.equal(spoon.state, 'partial');
  const kettle = order.lines.find((l) => l.name === 'Red kettle');
  assert.equal(kettle.state, 'pending');
});

test('semanticSearch resolves synonyms, Hinglish, and minor typos offline', () => {
  const items = [
    { id: '1', name: 'Passport', location: 'Bedroom · Document drawer' },
    { id: '2', name: '65W USB-C Charger', location: 'Blue backpack' },
    { id: '3', name: 'Milk 1L', location: 'Fridge' },
  ];
  assert.equal(semanticSearch(items, 'Where is my travel document?')[0].item.id, '1');
  assert.equal(semanticSearch(items, 'Mera charget kahan hai?')[0].item.id, '2');
  assert.equal(semanticSearch(items, 'doodh')[0].item.id, '3');
});

test('buildRecommendations prioritizes urgent items and respects dismissals', () => {
  const recs = buildRecommendations(
    [
      { id: 'cam', name: 'Sony A7 IV', warrantyUntil: '2027-01-03' },
      { id: 'milk', name: 'Milk', kind: 'pantry', stockStatus: 'low', expiryDate: '2026-12-31' },
      { id: 'bot', name: 'Water bottle', confirmed: false, location: 'Kitchen' },
    ],
    [{ id: 'goa', name: 'Goa', startDate: '2027-01-01', unpackedCount: 3 }],
    '2026-12-30',
    new Set(['pantry:milk:low']),
  );
  assert.equal(recs.some((r) => r.id === 'pantry:milk:low'), false);
  assert.equal(recs[0].priority, 'high');
  assert.ok(recs.some((r) => r.kind === 'trip_unpacked'));
  assert.ok(recs.some((r) => r.kind === 'location_unverified'));
});

test('conversation memory resolves English and Hinglish pronouns across turns', () => {
  let mem = createMemory(6);
  mem = appendTurn(mem, {
    role: 'assistant',
    text: 'Your passport is in Bedroom.',
    itemId: 'passport',
    itemName: 'passport',
    location: 'Bedroom',
    timestamp: 1,
  });
  const en = resolveFollowUp(mem, 'Move it to Office drawer');
  assert.equal(en.usedContext, true);
  assert.equal(en.referencedItemId, 'passport');
  assert.equal(en.resolvedQuery, 'Move passport to Office drawer');

  const hi = resolveFollowUp(mem, 'usko bag mein daal do');
  assert.equal(hi.usedContext, true);
  assert.equal(hi.resolvedQuery, 'passport bag mein daal do');

  assert.equal(compactMemory(mem, 1).turns.length, 1);
  assert.equal(compactMemory(mem, 1).lastItemId, 'passport');
});

test('BYOK validates keys and calls provider without silent fallback', async () => {
  const fakeOpenAi = 'sk-' + 'example-0000000000';
  const fakeAnthropic = 'sk-ant-' + 'example-00000000';
  const fakeGemini = 'AIza' + 'Example00000000000000';
  assert.equal(validateByokKey('openai', fakeOpenAi), true);
  assert.equal(validateByokKey('openai', 'bad-key'), false);
  assert.equal(validateByokKey('anthropic', fakeAnthropic), true);
  assert.equal(validateByokKey('gemini', fakeGemini), true);

  const mockOpenAi = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'Passport!' } }] }),
  });
  const res = await interpretWithByok(
    { provider: 'openai', model: 'gpt-4o-mini', apiKey: fakeOpenAi },
    'Where is my travel document?',
    undefined,
    mockOpenAi,
  );
  assert.equal(res.term, 'Passport');
  assert.equal(res.provider, 'openai');

  const rejectFetch = async () => ({ ok: false, status: 401, json: async () => ({}) });
  await assert.rejects(
    () =>
      interpretWithByok(
        { provider: 'anthropic', model: 'claude-3-5-haiku-latest', apiKey: fakeAnthropic },
        'Where is my charger?',
        undefined,
        rejectFetch,
      ),
    /rejected \(HTTP 401\).*No Genie credit/,
  );
});

test('Google Calendar lists upcoming events and classifies trips vs weddings', async () => {
  assert.deepEqual(classifyEvent('Goa vacation flight'), { occasion: 'Trip', isTrip: true });
  assert.deepEqual(classifyEvent('Riya wedding reception'), { occasion: 'Wedding', isTrip: false });
  const mockCal = async () => ({
    ok: true,
    json: async () => ({
      items: [
        { id: 'c1', summary: 'Goa Trip', start: { date: '2027-01-02' }, end: { date: '2027-01-06' } },
        { id: 'c2', summary: 'Wedding reception', start: { dateTime: '2027-01-04T19:00:00Z' } },
      ],
    }),
  });
  const events = await listUpcomingCalendarEvents(
    'token',
    new AbortController().signal,
    10,
    '2026-12-30T00:00:00Z',
    mockCal,
  );
  assert.equal(events.length, 2);
  assert.equal(events[0].isTrip, true);
  assert.equal(events[1].occasion, 'Wedding');
});

test('runBackfill resumes checkpoints, retries transient failure, and deduplicates IDs', async () => {
  let calls = 0;
  const fetchPage = async (token) => {
    calls++;
    if (calls === 1) throw new Error('429');
    if (!token) return { nextPageToken: 'p2', checked: 2, matched: 2, messageIds: ['m1', 'm2'] };
    return { nextPageToken: '', checked: 2, matched: 2, messageIds: ['m2', 'm3'] };
  };
  const cp = await runBackfill(createCheckpoint(), fetchPage, {
    maxPages: 5,
    signal: new AbortController().signal,
    onRetryWait: async () => {},
  });
  assert.equal(cp.completed, true);
  assert.equal(cp.pagesDone, 2);
  assert.equal(cp.totalChecked, 4);
  assert.equal(cp.totalMatched, 3); // m2 deduplicated!
});

test('extractPdfText extracts Tj/TJ text and flags image-only PDFs for OCR', () => {
  const samplePdf = '%PDF-1.4\n/Type /Page\nBT (Order #IN-4125) Tj [(Steel ) -10 (spoon Rs 250)] TJ ET';
  const ok = extractPdfText(samplePdf);
  assert.equal(ok.needsOcr, false);
  assert.equal(ok.pageHints, 1);
  assert.match(ok.text, /Order #IN-4125/);
  assert.match(ok.text, /Steel spoon Rs 250/);

  const scanned = extractPdfText('%PDF-1.4\n/Type /Page\nstream <binary> endstream');
  assert.equal(scanned.needsOcr, true);
});

test('listOutlookPurchases filters supported merchants and strips HTML', async () => {
  const mockGraph = async () => ({
    ok: true,
    json: async () => ({
      value: [
        {
          id: 'o1',
          subject: 'Your Amazon.in order delivered',
          from: { emailAddress: { address: 'ship@amazon.in' } },
          receivedDateTime: '2026-12-28T10:00:00Z',
          body: { contentType: 'html', content: '<p>Sony A7 IV</p><br><div>Rs 199990</div>' },
        },
        {
          id: 'o2',
          subject: 'Huge cashback offer today',
          from: { emailAddress: { address: 'promo@amazon.in' } },
          receivedDateTime: '2026-12-28T11:00:00Z',
          body: { contentType: 'text', content: 'Click here' },
        },
      ],
    }),
  });
  const rows = await listOutlookPurchases('token', new AbortController().signal, 10, mockGraph);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].merchant, 'Amazon');
  assert.match(rows[0].text, /Sony A7 IV/);
});

test('extractProductImages keeps HTTPS merchant CDN photos and blocks pixels/icons', () => {
  const html = `
    <img src="https://tracker.example.com/pixel.gif" width="1" height="1">
    <img src="http://insecure.example.com/item.jpg">
    <img src="https://m.media-amazon.com/images/I/camera.jpg" width="400" height="400">
    <img src="https://assets.example.com/social-logo.png" width="200" height="200">
    <img src="https://cdn.other.com/photo.jpg" width="300" height="300">
  `;
  const imgs = extractProductImages(html);
  assert.equal(imgs[0], 'https://m.media-amazon.com/images/I/camera.jpg');
  assert.equal(imgs.length, 2);
});
