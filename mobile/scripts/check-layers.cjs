// Validate the complete registered image set in a browser canvas independently
// of React Native. Missing rows reveal a detached foot, shirt or waistband.
const { chromium } = require('playwright-core');

const profiles = require('../src/fit.json');
const fs = require('node:fs');
async function check() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1060, height: 860 } });

    const files = fs
      .readdirSync('assets/fitting')
      .filter((f) => f.endsWith('.webp') && !f.startsWith('face'));
    const { total, failures } = await page.evaluate(
      async ({ profiles, files }) => {
        const load = async ([file, data]) => {
          const img = new Image();
          img.src = 'data:image/webp;base64,' + data;
          await img.decode();
          return [file.slice(0, -5), img];
        };
        const images = Object.fromEntries(await Promise.all(files.map(load)));
        document.body.innerHTML = '';
        document.body.style.cssText =
          'margin:0;background:white;display:grid;grid-template-columns:repeat(8,132px);';
        const c = document.createElement('canvas');
        c.width = 110;
        c.height = 310;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        const dresses = ['teal', 'rose', 'ink', 'rust'],
          shoes = ['gold', 'black', 'tan', 'white'];
        const tops = ['bomber', 'blue', 'green', 'stripe'],
          pants = ['trouser', 'jean', 'sand', 'cargo'];
        let total = 0;
        const failures = [];
        for (const sex of Object.keys(profiles))
          for (const shape of Object.keys(profiles[sex]))
            for (const side of ['front', 'back']) {
              const prefix = sex + '-' + shape + '-' + side + '-';
              const outfits = [
                ...dresses.map((d) => [d]),
                ...tops.flatMap((t) => pants.map((p) => [p, t])),
              ];
              for (const pieces of outfits)
                for (const shoe of shoes) {
                  const keys = [
                    side + '-' + (pieces.length === 1 ? 'dress' : 'pants') + '-' + shoe,
                    ...pieces.map((p) => prefix + p),
                  ];
                  ctx.fillStyle = 'white';
                  ctx.fillRect(0, 0, c.width, c.height);
                  for (const k of keys) ctx.drawImage(images[k], 0, 0, c.width, c.height);
                  const frame = ctx.getImageData(0, 0, c.width, c.height).data;
                  let gap = 0;
                  for (let y = 18; y < 290; y++) {
                    let count = 0;
                    for (let x = 0; x < c.width; x++) {
                      const i = 4 * (y * c.width + x);
                      if (Math.min(frame[i], frame[i + 1], frame[i + 2]) < 224) count++;
                    }
                    gap = count < 3 ? gap + 1 : 0;
                    if (gap > 1) {
                      failures.push([keys, y]);
                      break;
                    }
                  }
                  total++;
                }
              if (shape === 'Regular' || shape === 'Full') {
                for (let i = 0; i < 8; i++) {
                  const elements = [
                    side + '-' + (i < 4 ? 'dress' : 'pants') + '-' + shoes[i % 4],
                    ...(i < 4 ? [dresses[i]] : [pants[(i + 1) % 4], tops[i % 4]]).map((k) => prefix + k),
                  ];
                  const stage = document.createElement('div');
                  stage.style.cssText = 'height:179px;position:relative;';
                  for (const k of elements) {
                    const layer = images[k].cloneNode();
                    layer.style.cssText = 'height:177px;position:absolute;left:28px;';
                    stage.appendChild(layer);
                  }
                  document.body.appendChild(stage);
                }
              }
            }
        return { total, failures };
      },
      {
        profiles,
        files: files.map((file) => [file, fs.readFileSync('assets/fitting/' + file).toString('base64')]),
      },
    );
    if (process.argv[2]) await page.screenshot({ fullPage: true, path: process.argv[2] });
    console.log(total + ' outfits checked, ' + failures.length + ' gaps');
    if (failures.length) {
      console.error(failures.slice(0, 4));
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
