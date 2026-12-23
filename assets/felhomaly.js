/* FÉLHOMÁLY – közös szkript: pontgyűrűk animációja és a filmlista szűrője */
(() => {
  /* ---- Pontgyűrűk (data-score="7.2") ---- */
  const C = 326.7;
  document.querySelectorAll('svg[data-score] .ring').forEach(ring => {
    const sc = parseFloat(ring.closest('svg').dataset.score) || 0;
    ring.style.strokeDashoffset = C;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      ring.style.strokeDashoffset = C * (1 - sc / 10);
    }));
  });

  /* ---- Filmlista: kombinálható szűrők és kereső ----
     Cím (hash): #ev=2025,2026&allapot=kritika&gyujtemeny=kepregeny,folytatas&gym=mindegyik&pont=7&q=marvel&rend=pont
     Csoporton belül VAGY (gyűjteménynél választhatóan ÉS), csoportok között ÉS. */
  const grid = document.querySelector('[data-filmgrid]');
  if (!grid) return;
  const cards = [...grid.children];
  const $ = s => document.querySelector(s);
  const note = $('[data-count]'), empty = $('[data-empty]'), input = $('[data-kereso]'),
        aktivBox = $('[data-aktiv]'), reset = $('[data-reset]');
  const MULTI = ['ev', 'allapot', 'gyujtemeny'];
  const norm = t => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const S = {ev: new Set(), allapot: new Set(), gyujtemeny: new Set(), gym: 'barmelyik', pont: 0, q: '', rend: 'datum'};

  const readHash = () => {
    const p = new URLSearchParams(location.hash.slice(1));
    MULTI.forEach(k => { S[k] = new Set((p.get(k) || '').split(',').filter(v => v && v !== 'mind')); });
    S.gym = p.get('gym') === 'mindegyik' ? 'mindegyik' : 'barmelyik';
    S.pont = parseFloat(p.get('pont')) || 0;
    S.q = p.get('q') || '';
    S.rend = p.get('rend') || 'datum';
    if (input) input.value = S.q;
  };
  const writeHash = () => {
    const p = new URLSearchParams();
    MULTI.forEach(k => { if (S[k].size) p.set(k, [...S[k]].join(',')); });
    if (S.gym === 'mindegyik') p.set('gym', 'mindegyik');
    if (S.pont) p.set('pont', S.pont);
    if (S.q) p.set('q', S.q);
    if (S.rend !== 'datum') p.set('rend', S.rend);
    const h = p.toString().replace(/%2C/g, ',');
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  };
  // egy kártya megfelel-e (a "kihagy" csoportot figyelmen kívül hagyva – a chip-számlálókhoz)
  const ok = (c, kihagy) => {
    const d = c.dataset;
    if (kihagy !== 'ev' && S.ev.size && !S.ev.has(d.ev)) return false;
    if (kihagy !== 'allapot' && S.allapot.size && !S.allapot.has(d.allapot)) return false;
    if (kihagy !== 'gyujtemeny' && S.gyujtemeny.size) {
      const g = d.gy.split(' ');
      const talal = [...S.gyujtemeny].map(v => g.includes(v));
      if (S.gym === 'mindegyik' ? !talal.every(Boolean) : !talal.some(Boolean)) return false;
    }
    if (S.pont && !(parseFloat(d.pont) >= S.pont)) return false;
    if (S.q && !norm(S.q).split(/\s+/).every(w => d.q.includes(w))) return false;
    return true;
  };
  const NEV = {};
  document.querySelectorAll('[data-f]').forEach(b => { NEV[b.dataset.f + ':' + b.dataset.v] = b.firstChild.textContent.trim(); });

  const apply = () => {
    let n = 0;
    const show = (el, on) => { if (!el) return; el.hidden = !on; el.style.display = on ? '' : 'none'; };
    cards.forEach(c => { const j = ok(c); show(c, j); if (j) n++; });
    const r = S.rend;
    cards.sort((a, b) => r === 'cim' ? a.dataset.cim.localeCompare(b.dataset.cim, 'hu')
      : r === 'pont' ? (parseFloat(b.dataset.pont || -1) - parseFloat(a.dataset.pont || -1)) || a.dataset.datum.localeCompare(b.dataset.datum)
      : r === 'datum-le' ? b.dataset.datum.localeCompare(a.dataset.datum)
      : a.dataset.datum.localeCompare(b.dataset.datum)).forEach(c => grid.appendChild(c));
    // gombok állapota és élő számlálók
    document.querySelectorAll('[data-f]').forEach(b => {
      const g = b.dataset.f, v = b.dataset.v;
      let on;
      if (MULTI.includes(g)) on = v === 'mind' ? S[g].size === 0 : S[g].has(v);
      else if (g === 'pont') on = String(S.pont) === v;
      else on = S[g] === v;
      b.setAttribute('aria-pressed', on);
      const sm = b.querySelector('[data-n]');
      if (sm && MULTI.includes(g)) {
        const db = cards.filter(c => ok(c, g) && (g === 'gyujtemeny' ? c.dataset.gy.split(' ').includes(v) : c.dataset[g === 'ev' ? 'ev' : 'allapot'] === v)).length;
        sm.textContent = db || '–';
        b.classList.toggle('nulla', !db && !on);
      }
    });
    show($('.gym'), S.gyujtemeny.size >= 2);
    if (note) note.textContent = `${n} film` + (n !== cards.length ? ` a ${cards.length}-ból` : '');
    // aktív szűrők
    const akt = [];
    MULTI.forEach(k => S[k].forEach(v => akt.push([k, v, NEV[k + ':' + v] || v])));
    if (S.pont) akt.push(['pont', S.pont, `${String(S.pont)}+ pont`]);
    if (S.q) akt.push(['q', S.q, `„${S.q}”`]);
    if (aktivBox) aktivBox.innerHTML = akt.map(([k, v, t]) => `<button type="button" class="pill" data-ki="${k}" data-kv="${v}" title="Szűrő eltávolítása">${t.replace(/[<&]/g, '')} ×</button>`).join('');
    show(reset, akt.length > 0);
    if (empty) {
      show(empty, n === 0);
      const csakEv = S.ev.size === 1 && !cards.some(c => S.ev.has(c.dataset.ev));
      const gomb = csakEv && document.querySelector(`[data-f="ev"][data-v="${[...S.ev][0]}"]`);
      empty.textContent = gomb ? gomb.dataset.ures : empty.dataset.alap;
    }
  };
  document.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.f, v = b.dataset.v;
    if (MULTI.includes(g)) { if (v === 'mind') S[g].clear(); else S[g].has(v) ? S[g].delete(v) : S[g].add(v); }
    else if (g === 'pont') S.pont = parseFloat(v) || 0;
    else S[g] = v;
    writeHash(); apply();
  }));
  if (aktivBox) aktivBox.addEventListener('click', e => {
    const b = e.target.closest('[data-ki]'); if (!b) return;
    const k = b.dataset.ki;
    if (MULTI.includes(k)) S[k].delete(b.dataset.kv); else if (k === 'pont') S.pont = 0; else if (k === 'q') { S.q = ''; if (input) input.value = ''; }
    writeHash(); apply();
  });
  if (reset) reset.addEventListener('click', () => {
    MULTI.forEach(k => S[k].clear()); S.pont = 0; S.q = ''; S.gym = 'barmelyik'; if (input) input.value = '';
    writeHash(); apply();
  });
  let tid;
  if (input) input.addEventListener('input', () => { clearTimeout(tid); tid = setTimeout(() => { S.q = input.value.trim(); writeHash(); apply(); }, 120); });
  addEventListener('hashchange', () => { readHash(); apply(); });
  readHash(); apply();
})();
