// The dive itself: the sea, the slope, the light, the whale, and a camera that follows the page down.
import * as THREE from 'three';
import * as M from './models.js';
import { PI, clamp, clay, geo, letterPlates, lerp, put, seeded, smoothstep } from './kit.js';

const STEP = 14; // scene units between two stops
const GROUND = -1.8; // a stop's ground, relative to where the camera looks
const SKY = new THREE.Color('#cdeef4');
// The colour of the water at each stop on the way down.
const WATER = ['#4fc0cd', '#2fa2bb', '#2385ac', '#1c6b98', '#175380', '#133e69', '#0f2d52', '#0b203d', '#07162c', '#050f21'].map((c) => new THREE.Color(c));

function waterAt(u, out) {
  const i = clamp(Math.floor(u), 0, WATER.length - 2);
  return out.copy(WATER[i]).lerp(WATER[i + 1], clamp(u - i));
}

function dotTexture(ring = false) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (ring) {
    g.addColorStop(0, 'rgba(255,255,255,0.05)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.25)');
    g.addColorStop(0.86, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function rayTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  const v = ctx.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, 'rgba(255,255,255,0.9)');
  v.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 64, 256);
  ctx.globalCompositeOperation = 'destination-in';
  const h = ctx.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, 'rgba(0,0,0,0)');
  h.addColorStop(0.5, 'rgba(0,0,0,1)');
  h.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = h;
  ctx.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}

/** Points that stay in a box around the camera and wrap, so there is always something drifting past. */
function drift(count, box, size, texture, color, seed, additive = false) {
  const r = seeded(seed);
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) base.set([(r() - 0.5) * box[0], r() * box[1], (r() - 0.5) * box[2]], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const m = new THREE.PointsMaterial({ size, map: texture, color, transparent: true, opacity: 0.6, depthWrite: false, sizeAttenuation: true });
  if (additive) m.blending = THREE.AdditiveBlending;
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  points.userData = { base, box };
  return points;
}

export function createDive(canvas, stops, specimenColors) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const small = window.innerWidth < 900;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = SKY.clone();
  scene.fog = new THREE.FogExp2(SKY.clone(), 0.006);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 500);

  const N = stops.length;
  // Where the camera looks at each stop. The last two stops share the seafloor.
  const ys = stops.map((_, i) => (i === 0 ? 0 : -STEP * Math.min(i, N - 2)));
  const floorY = ys[N - 1] + GROUND;
  const poses = stops.map((s, i) =>
    i === 0
      ? { look: new THREE.Vector3(1.2, 1.0, 0), pos: new THREE.Vector3(-0.6, 4.6, 27) }
      : { look: new THREE.Vector3(s.x ?? 2.4, ys[i] + 0.3, 0), pos: new THREE.Vector3((s.x ?? 2.4) - 1.2, ys[i] + 1.7, s.z ?? 27) },
  );

  /* ---- light ---- */
  const hemi = new THREE.HemisphereLight('#ffffff', '#2a6f8f', 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff2d9', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 80 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  // the dive light: comes on as the sun gives out
  const lamp = new THREE.SpotLight('#cfe6ff', 0, 90, 0.42, 0.9, 1.25);
  camera.add(lamp, lamp.target);
  lamp.position.set(0, 3, 0);
  lamp.target.position.set(4, -1.5, -30);
  scene.add(camera);

  /* ---- above the water ---- */
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600).rotateX(-PI / 2),
    new THREE.MeshStandardMaterial({ color: '#35b3c6', roughness: 0.28, transparent: true, opacity: 0.84 }),
  );
  surface.receiveShadow = true;
  const under = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600).rotateX(PI / 2),
    new THREE.MeshBasicMaterial({ color: '#dffcf7', transparent: true, opacity: 0.55, depthWrite: false }),
  );
  under.position.y = -0.03;
  // From the boat you see a few metres down and no further.
  const murk = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({ color: '#43b3c4', transparent: true, opacity: 0.95, depthWrite: false, fog: false }),
  );
  murk.position.y = -7.4;
  scene.add(surface, under, murk);

  const boat = M.makeBoat();
  boat.position.set(1.6, 0, 0);
  boat.rotation.y = -0.22;
  scene.add(boat);
  const boatParts = [];
  boat.traverse((o) => o.isMesh && boatParts.push(o));
  const island = M.makeIsland();
  island.position.set(20, 0, -46);
  scene.add(island);
  const buoy = M.makeBuoy();
  buoy.position.set(8.4, 0, 6);
  scene.add(buoy);
  const clouds = [[-46, 15, -100, 2.2], [-2, 19, -120, 2.8], [40, 14, -100, 2.2]].map(([x, y, z, s], i) => {
    const c = M.makeCloud(40 + i);
    c.position.set(x, y, z);
    c.scale.setScalar(s);
    scene.add(c);
    return c;
  });

  /* ---- the slope, the shelves and what stands on them ---- */
  const shelves = [];
  for (let i = 1; i <= N - 3; i++) shelves.push({ x: 5, y: ys[i] + GROUND });
  scene.add(M.makeWall(shelves, floorY));
  scene.add(M.makeSeafloor(floorY));

  const builders = [null, M.makeHabitat, M.makeListeningPost, M.makeSubstation, M.makeSpaceGear, M.makeCampus, () => M.makeSpecimens(specimenColors), M.makeWreck, M.makeFoamWorks];
  const place = [];
  const sway = [];
  shelves.forEach((s, k) => {
    const i = k + 1;
    const t = -s.y / -floorY;
    const shelf = M.makeShelf(t);
    shelf.position.set(s.x, s.y, -1.2);
    scene.add(shelf);
    sway.push(...M.dress(shelf, t, 70 + i));
    const model = builders[i]();
    model.position.set(s.x, s.y, -1.0);
    scene.add(model);
    place[i] = model;
  });
  const studio = M.makeStudio();
  studio.position.set(5.0, floorY, -0.4);
  studio.scale.setScalar(1.35);
  scene.add(studio);
  place[N - 2] = studio;
  const mailbox = M.makeMailbox();
  mailbox.position.set((stops[N - 1].x ?? -4) + 0.6, floorY, 1.2);
  mailbox.rotation.y = -0.5;
  mailbox.scale.setScalar(1.5);
  scene.add(mailbox);
  const angler = M.makeAngler();
  angler.position.set((stops[N - 1].x ?? -4) + 3.6, floorY + 3.4, 2.0);
  angler.rotation.y = PI + 0.5;
  scene.add(angler);
  const floorLife = new THREE.Group();
  floorLife.position.set(1, floorY, 0.5);
  scene.add(floorLife);
  M.dress(floorLife, 1, 99);
  M.dress(floorLife, 0.9, 98);

  /* ---- the whale and its pod ---- */
  const whale = M.makeWhale();
  whale.scale.setScalar(0.52);
  scene.add(whale);
  const pod = [[-7, 3.2, -9, 0.5], [-11, -1.5, -14, 0.42]].map(([x, y, z, s]) => {
    const w = M.makeWhale();
    w.scale.setScalar(s);
    w.position.set(x, ys[2] + y, z);
    w.rotation.y = -0.4;
    scene.add(w);
    return w;
  });
  const ringMat = () => new THREE.MeshBasicMaterial({ color: '#b6ffe2', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const rings = Array.from({ length: 10 }, () => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 48), ringMat());
    r.userData.life = 1;
    r.visible = false;
    scene.add(r);
    return r;
  });
  let ringIndex = 0;
  let nod = 0;

  /* ---- things that drift ---- */
  const dot = dotTexture();
  const snow = drift(520, [44, 26, 24], 0.1, dot, '#eafcff', 3);
  const bubbles = drift(70, [16, 26, 10], 0.2, dotTexture(true), '#ffffff', 4);
  const sparks = drift(320, [44, 26, 24], 0.22, dot, '#7dffd0', 5, true);
  scene.add(snow, bubbles, sparks);

  const rayTex = rayTexture();
  const rays = Array.from({ length: 8 }, (_, i) => {
    const r = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2 + (i % 3), 34).translate(0, -17, 0),
      new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }),
    );
    r.position.set(-16 + i * 4.2, 0, -6 + (i % 4) * 3.2);
    r.rotation.z = -0.28;
    scene.add(r);
    return r;
  });

  const shoals = [
    { mesh: M.makeShoal(34, '#ffd23f', 1), c: [2.5, ys[1] + 4.2, 1.5] },
    { mesh: M.makeShoal(28, '#ff8a3d', 2), c: [-3, -6.5, 0] },
    { mesh: M.makeShoal(30, '#d4e6ec', 3), c: [3, ys[3] + 4.6, 1] },
  ];
  shoals.forEach((s) => scene.add(s.mesh));
  const jellies = [['#ff6fae', 3.6], ['#5fb4ff', 4.4], ['#b07aff', 5.5], ['#4fe3b0', 6.5], ['#ff6fae', 7.4]].map(([color, at], i) => {
    const j = M.makeJelly(color);
    j.userData = { home: new THREE.Vector3(-5 + (i % 3) * 2.4, -STEP * at, -2 + (i % 2) * 3.5), phase: i * 1.7 };
    j.scale.setScalar(0.9 + (i % 3) * 0.25);
    scene.add(j);
    return j;
  });

  /* ---- state ---- */
  let target = 0, p = 0, velocity = 0, launch = 0, reduced = false, within = 0;
  let wide = true, waterHex = '';
  const look = new THREE.Vector3(), pos = new THREE.Vector3(), tmp = new THREE.Vector3(), color = new THREE.Color();
  const dummy = new THREE.Object3D();

  function resize() {
    // The stylesheet sizes the canvas: the whole window on wide screens, a frame at the top on narrow ones.
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = window.innerWidth >= 900;
    if (wide) {
      // the story sits on the left, so the view is shifted to keep the scene on the right
      camera.fov = 32;
      camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    } else {
      // whatever the frame's shape, fit a little over thirteen units across: one shelf and what stands on it
      camera.clearViewOffset();
      camera.fov = clamp((2 * Math.atan(6.7 / camera.aspect / 27) * 180) / PI, 28, 48);
    }
    camera.updateProjectionMatrix();
  }

  function ping(scale = 1) {
    const r = rings[ringIndex++ % rings.length];
    whale.updateMatrixWorld();
    r.position.copy(tmp.set(3.2, -0.2, 0)).applyMatrix4(whale.matrixWorld);
    r.userData.life = 0;
    r.userData.size = scale;
    r.visible = true;
    nod = 1;
  }

  function frame(t, dt, real) {
    // the camera eases on real time, so a slow frame never leaves it behind the page
    const k = reduced ? 1 : 1 - Math.exp(-real * 3.2);
    const before = p;
    p += (target - p) * k;
    velocity = lerp(velocity, (p - before) / Math.max(dt, 0.001), 1 - Math.exp(-dt * 5));

    // camera
    const i = clamp(Math.floor(p), 0, N - 2);
    const e = smoothstep(0, 1, p - i);
    look.lerpVectors(poses[i].look, poses[i + 1].look, e);
    pos.lerpVectors(poses[i].pos, poses[i + 1].pos, e);
    if (!wide) look.x += 2.2;
    camera.position.set(pos.x + (wide ? 0 : 2.2) + Math.sin(t * 0.22) * 0.25, pos.y + Math.sin(t * 0.31) * 0.12, pos.z);
    camera.lookAt(look);

    // water and light
    const cy = camera.position.y;
    const below = smoothstep(0.9, -0.9, cy);
    const u = clamp(-cy / STEP, 0, N - 2);
    const deep = clamp(u / (N - 2));
    waterAt(u, color);
    // the page around the canvas takes its colour from the water at this depth
    const hex = '#' + color.getHexString();
    if (hex !== waterHex) document.documentElement.style.setProperty('--water', (waterHex = hex));
    scene.background.copy(SKY).lerp(color, below);
    scene.fog.color.copy(scene.background);
    scene.fog.density = lerp(0.006, lerp(0.017, 0.026, deep), below);
    hemi.color.set('#ffffff').lerp(color, below * 0.55);
    hemi.groundColor.copy(color).multiplyScalar(0.55);
    hemi.intensity = lerp(1.25, lerp(1.35, 0.7, deep), below);
    sun.intensity = lerp(2.7, lerp(2.2, 0.25, smoothstep(0, 0.75, deep)), below);
    sun.position.set(look.x - 10, look.y + 24, 15);
    sun.target.position.copy(look);
    lamp.intensity = 62 * smoothstep(0.18, 0.8, deep) * below;
    under.material.opacity = 0.55 * below;
    murk.material.opacity = 0.95 * (1 - smoothstep(0, 0.5, below));
    murk.visible = below < 0.5;
    const shade = cy > -1;
    if (boatParts[0].castShadow !== shade) boatParts.forEach((m) => (m.castShadow = shade));
    document.documentElement.style.setProperty('--below', below.toFixed(3));

    // the surface
    boat.position.y = Math.sin(t * 1.3) * 0.07;
    boat.rotation.z = Math.sin(t * 0.9) * 0.035;
    boat.rotation.x = Math.sin(t * 0.7 + 1) * 0.03;
    boat.userData.lower(1.2 + smoothstep(0, 1, launch) * 4.6);
    buoy.position.y = Math.sin(t * 1.6 + 2) * 0.1;
    buoy.rotation.z = Math.sin(t * 1.1) * 0.12;
    buoy.userData.lamp.material.emissiveIntensity = Math.sin(t * 3) > 0.6 ? 3 : 0.2;
    clouds.forEach((c, n) => (c.position.x += dt * (0.25 + n * 0.1)));
    rays.forEach((r, n) => {
      r.material.opacity = (0.13 + 0.07 * Math.sin(t * 0.5 + n)) * below * smoothstep(-52, -8, cy);
      r.rotation.z = -0.28 + Math.sin(t * 0.2 + n) * 0.04;
    });

    // the whale: waits under the boat, then leads the way down
    const lead = smoothstep(0.15, 0.75, p);
    const hx = look.x - (wide ? 4.5 : 2.4) + Math.sin(t * 0.21) * 0.9;
    const hy = lerp(-3.0 + smoothstep(0.55, 1, launch) * 1.1, cy + ((wide ? 3.1 : 2.4) * pos.z) / 27 + Math.sin(t * 0.5) * 0.35, lead);
    whale.position.set(lerp(wide ? -1.3 : 2.6, hx, lead), hy, lerp(3.2, 2.2, lead));
    const dive = clamp(velocity * 0.9, -1, 1);
    nod = Math.max(0, nod - dt * 3);
    whale.rotation.set(0, 0.42 + Math.sin(t * 0.21 + 1.2) * 0.12, -dive * 0.6 + Math.sin(t * 0.8) * 0.03 - nod * 0.05);
    const beat = 1.6 + Math.abs(velocity) * 3;
    whale.userData.rear.rotation.z = Math.sin(t * beat) * 0.13;
    whale.userData.tail.rotation.z = Math.sin(t * beat - 0.9) * 0.34;
    pod.forEach((w, n) => {
      w.position.x += Math.sin(t * 0.2 + n) * dt * 0.2;
      w.userData.rear.rotation.z = Math.sin(t * 1.3 + n) * 0.12;
      w.userData.tail.rotation.z = Math.sin(t * 1.3 + n - 0.9) * 0.3;
    });
    rings.forEach((r) => {
      if (!r.visible) return;
      r.userData.life += dt / 1.5;
      const l = r.userData.life;
      if (l >= 1) return void (r.visible = false);
      r.scale.setScalar((0.3 + l * 6.5) * r.userData.size);
      r.material.opacity = 0.85 * (1 - l) * (1 - l);
      r.quaternion.copy(camera.quaternion);
    });

    // drifting things
    // Each point keeps its own place in the water and wraps around the camera, so the supply never runs out.
    const wrap = (points, speed, visible) => {
      const { base, box } = points.userData;
      const a = points.geometry.attributes.position;
      const h = box[1];
      for (let n = 0; n < a.count; n++) {
        const y = base[n * 3 + 1] + t * speed * (0.6 + (n % 5) * 0.2);
        const rel = ((((y - cy + h / 2) % h) + h) % h) - h / 2;
        a.setXYZ(n, base[n * 3] - 3 + Math.sin(t * 0.4 + n) * 0.15, cy + rel, base[n * 3 + 2] + 2);
      }
      a.needsUpdate = true;
      points.material.opacity = visible;
    };
    wrap(snow, -0.25, 0.55 * below);
    wrap(bubbles, 1.6, 0.5 * below * (1 - deep * 0.6));
    wrap(sparks, 0.08, 0.9 * below * smoothstep(0.3, 0.7, deep));

    shoals.forEach(({ mesh, c }) => {
      mesh.userData.fish.forEach((f, n) => {
        const a = f.phase + t * f.speed;
        dummy.position.set(c[0] + Math.cos(a) * f.rx, c[1] + f.y + Math.sin(a * 2) * 0.25, c[2] + Math.sin(a) * f.rz);
        dummy.rotation.set(0, Math.atan2(-Math.cos(a) * f.rz, -Math.sin(a) * f.rx), Math.sin(a * 6 + n) * 0.08);
        dummy.updateMatrix();
        mesh.setMatrixAt(n, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
    jellies.forEach((j) => {
      const { home, phase } = j.userData;
      const pulse = Math.sin(t * 1.4 + phase);
      j.position.set(home.x + Math.sin(t * 0.2 + phase) * 1.2, home.y + Math.sin(t * 0.35 + phase) * 1.4, home.z);
      j.scale.y = j.scale.x * (1 + pulse * 0.12);
      j.rotation.z = Math.sin(t * 0.3 + phase) * 0.2;
    });
    sway.forEach((s, n) => (s.rotation.z = Math.sin(t * 0.9 + n) * 0.12));

    // each stop's own small movements
    const at = (n) => clamp(1 - Math.abs(p - n));
    place[1].userData.huds.forEach((h, n) => {
      h.userData.lit.emissiveIntensity = 1.2 + Math.sin(t * 2.4 - n * 1.1) * 0.9;
      h.scale.setScalar(1 + Math.sin(t * 2.4 - n * 1.1) * 0.03);
    });
    place[1].userData.diver.position.y = 1.55 + Math.sin(t * 0.9) * 0.12;
    place[2].userData.led.material.emissiveIntensity = Math.sin(t * 4) > 0 ? 2.6 : 0.2;
    place[2].userData.dots.rotation.y = Math.sin(t * 0.3) * 0.5;
    // Tesla: the units come online as the stop is read
    const powered = (p > 3.5 ? 1 : p < 2.5 ? 0 : within) * 5.6;
    place[3].userData.lamps.forEach((l, n) => {
      const on = powered > n + 0.5;
      l.color.set(on ? '#3dff84' : '#59656b');
      l.emissiveIntensity = on ? 1.6 + Math.sin(t * 3 + n) * 0.3 : 0.01;
    });
    place[4].userData.dish.rotation.y = Math.sin(t * 0.5) * 0.7;
    place[4].userData.cap.position.y = 4.3 + Math.sin(t * 0.6) * 0.3;
    place[4].userData.cap.rotation.z = Math.sin(t * 0.45) * 0.08;
    place[5].userData.jumbo.rotation.z = Math.sin(t * 1.2) * 0.02;
    place[6].userData.list.forEach((s) => {
      const d = s.userData;
      s.position.set(d.home.x + Math.sin(t * d.speed + d.phase) * 0.6, d.home.y + Math.cos(t * d.speed * 0.8 + d.phase) * 0.4, d.home.z);
      d.m.emissiveIntensity = (d.hot ? 1.5 : 0.5) + Math.sin(t * 2 + d.phase) * 0.12;
      s.scale.setScalar(lerp(s.scale.x, d.hot ? 3.2 : 1.5, 0.12));
    });
    place[7].userData.lantern.material.emissiveIntensity = 2.2 + Math.sin(t * 7) * 0.25 + Math.sin(t * 13) * 0.15;
    place[8].userData.bags.forEach((b) => {
      const h = b.userData;
      const fall = ((t * 0.25 + h.phase) % 1);
      b.position.set(lerp(h.home.x, -0.8, fall * fall), lerp(h.home.y, 2.1, fall), lerp(h.home.z, -0.3, fall * fall));
      b.rotation.z = Math.sin(t + h.phase) * 0.3;
      b.scale.setScalar(1 - smoothstep(0.8, 1, fall) * 0.8);
    });
    studio.userData.bulb.material.emissiveIntensity = 2.8 + Math.sin(t * 5) * 0.12;
    mailbox.userData.flag.rotation.z = -1.2 * (1 - smoothstep(0.3, 1, at(N - 1)));
    mailbox.userData.letter.position.y = 1.62 + Math.sin(t * 1.3) * 0.06;
    angler.position.y = floorY + 3.4 + Math.sin(t * 0.7) * 0.3;
    angler.userData.lure.material.emissiveIntensity = 2.6 + Math.sin(t * 2.2) * 0.9;

    renderer.render(scene, camera);
  }

  const clock = new THREE.Clock();
  let running = false;
  function loop() {
    if (!running) return;
    const d = clock.getDelta();
    frame(clock.elapsedTime, Math.min(d, 0.1), Math.min(d, 0.5));
    requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) {
      clock.getDelta();
      loop();
    }
  });
  window.addEventListener('resize', resize);
  resize();

  return {
    start() {
      running = true;
      loop();
    },
    /** Position along the story: 0 is the surface, stops.length - 1 the last stop. */
    setProgress(v, through = 0) {
      target = clamp(v, 0, N - 1);
      within = through; // how far through the current stop's text the reader is, 0 to 1
    },
    setLaunch(v) {
      launch = v;
    },
    /** Goes straight to a position and draws it, without easing. */
    jump(v) {
      target = p = clamp(v, 0, N - 1);
      velocity = 0;
      frame(clock.elapsedTime, 0.016, 0.016);
    },
    setReducedMotion(v) {
      reduced = v;
    },
    /** Lights up one project's creature in the shoal. */
    highlight(index) {
      place[6].userData.list.forEach((s, n) => (s.userData.hot = n === index));
    },
    ping,
    /** Re-letters the marker plates when the page's typefaces change. */
    repaint: letterPlates,
    /** The colour of the water where the camera is, for the page around the canvas. */
    water: () => scene.background,
  };
}
