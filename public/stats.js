/* Анонімна статистика відвідувань (VCD Delivery). Без cookie і без Google Analytics: випадковий номер
   пристрою в localStorage, IP не зберігається. Відмітки йдуть в адмінку власника (meowozavrshop → «Статистика → VCD Delivery»).
   ?mz_me=1 — не рахувати цей пристрій (власник), ?mz_me=0 — знову рахувати. */
(function () {
  var EP = 'https://www.meowozavrshop.com/api/ext-hit';
  var ls = null;
  try { ls = window.localStorage; } catch (e) {}
  try {
    var qs = new URLSearchParams(location.search);
    if (qs.get('mz_me') === '1' && ls) ls.setItem('mz_me', '1');
    if (qs.get('mz_me') === '0' && ls) ls.removeItem('mz_me');
    if (ls && ls.getItem('mz_me')) { window.mzTrack = function () {}; return; }
  } catch (e) {}
  if (navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) { window.mzTrack = function () {}; return; }

  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
  function get(k) { try { return ls && ls.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { ls && ls.setItem(k, v); } catch (e) {} }

  var vid = get('mzx_vid') || rid(); set('mzx_vid', vid);
  var sid = get('mzx_sid'), last = Number(get('mzx_at')) || 0, first = false;
  if (!sid || Date.now() - last > 30 * 60000) { sid = rid(); first = true; set('mzx_sid', sid); }

  var started = false, queue = [];
  function post(o) {
    o.vid = vid; o.sid = sid; o.path = o.path || location.pathname; o.w = window.innerWidth;
    set('mzx_at', String(Date.now()));
    var body = JSON.stringify(o);
    try { if (navigator.sendBeacon && navigator.sendBeacon(EP, new Blob([body], { type: 'text/plain' }))) return; } catch (e) {}
    try { fetch(EP, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' }); } catch (e) {}
  }
  function send(o) { if (started) post(o); else queue.push(o); }

  // перегляд рахуємо, лише коли сторінку справді відкрили (видно ~1 с або торкнулись) — не попереднє завантаження
  function start() {
    if (started) return;
    started = true;
    var o = { kind: 'view' };
    if (first) {
      o.first = 1;
      var ref = document.referrer || '';
      try { if (ref && new URL(ref).hostname === location.hostname) ref = ''; } catch (e) {}
      o.ref = ref;
      try { var q = new URLSearchParams(location.search); o.utm = q.get('utm_source') || ''; o.camp = q.get('utm_campaign') || ''; } catch (e) {}
      o.tg = window.TelegramWebviewProxy || /Telegram/i.test(navigator.userAgent) ? 1 : 0;
    }
    post(o);
    queue.splice(0).forEach(post);
  }
  var armT = 0;
  function arm() { if (document.visibilityState === 'visible' && !armT) armT = setTimeout(start, 900); }
  arm();
  document.addEventListener('visibilitychange', arm);
  ['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { addEventListener(ev, start, { once: true, passive: true }); });

  // час на сторінці (лише поки її видно) і до скількох % прокрутили
  var vis = Date.now(), active = 0, depth = 0;
  function measure() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var d = h > 0 ? Math.round(((window.scrollY || 0) / h) * 100) : 100;
    if (d > depth) depth = Math.min(100, d);
  }
  addEventListener('scroll', measure, { passive: true });
  function leave() {
    if (vis) { active += Date.now() - vis; vis = 0; }
    measure();
    if (!started || active < 500) return;
    post({ kind: 'leave', dur: Math.round(active / 1000), depth: depth });
    active = 0;
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') leave(); else vis = Date.now();
  });
  addEventListener('pagehide', leave);

  window.mzTrack = function (kind, label) { send({ kind: kind, label: String(label || '').slice(0, 80) }); };

  // ---- налаштування цього сайту: розділи й кнопки ----
  var SECTIONS = [['#services', 'Услуги и цены'], ['#kuzov', '3D-кузов'], ['#cargo', 'Что перевозим'], ['#geo', 'Карта доставки'], ['#calc', 'Расчёт стоимости'], ['#steps', 'Как работаем'], ['#reviews', 'Отзывы'], ['#request', 'Заявка'], ['#contacts', 'Контакты']];
  var once = {};
  function clickOnce(label) { if (once[label]) return; once[label] = 1; window.mzTrack('click', label); }

  function sections() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        window.mzTrack('section', e.target.getAttribute('data-mz-sec'));
      });
    }, { threshold: 0.25 });
    SECTIONS.forEach(function (s) {
      var el = document.querySelector(s[0]);
      if (el) { el.setAttribute('data-mz-sec', s[1]); io.observe(el); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sections); else sections();

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a,button') : null;
    if (!el) return;
    var href = el.getAttribute('href') || '';
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (el.type === 'submit' && el.closest('form')) return; // заявки рахує app.js після успішної відправки
    if (/^tel:/i.test(href)) return clickOnce('Позвонить');
    if (/^viber:/i.test(href)) return clickOnce('Viber');
    if (/t\.me\//i.test(href)) return clickOnce('Telegram');
    if (href === '#calc') return clickOnce('Кнопка «Рассчитать»');
    if (href === '#request') return clickOnce('Кнопка «Оставить заявку»');
    if (el.closest('#map, #geo') && el.tagName === 'BUTTON') return clickOnce('Карта: выбирал населённый пункт');
    if (el.closest('#kuzov, #cargo') && el.tagName === 'BUTTON') return clickOnce('3D: смотрел вещи в кузове');
    if (/Тариф|тариф/.test(text)) return clickOnce('Тарифы');
  }, true);
  document.addEventListener('pointerdown', function (e) {
    if (e.target && e.target.closest && e.target.closest('#map canvas, #kcanvas, #fcanvas')) clickOnce(e.target.closest('#map') ? 'Карта: двигал карту' : '3D: крутил сцену');
  }, true);
  document.addEventListener('input', function (e) {
    var f = e.target && e.target.closest && e.target.closest('form.form');
    if (f) clickOnce(f.id === 'calc-form' ? 'Начал заполнять расчёт' : 'Начал заполнять заявку');
  }, true);
})();
