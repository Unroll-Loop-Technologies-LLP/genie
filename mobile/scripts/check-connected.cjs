const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

// Fresh local device per run, exercising the actual signed Worker and D1.
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const base = 'http://127.0.0.1:8081';
  const button = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const wait = (text) => page.getByText(text, { exact: false }).first().waitFor();
  const issues = [],
    actions = [];
  page.setDefaultTimeout(32000);
  page.on('pageerror', (error) => issues.push(error.message.slice(0, 170)));
  page.on('request', (request) => {
    if (request.url() !== base + '/api/') return;
    const envelope = request.postDataJSON();
    if (request.method() !== 'POST' || !envelope.signature || typeof envelope.payload !== 'string')
      issues.push('Invalid envelope');
    actions.push(Buffer.from(envelope.action, 'base64').toString());
  });
  async function privacy() {
    await button('Profile');
    await page.getByText('Privacy & backup', { exact: true }).first().click();
    await wait('Genie connection');
  }
  try {
    await page.goto(base, { timeout: 90000, waitUntil: 'domcontentloaded' });
    await wait('Good morning, Hades');
    await privacy();
    await button('Check connection');
    await wait('Connected to Genie. Google sign-in configuration received.');
    console.log('PASS signed device registration and account.config');
    await button('Sync now');
    await button('Confirm encrypted sync');
    await wait('Sync verified');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await wait('Good morning, Hades');
    await privacy();
    await button('Review synced copy');
    await wait(/^Verified \d+ items/);
    await button('Cancel');
    console.log('PASS encrypted sync, reload with persistent keys and verified review');
    await button('Ask Genie');
    await page.getByLabel('Message', { exact: true }).first().fill('Where is my travel document?');
    await button('Send message');
    await button('Search with Genie');
    await wait('Search term “passport”');
    await wait('Document drawer');
    assert.equal(await page.getByRole('button', { name: 'Confirm changes' }).count(), 0);
    console.log('PASS Ask Genie and model-assisted inventory lookup');
    await privacy();
    await button('Remove synced copy');
    await button('Confirm removal');
    await wait('Synced copy removed');
    for (const action of [
      'device.register',
      'account.config',
      'object.put',
      'object.get',
      'genie.interpret',
      'object.delete',
      'device.revoke',
    ])
      assert.ok(actions.includes(action), action);
    assert.deepEqual(issues, []);
    console.log('PASS signed removal and device revocation');
  } catch (e) {
    console.error(
      issues,
      actions,
      (
        await page
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(0, 490),
    );
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 440));
  process.exitCode = 1;
});
