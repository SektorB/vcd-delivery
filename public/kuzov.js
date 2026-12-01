// Кузов 4,2 × 1,9 м: при прокручуванні кузов «збирається» і завантажується.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const VCD = window.VCD;
const canvas = document.getElementById('kcanvas');
const scroller = document.getElementById('kscroll');
const wordEl = document.getElementById('kword');
const numEl = document.getElementById('knum');
const textEl = document.getElementById('ktext');
const dotsEl = document.getElementById('kdots');
const reduced = VCD.reduced;
const small = matchMedia('(max-width: 760px)').matches;
const lowEnd = small || (navigator.hardwareConcurrency || 8) <= 4;

const STEPS = [
  { word: '4,2 м', text: 'Довжина кузова — 4,2 м. Профіль, труби й дошки такої довжини їдуть цілими.' },
  { word: '1,9 м', text: 'Висота кузова — 1,9 м. Холодильник веземо стоячи.' },
  { word: 'Ремені', text: 'Кожне місце кріпимо ременями, меблі вкриваємо. Вантаж доїжджає так, як його завантажили.' }
];
const BOUNDS = [0.36, 0.66];

/* ---------- text UI (works without WebGL too) ---------- */
let shown = -1;
dotsEl.innerHTML = STEPS.map((s, i) => `<button type="button" role="tab" aria-label="${s.word}" aria-selected="false" data-i="${i}"></button>`).join('');
dotsEl.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.i, r = scroller.getBoundingClientRect();
  const at = [0.2, 0.52, 0.95][i];
  scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * at + 2, behavior: reduced ? 'auto' : 'smooth' });
});
function stepOf(p) { return p < BOUNDS[0] ? 0 : p < BOUNDS[1] ? 1 : 2; }
function showStep(i) {
  if (i === shown) return; shown = i;
  wordEl.classList.add('swap');
  setTimeout(() => {
    wordEl.textContent = STEPS[i].word;
    wordEl.style.setProperty('--wfs', Math.min(24, 120 / STEPS[i].word.length).toFixed(2) + 'vw');
    wordEl.classList.remove('swap');
  }, reduced ? 0 : 220);
  numEl.textContent = String(i + 1).padStart(2, '0');
  textEl.textContent = STEPS[i].text;
  [...dotsEl.children].forEach((b, j) => b.setAttribute('aria-selected', j === i));
}
function progress() {
  const r = scroller.getBoundingClientRect(), span = r.height - innerHeight;
  return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
}

let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, alpha: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (!renderer) {
  canvas.hidden = true;
  document.getElementById('kfallback').hidden = false;
  const onS = () => showStep(stepOf(progress()));
  addEventListener('scroll', onS, { passive: true }); onS();
} else init();

function init() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(4, 7, 5); scene.add(key);
  const back = new THREE.PointLight(0xffffff, 18, 14, 2); back.position.set(-3, 3, -3); scene.add(back);
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));

  const L = 4.2, H = 1.9, W = 1.8; // ширина лише для пропорцій, на сайті не вказується
  const SEG = lowEnd ? 2 : 3;
  const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, SEG, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    floor: std({ color: 0x16191d, roughness: 0.6, metalness: 0.3 }),
    wall: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide }),
    steel: std({ color: 0xc9ced4, roughness: 0.28, metalness: 0.85 }),
    metal: std({ color: 0xa9afb6, roughness: 0.35, metalness: 0.9 }),
    fridge: std({ color: 0xe3e6e9, roughness: 0.3, metalness: 0.4 }),
    dark: std({ color: 0x15181c, roughness: 0.5 }),
    card: std({ color: 0x8f9398, roughness: 0.92 }),
    card2: std({ color: 0xb7babe, roughness: 0.9 }),
    tape: std({ color: 0x1b1e22, roughness: 0.55 }),
    strap: std({ color: 0x0b0c0e, roughness: 0.7 }),
    buckle: std({ color: 0xffffff, roughness: 0.3, metalness: 0.8 })
  };
  const root = new THREE.Group(); scene.add(root);

  // підлога сцени
  function radialTex(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, col]) => gr.addColorStop(o, col)); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(255,255,255,.13)'], [0.4, 'rgba(255,255,255,.035)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -0.002; root.add(glow);
  const grid = new THREE.GridHelper(16, 32, 0x2a2e33, 0x1a1d21); grid.position.y = -0.004;
  grid.material.transparent = true; grid.material.opacity = 0.55; root.add(grid);

  // кузов
  const body = new THREE.Group(); root.add(body);
  const floor = new THREE.Mesh(RB(L, 0.06, W, 0.02), M.floor); floor.position.y = -0.03; body.add(floor);
  const walls = new THREE.Group(); body.add(walls);
  const pl = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.wall); m.position.set(x, y, z); m.rotation.y = ry; walls.add(m); };
  pl(L, H, 0, H / 2, -W / 2, 0); pl(W, H, -L / 2, H / 2, 0, Math.PI / 2);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(L, W), M.wall); roof.rotation.x = Math.PI / 2; roof.position.y = H; walls.add(roof);
  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, W));
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat); edges.position.y = H / 2; body.add(edges);
  const EDGE_V = edgeGeo.attributes.position.count;

  // розмірні лінії з підписами
  function label(text) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const x = c.getContext('2d');
    const draw = () => {
      x.clearRect(0, 0, 512, 160);
      x.font = '600 104px Geologica, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = '#ffffff'; x.fillText(text, 256, 84);
    };
    draw();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
    s.userData.redraw = () => { draw(); t.needsUpdate = true; };
    s.scale.set(1.2, 0.375, 1); s.renderOrder = 5; return s;
  }
  function dimLine(a, b, tick) {
    const g = new THREE.Group();
    const pts = [a, b, a.clone().add(tick), a.clone().sub(tick), b.clone().add(tick), b.clone().sub(tick)];
    const geo = new THREE.BufferGeometry().setFromPoints([pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]]);
    const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
    g.add(new THREE.LineSegments(geo, m)); g.userData.mat = m; return g;
  }
  const lenDim = dimLine(new THREE.Vector3(-L / 2, 0, W / 2 + 0.45), new THREE.Vector3(L / 2, 0, W / 2 + 0.45), new THREE.Vector3(0, 0, 0.12));
  const lenLbl = label('4,2 м'); lenLbl.position.set(0, 0.28, W / 2 + 0.45); lenDim.add(lenLbl); body.add(lenDim);
  const hDim = dimLine(new THREE.Vector3(L / 2 + 0.4, 0, W / 2), new THREE.Vector3(L / 2 + 0.4, H, W / 2), new THREE.Vector3(0.12, 0, 0));
  const hLbl = label('1,9 м'); hLbl.position.set(L / 2 + 0.4, H + 0.32, W / 2); hDim.add(hLbl); body.add(hDim);

  // вантаж
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const longs = new THREE.Group(); body.add(longs);
  const pipe = new THREE.CylinderGeometry(0.035, 0.035, 4.0, lowEnd ? 10 : 18, 1, true);
  [[0.06, -0.62], [0.06, -0.53], [0.06, -0.44], [0.13, -0.575], [0.13, -0.485]].forEach(([y, z]) => { const m = add(longs, pipe, M.steel, 0, y + 0.04, z); m.rotation.z = Math.PI / 2; });
  for (let i = 0; i < 3; i++) add(longs, RB(4.0, 0.05, 0.1, 0.01), M.metal, 0, 0.03 + i * 0.05, -0.3);

  const fridge = new THREE.Group(); body.add(fridge);
  add(fridge, RB(0.68, 1.78, 0.64, 0.045), M.fridge, 0, 0.89, 0);
  add(fridge, RB(0.66, 0.012, 0.01, 0.004), M.dark, 0, 0.62, 0.322);
  add(fridge, RB(0.03, 0.5, 0.04, 0.012), M.dark, 0.27, 1.15, 0.34);
  add(fridge, RB(0.03, 0.3, 0.04, 0.012), M.dark, 0.27, 0.38, 0.34);
  const FRIDGE_AT = new THREE.Vector3(-L / 2 + 0.5, 0, -0.42);

  const boxes = [];
  const slots = [
    [-0.75, 0, 0.35, 0.8, 0.6, 0.6], [0.15, 0, 0.35, 0.8, 0.6, 0.6], [1.05, 0, 0.35, 0.8, 0.6, 0.6],
    [-0.75, 0, -0.35, 0.8, 0.55, 0.6], [0.15, 0, -0.35, 0.8, 0.55, 0.6], [1.05, 0, -0.35, 0.8, 0.55, 0.6],
    [-0.75, 0.6, 0.35, 0.7, 0.5, 0.56], [0.15, 0.6, 0.35, 0.7, 0.45, 0.56], [-0.75, 0.55, -0.35, 0.7, 0.5, 0.56]
  ];
  if (lowEnd) slots.splice(7);
  slots.forEach(([x, y, z, w, h, d], i) => {
    const b = new THREE.Group();
    add(b, RB(w, h, d, 0.015), i % 2 ? M.card2 : M.card, 0, h / 2, 0);
    add(b, RB(w + 0.004, 0.006, 0.07, 0.002), M.tape, 0, h + 0.002, 0);
    b.userData.to = new THREE.Vector3(x, y + 0.16, z);
    b.userData.ry = (i % 3 - 1) * 0.04;
    body.add(b); boxes.push(b);
  });
  const straps = new THREE.Group(); body.add(straps);
  // ремінь лягає на верх кожного стовпчика коробок
  [-0.75, 0.15, 1.05].forEach((x) => {
    let top = 0;
    slots.forEach(([sx, sy, , , sh]) => { if (Math.abs(sx - x) < 0.01) top = Math.max(top, 0.16 + sy + sh); });
    add(straps, RB(0.06, 0.012, 1.32, 0.004), M.strap, x, top + 0.008, 0);
    add(straps, RB(0.09, 0.03, 0.06, 0.008), M.buckle, x, top + 0.02, 0.5);
  });
  // піддон під коробками
  const pallet = add(body, RB(2.7, 0.14, 1.5, 0.02), M.dark, 0.15, 0.07, 0);

  /* ---------- sizing ---------- */
  let R = 9, needRender = true;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    R = Math.min(20, Math.max(8.2, 3.9 / (tanH * camera.aspect)));
    camera.updateProjectionMatrix(); needRender = true;
  }
  new ResizeObserver(resize).observe(canvas); resize();

  let mx = 0, my = 0;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - 0.5) * 2; my = ((e.clientY - r.top) / r.height - 0.5) * 2; needRender = true;
  });
  canvas.addEventListener('pointerleave', () => { mx = 0; my = 0; });

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const ease = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
  const seg = (p, a, b) => ease((p - a) / (b - a));
  const out = (v) => 1 - Math.pow(1 - clamp01(v), 3);

  function apply(p, t) {
    // 1) кузов малюється лініями
    const e = seg(p, 0.0, 0.16);
    edges.geometry.setDrawRange(0, Math.max(2, Math.round(e * EDGE_V / 2) * 2));
    M.wall.opacity = 0.045 * e;
    floor.scale.set(Math.max(0.001, e), 1, 1);
    lenDim.userData.mat.opacity = seg(p, 0.08, 0.2) * 0.85; lenLbl.material.opacity = seg(p, 0.1, 0.22);
    // 2) довгомір заїжджає через задні двері
    const a = out(seg(p, 0.14, 0.34));
    longs.position.x = (1 - a) * 6.5; longs.visible = a > 0.001;
    // 3) холодильник стоячи + висота
    const f = out(seg(p, 0.38, 0.56));
    fridge.position.set(FRIDGE_AT.x + (1 - f) * 7, 0, FRIDGE_AT.z); fridge.visible = f > 0.001;
    hDim.userData.mat.opacity = seg(p, 0.42, 0.56) * 0.85; hLbl.material.opacity = seg(p, 0.46, 0.58);
    // 4) коробки падають на місця, потім ремені
    const pa = out(seg(p, 0.6, 0.68));
    pallet.position.x = 0.15 + (1 - pa) * 6.5; pallet.visible = pa > 0.001;
    boxes.forEach((b, i) => {
      const s0 = 0.66 + i * (0.22 / boxes.length);
      const k = out(seg(p, s0, s0 + 0.08));
      const to = b.userData.to;
      b.position.set(to.x, to.y + (1 - k) * 2.6, to.z);
      b.rotation.set((1 - k) * 0.5, b.userData.ry + (1 - k) * 0.8, (1 - k) * -0.3);
      b.visible = k > 0.001;
    });
    const sk = seg(p, 0.9, 0.98);
    straps.scale.set(1, 1, Math.max(0.001, sk)); straps.visible = sk > 0.001;
    // камера облітає кузов
    const ang = -0.75 + p * 1.55 + mx * 0.12 + (reduced ? 0 : Math.sin(t * 0.25) * 0.03);
    const el = 0.36 - p * 0.1 + my * 0.05;
    const r = R * (1 - 0.06 * Math.sin(p * Math.PI));
    camera.position.set(Math.sin(ang) * r * Math.cos(el), 0.9 + Math.sin(el) * r, Math.cos(ang) * r * Math.cos(el));
    camera.lookAt(0, small ? 0.75 : 0.85, 0);
  }

  let p = progress(), visible = false, raf = 0, last = 0, t = 0;
  const minDt = lowEnd ? 1000 / 32 : 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (minDt && now - last < minDt) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const target = progress();
    const moving = Math.abs(target - p) > 0.0004;
    p = reduced ? target : p + (target - p) * Math.min(1, dt * 6);
    if (!reduced && !lowEnd) t += dt;
    showStep(stepOf(p));
    if (moving || needRender || (!reduced && !lowEnd)) { apply(p, t); renderer.render(scene, camera); needRender = false; }
  }
  function start() { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function checkVis() {
    const r = scroller.getBoundingClientRect();
    const v = r.bottom > -80 && r.top < innerHeight + 80;
    if (v !== visible || (v && !raf)) { visible = v; visible ? start() : stop(); }
  }
  addEventListener('scroll', checkVis, { passive: true });
  addEventListener('resize', checkVis);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  showStep(stepOf(p));
  apply(p, 0);
  if (document.fonts && document.fonts.load) document.fonts.load('600 104px Geologica').then(() => { lenLbl.userData.redraw(); hLbl.userData.redraw(); needRender = true; }).catch(() => {});
  renderer.compile(scene, camera);
  checkVis();
}
