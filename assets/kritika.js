/* FÉLHOMÁLY – kritikaoldal szkript: olvasási sáv, tartalomjegyzék, idővonal,
   összevetés-sávok, krétatábla, spoiler-pajzs. A felhomaly.js mellé töltődik. */
(() => {
  const art = document.getElementById('article');

  /* ---- Olvasási sáv ---- */
  const bar = document.getElementById('progress');
  if (bar && art) {
    const onScroll = () => {
      const r = art.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight * .6)));
      bar.style.transform = `scaleX(${p})`;
    };
    addEventListener('scroll', onScroll, {passive: true});
    addEventListener('resize', onScroll);
    onScroll();
  }

  /* ---- Ragadós tartalomjegyzék ---- */
  const links = [...document.querySelectorAll('.toc a')];
  const heads = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  const narrow = matchMedia('(max-width:980px)');
  let current = null;
  const setActive = () => {
    let id = null;
    for (const h of heads) if (h.getBoundingClientRect().top < 160) id = h.id;
    if (id === current) return;
    current = id;
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
    const on = document.querySelector('.toc a.on');
    if (on && narrow.matches) on.parentNode.parentNode.scrollTo({left: on.offsetLeft - 20, behavior: 'smooth'});
  };
  if (heads.length) { addEventListener('scroll', setActive, {passive: true}); setActive(); }

  /* ---- Idővonal ---- */
  document.querySelectorAll('.tl-item').forEach(b => b.addEventListener('click', () =>
    b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true')));

  /* ---- Összevetés-sávok ---- */
  const statObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('go'); statObs.unobserve(e.target); }
  }), {threshold: .3});
  document.querySelectorAll('.stats').forEach(el => statObs.observe(el));

  /* ---- Krétatábla ---- */
  document.querySelectorAll('.chalk-btn').forEach(cb => cb.addEventListener('click', () => {
    const board = cb.closest('.board'), note = board.querySelector('.chalk-note');
    const open = board.classList.toggle('reveal');
    note.hidden = !open; cb.setAttribute('aria-expanded', open);
    cb.textContent = open ? 'Elrejtés' : (cb.dataset.label || 'Mutasd');
  }));

  /* ---- Spoiler-pajzs (a döntés ebben a böngészőben megmarad) ---- */
  const key = 'felhomaly-spoiler-' + (document.body.dataset.slug || 'cikk');
  const open = sp => {
    sp.classList.add('open');
    const b = sp.querySelector('.spoiler-body');
    b.removeAttribute('inert'); b.setAttribute('aria-hidden', 'false');
  };
  const sps = [...document.querySelectorAll('.spoiler')];
  let seen = false; try { seen = localStorage.getItem(key) === '1'; } catch (e) {}
  sps.forEach(sp => {
    if (seen) open(sp);
    const btn = sp.querySelector('.spoiler-gate button');
    if (btn) btn.addEventListener('click', () => {
      sps.forEach(open); try { localStorage.setItem(key, '1'); } catch (e) {}
    });
  });
})();
