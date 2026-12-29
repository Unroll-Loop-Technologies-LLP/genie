const { test } = require('node:test');
const assert = require('node:assert/strict');
const { produce } = require('immer');
const moduleUnderTest = { exports: {} };
const output = require('esbuild').buildSync({
  stdin: {
    contents: ['model', 'gmail', 'discovery', 'intelligence', 'purchaseWardrobe']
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
  fresh,
  byId,
  create,
  database,
  away,
  parseReceipt,
  alignRows,
  parseLines,
  answer,
  importDeliveries,
  canApply,
  recordEvent,
  suggest,
  purchaseFromMail,
  listPurchases,
  MailError,
  wardrobeOrders,
  wardrobeGroup,
} = moduleUnderTest.exports;
function mail(
  subject = 'Order #IN-991 delivered',
  domain = 'amazon.in',
  text = 'Steel spoon Qty 2 ₹1,499.00\nGrand total ₹1,499.00',
) {
  return {
    id: 'A123',
    internalDate: '1786000000000',
    payload: {
      headers: [
        { name: 'From', value: 'Store <noreply@' + domain + '>' },
        { name: 'Subject', value: subject },
        { name: 'Authentication-Results', value: 'mx.google.com; dmarc=pass header.from=' + domain },
      ],
      mimeType: 'multipart/mixed',
      parts: [
        {
          mimeType: 'text/plain',
          filename: 'ignored.txt',
          body: { data: Buffer.from('Kettle ₹888').toString('base64url') },
        },
        { mimeType: 'text/plain', body: { data: Buffer.from(text).toString('base64url') } },
      ],
    },
  };
}
test('bill geometry, units, Indian prices, Devanagari and totals', () => {
  assert.equal(
    alignRows([
      { text: '₹45', x: 100, y: 21, height: 10 },
      { text: 'Milk', x: 5, y: 20, height: 11 },
      { text: 'Total', x: 5, y: 38, height: 10 },
    ]),
    'Milk  ₹45\nTotal',
  );
  const hit = parseReceipt(
    'Bill No. 4382\nDate: 26/12/2026\n1. Steel spoon Qty 2 ₹1,499.00\nMilk 1 L Rs. 70\nआटा ५ किलो ३५०\nTotal ₹1919\nCGST 30\nReturn by 02-01-2027',
  );
  assert.equal(hit.reference, '4382');
  assert.equal(hit.day, '2026-12-26');
  assert.equal(hit.deadline, '2027-01-02');
  assert.deepEqual(hit.lines, [
    { name: 'Steel spoon', price: '₹1,499.00', amount: '2' },
    { name: 'Milk', price: '₹70', amount: '1 L' },
    { name: 'आटा', price: '₹350', amount: '5 किलो' },
  ]);
  assert.deepEqual(
    parseLines('Grand total 67\nDelivery fee 10\nS12345\nSGST ₹2\nxyz@example.com ₹88'),
    [],
  );
});
test('merchant and authentication checks, HTML, nested MIME, missing or ambiguous delivery', () => {
  const normal = purchaseFromMail(mail());
  assert.equal(normal.strong, true);
  assert.equal(normal.reference, 'IN-991');
  assert.equal(normal.lines.length, 1);
  assert.equal(purchaseFromMail(mail(undefined, 'amazon.in.example.org')), undefined);
  const html = mail(
    'Order delivered #448',
    'orders.flipkart.com',
    '<script>Tea ₹900</script><table><tr><td>Mug</td><td>&#8377;240</td></tr></table>',
  );
  html.payload.parts[1].mimeType = 'text/html';
  assert.equal(purchaseFromMail(html).lines[0].name, 'Mug');
  const bad = mail();
  bad.payload.headers.pop();
  assert.equal(purchaseFromMail(bad).strong, false);
  for (const s of [
    'Order #IN-991 not delivered',
    'Order #IN-991 will be delivered',
    'Replacement delivered for Order #IN-991',
    'Order delivered',
  ])
    assert.ok(!purchaseFromMail(mail(s))?.strong);
});
test('read-only Gmail page, size limit, token handling and expiration', async () => {
  const calls = [];
  const page = await listPurchases(
    'fake',
    'older/1',
    new AbortController().signal,
    () => {},
    async (url, opts) => {
      calls.push(url);
      assert.equal(opts.headers.Authorization, 'Bearer fake');
      assert.ok(!url.includes('fake'));
      assert.equal(opts.method, undefined);
      return Response.json(
        url.includes('maxResults=')
          ? { messages: [{ id: 'A123' }, { id: 'big' }], nextPageToken: 'older/2' }
          : url.includes('format=metadata')
            ? { sizeEstimate: url.includes('big') ? 3000000 : 5000 }
            : mail(),
      );
    },
  );
  assert.equal(page.next, 'older/2');
  assert.equal(page.hits.length, 1);
  assert.equal(page.skipped, 1);
  assert.ok(calls[0].includes('older%2F1'));
  assert.equal(calls.length, 4);
  await assert.rejects(
    listPurchases(
      'fake',
      '',
      new AbortController().signal,
      () => {},
      async () => new Response(null, { status: 401 }),
    ),
    /expired/,
  );
});
test('idempotent deliveries, source separation, returns and refunds', () => {
  const d = fresh(false),
    h = purchaseFromMail(mail());
  assert.equal(importDeliveries(d, [h]), 1);
  assert.equal(importDeliveries(d, [h]), 0);
  const i = d.items[0];
  assert.equal(i.room, 'Kitchen');
  assert.equal(i.verified, false);
  assert.equal(i.amount, '2');
  const update = (event) => ({ ...h, event, key: event });
  assert.ok(!canApply(d, update('Refund'), i));
  assert.ok(!canApply(d, { ...update('Returned'), source: 'Myntra' }, i));
  for (const event of ['Return requested', 'Returned', 'Refund']) recordEvent(d, update(event), i.id);
  assert.equal(i.state, 'Returned');
  assert.equal(i.refund, true);
  assert.equal(importDeliveries(d, [{ ...h, key: 'other' }]), 0);
  assert.ok(database.safeParse(d).success);
});
test('ambiguous purchases stay in review, replacements keep original history', () => {
  const d = fresh(false),
    h = purchaseFromMail(mail());
  assert.equal(importDeliveries(d, [h, { ...h, key: 'return', event: 'Return requested' }]), 0);
  assert.equal(importDeliveries(d, [{ ...h, strong: false }]), 0);
  assert.equal(importDeliveries(d, [{ ...h, lines: [h.lines[0], h.lines[0]] }]), 0);
  importDeliveries(d, [h]);
  const i = d.items[0];
  i.serial = 'previous';
  for (const event of ['Warranty raised', 'Replacement due', 'Replacement received'])
    recordEvent(d, { ...h, event, key: event }, i.id);
  assert.equal(i.state, 'Replaced');
  assert.equal(i.claim, true);
  assert.equal(d.items[0].previous, i.id);
  assert.equal(d.items[0].serial, '');
  assert.equal(d.items[0].verified, false);
  assert.ok(database.safeParse(d).success);
});
test('location suggestions learn only from confirmed current inventory', () => {
  const d = fresh(false);
  d.items.push(create('Kettle', { room: 'Office', shelf: 'Cabinet' }));
  assert.equal(suggest(d, 'kettle').shelf, 'Cabinet');
  d.items[0].borrower = 'Jo';
  assert.equal(suggest(d, 'Kettle').room, 'Kitchen');
  assert.equal(suggest(d, 'Mystery parcel').room, '');
});
function apply(d, q, n = 1, prior) {
  const response = answer(d, q, prior);
  assert.equal(response.steps.length, n, response.error || q);
  const next = produce(d, (draft) => {
    for (const step of response.steps) step.run(draft);
  });
  assert.ok(database.safeParse(next).success);
  return next;
}
test('context, Hinglish, multiple steps, review and undo snapshot', () => {
  const d = fresh(),
    prior = answer(d, 'मेरा पासपोर्ट कहाँ है?').items[0];
  assert.equal(prior.id, 'passport');
  const next = apply(d, 'Move it to Office, top drawer and remind me to check it', 2, prior);
  assert.equal(byId(next, 'passport').shelf, 'top drawer');
  assert.equal(byId(d, 'passport').room, 'Bedroom');
  assert.ok(next.tasks.includes('check Passport'));
  assert.equal(answer(next, 'Adapter kahan hai?').items.length, 1);
  const other = apply(d, 'Maine travel adapter red pouch mein rakha hai');
  assert.equal(byId(other, 'adapter').shelf, 'red pouch');
});
test('model output cannot propose writes, ambiguous or unavailable steps fail together', () => {
  const d = fresh();
  for (const q of [
    'I need my camera',
    'Do not lend the camera to Reema',
    'Lend it to Reema',
    'Move passport to Mars',
    'Lend tripod to Ravi',
    'Move passport to Office and delete everything',
    'Pack passport for Rome',
    'Move charger to Office and lend it to Ali',
  ])
    assert.equal(answer(d, q, undefined, 'camera').steps.length, 0, q);
  assert.equal(answer(d, 'international identification', undefined, 'passport').items[0].id, 'passport');
  d.items.push(create('Spare charger', { room: 'Bedroom' }));
  assert.equal(answer(d, 'Pack charger').steps.length, 0);
});
test('packing records the home location and blocks conflicting actions', () => {
  const d = apply(fresh(), 'Pack charger for Goa');
  assert.ok(away(d, 'charger'));
  assert.equal(byId(d, 'charger').room, 'Goa');
  assert.equal(answer(d, 'Move charger to Bedroom').steps.length, 0);
  assert.deepEqual(JSON.parse(d.trips[0].list.find((p) => p.id === 'charger').home), ['Office', 'Desk']);
});
test('add, loan, loan return and shopping list', () => {
  let d = apply(fresh(false), 'Add red clock in Bedroom, side table');
  d = apply(d, 'Lend red clock to Kavya');
  assert.equal(d.items[0].borrower, 'Kavya');
  d = apply(d, 'I got red clock back');
  assert.equal(d.items[0].borrower, '');
  d = apply(d, 'Add green tea to my shopping list');
  assert.ok(d.list.includes('green tea'));
});

test('one return email supports individual confirmations for multiple products', () => {
  const d = fresh(false);
  const h = purchaseFromMail(
    mail(
      undefined,
      undefined,
      'Red kettle Rs 250\nSteel spoon Rs 50\nRecommended for you\nWatch Rs 200',
    ),
  );
  assert.equal(importDeliveries(d, [h]), 2);
  const event = { ...h, key: 'return1', event: 'Returned' };
  recordEvent(d, event, d.items[0].id);
  assert.equal(d.items[1].state, 'Owned');
  assert.ok(canApply(d, event, d.items[1]));
  recordEvent(d, event, d.items[1].id);
  assert.ok(d.items.every((i) => i.state === 'Returned'));
});

test('partial words do not outrank the interpreted search term', () => {
  const d = fresh();
  const q = 'Where is my travel document?';
  assert.equal(answer(d, q).items.length, 0);
  assert.deepEqual(
    answer(d, q, undefined, 'passport').items.map((i) => i.id),
    ['passport'],
  );
  assert.deepEqual(
    answer(d, 'Where is my charger?').items.map((i) => i.id),
    ['charger'],
  );
});

test('clothing, footwear and wearables retain their wardrobe types across sync', () => {
  const d = fresh(false);
  const h = purchaseFromMail(
    mail(
      'Order #IN-532 delivered',
      'myntra.com',
      'Cotton T-shirt Rs 799\nBlack Jeans Rs 899\nAnarkali Kurta Set With Dupatta Rs 1250\nRunning Shoes Rs 999\nSteel Watch Rs 1250\nSilk Dupatta Rs 750\nGold Jhumkas Rs 680\nSteel Spoon Rs 20',
    ),
  );
  assert.equal(importDeliveries(d, [h]), 8);
  const items = database.parse(JSON.parse(JSON.stringify(d))).items;
  assert.deepEqual(items.map(wardrobeGroup), [
    'Tops',
    'Bottoms',
    'Dresses & sets',
    'Shoes',
    'Watches',
    'Scarves & dupattas',
    'Jewellery',
    '',
  ]);
  assert.equal(items[4].wearType, 'Watch');
  assert.equal(items[2].garment, 'Dress');
  assert.equal(wardrobeOrders(d).length, 7);
  recordEvent(d, { ...h, key: 'returnOne', event: 'Returned' }, d.items[3].id);
  assert.equal(wardrobeOrders(d).length, 6);
  assert.equal(importDeliveries(d, [h]), 0);
});
test('avoid lookalikes and unsupported categories', () => {
  for (const name of [
    'Shoe rack',
    'Key ring',
    'Ring light',
    'Bottle cap',
    'Watch strap',
    'Shower cap',
    'Shoe polish',
    'Laptop stand',
    'Top load detergent',
  ])
    assert.equal(wardrobeGroup({ name, ...suggest(fresh(false), name) }), '', name);
});

test('Gmail HTTP error includes API detail message', async () => {
  const errReq = async () => ({
    ok: false,
    status: 403,
    json: async () => ({ error: { message: 'Gmail API has not been used in project before' } }),
  });
  await assert.rejects(
    () => listPurchases('token', '', new AbortController().signal, () => {}, errReq),
    (err) =>
      err instanceof MailError &&
      err.message.includes('Check Gmail API access and read-only consent.') &&
      err.message.includes('Gmail API has not been used in project before'),
  );
});

test('Ajio and Flipkart fashion lines sort into Wardrobe groups', () => {
  const d = fresh(false);
  const ajio = purchaseFromMail(
    mail('Order #AJ-901 delivered', 'ajio.com', 'Linen Shirt Rs 1199\nChino Trousers Rs 1499'),
  );
  const fkMail = mail(
    'Order #FK-410 delivered',
    'flipkart.com',
    'Canvas Sneakers Rs 1599\nLeather Belt Rs 499',
  );
  fkMail.id = 'fk410';
  const flipkart = purchaseFromMail(fkMail);
  assert.equal(importDeliveries(d, [ajio, flipkart]), 4);
  const groups = d.items.map(wardrobeGroup);
  assert.deepEqual(groups, ['Shoes', 'Bags & belts', 'Tops', 'Bottoms']);
});
test('Myntra-style split rows and price-free delivery messages are review only', () => {
  const h = purchaseFromMail(
    mail(
      'Order #IN-202 delivered',
      'myntra.com',
      'Yellow dress\nSize: M\nQuantity: 2\nRs 1,999\nTotal ₹1,999',
    ),
  );
  assert.deepEqual(h.lines, [{ name: 'Yellow dress', amount: '2', price: '₹1,999' }]);
  assert.ok(!h.strong);
  const item = purchaseFromMail(
    mail('Delivered OD9876543210123', 'flipkart.com', 'Product: Sport Smartwatch\nThank you'),
  );
  assert.equal(item.reference, 'OD9876543210123');
  assert.equal(item.lines[0].price, '');
  assert.ok(!item.strong);
});
