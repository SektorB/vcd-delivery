(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var PHONE = '+380973479290', PHONE_TXT = '+380 97 347 92 90';
  var openedAt = Date.now();
  var data = { places: [], services: [], reviews: [], furniture: [] };
  window.VCD = { choosePlace: null, data: function () { return data; }, reduced: reduced };

  $('#year').textContent = new Date().getFullYear();

  /* ---------- nav & scroll state ---------- */
  var nav = $('.nav'), burger = $('#burger'), menu = $('#menu'), mbar = $('#mbar'), hero = $('#hero');
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = scrollY, vh = innerHeight;
      nav.classList.toggle('solid', y > 30);
      if (mbar) mbar.classList.toggle('show', y > vh * 0.7);
      if (!reduced && y < vh * 1.2) hero.style.setProperty('--hp', Math.min(1, y / vh).toFixed(3));
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
    menu.classList.toggle('open', open);
    nav.classList.toggle('menu-open', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  addEventListener('resize', function () { if (innerWidth > 960) setMenu(false); });

  /* ---------- hero 3D stage ---------- */
  var stage = $('#stage'), s3d = $('#stage3d');
  if (!reduced && finePointer) {
    hero.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height;
      x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
      s3d.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
      s3d.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
      s3d.style.setProperty('--sx', (60 - x * 60).toFixed(1) + '%');
    });
    hero.addEventListener('pointerleave', function () {
      s3d.style.setProperty('--ry', '-6deg'); s3d.style.setProperty('--rx', '0deg'); s3d.style.setProperty('--sx', '120%');
    });
    s3d.style.setProperty('--ry', '-6deg');
  }

  /* ---------- tilt cards & button glow ---------- */
  function bindTilt(el, max) {
    if (reduced || !finePointer) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.classList.add('tilting');
      el.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * max).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * max).toFixed(2) + 'deg) translateZ(6px)';
      el.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', function () { el.classList.remove('tilting'); el.style.transform = ''; });
  }
  $$('.tilt').forEach(function (el) { bindTilt(el, el.classList.contains('feature') || el.classList.contains('ua') ? 5 : 9); });
  if (finePointer) document.addEventListener('pointermove', function (e) {
    var b = e.target.closest && e.target.closest('.btn'); if (!b) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* ---------- headings: words flip up in 3D ---------- */
  $$('.sec-head h2, .about-txt h2, .req h2').forEach(function (h) {
    var words = h.textContent.trim().split(/\s+/);
    h.textContent = '';
    words.forEach(function (w, i) {
      var s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i); s.textContent = w;
      h.appendChild(s); if (i < words.length - 1) h.appendChild(document.createTextNode(' '));
    });
  });

  /* ---------- sections tilt in like cards being laid down ---------- */
  var stacks = $$('.stack');
  if (!reduced && stacks.length) {
    var stBusy = false, maxDeg = innerWidth < 700 ? 6 : 9;
    var stackFrame = function () {
      stBusy = false;
      var vh = innerHeight;
      var tops = stacks.map(function (el) { return el.getBoundingClientRect().top; }); // спершу читаємо, потім пишемо
      stacks.forEach(function (el, i) {
        var top = tops[i];
        var e = Math.min(1, Math.max(0, (top - 80) / (vh - 80))); // 80 — висота шапки
        e = e * e * (3 - 2 * e);
        var k = Math.round(e * 1000) / 1000; if (k < 0.02) k = 0;
        if (k === el._k) return; el._k = k;
        if (k === 0) { el.style.transform = ''; el.style.borderRadius = ''; el.classList.remove('moving'); return; }
        el.classList.add('moving');
        el.style.transform = 'perspective(1600px) rotateX(' + (k * maxDeg).toFixed(2) + 'deg) scale(' + (1 - k * 0.06).toFixed(4) + ')';
        el.style.borderRadius = (k * 44).toFixed(1) + 'px ' + (k * 44).toFixed(1) + 'px 0 0';
      });
    };
    var onStack = function () { if (!stBusy) { stBusy = true; requestAnimationFrame(stackFrame); } };
    addEventListener('scroll', onStack, { passive: true });
    addEventListener('resize', function () { maxDeg = innerWidth < 700 ? 6 : 9; onStack(); });
    onStack();
  }

  /* ---------- departure board (split-flap) ---------- */
  (function () {
    var el = $('#flap'); if (!el) return;
    var words = el.dataset.words.split('|'), N = 11, A = 'АБВГДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ';
    var cells = [];
    for (var i = 0; i < N; i++) { var c = document.createElement('span'); c.className = 'cell'; c.textContent = ' '; el.appendChild(c); cells.push(c); }
    function show(word) {
      var w = (word + '           ').slice(0, N);
      cells.forEach(function (c, i) {
        var target = w[i], steps = reduced ? 0 : 4 + i + Math.floor(Math.random() * 4), k = 0;
        c.classList.remove('on');
        (function tick() {
          if (k < steps && target !== ' ') { c.textContent = A[Math.floor(Math.random() * A.length)]; if (c.animate) c.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-80deg)' }, { transform: 'rotateX(0)' }], { duration: 120 }); k++; setTimeout(tick, 55); }
          else { c.textContent = target; if (target !== ' ') c.classList.add('on'); setTimeout(function () { c.classList.remove('on'); }, 600); }
        })();
      });
    }
    var wi = 0, timer = 0, seen = false;
    function loop() { show(words[wi % words.length]); wi++; timer = setTimeout(loop, 3200); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { if (!timer) loop(); seen = true; }
        else { clearTimeout(timer); timer = 0; }
      }, { threshold: 0.2 }).observe(el);
    } else show(words[0]);
  })();

  /* ---------- counters ---------- */
  (function () {
    var els = $$('[data-count]'); if (!els.length) return;
    function run(el) {
      var to = +el.dataset.count, dec = +(el.dataset.dec || 0), t0 = 0, dur = reduced ? 0 : 1400;
      function f(now) {
        if (!t0) t0 = now; var k = dur ? Math.min(1, (now - t0) / dur) : 1; k = 1 - Math.pow(1 - k, 3);
        el.textContent = (to * k).toFixed(dec).replace('.', ',');
        if (k < 1) requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    }
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }); }, { threshold: 0.6 });
    els.forEach(function (el) { el.textContent = dec0(el); io.observe(el); });
    function dec0(el) { return (0).toFixed(+(el.dataset.dec || 0)).replace('.', ','); }
  })();

  /* ---------- velocity marquee ---------- */
  (function () {
    var rows = $$('.velo-row'); if (!rows.length || reduced) return;
    rows.forEach(function (r) { var sp = r.firstElementChild; for (var i = 0; i < 3; i++) r.appendChild(sp.cloneNode(true)); r._x = 0; });
    var lastY = scrollY, boost = 0, on = false, raf = 0;
    function f() {
      raf = requestAnimationFrame(f);
      var dy = scrollY - lastY; lastY = scrollY;
      boost += (Math.min(40, Math.abs(dy)) - boost) * 0.1;
      rows.forEach(function (r) {
        var w = r._w || (r._w = r.firstElementChild.offsetWidth || 1);
        r._x -= (0.6 + boost * 0.35) * (+r.dataset.dir) * (dy < 0 ? -1 : 1);
        if (r._x <= -w) r._x += w; if (r._x > 0) r._x -= w;
        r.style.transform = 'translate3d(' + r._x.toFixed(1) + 'px,0,0)';
      });
    }
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && !on) { on = true; lastY = scrollY; f(); }
      else if (!en[0].isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
    }).observe($('.velo'));
  })();

  addEventListener('resize', function () { $$('.velo-row').forEach(function (r) { r._w = 0; }); });

  /* ---------- pause the border beam when the form is off-screen ---------- */
  if ('IntersectionObserver' in window) $$('.beam').forEach(function (bm) {
    new IntersectionObserver(function (e) { bm.classList.toggle('inview', e[0].isIntersecting); }).observe(bm);
  });

  /* ---------- warm up 3D modules while the browser is idle ---------- */
  addEventListener('load', function () {
    (window.requestIdleCallback || setTimeout)(function () {
      if (navigator.connection && navigator.connection.saveData) return;
      ['/vendor/three/three.module.min.js', '/kuzov.js', '/cargo.js', '/tex.js'].forEach(function (h) {
        var l = document.createElement('link'); l.rel = 'modulepreload'; l.href = h; document.head.appendChild(l);
      });
    }, { timeout: 4000 });
  });

  /* ---------- steps timeline fill ---------- */
  (function () {
    var st = $('#steps'); if (!st) return;
    var busy = false;
    function f() {
      busy = false;
      var r = st.getBoundingClientRect(), vh = innerHeight;
      var k = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height || 1)));
      st.style.setProperty('--tp', reduced ? 1 : k.toFixed(3));
    }
    addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(f); } }, { passive: true });
    f();
  })();

  /* ---------- magnetic CTA ---------- */
  if (finePointer && !reduced) $$('.magnet').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });

  /* ---------- reveal ---------- */
  function observeReveal(els) {
    if (!('IntersectionObserver' in window) || reduced) { els.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, i = el.parentElement ? [].indexOf.call(el.parentElement.children, el) : 0;
        el.style.transitionDelay = Math.min(i, 5) * 80 + 'ms';
        el.classList.add('in'); io.unobserve(el);
        setTimeout(function () { el.style.transitionDelay = ''; }, 1500);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s).toLowerCase().replace(/[’'`ʼ«»"]/g, '').replace(/ё/g, 'е').replace(/[іїиы]/g, 'и').replace(/[єэ]/g, 'е').replace(/\s+/g, ' ').trim(); }
  function sortKey(n) { return n.replace(/^(м\.|с\.|смт|н\.)\s*/, ''); }
  function fmt(n) { return n.toLocaleString('uk-UA') + ' грн'; }
  function findPlace(v) {
    var k = norm(sortKey(v || ''));
    if (k.length < 3) return null;
    return data.places.filter(function (p) { return norm(sortKey(p.name)) === k || norm(p.name) === norm(v); })[0] || null;
  }
  function goCalc(focusEl) {
    var calc = $('#calc');
    calc.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    if (focusEl) setTimeout(function () { focusEl.classList.add('flash'); setTimeout(function () { focusEl.classList.remove('flash'); }, 1300); }, 600);
  }

  /* ---------- services ---------- */
  var ICONS = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    brick: '<path d="M3 20h18"/><path d="M4 15h7v5H4zM13 15h7v5h-7zM8 10h8v5H8z"/>',
    sofa: '<path d="M4 12V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2z"/><path d="M5 18v2M19 18v2"/>',
    box: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'
  };
  function renderServices() {
    var box = $('#srv');
    box.innerHTML = data.services.map(function (s, i) {
      return '<article class="card reveal tilt" tabindex="0" role="button" aria-expanded="false" aria-controls="more-' + i + '">' +
        '<div class="card-top"><span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[s.icon] || ICONS.box) + '</svg></span><span class="plus" aria-hidden="true"></span></div>' +
        '<h3>' + esc(s.title) + '</h3><p class="short">' + esc(s.short) + '</p>' +
        '<div class="more" id="more-' + i + '"><div><p>' + esc(s.more) + '</p>' +
        '<a class="btn btn-dark" href="#calc" data-service="' + esc(s.cargo) + '">Розрахувати вартість</a></div></div></article>';
    }).join('');
    $$('.card', box).forEach(function (card) {
      function toggle() { card.setAttribute('aria-expanded', card.getAttribute('aria-expanded') !== 'true'); }
      card.addEventListener('click', function (e) { if (!e.target.closest('[data-service]')) toggle(); });
      card.addEventListener('keydown', function (e) {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); toggle(); }
      });
      bindTilt(card, 7);
    });
    observeReveal($$('.card', box));
  }
  // any link with data-service / data-dest prefills the calculator
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-service],[data-dest]'); if (!a) return;
    e.preventDefault();
    if (a.dataset.service) $('#c-type').value = a.dataset.service;
    if (a.dataset.dest) { $('#c-to').value = a.dataset.dest; updateTariff(); }
    goCalc(a.dataset.dest ? $('#c-to') : $('#c-type'));
  });

  /* ---------- prices list (map talks to it) ---------- */
  var sortMode = 'name', selected = null;
  function renderPrices() {
    var q = norm($('#q').value), list = data.places.slice();
    list.sort(sortMode === 'price'
      ? function (a, b) { return a.price - b.price || sortKey(a.name).localeCompare(sortKey(b.name), 'uk'); }
      : function (a, b) { return sortKey(a.name).localeCompare(sortKey(b.name), 'uk'); });
    if (q) list = list.filter(function (p) { return norm(p.name).indexOf(q) > -1; });
    $('#prices').innerHTML = list.map(function (p) {
      return '<li tabindex="0" data-name="' + esc(p.name) + '"' + (p.name === selected ? ' class="on"' : '') + '><span>' + (typeof p.lat === 'number' ? '<i class="pin" aria-hidden="true"></i>' : '') + esc(p.name) + '</span><b>' + fmt(p.price) + '</b></li>';
    }).join('');
    $('#empty').hidden = list.length > 0;
  }
  function choosePlace(name, fromMap) {
    selected = name;
    $('#c-to').value = name; updateTariff();
    $$('#prices li').forEach(function (li) { li.classList.toggle('on', li.dataset.name === name); });
    if (!fromMap && window.VCDMap) window.VCDMap.select(name);
    else if (!fromMap) pendingSelect = name;
  }
  var pendingSelect = null;
  window.VCD.choosePlace = choosePlace;
  window.VCD.pending = function () { var p = pendingSelect; pendingSelect = null; return p; };
  window.VCD.goCalc = function () { goCalc($('#c-to')); };
  function initPrices() {
    renderPrices();
    $('#q').addEventListener('input', renderPrices);
    $$('.sort button').forEach(function (b) {
      b.addEventListener('click', function () {
        sortMode = b.dataset.sort;
        $$('.sort button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        renderPrices();
      });
    });
    var ul = $('#prices');
    ul.addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) choosePlace(li.dataset.name); });
    ul.addEventListener('keydown', function (e) { var li = e.target.closest('li'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choosePlace(li.dataset.name); } });
    $('#places').innerHTML = data.places.map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join('') + '<option value="Інша область України">';
  }

  /* ---------- lazy heavy modules ---------- */
  function lazy(el, margin, fn) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) return fn();
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: margin });
    io.observe(el);
  }
  function loadModule(src) { var s = document.createElement('script'); s.type = 'module'; s.src = src; document.body.appendChild(s); }

  /* ---------- tariff hint ---------- */
  var LOADER_RATE = 150; // грн за поверх, працюють двоє вантажників
  var sw = $('#c-tr-sw'), trIn = $('#c-tr'), trTxt = $('#c-tr-txt'), floorIn = $('#c-floor'), liftIn = $('#c-lift');
  function syncSwitch() {
    trIn.value = sw.checked ? 'З вантажниками' : 'Без вантажників';
    trTxt.textContent = sw.checked ? 'З вантажниками (двоє)' : 'Без вантажників';
    updateTariff();
  }
  sw.addEventListener('change', syncSwitch);
  $$('.st-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = Math.max(0, Math.min(50, (parseInt(floorIn.value, 10) || 0) + (+b.dataset.step)));
      floorIn.value = v || ''; updateTariff();
      if (v && !sw.checked) { sw.checked = true; syncSwitch(); }
    });
  });
  floorIn.addEventListener('input', updateTariff); liftIn.addEventListener('change', updateTariff);
  function loadersHtml() {
    if (!sw.checked) return '';
    var n = parseInt(floorIn.value, 10) || 0, lift = liftIn.value;
    var head = 'Вантажники: ' + LOADER_RATE + ' грн за поверх, працюють двоє';
    if (n < 1) return '<span class="ld">' + head + '<small>Вкажіть поверх, і ми порахуємо орієнтовну суму.</small></span>';
    var note = /Є ліфт|вантажний/.test(lift) ? 'Є ліфт: суму уточнимо телефоном.' : 'Підсумок підтвердимо телефоном.';
    return '<span class="ld">Вантажники, ' + n + ' пов. × ' + LOADER_RATE + ' грн<b>' + fmt(n * LOADER_RATE) + '</b><small>Працюють двоє вантажників. ' + note + '</small></span>';
  }
  function updateTariff() {
    var box = $('#tariff'), from = $('#c-from').value, to = $('#c-to').value;
    var fromHome = /ч[оеё]рномор/i.test(from) || norm(from) === '';
    var p = findPlace(to), html = '';
    if (/інша область|україн/i.test(to)) {
      html = 'Доставка по всій Україні<b class="sm">Вартість розраховується індивідуально</b><small>Вкажіть місто в коментарі, і ми назвемо ціну після уточнення маршруту.</small>';
    } else if (fromHome && p) {
      html = 'Доставка з Чорноморська: ' + esc(p.name) + '<b>' + fmt(p.price) + '</b><small>Ціна за машину за прайсом.</small>';
    }
    var ld = loadersHtml();
    if (ld) html = html ? html + ld : ld.replace('<span class="ld">', '<span>');
    box.innerHTML = html; box.hidden = !html;
  }
  $('#c-to').addEventListener('input', updateTariff);
  $('#c-from').addEventListener('input', updateTariff);

  /* ---------- reviews (only real ones from data.json) ---------- */
  function renderReviews() {
    var list = (data.reviews || []).filter(function (r) { return r && r.text && r.name; });
    if (!list.length) return;
    $('#rev').innerHTML = list.map(function (r) {
      var n = Math.max(0, Math.min(5, r.rating | 0));
      return '<article class="reveal">' + (n ? '<div class="stars" aria-label="Оцінка ' + n + ' з 5">' + '★★★★★'.slice(0, n) + '<span style="opacity:.25">' + '★★★★★'.slice(n) + '</span></div>' : '') +
        '<p>' + esc(r.text) + '</p><footer>' + (r.photo ? '<img src="' + esc(r.photo) + '" alt="" loading="lazy">' : '') + '<span>' + esc(r.name) + '</span></footer></article>';
    }).join('');
    $('#reviews').hidden = false;
    observeReveal($$('#rev article'));
  }

  /* ---------- forms ---------- */
  function cleanPhone(v) { return String(v).replace(/[^\d+]/g, ''); }
  function validPhone(v) { var d = v.replace(/\D/g, ''); return /^(380\d{9}|0\d{9}|\d{10,13})$/.test(d); }
  function setErr(input, msg) {
    var f = input.closest('.f'), old = f && f.querySelector('.err');
    if (old) old.remove();
    input.classList.toggle('bad', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg && f) { var p = document.createElement('p'); p.className = 'err'; p.id = input.id + '-err'; p.textContent = msg; f.appendChild(p); input.setAttribute('aria-describedby', p.id); }
    else input.removeAttribute('aria-describedby');
  }
  function validate(form) {
    var ok = true, first = null;
    $$('.field', form).forEach(function (el) {
      var v = el.value.trim(), msg = '';
      if (el.required && !v) msg = 'Заповніть це поле';
      else if (el.name === 'name' && v.length < 2) msg = 'Вкажіть ім’я';
      else if (el.type === 'tel' && !validPhone(v)) msg = 'Перевірте номер, наприклад +380 97 123 45 67';
      else if (el.type === 'number' && v && (isNaN(+v) || +v < 0 || (el.max && +v > +el.max))) msg = 'Вкажіть число від 0 до ' + el.max;
      setErr(el, msg);
      if (msg) { ok = false; first = first || el; }
    });
    if (first) first.focus();
    return ok;
  }
  $$('form.form').forEach(function (form) {
    $$('.field', form).forEach(function (el) {
      el.addEventListener('input', function () { if (el.classList.contains('bad')) setErr(el, ''); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('.form-msg', form), btn = $('button[type=submit]', form);
      msg.className = 'form-msg'; msg.textContent = '';
      if (!validate(form)) return;
      var fd = new FormData(form), body = { kind: form.dataset.kind, t: Date.now() - openedAt };
      fd.forEach(function (v, k) { body[k] = String(v).trim(); });
      body.phone = cleanPhone(body.phone);
      var label = btn.textContent; btn.disabled = true;
      btn.innerHTML = '<span class="truck" aria-hidden="true"><svg viewBox="0 0 34 18"><path d="M1 2h20v11H1zM22 6h6l5 5v2H22z"/><circle cx="7" cy="15" r="2.6"/><circle cx="27" cy="15" r="2.6"/></svg></span>Надсилаємо';
      fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok) {
            msg.className = 'form-msg ok';
            msg.textContent = 'Заявку надіслано. Ми передзвонимо найближчим часом.';
            if (window.mzTrack) window.mzTrack('lead', form.id === 'calc-form' ? 'Заявка: расчёт стоимости' : 'Заявка: перезвоните мне');
            form.reset(); if (form.id === 'calc-form') { $('#c-from').value = 'м. Чорноморськ'; sw.checked = false; syncSwitch(); }
          } else fail(msg, res.j && res.j.error);
        })
        .catch(function () { fail(msg); })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });
  function fail(msg, code) {
    msg.className = 'form-msg fail';
    var why = code === 'rate' ? 'Забагато заявок поспіль. ' : code === 'invalid' ? 'Перевірте дані у формі. ' : 'Заявка не надіслалася. ';
    msg.innerHTML = why + 'Зателефонуйте нам: <a href="tel:' + PHONE + '">' + PHONE_TXT + '</a>';
  }

  /* ---------- boot ---------- */
  observeReveal($$('.reveal'));
  fetch('/data.json').then(function (r) { return r.json(); }).then(function (d) {
    data = d; renderServices(); initPrices(); renderReviews(); updateTariff();
    lazy($('#kuzov'), '800px 0px', function () { loadModule('/kuzov.js'); });
    lazy($('#cargo'), '800px 0px', function () { loadModule('/cargo.js'); });
    lazy($('#geo'), '1500px 0px', function () { var l = document.createElement('link'); l.rel = 'preconnect'; l.href = 'https://tiles.openfreemap.org'; l.crossOrigin = ''; document.head.appendChild(l); });
    lazy($('#geo'), '300px 0px', function () { loadModule('/map.js'); });
    document.dispatchEvent(new Event('vcd:data'));
    var h = location.hash && document.getElementById(location.hash.slice(1));
    if (h && h.id !== 'top') setTimeout(function () { h.scrollIntoView({ behavior: 'instant', block: 'start' }); }, 60);
  }).catch(function () {
    $('#srv').innerHTML = '<p>Не вдалося завантажити дані. Оновіть сторінку або зателефонуйте: <a href="tel:' + PHONE + '">' + PHONE_TXT + '</a></p>';
  });
})();
