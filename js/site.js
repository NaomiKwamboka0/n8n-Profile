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
    var img = safeUrl(item.image) || (/^(screenshots|img\/agents)\/[\w.-]+$/.test(item.image || '') ? item.image : '');
    host.className = (img ? 'art ' : 'bar ') + cls;
    if (!img) return;
    var im = el('img');
    im.src = img; im.alt = item.imageAlt || ''; im.loading = 'lazy'; im.decoding = 'async';
    im.width = 1000; im.height = 429;
    im.addEventListener('error', function () { host.className = 'bar ' + cls; im.remove(); });
    host.appendChild(im);
  }

  // Human-in-the-loop (HITL): written in full, then where a person reviews the work
  function hitlLine(text) {
    var p = el('p', 'hitl');
    p.appendChild(el('b', '', 'Human-in-the-loop (HITL): '));
    p.appendChild(document.createTextNode(text));
    return p;
  }

  function card(item, i, kind, foot) {
    var li = el('li');
    var b = el('button', 'card');
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    var a = el('div');
    art(a, item, 'c' + ((i % 4) + 1));
        var body = el('div', 'body');
    body.appendChild(el('h3', '', item.title));
    if (item.line) body.appendChild(el('p', '', item.line));
    if (kind === 'n8n' && item.hitl) body.appendChild(hitlLine(item.hitl));
    var f = el('div', 'foot');
    f.appendChild(el('span', '', foot || 'Read more'));
    if (kind === 'n8n') f.appendChild(el('span', 'stamp', 'Made in n8n'));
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
    host.textContent = ''; art(host, item, 'c' + ((i % 4) + 1)); host.className = (host.className.indexOf('art') === 0 ? 'dlg-art' : 'dlg-bar') + ' ' + host.className.split(' ').pop();
    document.getElementById('dlg-kicker').textContent = kind === 'n8n' ? 'AI agent' : 'Project';
    document.getElementById('dlg-title').textContent = item.title;
    document.getElementById('dlg-line').textContent = item.line || '';
    var tools = document.getElementById('dlg-tools');
    tools.textContent = '';
    (item.tools || []).forEach(function (t) { tools.appendChild(el('li', '', t)); });
    show('dlg-problem-wrap', !!item.problem);
    document.getElementById('dlg-problem').textContent = item.problem || '';
    show('dlg-solution-wrap', !!item.solution);
    document.getElementById('dlg-solution').textContent = item.solution || '';
    show('dlg-hl-wrap', !!item.highlight);
    document.getElementById('dlg-hl').textContent = item.highlight || '';
    var steps = document.getElementById('dlg-steps');
    steps.textContent = '';
    (item.steps || []).forEach(function (s) {
      var li = el('li');
      li.appendChild(el('b', '', s.step));
      (s.notes || []).forEach(function (n) { li.appendChild(el('span', '', n)); });
      steps.appendChild(li);
    });
    var hl = document.getElementById('dlg-hitl');
    hl.textContent = '';
    if (kind === 'n8n' && item.hitl) hl.appendChild(hitlLine(item.hitl));
    hl.hidden = !(kind === 'n8n' && item.hitl);
    show('dlg-steps-wrap', (item.steps || []).length > 0 || !hl.hidden);
    var act = document.getElementById('dlg-actions');
    act.textContent = '';
    var site = safeUrl(item.site || item.link), gh = safeUrl(item.github);
    if (site) { var a1 = el('a', 'btn dark', 'Open site'); a1.href = site; a1.rel = 'noopener'; act.appendChild(a1); }
    if (gh) { var a2 = el('a', 'btn line', 'GitHub'); a2.href = gh; a2.rel = 'noopener'; act.appendChild(a2); }
    act.hidden = !(site || gh);
    document.getElementById('dlg-stamp').hidden = kind !== 'n8n';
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
    status.textContent = items.length + ' AI agents, all made in n8n';
  }).catch(function () { status.textContent = 'The n8n list could not load.'; });

  // ---------- Effects (all off for reduced motion; cursor only for a real mouse) ----------
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Business card: flips when the cursor moves onto it (mouse), and on click, tap or the Flip button
  var bcard = document.getElementById('bcard'), bfront = document.getElementById('bfront'),
      bback = document.getElementById('bback'), bflip = document.getElementById('bflip');
  function setFlip(on) {
    bcard.classList.toggle('flipped', on);
    bfront.inert = on; bback.inert = !on;
    bback.setAttribute('aria-hidden', on ? 'false' : 'true');
    bfront.setAttribute('aria-hidden', on ? 'true' : 'false');
    bflip.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  setFlip(false);
  bflip.addEventListener('click', function () { setFlip(!bcard.classList.contains('flipped')); });
  bcard.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    setFlip(!bcard.classList.contains('flipped'));
  });
  document.getElementById('bprint').addEventListener('click', function () { window.print(); });
  if (mouse && !reduce) {
    bcard.addEventListener('mouseenter', function () { setFlip(true); });
    bcard.addEventListener('mouseleave', function () { setFlip(false); });
  }

  if (!reduce) {
    // Scroll progress line + active nav link
    var bar = document.getElementById('progress');
    var links = [].slice.call(document.querySelectorAll('.top ul a'));
    var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var tick = false;
    function onScroll() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(window.scrollY / h, 1) : 0) + ')';
      var cur = -1;
      secs.forEach(function (sec, i) { if (sec && sec.getBoundingClientRect().top < window.innerHeight * 0.35) cur = i; });
      links.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
      tick = false;
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    // Fade up on scroll
    if ('IntersectionObserver' in window) {
      document.documentElement.classList.add('fx');
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.12 });
      var watch = function () {
        [].slice.call(document.querySelectorAll('.sec h2, .sec .note, .about, .grid > li, .pills li, .timeline li')).forEach(function (n) {
          if (!n.classList.contains('reveal')) { n.classList.add('reveal'); io.observe(n); }
        });
      };
      watch();
      // cards are added after the data loads
      new MutationObserver(watch).observe(document.querySelector('main'), { childList: true, subtree: true });
    }
  }

  if (mouse && !reduce) {
    // Dot + ring that follow the mouse. The normal cursor stays visible.
    var dot = el('div', 'cur-dot'), ring = el('div', 'cur-ring'), label = el('span', '', 'View');
    dot.setAttribute('aria-hidden', 'true'); ring.setAttribute('aria-hidden', 'true');
    ring.appendChild(label);
    document.body.appendChild(dot); document.body.appendChild(ring);
    var mx = 0, my = 0, rx = 0, ry = 0, started = false;
    window.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      if (!started) { started = true; rx = mx; ry = my; document.documentElement.classList.add('cur-on'); }
      var t = e.target.closest ? e.target.closest('.card, a, button, .btn, .pills li') : null;
      var isCard = t && t.classList.contains('card');
      ring.classList.toggle('view', !!isCard);
      ring.classList.toggle('link', !!t && !isCard);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { document.documentElement.classList.remove('cur-on'); started = false; });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      requestAnimationFrame(loop);
    })();

    // Card glow + light tilt; buttons pull toward the cursor
    document.documentElement.classList.add('fx-tilt');
    document.addEventListener('mousemove', function (e) {
      var c = e.target.closest && e.target.closest('.card');
      if (c) {
        var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
        c.style.setProperty('--ry', ((x / r.width - 0.5) * 5).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((0.5 - y / r.height) * 5).toFixed(2) + 'deg');
      }
      var b = e.target.closest && e.target.closest('.btn');
      if (b) {
        var br = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - br.left - br.width / 2) * 0.15).toFixed(1) + 'px,' + ((e.clientY - br.top - br.height / 2) * 0.25).toFixed(1) + 'px)';
      }
    }, { passive: true });
    document.addEventListener('mouseout', function (e) {
      var c = e.target.closest && e.target.closest('.card');
      if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); }
      var b = e.target.closest && e.target.closest('.btn');
      if (b && !b.contains(e.relatedTarget)) b.style.transform = '';
    });
  }
})();
