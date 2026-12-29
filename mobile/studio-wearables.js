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
    const wrist = wristX * side;
    switch (kind) {
      case 'Watch':
      case 'Smartwatch': {
        const smart = kind === 'Smartwatch';
        loop(wrist, 1.804, 0.05, 0.065, 0.019, smart ? ink : tan);
        oval(g, smart ? ink : gold, wrist, 1.804, 0.125, 0.049, 0.05, 0.018);
        oval(g, smart ? '#3c91b9' : pearl, wrist, 1.804, 0.142, 0.034, 0.034, 0.006);
        break;
      }
      case 'Bracelet':
        loop(-wrist, 1.845, 0.045, 0.073, 0.012, '#d1d9e2');
        break;
      case 'Bangles':
        for (let j = 0; j < 4; j++)
          loop(-wrist, 1.735 + j * 0.023, 0.063, 0.072, 0.011, j % 2 ? red : gold);
        break;
      case 'Ring':
        loop(-wrist, 1.568, 0.084, 0.038, 0.009, gold);
        oval(g, pearl, -wrist, 1.568, 0.158, 0.02, 0.018, 0.015);
        break;
      case 'Chain':
      case 'Necklace': {
        const long = kind === 'Chain';
        const d = 0.218 * Math.sqrt(shoulder);
        const points = [
          [-0.118, 3.062, 0.065],
          [-0.129, 2.97, 0.14],
          [-0.085, 2.842, d],
          [0, long ? 2.633 : 2.787, d + 0.036],
          [0.085, 2.842, d],
          [0.129, 2.97, 0.14],
          [0.118, 3.062, 0.065],
        ];
        line(g, long ? gold : pearl, points, long ? 0.008 : 0.014);
        if (long) oval(g, '#188561', 0, 2.604, d + 0.039, 0.029, 0.043, 0.016);
        break;
      }
      case 'Earrings':
        for (const s of halves) {
          oval(g, gold, s * 0.175, 3.337, 0.038, 0.014, 0.023, 0.014);
          oval(g, gold, s * 0.175, 3.296, 0.038, 0.026, 0.031, 0.025);
          oval(g, pearl, s * 0.175, 3.261, 0.038, 0.01, 0.013, 0.01);
        }
        break;
      case 'Hat':
        oval(g, '#dca962', 0, 3.567, 0, 0.35, 0.02, 0.343);
        oval(g, '#f4cd85', 0, 3.62, -0.034, 0.225, 0.146, 0.24);
        loop(0, 3.609, -0.028, 0.227, 0.017, '#8b4933');
        break;
      case 'Cap':
        oval(g, ink, 0, 3.589, -0.037, 0.218, 0.152, 0.257);
        oval(g, ink, 0, 3.522, 0.203, 0.19, 0.022, 0.145);
        break;
      case 'Sunglasses':
        for (const s of halves) {
          oval(g, ink, s * 0.073, 3.417, 0.19, 0.069, 0.049, 0.021);
          line(
            g,
            ink,
            [
              [s * 0.134, 3.436, 0.188],
              [s * 0.162, 3.436, 0.13],
              [s * 0.176, 3.416, 0],
            ],
            0.008,
          );
        }
        oval(g, ink, 0, 3.429, 0.207, 0.034, 0.009, 0.006);
        break;
      case 'Belt':
        surface(g, ink, [
          [2.19, wx + 0.049, depth + 0.027],
          [2.266, wx + 0.033, depth + 0.021],
        ]);
        oval(g, gold, 0, 2.23, depth + 0.027, 0.049, 0.033, 0.011);
        break;
      case 'Handbag':
        loop(side * (wristX + 0.018), 1.449, 0.155, 0.139, 0.018, tan, true);
        bag(side * (wristX + 0.056), 1.145, 0.372, 0.304, tan);
        break;
      case 'Clutch':
        bag(side * (wristX + 0.056), 1.487, 0.356, 0.19, '#d7a546');
        break;
      case 'Scarf':
        loop(0, 3.01, 0, 0.18, 0.065, red);
        line(
          g,
          red,
          [
            [0.083, 3.013, 0.17],
            [0.128, 2.797, 0.271],
            [0.148, 2.235, 0.273],
            [0.13, 2.052, 0.28],
          ],
          0.051,
        );
        break;
      case 'Dupatta': {
        const rows = [
          [2.77, -0.179],
          [3.021, 0],
          [2.847, 0.213],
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
            rows.map(([y, z]) => [
              -side * (0.229 * shoulder + 0.018 * n + 0.021 * Math.sin(5 * y)),
              y,
              z,
            ]),
            0.013,
          );
        }
        break;
      }
    }
  }
}
