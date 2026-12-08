const VCD = window.VCD;
const data = VCD.data();
const el = document.getElementById('map');
const small = matchMedia('(max-width: 760px)').matches;
const reduced = VCD.reduced;
const MLV = '4.7.1';

function load(tag, attrs) {
  return new Promise((res, rej) => {
    const n = document.createElement(tag); Object.assign(n, attrs);
    n.onload = res; n.onerror = rej; document.head.appendChild(n);
  });
}
function fmt(n) { return n.toLocaleString('uk-UA') + ' грн'; }
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fail() {
  el.innerHTML = '<p class="map-load">Карта недоступна на цьому пристрої. Ціни для всіх пунктів — у списку поруч.</p>';
}

function supportsGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

async function boot() {
  if (!supportsGL()) return fail();
  try {
    await Promise.all([
      load('link', { rel: 'stylesheet', href: '/vendor/maplibre/maplibre-gl.css' }),
      load('script', { src: '/vendor/maplibre/maplibre-gl.js' })
    ]);
  } catch (e) { return fail(); }
  const ml = window.maplibregl;
  const base = data.base;
  const pts = data.places.filter((p) => typeof p.lat === 'number');

  const map = new ml.Map({
    container: el,
    style: 'https://tiles.openfreemap.org/styles/dark',
    center: [base.lng, base.lat - 0.02],
    zoom: small ? 8.6 : 9.2,
    pitch: small ? 35 : 50,
    bearing: -14,
    minZoom: 5, maxZoom: 16,
    maxBounds: [[21, 43.5], [41.5, 53]],
    cooperativeGestures: true,
    attributionControl: { compact: true },
    pixelRatio: Math.min(devicePixelRatio || 1, small ? 2 : 2),
    fadeDuration: 150,
    locale: {
      'CooperativeGesturesHandler.WindowsHelpText': 'Щоб масштабувати карту, тримайте Ctrl і прокручуйте',
      'CooperativeGesturesHandler.MacHelpText': 'Щоб масштабувати карту, тримайте ⌘ і прокручуйте',
      'CooperativeGesturesHandler.MobileHelpText': 'Переміщуйте карту двома пальцями',
      'NavigationControl.ZoomIn': 'Наблизити',
      'NavigationControl.ZoomOut': 'Віддалити',
      'NavigationControl.ResetBearing': 'Скинути поворот',
      'FullscreenControl.Enter': 'На весь екран',
      'FullscreenControl.Exit': 'Вийти з повноекранного режиму',
      'AttributionControl.ToggleAttribution': 'Показати джерела'
    }
  });
  map.addControl(new ml.NavigationControl({ visualizePitch: true }), 'top-right');
  map.addControl(new ml.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, showAccuracyCircle: false }), 'top-right');

  // відкрити карту на весь екран (і на телефоні)
  const wrap = el.closest('.map-wrap');
  const openBtn = document.createElement('button');
  openBtn.type = 'button'; openBtn.className = 'btn btn-accent map-open'; openBtn.textContent = 'Відкрити карту';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button'; closeBtn.className = 'map-close'; closeBtn.setAttribute('aria-label', 'Закрити карту'); closeBtn.textContent = '×';
  el.append(openBtn); wrap.append(closeBtn);
  function setFull(on) {
    wrap.classList.toggle('full', on);
    document.documentElement.style.overflow = on ? 'hidden' : '';
    on ? map.cooperativeGestures.disable() : map.cooperativeGestures.enable();
    setTimeout(() => map.resize(), 30);
    (on ? closeBtn : openBtn).focus({ preventScroll: true });
  }
  openBtn.addEventListener('click', () => setFull(true));
  closeBtn.addEventListener('click', () => setFull(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && wrap.classList.contains('full')) setFull(false); });
  map.on('error', (e) => { if (e && e.error && /style/i.test(String(e.error.message))) fail(); });

  // gentle arcs from the base to every point
  function arc(a, b) {
    const [x1, y1] = a, [x2, y2] = b, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = x2 - x1, dy = y2 - y1, k = 0.18;
    const cx = mx - dy * k, cy = my + dx * k, out = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, u = 1 - t;
      out.push([u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2]);
    }
    return out;
  }
  const routes = {
    type: 'FeatureCollection',
    features: pts.filter((p) => p.name !== base.name).map((p) => ({
      type: 'Feature', properties: { name: p.name },
      geometry: { type: 'LineString', coordinates: arc([base.lng, base.lat], [p.lng, p.lat]) }
    }))
  };

  const loader = el.querySelector('.map-load');
  let loaded = false;
  const slow = setTimeout(() => {
    if (!loaded && loader) loader.textContent = 'Карта завантажується повільно. Ціни для всіх пунктів — у списку поруч.';
  }, 15000);
  map.on('load', () => {
    loaded = true; clearTimeout(slow);
    if (loader) loader.remove();
    // власний стиль поверх темної підкладки
    const paint = (id, prop, val) => { try { map.setPaintProperty(id, prop, val); } catch (e) { /* skip */ } };
    map.getStyle().layers.forEach((l) => {
      const id = l.id;
      if (l.type === 'background') paint(id, 'background-color', '#0b0e12');
      else if (l.type === 'fill' && /water/.test(id)) paint(id, 'fill-color', '#0b2230');
      else if (l.type === 'fill' && /park|wood|grass|forest|landcover|green/.test(id)) paint(id, 'fill-color', '#0f2119');
      else if (l.type === 'fill' && /building/.test(id)) paint(id, 'fill-color', '#191e24');
      else if (l.type === 'fill' && /landuse|residential/.test(id)) paint(id, 'fill-color', '#12161b');
      else if (l.type === 'line' && /motorway|trunk|primary/.test(id)) paint(id, 'line-color', '#3a4652');
      else if (l.type === 'line' && /road|highway|street|secondary|tertiary|minor/.test(id)) paint(id, 'line-color', '#262e37');
      else if (l.type === 'line' && /water|river/.test(id)) paint(id, 'line-color', '#123247');
      else if (l.type === 'line' && /boundary|admin/.test(id)) paint(id, 'line-color', '#4a5a66');
      if (l.type === 'symbol') { paint(id, 'text-color', /place|city|town|village/.test(id) ? '#e8edf2' : '#9aa6b2'); paint(id, 'text-halo-color', '#0b0e12'); }
    });
    // Ukrainian labels where the tiles have them
    map.getStyle().layers.forEach((l) => {
      if (l.type === 'symbol' && l.layout && l.layout['text-field']) {
        try { map.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:uk'], ['get', 'name']]); } catch (e) { /* skip */ }
      }
    });
    map.addSource('routes', { type: 'geojson', data: routes, lineMetrics: true });
    map.addLayer({ id: 'routes-glow', type: 'line', source: 'routes', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#3ce284', 'line-width': 6, 'line-blur': 6, 'line-opacity': 0.1 } });
    map.addLayer({ id: 'routes', type: 'line', source: 'routes', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#8fe9b6', 'line-width': 1.1, 'line-opacity': 0.4, 'line-dasharray': [2, 2] } });
    map.addLayer({ id: 'route-on-glow', type: 'line', source: 'routes', filter: ['==', ['get', 'name'], ''], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#3ce284', 'line-width': 12, 'line-blur': 8, 'line-opacity': 0.4 } });
    map.addLayer({ id: 'route-on', type: 'line', source: 'routes', filter: ['==', ['get', 'name'], ''], layout: { 'line-cap': 'round' },
      paint: { 'line-width': 3.5, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#ffffff', 1, '#3ce284'] } });
    const p = VCD.pending && VCD.pending();
    if (p) select(p);
  });

  const markers = {};
  let popup = null, current = null;
  pts.forEach((p, i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'mk' + (p.name === base.name ? ' home' : '');
    d.style.setProperty('--d', (i * 0.17 % 2.4).toFixed(2) + 's');
    d.setAttribute('aria-label', p.name + ', ' + fmt(p.price));
    d.addEventListener('click', (e) => { e.stopPropagation(); select(p.name); VCD.choosePlace(p.name, true); });
    markers[p.name] = { m: new ml.Marker({ element: d }).setLngLat([p.lng, p.lat]).addTo(map), el: d, p };
  });

  function select(name) {
    const rec = markers[name];
    if (current && markers[current]) markers[current].el.classList.remove('on');
    current = name;
    if (map.getLayer('route-on')) {
      map.setFilter('route-on', ['==', ['get', 'name'], name]);
      map.setFilter('route-on-glow', ['==', ['get', 'name'], name]);
    }
    if (popup) popup.remove();
    if (!rec) { map.flyTo({ center: [base.lng, base.lat], zoom: small ? 9 : 9.6, duration: reduced ? 0 : 1200 }); return; }
    rec.el.classList.add('on');
    const target = [rec.p.lng, rec.p.lat];
    map.flyTo({ center: [(target[0] + base.lng) / 2, (target[1] + base.lat) / 2], zoom: Math.max(9.2, map.getZoom() > 11 ? 11 : 10), pitch: small ? 40 : 55, duration: reduced ? 0 : 1400, essential: true });
    popup = new ml.Popup({ offset: 18, closeButton: true, maxWidth: '260px', focusAfterOpen: false })
      .setLngLat(target)
      .setHTML(`<div class="pop"><span>${esc(rec.p.name)}</span><b>${fmt(rec.p.price)}</b><button type="button" data-go>Розрахувати сюди</button><div class="pop-links"><a class="gm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${base.lat},${base.lng}&destination=${rec.p.lat},${rec.p.lng}&travelmode=driving">Маршрут у Google Maps</a></div></div>`)
      .addTo(map);
    popup.getElement().querySelector('[data-go]').addEventListener('click', () => { VCD.choosePlace(name, true); VCD.goCalc(); });
    popup.getElement().querySelector('.maplibregl-popup-close-button')?.setAttribute('aria-label', 'Закрити');
  }
  window.VCDMap = { select };
}
boot();
