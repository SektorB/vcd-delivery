// Процедурні текстури для 3D-сцен: тканина, дерево, картон, метал, папір.
// Малюються на canvas один раз, тож нічого не завантажується з мережі.
import * as THREE from 'three';

const cache = new Map();
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h); return c;
}
function toTex(c, { srgb = true, rx = 1, ry = 1 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}
function grain(x, w, h, amt) {
  const id = x.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(id, 0, 0);
}
function once(key, make) { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); }

/* тканина: дрібне плетіння (рельєф) */
export function fabricBump() {
  return once('fabricBump', () => toTex(canvas(128, 128, (x, w, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { x.fillStyle = y % 4 ? '#9a9a9a' : '#6a6a6a'; x.fillRect(0, y, w, 1); }
    for (let i = 0; i < w; i += 2) { x.fillStyle = i % 4 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)'; x.fillRect(i, 0, 1, h); }
    grain(x, w, h, 40);
  }), { srgb: false, rx: 6, ry: 6 }));
}

/* дерево (дуб) */
export function wood() {
  return once('wood', () => toTex(canvas(256, 256, (x, w, h) => {
    x.fillStyle = '#a2723f'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const y0 = rnd() * h, a = 2 + rnd() * 6, f = 0.01 + rnd() * 0.03;
      x.strokeStyle = `rgba(${60 + rnd() * 40},${35 + rnd() * 20},${15},${0.15 + rnd() * 0.25})`;
      x.lineWidth = 0.6 + rnd() * 1.8; x.beginPath();
      for (let X = 0; X <= w; X += 4) x.lineTo(X, y0 + Math.sin(X * f + i) * a);
      x.stroke();
    }
    grain(x, w, h, 18);
  })));
}

/* фанера на підлозі кузова */
export function plywood() {
  return once('plywood', () => toTex(canvas(256, 256, (x, w, h) => {
    x.fillStyle = '#8a6a45'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      x.strokeStyle = `rgba(40,25,10,${0.08 + rnd() * 0.12})`; x.lineWidth = 1 + rnd() * 2;
      const y0 = rnd() * h; x.beginPath(); x.moveTo(0, y0);
      for (let X = 0; X <= w; X += 8) x.lineTo(X, y0 + Math.sin(X * 0.03 + i) * 3);
      x.stroke();
    }
    // дрібний протиковзкий візерунок
    x.fillStyle = 'rgba(0,0,0,.22)';
    for (let yy = 4; yy < h; yy += 10) for (let xx = (yy / 10) % 2 ? 4 : 9; xx < w; xx += 10) x.fillRect(xx, yy, 3, 1.4);
    grain(x, w, h, 16);
  }), { rx: 3, ry: 1.3 }));
}

/* крафт-картон з друком */
export function kraft(print = false) {
  return once('kraft' + print, () => toTex(canvas(256, 256, (x, w, h) => {
    x.fillStyle = '#b88a58'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${90 + rnd() * 60},${60 + rnd() * 30},30,${rnd() * 0.12})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 6, 1); }
    if (print) {
      x.fillStyle = 'rgba(25,20,15,.78)';
      // стрілки «верх»
      const arrow = (cx, cy) => { x.beginPath(); x.moveTo(cx, cy - 18); x.lineTo(cx + 12, cy - 4); x.lineTo(cx + 5, cy - 4); x.lineTo(cx + 5, cy + 16); x.lineTo(cx - 5, cy + 16); x.lineTo(cx - 5, cy - 4); x.lineTo(cx - 12, cy - 4); x.closePath(); x.fill(); };
      arrow(36, 44); arrow(66, 44);
      x.strokeStyle = 'rgba(25,20,15,.78)'; x.lineWidth = 4; x.strokeRect(18, 14, 66, 62);
      // келих «крихке»
      x.beginPath(); x.moveTo(184, 22); x.lineTo(224, 22); x.quadraticCurveTo(222, 58, 204, 60); x.quadraticCurveTo(186, 58, 184, 22); x.fill();
      x.fillRect(201, 60, 6, 22); x.fillRect(190, 80, 28, 5);
      // наліпка з адресою
      x.fillStyle = '#f1ede4'; x.fillRect(150, 160, 86, 58);
      x.fillStyle = 'rgba(30,30,30,.55)'; for (let k = 0; k < 4; k++) x.fillRect(158, 170 + k * 11, 40 + rnd() * 30, 4);
    }
    grain(x, w, h, 14);
  })));
}

/* шліфований метал: карта шорсткості з горизонтальними рисками */
export function brushed() {
  return once('brushed', () => toTex(canvas(256, 256, (x, w, h) => {
    x.fillStyle = '#5a5a5a'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) { const v = 70 + rnd() * 60; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, y, w, 1); }
    grain(x, w, h, 20);
  }), { srgb: false, rx: 1, ry: 3 }));
}

/* оцинкований профіль */
export function galvanized() {
  return once('galv', () => toTex(canvas(256, 128, (x, w, h) => {
    x.fillStyle = '#b9c0c6'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const r = 6 + rnd() * 22, cx = rnd() * w, cy = rnd() * h;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(255,255,255,${0.12 + rnd() * 0.15})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.3); x.fill();
    }
    grain(x, w, h, 14);
  }), { rx: 4, ry: 1 }));
}

/* гіпсокартон */
export function drywall() {
  return once('drywall', () => toTex(canvas(128, 128, (x, w, h) => {
    x.fillStyle = '#e9e6df'; x.fillRect(0, 0, w, h); grain(x, w, h, 12);
  }), { rx: 2, ry: 1 }));
}

/* мішок цементу з етикеткою */
export function bag() {
  return once('bag', () => toTex(canvas(256, 256, (x, w, h) => {
    x.fillStyle = '#d9cdb5'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1f8f4e'; x.fillRect(0, 70, w, 70);
    x.fillStyle = '#f5f2ea'; x.font = '900 44px Geologica, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('ЦЕМЕНТ', w / 2, 106);
    x.fillStyle = '#2b2b2b'; x.font = '700 30px Geologica, system-ui, sans-serif'; x.fillText('25 кг', w / 2, 180);
    grain(x, w, h, 18);
  })));
}

/* барабан пральної машини: метал із отворами */
export function drum() {
  return once('drum', () => toTex(canvas(128, 128, (x, w, h) => {
    x.fillStyle = '#9aa3ab'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2a2f34';
    for (let yy = 6; yy < h; yy += 12) for (let xx = (yy / 12) % 2 ? 6 : 12; xx < w; xx += 12) { x.beginPath(); x.arc(xx, yy, 2.4, 0, 6.3); x.fill(); }
  }), { rx: 3, ry: 3 }));
}

/* дисплей із зеленими цифрами */
export function display(text) {
  return once('disp' + text, () => toTex(canvas(128, 48, (x, w, h) => {
    x.fillStyle = '#07090a'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#46d19a'; x.font = '700 30px Geologica, system-ui, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = '#46d19a'; x.shadowBlur = 8; x.fillText(text, w / 2, h / 2 + 2);
  })));
}

/* протектор шини (рельєф) */
export function tread() {
  return once('tread', () => toTex(canvas(256, 256, (x, w, h) => {
    x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2a2a2a';
    // ламелі поперек ширини шини (v), 16 блоків по колу (u) на один повтор
    for (let X = 0; X < w; X += 16) { x.fillRect(X + 2, 6, 6, 110); x.fillRect(X + 10, 140, 6, 110); }
    x.fillRect(0, 122, w, 12);
  }), { srgb: false, rx: 10, ry: 1 }));
}

export function radial(stops) {
  const c = canvas(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* рельєф подушки: плетіння + стібок по краю кожної грані RoundedBox (UV 0..1 на грань) */
export function cushionBump() {
  return once('cushion', () => toTex(canvas(512, 512, (x, w, h) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) { x.fillStyle = (y / 3) % 2 ? '#8e8e8e' : '#727272'; x.fillRect(0, y, w, 1.5); }
    for (let i = 0; i < w; i += 3) { x.fillStyle = (i / 3) % 2 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.08)'; x.fillRect(i, 0, 1.5, h); }
    grain(x, w, h, 30);
    // шов: заглиблення + пунктир стібків
    x.strokeStyle = '#3a3a3a'; x.lineWidth = 5; x.strokeRect(14, 14, w - 28, h - 28);
    x.strokeStyle = '#b0b0b0'; x.lineWidth = 3; x.setLineDash([9, 7]); x.strokeRect(24, 24, w - 48, h - 48);
  }), { srgb: false }));
}

/* м'яка контактна тінь: прямокутник(и) розмиті через shadowBlur (працює і в Safari) */
export function softShadow(rects, W = 512, H = 256, blur = 28) {
  const c = canvas(W, H, (x) => {
    x.shadowColor = 'rgba(0,0,0,1)'; x.shadowOffsetX = W * 2;
    for (const [cx, cy, rw, rh, a, b = blur] of rects) {
      x.shadowBlur = b; x.globalAlpha = a; x.fillStyle = '#000';
      x.fillRect(cx * W - rw * W / 2 - W * 2, cy * H - rh * H / 2, rw * W, rh * H);
    }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
