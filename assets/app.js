(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const data = id => { const e = document.getElementById(id); return e ? JSON.parse(e.textContent) : null; };
  const still = document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rm = n => 'RM ' + n.toLocaleString('en-MY', { maximumFractionDigits: 2 });

  /* small page behaviours */
  $$('.burger').forEach(b => b.onclick = () => { const o = b.closest('header').classList.toggle('open'); b.setAttribute('aria-expanded', o); });
  $('.find')?.addEventListener('submit', e => { const i = $('.find [name=q]'); if (!i.value.trim()) { e.preventDefault(); i.focus(); } });
  $$('[data-go]').forEach(i => i.onchange = () => i.form.requestSubmit());
  $$('[data-ask]').forEach(f => f.addEventListener('submit', e => { if (!confirm(f.dataset.ask)) e.preventDefault(); }));
  $$('[data-copy]').forEach(b => b.onclick = async () => { const i = b.previousElementSibling; i.select(); try { await navigator.clipboard.writeText(i.value); } catch { document.execCommand('copy'); } b.style.background = 'var(--brand)'; b.setAttribute('aria-label', 'Link copied'); });

  /* 3D */
  function make(el, p, opt = {}) {
    if (!el || !window.TDCViewer) return null;
    try { const v = new TDCViewer(el, p, { label: el.dataset.label, ...opt }); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('ready'))); return v; }
    catch (x) { console.warn(x); const n = document.createElement('p'); n.className = 'note'; n.style.cssText = 'position:absolute;bottom:0;padding:1rem'; n.textContent = 'This browser can’t show 3D. Try Chrome or Edge.'; el.append(n); return null; }
  }
  function tools(el, v, spec) {
    const on = { open: 0, apart: 0, dims: 0 }, B = k => $(`[data-v=${k}]`, el), mark = () => Object.keys(on).forEach(k => B(k)?.setAttribute('aria-pressed', !!on[k]));
    const go = k => { on[k] = on[k] ? 0 : 1; if (k === 'apart' && on.apart) on.open = 0; if (k === 'open' && on.open) on.apart = 0; v.open(on.open); v.apart(on.apart); if (k === 'dims') v.dims(!!on.dims); mark(); };
    ['open', 'apart', 'dims'].forEach(k => B(k) && (B(k).onclick = () => go(k)));
    B('reset').onclick = () => { on.open = on.apart = on.dims = 0; v.dims(false); v.reset(); mark(); };
    const fs = B('full'); if (el.requestFullscreen) fs.onclick = () => document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen(); else fs.remove();
    const card = $('.partcard', el); v.on('part', p => {
      card.hidden = !p; if (!p) return; card.textContent = ''; const b = document.createElement('b'); b.textContent = p.name + (p.qty > 1 ? ` (${p.qty})` : ''); card.append(b);
      const s = p.hardware ? spec.hw : spec[p.kind]; [p.size && p.size.join(' × ') + ' mm', s, p.kind === 'board' && spec.edge].filter(Boolean).forEach(t => { const e = document.createElement('span'); e.textContent = t; card.append(e); });
    });
    v.on('error', m => { card.hidden = false; card.textContent = m; });
    const noOpen = () => { const b = B('open'); if (b) b.hidden = !!v.p.glb || !v.K.anims.length; }; noOpen(); v.refreshTools = noOpen;
  }
  const bodyParts = v => { const t = $('#parts tbody'); if (!t) return; const draw = l => { t.textContent = ''; l.forEach(p => { const r = t.insertRow(); [p.name, p.qty, p.size ? p.size.join(' × ') : ''].forEach(x => r.insertCell().textContent = x); }); }; draw(v.list()); v.on('parts', draw); };

  /* which compartments / legs, shared by the studio and the admin product form */
  const BAY = { door: 'Doors', drawer: 'Drawers', open: 'Open shelves', slide: 'Sliding doors', hang: 'Hanging rail', hole: 'Pigeonholes' };
  const LAY = { desk: ['Drawers and legs', { 1: 'Mobile drawers, one side', 2: 'Mobile drawers, both sides', L3: 'Three fixed drawers', L2: 'Two fixed drawers', T: 'Steel legs, no drawers', 0: 'Panel legs, no drawers' }], curve: ['Short side', { M: 'Leg and mobile drawers', S: 'Four fixed drawers', 0: 'Steel leg', C: 'Round leg', RM: 'Mirrored, mobile drawers', RS: 'Mirrored, fixed drawers', R0: 'Mirrored, steel leg', RC: 'Mirrored, round leg' }], table: ['Legs', { metal: 'Steel frame', loop: 'Steel loops', round: 'Round steel', panel: 'Panel' }], pedestal: ['Drawers', { 3: 'Three equal', 21: 'Two and a filing drawer' }], chair: ['Headrest', { task: 'Without', head: 'With' }] };
  const START = { cabinet: 'door,drawer,open', desk: '1', table: 'metal', chair: 'task', pedestal: '3', curve: 'M' };
  function options(form, base, changed) {
    const box = $('#lay'), hid = form.elements.layout, m = form.elements.model;
    const select = (o, val, label) => { const s = document.createElement('select'); if (label) s.setAttribute('aria-label', label); for (const k in o) s.add(new Option(o[k], k, false, String(val) === k)); return s; };
    const wrap = (t, el) => { const l = document.createElement('label'); l.append(t, el); return l; };
    const draw = () => {
      box.textContent = ''; const k = m.value;
      if (k === 'cabinet') {
        const bays = hid.value.split(',').filter(x => BAY[x]); if (!bays.length) bays.push('door'); const d = document.createElement('div'); d.className = 'bays'; const t = document.createElement('b'); t.textContent = 'Sections, left to right'; t.style.fontWeight = 560; box.append(t, d);
        bays.forEach((b, i) => { const r = document.createElement('div'), s = select(BAY, b, 'Section ' + (i + 1)); s.onchange = () => { bays[i] = s.value; hid.value = bays.join(); changed(); }; const x = document.createElement('button'); x.type = 'button'; x.className = 'ic'; x.textContent = '×'; x.style.fontSize = '1.4rem'; x.setAttribute('aria-label', 'Remove section ' + (i + 1)); x.disabled = bays.length < 2; if (x.disabled) x.style.visibility = 'hidden'; x.onclick = () => { bays.splice(i, 1); hid.value = bays.join(); draw(); changed(); }; r.append(s, x); d.append(r); });
        if (bays.length < 8) { const a = document.createElement('button'); a.type = 'button'; a.className = 'txt'; a.textContent = 'Add a section'; a.onclick = () => { bays.push('door'); hid.value = bays.join(); draw(); changed(); }; box.append(a); }
        const s = select({ plinth: 'Plinth', legs: 'Legs', none: 'Sits on the floor' }, base.v); s.name = 'base'; s.onchange = () => { base.v = s.value; changed(); }; box.append(wrap('Base', s)); hid.value = bays.join();
      } else if (LAY[k]) { const s = select(LAY[k][1], hid.value); hid.value = s.value; s.onchange = () => { hid.value = s.value; changed(); }; box.append(wrap(LAY[k][0], s)); }
    };
    m.addEventListener('change', () => { hid.value = START[m.value] || ''; draw(); changed(true); }); draw();
  }

  function boot() {
    /* home: the furniture builds itself, then hands over to the visitor */
    const h = data('hero-data'); if (h) {
      const el = $('#hero'), v = make(el, h.p, { noZoom: true, view: [.5, .3, 1], tight: 1.02, shift: [.17, .05] }), s = $('#pull');
      if (v) { s.oninput = () => { if (v.film) v.film.stop(); v.open(0); v.apart(s.value / 100, true); v.pose(); }; if (!still) { const track = setInterval(() => { if (!v.film) return clearInterval(track); s.value = v.x * 100; }, 60); v.assemble(() => { s.value = v.x * 100; v.open(0); }); } window.__hero = v; }
    }
    /* home: one cabinet, three sizes */
    const mo = data('morph-data'); if (mo) {
      const el = $('#morph'); new IntersectionObserver((a, o) => {
        if (!a[0].isIntersecting) return; o.disconnect(); const v = make(el, { ...mo, w: 2400, h: 1500, layout: 'door,drawer,open' }, { noZoom: true, view: [.35, .22, 1], tight: 1 }); if (!v) return; window.__morph = v;
        const size = (w, h, l) => { v.p.w = w; v.p.h = h; v.p.layout = l; v.rebuild(false); v.c.target.y = .7; v.dsize = null; };
        v.dims(true); if (still) return; const K = [[900, 900, 'door'], [1700, 800, 'door,open'], [2400, 1500, 'door,drawer,open'], [1800, 1100, 'door,drawer,open']], R = x => Math.round(x / 10) * 10; size(...K[0]);
        v.play(K.slice(1).map((k, i) => { let last = ''; return { at: .9 + i * 1.9, dur: 1.15, f: t => { const p = K[i], a = [R(p[0] + (k[0] - p[0]) * t), R(p[1] + (k[1] - p[1]) * t), t > .45 ? k[2] : p[2]], q = a.join(); if (q !== last) { last = q; size(...a); } } }; }));
      }, { threshold: .35 }).observe(el);
    }
    /* product page, and a saved design */
    const pd = data('pd'); if (pd) {
      const el = $('#v'), v = make(el, pd.m); if (v) { tools(el, v, pd.spec); bodyParts(v); window.__v = v; } const f = $('#buy');
      if (f) { const link = (w, d, h, fin) => { const a = $('#tocustom'); if (!a) return; const q = new URLSearchParams(a.search); q.set('w', w); q.set('d', d); q.set('h', h); if (fin) q.set('fin', fin.id); a.href = 'design.html?' + q; };
        const upd = () => { const g = a => f.elements[a] ? +f.elements[a].value : pd.m[a], w = g('w'), d = g('d'), hh = g('h'), fin = pd.fins[f.elements.fin?.value]; if (f.elements.w) $('#sz').textContent = `${w} × ${d} × ${hh} mm`; if (fin) $('#fname').textContent = fin.name;
          if (pd.ask) { link(w, d, hh, fin); v?.set({ w, d, h: hh, ...(fin ? { finish: fin } : {}) }); $$('.sl', f).forEach(l => $('output', l).textContent = $('input', l).value); return; } const A = (a, b, c) => a * c + a * b + b * c, raw = pd.price * (.35 + .65 * A(w, d, hh) / A(...pd.base)) * (1 + (fin ? fin.s : 0) / 100) / (1 + pd.s0 / 100), r = m => Math.floor(raw * m + .5 + 1e-7); $('#price').textContent = rm(r(pd.mult)); if ($('#was')) $('#was').textContent = rm(r(1));
          link(w, d, hh, fin); $$('.sl', f).forEach(l => $('output', l).textContent = $('input', l).value); v?.set({ w, d, h: hh, ...(fin ? { finish: fin } : {}) }); };
        f.addEventListener('input', e => /^(w|d|h|fin)$/.test(e.target.name) && upd()); upd(); }
    }
    /* design studio */
    const sd = data('sd'); if (sd) {
      const f = $('#studio'), el = $('#v'), E = f.elements, base = { v: sd.base }, A = ['w', 'd', 'h']; let v;
      const lim = reset => A.forEach((a, i) => { const L = sd.limits[E.model.value], x = E[a]; x.min = L[i * 2]; x.max = L[i * 2 + 1]; x.value = reset ? L[6 + i] : (x.dataset.val || x.value); delete x.dataset.val; }); lim(false);
      const P = () => { const fin = sd.fins[E.fin.value], m = E.model.value; return { model: m, w: +E.w.value, d: +E.d.value, h: +E.h.value, layout: E.layout.value, base: base.v, carcass: m === 'cabinet' || m === 'table' ? 'light' : 'dark', thick: 18, finish: { color: fin.color, kind: fin.kind } }; };
      const upd = () => { $('#fname').textContent = sd.fins[E.fin.value].name; $$('.sl', f).forEach(l => $('output', l).textContent = $('input', l).value); v?.set(P()); v?.refreshTools(); };
      options(f, base, r => { if (r) lim(true); upd(); }); v = make(el, P()); if (v) { tools(el, v, sd.spec); window.__v = v; } f.addEventListener('input', e => /^(w|d|h|fin)$/.test(e.target.name) && upd()); upd();
    }
    /* admin product form */
    const pe = data('pe'); if (pe) {
      const f = $('#pform'), E = f.elements, el = $('#v'), base = { v: $('#lay').dataset.base || 'plinth' }; let v, blob = '';
      const fin = () => { const b = $(`[name="fins[]"][value="${E.deffin.value}"]`, f) || $('[name="fins[]"]', f); return { color: b.dataset.c, kind: b.dataset.k }; };
      const mode = () => { const ph = E.model.value === 'photo' && !(blob || (pe.glb && !E.noglb?.checked)); el.hidden = ph; $('#ph').hidden = !ph; }; mode(); E.model.addEventListener('change', () => { if (E.model.value !== 'photo' && !E.image.value && !pe.photo) E.autophoto.checked = true; mode(); });
      const P = () => ({ model: E.model.value, w: +E.w.value || 800, d: +E.d.value || 450, h: +E.h.value || 800, layout: E.layout.value, base: base.v, carcass: E.carcass.value, thick: +E.thick.value || 18, glb: E.noglb?.checked ? '' : (blob || pe.glb || ''), finish: fin() });
      const upd = () => { mode(); v?.set(P()); v?.refreshTools(); }; options(f, base, upd); v = make(el, P(), { snapshot: true }); if (v) tools(el, v, { board: E.spec_board.value, metal: E.spec_metal.value, fabric: E.spec_fabric.value, hw: E.spec_hardware.value, edge: E.spec_edge.value }); window.__v = v;
      const remake = () => { if (!v) return; v.destroy(); $('.v3d-canvas', el)?.remove(); $('.v3d-labels', el)?.remove(); v = make(el, P(), { snapshot: true }); tools(el, v, {}); window.__v = v; };
      f.addEventListener('change', e => { const n = e.target.name; if (n === 'glb' && e.target.files[0]) { blob = URL.createObjectURL(e.target.files[0]); E.autophoto.checked = true; mode(); remake(); } else if (n === 'noglb') { if (E.noglb.checked) E.autophoto.checked = true; mode(); remake(); } else if (/^(w|d|h|carcass|thick|deffin)$/.test(n)) upd(); });
      f.addEventListener('submit', () => { if (E.autophoto.checked && !el.hidden && v && !E.image.value) E.snap.value = v.photo(800); });
    }
    /* customise site: the preview follows what you type */
    const sf = $('#sform'); if (sf) {
      const fr = $('#live'), D = () => fr.contentDocument; const lum = c => { const v = [1, 3, 5].map(i => { const x = parseInt(c.substr(i, 2), 16) / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); const l = .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; return 1.05 / (l + .05) >= (l + .05) / .05 ? '#fff' : '#191414'; };
      sf.addEventListener('input', e => { const t = e.target, d = D(); if (!d) return; if (t.dataset.live) $$(`[data-s="${t.dataset.live}"]`, d).forEach(x => { x.textContent = t.value; if (t.dataset.live === 'announce') x.hidden = !t.value; }); if (t.dataset.var) { const s = d.documentElement.style; s.setProperty('--' + t.dataset.var, t.value + (t.dataset.var === 'r' ? 'px' : '')); if (/brand|deep/.test(t.dataset.var)) s.setProperty('--on-' + t.dataset.var, lum(t.value)); } if (t.type === 'range') t.nextElementSibling.textContent = t.value; });
      const sync = () => { const o = $$('.order li', sf); if (!o.length) return; sf.elements.sections.value = o.map(l => l.dataset.s).join(); const d = D(), foot = $('footer', d); o.forEach(l => { const s = $('#s-' + l.dataset.s, d); if (s) { s.hidden = !$('input', l).checked; foot.parentNode === d.body && $('main', d).append(s); } }); };
      $$('[data-mv]', sf).forEach(b => b.onclick = () => { const l = b.closest('li'), n = b.dataset.mv < 0 ? l.previousElementSibling : l.nextElementSibling; if (n) { b.dataset.mv < 0 ? n.before(l) : n.after(l); b.focus(); sync(); } }); $$('.order input', sf).forEach(i => i.onchange = sync);
    }
  }
  boot();
})();
