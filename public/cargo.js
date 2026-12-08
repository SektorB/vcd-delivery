import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as T from './tex.js';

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
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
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
  const mobile = matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const key = new THREE.DirectionalLight(0xfff3e2, 2.4); key.position.set(3, 6, 4); scene.add(key);
  const rim = new THREE.PointLight(0x9fd8ff, 22, 12, 2); rim.position.set(-3.2, 2.6, -2.4); scene.add(rim);
  const fill = new THREE.PointLight(0x46d19a, 7, 9, 2); fill.position.set(3.5, 0.6, 2.5); scene.add(fill);
  const rimE = new THREE.DirectionalLight(0x46d19a, 1.1); rimE.position.set(-4, 2.2, -3.5); scene.add(rimE);
  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x2a2118, 0.55));

  const SEG = mobile ? 3 : 5;
  const CS = mobile ? 20 : 40; // сегменти кругів
  const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, SEG, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phys = (o) => (mobile ? new THREE.MeshStandardMaterial(Object.fromEntries(Object.entries(o).filter(([k]) => !/^(clearcoat|sheen|transmission|thickness|ior)/.test(k)))) : new THREE.MeshPhysicalMaterial(o));
  const fb = T.fabricBump(), cb = T.cushionBump();
  const velvet = (color, bm = cb) => phys({ color, roughness: 0.82, bumpMap: bm, bumpScale: 1.2, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35) });
  const brushed = T.brushed();
  const M = {
    sofa: velvet(0x1c4550),
    sofa2: velvet(0x22515d),
    pillowA: velvet(0xc79a4b),
    pillowB: velvet(0xe8e1d2),
    piping: std({ color: 0x122f37, roughness: 0.7 }),
    wood: std({ map: T.wood(), roughness: 0.55 }),
    card: std({ map: T.kraft(true), roughness: 0.9, bumpMap: fb, bumpScale: 0.15 }),
    cardPlain: std({ map: T.kraft(false), roughness: 0.9 }),
    tape: std({ color: 0x8a5a2b, roughness: 0.35, transparent: true, opacity: 0.92 }),
    drywall: std({ map: T.drywall(), roughness: 0.95 }),
    drywallEdge: std({ color: 0xbdb7aa, roughness: 0.9 }),
    galv: std({ map: T.galvanized(), roughness: 0.35, metalness: 0.85 }),
    pvc: phys({ color: 0x8d969e, roughness: 0.35, clearcoat: 0.6 }),
    copper: std({ color: 0xc77b4b, roughness: 0.3, metalness: 1 }),
    bag: std({ map: T.bag(), roughness: 0.95, bumpMap: fb, bumpScale: 0.25 }),
    white: phys({ color: 0xe6eaed, roughness: 0.25, metalness: 0.02, clearcoat: 0.9, clearcoatRoughness: 0.15 }),
    panel: std({ color: 0xdfe3e7, roughness: 0.5 }),
    chrome: std({ color: 0xffffff, roughness: 0.08, metalness: 1 }),
    steel: std({ color: 0xaeb5bc, roughness: 0.32, metalness: 0.9, roughnessMap: brushed }),
    gap: std({ color: 0x0b0d0f, roughness: 0.7 }),
    darkSteel: std({ color: 0x3a4046, roughness: 0.35, metalness: 0.8 }),
    rubber: std({ color: 0x15181b, roughness: 0.85 }),
    glass: phys({ color: 0x1d3a44, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55, clearcoat: 1 }),
    drum: std({ map: T.drum(), roughness: 0.4, metalness: 0.8, side: THREE.BackSide }),
    dispW: std({ map: T.display('1:20'), emissive: 0xffffff, emissiveMap: T.display('1:20'), emissiveIntensity: 0.9 }),
    dispF: std({ map: T.display('-18°'), emissive: 0xffffff, emissiveMap: T.display('-18°'), emissiveIntensity: 0.9 })
  };
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

  function sofa() {
    const g = new THREE.Group(), L = 0.14;
    add(g, RB(2.3, 0.3, 0.95, 0.06), M.sofa, 0, L + 0.15, 0);                    // каркас
    add(g, RB(2.32, 0.035, 0.97, 0.016), M.piping, 0, L + 0.3, 0);                // кант
    for (const x of [-0.53, 0.53]) {                                              // подушки сидіння
      const c = add(g, RB(1.04, 0.22, 0.82, 0.11), M.sofa2, x, L + 0.41, 0.06); c.scale.y = 1.05;
      add(g, RB(1.02, 0.012, 0.012, 0.006), M.piping, x, L + 0.415, 0.47);
    }
    add(g, RB(2.1, 0.66, 0.24, 0.1), M.sofa, 0, L + 0.62, -0.36);                 // спинка
    for (const x of [-0.52, 0.52]) { const b = add(g, RB(1.0, 0.54, 0.22, 0.12), M.sofa2, x, L + 0.76, -0.2); b.rotation.x = -0.14; }
    for (const s of [-1, 1]) {                                                    // підлокітники з валиком
      add(g, RB(0.22, 0.52, 0.95, 0.08), M.sofa, s * 1.09, L + 0.28, 0);
      const r = add(g, new THREE.CylinderGeometry(0.14, 0.14, 0.95, CS), M.sofa2, s * 1.09, L + 0.56, 0); r.rotation.x = Math.PI / 2;
    }
    { // каретна стяжка: 6 ґудзиків одним InstancedMesh
      const btn = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 10, 6), M.piping, 6), m4 = new THREE.Matrix4(); let k = 0;
      for (const x of [-0.52, 0.52]) for (const dx of [-0.25, 0, 0.25]) { m4.makeTranslation(x + dx, L + 0.8, -0.085 + 0.0); btn.setMatrixAt(k++, m4); }
      g.add(btn);
    }
    const p1 = add(g, RB(0.44, 0.4, 0.14, 0.09), M.pillowA, -0.68, L + 0.74, -0.04); p1.rotation.set(-0.15, 0.25, 0.2);
    const p2 = add(g, RB(0.4, 0.36, 0.13, 0.09), M.pillowB, 0.72, L + 0.72, -0.03); p2.rotation.set(-0.12, -0.3, -0.16);
    const legG = new THREE.CylinderGeometry(0.035, 0.022, L, 14);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = add(g, legG, M.wood, sx * 1.02, L / 2, sz * 0.38); l.rotation.z = sx * 0.08; }
    return g;
  }
  function cbox(g, w, h, d, x, y, z, ry, print) {
    const b = new THREE.Group();
    add(b, RB(w, h, d, 0.012), print ? M.card : M.cardPlain, 0, h / 2, 0);
    add(b, RB(w + 0.004, 0.004, 0.075, 0.002), M.tape, 0, h + 0.001, 0);
    add(b, RB(0.075, h * 0.3, 0.004, 0.002), M.tape, 0, h * 0.85, d / 2 + 0.001);
    add(b, RB(0.075, h * 0.3, 0.004, 0.002), M.tape, 0, h * 0.85, -d / 2 - 0.001);
    b.position.set(x, y, z); b.rotation.y = ry; g.add(b); return b;
  }
  function boxes() {
    const g = new THREE.Group();
    cbox(g, 0.9, 0.6, 0.62, -0.42, 0, 0.05, 0.05, true);
    cbox(g, 0.7, 0.5, 0.55, 0.48, 0, -0.08, -0.12, false);
    cbox(g, 0.62, 0.46, 0.48, -0.36, 0.6, 0.02, -0.16, false);
    cbox(g, 0.5, 0.36, 0.42, 0.42, 0.5, -0.04, 0.2, true);
    cbox(g, 0.42, 0.3, 0.36, -0.3, 1.06, 0.0, 0.3, true);
    return g;
  }
  function cProfile(len) {                                                        // С-профіль для гіпсокартону
    const s = new THREE.Shape(); const w = 0.12, h = 0.06, t = 0.008;
    s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(w - 0.02, h); s.lineTo(w - 0.02, h - t); s.lineTo(w - t, h - t);
    s.lineTo(w - t, t); s.lineTo(t, t); s.lineTo(t, h - t); s.lineTo(0.02, h - t); s.lineTo(0.02, h); s.lineTo(0, h); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); geo.translate(-w / 2, 0, -len / 2); return geo;
  }
  function materials() {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      add(g, RB(2.4, 0.04, 1.0, 0.008), M.drywall, (i % 2) * 0.02, 0.025 + i * 0.045, (i % 2) * 0.015);
      add(g, RB(2.402, 0.012, 1.002, 0.004), M.drywallEdge, (i % 2) * 0.02, 0.006 + i * 0.045, (i % 2) * 0.015);
    }
    const prof = cProfile(2.6);
    for (let i = 0; i < 3; i++) { const m = add(g, prof, M.galv, -0.05 + i * 0.14, 0.235, 0.28); m.rotation.y = Math.PI / 2; m.rotation.z = 0; m.position.x = 0.05; m.position.z = 0.18 + i * 0.13; }
    const pipe = new THREE.CylinderGeometry(0.045, 0.045, 2.5, CS, 1, false);
    [[-0.32, M.pvc], [-0.22, M.pvc], [-0.27, M.copper]].forEach(([z, mat], i) => { const m = add(g, pipe, mat, 0, 0.27 + (i === 2 ? 0.085 : 0), z); m.rotation.z = Math.PI / 2; });
    const bagG = RB(0.62, 0.17, 0.42, 0.08);
    const b1 = add(g, bagG, M.bag, 0.72, 0.34, 0.18); b1.rotation.y = 0.2; b1.scale.y = 1.1;
    const b2 = add(g, bagG, M.bag, 0.66, 0.52, 0.14); b2.rotation.y = -0.15;
    return g;
  }
  function washer() {
    const g = new THREE.Group();
    add(g, RB(0.62, 0.86, 0.6, 0.04), M.white, 0, 0.45, 0);
    add(g, RB(0.6, 0.15, 0.02, 0.008), M.panel, 0, 0.78, 0.301);                  // панель керування
    add(g, RB(0.18, 0.08, 0.012, 0.004), M.white, -0.17, 0.78, 0.31);             // лоток для порошку
    add(g, RB(0.13, 0.05, 0.006, 0.003), M.dispW, 0.05, 0.78, 0.313);             // дисплей
    const k = add(g, new THREE.CylinderGeometry(0.045, 0.048, 0.035, 28), M.chrome, 0.21, 0.78, 0.318); k.rotation.x = Math.PI / 2;
    const k2 = add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.04, 28), M.darkSteel, 0.21, 0.78, 0.33); k2.rotation.x = Math.PI / 2;
    add(g, new THREE.TorusGeometry(0.205, 0.034, 16, CS * 2), M.chrome, 0, 0.4, 0.305);
    add(g, new THREE.TorusGeometry(0.16, 0.018, 12, CS * 2), M.rubber, 0, 0.4, 0.3);
    add(g, new THREE.CircleGeometry(0.17, CS), M.glass, 0, 0.4, 0.315);
    const dr = add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.25, CS, 1, true), M.drum, 0, 0.4, 0.17); dr.rotation.x = Math.PI / 2;
    add(g, RB(0.5, 0.06, 0.012, 0.004), M.panel, 0, 0.06, 0.302);                 // сервісний люк
    add(g, RB(0.6, 0.006, 0.006, 0.002), M.gap, 0, 0.703, 0.301);                 // шов панелі
    add(g, RB(0.62, 0.006, 0.6, 0.002), M.gap, 0, 0.84, 0);                       // шов кришки
    add(g, RB(0.035, 0.09, 0.03, 0.01), M.darkSteel, 0.215, 0.4, 0.33);          // ручка люка
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), M.rubber, sx * 0.25, 0.015, sz * 0.24);
    return g;
  }
  function fridge() {
    const g = new THREE.Group();
    add(g, RB(0.72, 1.84, 0.62, 0.04), M.steel, 0, 0.96, -0.03);                  // корпус
    add(g, RB(0.72, 1.12, 0.06, 0.03), M.steel, 0, 0.62, 0.3);                    // нижні двері
    add(g, RB(0.72, 0.68, 0.06, 0.03), M.steel, 0, 1.53, 0.3);                    // верхні двері
    add(g, RB(0.7, 0.012, 0.03, 0.004), M.rubber, 0, 1.185, 0.31);                // щілина
    add(g, RB(0.728, 1.8, 0.012, 0.004), M.gap, 0, 0.96, 0.266);                  // темний ущільнювач між корпусом і дверима
    for (const [y, h] of [[0.75, 0.6], [1.48, 0.36]]) {                           // ручки
      add(g, new THREE.CylinderGeometry(0.014, 0.014, h, 16), M.chrome, 0.28, y, 0.385);
      for (const dy of [-h / 2 + 0.03, h / 2 - 0.03]) add(g, RB(0.02, 0.02, 0.05, 0.006), M.chrome, 0.28, y + dy, 0.355);
    }
    add(g, RB(0.12, 0.05, 0.01, 0.004), M.dispF, -0.18, 1.62, 0.335);              // дисплей
    add(g, RB(0.6, 0.05, 0.01, 0.004), M.darkSteel, 0, 0.06, 0.29);               // решітка
    for (const sx of [-1, 1]) add(g, new THREE.CylinderGeometry(0.025, 0.025, 0.04, 12), M.rubber, sx * 0.3, 0.02, 0.22);
    return g;
  }
  const builders = { sofa, boxes, materials, washer, fridge };

  /* stage */
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.7, 0.14, 96), std({ color: 0x1b1f24, roughness: 0.28, metalness: 0.7 }));
  podium.position.y = -0.07; scene.add(podium);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x46d19a, transparent: true, opacity: 0.8 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.012, 8, 192), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.005; scene.add(ring);
  const radialTex = T.radial;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(70,209,154,.22)'], [0.35, 'rgba(70,209,154,.06)'], [1, 'rgba(70,209,154,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -0.14; scene.add(glow);
  const shadowTex = T.softShadow([[0.5, 0.5, 0.62, 0.62, 0.85, 14], [0.5, 0.5, 0.7, 0.7, 0.45, 60]], 256, 256);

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
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.002; sh.scale.set(size.x * s * 1.45, size.z * s * 1.45, 1);
    inner.add(sh); sh.position.set(c.x, 0.002, c.z); sh.scale.set(size.x * 1.45, size.z * 1.45, 1);
    pivot.userData = { base: -0.45, h: size.y * s };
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
    const zFitW = (a < 0.8 ? 1.38 : 1.75) / (tanH * a), zFitH = 1.75 / tanH;
    const z = Math.max(zFitW, zFitH * 0.95, a < 0.8 ? 5.4 : 6.2);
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
      o.rotation.y = o.userData.base + drag + Math.sin(t * 0.4) * 0.35 + d * 0.9 + mx * 0.25;
      o.rotation.x = my * 0.06 * Math.max(0, 1 - ad);
      o.scale.setScalar(1 - Math.min(1, ad) * 0.18);
    });
    ringMat.opacity = 0.6 + Math.sin(t * 2) * 0.25;
    const moving = Math.abs(target - p) > 0.0005 || Math.abs(dragV) > 0.0005 || !!down || (!reduced && !lowEnd);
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
  renderer.debug.checkShaderErrors = false;
  (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).catch(() => {});
  checkVis();
}
