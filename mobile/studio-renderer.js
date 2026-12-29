'use strict';
const el = (id) => document.getElementById(id);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-0.98, 0.98, 1.96, -1.96, 0.01, 30);
camera.position.set(0, 1.96, 7);
camera.lookAt(0, 1.85, 0);
const avatar = new THREE.Group();
avatar.name = 'Genie';
scene.add(avatar);
const halves = [-1, 1];
const tau = Math.PI * 2;
const colours = new Map();
function material(hex) {
  if (hex.isMaterial) return hex;
  if (!colours.has(hex))
    colours.set(
      hex,
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: hex === gold ? 0.4 : 0.82,
        metalness: hex === gold ? 0.28 : 0,
        side: THREE.DoubleSide,
      }),
    );
  return colours.get(hex);
}
function layer(name) {
  const g = new THREE.Group();
  g.name = name;
  avatar.add(g);
  return g;
}
function mesh(parent, geo, colour) {
  const m = new THREE.Mesh(geo, material(colour));
  parent.add(m);
  return m;
}
const ballGeometry = new THREE.SphereGeometry(1, 32, 20);
function oval(parent, colour, x, y, z, rx, ry, rz) {
  const m = mesh(parent, ballGeometry, colour);
  m.position.set(x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}
function line(parent, colour, points, radius) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return mesh(parent, new THREE.TubeGeometry(path, 24, radius, 8, false), colour);
}
const fit = globalThis.genieFit;
const [shoulder, waist, hip, calf] = fit.dimensions;
const male = fit.sex === 'Male',
  style = fit.style,
  separate = !!fit.bottom;
const skin = '#bc825e',
  gold = '#efbe67',
  hair = '#211b1b',
  dark = '#181719';
const sx = 0.328 * shoulder,
  wx = (male ? 0.279 : 0.245) * waist,
  hx = 0.342 * hip;
const depth = 0.178 * Math.sqrt(waist),
  wristX = Math.max(hx + 0.15, sx + 0.137);
const teal = style === 'teal',
  rose = style === 'rose',
  rust = style === 'rust',
  ink = style === 'ink',
  jacket = style === 'bomber';
const trim = teal ? gold : rose ? '#ffdeaf' : ink ? '#192c4a' : jacket ? '#661c30' : fit.colour;
const body = layer('Avatar'),
  clothes = layer('Clothing'),
  footwear = layer('Shoes');
function texture(canvas) {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.89, side: THREE.DoubleSide });
}
function fabric() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  c.fillStyle = fit.colour;
  c.fillRect(0, 0, 512, 512);
  if (rose || teal) {
    c.fillStyle = trim;
    c.strokeStyle = trim;
    c.lineWidth = 1.1;
    for (let y = 0; y < 530; y += 32)
      for (let x = ((y / 32) % 2) * 16; x <= 512; x += 32) {
        c.save();
        c.translate(x, y);
        for (let i = 0; i < 6; i++) {
          c.rotate(tau / 6);
          c.beginPath();
          c.ellipse(0, 4, 1.2, 2.2, 0, 0, tau);
          c.fill();
        }
        if (rose) {
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(17, 6, 16, 32);
          c.stroke();
        }
        c.restore();
      }
    if (teal) for (const y of [443, 452, 457, 486, 494, 504]) c.fillRect(0, y, 512, 3);
  } else if (style === 'stripe') {
    c.fillStyle = '#223548';
    for (let i = 0; i < 512; i += 33) c.fillRect(0, i, 512, 13);
  }
  for (let i = 0; i < 512; i += 3) {
    c.fillStyle = '#ffffff0c';
    c.fillRect(i, 0, 1, 512);
    c.fillStyle = '#1008110a';
    c.fillRect(0, i, 512, 1);
  }
  return texture(canvas);
}
// Rings run from the bottom up. Texture seams face backwards.
function surface(parent, colour, rows, trouserSide = 0) {
  const pos = [],
    uv = [],
    indices = [],
    n = 96;
  rows.forEach(([y, rx, rz, cx = 0, cz = 0, fold = 0], i) => {
    for (let j = 0; j <= n; j++) {
      const a = tau * (j / n - 0.5),
        f = 1 + fold * (Math.cos(14 * a + 0.48 * y) + 0.26 * Math.cos(23 * a - y));
      let x = cx + Math.sin(a) * rx * f,
        z = cz + Math.cos(a) * rz * f;
      // Blend each leg into its half of the waistband above the inseam.
      // The inside edges meet on the same centre line, front and back.
      if (trouserSide && y > 1.53) {
        const t = Math.min(1, (y - 1.53) / 0.3),
          sign = trouserSide;
        let b = Math.atan2(Math.sin(a) * sign, Math.cos(a));
        if (b < -Math.PI / 2) b += tau;
        const u = Math.min(Math.PI, Math.max(0, (b + Math.PI / 4) / 1.5));
        x = x * (1 - t) + sign * (Math.abs(cx) + rx) * Math.sin(u) * t;
        z = z * (1 - t) + rz * Math.cos(u) * t;
      }
      pos.push(x, y, z);
      uv.push(j / n, (y - rows[0][0]) / (rows.at(-1)[0] - rows[0][0] || 1));
      const k = i * (n + 1) + j;
      if (i && j < n) indices.push(k - n - 1, k - n, k, k, k - n, k + 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(parent, geo, colour);
}
async function head() {
  const { vertices, indices } = fit.head;
  const p = vertices.map((x) => x / 10000),
    uv = [];
  for (let i = 0; i < p.length; i += 3) {
    if (p[i + 1] < 3.18) {
      p[i] = Math.max(-0.093, Math.min(0.093, p[i]));
      p[i + 2] = Math.max(-0.095, Math.min(0.099, p[i + 2]));
    }
  }
  const geo = new THREE.BufferGeometry();
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 480;
  const c = canvas.getContext('2d');
  const img = new Image();
  img.src = fit.face?.uri || fit.portrait;
  try {
    await img.decode();
    if (fit.face) {
      const { zoom, x, y } = fit.face;
      const h = 337,
        size = h * zoom;
      c.drawImage(img, 192 - size / 2 + x * h, 289 - size / 2 + y * h, size, size);
    } else c.drawImage(img, 0, 0, 384, 480);
  } catch {}
  c.globalCompositeOperation = 'destination-in';
  c.translate(192, 289);
  c.scale(1, 1.32);
  const fade = c.createRadialGradient(0, 0, 0, 0, 0, 149);
  fade.addColorStop(0, 'white');
  fade.addColorStop(0.75, 'white');
  fade.addColorStop(1, 'transparent');
  c.fillStyle = fade;
  c.fillRect(-200, -300, 400, 600);
  c.resetTransform();
  c.globalCompositeOperation = 'destination-over';
  c.fillStyle = skin;
  c.fillRect(0, 0, 384, 480);
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = p.slice(i, i + 3);
    uv.push(z < 0.034 ? 0 : 0.5 + x / 0.377, 0.5 + (y - 3.411) / 0.47);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // A projection across the eye sockets keeps the gaze aligned with the photo.
  const portrait = texture(canvas);
  mesh(body, geo, portrait);
  for (const s of halves) {
    const eye = oval(body, portrait, s * 0.062, 3.41, 0.142, 0.045, 0.035, 0.032);
    const g = (eye.geometry = ballGeometry.clone()),
      v = g.attributes.position;
    for (let k = 0; k < v.count; k++)
      g.attributes.uv.setXY(
        k,
        0.5 + (s * 0.062 + v.getX(k) * 0.045) / 0.377,
        0.5 + (v.getY(k) * 0.035 - 0.001) / 0.47,
      );
  }
  surface(body, skin, [
    [2.92, 0.151, 0.12],
    [3.07, 0.102, 0.105],
    [3.19, 0.095, 0.105],
    [3.32, 0.124, 0.113],
  ]);
  oval(body, hair, 0, 3.455, -0.072, 0.19, 0.222, 0.202);
  oval(body, hair, 0, 3.563, -0.022, 0.192, 0.127, 0.205);
  for (const s of halves) {
    oval(body, hair, s * 0.162, 3.489, 0.027, 0.033, 0.104, 0.103).rotation.z = s * 0.12;
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      line(
        body,
        i % 3 ? hair : '#302626',
        [
          [male ? -0.135 : 0, 3.542 + t * 0.085, 0.154 - t * 0.054],
          [s * 0.119, 3.549 + t * 0.073, 0.128 - t * 0.089],
          [s * 0.176, 3.48 + t * 0.09, 0.042 - t * 0.082],
          [s * 0.106, 3.37 + t * 0.072, -0.2],
        ],
        male ? 0.027 : 0.017,
      );
    }
  }
  if (!male) {
    oval(body, hair, 0, 3.377, -0.245, 0.128, 0.124, 0.113);
    for (const s of halves)
      for (let j = 0; j < 8; j++) {
        const d = j * 0.008;
        line(
          body,
          j % 2 ? dark : '#382923',
          [
            [s * 0.01, 3.563 + d, 0.156 - d],
            [s * (0.137 + d * 0.35), 3.549 + d * 0.58, 0.104 - d],
            [s * (0.177 + d * 0.21), 3.457, 0.051 - d],
            [s * 0.158, 3.417, -0.129 - d],
            [s * 0.054, 3.38 + d, -0.256],
          ],
          0.007,
        );
      }
  } else {
    for (let i = 0; i < 14; i++) {
      const x = i * 0.014 - 0.074;
      line(
        body,
        i % 3 ? hair : '#362825',
        [
          [x - 0.033, 3.55, 0.152],
          [x - 0.052, 3.623, 0.144],
          [x + 0.01, 3.66, 0.078],
          [x + 0.038, 3.62, -0.086],
        ],
        0.016,
      );
    }
  }
}
function arm(s, cloth) {
  const X = s * wristX,
    elbow = s * (sx * 0.36 + wristX * 0.64);
  const long = teal || rose || jacket,
    short = rust || style === 'green';
  const muscle = Math.sqrt(shoulder);
  const skinRows = [
    [1.72, 0.045, 0.058, X, 0.064],
    [1.84, 0.054, 0.063, X, 0.042],
    [2.08, 0.079, 0.087, elbow * 0.4 + X * 0.6, 0],
    [2.23, 0.085, 0.09, elbow, -0.025],
    [2.34, 0.074, 0.078, elbow, -0.032],
    [2.56, 0.094, 0.104, s * sx * 1.125, -0.015],
    [2.77, 0.097, 0.11, s * sx, 0],
  ];
  surface(
    body,
    skin,
    skinRows.map(([y, w, d, x, z]) => [y, w * muscle, d * muscle, x, z]),
  );
  oval(body, skin, X, 1.69, 0.081, 0.05, 0.099, 0.071);
  for (let i = 0; i < 4; i++) {
    const len = [0.12, 0.153, 0.159, 0.14][i],
      z = 0.032 + 0.031 * i;
    line(
      body,
      skin,
      [
        [X, 1.67, z],
        [X - s * 0.011, 1.61, z + 0.012],
        [X - s * 0.026, 1.63 - len, z + 0.021],
        [X - s * 0.045, 1.618 - len, z + 0.028],
      ],
      0.016,
    );
    oval(body, skin, X - s * 0.045, 1.618 - len, z + 0.028, 0.016, 0.016, 0.016);
  }
  oval(body, skin, X - s * 0.034, 1.676, 0.14, 0.024, 0.077, 0.027).rotation.x = -0.4;
  const cuff = long ? 1.857 : short ? 2.574 : 2.226;
  const end = long ? X : short ? s * sx * 1.125 : elbow;
  const r = (long ? 0.078 : short ? 0.111 : 0.104) * muscle,
    z = long ? 0.045 : short ? -0.01 : -0.025;
  const rows = [
    [cuff, r, r + 0.01, end, z],
    [cuff + 0.05, r + 0.003, r + 0.011, end, z],
  ];
  if (long)
    rows.push(
      [2.056, 0.101 * muscle, 0.111 * muscle, elbow * 0.4 + X * 0.6, 0, 0.04],
      [2.271, 0.109 * muscle, 0.116 * muscle, elbow, -0.028, 0.039],
    );
  if (!short) rows.push([2.515, 0.113 * muscle, 0.12 * muscle, s * sx * 1.132, -0.015, 0.028]);
  rows.push(
    [2.71, (rust ? 0.148 : 0.115) * muscle, 0.138 * muscle, s * sx * 1.066, 0, rust ? 0.08 : 0.022],
    [2.861, (rust ? 0.138 : 0.119) * muscle, 0.141 * muscle, s * sx, 0, 0.025],
    [2.96, 0.09 * muscle, 0.102 * muscle, s * sx * 0.921],
    [3.0, 0.045, 0.061, s * sx * 0.877],
    [3.01, 0, 0, s * sx * 0.84],
  );
  surface(clothes, cloth, rows);
  surface(clothes, trim, [
    [cuff - 0.005, r + 0.004, r + 0.014, end, z],
    [cuff + 0.043, r + 0.008, r + 0.016, end, z],
  ]);
}
function leg(s) {
  const x = 0.163 * s * calf,
    colour = rose ? '#b86370' : fit.bottom;
  surface(body, skin, [
    [0.05, 0.064, 0.07, x],
    [0.25, 0.062, 0.069, x],
    [0.45, 0.084, 0.094, x, -0.022],
    [0.63, 0.109, 0.104, x, -0.02],
    [0.879, 0.096, 0.101, x, 0.013],
    [1.05, 0.109, 0.121, x, 0.022],
    [1.4, 0.138, 0.132, x],
    [1.69, 0.137, 0.145, x],
  ]);
  oval(body, skin, x, 0.099, 0.053, 0.082, 0.073, 0.145);
  if (separate || rose) {
    const w = (fit.pants === 'jean' ? 0.103 : 0.135) * calf;
    const seam = fit.pants === 'jean' ? '#937556' : colour;
    const rows = [
      [0.215, w, 0.121, x],
      [0.253, w + 0.007, 0.118, x],
      [0.29, w, 0.121, x],
      [0.503, w + 0.012, 0.136, x, -0.012],
      [0.72, w + 0.018, 0.135, x, -0.016],
      [0.964, w + 0.011, 0.135, x, 0.02, 0.027],
      [1.043, w + 0.015, 0.136, x, 0.016],
      [1.37, 0.159 * hip, 0.158 * calf, x],
      [1.53, 0.162 * hip, 0.173 * calf, s * 0.163 * hip],
      [1.642, 0.165 * hip, 0.182 * calf, s * 0.165 * hip],
      [1.739, 0.167 * hip, 0.194 * calf, s * 0.166 * hip],
      [1.83, 0.17 * hip, 0.206 * calf, s * 0.168 * hip],
      [1.989, hx, 0.216 * calf, 0],
      [2.15, (hx + wx) * 0.5, 0.202 * calf, 0],
      [2.274, wx + 0.015, depth + 0.01, 0],
    ];
    surface(clothes, colour, rows, s);
    line(
      clothes,
      seam,
      rows.map(([y, rx, rz, cx, cz = 0]) => [cx + s * rx, y, cz]),
      0.004,
    );
    if (fit.pants === 'cargo')
      surface(clothes, colour, [
        [1.18, 0.015, 0.089, x + s * 0.15 * hip],
        [1.36, 0.033, 0.106, x + s * 0.156 * hip],
        [1.4, 0.035, 0.112, x + s * 0.16 * hip],
        [1.42, 0.023, 0.112, x + s * 0.16 * hip],
      ]);
  }

  const mode = fit.shoes,
    white = mode === 'white',
    tan = mode === 'tan';
  const shoeColour = white ? '#fffdfa' : tan ? '#9b512c' : mode === 'black' ? '#272932' : gold;
  surface(footwear, white ? '#d6d0c9' : '#4a2c24', [
    [0.015, 0, 0, x, 0.066],
    [0.016, 0.101, 0.177, x, 0.066],
    [0.04, 0.112, 0.188, x, 0.066],
    [white ? 0.083 : 0.059, 0.111, 0.186, x, 0.066],
  ]);
  surface(footwear, shoeColour, [
    [0.04, 0.109, 0.185, x, 0.066],
    [0.083, 0.115, 0.187, x, 0.066],
    [0.115, 0.107, 0.179, x, 0.057],
    [0.141, 0.1, 0.139, x, 0.025],
    [white ? 0.193 : 0.154, 0.079, 0.089, x, -0.005],
  ]);
  if (tan) {
    oval(footwear, '#733719', x, 0.139, 0.145, 0.097, 0.012, 0.026);
    oval(footwear, gold, x, 0.151, 0.146, 0.043, 0.009, 0.012);
  } else if (white) {
    for (let i = 0; i < 3; i++)
      oval(footwear, '#d1c8bd', x, 0.138 + 0.015 * i, 0.141 - 0.03 * i, 0.068, 0.009, 0.009);
  } else if (mode === 'gold') oval(footwear, '#fff1ac', x, 0.137, 0.161, 0.034, 0.021, 0.024);
}
function garment() {
  const cloth = fabric();
  const bust = 0.207 * Math.sqrt(shoulder) * (male ? 0.94 : 1.054),
    chest = 0.326 * shoulder;
  const rows = [
    [2.251, wx + 0.012, depth + 0.004],
    [2.328, wx, depth],
    [2.442, wx + 0.023, depth + 0.008],
    [2.597, chest * 0.936, bust * 0.946, 0, 0.012],
    [2.71, chest, bust, 0, 0.018],
    [2.82, chest * 1.012, bust * 0.93, 0, 0.006],
    [2.927, chest * 1.019, bust * 0.762],
    [2.985, sx * 0.89, 0.128],
    [3.025, 0.187, 0.118],
    [3.074, 0.105, 0.102],
  ];
  surface(clothes, cloth, rows);
  if (!separate) {
    const hem = teal ? 0.332 : rose ? 0.852 : ink ? 0.637 : 0.711;
    const r = (teal ? 0.578 : rose ? 0.41 : ink ? 0.481 : 0.504) * Math.sqrt(hip),
      d = r * 0.718;
    const folds = rose ? 0.021 : 0.077;
    const skirt = [
      [hem, r, d, 0, 0, folds],
      [hem + 0.023, r, d, 0, 0, folds],
      [hem + 0.147, r - 0.017, d - 0.009, 0, 0, folds],
      [1.4, (hx + r) * 0.515, d * 0.871, 0, 0, folds * 0.81],
      [1.78, hx * 1.071, 0.247 * calf, 0, 0, folds * 0.681],
      [1.96, hx, 0.223 * calf, 0, 0, folds * 0.466],
      [2.134, (hx + wx) * 0.5, 0.207 * calf, 0, 0, folds * 0.32],
      [2.273, wx + 0.011, depth + 0.009, 0, 0, 0.009],
    ];
    surface(clothes, cloth, skirt);
    surface(clothes, trim, [
      [hem, r + 0.003, d + 0.002, 0, 0, folds],
      [hem + 0.02, r + 0.003, d + 0.003, 0, 0, folds],
    ]);
  } else {
    const denim = fit.pants === 'jean';
    for (const s of halves) {
      line(
        clothes,
        denim ? '#b1946c' : '#453e39',
        [
          [s * 0.106 * waist, 2.22, depth],
          [s * 0.166 * hip, 2.12, 0.173 * calf],
          [s * 0.291 * hip, 2.059, 0.097 * calf],
        ],
        0.005,
      );
    }
    oval(clothes, gold, 0, 2.218, depth + 0.017, 0.017, 0.017, 0.008);
  }
  surface(clothes, separate ? fit.bottom : trim, [
    [2.19, wx + 0.046, depth + 0.022],
    [2.222, wx + 0.036, depth + 0.021],
    [2.273, wx + 0.023, depth + 0.015],
  ]);
  // Join the waistband to the tucked shirt or the bodice.
  surface(clothes, separate ? fit.bottom : trim, [
    [2.26, wx + 0.025, depth + 0.018],
    [2.28, wx + 0.012, depth + 0.01],
    [2.281, wx - 0.008, depth - 0.008],
  ]);
  const lapel = ink || style === 'blue';
  if (jacket || rust || lapel) {
    // The front insert follows the actual depth of the chest at each row.
    const inset = rows.map(([y, w, d, x, z = 0], i) => {
      const r = rust
        ? 0.17
        : jacket
          ? 0.068 + 0.04 * (y - 2.3)
          : Math.max(0.001, 0.117 - (3.074 - y) * 0.45);
      return [y, Math.min(r, w), d + 0.004, 0, z];
    });
    const patch = [],
      faces = [];
    const start = rust || lapel ? 5 : 0;
    for (let i = start; i < rows.length; i++) {
      const [y, r, d, x, z] = inset[i];
      const width = rows[i][1];
      for (let j = -8; j <= 8; j++) {
        const h = (j * r) / 8,
          k = patch.length / 3;
        patch.push(h, y, z + Math.sqrt(Math.max(0.001, 1 - (h / width) ** 2)) * d + 0.008);
        if (j > -8 && i > start) faces.push(k - 18, k - 17, k, k - 18, k, k - 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(patch, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    mesh(clothes, geo, jacket ? '#faf4ea' : skin);
  }
  if (lapel || jacket || teal || rose) {
    const detail = jacket ? '#f7efe3' : trim;
    for (const s of halves) {
      line(
        clothes,
        detail,
        [
          [s * 0.104, 3.055, 0.062],
          [s * 0.132, 2.99, 0.122],
          [s * 0.087, 2.888, bust * 0.85],
          [0, 2.803, bust + 0.01],
        ],
        lapel ? 0.025 : teal ? 0.017 : 0.009,
      );
    }
    if (lapel || jacket) {
      if (!jacket)
        line(
          clothes,
          detail,
          rows.slice(0, 6).map(([y, w, d, x, z = 0]) => [0, y, d + z + 0.005]),
          jacket ? 0.015 : 0.009,
        );
      if (!jacket)
        for (const [y, w, d, x, z = 0] of rows.slice(1, 6))
          oval(clothes, jacket ? gold : '#faf1dc', 0, y, d + z + 0.016, 0.011, 0.011, 0.008);
    }
  } else if (!rust)
    surface(clothes, trim, [
      [3.039, 0.15, 0.118],
      [3.075, 0.111, 0.113],
    ]);
  for (const s of halves) {
    arm(s, cloth);
    leg(s);
  }
}
const sun = new THREE.DirectionalLight(0xfff1dd, 2.65);
sun.position.set(-3, 5, 4);
const rim = new THREE.DirectionalLight(0xe6eeff, 2.2);
rim.position.set(2, 2, -4);
scene.add(sun, rim, new THREE.HemisphereLight(0xfff9f2, 0xffe3dd, 1.75));
const model = el('model'),
  pixels = el('pixels'),
  ctx = pixels.getContext('2d', { willReadFrequently: true });
let renderer;
function draw() {
  const angle = Number(el('angle').value);
  el('degrees').textContent = angle + '°';
  avatar.rotation.y = (angle * Math.PI) / 180;
  renderer.render(scene, camera);
  if (!fit.pixel) return;
  ctx.clearRect(0, 0, 64, 128);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(model, 0, 0, 64, 128);
  const frame = ctx.getImageData(0, 0, 64, 128);
  for (let i = 0; i < frame.data.length; i += 4) {
    frame.data[i + 3] = frame.data[i + 3] > 127 ? 255 : 0;
    for (let j = 0; j < 3; j++) frame.data[i + j] = Math.round(frame.data[i + j] / 24) * 24;
  }
  ctx.putImageData(frame, 0, 0);
}

async function run() {
  renderer = new THREE.WebGLRenderer({ canvas: model, antialias: true, alpha: true });
  renderer.setSize(450, 900, false);
  garment();
  await head();
  equip();
  draw();
  document.querySelectorAll('[data-angle]').forEach(
    (b) =>
      (b.onclick = () => {
        el('angle').value = b.dataset.angle;
        draw();
      }),
  );
  for (const c of [model, pixels]) {
    let start;
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      start = [e.clientX, +el('angle').value];
    };
    c.onpointermove = (e) => {
      if (!start || !c.hasPointerCapture(e.pointerId)) return;
      el('angle').value = ((start[1] + (e.clientX - start[0]) * 1.3 + 900) % 360) - 180;
      draw();
    };
    c.onlostpointercapture = () => (start = null);
  }
}
run().catch(() => {
  el('notice').textContent = '3D unavailable on this device. Choose 2D to continue.';
});
