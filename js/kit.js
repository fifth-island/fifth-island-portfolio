// The modelling kit: a clay material, a handful of primitive shapes and a few helpers.
// Everything in the dive is built from these in code, so there are no model or texture files.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PI = Math.PI;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Seeded random numbers, so the world is the same on every visit. */
export function seeded(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth value noise, used for terrain and for making shapes look hand-pressed.
function hash(x, y, z) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}
export function fbm(x, y, z, octaves = 4) {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x * f, y * f, z * f);
    amp *= 0.5;
    f *= 2.03;
  }
  return sum;
}

// One small bump texture gives every surface the dents of pressed clay.
let bump;
function clayBump() {
  if (bump) return bump;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  const r = seeded(11);
  for (let i = 0; i < 700; i++) {
    const x = r() * size, y = r() * size, rad = 6 + r() * 26;
    const shade = r() > 0.5 ? 255 : 0;
    // draw wrapped so the texture tiles
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      g.addColorStop(0, `rgba(${shade},${shade},${shade},0.07)`);
      g.addColorStop(1, `rgba(${shade},${shade},${shade},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.08})`;
    ctx.fillRect(r() * size, r() * size, 1.5, 1.5);
  }
  bump = new THREE.CanvasTexture(c);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);
  return bump;
}

const cache = new Map();
/**
 * Clay of a given colour. Options: glow (emissive strength), glowColor, opacity, rough, unique (own instance,
 * for materials that are animated), side.
 */
export function clay(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!o.unique && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.74,
    metalness: 0,
    bumpMap: clayBump(),
    bumpScale: o.bump ?? 1.4,
  });
  if (o.glow) {
    m.emissive = new THREE.Color(o.glowColor ?? color);
    m.emissiveIntensity = o.glow;
  }
  if (o.opacity != null) {
    m.transparent = true;
    m.opacity = o.opacity;
    m.depthWrite = false;
  }
  if (o.side) m.side = o.side;
  if (!o.unique) cache.set(key, m);
  return m;
}

/** A smooth curve through a list of [x, y] points, for lathe profiles. */
export function smooth(points, n = 40) {
  const curve = new THREE.SplineCurve(points.map((p) => new THREE.Vector2(p[0], p[1])));
  return curve.getPoints(n).map((p) => [Math.max(0, p.x), p.y]);
}

export const geo = {
  ball: (r = 1, w = 24, h = 16, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest),
  box: (w, h, d, radius) => new RoundedBoxGeometry(w, h, d, 3, Math.min(radius ?? 0.08, Math.min(w, h, d) * 0.45)),
  cyl: (top, bottom, h, sides = 24, ...rest) => new THREE.CylinderGeometry(top, bottom, h, sides, ...rest),
  cone: (r, h, sides = 24, ...rest) => new THREE.ConeGeometry(r, h, sides, ...rest),
  cap: (r, len, sides = 16) => new THREE.CapsuleGeometry(r, len, 8, sides),
  torus: (R, r, sides = 32) => new THREE.TorusGeometry(R, r, 10, sides),
  dome: (r, sides = 28) => new THREE.SphereGeometry(r, sides, 12, 0, PI * 2, 0, PI / 2),
  tube: (pts, r, seg = 32) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 10, false),
  lathe: (pts, sides = 32) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), sides),
  /** A flat outline of [x, y] points given thickness along z, centred on z = 0. */
  extrude: (pts, depth, bevel = 0.05) => {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 16,
    });
    return g.translate(0, 0, -depth / 2);
  },
};

/** Pushes vertices in and out a little along their normals: nothing made by hand is perfectly round. */
export function wobble(g, amount = 0.04, freq = 1.2, seed = 0) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = (fbm(x * freq + seed, y * freq, z * freq, 3) - 0.47) * amount * 2;
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  g.computeVertexNormals();
  return g;
}

/** Adds a mesh to a parent. Material may be a colour string. */
export function put(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) {
  const m = new THREE.Mesh(geometry, typeof material === 'string' ? clay(material) : material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  if (typeof scale === 'number') m.scale.setScalar(scale);
  else m.scale.set(...scale);
  const see = !m.material.transparent;
  m.castShadow = see;
  m.receiveShadow = see;
  parent.add(m);
  return m;
}

export function group(parent, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) {
  const g = new THREE.Group();
  g.position.set(...pos);
  g.rotation.set(...rot);
  g.scale.setScalar(scale);
  parent.add(g);
  return g;
}

/** A thin rod between two points. */
export function rod(parent, a, b, r, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const m = put(parent, geo.cyl(r, r, A.distanceTo(B), 8), material);
  m.position.copy(A).lerp(B, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}

// The marker plates are lettered in the page's own typefaces, and re-lettered when those change.
const plates = [];
let lettering = { display: 'Georgia, serif', mono: 'ui-monospace, monospace', weight: '700', style: 'normal', upper: false };
function letter({ ctx, tex, title, sub, accent }) {
  const { display, mono, weight, style, upper } = lettering;
  const text = upper ? title.toUpperCase() : title;
  ctx.fillStyle = '#fbf6e9';
  ctx.fillRect(0, 0, 512, 224);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillStyle = '#0d2233';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 112;
  do ctx.font = `${style} ${weight} ${(size -= 4)}px ${display}`;
  while (ctx.measureText(text).width > 456 && size > 40);
  ctx.fillText(text, 256, 104);
  ctx.font = `500 32px ${mono}`;
  ctx.fillStyle = '#48606f';
  ctx.fillText(sub, 256, 180);
  tex.needsUpdate = true;
}
/** Sets the typefaces of every plate: { display, mono, weight, style, upper }. */
export function letterPlates(next) {
  lettering = { ...lettering, ...next };
  plates.forEach(letter);
}

/** A marker plate on two posts: the name of a stop and its depth. */
export function plate(parent, title, sub, pos, rotY = 0, accent = '#ff6a3d') {
  const g = group(parent, pos, [0, rotY, 0]);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 224;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const made = { ctx: c.getContext('2d'), tex, title, sub, accent };
  plates.push(made);
  letter(made);
  put(g, geo.box(1.9, 0.86, 0.12, 0.05), '#fbf6e9', [0, 1.25, 0]);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.78, 0.78),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }),
  );
  face.position.set(0, 1.25, 0.065);
  g.add(face);
  for (const x of [-0.7, 0.7]) put(g, geo.cyl(0.05, 0.06, 0.95, 10), '#8a623e', [x, 0.45, -0.02]);
  return g;
}
