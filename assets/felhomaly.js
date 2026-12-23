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

  /* ---- Filmlista szűrése (#allapot=...&gyujtemeny=...&rend=...) ---- */
  const grid = document.querySelector('[data-filmgrid]');
  if (!grid) return;
  const cards = [...grid.children];
  const note = document.querySelector('[data-count]');
  const empty = document.querySelector('[data-empty]');
  const state = {allapot: 'mind', gyujtemeny: 'mind', rend: 'datum'};

  const readHash = () => {
    const p = new URLSearchParams(location.hash.slice(1));
    for (const k of Object.keys(state)) if (p.get(k)) state[k] = p.get(k);
  };
  const writeHash = () => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(state)) if (!(v === 'mind' || (k === 'rend' && v === 'datum'))) p.set(k, v);
    const h = p.toString();
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  };
  const apply = () => {
    let n = 0;
    cards.forEach(c => {
      const ok = (state.allapot === 'mind' || c.dataset.allapot === state.allapot) &&
                 (state.gyujtemeny === 'mind' || c.dataset.gy.split(' ').includes(state.gyujtemeny));
      c.hidden = !ok; if (ok) n++;
    });
    const key = state.rend;
    cards.sort((a, b) => key === 'cim' ? a.dataset.cim.localeCompare(b.dataset.cim, 'hu')
      : key === 'pont' ? (parseFloat(b.dataset.pont || -1) - parseFloat(a.dataset.pont || -1))
      : a.dataset.datum.localeCompare(b.dataset.datum)).forEach(c => grid.appendChild(c));
    document.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', state[b.dataset.f] === b.dataset.v));
    if (note) note.textContent = `${n} film`;
    if (empty) empty.hidden = n > 0;
  };
  document.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
    state[b.dataset.f] = b.dataset.v; writeHash(); apply();
  }));
  addEventListener('hashchange', () => { readHash(); apply(); });
  readHash(); apply();
})();
