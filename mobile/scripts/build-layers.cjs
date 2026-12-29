// Compile the fitting-room sprite sheets to registered transparent layers.
// Native views display complete layers. No runtime crop IDs, nested SVG clips
// or device dependent texture translations are involved.
const fs = require('fs'),
  { chromium } = require('playwright-core');
const profiles = require('../src/fit.json');
const out = 'assets/fitting';
const images = ['dresses', 'separates', 'portraits'].map(
  (k) => 'data:image/png;base64,' + fs.readFileSync('assets/' + k + '.png').toString('base64'),
);
const index = {};
fs.mkdirSync(out, { recursive: true });
async function make() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    await page.exposeFunction('writeLayer', (name, url) => {
      const file = name + '.webp';
      fs.writeFileSync(out + '/' + file, Buffer.from(url.split(',')[1], 'base64'));
      index[name] = "require('../assets/fitting/" + file + "')";
    });
    await page.evaluate(
      async ({ images, profiles }) => {
        const [dresses, separates, portraits] = await Promise.all(
          images.map(async (src) => {
            const img = new Image();
            img.src = src;
            await img.decode();
            return img;
          }),
        );
        function canvas(w = 316, h = 895) {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          return c;
        }
        const stage = canvas(),
          c = stage.getContext('2d', { willReadFrequently: true });
        const clear = () => {
          c.setTransform(1, 0, 0, 1, 158, -60);
          c.clearRect(-158, 60, 316, 895);
        };
        const clip = (path, draw) => {
          c.save();
          c.clip(new Path2D(path));
          draw();
          c.restore();
        };
        function photo(sheet, x, y, path) {
          clip(path, () => c.drawImage(sheet, -x, -y));
        }
        function blend(rows, y) {
          for (let i = 1; i < rows.length; i++) {
            const [a, l] = rows[i - 1],
              [b, r] = rows[i];
            if (y <= b) {
              const t = Math.max(0, (y - a) / (b - a));
              return l + (r - l) * t;
            }
          }
          return rows.at(-1)[1];
        }
        async function layer(name, profile) {
          const [shoulder, waist, hip, calf] = profile;
          const table = [
            [60, 1],
            [188, 1],
            [235, shoulder],
            [293, shoulder],
            [382, waist],
            [480, hip],
            [555, hip],
            [720, calf],
            [839, 1],
            [955, 1],
          ];
          const result = canvas(),
            d = result.getContext('2d');
          for (let y = 0; y < 895; y++) {
            const w = 316 * blend(table, y + 60);
            d.drawImage(stage, 0, y, 316, 1, (316 - w) / 2, y, w, 1);
          }
          await window.writeLayer(name, result.toDataURL('image/webp', 0.96));
        }
        const tops = ['bomber', 'blue', 'green', 'stripe'],
          pants = ['trouser', 'jean', 'sand', 'cargo'],
          gowns = ['teal', 'rose', 'ink', 'rust'];
        for (const rear of [false, true]) {
          const off = rear ? 978 : 0,
            side = rear ? 'back' : 'front';
          // A complete ankle and foot are always rendered together. One continuous
          // calf behind each hem connects the shorter dresses to every shoe.
          for (const dress of [false, true])
            for (const [i, name] of ['gold', 'black', 'tan', 'white'].entries()) {
              clear();
              const center = [103, 302, 498, 701][i];

              const gap = dress ? 0 : 8;
              for (const s of [-1, 1]) {
                c.save();
                c.translate(s * gap, 0);
                const shift = i === 0 ? (rear ? [2, 1] : [-3, -2])[s < 0 ? 0 : 1] : i === 1 ? 2 : 0;
                // Match the calf to the shortest hem, preserving the entire ankle
                // from the chosen shoe and excluding the sneaker tongue.
                const edge = i < 2 ? 862 : 820;
                c.save();
                c.translate(0, 726);
                c.scale(1, (edge - 726 + 1) / ((i < 2 ? 840 : 820) - 770));
                c.translate(0, -770);
                photo(dresses, 701, off, 'M' + (s < 0 ? -60 : 0) + ' 770h60V841h-60Z');
                c.restore();
                photo(
                  dresses,
                  center - shift,
                  off,
                  'M' + (s < 0 ? -79 : 0) + ' ' + edge + 'h79V930h-79Z',
                );
                c.restore();
              }
              await layer(side + '-' + (dress ? 'dress' : 'pants') + '-' + name, [1, 1, 1, 1]);
            }
          for (const [sex, shapes] of Object.entries(profiles)) {
            for (const [shape, profile] of Object.entries(shapes)) {
              const prefix = sex + '-' + shape + '-' + side + '-';
              // Keep the upper face separate from shoulder and waist shaping.
              function portrait() {
                if (sex === 'Female') return;
                const cx = rear ? 940 : 325;
                const cut = rear
                  ? 'M-49 76H49V169L25 178L21 182H-21L-25 178L-49 169Z'
                  : 'M-49 76H49V170L26 182Q0 207 -26 182L-49 170Z';
                c.fillStyle = '#b98360';
                c.fillRect(-21, 170, 42, 25);
                clip(cut, () => c.drawImage(portraits, cx - 180, 36, 360, 414, -49, 80, 98, 114));
              }
              for (let i = 0; i < 4; i++) {
                clear();
                c.save();
                c.translate(0, -55);
                c.scale(1.055, 1.055);
                const start = sex === 'Male' ? 215 : 124;
                const sides = [
                  'M-103 ' + start + 'H98V580',
                  'M-100 ' + start + 'H100V555L88 700H68',
                  'M-101 ' + start + 'H99V700',
                  'M-97 ' + start + 'H102',
                ];
                const hems = [
                  'L120 835L55 837Q23 843 0 842L-56 844L-103 840',
                  'V826H-68V700H-92V578L-100 560',
                  'L99 765L54 762Q36 772 5 765L-12 766Q-30 771 -47 766L-107 769V730L-101 690',
                  'V758L42 754L1 755L-5 748L-12 754L-50 757L-100 757V580L-97 565',
                ];
                if (rear)
                  hems.splice(
                    0,
                    4,
                    'L120 834L55 841Q0 849 -50 844L-103 840',
                    'V830H-68V700H-92V578L-100 560',
                    'L99 765L50 771Q28 773 0 770Q-27 775 -57 769L-107 768V730L-101 690',
                    'V764L46 760Q22 766 -1 758L-8 759L-48 763L-100 765V580L-97 565',
                  );
                photo(dresses, [103, 302, 502, 701][i], off, sides[i] + hems[i] + 'Z');
                c.restore();
                portrait();
                await layer(prefix + gowns[i], profile);
                clear();
                const waist = rear ? [412, 388, 392, 390] : [388, 391, 390, 387];
                const split = waist[i];
                const x = [103, 303, 501, 701][i];
                // Convert each waistband to the same seam independent of the top.
                const startY = i === 0 ? (rear ? 416 : 423) : split;
                const edge = startY - (i === 0 ? 3 : 5);
                const cutoffs = rear ? [844, 846, 847, 864] : [840, 839, 843, 854];
                c.save();
                c.translate(0, 388);
                c.scale(1, (849 - 388) / (849 - startY));
                c.translate(0, -startY);
                const bottom =
                  'M-67 ' +
                  edge +
                  'H67L77 445L97 459V566L90 ' +
                  cutoffs[i] +
                  'H-90L-97 566V459L-77 445Z';
                photo(separates, x, off, bottom);
                c.restore();
                // Make only the gap *between* the lower legs transparent.
                const frame = c.getImageData(0, 0, 316, 895);
                for (let y = 500; y < 820; y++)
                  for (let x = 137; x < 179; x++) {
                    const j = 4 * (y * 316 + x);
                    if (Math.min(...frame.data.slice(j, j + 3)) > 240) frame.data[j + 3] = 0;
                  }
                c.putImageData(frame, 0, 0);
                await layer(prefix + pants[i], profile);
                clear();
                const bomber = i === 0;
                const join =
                  bomber && !rear
                    ? 'L65 417L34 421L30 387L-30 387L-34 420L-66 416'
                    : 'L60 ' + split + 'Q0 ' + (split + (rear ? -2 : 5)) + ' -60 ' + split;
                const width = bomber ? 102 : 99;
                const left = bomber
                  ? '-66 ' + split + 'L-75 434L-77 480'
                  : '-63 ' + split + 'L-77 435L-79 480';
                const right = bomber ? '75 480L73 436L65 ' : '78 480L76 436L63 ';
                const outline =
                  'M-' +
                  width +
                  ' ' +
                  (sex === 'Male' ? 178 : 75) +
                  'H' +
                  width +
                  'V480L' +
                  right +
                  (split + 2) +
                  join +
                  'L' +
                  left +
                  'H-' +
                  width +
                  'Z';
                c.save();
                c.translate(0, 196);
                c.scale(1, (390 - 196) / (split - 196));
                c.translate(0, -196);
                photo(separates, x, off, outline);
                c.restore();
                portrait();
                await layer(prefix + tops[i], profile);
              }
            }
          }
        }
        // These portrait tiles are also the colour reference for 3D faces.
        for (const [sex, cx, cy] of [
          ['Female', 320, 865],
          ['Male', 325, 248],
        ]) {
          const tile = canvas(256, 320);
          tile.getContext('2d').drawImage(portraits, cx - 157, cy - 200, 314, 400, 0, 0, 256, 320);
          await window.writeLayer('face' + sex, tile.toDataURL('image/webp', 0.98));
        }
      },
      { images, profiles },
    );
    const code = Object.entries(index)
      .filter(([k]) => !k.startsWith('face'))
      .map(([k, v]) => "  '" + k + "': " + v + ',')
      .join('\n');
    fs.writeFileSync(
      'src/layers.ts',
      '// Generated by scripts/build-layers.cjs\nexport const layers:Record<string,number>={\n' +
        code +
        '\n};\n',
    );
  } finally {
    await browser.close();
  }
}
make().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
