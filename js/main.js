import { Water, Tooth } from './gl.js';

const C = window.CLINIC, S = window.SERVICES, R = window.REASONS, DOC = window.DOCTORS,
  G = window.GALLERY, P = window.PRICES, V = window.REVIEWS;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;
if (!reduce) root.classList.add('smooth');
if (/[?&]still/.test(location.search)) root.classList.add('still'); // для картинки-превью: всё сразу на местах
let toothJoy = 0; // зуб радостно качнётся, когда заявка отправлена

const TOOTH = '<svg viewBox="0 0 100 106" aria-hidden="true"><use href="#tooth"/></svg>';
const ICONS = {
  calm: '<circle cx="24" cy="24" r="18"/><path d="M16 27c2.5 4.5 13.5 4.5 16 0"/><path d="M17.5 19.5h3M27.5 19.5h3"/>',
  shield: '<path d="M24 5l15 6v11c0 10-6.5 17-15 21C15.5 39 9 32 9 22V11z"/><path d="M17 24l5 5 9-10"/>',
  spark: '<path d="M24 5v8M24 35v8M5 24h8M35 24h8"/><path d="M24 15l2.8 6.2L33 24l-6.2 2.8L24 33l-2.8-6.2L15 24l6.2-2.8z"/>',
  kid: '<path d="M16 8C9 8 6 13.5 7 20c1 6 4 9 6 15 1.3 4 1.5 8 4.5 8s3-6 5-9c1-1.6 2-2 2-2s1 .4 2 2c2 3 2 9 5 9s3.2-4 4.5-8c2-6 5-9 6-15 1-6.5-2-12-9-12-4 0-6 2-8.5 2S20 8 16 8z"/><path d="M20 20c1 1.5 7 1.5 8 0"/>',
  coin: '<circle cx="24" cy="24" r="18"/><path d="M20 34V15h6.5a5 5 0 010 10H17M17 29.5h11"/>'
};

/* ---------- данные клиники ---------- */
C.hoursShort = C.open + '–' + C.close;
C.cityline = 'Стоматология · ' + C.city + ', ' + C.address.replace(/^ул\.\s*/, '');
$$('[data-c]').forEach(el => { const v = C[el.dataset.c]; if (v != null) el.textContent = v; });
$$('[data-tel]').forEach(a => { a.href = 'tel:' + C.phone; if (/^\+7/.test(a.textContent.trim())) a.textContent = C.phoneText; });
$$('[data-link]').forEach(a => { a.href = C.links[a.dataset.link] || '#'; });
if (!C.demo) $$('[data-demo]').forEach(e => e.remove());

// открыто ли сейчас (время Каспийска = Москва)
(() => {
  const el = $('#status'); let h = new Date().getHours(), m = 0;
  try { const p = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()); h = +p.find(x => x.type === 'hour').value; m = +p.find(x => x.type === 'minute').value; } catch (e) { }
  const open = h >= C.open && h < C.close, t = n => (n < 10 ? '0' : '') + n + ':00';
  el.querySelector('span').textContent = open ? 'Открыто до ' + t(C.close) : 'Откроемся ' + (h < C.open ? 'в ' : 'завтра в ') + t(C.open);
  el.classList.toggle('closed', !open); void m;
})();

/* ---------- слова заголовков выезжают из-под маски ---------- */
const splitWords = el => {
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
        parts.forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const s = document.createElement('span'); s.textContent = p; s.style.transitionDelay = (i++ * 70) + 'ms';
          w.appendChild(s); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  walk(el);
};
$$('.split').forEach(splitWords);

/* ---------- первый экран ---------- */
const heroImg = $('.hero-doc img');
let started = false;
const start = () => { if (started) return; started = true; setTimeout(() => document.body.classList.add('ready'), 60); };
if (heroImg.complete) start(); else { heroImg.addEventListener('load', start); heroImg.addEventListener('error', start); }
setTimeout(start, 1600);

/* ---------- бегущая строка ---------- */
const mq = $('#mq');
const mqItems = ['Красивая улыбка', '<em>без боли</em>', 'Импланты', 'Виниры', '<em>детям</em>', 'Брекеты', 'Удаление', '<em>осмотр 0 ₽</em>'];
const mqRow = '<span>' + mqItems.map(t => t + ' ' + TOOTH).join(' ') + '</span>';
mq.innerHTML = mqRow + mqRow + mqRow;
let mqX = 0, mqDir = -1;

/* ---------- услуги и «до/после» ---------- */
const svcList = $('#svcList');
svcList.innerHTML = S.map((s, i) => '<li><button type="button" role="tab" id="svc-' + s.id + '" aria-selected="' + (i === 0) + '" data-i="' + i + '">' +
  '<span class="n">' + String(i + 1).padStart(2, '0') + '</span><span class="nm">' + esc(s.name) + '</span>' +
  (s.cases ? '<span class="badge">до/после</span>' : '') + '<span class="nt">' + esc(s.note) + '</span></button></li>').join('');
const ba = $('#ba'), baA = $('#baA'), baB = $('#baB'), baSlot = $('#baSlot'), info = $('#svcInfo');
let svc = -1, kase = 0, baP = 50, baDrag = false, sweep = null, baSeen = false;
const setP = p => { baP = clamp(p, 0, 100); ba.style.setProperty('--p', baP + '%'); ba.setAttribute('aria-valuenow', Math.round(baP)); };
const load = src => new Promise(f => { const i = new Image(); i.onload = i.onerror = () => f(i); i.src = src; });
const fillInfo = s => {
  $('#svcText').textContent = s.text;
  $('#svcPrices').innerHTML = s.prices.map(p => '<li><span>' + esc(p[0]) + '</span><b>' + esc(p[1]) + '</b></li>').join('');
};
const showCase = async (i, k, first) => {
  const s = S[i]; kase = k;
  if (!first && !reduce) { ba.classList.add('swap'); }
  if (s.cases) {
    const c = s.cases[k];
    await Promise.all([load(c.b), load(c.a)]);
    if (svc !== i || kase !== k) return;
    baB.src = c.b; baA.src = c.a; baSlot.hidden = true; ba.classList.remove('is-slot');
    $('#baCap').textContent = c.cap; $('#baSrc').hidden = false;
    $('#baCases').innerHTML = s.cases.length > 1 ? s.cases.map((x, j) => '<button type="button" aria-label="Работа ' + (j + 1) + '" aria-pressed="' + (j === k) + '" data-k="' + j + '" style="background-image:url(' + x.a + ')"></button>').join('') : '';
  } else {
    await load(s.slot);
    if (svc !== i) return;
    $('#slotImg').src = s.slot; baSlot.hidden = false; ba.classList.add('is-slot');
    $('#baCap').textContent = s.name; $('#baSrc').hidden = true; $('#baCases').innerHTML = '';
  }
  requestAnimationFrame(() => ba.classList.remove('swap'));
  if (s.cases && baSeen && !first) peek();
};
const showSvc = (i, first) => {
  if (i === svc) return; svc = i;
  $$('#svcList button').forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
  if (first || reduce) fillInfo(S[i]);
  else { info.classList.add('swap'); setTimeout(() => { fillInfo(S[i]); info.classList.remove('swap'); }, 300); }
  showCase(i, 0, first);
};
const peek = () => {
  if (reduce || baDrag) return;
  sweep = { t0: performance.now(), from: baP };
};
svcList.addEventListener('click', e => { const b = e.target.closest('button'); if (b) showSvc(+b.dataset.i); });
svcList.addEventListener('keydown', e => {
  if (!/Arrow(Up|Down|Left|Right)/.test(e.key)) return; e.preventDefault();
  const n = (svc + (/Up|Left/.test(e.key) ? -1 : 1) + S.length) % S.length; showSvc(n); $$('#svcList button')[n].focus();
});
$('#baCases').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showCase(svc, +b.dataset.k); });
const baMove = e => { const r = ba.getBoundingClientRect(); setP((e.clientX - r.left) / r.width * 100); };
ba.addEventListener('pointerdown', e => {
  if (ba.classList.contains('is-slot')) return;
  baDrag = true; sweep = null; ba.classList.add('drag'); ba.setPointerCapture(e.pointerId); baMove(e);
});
ba.addEventListener('pointermove', e => { if (baDrag) baMove(e); });
const baUp = () => { baDrag = false; ba.classList.remove('drag'); };
ba.addEventListener('pointerup', baUp); ba.addEventListener('pointercancel', baUp);
ba.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); sweep = null; setP(baP + (e.key === 'ArrowLeft' ? -5 : 5)); }
});
setP(50); showSvc(0, true);
$('#svcBook').addEventListener('click', () => { if (step < 4) { pick($('#optSvc'), 'svc', S[svc].name); go(2); } });

/* ---------- почему возвращаются ---------- */
const SPEED = [.08, -.05, .12, -.02, .06];
$('#quotes').innerHTML = R.map((r, i) => '<li data-speed="' + SPEED[i] + '"><svg viewBox="0 0 48 48" aria-hidden="true">' + ICONS[r.icon] + '</svg><h3>' + esc(r.title) + '</h3><q>' + esc(r.quote) + '</q><small>' + esc(r.who) + '</small></li>').join('');

/* ---------- врачи ---------- */
$('#docRest').innerHTML = DOC.filter(d => !d.img).map(d => '<article class="dcard rv"><div class="mono"><svg viewBox="-6 -6 112 118" aria-hidden="true"><use href="#tooth"/></svg><span>' + esc(d.initial) + '</span></div>' +
  '<div><h3 class="dname">' + esc(d.name) + '</h3><p class="drole">' + esc(d.role) + '</p><ul class="tags">' + d.tags.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
  '<p class="dq">«' + esc(d.quote) + '»<small>' + esc(d.who) + '</small></p></div></article>').join('');

/* ---------- клиника изнутри ---------- */
$('#track').innerHTML = G.map((g, i) => '<figure class="gcard ' + g.s + '" style="--y:' + g.y + '"><div class="gi"><img src="' + esc(g.img) + '" alt="' + esc(g.cap) + '" loading="lazy" draggable="false"></div><figcaption><i>' + String(i + 1).padStart(2, '0') + '</i>' + esc(g.cap) + '</figcaption></figure>').join('');

/* ---------- цены ---------- */
const cats = $('#cats'), plist = $('#plist'), pq = $('#priceQ');
cats.innerHTML = P.map((c, i) => '<button type="button" role="tab" aria-selected="' + (i === 1) + '" data-i="' + i + '">' + esc(c.name) + '<small>' + c.items.length + '</small></button>').join('');
let pcat = 1;
const prow = (it, i, cat) => '<li class="' + (/^0 ₽/.test(it[1]) ? 'free' : '') + '" style="animation-delay:' + Math.min(i * 28, 420) + 'ms"><span>' + esc(it[0]) + (cat ? ' <small>· ' + esc(cat) + '</small>' : '') + '</span><b>' + esc(it[1]) + '</b></li>';
const renderPrices = () => {
  const s = pq.value.trim().toLowerCase();
  if (s) {
    const found = []; P.forEach(c => c.items.forEach(it => { if (it[0].toLowerCase().includes(s)) found.push([it, c.name]); }));
    plist.innerHTML = found.length ? found.map((f, i) => prow(f[0], i, f[1])).join('') : '<li class="none">Не нашли такую услугу. Спросите на осмотре, он бесплатный.</li>';
    cats.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', 'false'));
  } else {
    cats.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.i === pcat)));
    plist.innerHTML = P[pcat].items.map((it, i) => prow(it, i)).join('');
  }
};
cats.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; pcat = +b.dataset.i; pq.value = ''; renderPrices();
  if (innerWidth <= 1180) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
});
pq.addEventListener('input', renderPrices);
renderPrices();

/* ---------- отзывы как истории ---------- */
const story = $('#story'), sq = $('#storyQ'), bars = $('#storyBars');
bars.innerHTML = V.map(() => '<span><i></i></span>').join('');
const barEls = [...bars.children];
let si = -1, sT = 0, sHold = false, sVis = false;
const STORY_MS = 7000;
const showStory = i => {
  si = (i + V.length) % V.length; sT = 0;
  const r = V[si];
  sq.classList.remove('on');
  sq.innerHTML = '«' + r.text.split(' ').map((w, k) => '<span class="w" style="transition-delay:' + Math.min(k * 28, 700) + 'ms">' + esc(w) + '</span>').join(' ') + '»';
  $('#storyWho').innerHTML = '<b>' + esc(r.who) + '</b>' + esc(r.src + ', ' + r.date);
  barEls.forEach((b, k) => { b.classList.toggle('done', k < si); b.firstChild.style.transform = k < si ? '' : 'scaleX(0)'; });
  requestAnimationFrame(() => requestAnimationFrame(() => sq.classList.add('on')));
};
story.querySelector('.prev').addEventListener('click', () => showStory(si - 1));
story.querySelector('.next').addEventListener('click', () => showStory(si + 1));
story.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') showStory(si - 1); if (e.key === 'ArrowRight') showStory(si + 1); });
story.addEventListener('pointerenter', () => { sHold = true; });
story.addEventListener('pointerleave', () => { sHold = false; });
showStory(0);

/* ---------- запись ---------- */
const form = $('#bookForm'), err = $('#err'), next = $('#bNext'), back = $('#bBack');
const st = { svc: '', day: -1, time: '', name: '', phone: '' };
let step = 1;
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'], MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const now = new Date(), days = [];
for (let k = 0; days.length < 7; k++) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
  if (k === 0 && now.getHours() >= C.close - 1) continue;
  days.push({ d, label: k === 0 ? 'Сегодня' : k === 1 ? 'Завтра' : WD[d.getDay()], date: d.getDate() + ' ' + MON[d.getMonth()], today: k === 0, said: k === 0 ? 'сегодня' : k === 1 ? 'завтра' : d.getDate() + ' ' + MON[d.getMonth()] });
}
$('#optSvc').innerHTML = S.map(s => s.name).concat('Просто осмотр').map(n => '<button class="opt" type="button" aria-pressed="false" data-v="' + esc(n) + '">' + esc(n) + '</button>').join('');
$('#optDay').innerHTML = days.map((d, i) => '<button class="opt" type="button" aria-pressed="false" data-v="' + i + '">' + d.label + '<small>' + d.date + '</small></button>').join('');
const renderTimes = () => {
  const out = [];
  for (let h = C.open; h < C.close; h++) {
    const t = (h < 10 ? '0' : '') + h + ':00', dis = st.day >= 0 && days[st.day].today && h <= now.getHours();
    if (dis && st.time === t) st.time = '';
    out.push('<button class="opt" type="button" aria-pressed="' + (st.time === t) + '" data-v="' + t + '"' + (dis ? ' disabled' : '') + '>' + t + '</button>');
  }
  $('#optTime').innerHTML = out.join('');
};
renderTimes();
function pick(box, key, v) {
  st[key] = key === 'day' ? +v : v;
  box.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  err.textContent = ''; if (key === 'day') renderTimes();
}
$('#optSvc').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) { pick($('#optSvc'), 'svc', b.dataset.v); if (step === 1) setTimeout(() => go(2), reduce ? 0 : 280); } });
$('#optDay').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) pick($('#optDay'), 'day', b.dataset.v); });
$('#optTime').addEventListener('click', e => { const b = e.target.closest('.opt'); if (b && !b.disabled) pick($('#optTime'), 'time', b.dataset.v); });
const phone = $('#fPhone');
const fmt = v => {
  let d = v.replace(/\D/g, ''); if (!d) return '';
  if (d[0] === '8') d = '7' + d.slice(1); if (d[0] !== '7') d = '7' + d; d = d.slice(0, 11);
  let s = '+7'; if (d.length > 1) s += ' (' + d.slice(1, 4); if (d.length >= 4) s += ')'; if (d.length > 4) s += ' ' + d.slice(4, 7); if (d.length > 7) s += '-' + d.slice(7, 9); if (d.length > 9) s += '-' + d.slice(9, 11);
  return s;
};
phone.addEventListener('input', () => { phone.value = fmt(phone.value); err.textContent = ''; });
$('#fName').addEventListener('input', () => { err.textContent = ''; });
function go(n, isBack) {
  step = n;
  $$('.step').forEach(s => { const on = +s.dataset.step === n; s.classList.toggle('on', on); s.classList.toggle('back', on && !!isBack); });
  $('#stepBar').style.width = (n >= 4 ? 100 : n * 33.34) + '%';
  $('#stepNo').textContent = n >= 4 ? 'Готово' : 'Шаг ' + n + ' из 3';
  back.style.visibility = n > 1 && n < 4 ? 'visible' : 'hidden';
  next.querySelector('span').textContent = n === 3 ? 'Отправить заявку' : 'Дальше';
  $('#bookNav').hidden = n >= 4; err.textContent = '';
  if (n >= 4) toothJoy = 1;
}
const check = () => {
  if (step === 1 && !st.svc) return 'Выберите, что беспокоит';
  if (step === 2 && st.day < 0) return 'Выберите день';
  if (step === 2 && !st.time) return 'Выберите время';
  if (step === 3) {
    st.name = $('#fName').value.trim(); st.phone = phone.value;
    if (st.name.length < 2) return 'Напишите, как к вам обращаться';
    if (phone.value.replace(/\D/g, '').length !== 11) return 'Проверьте номер телефона';
    if (!$('#fAgree').checked) return 'Нужно согласие на обработку данных';
  }
  return '';
};
form.addEventListener('submit', e => {
  e.preventDefault(); const m = check();
  if (m) { err.textContent = m; return; }
  if (step < 3) { go(step + 1); return; }
  const d = days[st.day];
  $('#doneText').textContent = st.name + ', ждём вас ' + d.said + ' в ' + st.time + '. Администратор перезвонит на ' + st.phone + ' и подтвердит запись.';
  go(4);
});
back.addEventListener('click', () => { if (step > 1) go(step - 1, true); });
go(1);

/* ---------- шапка, меню ---------- */
const top = $('#top'), burger = $('#burger'), menu = $('#menu');
const setMenu = open => { burger.setAttribute('aria-expanded', String(open)); menu.hidden = !open; root.style.overflow = open ? 'hidden' : ''; };
burger.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

/* ---------- появление при прокрутке ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
  if (e.target === ba) { baSeen = true; setTimeout(peek, 500); }
  e.target.querySelectorAll?.('.count').forEach(countUp);
}), { rootMargin: '0px 0px -10% 0px', threshold: .12 });
$$('.rv,.rv-img,.split,.stars,#quotes li,.score,.facts').forEach(el => io.observe(el));
io.observe(ba);
function countUp(el) {
  if (el.dataset.done) return; el.dataset.done = 1;
  const to = +el.dataset.to, dec = +el.dataset.dec || 0, t0 = performance.now(), dur = reduce ? 0 : 1600;
  const f = n => n.toFixed(dec).replace('.', ',');
  const tick = t => { const k = dur ? clamp((t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 4); el.textContent = f(to * e); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

/* активный пункт меню */
const links = $$('.nav a');
const secIo = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const id = { why: 'works', clinic: 'doctors', booking: 'reviews' }[e.target.id] || e.target.id;
  links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
}), { rootMargin: '-45% 0px -50% 0px' });
['hero', 'works', 'why', 'doctors', 'clinic', 'prices', 'reviews', 'booking', 'contacts'].forEach(id => secIo.observe(document.getElementById(id)));

/* панель на телефоне */
const mbar = $('#mbar'), hideFor = new Set();
const barIo = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? hideFor.add(e.target) : hideFor.delete(e.target)); mbar.classList.toggle('hide', hideFor.size > 0); }, { threshold: .1 });
[$('.hero-cta'), $('#booking'), $('.foot')].forEach(el => barIo.observe(el));

/* видимость историй */
new IntersectionObserver(es => { sVis = es[0].isIntersecting; }, { threshold: .4 }).observe(story);

/* карта: грузим, когда до неё долистали */
const box = $('#mapBox');
const mapIo = new IntersectionObserver(es => {
  if (!es[0].isIntersecting) return; mapIo.disconnect();
  // картинка карты вместо тяжёлого виджета: без рекламы и в 20 раз легче, по нажатию открывается Яндекс Карты
  const a = document.createElement('a'); a.className = 'map-link'; a.href = 'https://yandex.ru/maps/?pt=' + C.lon + ',' + C.lat + '&z=17&l=map'; a.target = '_blank'; a.rel = 'noopener';
  a.setAttribute('aria-label', 'Открыть на Яндекс Картах');
  const im = new Image(); im.alt = 'Карта: ' + C.fullName + ', ' + C.address; im.decoding = 'async';
  im.addEventListener('load', () => { im.classList.add('on'); box.classList.add('map-on'); });
  im.src = 'https://static-maps.yandex.ru/1.x/?ll=' + C.lon + ',' + C.lat + '&z=17&l=map&size=650,450&scale=2&pt=' + C.lon + ',' + C.lat + ',pm2dgm';
  a.appendChild(im); box.insertBefore(a, box.querySelector('.door'));
}, { rootMargin: '500px' });
mapIo.observe(box);

/* ---------- курсор и магнитные кнопки ---------- */
const cur = $('#cursor'), ptr = { x: innerWidth / 2, y: innerHeight / 2, cx: innerWidth / 2, cy: innerHeight / 2, k: 0, on: 0, nx: 0, ny: 0 };
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1;
  if (!fine) return;
  const t = e.target, drag = t.closest?.('#ba:not(.is-slot)'), big = t.closest?.('a,button,input,label');
  cur.classList.toggle('drag', !!drag); cur.classList.toggle('big', !drag && !!big);
  cur.firstChild.textContent = drag ? 'тяни' : '';
  cur.classList.toggle('dark', !!t.closest?.('.booking,.foot'));
}, { passive: true });
document.addEventListener('pointerleave', () => { ptr.on = 0; });
if (fine && !reduce) $$('.mag').forEach(b => {
  let tx = 0, ty = 0;
  b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect(), x = e.clientX - (r.left - tx) - r.width / 2, y = e.clientY - (r.top - ty) - r.height / 2;
    tx = x * .22; ty = y * .32; b.style.translate = tx.toFixed(1) + 'px ' + ty.toFixed(1) + 'px'; b.firstElementChild.style.translate = (x * .1).toFixed(1) + 'px ' + (y * .14).toFixed(1) + 'px';
  });
  b.addEventListener('pointerleave', () => { tx = ty = 0; b.style.translate = ''; b.firstElementChild.style.translate = ''; });
});

/* ---------- WebGL: фон и зуб ---------- */
const small = Math.min(innerWidth, innerHeight) < 600 || (navigator.hardwareConcurrency || 8) <= 4;
let water = null, tooth = null;
const toothCv = $('#toothGl'), toothImg = $('#toothImg');
const useImg = () => { tooth = null; toothCv.hidden = true; toothImg.hidden = false; };
try { water = new Water($('#bgGl'), small ? .4 : .5); } catch (e) { water = null; }
try { tooth = new Tooth(toothCv); tooth.load('img/tooth.webp', 'img/tooth-d.webp').catch(useImg); } catch (e) { useImg(); }
if (water) root.classList.add('gl');

// цвета светлых разделов (верх и низ экрана)
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const TONES = [[hex('#EDF4F2'), hex('#DCE9E5')], [hex('#E6EFEC'), hex('#D8E6E2')], [hex('#DDE9E5'), hex('#CDE0DA')], [hex('#E6EFEC'), hex('#D8E6E2')]];
const toneCur = TONES[0].map(c => c.slice());
const sections = $$('[data-tone]'), booking = $('#booking'), foot = $('.foot'), progress = $('#progress');
const anchors = [$('.a-hero'), $('.a-book')];

/* ---------- размеры ---------- */
let W = innerWidth, H = innerHeight, docH = 1, toothCss = 300, pinSpan = 0, mqHalf = 1;
const clinic = $('#clinic'), pinIn = $('.pin-in'), quotesUl = $('#quotes'), par = $$('[data-speed]'), docImg = $('.doc-big img'), gcards = $$('.gcard');
const layout = () => {
  W = innerWidth; H = innerHeight;
  water?.resize(W, H);
  toothCss = Math.max(...anchors.map(a => a.offsetWidth)) || 300;
  if (tooth) tooth.resize(toothCss, devicePixelRatio || 1); else toothImg.style.width = toothCss + 'px';
  // горизонтальная лента: высота раздела = её длина
  if (W > 760) { pinIn.style.transform = ''; pinSpan = Math.max(0, pinIn.scrollWidth - W); clinic.style.height = (H + pinSpan) + 'px'; }
  else { pinSpan = 0; clinic.style.height = ''; pinIn.style.transform = ''; }
  mqHalf = mq.scrollWidth / 3 || 1;
  docH = root.scrollHeight;
};
layout();
addEventListener('resize', () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 120); });
if (document.fonts) document.fonts.ready.then(layout);
addEventListener('load', layout);
new ResizeObserver(() => { docH = root.scrollHeight; }).observe(document.body);
// для проверки: ?y=2000 открывает страницу сразу на этой высоте
const shotY = new URLSearchParams(location.search).get('y');
if (shotY) { root.classList.remove('smooth'); history.scrollRestoration = 'manual'; addEventListener('load', () => setTimeout(() => scrollTo(0, /^#/.test(shotY) ? document.querySelector(shotY).offsetTop : +shotY), 50)); }

/* ---------- один общий цикл кадров: сначала всё измеряю, потом всё двигаю ---------- */
let last = performance.now(), lastY = scrollY, vel = 0, hidden = false, frameN = 0, slow = 0;
const tState = { x: -999, y: -999, s: 1, o: 0, a: -1, spin: 0, dark: 0 };
const loop = now => {
  requestAnimationFrame(loop);
  if (hidden) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now; frameN++;
  const t = now / 1000, y = scrollY, dy = y - lastY; lastY = y;
  vel = mix(vel, dy / Math.max(dt, .001), .12);
  if (dt > .034) slow++; else slow = Math.max(0, slow - .5);
  if (slow > 90 && tooth && tooth.q > .7) { tooth.q = .7; tooth.resize(toothCss, devicePixelRatio || 1); slow = 0; }

  // ----- чтение -----
  const bR = booking.getBoundingClientRect(), fR = foot.getBoundingClientRect();
  let act = -1, ar = null;
  for (let i = 0; i < anchors.length; i++) { const r = anchors[i].getBoundingClientRect(); if (r.width && r.bottom > -r.height * .3 && r.top < H + r.height * .3) { act = i; ar = r; break; } }
  let tone = 0;
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= H * .5 && r.bottom > H * .5) { tone = +s.dataset.tone; break; } }
  const qR = quotesUl.getBoundingClientRect(), qOff = quotesUl.offsetTop;
  const parY = par.map(el => qR.top + el.offsetTop - qOff + el.offsetHeight / 2);
  const dR = docImg.parentElement.getBoundingClientRect();
  const cR = clinic.getBoundingClientRect();
  const gX = pinSpan > 0 && cR.bottom > 0 && cR.top < H ? gcards.map(g => { const r = g.getBoundingClientRect(); return r.left + r.width / 2; }) : null;

  // ----- запись -----
  top.classList.toggle('scrolled', y > 24);
  if (Math.abs(dy) > 2 && menu.hidden) top.classList.toggle('hide', dy > 0 && y > H * .8);
  progress.style.transform = 'scaleX(' + clamp(y / Math.max(1, docH - H)).toFixed(4) + ')';
  top.classList.toggle('on-dark', (bR.top < 60 && bR.bottom > 30) || fR.top < 60);

  // бегущая строка: прокрутка разгоняет и разворачивает её
  if (!reduce) {
    if (Math.abs(vel) > 30) mqDir = vel > 0 ? -1 : 1;
    mqX += mqDir * (38 + Math.min(Math.abs(vel) * .35, 900)) * dt;
    if (mqX < -mqHalf) mqX += mqHalf; if (mqX > 0) mqX -= mqHalf;
    mq.style.transform = 'translate3d(' + mqX.toFixed(1) + 'px,0,0)';
  }

  // параллакс
  if (!reduce) {
    par.forEach((el, i) => { if (parY[i] < -400 || parY[i] > H + 400) return; el.style.translate = '0 ' + ((parY[i] - H / 2) * -+el.dataset.speed).toFixed(1) + 'px'; });
    if (dR.bottom > 0 && dR.top < H) docImg.style.transform = 'translate3d(0,' + (clamp((dR.top + dR.height / 2 - H / 2) / H, -1, 1) * -7 - 7).toFixed(2) + '%,0)';
  }

  // горизонтальная лента
  if (gX) {
    const k = clamp(-cR.top / Math.max(1, cR.height - H));
    pinIn.style.transform = 'translate3d(' + (-k * pinSpan).toFixed(1) + 'px,0,0)';
    if (!reduce) gcards.forEach((g, i) => { if (gX[i] < -600 || gX[i] > W + 600) return; g.firstChild.firstChild.style.transform = 'translate3d(' + (clamp((gX[i] - W / 2) / W, -1, 1) * -7 - 7).toFixed(2) + '%,0,0)'; });
  }

  // подвал: слово заливается светом
  if (fR.top < H) foot.style.setProperty('--fill', (clamp((H - fR.top) / (fR.height * .9)) * 100).toFixed(1) + '%');

  // истории
  if (sVis && !sHold && !reduce) {
    sT += dt * 1000; const k = clamp(sT / STORY_MS); barEls[si].firstChild.style.transform = 'scaleX(' + k.toFixed(4) + ')';
    if (k >= 1) { barEls[si].classList.add('done'); showStory(si + 1); }
  }

  // до/после: шторка сама качнётся, чтобы было понятно, что её можно тянуть
  if (sweep) {
    const k = clamp((now - sweep.t0) / 1900), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    setP(50 + Math.sin(e * Math.PI * 2) * 28 * (1 - k * .2)); if (k >= 1) { sweep = null; setP(50); }
  }

  // курсор
  ptr.cx = mix(ptr.cx, ptr.x, 1 - Math.exp(-dt * 18)); ptr.cy = mix(ptr.cy, ptr.y, 1 - Math.exp(-dt * 18)); ptr.k = mix(ptr.k, ptr.on, 1 - Math.exp(-dt * 3));
  ptr.nx = mix(ptr.nx, ptr.on ? ptr.x / W * 2 - 1 : 0, 1 - Math.exp(-dt * 4)); ptr.ny = mix(ptr.ny, ptr.on ? 1 - ptr.y / H * 2 : 0, 1 - Math.exp(-dt * 4));
  if (fine) cur.style.transform = 'translate3d(' + ptr.cx.toFixed(1) + 'px,' + ptr.cy.toFixed(1) + 'px,0)';

  // зуб живёт у видимого якоря и приплывает к нему с лёгкой инерцией
  const el = tooth ? toothCv : toothImg;
  if (act >= 0) {
    const cx = ar.left + ar.width / 2, cy0 = ar.top + ar.height / 2, cy = H / 2 + (cy0 - H / 2) * 1.18, s = ar.width / toothCss;
    if (tState.a !== act || tState.o < .02) { tState.x = cx; tState.y = cy + (reduce ? 0 : 50); tState.s = s; tState.spin = reduce ? 0 : (act ? -.9 : .9); }
    tState.a = act; const e = 1 - Math.exp(-dt * 7);
    tState.x = mix(tState.x, cx, e); tState.y = mix(tState.y, cy, e); tState.s = mix(tState.s, s, e);
    tState.o = root.classList.contains('still') ? 1 : mix(tState.o, 1, 1 - Math.exp(-dt * 2.6));
  } else tState.o = mix(tState.o, 0, 1 - Math.exp(-dt * 6));
  tState.spin *= Math.exp(-dt * 1.6); toothJoy *= Math.exp(-dt * 1.1);
  tState.dark = mix(tState.dark, tState.a === 1 ? 1 : 0, 1 - Math.exp(-dt * 3));
  const bob = reduce ? 0 : Math.sin(t * .9) * .035 + Math.sin(t * 2.2) * .008;
  if (tState.o > .01 && (tooth ? tooth.ready : true)) {
    el.style.opacity = Math.min(1, tState.o).toFixed(3);
    const sz = toothCss * tState.s;
    el.style.transform = 'translate3d(' + (tState.x - sz / 2).toFixed(1) + 'px,' + (tState.y - sz / 2).toFixed(1) + 'px,0) scale(' + tState.s.toFixed(4) + ')';
    if (tooth) {
      const sp = reduce ? 0 : 1, pk = fine ? ptr.k : 0;
      tooth.frame({
        yaw: sp * (Math.sin(t * .45) * .34 + ptr.nx * .3 * pk + tState.spin + Math.sin(toothJoy * 14) * toothJoy * .6 + clamp(vel / 4000, -.25, .25)),
        pitch: sp * (Math.cos(t * .37) * .07 - ptr.ny * .16 * pk), roll: sp * Math.sin(t * .31) * .06,
        bob, scale: .9 + .1 * Math.min(1, tState.o) + toothJoy * .08,
        lx: mix(Math.sin(t * .4) * .7, ptr.nx, pk), ly: mix(.3 + Math.cos(t * .33) * .3, ptr.ny, pk),
        dark: tState.dark, fade: 1
      });
    } else if (!reduce) toothImg.style.translate = '0 ' + (bob * -80).toFixed(1) + 'px';
  } else el.style.opacity = '0';

  // фон
  if (water && (!small || frameN % 2 === 0)) {
    const tt = TONES[tone] || TONES[0], ke = 1 - Math.exp(-dt * 3);
    for (let j = 0; j < 2; j++) for (let c = 0; c < 3; c++) toneCur[j][c] = mix(toneCur[j][c], tt[j][c], ke);
    const sz = toothCss * tState.s;
    water.frame({
      t: reduce ? 20 : t, scroll: y, a: toneCur[0], b: toneCur[1],
      dark1: bR.bottom > -300 && bR.top < H + 300 ? bR : null, dark2: fR.top < H + 300 ? { top: fR.top, bottom: fR.bottom + 600 } : null,
      px: ptr.cx, py: ptr.cy, pk: fine ? ptr.k : 0,
      tx: tState.x, ty: tState.y, tr: sz * .5, to: clamp(tState.o) * (tState.a >= 0 ? 1 : 0), td: tState.dark
    });
  }
};
document.addEventListener('visibilitychange', () => { hidden = document.hidden; last = performance.now(); });
requestAnimationFrame(loop);

