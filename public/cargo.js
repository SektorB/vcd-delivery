import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const VCD = window.VCD;
const items = VCD.data().cargo || [];
const N = items.length;
const canvas = document.getElementById('fcanvas');
const scroller = document.getElementById('mscroll');
const wordEl = document.getElementById('mword');
const numEl = document.getElementById('mnum');
const textEl = document.getElementById('mtext');
const dotsEl = document.getElementById('mdots');
const reduced = VCD.reduced;
const lowEnd = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 4;

/* ---------- UI that works with or without WebGL ---------- */
let shown = -1;
dotsEl.innerHTML = items.map((it, i) => `<button type="button" role="tab" aria-label="${it.word}" aria-selected="false" data-i="${i}"></button>`).join('');
dotsEl.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.i, r = scroller.getBoundingClientRect();
  const top = scrollY + r.top + (r.height - innerHeight) * (N > 1 ? i / (N - 1) : 0);
  scrollTo({ top: top + 2, behavior: reduced ? 'auto' : 'smooth' });
});
function showItem(i) {
  if (i === shown) return; shown = i;
  const it = items[i];
  wordEl.classList.add('swap');
  setTimeout(() => {
    wordEl.textContent = it.word;
    wordEl.style.setProperty('--wfs', Math.min(22, 150 / it.word.length).toFixed(2) + 'vw');
    wordEl.classList.remove('swap');
  }, reduced ? 0 : 220);
  numEl.textContent = String(i + 1).padStart(2, '0');
  textEl.textContent = it.text;
  [...dotsEl.children].forEach((b, j) => b.setAttribute('aria-selected', j === i));
}
function progress() {
  const r = scroller.getBoundingClientRect();
  const span = r.height - innerHeight;
  return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
}

/* ---------- WebGL ---------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, alpha: true, powerPreference: 'high-performance' });
} catch (e) { renderer = null; }

if (!renderer) {
  canvas.hidden = true;
  document.getElementById('mfallback').hidden = false;
  document.getElementById('mhint').hidden = true;
  const onS = () => showItem(Math.round(progress() * (N - 1)));
  addEventListener('scroll', onS, { passive: true }); onS();
} else {
  init();
}

function init() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 6, 4); scene.add(key);
  const rim = new THREE.PointLight(0xffffff, 16, 12, 2); rim.position.set(-3.2, 2.4, -2.4); scene.add(rim);
  const fill = new THREE.PointLight(0xe8ecf0, 6, 10, 2); fill.position.set(3.5, 1.2, 2.5); scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.12));

  const SEG = lowEnd ? 2 : 4;
  const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, SEG, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    fabric: std({ color: 0x3b4149, roughness: 0.95 }),
    fabric2: std({ color: 0x585f69, roughness: 0.9 }),
    accent: std({ color: 0xd9dcdf, roughness: 0.8 }),
    card: std({ color: 0x8f9398, roughness: 0.92 }),
    card2: std({ color: 0xb4b7bb, roughness: 0.9 }),
    tape: std({ color: 0x1b1e22, roughness: 0.55 }),
    board: std({ color: 0xe6e7e8, roughness: 0.8 }),
    bag: std({ color: 0x6d7177, roughness: 0.95 }),
    white: lowEnd ? std({ color: 0xeceff2, roughness: 0.28, metalness: 0.05 }) : new THREE.MeshPhysicalMaterial({ color: 0xeceff2, roughness: 0.3, metalness: 0.02, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
    soft: std({ color: 0xf3f4f6, roughness: 0.85 }),
    metal: std({ color: 0xd4d8de, roughness: 0.22, metalness: 1 }),
    steel: std({ color: 0xbfc5cd, roughness: 0.32, metalness: 0.75 }),
    dark: std({ color: 0x15181d, roughness: 0.5, metalness: 0.3 }),
    glass: std({ color: 0x0b0e12, roughness: 0.05, metalness: 0.6 }),
    wood: std({ color: 0x2a2e35, roughness: 0.55, metalness: 0.15 })
  };
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const leg = (h, r = 0.028) => new THREE.CylinderGeometry(r, r * 0.8, h, lowEnd ? 8 : 16);

  function sofa() {
    const g = new THREE.Group(), L = 0.12;
    add(g, RB(2.3, 0.36, 0.95, 0.08), M.fabric, 0, L + 0.18, 0);
    add(g, RB(1.04, 0.2, 0.8, 0.09), M.fabric2, -0.53, L + 0.46, 0.07);
    add(g, RB(1.04, 0.2, 0.8, 0.09), M.fabric2, 0.53, L + 0.46, 0.07);
    add(g, RB(2.1, 0.62, 0.24, 0.1), M.fabric, 0, L + 0.66, -0.35);
    const b1 = add(g, RB(1.0, 0.5, 0.2, 0.1), M.fabric2, -0.52, L + 0.78, -0.2); b1.rotation.x = -0.14;
    const b2 = add(g, RB(1.0, 0.5, 0.2, 0.1), M.fabric2, 0.52, L + 0.78, -0.2); b2.rotation.x = -0.14;
    add(g, RB(0.22, 0.6, 0.95, 0.09), M.fabric, -1.09, L + 0.3, 0);
    add(g, RB(0.22, 0.6, 0.95, 0.09), M.fabric, 1.09, L + 0.3, 0);
    const p = add(g, RB(0.42, 0.38, 0.13, 0.07), M.accent, -0.66, L + 0.76, -0.02); p.rotation.set(-0.15, 0.2, 0.18);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, leg(L), M.metal, sx * 1.04, L / 2, sz * 0.38);
    return g;
  }
  function cbox(g, w, h, d, x, y, z, ry, mat) {
    const b = new THREE.Group();
    add(b, RB(w, h, d, 0.015), mat, 0, h / 2, 0);
    add(b, RB(w + 0.004, 0.006, 0.07, 0.002), M.tape, 0, h + 0.002, 0);
    add(b, RB(0.07, h * 0.35, 0.004, 0.002), M.tape, 0, h * 0.82, d / 2 + 0.002);
    b.position.set(x, y, z); b.rotation.y = ry; g.add(b); return b;
  }
  function boxes() {
    const g = new THREE.Group();
    cbox(g, 0.9, 0.6, 0.62, -0.42, 0, 0.05, 0.05, M.card);
    cbox(g, 0.7, 0.5, 0.55, 0.48, 0, -0.08, -0.12, M.card2);
    cbox(g, 0.62, 0.46, 0.48, -0.36, 0.6, 0.02, -0.16, M.card2);
    cbox(g, 0.5, 0.36, 0.42, 0.42, 0.5, -0.04, 0.2, M.card);
    cbox(g, 0.42, 0.3, 0.36, -0.3, 1.06, 0.0, 0.3, M.card);
    return g;
  }
  function materials() {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) add(g, RB(2.4, 0.045, 1.0, 0.01), M.board, (i % 2) * 0.02, 0.03 + i * 0.05, (i % 2) * 0.015);
    const pipe = new THREE.CylinderGeometry(0.035, 0.035, 2.6, lowEnd ? 10 : 20, 1, true);
    for (let i = 0; i < 4; i++) { const m = add(g, pipe, M.steel, 0.05, 0.32 + (i > 2 ? 0.06 : 0), -0.3 + i * 0.09 - (i > 2 ? 0.17 : 0)); m.rotation.z = Math.PI / 2; }
    for (let i = 0; i < 3; i++) { const m = add(g, RB(0.12, 0.05, 2.5, 0.01), M.metal, 0, 0.3 + i * 0.05, 0.22); m.rotation.y = Math.PI / 2; }
    const b1 = add(g, RB(0.62, 0.17, 0.42, 0.08), M.bag, 0.75, 0.37, 0.2); b1.rotation.y = 0.2;
    const b2 = add(g, RB(0.62, 0.17, 0.42, 0.08), M.bag, 0.7, 0.54, 0.16); b2.rotation.y = -0.1;
    return g;
  }
  function washer() {
    const g = new THREE.Group();
    add(g, RB(0.62, 0.86, 0.6, 0.05), M.white, 0, 0.43, 0);
    add(g, RB(0.6, 0.13, 0.02, 0.01), M.soft, 0, 0.77, 0.301);
    add(g, RB(0.16, 0.05, 0.01, 0.005), M.glass, -0.1, 0.77, 0.313);
    const k = add(g, new THREE.CylinderGeometry(0.045, 0.045, 0.03, lowEnd ? 12 : 24), M.metal, 0.19, 0.77, 0.315); k.rotation.x = Math.PI / 2;
    const ring = add(g, new THREE.TorusGeometry(0.19, 0.028, lowEnd ? 8 : 16, lowEnd ? 32 : 64), M.metal, 0, 0.38, 0.305);
    const glass = add(g, new THREE.CircleGeometry(0.18, lowEnd ? 24 : 48), M.glass, 0, 0.38, 0.302); void ring; void glass;
    return g;
  }
  function fridge() {
    const g = new THREE.Group();
    add(g, RB(0.72, 1.86, 0.68, 0.05), M.steel, 0, 0.02 + 0.93, 0);
    add(g, RB(0.7, 0.012, 0.01, 0.004), M.dark, 0, 0.66, 0.341);
    add(g, RB(0.03, 0.55, 0.04, 0.012), M.dark, 0.29, 1.2, 0.36);
    add(g, RB(0.03, 0.34, 0.04, 0.012), M.dark, 0.29, 0.4, 0.36);
    return g;
  }
  const builders = { sofa, boxes, materials, washer, fridge };

  /* stage */
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.7, 0.14, lowEnd ? 48 : 96), std({ color: 0x13161a, roughness: 0.35, metalness: 0.6 }));
  podium.position.y = -0.07; scene.add(podium);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.01, 8, lowEnd ? 96 : 192), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.005; scene.add(ring);
  function radialTex(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, col]) => gr.addColorStop(o, col)); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(255,255,255,.16)'], [0.35, 'rgba(255,255,255,.05)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -0.14; scene.add(glow);
  const shadowTex = radialTex([[0, 'rgba(0,0,0,.75)'], [0.6, 'rgba(0,0,0,.25)'], [1, 'rgba(0,0,0,0)']]);

  /* objects */
  const objs = items.map((it, i) => {
    const inner = (builders[it.key] || sofa)();
    const box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3());
    const s = Math.min(1.9, 2.15 / Math.max(size.x, size.z), 1.7 / size.y);
    inner.scale.setScalar(s);
    const c = box.getCenter(new THREE.Vector3());
    inner.position.set(-c.x * s, 0, -c.z * s);
    const pivot = new THREE.Group(); pivot.add(inner);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.002; sh.scale.set(size.x * s * 1.5, size.z * s * 1.5, 1);
    pivot.add(sh);
    pivot.userData = { base: [0.5, 0.65, 0.6, 0.45, 0.4][i % 5], h: size.y * s };
    scene.add(pivot);
    return pivot;
  });

  /* sizing */
  let spacing = 4, needRender = true;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    const a = w / h; camera.aspect = a;
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const zFitW = 1.75 / (tanH * a), zFitH = 1.75 / tanH;
    const z = Math.max(zFitW, zFitH * 0.95, 6.2);
    camera.position.set(0, z * 0.28, z);
    camera.lookAt(0, a < 0.8 ? 0.55 : 0.85, 0);
    camera.updateProjectionMatrix();
    spacing = Math.max(3.6, tanH * a * z * 2.1);
    needRender = true;
  }
  new ResizeObserver(resize).observe(canvas); resize();

  /* input */
  let drag = 0, dragV = 0, mx = 0, my = 0, down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, d: drag }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - 0.5) * 2; my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (down) { const nd = down.d + (e.clientX - down.x) * 0.012; dragV = nd - drag; drag = nd; }
    needRender = true;
  });
  const up = () => { down = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { mx = 0; my = 0; });

  /* loop */
  let p = progress() * (N - 1), visible = false, raf = 0, last = 0, t = 0;
  const minDt = lowEnd ? 1000 / 32 : 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (minDt && now - last < minDt) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const target = progress() * (N - 1);
    p = reduced ? target : p + (target - p) * Math.min(1, dt * 7);
    if (!down) { drag += dragV; dragV *= 0.92; }
    if (!reduced) t += dt;
    showItem(Math.min(N - 1, Math.max(0, Math.round(p))));
    objs.forEach((o, j) => {
      const d = j - p, ad = Math.abs(d);
      o.visible = ad < 1.6;
      if (!o.visible) return;
      o.position.set(d * spacing, Math.max(0, 1 - ad) * 0.08 + Math.sin(t * 1.4) * 0.02 * Math.max(0, 1 - ad), -Math.min(1, ad) * 1.6);
      o.rotation.y = o.userData.base + drag + t * 0.22 + d * 0.9 + mx * 0.25;
      o.rotation.x = my * 0.06 * Math.max(0, 1 - ad);
      o.scale.setScalar(1 - Math.min(1, ad) * 0.18);
    });
    ringMat.opacity = 0.45 + Math.sin(t * 2) * 0.2;
    const moving = Math.abs(target - p) > 0.0005 || Math.abs(dragV) > 0.0005 || !reduced;
    if (moving || needRender) { renderer.render(scene, camera); needRender = false; }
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
  showItem(Math.round(p));
  renderer.compile(scene, camera);
  checkVis();
}
