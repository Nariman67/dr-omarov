(() => {
  const C = window.CLINIC, S = window.SITUATIONS, R = window.REASONS, D = window.DOCTORS,
    G = window.GALLERY, P = window.PRICES, V = window.REVIEWS;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ARROW = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const STAR = '<svg viewBox="0 0 20 20"><path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.6L10 14.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/></svg>';
  const ICONS = {
    calm: '<circle cx="24" cy="24" r="18"/><path d="M16 27c2.5 4.5 13.5 4.5 16 0"/><path d="M17.5 19.5h3M27.5 19.5h3"/>',
    shield: '<path d="M24 5l15 6v11c0 10-6.5 17-15 21C15.5 39 9 32 9 22V11z"/><path d="M17 24l5 5 9-10"/>',
    spark: '<path d="M24 5v8M24 35v8M5 24h8M35 24h8"/><path d="M24 15l2.8 6.2L33 24l-6.2 2.8L24 33l-2.8-6.2L15 24l6.2-2.8z"/>',
    kid: '<path d="M16 8C9 8 6 13.5 7 20c1 6 4 9 6 15 1.3 4 1.5 8 4.5 8s3-6 5-9c1-1.6 2-2 2-2s1 .4 2 2c2 3 2 9 5 9s3.2-4 4.5-8c2-6 5-9 6-15 1-6.5-2-12-9-12-4 0-6 2-8.5 2S20 8 16 8z"/><path d="M20 20c1 1.5 7 1.5 8 0"/>',
    coin: '<circle cx="24" cy="24" r="18"/><path d="M20 34V15h6.5a5 5 0 010 10H17M17 29.5h11"/>'
  };

  /* данные клиники из config.js */
  C.hoursShort = C.open + '–' + C.close;
  C.cityline = 'Стоматология в Каспийске · ' + C.address.replace(/^ул\.\s*/, '');
  $$('[data-c]').forEach(el => { const v = C[el.dataset.c]; if (v != null) el.textContent = v; });
  $$('[data-tel]').forEach(a => { a.href = 'tel:' + C.phone; if (/^\+7/.test(a.textContent.trim())) a.textContent = C.phoneText; });
  $$('[data-link]').forEach(a => { a.href = C.links[a.dataset.link] || '#'; });
  if (!C.demo) $$('[data-demo]').forEach(e => e.remove());

  /* первый экран */
  const heroImg = $('.hero-vis .doc');
  let started = false;
  const start = () => {
    if (started) return; started = true;
    requestAnimationFrame(() => document.body.classList.add('ready'));
    if (!reduce) setTimeout(() => $$('.chip').forEach((c, i) => { c.style.animationDelay = (i * -2.3) + 's'; c.classList.add('float'); }), 2600);
  };
  if (heroImg.complete) start(); else { heroImg.addEventListener('load', start); heroImg.addEventListener('error', start); }
  setTimeout(start, 1400);

  if (fine && !reduce) {
    const vis = $('#heroVis'), layers = [[$('.hero-vis .doc'), -10, -6], [$('.tooth-line'), 18, 12], [$('.lamp'), 6, 5], [$('.r1'), 10, 8]];
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const loop = () => {
      x += (tx - x) * .07; y += (ty - y) * .07;
      layers.forEach(([el, kx, ky]) => { el.style.translate = (x * kx).toFixed(2) + 'px ' + (y * ky).toFixed(2) + 'px'; });
      raf = Math.abs(tx - x) + Math.abs(ty - y) > .002 ? requestAnimationFrame(loop) : 0;
    };
    $('#hero').addEventListener('pointermove', e => {
      const r = vis.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 1.2)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 1.2)));
      if (!raf) raf = requestAnimationFrame(loop);
    });
    $('#hero').addEventListener('pointerleave', () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
  }

  /* шапка и меню */
  const top = $('#top');
  const onScroll = () => top.classList.toggle('scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const burger = $('#burger'), menu = $('#menu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', String(open)); menu.hidden = !open;
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* что беспокоит */
  const tabs = $('#careTabs');
  tabs.innerHTML = S.map((s, i) => '<button class="care-tab" type="button" role="tab" id="ct-' + s.id + '" aria-selected="' + (i === 0) + '" data-i="' + i + '">' + esc(s.name) + ARROW + '</button>').join('');
  let care = 0;
  const media = $('.care-media'), body = $('.care-body'), img = $('#careImg');
  const fillCare = s => {
    $('#careTitle').textContent = s.name;
    $('#careText').textContent = s.text;
    $('#carePrices').innerHTML = s.prices.map(p => '<li><span>' + esc(p[0]) + '</span><b>' + esc(p[1]) + '</b></li>').join('');
    $('#careShine').hidden = !s.shine || reduce;
  };
  const showCare = i => {
    if (i === care) return; care = i;
    $$('.care-tab').forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    const s = S[i];
    if (reduce) { img.src = s.img; fillCare(s); return; }
    media.classList.add('swap'); body.classList.add('swap');
    const pre = new Image(); pre.src = s.img;
    setTimeout(() => {
      const go = () => { img.src = s.img; fillCare(s); requestAnimationFrame(() => { media.classList.remove('swap'); body.classList.remove('swap'); }); };
      pre.complete ? go() : (pre.onload = pre.onerror = go);
    }, 260);
  };
  fillCare(S[0]);
  tabs.addEventListener('click', e => { const b = e.target.closest('.care-tab'); if (b) showCare(+b.dataset.i); });
  tabs.addEventListener('keydown', e => {
    if (!/Arrow(Up|Down|Left|Right)/.test(e.key)) return;
    e.preventDefault();
    const n = (care + (/Up|Left/.test(e.key) ? -1 : 1) + S.length) % S.length;
    showCare(n); $$('.care-tab')[n].focus();
  });

  /* почему к нам */
  $('#whyList').innerHTML = R.map((r, i) => '<li class="rv" style="transition-delay:' + (i * 90) + 'ms"><svg viewBox="0 0 48 48" aria-hidden="true">' + ICONS[r.icon] + '</svg><h3>' + esc(r.title) + '</h3><q>' + esc(r.quote) + '</q><small>' + esc(r.who) + '</small></li>').join('');

  /* врачи */
  $('#docGrid').innerHTML = D.map((d, i) => '<article class="dcard rv" style="transition-delay:' + (i * 110) + 'ms"><div class="dphoto">' +
    (d.img ? '<img src="' + esc(d.img) + '" alt="' + esc(d.name + ' ' + d.surname) + '" loading="lazy" width="800" height="1000">'
      : '<div class="mono"><svg viewBox="-4 -4 108 114" aria-hidden="true"><use href="#tooth"/></svg><span>' + esc(d.initial) + '</span>' + (C.demo ? '<em>фото врача добавим</em>' : '') + '</div>') +
    '</div><div class="dinfo"><div><h3 class="dname">' + esc((d.surname ? d.surname + ' ' : '') + d.name) + '</h3><p class="drole">' + esc(d.role) + '</p></div>' +
    '<ul class="tags">' + d.tags.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
    '<p class="dquote">«' + esc(d.quote) + '»<small>' + esc(d.who) + '</small></p></div></article>').join('');

  /* клиника изнутри */
  $('#gal').innerHTML = G.map(g => '<figure class="gcard' + (g.wide ? ' wide' : '') + '"><div class="gimg"><img src="' + esc(g.img) + '" alt="' + esc(g.cap) + '" loading="lazy">' + (g.shine && !reduce ? '<span class="shine"></span>' : '') + '</div><figcaption>' + esc(g.cap) + '</figcaption></figure>').join('');

  /* отзывы */
  $('#revRail').innerHTML = V.map(r => '<article class="rcard"><div class="stars" aria-label="5 из 5">' + STAR.repeat(5) + '</div><p>«' + esc(r.text) + '»</p><footer><b>' + esc(r.who) + '</b><span>' + esc(r.src + ', ' + r.date) + '</span></footer></article>').join('');

  $$('[data-scroll]').forEach(b => b.addEventListener('click', () => {
    const el = document.getElementById(b.dataset.scroll);
    el.scrollBy({ left: +b.dataset.dir * el.clientWidth * .75, behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* цены */
  const seg = $('#priceTabs'), ind = $('#segInd'), list = $('#priceList'), q = $('#priceQ');
  seg.insertAdjacentHTML('beforeend', P.map((c, i) => '<button type="button" role="tab" aria-selected="' + (i === 1) + '" data-i="' + i + '">' + esc(c.name) + '</button>').join(''));
  let pcat = 1;
  const moveInd = () => {
    const b = seg.querySelector('button[aria-selected=true]');
    if (!b) { ind.style.width = '0'; return; }
    ind.style.width = b.offsetWidth + 'px'; ind.style.transform = 'translateX(' + b.offsetLeft + 'px)';
  };
  const row = (it, i, cat) => '<li class="' + (/^0 ₽/.test(it[1]) ? 'free' : '') + '" style="animation-delay:' + Math.min(i * 22, 400) + 'ms"><span>' + esc(it[0]) + (cat ? ' <small style="color:var(--mute)">· ' + esc(cat) + '</small>' : '') + '</span><b>' + esc(it[1]) + '</b></li>';
  const renderPrices = () => {
    const s = q.value.trim().toLowerCase();
    if (s) {
      const found = [];
      P.forEach(c => c.items.forEach(it => { if (it[0].toLowerCase().includes(s)) found.push([it, c.name]); }));
      list.innerHTML = found.length ? found.map((f, i) => row(f[0], i, f[1])).join('') : '<li class="none">Не нашли такую услугу. Спросите на консультации, она бесплатная.</li>';
      seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', 'false'));
    } else {
      seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.i === pcat)));
      list.innerHTML = P[pcat].items.map((it, i) => row(it, i)).join('');
    }
    moveInd();
  };
  seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    pcat = +b.dataset.i; q.value = ''; renderPrices();
    b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  });
  q.addEventListener('input', renderPrices);
  renderPrices();
  const ro = new ResizeObserver(moveInd); ro.observe(seg);
  if (document.fonts) document.fonts.ready.then(moveInd);

  /* появление при прокрутке */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  $$('.rv').forEach(el => io.observe(el));

  /* активный пункт меню */
  const links = $$('.nav a');
  const secIo = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const id = e.target.id === 'why' ? 'care' : e.target.id;
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['hero', 'care', 'why', 'doctors', 'clinic', 'prices', 'reviews', 'booking', 'contacts'].forEach(id => secIo.observe(document.getElementById(id)));

  /* запись */
  const form = $('#bookForm'), err = $('#err'), next = $('#bNext'), back = $('#bBack');
  const st = { svc: '', day: -1, time: '', name: '', phone: '' };
  let step = 1;
  const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'], MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const now = new Date();
  const days = [];
  for (let k = 0; days.length < 7; k++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
    if (k === 0 && now.getHours() >= C.close - 1) continue;
    days.push({ d, label: k === 0 ? 'Сегодня' : k === 1 ? 'Завтра' : WD[d.getDay()], date: d.getDate() + ' ' + MON[d.getMonth()], today: k === 0, said: k === 0 ? 'сегодня' : k === 1 ? 'завтра' : d.getDate() + ' ' + MON[d.getMonth()] });
  }
  const svcs = S.map(s => s.name).concat('Просто осмотр');
  $('#optSvc').innerHTML = svcs.map(n => '<button class="opt" type="button" aria-pressed="false" data-v="' + esc(n) + '">' + esc(n) + '</button>').join('');
  $('#optDay').innerHTML = days.map((d, i) => '<button class="opt" type="button" aria-pressed="false" data-v="' + i + '">' + d.label + '<small>' + d.date + '</small></button>').join('');
  const renderTimes = () => {
    const out = [];
    for (let h = C.open; h < C.close; h++) {
      const t = (h < 10 ? '0' : '') + h + ':00';
      const dis = st.day >= 0 && days[st.day].today && h <= now.getHours();
      if (dis && st.time === t) st.time = '';
      out.push('<button class="opt" type="button" aria-pressed="' + (st.time === t) + '" data-v="' + t + '"' + (dis ? ' disabled' : '') + '>' + t + '</button>');
    }
    $('#optTime').innerHTML = out.join('');
  };
  renderTimes();
  const pick = (box, key, v) => {
    st[key] = key === 'day' ? +v : v;
    box.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
    err.textContent = '';
    if (key === 'day') renderTimes();
  };
  $('#optSvc').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) { pick($('#optSvc'), 'svc', b.dataset.v); if (step === 1) setTimeout(() => go(2), reduce ? 0 : 260); } });
  $('#optDay').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) pick($('#optDay'), 'day', b.dataset.v); });
  $('#optTime').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b && !b.disabled) pick($('#optTime'), 'time', b.dataset.v); });

  const phone = $('#fPhone');
  const fmt = v => {
    let d = v.replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    let s = '+7';
    if (d.length > 1) s += ' (' + d.slice(1, 4);
    if (d.length >= 4) s += ')';
    if (d.length > 4) s += ' ' + d.slice(4, 7);
    if (d.length > 7) s += '-' + d.slice(7, 9);
    if (d.length > 9) s += '-' + d.slice(9, 11);
    return s;
  };
  phone.addEventListener('input', () => { phone.value = fmt(phone.value); err.textContent = ''; });
  $('#fName').addEventListener('input', () => { err.textContent = ''; });

  const go = (n, isBack) => {
    step = n;
    $$('.step').forEach(s => { const on = +s.dataset.step === n; s.classList.toggle('on', on); s.classList.toggle('back', on && !!isBack); });
    $('#stepBar').style.width = (n >= 4 ? 100 : n * 33.34) + '%';
    $('#stepNo').textContent = n >= 4 ? 'Готово' : 'Шаг ' + n + ' из 3';
    back.style.visibility = n > 1 && n < 4 ? 'visible' : 'hidden';
    next.textContent = n === 3 ? 'Отправить заявку' : 'Дальше';
    $('#bookNav').hidden = n >= 4;
    err.textContent = '';
  };
  const check = () => {
    if (step === 1 && !st.svc) return 'Выберите, что беспокоит';
    if (step === 2 && st.day < 0) return 'Выберите день';
    if (step === 2 && !st.time) return 'Выберите время';
    if (step === 3) {
      st.name = $('#fName').value.trim();
      st.phone = phone.value;
      if (st.name.length < 2) return 'Напишите, как к вам обращаться';
      if (phone.value.replace(/\D/g, '').length !== 11) return 'Проверьте номер телефона';
      if (!$('#fAgree').checked) return 'Нужно согласие на обработку данных';
    }
    return '';
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const m = check();
    if (m) { err.textContent = m; return; }
    if (step < 3) { go(step + 1); return; }
    const d = days[st.day];
    $('#doneText').textContent = st.name + ', ждём вас ' + d.said + ' в ' + st.time + '. Администратор перезвонит на ' + st.phone + ' и подтвердит запись.';
    go(4);
  });
  back.addEventListener('click', () => { if (step > 1) go(step - 1, true); });
  go(1);
  $('#careBook').addEventListener('click', () => {
    if (step >= 4) return;
    pick($('#optSvc'), 'svc', S[care].name);
    go(2);
  });

  /* панель на телефоне */
  const mbar = $('#mbar');
  const hideFor = new Set();
  const barIo = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? hideFor.add(e.target) : hideFor.delete(e.target));
    mbar.classList.toggle('hide', hideFor.size > 0);
  }, { threshold: .15 });
  [$('#booking'), $('.foot')].forEach(el => barIo.observe(el));

  /* карта: грузим, когда до неё долистали */
  const box = $('#mapBox');
  const mapIo = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return;
    mapIo.disconnect();
    const f = document.createElement('iframe');
    f.title = 'Карта: ' + C.fullName;
    f.loading = 'lazy';
    f.src = 'https://yandex.ru/map-widget/v1/?ll=' + C.lon + '%2C' + C.lat + '&z=17&pt=' + C.lon + '%2C' + C.lat + '%2Cpm2dgm';
    f.addEventListener('load', () => { f.classList.add('on'); box.classList.add('map-on'); });
    box.insertBefore(f, box.querySelector('.door'));
  }, { rootMargin: '400px' });
  mapIo.observe(box);
})();
