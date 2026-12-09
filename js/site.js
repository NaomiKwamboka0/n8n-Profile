(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero shape drifts a little on scroll. The only scroll motion on the site.
  var blob = document.querySelector('.blob');
  if (blob && !reduce) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        blob.style.setProperty('--shift', Math.min(window.scrollY * 0.25, 220) + 'px');
        ticking = false;
      });
    }, { passive: true });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function load(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }

  // Work cards, from data/projects.json
  load('data/projects.json').then(function (items) {
    var ul = document.getElementById('projects');
    items.forEach(function (p) {
      var li = el('li', 'card');
      var art = el('div', 'art');
      var img = safeUrl(p.image) || (p.image && p.image.indexOf('screenshots/') === 0 ? p.image : '');
      if (img) {
        var im = el('img');
        im.src = img; im.alt = p.title + ' screenshot'; im.loading = 'lazy';
        im.width = 1200; im.height = 800;
        art.appendChild(im);
      } else {
        var b = el('b', '', p.title.charAt(0));
        b.setAttribute('aria-hidden', 'true');
        art.appendChild(b);
      }
      var info = el('div', 'info');
      info.appendChild(el('h3', '', p.title));
      info.appendChild(el('p', '', p.line));
      var href = safeUrl(p.link);
      if (href) {
        var a = el('a', 'go', 'Open');
        a.href = href; a.rel = 'noopener';
        a.setAttribute('aria-label', 'Open ' + p.title);
        info.appendChild(a);
      }
      li.appendChild(art); li.appendChild(info);
      ul.appendChild(li);
    });
  }).catch(function () {
    document.getElementById('projects').appendChild(el('li', '', 'Projects could not load.'));
  });

  // n8n works, from workflows/index.json (built from the workflows/ folder)
  var status = document.getElementById('flows-status');
  load('workflows/index.json').then(function (items) {
    var ul = document.getElementById('flows');
    items.forEach(function (w, i) {
      var li = el('li', 'flow');
      li.appendChild(el('span', 'n', String(i + 1).padStart(2, '0')));
      li.lastChild.setAttribute('aria-hidden', 'true');
      var h = el('h3');
      var href = safeUrl(w.link);
      if (href) { var a = el('a', '', w.title); a.href = href; a.rel = 'noopener'; h.appendChild(a); }
      else h.textContent = w.title;
      li.appendChild(h);
      if (w.line) li.appendChild(el('p', '', w.line));
      var meta = [];
      if (w.nodes) meta.push(w.nodes + ' nodes');
      if (w.tools && w.tools.length) meta.push(w.tools.join(' · '));
      if (meta.length) li.appendChild(el('p', 'meta', meta.join(' / ')));
      ul.appendChild(li);
    });
    status.textContent = items.length + ' n8n works';
  }).catch(function () {
    status.textContent = 'The n8n list could not load.';
  });
})();
