(function () {
  'use strict';
  var dlg = document.getElementById('dlg');
  var lastFocus = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }
  function load(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }
  function art(host, item, cls) {
    host.className = 'art ' + cls;
    var img = safeUrl(item.image) || (/^screenshots\//.test(item.image || '') ? item.image : '');
    if (img) {
      var im = el('img');
      im.src = img; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      im.width = 700; im.height = 400;
      im.addEventListener('error', function () {
        im.remove();
        var b2 = el('span', 'initial', item.title.charAt(0));
        b2.setAttribute('aria-hidden', 'true');
        host.appendChild(b2);
      });
      host.appendChild(im);
    } else {
      var b = el('span', 'initial', item.title.charAt(0));
      b.setAttribute('aria-hidden', 'true');
      host.appendChild(b);
    }
  }

  function card(item, i, kind, foot) {
    var li = el('li');
    var b = el('button', 'card');
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    var a = el('div');
    art(a, item, 'c' + ((i % 4) + 1));
    a.appendChild(el('span', 'num', (kind === 'n8n' ? 'n8n ' : '') + String(i + 1).padStart(2, '0')));
    var body = el('div', 'body');
    body.appendChild(el('h3', '', item.title));
    if (item.line) body.appendChild(el('p', '', item.line));
    var f = el('div', 'foot');
    f.appendChild(el('span', '', foot || 'Read more'));
    var o = el('span', 'open', '↗');
    o.setAttribute('aria-hidden', 'true');
    f.appendChild(o);
    body.appendChild(f);
    b.appendChild(a); b.appendChild(body);
    b.addEventListener('click', function () { openDialog(item, kind, i, b); });
    li.appendChild(b);
    return li;
  }

  function show(id, on) { document.getElementById(id).hidden = !on; }

  function openDialog(item, kind, i, opener) {
    lastFocus = opener;
    var host = document.getElementById('dlg-art');
    host.textContent = ''; art(host, item, 'c' + ((i % 4) + 1)); host.className = 'dlg-art';
    document.getElementById('dlg-kicker').textContent = kind === 'n8n' ? 'n8n work' : 'Project';
    document.getElementById('dlg-title').textContent = item.title;
    document.getElementById('dlg-line').textContent = item.line || '';
    var tools = document.getElementById('dlg-tools');
    tools.textContent = '';
    (item.tools || []).forEach(function (t) { tools.appendChild(el('li', '', t)); });
    show('dlg-problem-wrap', !!item.problem);
    document.getElementById('dlg-problem').textContent = item.problem || '';
    show('dlg-solution-wrap', !!item.solution);
    document.getElementById('dlg-solution').textContent = item.solution || '';
    var steps = document.getElementById('dlg-steps');
    steps.textContent = '';
    (item.steps || []).forEach(function (s) {
      var li = el('li');
      li.appendChild(el('b', '', s.step));
      (s.notes || []).forEach(function (n) { li.appendChild(el('span', '', n)); });
      steps.appendChild(li);
    });
    show('dlg-steps-wrap', (item.steps || []).length > 0);
    var act = document.getElementById('dlg-actions');
    act.textContent = '';
    var site = safeUrl(item.site || item.link), gh = safeUrl(item.github);
    if (site) { var a1 = el('a', 'btn dark', 'Open site'); a1.href = site; a1.rel = 'noopener'; act.appendChild(a1); }
    if (gh) { var a2 = el('a', 'btn line', 'GitHub'); a2.href = gh; a2.rel = 'noopener'; act.appendChild(a2); }
    act.hidden = !(site || gh);
    dlg.showModal();
    document.body.classList.add('lock');
    dlg.scrollTop = 0;
  }

  function closeDialog() { dlg.close(); }
  dlg.addEventListener('close', function () {
    document.body.classList.remove('lock');
    if (lastFocus) lastFocus.focus();
  });
  document.getElementById('dlg-close').addEventListener('click', closeDialog);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDialog(); });

  // Hand-written cards (data/projects.json) always win. Cards found on GitHub
  // (data/projects.auto.json) only fill empty fields, or add new cards at the end.
  function key(p) {
    var g = String(p.github || '').toLowerCase().replace(/\/$/, '').split('/').pop();
    return g || String(p.id || '').toLowerCase();
  }
  function merge(hand, auto) {
    var out = hand.map(function (h) { return Object.assign({}, h); });
    var seen = {};
    out.forEach(function (h) { seen[key(h)] = h; });
    auto.forEach(function (a) {
      var h = seen[key(a)];
      if (!h) { out.push(a); return; }
      ['line', 'site', 'github'].forEach(function (f) { if (!h[f] && a[f]) h[f] = a[f]; });
      if ((!h.tools || !h.tools.length) && a.tools) h.tools = a.tools;
    });
    return out;
  }
  Promise.all([
    load('data/projects.json'),
    load('data/projects.auto.json').catch(function () { return []; })
  ]).then(function (r) {
    var items = merge(r[0], r[1]);
    var ul = document.getElementById('project-grid');
    items.forEach(function (p, i) { ul.appendChild(card(p, i, 'project', p.problem ? 'Problem and solution' : 'Read more')); });
  }).catch(function () {
    document.getElementById('project-grid').appendChild(el('li', '', 'Projects could not load.'));
  });

  var status = document.getElementById('n8n-status');
  load('workflows/index.json').then(function (items) {
    var ul = document.getElementById('n8n-grid');
    items.forEach(function (w, i) {
      ul.appendChild(card(w, i, 'n8n', w.nodes ? w.nodes + ' steps' : 'How it works'));
    });
    status.textContent = items.length + ' n8n works';
  }).catch(function () { status.textContent = 'The n8n list could not load.'; });
})();
