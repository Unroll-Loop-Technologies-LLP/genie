// Loaded by the embedded studio. All shapes are built locally in avatar space.
function equip() {
  const outfit = globalThis.genieFit;
  const g = layer('Accessories');
  const pearl = '#fff2d7',
    ink = '#212638',
    tan = '#a05632',
    red = '#be2440';
  function loop(x, y, z, r, thickness, color, vertical = false) {
    const ring = Array.from({ length: 20 }, (_, i) => {
      const angle = (i * Math.PI) / 10,
        radial = r * Math.sin(angle);
      return new THREE.Vector3(
        x + r * Math.cos(angle),
        vertical ? y + radial : y,
        vertical ? z : z + radial,
      );
    });
    return mesh(
      g,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 44, thickness, 8, true),
      color,
    );
  }
  function bag(x, y, w, h, color) {
    surface(g, color, [
      [y - h / 2, 0, 0, x, 0.17],
      [y - h / 2 + 0.01, w / 2, 0.072, x, 0.17],
      [y + h / 2 - 0.01, w * 0.44, 0.067, x, 0.17],
      [y + h / 2, 0, 0, x, 0.17],
    ]);
    oval(g, gold, x, y + 0.018, 0.25, 0.031, 0.019, 0.009);
  }
  for (const [kind, side] of outfit.pieces) {
    const wrist = 0.473 * side;
    switch (kind) {
      case 'Watch':
      case 'Smartwatch': {
        const smart = kind === 'Smartwatch';
        loop(wrist, 1.67, 0.05, 0.065, 0.019, smart ? ink : tan);
        oval(g, smart ? ink : gold, wrist, 1.67, 0.125, 0.049, 0.05, 0.018);
        oval(g, smart ? '#3c91b9' : pearl, wrist, 1.67, 0.142, 0.034, 0.034, 0.006);
        break;
      }
      case 'Bracelet':
        loop(-wrist, 1.705, 0.045, 0.073, 0.012, '#d1d9e2');
        break;
      case 'Bangles':
        for (let j = 0; j < 4; j++)
          loop(-wrist, 1.61 + j * 0.023, 0.063, 0.072, 0.011, j % 2 ? red : gold);
        break;
      case 'Ring':
        loop(-wrist, 1.485, 0.084, 0.064, 0.009, gold);
        oval(g, pearl, -wrist, 1.485, 0.158, 0.02, 0.018, 0.015);
        break;
      case 'Chain':
      case 'Necklace': {
        const long = kind === 'Chain';
        const points = [
          [-0.136, 2.61, 0.091],
          [-0.147, 2.49, 0.19],
          [0, long ? 2.29 : 2.43, long ? 0.275 : 0.242],
          [0.147, 2.49, 0.19],
          [0.136, 2.61, 0.091],
        ];
        line(g, long ? gold : pearl, points, long ? 0.011 : 0.02);
        if (long) oval(g, '#18966a', 0, 2.27, 0.279, 0.035, 0.054, 0.018);
        break;
      }
      case 'Earrings':
        for (const s of halves) {
          oval(g, gold, s * 0.352, 2.884, 0.04, 0.024, 0.03, 0.024);
          oval(g, gold, s * 0.352, 2.821, 0.04, 0.048, 0.055, 0.045);
          oval(g, pearl, s * 0.352, 2.763, 0.04, 0.018, 0.019, 0.018);
        }
        break;
      case 'Hat':
        oval(g, '#dca962', 0, 3.42, 0, 0.59, 0.045, 0.553);
        oval(g, '#f4cd85', 0, 3.49, -0.04, 0.402, 0.235, 0.414);
        loop(0, 3.49, -0.04, 0.403, 0.027, '#8b4933');
        break;
      case 'Cap':
        oval(g, ink, 0, 3.398, -0.03, 0.394, 0.276, 0.395);
        oval(g, ink, 0, 3.34, 0.279, 0.364, 0.041, 0.262);
        break;
      case 'Sunglasses':
        for (const s of halves) {
          oval(g, ink, s * 0.149, 3.016, 0.349, 0.135, 0.098, 0.038);
          line(
            g,
            ink,
            [
              [s * 0.262, 3.054, 0.35],
              [s * 0.33, 3.05, 0.23],
              [s * 0.353, 3.035, 0],
            ],
            0.013,
          );
        }
        oval(g, ink, 0, 3.04, 0.359, 0.064, 0.014, 0.01);
        break;
      case 'Belt':
        surface(g, ink, [
          [2.033, 0.281, 0.21],
          [2.11, 0.281, 0.208],
        ]);
        oval(g, gold, 0, 2.07, 0.216, 0.058, 0.038, 0.014);
        break;
      case 'Handbag':
        loop(side * 0.561, 1.379, 0.155, 0.139, 0.018, tan, true);
        bag(side * 0.579, 1.145, 0.372, 0.304, tan);
        break;
      case 'Clutch':
        bag(side * 0.528, 1.487, 0.356, 0.19, '#d7a546');
        break;
      case 'Scarf':
        loop(0, 2.596, 0, 0.18, 0.065, red);
        line(
          g,
          red,
          [
            [0.083, 2.59, 0.166],
            [0.128, 2.414, 0.251],
            [0.148, 2.235, 0.273],
            [0.13, 2.052, 0.28],
          ],
          0.051,
        );
        break;
      case 'Dupatta': {
        const rows = [
          [2.39, -0.2],
          [2.61, 0],
          [2.49, 0.227],
          [2.31, 0.29],
          [1.9, 0.293],
          [1.51, 0.344],
          [1.04, 0.41],
          [0.814, 0.425],
        ];
        for (let n = -4; n <= 4; n++) {
          line(
            g,
            Math.abs(n) === 4 ? gold : '#e27d95',
            rows.map(([y, z]) => [-side * (0.264 + 0.018 * n + 0.021 * Math.sin(5 * y)), y, z]),
            0.013,
          );
        }
        break;
      }
    }
  }
}
