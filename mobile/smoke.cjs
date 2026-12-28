// Each flow runs in an isolated browser context with fresh sample data.
const { chromium } = require('playwright-core'),
  assert = require('assert').strict;

async function run(b, flow) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(8000);
  let err = [];
  p.on('pageerror', (e) => err.push(String(e)));
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && err.length < 6) {
      console.log(m.type(), m.text().slice(0, 520));
      err.push(m.text());
    }
  });
  const db = () => p.evaluate(() => JSON.parse(localStorage.getItem('genie.inventory.v1')));
  const pause = (n = 210) => p.waitForTimeout(n),
    btn = (n) => p.getByRole('button', { name: n, exact: true }).first().click(),
    tap = (n) => p.getByText(n, { exact: true }).first().click(),
    field = (n) => p.getByLabel(n, { exact: true }).first(),
    wait = (n) => p.getByText(n, { exact: true }).first().waitFor(),
    next = async (n) => {
      await tap(n);
      await pause();
    },
    home = () => btn('Home'),
    more = async (n) => {
      await home();
      await btn('All features');
      await next(n);
    },
    body = async () => console.log((await p.locator('body').innerText()).slice(0, 650));
  try {
    await p.goto('http://localhost:8081/', { timeout: 50000, waitUntil: 'domcontentloaded' });
    await p.getByText('Good morning, Hades').waitFor({ timeout: 40000 });

    switch (flow) {
      case 0: {
        await next('Wardrobe');
        const piece = (name) => p.getByRole('button', { name, exact: true }).first();
        for (const name of [
          'Teal anarkali',
          'Rose kurta set',
          'Indigo shirt dress',
          'Terracotta midi dress',
          'Gold flats',
          'Black flats',
          'Tan loafers',
          'White sneakers',
        ]) {
          assert.equal(await piece(name).locator('svg image').count(), 1, name);
        }
        await btn('Separates');
        for (const name of [
          'Cherry bomber',
          'Sky shirt',
          'Forest tee',
          'Breton top',
          'Black trousers',
          'Indigo jeans',
          'Sand trousers',
          'Olive cargos',
        ]) {
          assert.equal(await piece(name).locator('svg image').count(), 1, name);
        }
        await btn('Next piece');
        await pause(200);
        await btn('Back');
        await pause(200);
        await btn('Save & add to trip');
        await next('Goa');
        await pause(200);
        await next('USB-C charger');
        await btn('Confirm packed');
        await next('USB-C charger');
        await btn('Hotel · Panaji');
        await field('Where in the room?').fill('Socket');
        await btn('Confirm at stay');
        await btn('Checkout');
        await wait('1 still at a stay');
        await pause(200);
        await next('USB-C charger');
        await btn('Repack in bag');
        await next('USB-C charger');
        await btn('Confirm back home');
        await btn('Flight check');
        await btn('Air India');
        await pause(200);
        const d = await db();
        assert.equal(d.items.find((i) => i.id === 'charger').room, 'Office');
        assert.equal(d.trips[0].list.length, 6);
        console.log('OUTFIT & TRIP PASS');
        break;
      }
      case 1: {
        await next('Purchases');
        await btn('Import a receipt');
        await btn('Gmail sample');
        await btn('Review lines');
        await pause(200);
        await btn('Import 2 items');
        await btn('Confirm all suggested rooms');
        await pause();
        await p.reload();
        await wait('Good morning, Hades');
        await next('Purchases');
        await tap('Steel lunch box');
        await btn('Warranty raised');
        await btn('Request replacement');
        await btn('Replacement received');
        await pause();
        await home();
        await next('Purchases');
        await tap('Reading lamp');
        await btn('Start return');
        await btn('Confirm returned');
        await btn('Confirm refund');
        await pause();
        const data = await db();
        assert(data.items.find((i) => i.name === 'Reading lamp').refund);
        assert(data.items.some((i) => i.previous));
        console.log('PURCHASE PASS');
        await home();
        await next('Pantry');
        await pause(200);
        await btn('Add to shopping list');
        await btn('Shopping list · 1');
        await wait('Atta');
        console.log('KITCHEN PASS');
        break;
      }
      case 2: {
        await btn('Add');
        await field('Item name').fill('Green scarf');
        await btn('Kitchen');
        await btn('Add item');
        await pause();
        await field('Search inventory').fill('green scarf');
        await field('Search inventory').press('Enter');
        await tap('Green scarf');
        await next('Move');
        await btn('Bedroom');
        await field('Shelf (optional)').fill('Top Shelf');
        await btn('Save');
        await next('Lend');
        await field('Borrower name').fill('Dev');
        await btn('Save');
        await wait('With Dev');
        await next('Return');
        await btn('Mark returned');
        await btn('Share item');
        await pause(200);
        await home();
        await btn('Ask AI');
        await next('Sony A7 IV Kit');
        await pause(200);
        await home();
        await btn('Ask AI');
        await btn('Adapter kahan hai?');
        await pause();
        await pause(200);
        console.log('SEARCH PASS');
        break;
      }
      case 3: {
        await btn('All features');
        await pause(200);
        await next('Family');
        await field('Member name').fill('Anu');
        await btn('Child');
        await btn('Add member');
        await wait('Anu');
        await more('Assistants');
        await btn('Alexa');
        await btn('Enable preview access');
        await btn('Shared names');
        await btn('Approve local preview');
        await field('Paste a sample reply').fill('test');
        await btn('Keep as unverified');
        await wait('External AI · Unverified');
        await more('Plans & usage');
        await btn('Annual commitment');
        await wait('Estimated ₹240.00');
        await btn('Preview Familia');
        await pause();
        await more('Privacy & backup');
        await pause(200);
        const data = await db();
        assert.equal(data.members.length, 5);
        assert.equal(data.plan, 'Familia');
        console.log('ACCOUNTS PASS');
        break;
      }
      case 4: {
        await next('Wardrobe');
        await btn('My clothes');
        await next('Add clothing');
        await field('Item name').fill('Linen shirt');
        const [picker] = await Promise.all([p.waitForEvent('filechooser'), btn('Choose photo')]);
        await picker.setFiles('assets/icon.png');
        await wait('Remove photo');
        await btn('Add item');
        await next('My clothes');
        await btn('Linen shirt');
        await btn('Larger');
        await btn('Save look');
        await btn('Saved looks');
        await wait('Linen shirt');
        console.log('Personal photos & outfit pass');
        break;
      }
      case 8: {
        await next('Wardrobe');
        await btn('3D');
        const rotate = async (angle) => {
          const frame = p.frameLocator('iframe');
          await frame.locator('[data-angle="' + angle + '"]').click();
          await frame.getByText(angle + '°', { exact: true }).waitFor();
        };
        await rotate(90);
        await btn('Accessories');
        for (const piece of [
          'Classic watch',
          'Emerald chain',
          'Gold jhumkas',
          'Red bangles',
          'Rose dupatta',
          'Tan handbag',
        ])
          await btn(piece);
        await rotate(0);
        await btn('Pixel');
        await rotate(180);
        await btn('Try on');
        await btn('Separates');
        await btn('3D');
        await rotate(0);
        await btn('2D');
        await wait('Accessories · 6');
        console.log('3D AND PIXEL PASS');
        break;
      }
      case 7: {
        await next('Wardrobe');
        await btn('Accessories');
        await pause();
        for (const piece of [
          'Classic watch',
          'Smartwatch',
          'Emerald chain',
          'Gold jhumkas',
          'Silver bracelet',
          'Diamond ring',
          'Red bangles',
          'Straw hat',
          'Silk scarf',
          'Rose dupatta',
          'Tan handbag',
        ])
          await btn(piece);
        await wait('Accessories · 10');
        await btn('Switch side');
        await btn('Close-up');
        await btn('Full look');
        await btn('Save look');
        await pause();
        const record = (await db()).looks[0];
        assert.equal(record.ids.length, 12);
        assert(!record.ids.includes('acc-Watch'));
        assert(record.swapped.includes('acc-Handbag'));
        await p.reload();
        await wait('Good morning, Hades');
        await next('Wardrobe');
        await btn('Accessories');
        await wait('Accessories · 10');
        await btn('Save & add to trip');
        await next('Goa');
        await pause();
        assert((await db()).trips[0].list.some((x) => x.id === 'acc-Ring'));
        await home();
        await next('Wardrobe');
        await btn('Accessories');
        await btn('Clear accessories');
        await btn('Add accessory');
        await field('Item name').fill('My silver chain');
        await btn('Chain');
        await btn('Add item');
        await wait('Accessories · 1');
        await btn('Save look');
        await pause();
        const saved = await db();
        assert.equal(saved.items[0].kind, 'Accessory');
        assert(saved.looks[0].ids.includes(saved.items[0].id));
        await btn('Add accessory');
        await field('Item name').fill('My anklet');
        await btn('Other');
        await btn('Ankle');
        await btn('Small');
        const [picker] = await Promise.all([p.waitForEvent('filechooser'), btn('Choose photo')]);
        await picker.setFiles('assets/icon.png');
        await wait('Remove photo');
        await btn('Add item');
        await wait('Accessories · 2');
        await btn('Close-up');
        await btn('Switch side');
        await btn('Save look');
        await pause();
        const updated = await db();
        const item = updated.items.find((i) => i.name === 'My anklet');
        assert.equal(item.placement, 'Ankle');
        assert.equal(item.wearSize, 'Small');
        assert(updated.looks[0].swapped.includes(item.id));
        console.log('ACCESSORIES PASS');
        break;
      }
      case 6: {
        await btn('Profile');
        await next('Settings');
        await btn('Language');
        await btn('International');
        assert.equal(await p.getByRole('radio').count(), 4);
        await btn('All');
        await btn('Show all 128 regional choices');
        assert.equal(await p.getByRole('radio').count(), 156);
        const choose = async (filter, name) => {
          await field('Search languages').fill(filter);
          await p.getByRole('radio', { name, exact: true }).click();
          await wait('Settings');
          await pause();
          assert.equal((await db()).language, name);
        };
        await choose('తెలుగు', 'Telugu');
        await p.reload();
        await wait('నమస్కారం, Hades');
        await btn('Ask AI');
        await btn('పాలు');
        await wait('Milk');
        for (const [q, name] of [
          ['Tulu', 'Tulu'],
          ['рус', 'Russian'],
          ['中文', 'Chinese (Simplified)'],
          ['中文', 'Chinese (Traditional)'],
          ['日本', 'Japanese'],
          ['हिंदी', 'Hindi'],
          ['English', 'English'],
        ]) {
          await btn('Profile');
          await next('Settings');
          await btn('Language');
          await choose(q, name);
        }
        await home();
        await wait('Good morning, Hades');
        console.log('LANGUAGES PASS', err.length);
        break;
      }
      case 5: {
        await more('Privacy & backup');
        const [download] = await Promise.all([p.waitForEvent('download'), btn('Export backup')]);
        const bytes = await require('fs').promises.readFile(await download.path());
        const records = JSON.parse(bytes.toString());
        assert.equal(records.version, 1);
        const [picker] = await Promise.all([p.waitForEvent('filechooser'), btn('Restore from file')]);
        await picker.setFiles({ name: 'sample.json', mimeType: 'application/json', buffer: bytes });
        await wait('Confirm · Restore backup');
        console.log('VALIDATED BACKUP PREVIEW', records.items.length);
        break;
      }
    }
    assert.deepEqual(err, []);
  } catch (error) {
    await body();
    throw error;
  } finally {
    await p.close();
  }
}
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (let flow = 0; flow < 9; flow++) await run(b, flow);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
