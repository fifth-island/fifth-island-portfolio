// Everything you meet on the dive, modelled from the kit. Each make* function returns a group whose origin sits
// on the ground it stands on; parts that move are kept in group.userData.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, clay, fbm, geo, group, lerp, plate, put, rod, seeded, smooth, smoothstep, wobble } from './kit.js';

const C = {
  cream: '#fbf3df',
  white: '#f4eee2',
  coral: '#ff6a3d',
  sun: '#ffc53d',
  mint: '#9ff5d0',
  navy: '#1d3b53',
  teal: '#1f7a8c',
  wood: '#8a623e',
  dark: '#17303d',
};

/* ------------------------------------------------------------------ whale */

export function makeWhale() {
  const g = new THREE.Group();
  const skin = clay('#8ea4b8', { rough: 0.82 });
  const pale = '#e4e9e6';

  // Head and trunk: a lathe along the body, squared off toward the nose the way a sperm whale's head is.
  const front = geo.lathe(
    smooth([[0, -1.7], [0.8, -1.55], [1.0, -0.6], [1.1, 0.6], [1.15, 1.8], [1.13, 2.7], [1.04, 3.2], [0.74, 3.48], [0, 3.56]], 48),
    40,
  );
  front.rotateZ(-PI / 2);
  const p = front.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    let y = p.getY(i), z = p.getZ(i);
    const h = smoothstep(0.0, 2.4, x);
    const r = Math.hypot(y, z);
    if (r > 1e-4) {
      const a = Math.atan2(y, z);
      const sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), 0.25);
      const k = lerp(1, sq * 0.9, h);
      y *= k * lerp(1, 1.08, h);
      z *= k * lerp(1, 0.84, h);
    }
    p.setXYZ(i, x, y, z);
  }
  front.computeVertexNormals();
  put(g, wobble(front, 0.035, 0.9), skin);

  // Underslung jaw and the pale mouth line.
  put(g, geo.cap(0.13, 2.1, 12), pale, [2.2, -1.02, 0], [0, 0, PI / 2 - 0.05]);
  put(g, geo.ball(1, 20, 12), pale, [2.3, -0.9, 0], [0, 0, 0], [1.25, 0.16, 0.42]);
  for (const s of [-1, 1]) {
    put(g, geo.ball(0.075, 12, 8), '#0f1418', [1.2, -0.42, s * 0.9]);
    // flippers
    put(g, geo.ball(1, 16, 10), skin, [0.75, -0.82, s * 0.86], [s * 0.55, s * 0.35, -0.45], [0.62, 0.075, 0.32]);
  }
  put(g, geo.ball(1, 16, 10), skin, [-0.95, 0.9, 0], [0, 0, 0.12], [0.75, 0.3, 0.26]); // dorsal hump

  // Tail stock: swings as one piece, with the flukes swinging a beat behind it.
  const rear = group(g, [-1.25, 0, 0]);
  const stock = geo.lathe(smooth([[0, -2.4], [0.17, -2.3], [0.26, -1.75], [0.46, -1.05], [0.74, -0.35], [0.94, 0.25], [0.5, 0.5], [0, 0.55]], 30), 28);
  stock.rotateZ(-PI / 2);
  put(rear, stock, skin);
  for (const [x, s] of [[-0.6, 0.2], [-1.0, 0.16], [-1.35, 0.12]]) put(rear, geo.ball(s, 10, 8), skin, [x, 0.62 + x * 0.22, 0]);
  const tail = group(rear, [-2.25, 0, 0]);
  const fluke = geo.extrude(
    [[0.3, 0], [0.05, 0.45], [-0.55, 1.2], [-0.95, 1.6], [-0.86, 0.9], [-0.66, 0.16], [-0.52, 0], [-0.66, -0.16], [-0.86, -0.9], [-0.95, -1.6], [-0.55, -1.2], [0.05, -0.45]],
    0.12, 0.05,
  );
  fluke.rotateX(PI / 2);
  put(tail, fluke, skin);

  g.userData = { rear, tail };
  return g;
}

/* ------------------------------------------------------------------- boat */

export function makeBoat() {
  const g = new THREE.Group();
  const hull = geo.extrude([[-3.1, 0.75], [3.35, 0.98], [2.5, -0.5], [-2.6, -0.5], [-3.1, 0.1]], 1.75, 0.12);
  const p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, p.getZ(i) * (1 - 0.8 * smoothstep(0.7, 3.5, x)) * (1 - 0.14 * smoothstep(-2.0, -3.2, x)));
  }
  hull.computeVertexNormals();
  put(g, hull, C.coral);
  put(g, geo.box(4.3, 0.14, 1.62, 0.05), C.cream, [-0.85, 0.86, 0]);
  put(g, geo.box(5.2, 0.16, 1.9, 0.07), '#fff8ea', [-0.5, 0.62, 0]); // rubbing strake

  put(g, geo.box(1.9, 0.95, 1.15, 0.12), C.cream, [0.1, 1.42, 0]);
  put(g, geo.box(2.1, 0.12, 1.32, 0.05), C.teal, [0.1, 1.95, 0]);
  put(g, geo.box(1.15, 0.72, 1.0, 0.1), C.cream, [0.5, 2.36, 0]);
  put(g, geo.box(1.36, 0.12, 1.16, 0.05), C.teal, [0.5, 2.78, 0]);
  for (const x of [0.16, 0.5, 0.84]) put(g, geo.box(0.26, 0.3, 0.06, 0.03), '#17414f', [x, 2.42, 0.5]);
  put(g, geo.box(0.06, 0.3, 0.7, 0.03), '#17414f', [1.08, 2.42, 0]);
  for (const x of [-0.5, 0.1, 0.7]) put(g, geo.cyl(0.13, 0.13, 0.06, 16), '#17414f', [x, 1.48, 0.58], [PI / 2, 0, 0]);
  put(g, geo.torus(0.2, 0.07, 20), '#ff8a3d', [-0.62, 1.42, 0.62]);

  put(g, geo.cyl(0.045, 0.06, 1.5, 10), C.cream, [0.3, 3.55, 0]);
  put(g, geo.box(0.7, 0.07, 0.12, 0.03), C.cream, [0.3, 3.8, 0]);
  put(g, geo.ball(0.08, 10, 8), clay('#ff4d3d', { glow: 1.2 }), [0.3, 4.34, 0]);
  // a small pennant in Brazil's colours
  put(g, geo.extrude([[0, 0], [0.62, 0.17], [0, 0.34]], 0.03, 0), '#2faa5a', [0.36, 3.9, 0]);
  put(g, geo.ball(0.07, 10, 8), C.sun, [0.52, 4.07, 0], [0, 0, 0], [1, 1, 0.4]);

  // A-frame over the stern, with the hydrophone on its cable.
  for (const s of [-1, 1]) put(g, geo.cyl(0.06, 0.07, 2.0, 10), C.sun, [-3.0, 1.75, s * 0.55], [0, 0, 0.42]);
  put(g, geo.cyl(0.07, 0.07, 1.25, 10), C.sun, [-3.4, 2.66, 0], [PI / 2, 0, 0]);
  put(g, geo.cyl(0.16, 0.16, 0.12, 16), C.dark, [-3.4, 2.6, 0], [PI / 2, 0, 0]);
  const cable = put(g, geo.cyl(0.022, 0.022, 1, 6), C.dark, [-3.4, 2.1, 0]);
  const hydro = group(g, [-3.4, 1.6, 0]);
  put(hydro, geo.cap(0.13, 0.42, 12), C.sun);
  put(hydro, geo.cyl(0.14, 0.14, 0.1, 14), C.dark, [0, 0.12, 0]);
  put(hydro, geo.ball(0.06, 8, 6), clay(C.mint, { glow: 1.6 }), [0, -0.36, 0]);

  g.userData = {
    /** How far the hydrophone hangs below the frame. */
    lower(depth) {
      const top = 2.6, y = top - depth;
      hydro.position.y = y;
      cable.scale.y = depth;
      cable.position.y = top - depth / 2;
    },
  };
  g.userData.lower(1.2);
  return g;
}

export function makeIsland() {
  const g = new THREE.Group();
  put(g, wobble(geo.ball(1, 28, 16), 0.05, 0.8), '#f1d9a0', [0, -0.5, 0], [0, 0, 0], [9, 1.6, 6]);
  put(g, wobble(geo.ball(1, 24, 14), 0.08, 0.9, 4), '#67b56a', [-1, 0.6, -0.5], [0, 0, 0], [5.2, 1.5, 3.4]);
  for (const [x, z, h, lean] of [[1.8, 0.6, 4.2, 0.9], [3.2, -0.4, 3.3, -0.7], [-3.4, 0.4, 3.0, -0.5]]) {
    put(g, geo.tube([[x, 0.6, z], [x + lean * 0.3, 0.6 + h * 0.5, z], [x + lean, 0.6 + h, z]], 0.16, 14), '#9a6b44');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      put(g, geo.ball(1, 10, 6), '#3f9b57', [x + lean + Math.cos(a) * 0.9, 0.5 + h, z + Math.sin(a) * 0.9], [0.5 * Math.sin(a), -a, -0.5], [1.15, 0.1, 0.36]);
    }
  }
  return g;
}

export function makeBuoy() {
  const g = new THREE.Group();
  put(g, geo.cyl(0.42, 0.5, 0.5, 20), '#ff4d3d', [0, 0.1, 0]);
  put(g, geo.cyl(0.3, 0.42, 0.45, 20), C.cream, [0, 0.55, 0]);
  put(g, geo.cyl(0.05, 0.05, 0.7, 8), C.dark, [0, 1.1, 0]);
  const lamp = put(g, geo.ball(0.11, 10, 8), clay(C.sun, { glow: 2, unique: true }), [0, 1.5, 0]);
  g.userData = { lamp };
  return g;
}

export function makeCloud(seed) {
  const g = new THREE.Group();
  const r = seeded(seed);
  for (let i = 0; i < 6; i++) put(g, geo.ball(1, 16, 10), clay('#ffffff', { rough: 0.9 }), [(i - 2.5) * 1.5, r() * 0.6, r()], [0, 0, 0], 1.1 + r() * 0.9);
  return g;
}

/* ---------------------------------------------------------- 1. the lab */

function makeDiver() {
  const g = new THREE.Group();
  const suit = C.navy, skin = '#e3a983';
  put(g, geo.cap(0.26, 0.55, 14), suit, [0, 0, 0], [0, 0, -0.2]);
  put(g, geo.torus(0.27, 0.04, 16), C.mint, [0.03, 0.1, 0], [PI / 2, 0, -0.2]);
  put(g, geo.ball(0.25, 18, 14), skin, [0.14, 0.7, 0]);
  put(g, geo.dome(0.265, 18), '#2b2118', [0.11, 0.72, 0], [0, 0, 0.25]);
  // the smart glasses: one glowing bar across the eyes
  put(g, geo.box(0.1, 0.1, 0.46, 0.04), clay(C.mint, { glow: 1.5 }), [0.35, 0.74, 0]);
  put(g, geo.cyl(0.07, 0.07, 0.12, 10), '#9aa5ab', [0.36, 0.58, 0], [0, 0, PI / 2]);
  put(g, geo.cap(0.14, 0.42, 12), C.sun, [-0.34, 0.08, 0], [0, 0, -0.2]);
  for (const s of [-1, 1]) {
    put(g, geo.cap(0.075, 0.36, 10), suit, [0.34, 0.22, s * 0.27], [0, 0, -1.15]);
    put(g, geo.ball(0.085, 10, 8), skin, [0.6, 0.33, s * 0.24]);
    put(g, geo.cap(0.1, 0.5, 10), suit, [-0.24, -0.66, s * 0.13], [0, 0, -0.55]);
    put(g, geo.box(0.56, 0.05, 0.22, 0.02), C.coral, [-0.72, -1.04, s * 0.14], [0, 0, 0.75]);
  }
  put(g, geo.box(0.05, 0.34, 0.46, 0.02), C.dark, [0.68, 0.36, 0], [0, 0, -0.3]);
  put(g, geo.box(0.02, 0.27, 0.38, 0.01), clay(C.mint, { glow: 0.9 }), [0.655, 0.37, 0], [0, 0, -0.3]);
  return g;
}

function makeFlask(color) {
  const g = new THREE.Group();
  const glass = clay('#dff6ff', { opacity: 0.38, rough: 0.2 });
  put(g, geo.lathe([[0, 0], [0.26, 0], [0.285, 0.05], [0.1, 0.42], [0.1, 0.6], [0.13, 0.63]], 20), glass);
  put(g, geo.lathe([[0, 0.02], [0.23, 0.02], [0.245, 0.06], [0.15, 0.27], [0, 0.27]], 20), clay(color, { glow: 0.9 }));
  return g;
}

export function makeHabitat() {
  const g = new THREE.Group();
  const lab = group(g, [-1.0, 0, -0.6]);
  for (const [x, z] of [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]]) {
    put(lab, geo.cyl(0.1, 0.12, 1.0, 10), C.navy, [x, 0.5, z]);
    put(lab, geo.cyl(0.26, 0.3, 0.12, 14), C.navy, [x, 0.06, z]);
  }
  put(lab, wobble(geo.cap(1.05, 2.6, 28), 0.02, 1.2), C.white, [0, 1.95, 0], [0, 0, PI / 2]);
  for (const x of [-1.3, 1.3]) put(lab, geo.torus(1.08, 0.09, 36), C.coral, [x, 1.95, 0], [0, PI / 2, 0]);
  const windows = [];
  for (const x of [-0.75, 0, 0.75]) {
    put(lab, geo.torus(0.3, 0.07, 24), C.coral, [x, 2.0, 1.02]);
    windows.push(put(lab, geo.cyl(0.27, 0.27, 0.08, 20), clay('#ffe7a3', { glow: 1.4, unique: true }), [x, 2.0, 0.99], [PI / 2, 0, 0]));
  }
  put(lab, geo.cyl(0.66, 0.7, 0.16, 28), C.white, [0.35, 2.98, 0]);
  put(lab, geo.dome(0.6, 28), clay(C.mint, { opacity: 0.5, glow: 0.5, rough: 0.2 }), [0.35, 3.02, 0]);
  put(lab, geo.cyl(0.42, 0.46, 0.75, 20), C.white, [-0.9, 0.85, 0]);
  put(lab, geo.cyl(0.36, 0.36, 0.04, 20), clay(C.mint, { glow: 1.2 }), [-0.9, 0.47, 0]);
  put(lab, geo.cyl(0.03, 0.03, 0.9, 6), C.dark, [1.2, 3.35, 0]);
  put(lab, geo.ball(0.07, 8, 6), clay('#ff4d3d', { glow: 1.5 }), [1.2, 3.82, 0]);

  // The bench outside: three flasks, each captured and labelled by the glasses.
  const bench = group(g, [2.75, 0, 1.0]);
  put(bench, geo.box(1.9, 0.12, 0.85, 0.04), '#d3b089', [0, 0.78, 0]);
  for (const [x, z] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]]) put(bench, geo.cyl(0.05, 0.05, 0.74, 8), C.navy, [x, 0.37, z]);
  const huds = [];
  ['#ff8fb1', '#9ff5d0', '#ffc53d'].forEach((color, i) => {
    const x = -0.6 + i * 0.6;
    const f = makeFlask(color);
    f.position.set(x, 0.84, 0);
    bench.add(f);
    const hud = group(bench, [x, 1.17, 0.32]);
    const lit = clay(C.mint, { glow: 2, unique: true });
    const w = 0.52, h = 0.78, t = 0.022, c = 0.13;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      put(hud, geo.box(c, t, t, 0.005), lit, [sx * (w / 2 - c / 2), sy * (h / 2), 0]);
      put(hud, geo.box(t, c, t, 0.005), lit, [sx * (w / 2), sy * (h / 2 - c / 2), 0]);
    }
    put(hud, geo.ball(0.035, 8, 6), lit, [w / 2 + 0.1, h / 2, 0]);
    hud.userData.lit = lit;
    huds.push(hud);
  });
  const diver = makeDiver();
  diver.position.set(0.95, 1.55, 1.75);
  diver.rotation.set(0, 0.25, -0.35);
  g.add(diver);
  plate(g, 'Dimenso', '35 m · 2026', [-3.7, 0, 1.5], 0.3);
  g.userData = { huds, diver, windows };
  return g;
}

/* ------------------------------------------------------ 2. the listening */

export function makeListeningPost() {
  const g = new THREE.Group();
  // a recorder on a tripod, and a line of hydrophones hanging from a float
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    rod(g, [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [0, 1.0, 0], 0.04, C.navy);
  }
  put(g, geo.box(0.7, 0.5, 0.5, 0.08), C.sun, [0, 1.2, 0]);
  put(g, geo.cyl(0.14, 0.14, 0.06, 16), C.dark, [0, 1.22, 0.27], [PI / 2, 0, 0]);
  const led = put(g, geo.ball(0.06, 8, 6), clay('#ff4d3d', { glow: 2, unique: true }), [0.24, 1.36, 0.26]);
  const line = group(g, [-2.4, 0, 0.6]);
  put(line, geo.cyl(0.02, 0.02, 6.4, 6), C.dark, [0, 3.9, 0]);
  put(line, geo.ball(0.36, 18, 12), C.coral, [0, 7.3, 0]);
  put(line, geo.cyl(0.2, 0.3, 0.3, 14), C.dark, [0, 0.55, 0]);
  for (const y of [2.2, 3.9, 5.6]) {
    put(line, geo.cap(0.13, 0.4, 12), C.sun, [0, y, 0]);
    put(line, geo.cyl(0.14, 0.14, 0.09, 12), C.dark, [0, y + 0.12, 0]);
  }
  // codas cluster by type: three small constellations
  const dots = group(g, [2.6, 3.4, -0.6]);
  const r = seeded(5);
  [['#9ff5d0', [-0.9, 0.4, 0]], ['#ffc53d', [0.8, 0.9, 0.3]], ['#ff8fb1', [0.3, -0.7, -0.2]]].forEach(([color, c]) => {
    const m = clay(color, { glow: 1.6 });
    for (let i = 0; i < 9; i++) put(dots, geo.ball(0.055 + r() * 0.05, 8, 6), m, [c[0] + (r() - 0.5) * 0.9, c[1] + (r() - 0.5) * 0.9, c[2] + (r() - 0.5) * 0.7]);
  });
  plate(g, 'DCCE', '120 m · 2026', [1.9, 0, 1.6], -0.25, '#9ff5d0');
  g.userData = { led, dots };
  return g;
}

/* ------------------------------------------------------- 3. commissioning */

export function makeSubstation() {
  const g = new THREE.Group();
  const lamps = [];
  for (let i = 0; i < 5; i++) {
    const x = -3.4 + i * 1.25;
    const u = group(g, [x, 0, 0.2 - Math.abs(i - 2) * 0.12]);
    put(u, geo.box(1.04, 0.14, 0.95, 0.04), '#8d989e', [0, 0.07, 0]);
    put(u, geo.box(0.9, 1.5, 0.8, 0.09), '#eef0f0', [0, 0.89, 0]);
    put(u, geo.box(0.95, 0.18, 0.85, 0.06), '#d7352b', [0, 1.7, 0]);
    put(u, geo.box(0.03, 1.2, 0.03, 0.01), '#b9c0c3', [0, 0.85, 0.41]);
    for (const y of [0.45, 0.55, 0.65]) put(u, geo.box(0.26, 0.035, 0.03, 0.01), '#59656b', [-0.22, y, 0.41]);
    // status light and strip: grey until the unit is commissioned
    const lit = clay('#59656b', { glow: 0.01, glowColor: '#6dff9a', unique: true });
    put(u, geo.ball(0.1, 12, 8), lit, [0.24, 1.36, 0.42]);
    put(u, geo.box(0.5, 0.07, 0.03, 0.01), lit, [0, 1.15, 0.41]);
    lamps.push(lit);
    if (i < 4) put(g, geo.tube([[x + 0.3, 1.82, 0.1], [x + 0.62, 1.62, 0.1], [x + 0.95, 1.82, 0.1]], 0.035, 12), C.dark);
  }
  const t = group(g, [3.25, 0, -0.2]);
  put(t, geo.box(1.4, 0.16, 1.2, 0.05), '#8d989e', [0, 0.08, 0]);
  put(t, geo.box(1.15, 1.15, 0.95, 0.1), '#9aa5ab', [0, 0.72, 0]);
  for (let i = 0; i < 6; i++) put(t, geo.box(0.05, 0.9, 0.22, 0.02), '#7f8a90', [-0.45 + i * 0.18, 0.72, 0.55]);
  for (const x of [-0.36, 0, 0.36]) {
    for (let k = 0; k < 4; k++) put(t, geo.cyl(k % 2 ? 0.1 : 0.15, k % 2 ? 0.1 : 0.15, 0.1, 14), '#b0563e', [x, 1.38 + k * 0.1, 0]);
    put(t, geo.ball(0.07, 8, 6), '#dfe4e6', [x, 1.82, 0]);
  }
  put(g, geo.tube([[1.9, 1.82, 0.1], [2.5, 1.5, 0], [2.95, 1.8, -0.2]], 0.035, 12), C.dark);
  plate(g, 'Tesla', '280 m · 2025', [-0.2, 0, 1.75], 0.05, '#d7352b');
  g.userData = { lamps };
  return g;
}

/* ----------------------------------------------------------- 4. aerospace */

export function makeSpaceGear() {
  const g = new THREE.Group();
  const sat = group(g, [1.3, 0, -0.3], [0, 0.45, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    rod(sat, [Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6], [Math.cos(a) * 0.3, 0.55, Math.sin(a) * 0.3], 0.04, '#9aa5ab');
  }
  put(sat, geo.box(1.05, 1.05, 1.05, 0.1), '#e3ab3d', [0, 1.05, 0]);
  for (const s of [-1, 1]) {
    put(sat, geo.cyl(0.04, 0.04, 0.5, 8), '#9aa5ab', [s * 0.72, 1.05, 0], [0, 0, PI / 2]);
    put(sat, geo.box(1.7, 0.06, 0.82, 0.02), '#2a4f96', [s * 1.8, 1.05, 0], [0.35, 0, 0]);
    for (const k of [-0.42, 0, 0.42]) put(sat, geo.box(0.03, 0.075, 0.84, 0.01), '#cfd6da', [s * (1.8 + k), 1.05, 0], [0.35, 0, 0]);
  }
  const dish = group(sat, [0, 1.62, 0], [0.5, 0, -0.25]);
  put(dish, geo.lathe([[0, 0], [0.25, 0.03], [0.5, 0.14], [0.66, 0.34]], 28), clay(C.white, { side: THREE.DoubleSide }));
  put(dish, geo.cyl(0.02, 0.02, 0.45, 6), '#9aa5ab', [0, 0.25, 0]);
  put(dish, geo.ball(0.06, 8, 6), clay(C.mint, { glow: 2 }), [0, 0.48, 0]);
  // the search beam
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 7, 28, 1, true).translate(0, -3.5, 0).rotateX(PI),
    new THREE.MeshBasicMaterial({ color: C.mint, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  beam.position.set(0, 0.45, 0);
  dish.add(beam);

  // a capsule coming down under three parachutes
  const cap = group(g, [-2.5, 4.3, 0.6]);
  put(cap, geo.cyl(0.36, 0.78, 0.95, 24), C.white, [0, 0, 0]);
  put(cap, geo.cyl(0.8, 0.7, 0.2, 24), '#3a2f2a', [0, -0.56, 0]);
  put(cap, geo.ball(0.36, 16, 10), C.white, [0, 0.47, 0], [0, 0, 0], [1, 0.5, 1]);
  put(cap, geo.torus(0.62, 0.04, 24), C.coral, [0, -0.2, 0], [PI / 2, 0, 0]);
  put(cap, geo.ball(0.14, 12, 8), '#17414f', [0.2, 0.1, 0.5], [0, 0, 0], [1, 1, 0.4]);
  const chutes = [[-1.05, 2.5, 0.1, 0.38], [0, 2.9, -0.2, 0], [1.05, 2.5, 0.2, -0.38]];
  chutes.forEach(([x, y, z, tilt], i) => {
    const c = group(cap, [x, y, z], [0, 0, tilt]);
    put(c, geo.dome(0.9, 20), clay(i === 1 ? C.cream : C.coral, { side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], [1, 0.75, 1]);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * PI * 2 + 0.4;
      const rim = new THREE.Vector3(Math.cos(a) * 0.85, 0.02, Math.sin(a) * 0.85).applyEuler(new THREE.Euler(0, 0, tilt));
      rod(cap, [x + rim.x, y + rim.y, z + rim.z], [0, 0.6, 0], 0.012, C.cream);
    }
  });
  // documents the search has found
  const docs = [];
  const r = seeded(9);
  for (let i = 0; i < 7; i++) {
    const hit = i % 3 === 0;
    docs.push(put(g, geo.box(0.42, 0.54, 0.03, 0.01), hit ? clay(C.mint, { glow: 0.9 }) : C.cream,
      [3.4 + r() * 2.6, 2.6 + r() * 3.2, -1.5 - r() * 1.5], [r() - 0.5, r() - 0.5, r() - 0.5]));
  }
  plate(g, 'DLR', '450 m · 2025', [-1.7, 0, 1.7], 0.2, '#2a4f96');
  g.userData = { dish, cap, docs };
  return g;
}

/* -------------------------------------------------------------- 5. campus */

function makeJumbo() {
  const g = new THREE.Group();
  const grey = '#96a2ad';
  put(g, geo.ball(0.62, 20, 14), grey, [0, 0.88, 0], [0, 0, 0], [1.25, 1, 0.95]);
  put(g, geo.ball(0.43, 18, 14), grey, [0.78, 1.22, 0]);
  for (const s of [-1, 1]) {
    put(g, geo.ball(1, 14, 10), grey, [0.6, 1.32, s * 0.45], [s * 0.35, s * -0.5, 0], [0.1, 0.46, 0.4]);
    put(g, geo.ball(0.05, 8, 6), '#101418', [1.08, 1.34, s * 0.24]);
    put(g, geo.cone(0.05, 0.3, 8), '#fffaf0', [1.12, 0.98, s * 0.16], [0, 0, -2.2]);
    for (const x of [-0.42, 0.42]) put(g, geo.cyl(0.16, 0.18, 0.55, 12), grey, [x, 0.27, s * 0.3]);
  }
  put(g, geo.tube([[1.08, 1.2, 0], [1.42, 0.98, 0], [1.52, 0.6, 0], [1.38, 0.3, 0], [1.56, 0.16, 0]], 0.1, 20), grey);
  put(g, geo.tube([[-0.74, 1.0, 0], [-0.96, 0.8, 0], [-0.94, 0.5, 0]], 0.03, 8), grey);
  // mortarboard
  put(g, geo.cyl(0.2, 0.23, 0.14, 14), '#182736', [0.76, 1.66, 0]);
  put(g, geo.box(0.66, 0.05, 0.66, 0.02), '#182736', [0.76, 1.76, 0], [0, 0.4, 0]);
  put(g, geo.cyl(0.015, 0.015, 0.3, 6), C.sun, [1.02, 1.62, 0.2]);
  put(g, geo.ball(0.045, 8, 6), C.sun, [1.02, 1.46, 0.2]);
  return g;
}

export function makeCampus() {
  const g = new THREE.Group();
  const brick = '#a8563f', slate = '#4c5866', trim = '#fbf3df';
  const hall = group(g, [-0.6, 0, -0.5]);
  put(hall, geo.box(3.1, 1.5, 1.5, 0.06), brick, [0, 0.75, 0]);
  put(hall, geo.extrude([[-1.7, 0], [1.7, 0], [0, 0.85]], 1.7, 0.04), slate, [0, 1.5, 0]);
  put(hall, geo.box(1.9, 0.14, 0.4, 0.03), trim, [0, 1.2, 0.86]);
  put(hall, geo.extrude([[-0.95, 0], [0.95, 0], [0, 0.42]], 0.36, 0.02), trim, [0, 1.28, 0.86]);
  for (const x of [-0.72, -0.24, 0.24, 0.72]) put(hall, geo.cyl(0.08, 0.09, 1.1, 12), trim, [x, 0.62, 0.92]);
  put(hall, geo.box(2.2, 0.1, 0.5, 0.03), trim, [0, 0.05, 1.0]);
  put(hall, geo.box(0.42, 0.72, 0.06, 0.03), '#3a2a22', [0, 0.46, 0.76]);
  const windows = [];
  for (const x of [-1.2, 1.2]) for (const y of [0.5, 1.05]) {
    windows.push(put(hall, geo.box(0.28, 0.34, 0.05, 0.02), clay('#ffe7a3', { glow: 1.1 }), [x, y, 0.76]));
  }
  const tower = group(g, [-2.7, 0, -0.5]);
  put(tower, geo.box(0.85, 2.7, 0.85, 0.06), brick, [0, 1.35, 0]);
  put(tower, geo.box(1.0, 0.12, 1.0, 0.04), trim, [0, 2.74, 0]);
  put(tower, geo.cyl(0.28, 0.32, 0.5, 14), trim, [0, 3.04, 0]);
  put(tower, geo.cone(0.4, 0.55, 14), '#3e8ede', [0, 3.56, 0]);
  put(tower, geo.ball(0.08, 10, 8), C.sun, [0, 3.88, 0]);
  put(tower, geo.cyl(0.2, 0.2, 0.04, 16), clay('#fff6d6', { glow: 0.9 }), [0, 2.1, 0.43], [PI / 2, 0, 0]);
  const jumbo = makeJumbo();
  jumbo.position.set(2.1, 0, 0.9);
  jumbo.rotation.y = -0.35;
  g.add(jumbo);
  for (const [x, color] of [[0.9, '#3e8ede'], [1.35, '#6b4a35']]) {
    put(g, geo.cyl(0.03, 0.03, 1.5, 6), trim, [x, 0.75, 1.5]);
    put(g, geo.extrude([[0, 0], [0.6, 0.16], [0, 0.32]], 0.03, 0), color, [x + 0.03, 1.14, 1.5]);
  }
  plate(g, 'Tufts', '700 m · 2019–26', [-2.9, 0, 1.6], 0.3, '#3e8ede');
  g.userData = { jumbo, windows };
  return g;
}

/* ----------------------------------------------------------- 6. specimens */

/** One small glowing creature per project, drifting in a loose shoal. */
export function makeSpecimens(colors) {
  const g = new THREE.Group();
  const r = seeded(21);
  const list = colors.map((color, i) => {
    const s = group(g, [(r() - 0.5) * 9, 0.8 + r() * 5.4, (r() - 0.5) * 4.5], [0, 0, 0], 1.5);
    // lit from inside: a dark body of its colour, glowing in the same colour, so it stays coloured in the dark
    const m = clay(new THREE.Color(color).multiplyScalar(0.45).getStyle(), { glow: 0.5, glowColor: color, unique: true });
    const kind = i % 3;
    if (kind === 0) {
      put(s, geo.dome(0.26, 16), m, [0, 0, 0], [0, 0, 0], [1, 0.8, 1]);
      for (let k = 0; k < 4; k++) put(s, geo.cyl(0.012, 0.012, 0.5, 5), m, [Math.cos(k * 1.57) * 0.13, -0.25, Math.sin(k * 1.57) * 0.13]);
    } else if (kind === 1) {
      put(s, geo.ball(0.17, 12, 10), m);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * PI * 2;
        put(s, geo.cyl(0.01, 0.01, 0.3, 5), m, [Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0], [0, 0, a - PI / 2]);
      }
    } else {
      put(s, geo.ball(1, 12, 10), m, [0, 0, 0], [0, 0, 0], [0.28, 0.13, 0.1]);
      put(s, geo.cone(0.11, 0.2, 8), m, [-0.32, 0, 0], [0, 0, -PI / 2], [1, 1, 0.3]);
    }
    s.userData = { m, home: s.position.clone(), phase: r() * 6.28, speed: 0.4 + r() * 0.5 };
    return s;
  });
  put(g, geo.lathe([[0, 0], [0.42, 0], [0.44, 0.08], [0.44, 0.9], [0.3, 1.02], [0.3, 1.12], [0.36, 1.16]], 24), clay('#dff6ff', { opacity: 0.32, rough: 0.2 }), [-3.3, 0, 1.2]);
  put(g, geo.cyl(0.33, 0.33, 0.1, 20), C.wood, [-3.3, 1.2, 1.2]);
  plate(g, 'Specimens', '900 m · 18 builds', [2.9, 0, 1.7], -0.2, '#ff8fb1');
  const glow = new THREE.PointLight('#9ff5d0', 30, 18, 1.7);
  glow.position.set(0, 3.2, 2.5);
  g.add(glow);
  g.userData = { list };
  return g;
}

/* --------------------------------------------------------------- 7. wreck */

export function makeWreck() {
  const g = new THREE.Group();
  const ship = group(g, [-0.3, 0.55, -0.4], [-0.28, 0.25, 0.1]);
  const hull = geo.extrude([[-3.0, 1.0], [-2.3, 1.35], [-1.6, 0.9], [2.4, 0.9], [3.3, 1.35], [2.5, -0.55], [-2.4, -0.55]], 1.9, 0.12);
  const p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, p.getZ(i) * (1 - 0.7 * smoothstep(1.0, 3.4, x)) * (1 - 0.45 * smoothstep(-1.4, -3.1, x)));
  }
  hull.computeVertexNormals();
  put(ship, wobble(hull, 0.05, 1.1), '#7d5638');
  for (const y of [-0.15, 0.25, 0.62]) put(ship, geo.box(4.6, 0.06, 2.0, 0.02), '#5f3f29', [0, y, 0]);
  put(ship, geo.box(4.2, 0.1, 1.5, 0.03), '#a17a52', [-0.1, 0.88, 0]);
  put(ship, geo.cyl(0.11, 0.14, 2.9, 10), '#6b4a31', [0.2, 2.2, 0], [0.12, 0, 0.1]);
  put(ship, geo.cyl(0.34, 0.26, 0.24, 14), '#6b4a31', [0.42, 3.3, 0.14]);
  put(ship, geo.cyl(0.05, 0.05, 2.3, 8), '#6b4a31', [0.3, 2.75, 0.08], [PI / 2 + 0.12, 0, 0.1]);
  put(ship, geo.extrude([[-0.9, 0], [0.9, 0], [0.7, -1.3], [0.2, -1.0], [-0.3, -1.5], [-0.8, -1.1]], 0.03, 0), clay('#e9dcc0', { side: THREE.DoubleSide }), [0.3, 2.72, 0.1], [0.12, PI / 2, 0]);
  const lantern = put(ship, geo.ball(0.14, 12, 8), clay('#ffd98a', { glow: 2.4, unique: true }), [-2.45, 1.75, 0]);
  put(ship, geo.cyl(0.03, 0.03, 0.5, 6), C.dark, [-2.45, 1.45, 0]);
  const light = new THREE.PointLight('#ffc070', 70, 20, 1.7);
  light.position.set(-2.2, 2.3, 1.6);
  ship.add(light);
  for (const x of [-1.5, -0.5, 0.5, 1.5]) put(ship, geo.cyl(0.13, 0.13, 0.06, 14), clay('#ffd98a', { glow: 0.8 }), [x, 0.42, 0.98], [PI / 2, 0, 0]);
  // the anchor, dropped for good
  const anchor = group(g, [-2.9, 0, 1.3], [0, 0.4, 0.3]);
  put(anchor, geo.cyl(0.06, 0.06, 1.2, 8), '#4a5560', [0, 0.7, 0]);
  put(anchor, geo.torus(0.14, 0.04, 14), '#4a5560', [0, 1.4, 0]);
  put(anchor, geo.tube([[-0.5, 0.45, 0], [-0.3, 0.14, 0], [0, 0.06, 0], [0.3, 0.14, 0], [0.5, 0.45, 0]], 0.06, 16), '#4a5560');

  // cargo: a crate of bottles, a barrel, and a message that made it this far
  const crate = group(g, [2.9, 0, 1.2], [0, -0.3, 0]);
  put(crate, geo.box(0.95, 0.5, 0.7, 0.03), '#b98a52', [0, 0.25, 0]);
  for (const y of [0.12, 0.38]) put(crate, geo.box(0.99, 0.07, 0.74, 0.02), '#8a623e', [0, y, 0]);
  const bottle = () => geo.lathe([[0, 0], [0.09, 0], [0.1, 0.04], [0.1, 0.3], [0.04, 0.42], [0.04, 0.55], [0.05, 0.56]], 14);
  for (let i = 0; i < 6; i++) put(crate, bottle(), clay('#3f9b57', { glow: 0.25, rough: 0.3 }), [-0.3 + (i % 3) * 0.3, 0.42, -0.15 + Math.floor(i / 3) * 0.3]);
  put(g, geo.cyl(0.34, 0.34, 0.75, 18), '#8a623e', [3.9, 0.38, 0.3]);
  for (const y of [0.15, 0.6]) put(g, geo.torus(0.35, 0.03, 20), '#3a2a22', [3.9, y, 0.3], [PI / 2, 0, 0]);
  put(g, bottle(), clay('#cdeffd', { opacity: 0.5, rough: 0.2 }), [1.7, 0.1, 1.9], [0, 0.4, PI / 2]);
  put(g, geo.cyl(0.05, 0.05, 0.26, 8), C.cream, [1.92, 0.1, 1.8], [0, 0.4, PI / 2]);
  plate(g, 'First crossings', '1,200 m · 2017–21', [-3.3, 0, 1.8], 0.3, '#ffc53d');
  g.userData = { lantern, light };
  return g;
}

/* ------------------------------------------------------ 8. Plastisseiro */

export function makeFoamWorks() {
  const g = new THREE.Group();
  const m = group(g, [-0.8, 0, -0.3]);
  put(m, geo.box(1.5, 1.15, 1.1, 0.1), '#e9c46a', [0, 0.58, 0]);
  put(m, geo.lathe([[0.26, 0], [0.95, 0.85], [1.0, 0.9]], 24), clay('#2a9d8f', { side: THREE.DoubleSide }), [0, 1.15, 0]);
  put(m, geo.cyl(0.18, 0.18, 0.06, 18), C.cream, [-0.35, 0.72, 0.56], [PI / 2, 0, 0]);
  put(m, geo.box(0.03, 0.14, 0.03, 0.01), C.coral, [-0.35, 0.76, 0.6], [0, 0, -0.6]);
  for (const x of [0.1, 0.35]) put(m, geo.ball(0.06, 8, 6), clay(x < 0.2 ? '#6dff9a' : C.sun, { glow: 1.6 }), [x, 0.82, 0.56]);
  put(m, geo.tube([[0.75, 0.6, 0], [1.2, 0.75, 0], [1.5, 0.6, 0.1], [1.7, 0.42, 0.2]], 0.13, 20), '#2a9d8f');
  put(g, geo.box(2.6, 0.14, 0.8, 0.05), C.dark, [2.1, 0.3, 0.1]);
  for (let i = 0; i < 6; i++) put(g, geo.cyl(0.07, 0.07, 0.84, 10), '#9aa5ab', [0.95 + i * 0.46, 0.3, 0.1], [PI / 2, 0, 0]);
  // foam coming off the line
  const foam = ['#ffd6e0', '#fff1b8', '#cdeffd', '#d8f5c9', '#ffe0c2'];
  [[1.3, 0.55, 0.1, 0], [2.1, 0.55, 0.1, 0.2], [3.0, 0.55, 0.12, -0.15], [3.9, 0.2, 0.9, 0.3], [3.75, 0.2, 0.2, -0.2], [3.85, 0.52, 0.55, 0.1]].forEach(([x, y, z, ry], i) => {
    put(g, wobble(geo.box(0.7, 0.32, 0.52, 0.14), 0.02, 3, i), foam[i % 5], [x, y, z], [0, ry, 0]);
  });
  // plastic bags and cups drifting down into the hopper
  const bags = [];
  const r = seeded(31);
  for (let i = 0; i < 6; i++) {
    const b = group(g, [-0.8 + (r() - 0.5) * 3.6, 3.0 + r() * 3.2, -0.3 + (r() - 0.5) * 2]);
    put(b, wobble(geo.dome(0.34, 14), 0.05, 4, i), clay('#ffffff', { opacity: 0.55, side: THREE.DoubleSide, rough: 0.4 }), [0, 0, 0], [PI, 0, 0], [1, 1.3, 0.7]);
    for (const s of [-1, 1]) put(b, geo.torus(0.1, 0.018, 12), clay('#ffffff', { opacity: 0.6 }), [s * 0.14, 0.12, 0]);
    b.userData = { home: b.position.clone(), phase: r() * 6.28 };
    bags.push(b);
  }
  for (const [x, z, color] of [[-2.3, 0.9, '#ff4d3d'], [-2.0, 1.25, C.cream], [-2.55, 1.3, '#ff4d3d']]) {
    put(g, geo.cyl(0.17, 0.11, 0.32, 14), color, [x, 0.16, z]);
  }
  // the medal
  put(g, geo.cyl(0.04, 0.05, 0.9, 8), C.wood, [4.6, 0.45, 1.3]);
  put(g, geo.cyl(0.26, 0.26, 0.06, 20), clay('#ffcf4a', { glow: 0.5, rough: 0.35 }), [4.6, 1.1, 1.3], [PI / 2, 0, 0]);
  plate(g, 'Plastisseiro', '1,600 m · 2016', [-3.2, 0, 1.9], 0.3, '#2a9d8f');
  const work = new THREE.PointLight('#ffe2b0', 60, 20, 1.7);
  work.position.set(1.2, 3.4, 3);
  g.add(work);
  g.userData = { bags };
  return g;
}

/* ------------------------------------------------------------- 9. origin */

export function makeStudio() {
  const g = new THREE.Group();
  put(g, geo.box(2.6, 0.13, 1.25, 0.04), '#b98a52', [0, 0.95, 0]);
  for (const [x, z] of [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]]) put(g, geo.cyl(0.06, 0.06, 0.9, 8), C.wood, [x, 0.45, z]);
  // desk lamp: the one warm light on the seafloor
  put(g, geo.cyl(0.22, 0.25, 0.07, 18), C.dark, [0.9, 1.05, -0.3]);
  rod(g, [0.9, 1.08, -0.3], [1.1, 1.7, -0.3], 0.03, C.dark);
  rod(g, [1.1, 1.7, -0.3], [0.55, 2.05, -0.2], 0.03, C.dark);
  put(g, geo.cone(0.28, 0.34, 18, 1, true), clay(C.sun, { side: THREE.DoubleSide }), [0.48, 2.0, -0.18], [0, 0, 0.9]);
  const bulb = put(g, geo.ball(0.11, 12, 8), clay('#fff1c2', { glow: 3, unique: true }), [0.4, 1.9, -0.16]);
  const light = new THREE.PointLight('#ffd08a', 90, 26, 1.6);
  light.position.set(0.2, 2.3, 1.4);
  light.castShadow = false;
  g.add(light);
  // sketchbook, swatches, set square
  put(g, geo.box(0.95, 0.06, 0.68, 0.02), C.cream, [-0.35, 1.05, 0.12], [0, 0.18, 0]);
  put(g, geo.cyl(0.13, 0.13, 0.02, 20), C.coral, [-0.5, 1.09, 0.1]);
  put(g, geo.box(0.26, 0.02, 0.26, 0.01), C.teal, [-0.16, 1.09, 0.2], [0, 0.6, 0]);
  ['#ff4d3d', '#ff8a3d', '#ffc53d', '#3f9b57', '#1f7a8c', '#7a5cd6'].forEach((c, i) => {
    put(g, geo.box(0.5, 0.02, 0.16, 0.01), c, [-0.95 + Math.sin(i * 0.22) * 0.1, 1.03 + i * 0.012, -0.32], [0, -0.5 + i * 0.2, 0]);
  });
  put(g, geo.extrude([[0, 0], [0.9, 0], [0, 0.9]], 0.04, 0.01), clay(C.mint, { opacity: 0.6, glow: 0.4 }), [-1.5, 0.1, 0.85], [-0.3, 0.3, 0]);
  // a pencil as tall as a lamppost
  const pencil = group(g, [2.3, 0, -0.2], [0.05, 0, -0.08]);
  put(pencil, geo.cyl(0.24, 0.24, 2.9, 6), C.sun, [0, 1.75, 0]);
  put(pencil, geo.cyl(0.25, 0.25, 0.22, 18), '#cfd6da', [0, 0.26, 0]);
  put(pencil, geo.cyl(0.24, 0.24, 0.3, 18), '#ff8fb1', [0, 0.02, 0]);
  put(pencil, geo.cone(0.24, 0.55, 6), '#e8c79b', [0, 3.47, 0]);
  put(pencil, geo.cone(0.1, 0.23, 6), '#2b2b2b', [0, 3.64, 0]);
  // flag
  put(g, geo.cyl(0.03, 0.03, 2.0, 6), C.cream, [-2.5, 1.0, -0.6]);
  put(g, geo.box(0.9, 0.6, 0.03, 0.01), '#2faa5a', [-2.02, 1.68, -0.6]);
  put(g, geo.box(0.36, 0.36, 0.035, 0.01), C.sun, [-2.02, 1.68, -0.6], [0, 0, PI / 4], [1.15, 0.8, 1]);
  put(g, geo.ball(0.13, 12, 8), '#2a4f96', [-2.02, 1.68, -0.59], [0, 0, 0], [1, 1, 0.2]);
  plate(g, 'Goiânia', '2,000 m · 2014', [-1.9, 0, 1.9], 0.25, '#2faa5a');
  g.userData = { bulb, light };
  return g;
}

/* ------------------------------------------------------------ 10. contact */

export function makeMailbox() {
  const g = new THREE.Group();
  put(g, geo.cyl(0.08, 0.1, 1.3, 10), C.wood, [0, 0.65, 0]);
  put(g, geo.box(1.0, 0.36, 0.62, 0.04), C.coral, [0, 1.42, 0]);
  put(g, geo.cyl(0.31, 0.31, 1.0, 24, 1, false, 0, PI), C.coral, [0, 1.6, 0], [0, 0, PI / 2]);
  put(g, geo.cyl(0.26, 0.26, 0.03, 20), C.cream, [0.51, 1.55, 0], [0, 0, PI / 2]);
  const flag = group(g, [0.1, 1.5, 0.33]);
  put(flag, geo.box(0.05, 0.5, 0.04, 0.01), C.sun, [0, 0.25, 0]);
  put(flag, geo.box(0.24, 0.16, 0.04, 0.01), C.sun, [0.1, 0.44, 0]);
  const letter = put(g, geo.box(0.44, 0.3, 0.03, 0.01), clay(C.cream, { glow: 0.5 }), [0.72, 1.62, 0.02], [0.2, 0.3, 0.2]);
  const warm = new THREE.PointLight('#ffb37a', 30, 14, 1.7);
  warm.position.set(0.6, 2.4, 1.6);
  g.add(warm);
  g.userData = { flag, letter };
  return g;
}

export function makeAngler() {
  const g = new THREE.Group();
  const body = '#4a3470';
  put(g, wobble(geo.ball(0.7, 22, 16), 0.04, 1.6), body, [0, 0, 0], [0, 0, 0], [1.2, 1, 0.9]);
  put(g, geo.ball(0.58, 18, 10, 0, PI * 2, PI / 2, PI / 2), '#3a275a', [0.42, -0.1, 0], [0, 0, 0.3], [1.1, 0.75, 0.9]);
  for (let i = 0; i < 7; i++) put(g, geo.cone(0.045, 0.2, 6), C.cream, [0.55 + Math.cos((i - 3) * 0.3) * 0.35, 0.02, (i - 3) * 0.14], [PI, 0, 0]);
  for (const s of [-1, 1]) {
    put(g, geo.ball(0.14, 12, 10), '#fffaf0', [0.5, 0.36, s * 0.38]);
    put(g, geo.ball(0.07, 10, 8), '#101418', [0.6, 0.38, s * 0.42]);
    put(g, geo.ball(1, 12, 8), '#6a4c9c', [-0.2, -0.1, s * 0.62], [s * 0.5, s * 0.6, 0], [0.34, 0.06, 0.22]);
  }
  put(g, geo.extrude([[0, 0], [-0.6, 0.45], [-0.45, 0], [-0.6, -0.45]], 0.06, 0.02), '#6a4c9c', [-0.8, 0, 0]);
  put(g, geo.tube([[0.3, 0.62, 0], [0.5, 1.15, 0], [1.0, 1.3, 0], [1.35, 1.0, 0]], 0.03, 16), body);
  const lure = put(g, geo.ball(0.13, 12, 10), clay('#c8ffe9', { glow: 3.2, unique: true }), [1.36, 0.92, 0]);
  const light = new THREE.PointLight('#aef7dd', 30, 14, 1.7);
  light.position.set(1.4, 0.9, 0.2);
  g.add(light);
  g.userData = { lure, light };
  return g;
}

/* ------------------------------------------------------ terrain and life */

// The slope is the colour of the water it stands in, a shade darker, so the things built on it stand out.
const WALL = [[0, '#86c9c4'], [0.1, '#5eaab3'], [0.26, '#4189a3'], [0.48, '#30698b'], [0.74, '#244b6d'], [1, '#19304c']];
function wallColor(t, out) {
  for (let i = 1; i < WALL.length; i++) {
    if (t <= WALL[i][0]) {
      const a = new THREE.Color(WALL[i - 1][1]), b = new THREE.Color(WALL[i][1]);
      return out.copy(a).lerp(b, (t - WALL[i - 1][0]) / (WALL[i][0] - WALL[i - 1][0]));
    }
  }
  return out.set(WALL[WALL.length - 1][1]);
}

/** The slope the dive follows: one long sheet of clay with a shelf pushed out under every stop. */
export function makeWall(shelves, floorY) {
  const top = -8.5, H = top - floorY + 3, W = 50;
  const g = new THREE.PlaneGeometry(W, H, 96, Math.round(H / 0.42));
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 9;
    const y = p.getY(i) + top - H / 2;
    let z = -2.4 - 0.16 * Math.pow(Math.max(0, 14 - x), 1.5);
    z += (fbm(x * 0.14, y * 0.14, 3) - 0.5) * 5.5 + (fbm(x * 0.55, y * 0.55, 9) - 0.5) * 1.2;
    for (const s of shelves) {
      const dy = y - s.y, dx = (x - s.x) / 6.2;
      const fy = dy < 0 ? smoothstep(-10, -0.9, dy) : 1 - smoothstep(0, 0.7, dy);
      z += 5.6 * Math.exp(-dx * dx) * fy;
    }
    z -= smoothstep(top - 7, top, y) * 6;
    p.setXYZ(i, x, y, z);
    wallColor(Math.min(1, -y / -floorY), c);
    const band = 0.5 + 0.5 * Math.sin(y * 2.4 + fbm(x * 0.2, y * 0.1, 1) * 7);
    c.multiplyScalar(0.84 + 0.22 * band);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = clay('#ffffff', { unique: true, rough: 0.88, bump: 2 });
  m.vertexColors = true;
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}

/** The flat cap of a shelf, where a stop is built. */
export function makeShelf(t) {
  const g = new THREE.Group();
  const c = new THREE.Color('#f1dfb4').lerp(wallColor(t, new THREE.Color()), 0.15 + t * 0.55).getStyle();
  // an outcrop: flat on top, narrowing as it runs back down into the slope
  const cap = geo.cyl(5.6, 3.4, 3.6, 44, 8);
  const p = cap.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const edge = y > 1.7;
    const k = 1 + (fbm(x * 0.3 + t * 9, y * 0.7, z * 0.3, 3) - 0.5) * (edge ? 0.1 : 0.5) + (edge ? 0 : Math.sin(y * 5) * 0.035);
    p.setXYZ(i, x * k, y, z * k * 0.66 - (1.8 - y) * 0.35);
  }
  cap.computeVertexNormals();
  put(g, cap, c, [0, -1.8, 0]);
  const r = seeded(Math.round(t * 1000) + 3);
  for (let i = 0; i < 5; i++) {
    put(g, wobble(geo.ball(1, 14, 10), 0.12, 1.3, i), c, [(r() - 0.5) * 11, -0.9 - r() * 0.8, -1 - r() * 2.5], [0, 0, 0], [1.2 + r(), 0.7 + r() * 0.5, 1 + r()]);
  }
  return g;
}

export function makeSeafloor(y) {
  const g = new THREE.PlaneGeometry(200, 120, 100, 60);
  g.rotateX(-PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, (fbm(x * 0.08, 0, z * 0.08, 3) - 0.5) * 1.6 * smoothstep(5, 14, Math.hypot(x - 2, z)) + Math.sin(x * 1.3 + z * 0.4) * 0.05);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, clay('#4d5f78', { rough: 0.95, bump: 3 }));
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

/** Things that grow on a shelf. What grows depends on how deep it is. */
export function dress(parent, t, seed) {
  const r = seeded(seed);
  const sway = [];
  const spot = () => {
    const a = r() * PI * 2, d = 4.2 + r() * 1.2;
    return [Math.cos(a) * d, 0, Math.sin(a) * d * 0.62];
  };
  const shallow = ['#ff7a8a', '#ff9f43', '#ffd166', '#f78fb3', '#c56cf0'];
  const deep = ['#35e0a8', '#4aa8ff', '#b06bff', '#ff5fa2'];
  for (let i = 0; i < 9; i++) {
    const [x, , z] = spot();
    const kind = r();
    if (t < 0.35 && kind < 0.4) {
      // kelp
      const k = group(parent, [x, 0, z]);
      const h = 1.6 + r() * 2.2;
      put(k, geo.tube([[0, 0, 0], [0.15, h * 0.4, 0], [-0.1, h * 0.75, 0], [0.1, h, 0]], 0.045, 14), '#2f8f5b');
      for (let j = 1; j < 6; j++) put(k, geo.ball(1, 8, 6), '#3fae6a', [(j % 2 ? 0.2 : -0.2), (h * j) / 6, 0], [0, 0, j % 2 ? -0.6 : 0.6], [0.26, 0.06, 0.1]);
      sway.push(k);
    } else if (t < 0.5 && kind < 0.75) {
      // branching coral
      const color = shallow[Math.floor(r() * shallow.length)];
      const k = group(parent, [x, 0, z]);
      for (let j = 0; j < 6; j++) {
        const a = r() * PI * 2, lean = 0.2 + r() * 0.6, len = 0.4 + r() * 0.6;
        put(k, geo.cap(0.07 + r() * 0.04, len, 8), color, [Math.cos(a) * lean * 0.3, len / 2 + 0.05, Math.sin(a) * lean * 0.3], [Math.sin(a) * lean, 0, -Math.cos(a) * lean]);
      }
    } else if (t < 0.6) {
      // brain coral and sponges
      put(parent, wobble(geo.ball(0.3 + r() * 0.25, 14, 10), 0.05, 5, i), shallow[Math.floor(r() * shallow.length)], [x, 0.12, z], [0, 0, 0], [1, 0.7, 1]);
    } else {
      // tube worms that glow, more of them the deeper it gets
      const color = deep[Math.floor(r() * deep.length)];
      const k = group(parent, [x, 0, z]);
      for (let j = 0; j < 4; j++) {
        const h = 0.3 + r() * 0.7, ox = (r() - 0.5) * 0.4, oz = (r() - 0.5) * 0.4;
        put(k, geo.cyl(0.035, 0.05, h, 8), '#3d5269', [ox, h / 2, oz]);
        put(k, geo.ball(0.1, 10, 8), clay(new THREE.Color(color).multiplyScalar(0.5).getStyle(), { glow: 0.9, glowColor: color }), [ox, h + 0.05, oz]);
      }
    }
  }
  return sway;
}

/** A shoal: many copies of one small fish, moved every frame. */
export function makeShoal(count, color, seed) {
  const body = geo.ball(1, 10, 8).scale(0.22, 0.11, 0.07);
  const tailFin = geo.cone(0.1, 0.17, 6).rotateZ(-PI / 2).scale(1, 1, 0.25).translate(-0.27, 0, 0);
  const mesh = new THREE.InstancedMesh(mergeGeometries([body, tailFin]), clay(color, { rough: 0.5 }), count);
  const r = seeded(seed);
  mesh.userData.fish = Array.from({ length: count }, () => ({ phase: r() * PI * 2, rx: 3 + r() * 3.5, ry: 0.4 + r() * 1.4, rz: 1 + r() * 2, speed: 0.25 + r() * 0.2, y: (r() - 0.5) * 2.4 }));
  mesh.castShadow = true;
  return mesh;
}

export function makeJelly(color) {
  const g = new THREE.Group();
  const m = clay(color, { glow: 0.35, opacity: 0.7, rough: 0.3, side: THREE.DoubleSide });
  put(g, geo.dome(0.5, 20), m, [0, 0, 0], [0, 0, 0], [1, 0.8, 1]);
  put(g, geo.ball(0.22, 12, 8), clay(color, { glow: 0.7 }), [0, 0.05, 0]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2;
    put(g, geo.tube([[Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36], [Math.cos(a) * 0.3, -0.5, Math.sin(a) * 0.3], [Math.cos(a) * 0.4, -1.0, Math.sin(a) * 0.4], [Math.cos(a) * 0.3, -1.5, Math.sin(a) * 0.3]], 0.018, 10), m);
  }
  return g;
}
