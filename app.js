(function () {
  'use strict';

  var M = window.MYSTERIES;
  var CATS = window.CATEGORIES;
  var ST = window.STATUSES;
  var catById = {};
  CATS.forEach(function (c) { catById[c.id] = c; });

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function img(name, w) {
    return '/img/' + name + '.jpg';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function badge(s) {
    return '<span class="badge badge-' + s + '" title="' + esc(ST[s].long) + '">' + esc(ST[s].label) + '</span>';
  }
  function $(id) { return document.getElementById(id); }

  // Хайлтын индекс: гарчиг, газар, он, тайлбар, дэлгэрэнгүй текст, сэдвийн нэр
  M.forEach(function (m, i) {
    m.n = i + 1;
    var parts = [m.t, m.p, m.e, m.d, catById[m.c].name, ST[m.s].label];
    if (m.x) ['facts', 'hyp', 'myth', 'open'].forEach(function (k) { (m.x[k] || []).forEach(function (t) { parts.push(t); }); });
    m.q = parts.join(' ').toLowerCase();
  });

  /* ───── Тайлбар тэмдэг ───── */
  $('legend-grid').innerHTML = Object.keys(ST).map(function (k) {
    var count = M.filter(function (m) { return m.s === k; }).length;
    return '<li class="legend-item">' + badge(k) + '<p>' + esc(ST[k].long) + '.</p><span class="legend-count">' + count + ' нууц</span></li>';
  }).join('');

  /* ───── Онцлох 20 ───── */
  var featured = M.filter(function (m) { return m.x; });
  $('featured-grid').innerHTML = featured.map(function (m) {
    var c = catById[m.c];
    return '<li class="feature-card reveal">' +
      '<button type="button" class="feature-btn" data-open="' + m.id + '" aria-haspopup="dialog">' +
      '<span class="feature-img"><img loading="lazy" decoding="async" width="480" height="270" src="' + img(c.img, 480) + '" alt="" /></span>' +
      '<span class="feature-body">' +
      '<span class="meta">' + esc(c.name) + '</span>' +
      '<span class="feature-title">' + esc(m.t) + '</span>' +
      '<span class="feature-sub">' + esc(m.p) + ' · ' + esc(m.e) + '</span>' +
      badge(m.s) +
      '<span class="read-more">Дэлгэрэнгүй унших →</span>' +
      '</span></button></li>';
  }).join('');

  /* ───── Шүүлтүүрүүд ───── */
  var state = { q: '', cat: 'all', status: 'all' };

  function chip(group, value, label, count) {
    return '<button type="button" class="chip" data-group="' + group + '" data-value="' + value + '" aria-pressed="false">' +
      esc(label) + (count != null ? ' <span class="chip-count">' + count + '</span>' : '') + '</button>';
  }
  $('cat-chips').insertAdjacentHTML('beforeend',
    chip('cat', 'all', 'Бүгд', M.length) +
    CATS.map(function (c) { return chip('cat', c.id, c.name, M.filter(function (m) { return m.c === c.id; }).length); }).join(''));
  $('status-chips').insertAdjacentHTML('beforeend',
    chip('status', 'all', 'Бүгд') +
    Object.keys(ST).map(function (k) { return chip('status', k, ST[k].label); }).join(''));

  function syncChips() {
    document.querySelectorAll('.chip').forEach(function (b) {
      b.setAttribute('aria-pressed', String(state[b.dataset.group] === b.dataset.value));
    });
  }

  document.querySelector('.controls').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    state[b.dataset.group] = b.dataset.value;
    syncChips();
    render();
  });

  var searchEl = $('search');
  var t;
  searchEl.addEventListener('input', function () {
    clearTimeout(t);
    t = setTimeout(function () { state.q = searchEl.value.trim().toLowerCase(); render(); }, 120);
  });
  $('reset-filters').addEventListener('click', function () {
    state = { q: '', cat: 'all', status: 'all' };
    searchEl.value = '';
    syncChips();
    render();
    searchEl.focus();
  });

  /* ───── 100 нууцын жагсаалт ───── */
  var grid = $('mystery-grid');
  grid.innerHTML = M.map(function (m) {
    var c = catById[m.c];
    return '<li class="card cat-' + m.c + '" id="m-' + m.id + '" data-id="' + m.id + '">' +
      '<div class="topic-photo" data-photo="' + esc(m.photo) + '"><span>Зураг хайж байна…</span></div>' + '<div class="card-top"><span class="num" aria-hidden="true">' + String(m.n).padStart(3, '0') + '</span>' + badge(m.s) + '</div>' +
      '<h3 class="card-title">' + esc(m.t) + '</h3>' +
      '<p class="meta">' + esc(c.name) + ' · ' + esc(m.p) + ' · ' + esc(m.e) + '</p>' +
      '<p class="card-desc">' + esc(m.d) + '</p>' +
      ('<a class="btn-link" target="_blank" rel="noopener" href="https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(m.photo) + '">Сэдвийн лавлагаа ↗</a>') + (m.x ? '<button type="button" class="btn-link card-more" data-open="' + m.id + '" aria-haspopup="dialog">Дэлгэрэнгүй тайлбар →</button>' : '') +
      '</li>';
  }).join('');
  var photoObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target; photoObserver.unobserve(el);
      var q = el.dataset.photo;
      var link = 'https://commons.wikimedia.org/w/index.php?search=' + encodeURIComponent(q) + '&title=Special:MediaSearch&type=image';
      function fallback(){el.innerHTML='';var a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener';a.textContent='Сэдвийн зураг хайх ↗';el.appendChild(a);}
      var url='https://commons.wikimedia.org/w/api.php?origin=*&action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=3&gsrsearch='+encodeURIComponent(q+' filetype:bitmap')+'&prop=imageinfo&iiprop=url&iiurlwidth=480';
      fetch(url).then(r=>r.json()).then(function(data){var pages=Object.values((data.query||{}).pages||{}).sort((a,b)=>(a.index||0)-(b.index||0));var page=pages.find(p=>p.imageinfo&&p.imageinfo[0].thumburl);if(!page){fallback();return;}var info=page.imageinfo[0];var a=document.createElement('a');a.href=info.descriptionurl;a.target='_blank';a.rel='noopener';var im=document.createElement('img');im.alt=q;im.src=info.thumburl;im.onerror=fallback;a.appendChild(im);var cap=document.createElement('small');cap.textContent='Wikimedia · автоматаар сонгосон';el.replaceChildren(a,cap);}).catch(fallback);
    });
  },{rootMargin:'100px'});
  grid.querySelectorAll('.topic-photo').forEach(el=>photoObserver.observe(el));
  var cards = Array.prototype.slice.call(grid.children);

  function render() {
    var words = state.q ? state.q.split(/\s+/) : [];
    var shown = 0;
    cards.forEach(function (el, i) {
      var m = M[i];
      var ok = (state.cat === 'all' || m.c === state.cat) &&
        (state.status === 'all' || m.s === state.status) &&
        words.every(function (w) { return m.q.indexOf(w) !== -1; });
      el.hidden = !ok;
      if (ok) shown++;
    });
    $('result-count').textContent = shown === M.length ? 'Бүх 300 нууцыг харуулж байна' : M.length + '-аас ' + shown + ' нууц олдлоо';
    $('empty').hidden = shown !== 0;
    $('reset-filters').hidden = !(state.q || state.cat !== 'all' || state.status !== 'all');
  }
  syncChips();
  render();

  /* ───── Дэлгэрэнгүй цонх ───── */
  var dlg = $('detail');
  var lastFocus = null;
  var SECTIONS = [
    ['facts', 'Баримт — юу мэдэгдэж байна', 'sec-fact'],
    ['hyp', 'Шинжлэх ухааны таамаглал', 'sec-hyp'],
    ['myth', 'Домог ба батлагдаагүй яриа', 'sec-myth'],
    ['open', 'Хариугүй асуулт', 'sec-open'],
  ];

  function openDetail(id, push) {
    var m = M.find(function (x) { return x.id === id; });
    if (!m || !m.x) return;
    var c = catById[m.c];
    lastFocus = document.activeElement;
    $('detail-img').src = img(c.img, 900);
    $('detail-body').innerHTML =
      '<p class="meta">' + esc(c.name) + ' · №' + m.n + '</p>' +
      '<h2 id="detail-title" class="detail-title">' + esc(m.t) + '</h2>' +
      '<p class="detail-sub">' + esc(m.p) + ' · ' + esc(m.e) + '</p>' +
      badge(m.s) +
      '<p class="detail-lead">' + esc(m.d) + '</p>' +
      SECTIONS.map(function (s) {
        var items = m.x[s[0]];
        if (!items || !items.length) return '';
        return '<section class="detail-sec ' + s[2] + '"><h3>' + s[1] + '</h3><ul>' +
          items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></section>';
      }).join('') +
      '<p class="detail-foot">Тоо баримт ойролцоо байж болно. Сургуулийн ажилд ашиглахдаа найдвартай эх сурвалжаас давхар шалгаарай.</p>';
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    dlg.scrollTop = 0;
    $('detail-close').focus();
    if (push !== false && location.hash !== '#' + m.id) history.pushState(null, '', '#' + m.id);
  }
  function closeDetail() {
    if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  }
  dlg.addEventListener('close', function () {
    if (M.some(function (m) { return '#' + m.id === location.hash; })) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  });
  $('detail-close').addEventListener('click', closeDetail);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDetail(); });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-open]');
    if (b) openDetail(b.dataset.open);
  });

  function fromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (M.some(function (m) { return m.id === id && m.x; })) openDetail(id, false);
    else if (dlg.open && !id) closeDetail();
  }
  window.addEventListener('popstate', fromHash);
  fromHash();

  /* ───── Харанхуй / цайвар горим ───── */
  var root = document.documentElement;
  var themeBtn = $('theme-toggle');
  function syncTheme() {
    var dark = root.getAttribute('data-theme') !== 'light';
    themeBtn.setAttribute('aria-label', dark ? 'Цайвар горим руу шилжих' : 'Харанхуй горим руу шилжих');
    themeBtn.setAttribute('aria-pressed', String(!dark));
    document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#0b0812' : '#f4f0fa');
  }
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncTheme();
  });
  syncTheme();

  /* ───── Гар утасны цэс ───── */
  var navBtn = document.querySelector('.nav-toggle');
  var nav = $('site-nav');
  function setNav(open) {
    navBtn.setAttribute('aria-expanded', String(open));
    navBtn.querySelector('.sr-only').textContent = open ? 'Цэс хаах' : 'Цэс нээх';
    nav.classList.toggle('open', open);
  }
  navBtn.addEventListener('click', function () { setNav(navBtn.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); navBtn.focus(); }
  });

  /* ───── Гарч ирэх хөдөлгөөн ───── */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  /* ───── Анивчих одод ───── */
  var cv = $('stars');
  var ctx = cv.getContext && cv.getContext('2d');
  if (ctx) {
    var stars = [];
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    function size() {
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
      var n = Math.round((innerWidth * innerHeight) / 9000);
      stars = [];
      for (var i = 0; i < n; i++) {
        stars.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: (Math.random() * 1.2 + 0.3) * dpr, p: Math.random() * Math.PI * 2, s: 0.4 + Math.random() * 1.2 });
      }
      draw(0);
    }
    function draw(time) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      var light = root.getAttribute('data-theme') === 'light';
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var a = reduceMotion ? 0.6 : 0.35 + 0.65 * Math.abs(Math.sin(st.p + time * 0.0006 * st.s));
        ctx.globalAlpha = a * (light ? 0.35 : 0.9);
        ctx.fillStyle = light ? '#7b4fd0' : (i % 7 === 0 ? '#d7b8ff' : '#ffffff');
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    var running = !reduceMotion;
    function loop(time) { if (!document.hidden) draw(time); if (running) requestAnimationFrame(loop); }
    window.addEventListener('resize', function () { clearTimeout(size.t); size.t = setTimeout(size, 150); });
    themeBtn.addEventListener('click', function () { if (!running) draw(0); });
    size();
    if (running) requestAnimationFrame(loop);
  }
})();
