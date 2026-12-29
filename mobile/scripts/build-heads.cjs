const fs = require('fs');
const lines = (f) => fs.readFileSync(require('path').join(process.argv[2], f), 'utf8').split(/\r?\n/);
const base = lines('base.obj');
const points = base.filter((l) => l.startsWith('v ')).map((l) => l.split(' ').slice(1).map(Number));
let group;
const faces = [];
for (const l of base) {
  if (l.startsWith('g ')) group = l.slice(2).trim();
  if (l.startsWith('f ')) {
    const vs = l
      .split(' ')
      .slice(1)
      .filter(Boolean)
      .map((x) => Number(x.split('/')[0]) - 1);
    if (group === 'body') faces.push(vs);
  }
}
function model(sex) {
  const p = points.map((a) => a.slice());
  for (const l of lines('asian-' + sex + '-young.target')) {
    if (!/^\d/.test(l)) continue;
    const [i, x, y, z] = l.split(/\s+/).map(Number);
    p[i] = p[i].map((c, j) => c + [x, y, z][j]);
  }
  return p;
}
// Extract only the face and cranium from the CC0 base, leaving out body and rig.
function head(sex) {
  const male = sex === 'male',
    top = male ? 8.1 : 6.78,
    cut = male ? 5.82 : 4.66;
  const p = model(sex),
    vertices = [],
    indices = [],
    used = new Map();
  function index(i) {
    if (!used.has(i)) {
      const [x, y, z] = p[i];
      used.set(i, vertices.length / 3);
      vertices.push(
        ...[x * 0.22, 3.625 + (y - top) * (male ? 0.2 : 0.222), (z - (male ? 0.47 : 0.42)) * 0.21].map(
          (v) => Math.round(v * 10000),
        ),
      );
    }
    return used.get(i);
  }
  for (const f of faces) {
    if (f.some((i) => p[i][1] < cut || Math.abs(p[i][0]) > 1.5)) continue;
    const [a, b, c, d] = f.map(index);
    indices.push(a, b, c);
    if (d !== undefined) indices.push(a, c, d);
  }
  return { vertices, indices };
}
fs.writeFileSync('assets/heads.json', JSON.stringify({ Male: head('male'), Female: head('female') }));
