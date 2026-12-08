// Кузов 4,2 × 1,9 м: при прокручуванні кузов «збирається» і завантажується.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as T from './tex.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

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
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (!renderer) {
  canvas.hidden = true;
  document.getElementById('kfallback').hidden = false;
  const onS = () => showStep(stepOf(progress()));
  addEventListener('scroll', onS, { passive: true }); onS();
} else init();

function init() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  const key = new THREE.DirectionalLight(0xfff1de, 2.3); key.position.set(4, 7, 5); scene.add(key);
  const back = new THREE.PointLight(0x9fd8ff, 22, 16, 2); back.position.set(-3, 3.5, -3); scene.add(back);
  const fillG = new THREE.PointLight(0x46d19a, 9, 10, 2); fillG.position.set(3.2, 0.6, 3.4); scene.add(fillG);
  const rimE = new THREE.DirectionalLight(0x46d19a, 0.9); rimE.position.set(-6, 2.5, -4); scene.add(rimE);
  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x2a2118, 0.5));

  const L = 4.2, H = 1.9, W = 1.8; // ширина лише для пропорцій, на сайті не вказується
  const SEG = lowEnd ? 3 : 4;
  const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, SEG, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d); // тонкі деталі: 12 трикутників замість ~600–970
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    floor: std({ map: T.plywood(), roughness: 0.75 }),
    wall: new THREE.MeshStandardMaterial({ color: 0xe8f0f5, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }),
    steel: std({ color: 0xc9ced4, roughness: 0.28, metalness: 0.85 }),
    copper: std({ color: 0xc77b4b, roughness: 0.3, metalness: 1 }),
    metal: std({ map: T.galvanized(), roughness: 0.35, metalness: 0.85 }),
    fridge: std({ color: 0xd3d8dd, roughness: 0.3, metalness: 0.85, roughnessMap: T.brushed() }),
    dark: std({ color: 0x15181c, roughness: 0.5 }),
    card: std({ map: T.kraft(true), roughness: 0.9 }),
    card2: std({ map: T.kraft(false), roughness: 0.9 }),
    tape: std({ color: 0x8a5a2b, roughness: 0.35 }),
    strap: std({ color: 0x2aa874, roughness: 0.6 }),
    buckle: std({ color: 0xffffff, roughness: 0.15, metalness: 1 }),
    pallet: std({ map: T.wood(), roughness: 0.7 }),
    paint: lowEnd ? std({ color: 0xe4e8ec, roughness: 0.25, metalness: 0.1 }) : new THREE.MeshPhysicalMaterial({ color: 0xe4e8ec, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.12 }),
    glass: std({ color: 0x0d1a22, roughness: 0.05, metalness: 0.6 }),
    plastic: std({ color: 0x1a1d21, roughness: 0.6 }),
    lamp: std({ color: 0xffffff, emissive: 0xeaf6ff, emissiveIntensity: 1.2, roughness: 0.2 }),
    tyre: std({ color: 0x141618, roughness: 0.9, bumpMap: T.tread(), bumpScale: 1.2 }),
    rim: std({ color: 0xbfc5cc, roughness: 0.25, metalness: 1 }),
    archIn: std({ color: 0x0c0e10, roughness: 0.9, side: THREE.BackSide }),
    arch: std({ color: 0x0c0e10, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }),
    tail: std({ color: 0x5a0d0d, emissive: 0xff2a1f, emissiveIntensity: 0.9, roughness: 0.3 }),
    seam: std({ color: 0x2a2e33, roughness: 0.6 })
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
  // запечена контактна тінь фургона + колеса (1 draw call, 512×256 canvas)
  const vanShadow = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({
    map: T.softShadow([[0.5, 0.5, 0.78, 0.5, 0.55, 40], [0.5, 0.5, 0.82, 0.6, 0.35, 70],
      [(-2.72 + 0.56 + 3.2) / 6.4, 0.5 - 0.8 / 3.2, 0.05, 0.08, 0.9, 10], [(-2.72 + 0.56 + 3.2) / 6.4, 0.5 + 0.8 / 3.2, 0.05, 0.08, 0.9, 10],
      [(1.3 + 0.56 + 3.2) / 6.4, 0.5 - 0.8 / 3.2, 0.05, 0.08, 0.9, 10], [(1.3 + 0.56 + 3.2) / 6.4, 0.5 + 0.8 / 3.2, 0.05, 0.08, 0.9, 10]]),
    transparent: true, depthWrite: false, opacity: 0 }));
  vanShadow.rotation.x = -Math.PI / 2; vanShadow.position.set(-0.56, 0.001, 0); root.add(vanShadow);
  const grid = new THREE.GridHelper(16, 32, 0x2c2c2e, 0x1c1c1e); grid.position.y = -0.004;
  grid.material.transparent = true; grid.material.opacity = 0.55; root.add(grid);

  // кузов
  const body = new THREE.Group(); body.position.y = 0.55; root.add(body);
  const floor = new THREE.Mesh(RB(L, 0.08, W, 0.02), M.floor); floor.position.y = -0.04; body.add(floor);
  const walls = new THREE.Group(); body.add(walls);
  const pl = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.wall); m.position.set(x, y, z); m.rotation.y = ry; walls.add(m); };
  pl(L, H, 0, H / 2, -W / 2, 0); pl(W, H, -L / 2, H / 2, 0, Math.PI / 2);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(L, W), M.wall); roof.rotation.x = Math.PI / 2; roof.position.y = H; walls.add(roof);
  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, W));
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat); edges.position.y = H / 2; body.add(edges);
  const EDGE_V = edgeGeo.attributes.position.count;

  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  // фургон: кабіна, пороги, колеса (з'являються разом із кузовом)
  const shell = new THREE.Group(); body.add(shell);
  {
    const sh = new THREE.Shape();
    sh.moveTo(-2.1, -0.23); sh.lineTo(-2.37, -0.23); sh.absarc(-2.72, -0.275, 0.35, -0.05, Math.PI + 0.05, false); sh.lineTo(-3.05, -0.23); sh.quadraticCurveTo(-3.22, -0.23, -3.22, -0.06);
    sh.lineTo(-3.22, 0.42); sh.quadraticCurveTo(-3.2, 0.74, -2.9, 0.82); sh.quadraticCurveTo(-2.74, 0.85, -2.68, 0.94);
    sh.lineTo(-2.32, 1.72); sh.quadraticCurveTo(-2.24, 1.9, -2.1, 1.92); sh.closePath();
    const cabGeo = new THREE.ExtrudeGeometry(sh, { depth: W, curveSegments: lowEnd ? 5 : 8, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: lowEnd ? 2 : 4 });
    cabGeo.translate(0, 0, -W / 2);
    const cabSmooth = toCreasedNormals(cabGeo, Math.PI / 5); // плавні вигини без «смуг», гострі ребра лишаються
    shell.add(new THREE.Mesh(cabSmooth, M.paint));
    const liner = new THREE.CylinderGeometry(0.35, 0.35, W + 0.1, 20, 1, true, -Math.PI / 2, Math.PI); liner.rotateX(Math.PI / 2);
    add(shell, liner, M.archIn, -2.72, -0.275, 0);  // підкрилок у вирізі кабіни
    const ws = new THREE.PlaneGeometry(W - 0.24, 0.88); ws.rotateY(-Math.PI / 2); ws.rotateZ(-0.435); ws.translate(-2.52 - 0.907 * 0.04, 1.29 + 0.42 * 0.04, 0);
    shell.add(new THREE.Mesh(ws, M.glass));
    const sw = new THREE.Shape(); [[-2.25, 0.98], [-2.66, 0.98], [-2.37, 1.6], [-2.25, 1.7]].forEach(([x, y], i) => (i ? sw.lineTo(x, y) : sw.moveTo(x, y)));
    const swGeo = new THREE.ShapeGeometry(sw);
    const glassD = M.glass.clone(); glassD.side = THREE.DoubleSide;
    for (const s of [-1, 1]) { const m = new THREE.Mesh(swGeo, glassD); m.position.z = s * (W / 2 + 0.035); shell.add(m); }
    for (const s of [-1, 1]) {
      add(shell, RB(0.05, 0.14, 0.3, 0.03), M.lamp, -3.245, 0.36, s * 0.6);
      add(shell, RB(0.1, 0.16, 0.05, 0.02), M.plastic, -2.66, 1.02, s * (W / 2 + 0.12));
      add(shell, RB(0.03, 0.025, 0.12, 0.008), M.plastic, -2.6, 1.0, s * (W / 2 + 0.06));          // кронштейн дзеркала
      add(shell, BX(0.012, 1.05, 0.006), M.seam, -2.17, 0.42, s * (W / 2 + 0.062));         // шов дверей
      add(shell, BX(0.012, 0.78, 0.006), M.seam, -2.6, 0.54, s * (W / 2 + 0.062));
      add(shell, RB(0.09, 0.022, 0.02, 0.008), M.plastic, -2.3, 0.66, s * (W / 2 + 0.07));         // ручка
      add(shell, RB(0.025, 0.12, 0.1, 0.01), M.tail, L / 2 + 0.006, -0.12, s * 0.74);               // задні ліхтарі
      add(shell, RB(0.02, 0.03, 0.05, 0.008), M.lamp, -2.0, -0.12, s * (W / 2 + 0.008));            // габарит
    }
    add(shell, RB(0.04, 0.26, 0.86, 0.02), M.plastic, -3.24, 0.2, 0);
    add(shell, RB(0.14, 0.17, W + 0.06, 0.05), M.plastic, -3.19, -0.14, 0);
    add(shell, RB(L, 0.2, W, 0.03), M.paint, 0, -0.13, 0);
    add(shell, RB(L + 0.02, 0.05, W + 0.02, 0.02), M.plastic, 0, -0.235, 0);
    const tyre = new THREE.CylinderGeometry(0.275, 0.275, 0.22, 32); tyre.rotateX(Math.PI / 2);
    const rimG = new THREE.CylinderGeometry(0.175, 0.16, 0.225, 24); rimG.rotateX(Math.PI / 2);
    const hubG = new THREE.CylinderGeometry(0.07, 0.08, 0.24, 16); hubG.rotateX(Math.PI / 2);
    const wellG = new THREE.CircleGeometry(0.33, 24, 0, Math.PI);
    const archG = new THREE.TorusGeometry(0.33, 0.03, 6, 24, Math.PI);
    for (const x of [-2.72, 1.3]) for (const s of [-1, 1]) {
      add(shell, tyre, M.tyre, x, -0.275, s * (W / 2 - 0.1));
      add(shell, rimG, M.rim, x, -0.275, s * (W / 2 - 0.1));
      add(shell, hubG, M.plastic, x, -0.275, s * (W / 2 - 0.1));
      if (x < 0) continue; const zz = W / 2 + 0.011;           // кабіна має bevel 0.03
      const wl = add(shell, wellG, M.arch, x, -0.275, s * zz); if (s < 0) wl.rotation.y = Math.PI;
      add(shell, archG, M.plastic, x, -0.275, s * (zz + 0.004));
    }
  }

  // статичну оболонку зливаємо: 1 draw call на матеріал
  function mergeByMaterial(g) {
    g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), buckets = new Map();
    g.traverse((o) => { if (!o.isMesh) return; const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      (buckets.get(o.material) || buckets.set(o.material, []).get(o.material)).push(geo); });
    g.clear(); buckets.forEach((list, mat) => g.add(new THREE.Mesh(mergeGeometries(list), mat)));
  }
  mergeByMaterial(shell);

  // розмірні лінії з підписами
  function label(text) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const x = c.getContext('2d');
    const draw = () => {
      x.clearRect(0, 0, 512, 160);
      x.font = '700 92px Geologica, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const w = x.measureText(text).width + 70, h = 124, x0 = 256 - w / 2, y0 = 18, r = 62;
      x.fillStyle = 'rgba(9,11,10,.82)'; x.beginPath(); x.roundRect(x0, y0, w, h, r); x.fill();
      x.strokeStyle = 'rgba(70,209,154,.55)'; x.lineWidth = 3; x.stroke();
      x.fillStyle = '#7fe2b8'; x.fillText(text, 256, 84);
    };
    draw();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }));
    s.userData.redraw = () => { draw(); t.needsUpdate = true; };
    const k = small ? 0.8 : 1; s.scale.set(1.2 * k, 0.375 * k, 1); s.renderOrder = 5; return s;
  }
  function dimLine(a, b, tick) {
    const g = new THREE.Group();
    const pts = [a, b, a.clone().add(tick), a.clone().sub(tick), b.clone().add(tick), b.clone().sub(tick)];
    const geo = new THREE.BufferGeometry().setFromPoints([pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]]);
    const m = new THREE.LineBasicMaterial({ color: 0x46d19a, transparent: true, opacity: 0, toneMapped: false });
    g.add(new THREE.LineSegments(geo, m)); g.userData.mat = m; return g;
  }
  const lenDim = dimLine(new THREE.Vector3(-L / 2, 0, W / 2 + 0.45), new THREE.Vector3(L / 2, 0, W / 2 + 0.45), new THREE.Vector3(0, 0, 0.12));
  const lenLbl = label('4,2 м'); lenLbl.position.set(0, 0.28, W / 2 + 0.45); lenDim.add(lenLbl); body.add(lenDim);
  const hDim = dimLine(new THREE.Vector3(L / 2 + 0.4, 0, W / 2), new THREE.Vector3(L / 2 + 0.4, H, W / 2), new THREE.Vector3(0.12, 0, 0));
  const hLbl = label('1,9 м'); hLbl.position.set(L / 2 + 0.4, H + 0.32, W / 2); hDim.add(hLbl); body.add(hDim);

  // вантаж
  const longs = new THREE.Group(); body.add(longs);
  const pipe = new THREE.CylinderGeometry(0.035, 0.035, 4.0, lowEnd ? 10 : 18, 1, true);
  [[0.035, -0.85], [0.035, -0.77], [0.035, -0.69], [0.105, -0.81], [0.105, -0.73]].forEach(([y, z], i) => { const m = add(longs, pipe, i % 2 ? M.copper : M.steel, 0, y + 0.04, z); m.rotation.z = Math.PI / 2; });
  for (let i = 0; i < 3; i++) add(longs, RB(4.0, 0.05, 0.1, 0.01), M.metal, 0, 0.215 + i * 0.05, -0.78);

  const fridge = new THREE.Group(); body.add(fridge);
  add(fridge, RB(0.68, 1.78, 0.64, 0.045), M.fridge, 0, 0.89, 0);
  add(fridge, RB(0.66, 0.012, 0.01, 0.004), M.dark, 0, 1.18, 0.322);
  add(fridge, new THREE.CylinderGeometry(0.014, 0.014, 0.6, 14), M.buckle, 0.27, 0.8, 0.36);
  add(fridge, new THREE.CylinderGeometry(0.014, 0.014, 0.34, 14), M.buckle, 0.27, 1.45, 0.36);
  const FRIDGE_AT = new THREE.Vector3(-L / 2 + 0.48, 0, -0.26);

  const boxes = [];
  const slots = [
    [-0.75, 0, 0.35, 0.8, 0.6, 0.6], [0.15, 0, 0.35, 0.8, 0.6, 0.6], [1.05, 0, 0.35, 0.8, 0.6, 0.6],
    [-0.75, 0, -0.35, 0.8, 0.55, 0.6], [0.15, 0, -0.35, 0.8, 0.55, 0.6], [1.05, 0, -0.35, 0.8, 0.55, 0.6],
    [-0.75, 0.6, 0.35, 0.7, 0.5, 0.56], [0.15, 0.6, 0.35, 0.7, 0.45, 0.56], [-0.75, 0.55, -0.35, 0.7, 0.5, 0.56]
  ];
  const PAL_TOP = 0.14, PZ = 0.08;
  slots.forEach(([x, y, z, w, h, d], i) => {
    const b = new THREE.Group();
    add(b, RB(w, h, d, 0.015), i % 3 ? M.card2 : M.card, 0, h / 2, 0);
    add(b, BX(w + 0.004, 0.006, 0.07), M.tape, 0, h + 0.002, 0);
    b.userData.to = new THREE.Vector3(x, y + PAL_TOP, z + PZ);
    b.userData.ry = (i % 3 - 1) * 0.04;
    body.add(b); boxes.push(b);
  });
  const straps = new THREE.Group(); body.add(straps);
  // ремінь лягає на верх кожного стовпчика коробок
  const strapParts = [];
  [-0.75, 0.15, 1.05].forEach((x) => for_rows(x));
  function for_rows(x) {
    for (const z of [0.35, -0.35]) {
      let top = 0, d = 0;
      slots.forEach(([sx, sy, sz, , sh, sd]) => { if (Math.abs(sx - x) < 0.01 && Math.abs(sz - z) < 0.01 && sy + sh > top) { top = sy + sh; d = sd; } });
      const zc = z + PZ, yTop = PAL_TOP + top;
      const topS = add(straps, BX(0.06, 0.01, d + 0.02), M.strap, x, yTop + 0.005, zc);
      strapParts.push([topS, 'z']);
      for (const side of [-1, 1]) {                       // стрічка вниз по боках до піддону
        const g = BX(0.06, yTop - PAL_TOP, 0.01); g.translate(0, -(yTop - PAL_TOP) / 2, 0);
        const v = add(straps, g, M.strap, x, yTop, zc + side * (d / 2 + 0.006)); strapParts.push([v, 'y']);
      }
      if (z > 0) add(straps, RB(0.08, 0.05, 0.02, 0.006), M.buckle, x, yTop - 0.18, zc + d / 2 + 0.014);
    }
  }
  // піддон під коробками
  // піддон: 3 бруски + 9 дощок одним InstancedMesh (1 draw call)
  const pallet = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.pallet, 12);
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(); let k = 0;
    for (const z of [-0.62, 0, 0.62]) pallet.setMatrixAt(k++, m4.compose(v.set(0, 0.055, z), q, sc.set(2.7, 0.11, 0.14)));
    for (let i = 0; i < 9; i++) pallet.setMatrixAt(k++, m4.compose(v.set(-1.25 + i * 0.3125, 0.125, 0), q, sc.set(0.2, 0.03, 1.4))); }
  pallet.position.z = PZ; body.add(pallet);

  /* ---------- sizing ---------- */
  let R = 9, needRender = true;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    R = small ? Math.min(19, Math.max(8.6, 3.25 / (tanH * camera.aspect))) : Math.min(23, Math.max(9.2, 4.5 / (tanH * camera.aspect)));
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
    shell.scale.set(1, Math.max(0.001, e), 1); vanShadow.material.opacity = e;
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
    strapParts.forEach(([m, ax]) => m.scale[ax] = Math.max(0.001, sk)); straps.visible = sk > 0.001;
    // камера облітає кузов
    const ang = (small ? 0.5 + p * 0.5 : -0.75 + p * 1.55) + mx * 0.12 + (reduced ? 0 : Math.sin(t * 0.25) * 0.03);
    const el = 0.36 - p * 0.1 + my * 0.05;
    const r = R * (1 - 0.06 * Math.sin(p * Math.PI));
    camera.position.set(Math.sin(ang) * r * Math.cos(el), 0.9 + Math.sin(el) * r, Math.cos(ang) * r * Math.cos(el));
    camera.lookAt(small ? -0.6 : -0.45, small ? 1.1 : 1.35, 0);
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
  renderer.debug.checkShaderErrors = false;
  (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).catch(() => {});
  checkVis();
}
