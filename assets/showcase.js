// Showcase only: turns "Ask for a price" into a message the visitor sends by email.
(() => {
  const $ = (s, r = document) => r.querySelector(s), C = window.TDC || {}, q = new URLSearchParams(location.search);
  if (/^https:\/\//.test(C.store || '')) { const a = document.createElement('a'); a.href = C.store; a.textContent = 'Order online'; $('#nav').append(a); }

  // search
  const s = (q.get('q') || '').trim(), grid = $('.grid');
  if (s && grid && location.pathname.endsWith('furniture.html')) {
    $('.find [name=q]').value = s; $('h1').textContent = 'Results for “' + s + '”'; let n = 0;
    grid.querySelectorAll('.card').forEach(c => { c.hidden = !s.toLowerCase().split(/\s+/).every(w => c.textContent.toLowerCase().includes(w)); n += !c.hidden; });
    if (!n) { const p = document.createElement('p'); p.textContent = 'No furniture matches that. Try another word or a code such as BS07.'; grid.before(p); }
  }

  // design page opened from a product: start from that product
  const st = $('#studio');
  if (st && q.get('model')) {
    const E = st.elements; if ([...E.model.options].some(o => o.value === q.get('model'))) {
      E.model.value = q.get('model'); E.layout.value = q.get('layout') || '';
      ['w', 'd', 'h'].forEach(k => { if (+q.get(k)) E[k].dataset.val = +q.get(k); });
      const f = [...E.fin].find(r => r.value === q.get('fin')); if (f) f.checked = true;
    }
  }

  // message box
  const f = $('#buy') || st; if (!f) return;
  const d = document.createElement('dialog'); d.className = 'ask'; d.setAttribute('aria-label', 'Send us your request');
  d.innerHTML = '<h2>Send us your request</h2><textarea rows="9" readonly aria-label="Your message"></textarea><a class="btn" data-mail>Open in email</a><p class="also"><button class="txt" data-cp>Copy the message</button><a class="txt" data-tel></a><button class="txt" data-x>Close</button></p>';
  document.body.append(d); const t = $('textarea', d);
  $('[data-x]', d).onclick = () => d.close(); d.addEventListener('click', e => e.target === d && d.close());
  $('[data-tel]', d).textContent = 'Call ' + C.phone; $('[data-tel]', d).href = 'tel:' + String(C.phone).replace(/[^0-9+]/g, '');
  $('[data-cp]', d).onclick = async e => { try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } e.target.textContent = 'Copied. Send it to ' + C.email; };
  f.addEventListener('submit', e => {
    e.preventDefault(); const E = f.elements, v = k => E[k] ? String(E[k].value).trim() : '', size = E.w && ['w', 'd', 'h'].map(v).join(' × ') + ' mm', colour = $('#fname')?.textContent, L = [];
    let title;
    if (f === st) { title = v('title'); const lay = [...document.querySelectorAll('#lay select')].map(s => s.selectedOptions[0].textContent).join(', '); L.push('Custom design: ' + title, 'Type: ' + E.model.selectedOptions[0].textContent + (lay ? ' (' + lay + ')' : '')); }
    else { title = $('h1', f).textContent + ' ' + ($('.fixed', f)?.textContent || ''); L.push(title, 'Quantity: ' + v('qty')); }
    if (size) L.push('Size (width × depth × height): ' + size); if (colour) L.push('Finish: ' + colour); if (v('details')) L.push('', v('details'));
    t.value = 'Hello, please send me a price for:\n\n' + L.join('\n') + '\n\nMy name:\nMy phone:'; $('[data-cp]', d).textContent = 'Copy the message';
    $('[data-mail]', d).href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('Price request: ' + title) + '&body=' + encodeURIComponent(t.value.replace(/\n/g, '\r\n')); d.showModal();
  });
})();
