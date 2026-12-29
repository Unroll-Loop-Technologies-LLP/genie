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
  const db = (page = p) =>
    page.evaluate(async () => {
      const record = await new Promise((resolve, reject) => {
        const open = indexedDB.open('genie-v2');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const req = open.result.transaction('vault').objectStore('vault').get('inventory');
          req.onsuccess = () => {
            open.result.close();
            resolve(req.result);
          };
          req.onerror = () => reject(req.error);
        };
      });
      if (record.key.extractable || localStorage.getItem('genie.inventory.v1'))
        throw Error('Insecure migration');
      const clear = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: record.iv },
        record.key,
        record.ciphertext,
      );
      return JSON.parse(new TextDecoder().decode(clear));
    });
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
    await p.goto(process.env.GENIE_PREVIEW_URL || 'http://127.0.0.1:8081/', {
      timeout: 50000,
      waitUntil: 'domcontentloaded',
    });
    await p.getByText('Good morning, Hades').waitFor({ timeout: 40000 });

    switch (flow) {
      case 13: {
        await next('Purchases');
        await btn('Import a receipt');
        await field('Original bill text').fill(
          'Invoice #IN-1324\nCotton kurta set Rs 1200\nSteel Watch Rs 950\nCanvas shoes Rs 900\nShoe rack Rs 530\nTotal Rs 3580',
        );
        await btn('Extract products');
        await btn('Review lines');
        await pause();
        await btn('Import 4 items');
        await pause();
        await btn('View wardrobe purchases');
        await pause();
        await wait('Cotton kurta set');
        await wait('Steel Watch');
        await wait('Canvas shoes');
        assert.equal(await p.getByText('Shoe rack', { exact: true }).count(), 0);
        const imported = (await db()).items.filter((i) => i.receipt === 'IN-1324');
        assert.equal(imported.length, 4);
        assert.equal(imported[0].garment, 'Dress');
        assert.equal(imported[1].wearType, 'Watch');
        assert.equal(imported[2].garment, 'Shoes');
        assert.equal(imported[3].kind, 'Belonging');
        assert.ok(imported.every((i) => !i.verified));
        console.log('RECEIPT TO GROUPED WARDROBE PASS');
        break;
      }
      case 12: {
        await next('Purchases');
        await btn('Import a receipt');
        await field('Original bill text').fill(
          'Order #IN-9362\nDate: 23/12/2026\nSteel spoon Qty 2 Rs 320.00\nTotal Rs 320.00',
        );
        await btn('Extract products');
        assert.equal(await field('Receipt reference').inputValue(), 'IN-9362');
        await btn('Review lines');
        await pause();
        assert.equal(await field('Item 1').inputValue(), 'Steel spoon');
        await btn('Import 1 item');
        await btn('Confirm Kitchen');
        await pause();
        const imported = (await db()).items.find((i) => i.receipt === 'IN-9362');
        assert.ok(imported.verified && imported.amount === '2' && imported.room === 'Kitchen');
        await btn('Ask Genie');
        await field('Message').fill('Move my steel spoon to Office, drawer and remind me to check it');
        await btn('Send message');
        await wait('Review these changes');
        assert.equal((await db()).items.find((i) => i.id === imported.id).room, 'Kitchen');
        await btn('Confirm changes');
        await pause();
        const saved = await db();
        assert.equal(saved.items.find((i) => i.id === imported.id).room, 'Office');
        assert.ok(saved.tasks.includes('check Steel spoon'));
        await btn('Undo');
        await pause();
        const undo = await db();
        assert.equal(undo.items.find((i) => i.id === imported.id).room, 'Kitchen');
        assert.ok(!undo.tasks.includes('check Steel spoon'));
        console.log('BILL EXTRACTION, CONFIRMED MULTI-STEP ACTION & UNDO PASS');
        break;
      }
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
        await btn('Ask Genie');
        await next('Sony A7 IV Kit');
        await pause(200);
        await home();
        await btn('Ask Genie');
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
      case 10: {
        const selected = async (name) =>
          p
            .locator('[aria-current="page"][aria-label="' + name + '"]')
            .first()
            .waitFor();
        for (const name of ['Add', 'Profile', 'Ask Genie', 'Home']) {
          await btn(name);
          await selected(name);
        }
        await btn('Voice input');
        await wait('Speak to Genie');
        await wait('Use your keyboard microphone');
        await field('Question').fill('Where is my camera?');
        await btn('Ask Genie');
        await wait('Where is my camera?');
        await selected('Ask Genie');
        await btn('Voice input');
        await wait('Use your keyboard microphone');
        await home();
        await btn('Speak');
        await wait('Speak to Genie');
        console.log('FLOW TABS AND KEYBOARD DICTATION PASS');
        break;
      }
      case 9: {
        await next('Wardrobe');
        await btn('Terracotta midi dress');
        await btn('Black flats');
        const visible = async (name) => {
          const layer = p.locator('img[src*="/' + name + '.webp"]').first();
          await layer.waitFor({ state: 'attached' });
          await layer.evaluate((img) => img.decode());
        };
        await visible('Female-Regular-front-rust');
        await visible('front-dress-black');
        await btn('My clothes');
        await btn('Black flats');
        for (const name of [
          'Female-Regular-front-green',
          'Female-Regular-front-jean',
          'front-pants-black',
        ])
          await visible(name);
        await btn('Teal anarkali');
        await visible('Female-Regular-front-teal');
        await btn('Edit avatar');
        await btn('Male');
        await btn('Full');
        const [picker] = await Promise.all([p.waitForEvent('filechooser'), btn('Choose face photo')]);
        await picker.setFiles('assets/fitting/faceMale.webp');
        await btn('Zoom out');
        await btn('Left');
        await btn('Apply avatar');
        await visible('Male-Full-front-teal');
        await wait('Male · Full · My face');
        assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('genie.avatar.v1'))), {
          sex: 'Male',
          shape: 'Full',
        });
        assert.ok(!JSON.stringify(await db()).includes('data:image/jpeg'));
        await btn('Try on');
        await btn('3D');
        const frame = p.frameLocator('iframe');
        await frame.locator('[data-angle="90"]').click();
        await frame.getByText('90°', { exact: true }).waitFor();
        await btn('Edit avatar');
        await btn('Remove photo');
        await btn('Apply avatar');
        await wait('Male · Full');
        await btn('2D');
        await btn('Separates');
        await btn('Back');
        await visible('Male-Full-back-blue');
        await p.reload();
        await wait('Good morning, Hades');
        await next('Wardrobe');
        await wait('Male · Full');
        console.log('AVATAR, LAYERS AND LOCAL PORTRAIT PASS');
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
        await btn('Ask Genie');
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
      case 11: {
        const legacy = await db();
        legacy.language = 'తెలుగు';
        legacy.items[0].shelf = 'Migration test';
        const migrated = await b.newPage();
        try {
          await migrated.addInitScript((value) => {
            if (!sessionStorage.getItem('seeded')) {
              localStorage.setItem('genie.inventory.v1', value);
              sessionStorage.setItem('seeded', '1');
            }
          }, JSON.stringify(legacy));
          await migrated.goto(p.url());
          await migrated.getByText('Good morning, Hades').waitFor();
          assert.equal(await migrated.evaluate(() => localStorage.getItem('genie.inventory.v1')), null);
          await migrated.reload();
          await migrated.getByText('Good morning, Hades').waitFor();
          assert.deepEqual(await db(migrated), legacy);
          await migrated.evaluate(() => localStorage.setItem('genie.inventory.v1', '{broken'));
          await migrated.reload();
          await migrated.getByText(/Cannot read your local collection/).waitFor();
          assert.equal(
            await migrated.evaluate(() => localStorage.getItem('genie.inventory.v1')),
            '{broken',
          );
          await migrated.evaluate(() => localStorage.removeItem('genie.inventory.v1'));
          await migrated.getByRole('button', { name: 'Retry' }).click();
          await migrated.getByText('Good morning, Hades').waitFor();
          assert.deepEqual(await db(migrated), legacy);
          console.log('MIGRATION, REOPEN AND INVALID SOURCE PRESERVATION PASS');
        } finally {
          await migrated.close();
        }
        break;
      }
      case 5: {
        const original = await db();
        await more('Privacy & backup');
        await btn('Export backup');
        const code = await field('Recovery key').innerText();
        const [download] = await Promise.all([
          p.waitForEvent('download'),
          btn('I saved my key · Export file'),
        ]);
        const bytes = await require('fs').promises.readFile(await download.path());
        const records = JSON.parse(bytes.toString());
        assert.equal(records.format, 'genie-recovery-v1');
        assert(!records.items && !bytes.toString().includes(code));
        await btn('Clear all & start empty');
        await btn('Confirm · Clear all');
        await pause();
        assert.equal((await db()).items.length, 0);
        await more('Privacy & backup');
        const [picker] = await Promise.all([p.waitForEvent('filechooser'), btn('Restore from file')]);
        await picker.setFiles({ name: 'sample.json', mimeType: 'application/json', buffer: bytes });
        await field('Enter recovery key').fill('A'.repeat(43) + '=');
        await btn('Unlock backup');
        await wait('Wrong key or damaged backup. Nothing was replaced.');
        await field('Enter recovery key').fill(code);
        await btn('Unlock backup');
        await wait('Confirm · Restore backup');
        assert.equal((await db()).items.length, 0);
        await btn('Confirm · Restore backup');
        await wait('Good morning, Hades');
        assert.deepEqual(await db(), original);
        console.log('ENCRYPTED BACKUP, WRONG KEY AND RESTORE PASS');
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
    for (let flow = 0; flow < 14; flow++) await run(b, flow);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
