// The page around the sea: the launch, the scroll that drives the dive, the gauge, the coda player,
// the specimen list and the hydrophone console.
import { CODAS, KIND, STOPS } from './dive.js';
import { PROFILE, PROJECTS, STACK } from './data.js';
import { click, initAudio, setSound } from './audio.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let dive = null;

/* ---------------------------------------------------------------- scroll */

const sections = STOPS.map((s) => document.getElementById(s.id));
const story = $('#main');
// On small screens the story scrolls inside a sheet under the sea; on large ones the page itself scrolls.
const sheet = matchMedia('(max-width: 899px)');
const scrolled = () => (sheet.matches ? story.scrollTop : scrollY);
const viewHeight = () => (sheet.matches ? story.clientHeight : innerHeight);
const toTop = () => (sheet.matches ? story : window).scrollTo({ top: 0 });
let edges = [];
function measure() {
  // where each stop ends and the next begins, in scroll pixels
  edges = sections.slice(1).map((el) => (sheet.matches ? el.offsetTop : el.getBoundingClientRect().top + scrollY));
}
/**
 * Where the middle of the window is in the story: 0 at the surface, 10 at the last stop. The dive holds still
 * while a stop is being read and travels while one stop's cards leave and the next one's arrive.
 */
function progress() {
  const v = scrolled() + viewHeight() / 2;
  const half = viewHeight() * 0.42;
  for (let i = 0; i < edges.length; i++) {
    if (v < edges[i] - half) {
      // holding at stop i: how far through its text the reader is
      const from = i ? edges[i - 1] + half : 0;
      through = Math.min(1, Math.max(0, (v - from) / (edges[i] - half - from)));
      return i;
    }
    if (v < edges[i] + half) return i + (v - (edges[i] - half)) / (half * 2);
  }
  return edges.length;
}
let through = 0;

sections.slice(0, -1).forEach((el, i) => {
  const next = STOPS[i + 1], mark = document.createElement('p');
  mark.className = 'descent';
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML = next.depth === STOPS[i].depth ? '<span>along the seafloor</span>' : `<span>descending to</span><b>${next.depth.toLocaleString('en-US')} m</b>`;
  el.append(mark);
});

const rail = $('#rail');
rail.innerHTML = STOPS.map((s) => `<li><a href="#${s.id}"><span>${esc(s.label)}</span></a></li>`).join('');
const dots = [...rail.querySelectorAll('a')];
const depthEl = $('#depth'), whenEl = $('#when');

function onScroll() {
  const p = progress();
  dive?.setProgress(p, through);
  const i = Math.min(Math.floor(p), STOPS.length - 2), f = p - i;
  const depth = STOPS[i].depth + (STOPS[i + 1].depth - STOPS[i].depth) * f;
  const step = depth < 100 ? 1 : depth < 1000 ? 5 : 10;
  depthEl.textContent = (Math.round(depth / step) * step).toLocaleString('en-US');
  const here = Math.round(p);
  whenEl.textContent = STOPS[here].year;
  dots.forEach((d, n) => d.classList.toggle('here', n === here));
}
addEventListener('scroll', onScroll, { passive: true });
story.addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => {
  measure();
  onScroll();
});

/* ------------------------------------------------------------ the traces */

// A chart-recorder line: noise that scrolls left, with a spike for every click heard.
const heard = [];
function drawTrace(canvas, now, amp, color) {
  const dpr = Math.min(devicePixelRatio, 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w) return;
  if (canvas.width !== Math.round(w * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  const t = now / 1000;
  for (let x = 0; x <= w; x += 2) {
    const s = x + t * 90;
    let y = Math.sin(s * 0.11) * 0.3 + Math.sin(s * 0.037 + 1.3) * 0.4 + Math.sin(s * 0.53) * 0.18 + Math.sin(s * 1.7) * 0.12;
    y *= amp;
    for (const at of heard) {
      const d = x - (w - 30 - ((now - at) / 1000) * 90);
      if (Math.abs(d) < 26) y += Math.exp(-(d * d) / 40) * Math.sin(d * 1.4) * 2.6;
    }
    ctx.lineTo(x, h / 2 + (y * h) / 6);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}
let tracing = true;
function traceLoop(now) {
  if (!tracing) return;
  drawTrace($('#wave'), now, 1, '#9ff5d0');
  drawTrace($('#trace'), now, 0.5, '#9ff5d0');
  requestAnimationFrame(traceLoop);
}

/* ----------------------------------------------------------------- codas */

let coda = '1+1+3';
const codaDots = $('#codaDots');
function drawCoda() {
  const times = CODAS[coda];
  const span = Math.max(...Object.values(CODAS).map((t) => t[t.length - 1]));
  codaDots.innerHTML = '<line x1="6" y1="18" x2="294" y2="18"/>' + times.map((t) => `<circle cx="${14 + (t / span) * 272}" cy="18" r="6"/>`).join('');
}
function playCoda(name = coda) {
  initAudio();
  const marks = name === coda ? [...codaDots.querySelectorAll('circle')] : [];
  CODAS[name].forEach((t, k) => {
    click(t);
    setTimeout(() => {
      dive?.ping();
      heard.push(performance.now());
      if (heard.length > 12) heard.shift();
      marks[k]?.classList.add('on');
      setTimeout(() => marks[k]?.classList.remove('on'), 240);
    }, t * 1000);
  });
}
const types = $('#codaTypes');
types.innerHTML = Object.keys(CODAS).map((k) => `<button type="button" aria-pressed="${k === coda}">${k}</button>`).join('');
types.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  coda = b.textContent;
  types.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  drawCoda();
  playCoda();
});
drawCoda();

/* -------------------------------------------------- capture → record diagram */

// Dimenso's pipeline, laid out top to bottom like the dive: three sources, the event log, step attribution,
// three places the result goes, and step state flowing back to the voice agent. It is drawn twice over: roomy
// on wide screens, and re-set with shorter lines on narrow ones so the lettering stays readable.
function drawPipeline() {
  const svg = $('#pipeline'), NS = 'http://www.w3.org/2000/svg', tight = sheet.matches;
  svg.replaceChildren(svg.querySelector('title'));
  const W = tight ? 108 : 164, gap = tight ? 8 : 14, H = tight ? 62 : 50, MID = 50;
  const col = (i) => i * (W + gap), full = 3 * W + 2 * gap;
  const mid = tight ? { x: 18, w: 250 } : { x: 96, w: 300 };
  const rows = tight ? [4, 130, 226, 336] : [4, 118, 220, 334];
  const pad = tight ? 10 : 13;
  const nodes = [
    { id: 'glasses', x: col(0), y: rows[0], w: W, h: H, t: 'AR glasses', s: tight ? ['photos · clips', 'and steps'] : ['photos · clips · steps'] },
    { id: 'cams', x: col(1), y: rows[0], w: W, h: H, t: tight ? 'cameras, files' : 'cameras + files', s: tight ? ['OCR · tables', 'printouts'] : ['OCR · tables · printouts'] },
    { id: 'voice', x: col(2), y: rows[0], w: W, h: H, t: 'voice agent', s: tight ? ['LiveKit', 'narrates steps'] : ['LiveKit · narrates steps'] },
    { id: 'log', x: mid.x, y: rows[1], w: mid.w, h: MID, t: 'event log', s: ['append-only · who, what, when'], hot: true },
    { id: 'attr', x: mid.x, y: rows[2], w: mid.w, h: MID, t: 'step attribution', s: [tight ? 'interval overlap · EXIF time' : 'interval overlap · EXIF capture time'], hot: true },
    { id: 'steps', x: col(0), y: rows[3], w: W, h: H, t: 'protocol steps', s: tight ? ['every capture', 'placed'] : ['every capture placed'] },
    { id: 'reports', x: col(1), y: rows[3], w: W, h: H, t: 'AI reports', s: tight ? ['Claude · 128k', 'token fill'] : ['Claude · 128k-token fill'] },
    { id: 'registry', x: col(2), y: rows[3], w: W, h: H, t: 'registry', s: tight ? ['multi-tenant', 'records'] : ['multi-tenant records'] },
  ];
  svg.setAttribute('viewBox', `0 0 ${full} ${rows[3] + H + 4}`);
  const by = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const el = (name, attrs, parent = svg) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    parent.appendChild(e);
    return e;
  };
  // a wire from the bottom of one node to the top of another; `at` is where along the wide node it lands
  const wire = (from, to, at) => {
    const a = by[from], b = by[to];
    const x1 = a.w > W ? a.x + a.w * at : a.x + a.w / 2, y1 = a.y + a.h;
    const x2 = b.w > W ? b.x + b.w * at : b.x + b.w / 2, y2 = b.y, my = (y1 + y2) / 2;
    return el('path', { class: 'wire', d: `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}` });
  };
  const wires = [
    wire('glasses', 'log', 0.2), wire('cams', 'log', 0.5), wire('voice', 'log', 0.8), wire('log', 'attr', 0.5),
    wire('attr', 'steps', 0.2), wire('attr', 'reports', 0.5), wire('attr', 'registry', 0.8),
  ];
  const ay = by.attr.y + MID / 2, ax = by.attr.x + by.attr.w, vx = by.voice.x + W - (tight ? 14 : 22), vy = by.voice.y + H;
  const back = el('path', { class: 'wire back', d: `M${ax},${ay} C${full + (tight ? -6 : 4)},${ay} ${full + (tight ? -2 : 8)},${rows[1]} ${vx},${vy}` });
  // on wide screens the dashed wire is labelled in place; on narrow ones a line under the diagram explains it
  $('#pipeKey').hidden = !tight;
  if (!tight) {
    el('text', { class: 'sub', x: 408, y: 190 }).textContent = 'step state goes';
    el('text', { class: 'sub', x: 408, y: 203 }).textContent = 'back to the agent';
  }
  for (const n of nodes) {
    const g = el('g', { class: 'node' + (n.hot ? ' hot wide' : '') });
    el('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: 10 }, g);
    el('text', { x: n.x + pad, y: n.y + 21 }, g).textContent = n.t;
    n.s.forEach((line, k) => (el('text', { class: 'sub', x: n.x + pad, y: n.y + 37 + k * 12 }, g).textContent = line));
  }
  if (reduced) return;
  [...wires, back].forEach((p, i) => {
    const dot = el('circle', { r: 3.4, class: p === back ? 'packet back' : 'packet' });
    el('animateMotion', { dur: `${2.2 + (i % 3) * 0.5}s`, begin: `${i * 0.35}s`, repeatCount: 'indefinite', path: p.getAttribute('d') }, dot);
  });
}
drawPipeline();
sheet.addEventListener('change', drawPipeline);

/* ------------------------------------------------------------- specimens */

// The three creatures of the shoal, drawn flat: the cover of a project that has no picture.
const GLYPHS = [
  '<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 30a18 16 0 0 1 36 0z" fill="currentColor" fill-opacity=".35"/><path d="M19 33v14M27 33v19M35 33v19M43 33v14"/></svg>',
  '<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="30" cy="30" r="9" fill="currentColor" fill-opacity=".35"/><path d="M30 6v10M30 44v10M6 30h10M44 30h10M13 13l7 7M40 40l7 7M47 13l-7 7M20 40l-7 7"/></svg>',
  '<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><ellipse cx="34" cy="30" rx="18" ry="10" fill="currentColor" fill-opacity=".35"/><path d="M16 30 4 20v20z" fill="currentColor" fill-opacity=".35"/><circle cx="44" cy="27" r="1.6" fill="currentColor"/></svg>',
];
const kindOf = (p) => KIND[p.cat[0]];
const jar = $('#jar'), kinds = $('#kinds'), dialog = $('#sheet');

jar.innerHTML = PROJECTS.map((p, i) => {
  const [color, label] = kindOf(p);
  const cover = p.images.length
    ? `<img src="${esc(p.images[0])}" alt="" loading="lazy">${p.images.length > 1 ? `<em>${p.images.length} pictures</em>` : ''}`
    : GLYPHS[i % 3];
  return `<button type="button" class="sp" data-i="${i}" style="--dot:${color}">
    <span class="cover"><i></i>${cover}</span>
    <span class="sp-text"><strong>${esc(p.title)}</strong><small>${esc(p.year)} · ${esc(label)}</small><span>${esc(p.blurb)}</span></span>
  </button>`;
}).join('');

kinds.innerHTML = [['all', 'Everything'], ...Object.entries(KIND).map(([k, [, label]]) => [k, label])]
  .map(([k, label], n) => `<button type="button" data-k="${k}" aria-pressed="${n === 0}">${esc(label)}</button>`).join('');
kinds.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  kinds.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  jar.querySelectorAll('.sp').forEach((c) => (c.hidden = b.dataset.k !== 'all' && !PROJECTS[c.dataset.i].cat.includes(b.dataset.k)));
  jar.scrollLeft = 0;
  onJarScroll();
  measure();
  onScroll();
});

// On small screens the cards sit in one row. The card at the front lights up its creature in the sea above.
const jarCount = $('#jarCount');
function frontCard() {
  const cards = [...jar.querySelectorAll('.sp:not([hidden])')];
  const edge = jar.getBoundingClientRect().left + parseFloat(getComputedStyle(jar).paddingLeft);
  let front = 0, least = Infinity;
  cards.forEach((c, n) => {
    const d = Math.abs(c.getBoundingClientRect().left - edge);
    if (d < least) [least, front] = [d, n];
  });
  return [cards, front];
}
function onJarScroll() {
  if (!sheet.matches) return;
  const [cards, front] = frontCard();
  jarCount.textContent = `${front + 1} / ${cards.length}`;
  if (opened < 0 && cards[front]) dive?.highlight(Number(cards[front].dataset.i));
}
jar.addEventListener('scroll', onJarScroll, { passive: true });
$('#jarNav').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const [cards, front] = frontCard();
  const to = cards[Math.min(cards.length - 1, Math.max(0, front + Number(b.dataset.step)))];
  if (to) jar.scrollTo({ left: to.offsetLeft - parseFloat(getComputedStyle(jar).paddingLeft), behavior: reduced ? 'auto' : 'smooth' });
});

let opened = -1;
function showSpecimen(i) {
  opened = (i + PROJECTS.length) % PROJECTS.length;
  const p = PROJECTS[opened], [color, label] = kindOf(p), n = PROJECTS.length;
  const prev = PROJECTS[(opened + n - 1) % n], next = PROJECTS[(opened + 1) % n];
  const links = p.links.filter(([, href]) => href.startsWith('http'));
  dialog.style.setProperty('--dot', color);
  dialog.innerHTML = `
    <div class="sheet-top"><span>Specimen ${String(opened + 1).padStart(2, '0')} of ${n} · ${esc(label)} · ${esc(p.year)}</span><button type="button" data-do="close" aria-label="Close">×</button></div>
    <div class="sheet-scroll">
      ${p.images.length ? `<div class="gal">
        <div class="gal-track" tabindex="0" aria-label="Pictures of ${esc(p.title)}">${p.images.map((src, k) => `<figure><img src="${esc(src)}" alt="${esc(p.title)}, picture ${k + 1} of ${p.images.length}"></figure>`).join('')}</div>
        ${p.images.length > 1 ? `<button type="button" class="gal-nav prev" data-do="pic-1" aria-label="Previous picture">←</button><button type="button" class="gal-nav next" data-do="pic+1" aria-label="Next picture">→</button><span class="gal-count">1 / ${p.images.length}</span>` : ''}
      </div>` : ''}
      <div class="sheet-body">
        <h3>${esc(p.title)}</h3>
        <p class="ctx">${esc(p.context)}</p>
        ${p.award ? `<p class="award">${esc(p.award)}</p>` : ''}
        <div class="words"><p class="lede">${esc(p.blurb)}</p><p>${esc(p.body)}</p></div>
        <div class="facts">
          <dl>${p.metrics.map(([num, what]) => `<div><dd>${esc(num)}</dd><dt>${esc(what)}</dt></div>`).join('')}</dl>
          <ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          <p class="row">${links.map(([l, href], k) => `<a class="btn${k ? '' : ' solid'}" href="${esc(href)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('')}</p>
        </div>
      </div>
    </div>
    <div class="sheet-foot"><button type="button" data-do="prev">← ${esc(prev.title)}</button><button type="button" data-do="next">${esc(next.title)} →</button></div>`;
  if (!dialog.open) dialog.showModal();
  const track = dialog.querySelector('.gal-track'), count = dialog.querySelector('.gal-count');
  track?.addEventListener('scroll', () => count && (count.textContent = `${Math.round(track.scrollLeft / track.clientWidth) + 1} / ${p.images.length}`), { passive: true });
  dive?.highlight(opened);
}
function turnPicture(by) {
  const track = dialog.querySelector('.gal-track');
  track?.scrollBy({ left: by * track.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
}
jar.addEventListener('click', (e) => {
  const c = e.target.closest('.sp');
  if (c) showSpecimen(Number(c.dataset.i));
});
// pointing at a card lights up its creature in the shoal
for (const type of ['pointerover', 'focusin']) {
  jar.addEventListener(type, (e) => {
    const c = e.target.closest('.sp');
    if (c) dive?.highlight(Number(c.dataset.i));
  });
}
jar.addEventListener('pointerleave', () => !sheet.matches && dive?.highlight(opened));
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) return dialog.close(); // a click on the backdrop
  const act = e.target.closest('[data-do]')?.dataset.do;
  if (act === 'close') dialog.close();
  else if (act === 'prev') showSpecimen(opened - 1);
  else if (act === 'next') showSpecimen(opened + 1);
  else if (act === 'pic-1') turnPicture(-1);
  else if (act === 'pic+1') turnPicture(1);
});
dialog.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') turnPicture(-1);
  if (e.key === 'ArrowRight') turnPicture(1);
});
dialog.addEventListener('close', () => {
  opened = -1;
  dive?.highlight(-1);
  onJarScroll();
});

/* ------------------------------------------------------------- lettering */

// The marker plates in the sea are lettered in the page's own typefaces, once those have loaded.
async function letterPlates() {
  const css = getComputedStyle(root), get = (name) => css.getPropertyValue(name).trim();
  const face = { display: get('--display'), mono: get('--mono'), weight: get('--display-weight'), style: get('--display-style'), upper: get('--display-case') === 'uppercase' };
  try {
    await Promise.race([Promise.all([document.fonts.load(`${face.style} ${face.weight} 84px ${face.display}`), document.fonts.load(`500 32px ${face.mono}`)]), sleep(2500)]);
  } catch { /* the plates fall back to system fonts */ }
  dive?.repaint(face);
}

$('#kit').innerHTML = STACK.map(([k, list]) => `<div><dt>${esc(k)}</dt><dd>${list.map(esc).join(' · ')}</dd></div>`).join('');

/* ----------------------------------------------------------- small parts */

const sound = $('#sound');
sound.addEventListener('click', () => {
  const on = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', on);
  $('#soundState').textContent = on ? 'on' : 'off';
  if (on) initAudio();
  setSound(on);
});
$('#copy').addEventListener('click', async (e) => {
  try {
    await navigator.clipboard.writeText(PROFILE.email);
    e.target.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('#email'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    e.target.textContent = 'Selected, press copy';
  }
  playCoda('4R2');
  setTimeout(() => (e.target.textContent = 'Copy email'), 2200);
});
$('#up').addEventListener('click', toTop);
$('#sea').addEventListener('click', () => !root.classList.contains('prelaunch') && playCoda());

/* ---------------------------------------------------------------- launch */

const strip = $('#strip'), status = $('#status');
let started = false;
function tween(ms, fn) {
  return new Promise((done) => {
    const t0 = performance.now();
    const tick = (now) => {
      const v = Math.min(1, (now - t0) / ms);
      fn(v);
      if (v < 1) requestAnimationFrame(tick);
      else done();
    };
    requestAnimationFrame(tick);
  });
}
function surface() {
  root.classList.remove('prelaunch');
  strip.classList.remove('on');
  dive?.setLaunch(1);
  measure();
  onScroll();
  setTimeout(() => (tracing = false), 1600);
}
async function launch(skip) {
  if (started) return;
  started = true;
  if (!skip) initAudio();
  $('#launch').classList.add('gone');
  if (skip || reduced) return surface();
  strip.classList.add('on');
  await tween(2400, (v) => {
    dive?.setLaunch(v * 0.85);
    status.textContent = `lowering hydrophone · ${Math.round(v * 12)} m`;
  });
  status.textContent = 'listening';
  await sleep(600);
  playCoda('1+1+3');
  status.textContent = 'click · click · click-click-click';
  await sleep(1700);
  status.textContent = 'A 1+1+3 coda. Someone is home.';
  dive?.setLaunch(1);
  await sleep(1500);
  surface();
}
$('#drop').addEventListener('click', () => launch(false));
$('#skip').addEventListener('click', () => launch(true));

/* --------------------------------------------------------------- console */

const con = $('#console'), out = $('#out'), line = $('#line');
function say(text, you = false) {
  const p = document.createElement('div');
  if (you) p.className = 'you';
  p.textContent = text;
  out.append(p);
  out.scrollTop = out.scrollHeight;
}
function go(id) {
  document.getElementById(id)?.scrollIntoView();
}
const commands = {
  help: () => say('ls · dive <stop> · surface · ping · coda <type> · whoami · resume · contact · sound on|off · clear'),
  ls: () => say(STOPS.map((s) => `${String(s.depth).padStart(5)} m  ${s.id}`).join('\n')),
  whoami: () => say('João Victor Quintanilha. Software engineer at Dimenso.\nDesign eye, engineering hands, data brain.'),
  dive: (name) => {
    const stop = STOPS.find((s) => s.id.startsWith(name || '') || s.label.toLowerCase().startsWith(name || ' '));
    if (!name || !stop) return say('dive where? try: ' + STOPS.slice(1).map((s) => s.id).join(', '));
    say(`diving to ${stop.depth} m`);
    go(stop.id);
  },
  surface: () => {
    say('coming up');
    toTop();
  },
  ping: () => {
    playCoda('5R1');
    say('click click click click click');
  },
  coda: (type) => {
    if (!CODAS[type]) return say('coda types: ' + Object.keys(CODAS).join(', '));
    playCoda(type);
    say(`playing ${type}`);
  },
  resume: () => say('Resume: ' + new URL($('.bar a[href$=".pdf"]').href).href),
  contact: () => {
    say(PROFILE.email);
    go('contact');
  },
  sound: (v) => {
    if ((v === 'off') === (sound.getAttribute('aria-pressed') === 'true')) sound.click();
    say('sound ' + (sound.getAttribute('aria-pressed') === 'true' ? 'on' : 'off'));
  },
  sudo: (...rest) => say(rest.join(' ') === 'hire joao' ? 'Permission granted. The mailbox is at 2,000 m: ' + PROFILE.email : 'sudo what? try: sudo hire joao'),
  clear: () => (out.textContent = ''),
};
function openConsole() {
  con.hidden = false;
  if (!out.childElementCount) say('Hydrophone ready. Type help.');
  line.focus();
}
$('#openConsole').addEventListener('click', openConsole);
$('#closeConsole').addEventListener('click', () => (con.hidden = true));
$('#cmd').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = line.value.trim();
  line.value = '';
  if (!text) return;
  say('› ' + text, true);
  const [name, ...args] = text.toLowerCase().split(/\s+/);
  (commands[name] ?? (() => say(`no such command: ${name}. Type help.`)))(...args);
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') con.hidden = true;
  if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName) && !root.classList.contains('prelaunch')) {
    e.preventDefault();
    openConsole();
  }
});

/* ------------------------------------------------------------------ boot */

async function boot() {
  history.scrollRestoration = 'manual';
  requestAnimationFrame(traceLoop);
  try {
    const { createDive } = await import('./scene.js');
    dive = createDive($('#sea'), STOPS, PROJECTS.map((p) => KIND[p.cat[0]][0]));
    dive.setReducedMotion(reduced);
    dive.start();
    if (location.search.includes('debug')) window.dive = dive;
  } catch (err) {
    console.error('The 3D sea could not start, showing the flat page instead.', err);
    root.classList.add('flat');
  }
  measure();
  onScroll();
  onJarScroll();
  await letterPlates();
  // the web fonts change how tall the text is, so measure again once they are in
  measure();
  onScroll();
  // someone following a link to a stop skips the launch
  if (location.hash.length > 1 && document.getElementById(location.hash.slice(1))) {
    await launch(true);
    go(location.hash.slice(1));
  }
}
boot();
