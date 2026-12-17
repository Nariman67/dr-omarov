import { Bg, Tooth } from './gl.js';

const C = window.CLINIC, S = window.SERVICES, R = window.REASONS, DOC = window.DOCTORS,
  G = window.GALLERY, P = window.PRICES, V = window.REVIEWS;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;
if (!reduce) root.classList.add('smooth');
const still = /[?&]still/.test(location.search); // для картинки-превью: всё сразу на местах
if (still) root.classList.add('still');
let toothJoy = 0; // зуб радостно качнётся, когда заявка отправлена

const ICONS = {
  calm: '<circle cx="24" cy="24" r="18"/><path d="M16 27c2.5 4.5 13.5 4.5 16 0"/><path d="M17.5 19.5h3M27.5 19.5h3"/>',
  shield: '<path d="M24 5l15 6v11c0 10-6.5 17-15 21C15.5 39 9 32 9 22V11z"/><path d="M17 24l5 5 9-10"/>',
  spark: '<path d="M24 5v8M24 35v8M5 24h8M35 24h8"/><path d="M24 15l2.8 6.2L33 24l-6.2 2.8L24 33l-2.8-6.2L15 24l6.2-2.8z"/>',
  kid: '<path d="M16 8C9 8 6 13.5 7 20c1 6 4 9 6 15 1.3 4 1.5 8 4.5 8s3-6 5-9c1-1.6 2-2 2-2s1 .4 2 2c2 3 2 9 5 9s3.2-4 4.5-8c2-6 5-9 6-15 1-6.5-2-12-9-12-4 0-6 2-8.5 2S20 8 16 8z"/>',
  coin: '<circle cx="24" cy="24" r="18"/><path d="M20 34V15h6.5a5 5 0 010 10H17M17 29.5h11"/>'
};

/* ---------- данные клиники ---------- */
C.hoursShort = C.open + '–' + C.close;
C.cityline = C.city + ', ' + C.address.replace(/^ул\.\s*/, '');
$$('[data-c]').forEach(el => { const v = C[el.dataset.c]; if (v != null) el.textContent = v; });
$$('[data-tel]').forEach(a => { a.href = 'tel:' + C.phone; if (/^\+7/.test(a.textContent.trim())) a.textContent = C.phoneText; });
$$('[data-link]').forEach(a => { a.href = C.links[a.dataset.link] || '#'; });
if (!C.demo) $$('[data-demo]').forEach(e => e.remove());

// открыто ли сейчас (время Каспийска = Москва)
(() => {
  const el = $('#status'); let h = new Date().getHours();
  try { const p = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()); h = +p.find(x => x.type === 'hour').value; } catch (e) { }
  const open = h >= C.open && h < C.close, t = n => (n < 10 ? '0' : '') + n + ':00';
  el.querySelector('span').textContent = open ? 'Открыто до ' + t(C.close) : 'Откроемся ' + (h < C.open ? 'в ' : 'завтра в ') + t(C.open);
  el.classList.toggle('closed', !open);
})();

/* ---------- кнопки: надпись прокручивается при наведении ---------- */
const setBtn = (b, text) => { const s = b.querySelector(':scope>span'); if (s) s.innerHTML = '<span data-t="' + esc(text) + '">' + esc(text) + '</span>'; };
$$('.btn').forEach(b => { const s = b.querySelector(':scope>span'); if (s) setBtn(b, s.textContent.trim()); });

/* ---------- заголовки: слова выезжают из-под маски ---------- */
const splitWords = el => {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', words.join(' '));
  el.innerHTML = words.map((w, i) => '<span class="w" aria-hidden="true"><span style="transition-delay:' + (i * 75) + 'ms">' + esc(w) + '</span></span>').join(' ');
};
$$('.split').forEach(splitWords);

/* ---------- первый экран ---------- */
[['.hero-chip', 0], ['.hero-lead', .28], ['.hero-cta', .38]].forEach(([s, d]) => { const el = $(s); el.classList.add('intro'); el.style.setProperty('--d', d + 's'); });
$$('.hc').forEach((el, i) => { el.classList.add('hc-in'); el.style.setProperty('--d', (.6 + (i % 2) * .14) + 's'); });
let started = false;
const start = () => {
  if (started) return; started = true;
  setTimeout(() => { document.body.classList.add('ready'); setTimeout(() => $$('.hc .count').forEach(countUp), still ? 0 : 700); }, still ? 0 : 80);
};
if (still) start(); else { (document.fonts ? document.fonts.ready : Promise.resolve()).then(start); setTimeout(start, 1400); }

/* ---------- сегменты с бегунком ---------- */
const segs = [];
const seg = el => {
  const ind = el.querySelector('.seg-ind');
  const o = {
    el, move(btn, instant) {
      if (!btn) { ind.style.opacity = '0'; return; }
      ind.style.opacity = '1';
      if (instant) ind.style.transition = 'none';
      ind.style.left = btn.offsetLeft + 'px'; ind.style.width = btn.offsetWidth + 'px';
      if (instant) { void ind.offsetWidth; ind.style.transition = ''; }
      if (el.scrollWidth > el.clientWidth + 2) el.scrollTo({ left: btn.offsetLeft - (el.clientWidth - btn.offsetWidth) / 2, behavior: instant || reduce ? 'auto' : 'smooth' });
    },
    sync() { o.move(el.querySelector('[aria-selected=true]'), true); }
  };
  segs.push(o); return o;
};

/* ---------- услуги и «до/после» ---------- */
const svcList = $('#svcList');
svcList.insertAdjacentHTML('beforeend', S.map((s, i) => '<button type="button" role="tab" aria-selected="' + (i === 0) + '" data-i="' + i + '">' + esc(s.name) + '</button>').join(''));
const svcSeg = seg(svcList);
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
  if (!first && !reduce) ba.classList.add('swap');
  if (s.cases) {
    const c = s.cases[k];
    await Promise.all([load(c.b), load(c.a), new Promise(f => setTimeout(f, first || reduce ? 0 : 260))]);
    if (svc !== i || kase !== k) return;
    baB.src = c.b; baA.src = c.a; baSlot.hidden = true; ba.classList.remove('is-slot');
    $('#baCap').textContent = c.cap; $('#baSrc').hidden = false;
    $('#baCases').innerHTML = s.cases.length > 1 ? s.cases.map((x, j) => '<button type="button" aria-label="Работа ' + (j + 1) + '" aria-pressed="' + (j === k) + '" data-k="' + j + '" style="background-image:url(' + x.a + ')"></button>').join('') : '';
  } else {
    await Promise.all([load(s.slot), new Promise(f => setTimeout(f, first || reduce ? 0 : 260))]);
    if (svc !== i) return;
    $('#slotImg').src = s.slot; baSlot.hidden = false; ba.classList.add('is-slot');
    $('#baCap').textContent = s.name; $('#baSrc').hidden = true; $('#baCases').innerHTML = '';
  }
  requestAnimationFrame(() => ba.classList.remove('swap'));
  if (s.cases && baSeen && !first) peek();
};
const showSvc = (i, first) => {
  if (i === svc) return; svc = i;
  const btns = $$('#svcList button');
  btns.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
  svcSeg.move(btns[i], first);
  if (first || reduce) fillInfo(S[i]);
  else { info.classList.add('swap'); setTimeout(() => { fillInfo(S[i]); info.classList.remove('swap'); }, 320); }
  showCase(i, 0, first);
};
const peek = () => { if (!reduce && !baDrag) sweep = { t0: performance.now() }; };
svcList.addEventListener('click', e => { const b = e.target.closest('button'); if (b) showSvc(+b.dataset.i); });
svcList.addEventListener('keydown', e => {
  if (!/Arrow(Left|Right)/.test(e.key)) return; e.preventDefault();
  const n = (svc + (e.key === 'ArrowLeft' ? -1 : 1) + S.length) % S.length; showSvc(n); $$('#svcList button')[n].focus();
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

/* ---------- почему возвращаются: по две карточки слева и справа от рейтинга ---------- */
const qcard = (r, i) => '<article class="card q-card rv" style="--d:' + (.12 + (i % 2) * .1) + 's"><span class="q-ic"><svg viewBox="0 0 48 48" aria-hidden="true">' + ICONS[r.icon] + '</svg></span><h3>' + esc(r.title) + '</h3><q>' + esc(r.quote) + '</q><small>' + esc(r.who) + '</small></article>';
$('#whyL').innerHTML = R.slice(0, 2).map(qcard).join('');
$('#whyR').innerHTML = R.slice(2, 4).map(qcard).join('');

/* ---------- врачи: главный в центре ---------- */
const docOrder = DOC.length >= 3 ? [DOC[1], DOC[0], DOC[2]] : DOC;
$('#docs').innerHTML = docOrder.map(d => '<article class="card doc rv' + (d.img ? ' main' : '') + '" style="--d:' + (d.img ? 0 : .14) + 's"><div class="doc-ph">' +
  (d.img ? '<img src="' + esc(d.img) + '" alt="' + esc(d.name) + '" loading="lazy" width="760" height="988">'
    : '<div class="mono"><svg viewBox="-8 -8 116 122" aria-hidden="true"><use href="#tooth"/></svg><span>' + esc(d.initial) + '</span></div>' + (C.demo ? '<span class="mono-note">фото добавим</span>' : '')) +
  '</div><h3>' + esc(d.name) + '</h3><p class="role">' + esc(d.role) + '</p><ul class="tags">' + d.tags.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
  '<p class="dq">«' + esc(d.quote) + '»<small>' + esc(d.who) + '</small></p></article>').join('');

/* ---------- клиника: карусель по кругу ---------- */
const cf = $('#cf'), N = G.length, cfCap = $('#cfCap');
cf.innerHTML = G.map(g => '<figure class="cf-item"><img src="' + esc(g.img) + '" alt="' + esc(g.cap) + '" loading="lazy" draggable="false"></figure>').join('');
const cfItems = [...cf.children];
let cfPos = 0, cfTarget = 0, cfDrag = null, cfHover = false, cfVis = false, cfIdle = 0, cfShown = -1, cfDirty = true;
const wrapD = d => { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
const cfIndex = () => ((Math.round(cfPos) % N) + N) % N;
const cfRender = () => {
  cfItems.forEach((el, i) => {
    const d = wrapD(i - cfPos), a = Math.abs(d);
    if (a > 3.3) { el.style.visibility = 'hidden'; return; }
    el.style.visibility = '';
    const x = Math.sign(d) * (a < 1 ? a * .64 : .64 + (a - 1) * .4) * 100, s = 1 - Math.min(a, 3) * .13, ry = -clamp(d, -1.5, 1.5) * 22;
    el.style.transform = 'translateX(' + x.toFixed(2) + '%) scale(' + s.toFixed(4) + ') rotateY(' + ry.toFixed(2) + 'deg)';
    el.style.zIndex = String(100 - Math.round(a * 10));
    el.style.opacity = clamp(1.75 - a * .55).toFixed(3);
    el.style.setProperty('--dim', clamp(a * .3, 0, .8).toFixed(3));
  });
  const k = cfIndex();
  if (k !== cfShown) {
    const set = () => { cfCap.innerHTML = '<span><small>' + String(k + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0') + '</small>' + esc(G[k].cap) + '</span>'; cfCap.classList.remove('swap'); };
    if (cfShown < 0 || reduce) set(); else { cfCap.classList.add('swap'); clearTimeout(cfRender.t); cfRender.t = setTimeout(set, 220); }
    cfShown = k;
  }
};
const cfGo = n => { cfTarget = Math.round(cfTarget) + n; cfIdle = 0; };
$('#cfPrev').addEventListener('click', () => cfGo(-1));
$('#cfNext').addEventListener('click', () => cfGo(1));
cf.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') cfGo(-1); if (e.key === 'ArrowRight') cfGo(1); });
cf.addEventListener('pointerenter', () => { cfHover = true; });
cf.addEventListener('pointerleave', () => { cfHover = false; });
cf.addEventListener('pointerdown', e => {
  cfDrag = { x0: e.clientX, p0: cfPos, w: cfItems[0].offsetWidth || 300, moved: 0 };
  cf.setPointerCapture(e.pointerId); cf.classList.add('grab'); cfIdle = 0;
});
cf.addEventListener('pointermove', e => {
  if (!cfDrag) return; const dx = e.clientX - cfDrag.x0; cfDrag.moved = Math.max(cfDrag.moved, Math.abs(dx));
  cfPos = cfTarget = cfDrag.p0 - dx / (cfDrag.w * .64); cfDirty = true;
});
const cfUp = e => {
  if (!cfDrag) return; const dx = e.clientX - cfDrag.x0;
  if (cfDrag.moved < 6) {
    const hit = e.target.closest?.('.cf-item');
    if (hit) cfTarget = Math.round(cfPos + wrapD(cfItems.indexOf(hit) - cfPos));
  } else {
    let n = Math.round(cfPos);
    if (n === Math.round(cfDrag.p0) && Math.abs(dx) > 40) n += dx < 0 ? 1 : -1;
    cfTarget = n;
  }
  cfDrag = null; cf.classList.remove('grab');
};
cf.addEventListener('pointerup', cfUp); cf.addEventListener('pointercancel', cfUp);
cfRender();

/* ---------- цены ---------- */
const cats = $('#cats'), plist = $('#plist'), pq = $('#priceQ');
cats.insertAdjacentHTML('beforeend', P.map((c, i) => '<button type="button" role="tab" aria-selected="' + (i === 1) + '" data-i="' + i + '">' + esc(c.name) + '</button>').join(''));
const catSeg = seg(cats);
let pcat = 1, pAll = false;
const PMAX = 8, pmore = $('#pMore');
const prow = (it, i, cat) => '<li style="animation-delay:' + Math.min(i * 30, 450) + 'ms"><span>' + esc(it[0]) + (cat ? ' <small>· ' + esc(cat) + '</small>' : '') + '</span><b>' + esc(it[1]) + '</b></li>';
const renderPrices = instant => {
  const s = pq.value.trim().toLowerCase(), btns = [...cats.querySelectorAll('button')];
  let rows = [];
  if (s) {
    P.forEach(c => c.items.forEach(it => { if (it[0].toLowerCase().includes(s)) rows.push([it, c.name]); }));
    btns.forEach(b => b.setAttribute('aria-selected', 'false')); catSeg.move(null);
  } else {
    btns.forEach(b => b.setAttribute('aria-selected', String(+b.dataset.i === pcat))); catSeg.move(btns[pcat], instant);
    rows = P[pcat].items.map(it => [it]);
  }
  const cut = !pAll && rows.length > PMAX + 2;
  plist.innerHTML = rows.length ? (cut ? rows.slice(0, PMAX) : rows).map((r, i) => prow(r[0], i, r[1])).join('') : '<li class="none">Не нашли такую услугу. Спросите на осмотре, он бесплатный.</li>';
  pmore.hidden = !cut; if (cut) setBtn(pmore, 'Показать все, ещё ' + (rows.length - PMAX));
};
pmore.addEventListener('click', () => { pAll = true; renderPrices(); });
cats.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pcat = +b.dataset.i; pAll = false; pq.value = ''; renderPrices(); });
pq.addEventListener('input', () => renderPrices());
renderPrices(true);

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
  sq.innerHTML = '<span>«' + r.text.split(' ').map((w, k) => '<span class="w" style="transition-delay:' + Math.min(k * 26, 650) + 'ms">' + esc(w) + '</span>').join(' ') + '»</span>';
  $('#storyWho').innerHTML = '<b>' + esc(r.who) + '</b>' + esc(r.src + ', ' + r.date);
  barEls.forEach((b, k) => { b.classList.toggle('done', k < si); b.firstChild.style.transform = k < si ? '' : 'scaleX(0)'; });
  requestAnimationFrame(() => requestAnimationFrame(() => sq.classList.add('on')));
};
$('#sPrev').addEventListener('click', () => showStory(si - 1));
$('#sNext').addEventListener('click', () => showStory(si + 1));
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
for (let k = 0; days.length < 6; k++) {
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
const stepLis = $$('#steps li');
function go(n, isBack) {
  step = n;
  $$('.step').forEach(s => { const on = +s.dataset.step === n; s.classList.toggle('on', on); s.classList.toggle('back', on && !!isBack); });
  stepLis.forEach((li, k) => { const ok = k + 1 < n; li.classList.toggle('on', k + 1 === n); li.classList.toggle('ok', ok); li.firstChild.textContent = ok ? '✓' : String(k + 1); });
  // на первом шаге кнопок нет: выбор услуги сам ведёт дальше; потом «Назад» и «Дальше» зеркально
  setBtn(next, n === 3 ? 'Отправить заявку' : 'Дальше');
  $('#bookNav').hidden = n === 1 || n >= 4; err.textContent = '';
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
$$('.sec-head').forEach(h => [...h.children].forEach((el, i) => { if (el.classList.contains('rv')) el.style.setProperty('--d', (i * .1) + 's'); }));
function countUp(el) {
  if (el.dataset.done) return; el.dataset.done = 1;
  const to = +el.dataset.to, dec = +el.dataset.dec || 0, t0 = performance.now(), dur = reduce || still ? 0 : 1600;
  const f = n => n.toFixed(dec).replace('.', ',');
  const tick = t => { const k = dur ? clamp((t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 4); el.textContent = f(to * e); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); io.unobserve(e.target);
  if (e.target === ba) { baSeen = true; setTimeout(peek, 600); }
  e.target.querySelectorAll?.('.count').forEach(countUp);
}), { rootMargin: '0px 0px -8% 0px', threshold: .1 });
$$('.rv,.split').forEach(el => io.observe(el));
io.observe(ba);
if (still) $$('.rv,.split').forEach(el => el.classList.add('in'));

/* активный пункт меню */
const links = $$('.nav a');
const secIo = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const id = { why: 'works', clinic: 'doctors' }[e.target.id] || e.target.id;
  links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
}), { rootMargin: '-45% 0px -50% 0px' });
['hero', 'works', 'why', 'doctors', 'clinic', 'prices', 'reviews', 'booking', 'contacts'].forEach(id => secIo.observe(document.getElementById(id)));

/* панель на телефоне прячется, когда кнопки и так на экране */
const mbar = $('#mbar'), hideFor = new Set();
const barIo = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? hideFor.add(e.target) : hideFor.delete(e.target)); mbar.classList.toggle('hide', hideFor.size > 0); }, { threshold: .1 });
[$('.hero-cta'), $('#booking'), $('.foot')].forEach(el => barIo.observe(el));

new IntersectionObserver(es => { sVis = es[0].isIntersecting; }, { threshold: .4 }).observe(story);
new IntersectionObserver(es => { cfVis = es[0].isIntersecting; }, { threshold: .35 }).observe(cf);

/* карта: картинка вместо тяжёлого виджета (без рекламы), по нажатию открываются Яндекс Карты */
const box = $('#mapBox');
const mapIo = new IntersectionObserver(es => {
  if (!es[0].isIntersecting) return; mapIo.disconnect();
  const a = document.createElement('a'); a.className = 'map-link'; a.href = 'https://yandex.ru/maps/?pt=' + C.lon + ',' + C.lat + '&z=17&l=map'; a.target = '_blank'; a.rel = 'noopener';
  a.setAttribute('aria-label', 'Открыть на Яндекс Картах');
  const im = new Image(); im.alt = 'Карта: ' + C.fullName + ', ' + C.address; im.decoding = 'async';
  im.style.cssText = 'width:100%;height:100%;object-fit:cover';
  im.addEventListener('load', () => { im.classList.add('on'); box.querySelector('.ph')?.remove(); });
  im.src = 'https://static-maps.yandex.ru/1.x/?ll=' + C.lon + ',' + C.lat + '&z=17&l=map&size=600,450&scale=2&pt=' + C.lon + ',' + C.lat + ',pm2dgm';
  a.appendChild(im); box.appendChild(a);
}, { rootMargin: '500px' });
mapIo.observe(box);

/* ---------- указатель: подсветка кнопок и карточек, магнитные кнопки ---------- */
const ptr = { x: innerWidth / 2, y: innerHeight / 2, k: 0, on: 0, nx: 0, ny: 0 };
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1;
  const b = e.target.closest?.('.btn,.card');
  if (b) {
    const r = b.getBoundingClientRect(), x = (e.clientX - r.left).toFixed(0) + 'px', y = (e.clientY - r.top).toFixed(0) + 'px';
    if (b.classList.contains('btn')) { b.style.setProperty('--bx', x); b.style.setProperty('--by', y); }
    else { b.style.setProperty('--mx', x); b.style.setProperty('--my', y); }
  }
}, { passive: true });
document.addEventListener('pointerleave', () => { ptr.on = 0; });
if (fine && !reduce) $$('.mag').forEach(b => {
  let tx = 0, ty = 0;
  b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect(), x = e.clientX - (r.left - tx) - r.width / 2, y = e.clientY - (r.top - ty) - r.height / 2;
    tx = x * .2; ty = y * .3; b.style.translate = tx.toFixed(1) + 'px ' + ty.toFixed(1) + 'px';
    if (b.firstElementChild) b.firstElementChild.style.translate = (x * .08).toFixed(1) + 'px ' + (y * .12).toFixed(1) + 'px';
  });
  b.addEventListener('pointerleave', () => { tx = ty = 0; b.style.translate = ''; if (b.firstElementChild) b.firstElementChild.style.translate = ''; });
});

/* ---------- WebGL: фон и зуб ---------- */
const small = Math.min(innerWidth, innerHeight) < 600 || (navigator.hardwareConcurrency || 8) <= 4;
let bg = null, tooth = null;
const toothCv = $('#toothGl'), toothImg = $('#toothImg');
const useImg = () => { tooth = null; toothCv.hidden = true; toothImg.hidden = false; layout(); };
try { bg = new Bg($('#bgGl'), small ? .4 : .5); } catch (e) { bg = null; }
try { if (still) throw 0; tooth = new Tooth(toothCv); tooth.load('img/tooth.webp', 'img/tooth-d.webp').catch(useImg); } catch (e) { tooth = null; toothCv.hidden = true; toothImg.hidden = false; }
if (bg) root.classList.add('gl');
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const TOP = hex('#10264F'), BOT = hex('#050C1A');
const booking = $('#booking'), foot = $('.foot'), orn = $('#orn');

/* ---------- гирлянда: провод провисает между точками, огоньки мерцают волной от центра ---------- */
const gar = $('#garland');
function buildGarland() {
  const w = gar.parentNode.clientWidth || innerWidth, n = w < 720 ? 2 : 3, sag = w < 720 ? 92 : 132, y0 = -8, step = w < 720 ? 34 : 44;
  let d = '', bulbs = '';
  for (let i = 0; i < n; i++) {
    const x0 = w * i / n, x1 = w * (i + 1) / n, cx = (x0 + x1) / 2, cy = y0 + sag * 2;
    d += 'M' + x0.toFixed(1) + ' ' + y0 + 'Q' + cx.toFixed(1) + ' ' + cy + ' ' + x1.toFixed(1) + ' ' + y0;
    const m = Math.max(4, 2 * Math.round((x1 - x0) / step / 2));
    for (let k = 1; k < m; k++) {
      const t = k / m, u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y0;
      if (y < 6) continue;
      const dist = Math.abs(x - w / 2) / (w / 2);
      bulbs += '<g class="b" style="--d:' + (-dist * 2.4).toFixed(2) + 's" transform="translate(' + x.toFixed(1) + ' ' + (y + 6).toFixed(1) + ')"><circle r="18" fill="url(#bulbG)"/><path d="M0-7V-3" stroke="rgba(226,184,101,.7)" stroke-width="1.4"/><circle r="4.4" fill="' + (k % 2 ? '#FFD887' : '#FFF6E2') + '"/><circle r="1.6" cx="-1.2" cy="-1.2" fill="#fff"/></g>';
    }
  }
  gar.setAttribute('viewBox', '0 0 ' + w + ' 240');
  gar.innerHTML = '<defs><radialGradient id="bulbG"><stop offset="0" stop-color="#FFD98A" stop-opacity=".9"/><stop offset=".35" stop-color="#FFC861" stop-opacity=".28"/><stop offset="1" stop-color="#FFC861" stop-opacity="0"/></radialGradient></defs><path class="wire" d="' + d + '"/>' + bulbs;
}

/* ---------- снег: мягкие хлопья, ближние крупнее и быстрее, при прокрутке плывут с глубиной ---------- */
const snowCv = $('#snow'), sctx = snowCv.getContext('2d');
const flakeImg = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return c; })();
let flakes = [], sW = 0, sH = 0, sDpr = 1;
const mkFlake = (f, top) => {
  const z = Math.random(), big = Math.random() < .06;
  return Object.assign(f || {}, { x: Math.random() * sW, y: top ? -20 - Math.random() * 60 : Math.random() * sH, z, r: big ? 6 + Math.random() * 7 : 1 + z * z * 2.6, a: big ? .1 + Math.random() * .1 : .3 + z * .55, vy: (big ? 46 : 14) + z * 38, ph: Math.random() * 6.28, sw: 6 + Math.random() * 18, sf: .3 + Math.random() * .7 });
};
function snowSize() {
  sDpr = Math.min(devicePixelRatio || 1, 1.5); sW = innerWidth; sH = innerHeight;
  snowCv.width = Math.round(sW * sDpr); snowCv.height = Math.round(sH * sDpr);
  const n = reduce ? 0 : Math.round(Math.min(small ? 70 : 150, sW * sH / 8000));
  while (flakes.length < n) flakes.push(mkFlake(null, false)); flakes.length = n;
}

/* ---------- отсчёт до Нового года (время Каспийска) ---------- */
const cdEnd = new Date('2027-01-01T00:00:00+03:00').getTime();
const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d >= 2 && d <= 4 && (h < 10 || h >= 20) ? b : c; };
const cdB = ['#cdD', '#cdH', '#cdM', '#cdS'].map(s => $(s)), cdW = [['день', 'дня', 'дней'], ['час', 'часа', 'часов'], ['минута', 'минуты', 'минут'], ['секунда', 'секунды', 'секунд']];
let cdLast = -1;
const cdTick = () => {
  const ms = cdEnd - Date.now(), s = Math.floor(ms / 1000);
  if (s === cdLast) return; cdLast = s;
  if (ms <= 0) { $('#cdK').textContent = 'С Новым годом!'; $('#cdRow').hidden = true; return; }
  [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => { cdB[i].textContent = String(v).padStart(2, '0'); cdB[i].nextElementSibling.textContent = plural(v, ...cdW[i]); });
};
cdTick();
const anchors = [$('.a-hero'), $('.a-book')];
const hcs = $$('.hc'), hcDep = hcs.map(el => +el.dataset.depth > 0 ? 1 : .55), hcPh = hcs.map((el, i) => (i % 2) * 1.7);

/* ---------- размеры ---------- */
let W = innerWidth, H = innerHeight, docH = 1, toothCss = 300;
function layout() {
  W = innerWidth; H = innerHeight;
  bg?.resize(W, H);
  toothCss = Math.max(...anchors.map(a => a.offsetWidth)) || 300;
  if (tooth) tooth.resize(toothCss, devicePixelRatio || 1); else toothImg.style.width = toothCss + 'px';
  orn.style.width = orn.style.height = toothCss + 'px';
  buildGarland(); snowSize();
  segs.forEach(s => s.sync());
  docH = root.scrollHeight;
}
layout();
addEventListener('resize', () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 120); });
if (document.fonts) document.fonts.ready.then(layout);
addEventListener('load', layout);
new ResizeObserver(() => { docH = root.scrollHeight; }).observe(document.body);
// для проверки: ?y=2000 или ?y=%23works открывает страницу сразу на этом месте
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
  const fR = foot.getBoundingClientRect();
  let act = -1, ar = null;
  for (let i = 0; i < anchors.length; i++) { const r = anchors[i].getBoundingClientRect(); if (r.width && r.bottom > -r.height * .3 && r.top < H + r.height * .3) { act = i; ar = r; break; } }
  const lastR = act < 0 && tState.a >= 0 && tState.o > .01 ? anchors[tState.a].getBoundingClientRect() : null; // уходящий зуб едет вместе со своим местом

  // ----- запись -----
  top.classList.toggle('scrolled', y > 24);
  if (Math.abs(dy) > 2 && menu.hidden) top.classList.toggle('hide', dy > 0 && y > H * .8);
  cdTick();

  // снег
  if (flakes.length) {
    sctx.setTransform(sDpr, 0, 0, sDpr, 0, 0); sctx.clearRect(0, 0, sW, sH);
    const sdy = clamp(dy, -240, 240);
    for (const f of flakes) {
      f.y += f.vy * dt - sdy * (.1 + f.z * .45);
      if (f.y > sH + 30) mkFlake(f, true); else if (f.y < -90) f.y = sH + 20;
      const x = f.x + Math.sin(t * f.sf + f.ph) * f.sw;
      sctx.globalAlpha = f.a; sctx.drawImage(flakeImg, x - f.r * 2, f.y - f.r * 2, f.r * 4, f.r * 4);
    }
  }

  // указатель
  ptr.k = mix(ptr.k, ptr.on, 1 - Math.exp(-dt * 3));
  ptr.nx = mix(ptr.nx, ptr.on ? ptr.x / W * 2 - 1 : 0, 1 - Math.exp(-dt * 4)); ptr.ny = mix(ptr.ny, ptr.on ? 1 - ptr.y / H * 2 : 0, 1 - Math.exp(-dt * 4));

  // карточки вокруг зуба: плавают парами, зеркально
  if (!reduce && y < H * 1.3) {
    const pk = fine ? ptr.k : 0;
    hcs.forEach((el, i) => {
      const d = hcDep[i], bobY = Math.sin(t * .8 + hcPh[i]) * 5 * d;
      el.style.translate = (ptr.nx * 12 * d * pk).toFixed(1) + 'px ' + (bobY - ptr.ny * 8 * d * pk - y * .07 * d).toFixed(1) + 'px';
    });
  }

  // клиника: карусель
  if (!cfDrag) {
    if (cfVis && !cfHover && !reduce && !still) { cfIdle += dt; if (cfIdle > 4.5) cfGo(1); }
    const np = Math.abs(cfTarget - cfPos) < .0005 ? cfTarget : mix(cfPos, cfTarget, 1 - Math.exp(-dt * (reduce ? 60 : 7)));
    if (np !== cfPos) { cfPos = np; cfDirty = true; }
  }
  if (cfDirty) { cfRender(); cfDirty = false; }

  // подвал: слово заливается светом
  if (fR.top < H) foot.style.setProperty('--fill', (clamp((H - fR.top) / (fR.height * .85)) * 114).toFixed(1) + '%');

  // истории
  if (sVis && !sHold && !reduce && !still) {
    sT += dt * 1000; const k = clamp(sT / STORY_MS); barEls[si].firstChild.style.transform = 'scaleX(' + k.toFixed(4) + ')';
    if (k >= 1) { barEls[si].classList.add('done'); showStory(si + 1); }
  }

  // до/после: шторка сама качнётся, чтобы было понятно, что её можно тянуть
  if (sweep) {
    const k = clamp((now - sweep.t0) / 1900), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    setP(50 + Math.sin(e * Math.PI * 2) * 26); if (k >= 1) { sweep = null; setP(50); }
  }

  // зуб живёт у видимого якоря и приплывает к нему с лёгкой инерцией
  const el = tooth ? toothCv : toothImg;
  if (act >= 0) {
    const cx = ar.left + ar.width / 2, cy = ar.top + ar.height / 2, s = ar.width / toothCss;
    if (tState.a !== act || tState.o < .02) { tState.x = cx; tState.y = cy + (reduce ? 0 : 40); tState.s = s; tState.spin = reduce ? 0 : (act ? -.9 : 1.1); }
    tState.a = act; const e = 1 - Math.exp(-dt * 8);
    tState.x = mix(tState.x, cx, e); tState.y = mix(tState.y, cy, e); tState.s = mix(tState.s, s, e);
    tState.o = still ? 1 : mix(tState.o, started ? 1 : 0, 1 - Math.exp(-dt * 2.4));
  } else {
    tState.o = mix(tState.o, 0, 1 - Math.exp(-dt * 6));
    if (lastR) { tState.x = lastR.left + lastR.width / 2; tState.y = lastR.top + lastR.height / 2; }
  }
  tState.spin *= Math.exp(-dt * 1.5); toothJoy *= Math.exp(-dt * 1.1);
  tState.dark = mix(tState.dark, tState.a === 1 ? 1 : .7, 1 - Math.exp(-dt * 3));
  const bob = reduce ? 0 : Math.sin(t * .9) * .035 + Math.sin(t * 2.2) * .008;
  const roll = reduce ? 0 : Math.sin(t * .31) * .05;
  if (tState.o > .01 && (tooth ? tooth.ready : true)) {
    el.style.opacity = Math.min(1, tState.o).toFixed(3);
    const sz = toothCss * tState.s;
    el.style.transform = 'translate3d(' + (tState.x - sz / 2).toFixed(1) + 'px,' + (tState.y - sz / 2).toFixed(1) + 'px,0) scale(' + tState.s.toFixed(4) + ')';
    // на первом экране зуб висит на нитке с золотым колпачком
    const ornO = tState.a === 0 ? Math.min(1, tState.o) : 0;
    orn.style.opacity = ornO.toFixed(3);
    if (ornO > .01) {
      const by = tooth ? bob * sz / 2 : bob * 80;
      orn.style.transform = 'translate3d(' + (tState.x - toothCss / 2).toFixed(1) + 'px,' + (tState.y - toothCss / 2 - by).toFixed(1) + 'px,0) scale(' + tState.s.toFixed(4) + ') rotate(' + (-roll).toFixed(4) + 'rad)';
    }
    if (tooth) {
      const sp = reduce ? 0 : 1, pk = fine ? ptr.k : 0, scr = tState.a === 0 ? clamp(y / H, 0, 1.2) * 1.1 : 0;
      tooth.frame({
        yaw: sp * (Math.sin(t * .45) * .34 + ptr.nx * .3 * pk + tState.spin + scr + Math.sin(toothJoy * 14) * toothJoy * .6 + clamp(vel / 4000, -.25, .25)),
        pitch: sp * (Math.cos(t * .37) * .07 - ptr.ny * .16 * pk), roll,
        bob, scale: .9 + .1 * Math.min(1, tState.o) + toothJoy * .08,
        lx: mix(Math.sin(t * .4) * .7, ptr.nx, pk), ly: mix(.3 + Math.cos(t * .33) * .3, ptr.ny, pk),
        dark: tState.dark, fade: 1
      });
    } else if (!reduce) toothImg.style.translate = '0 ' + (bob * -80).toFixed(1) + 'px';
  } else { el.style.opacity = '0'; orn.style.opacity = '0'; }

  // фон
  if (bg && (!small || frameN % 2 === 0)) {
    const sz = toothCss * tState.s;
    bg.frame({
      t: reduce ? 20 : t, scroll: y, a: TOP, b: BOT,
      px: ptr.x, py: ptr.y, pk: fine ? ptr.k : 0,
      tx: tState.x, ty: tState.y, tr: sz * .5, to: clamp(tState.o) * (tState.a >= 0 ? 1 : 0)
    });
  }
};
document.addEventListener('visibilitychange', () => { hidden = document.hidden; last = performance.now(); });
requestAnimationFrame(loop);
