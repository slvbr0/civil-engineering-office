(function () {
  'use strict';

  var rootEl = document.documentElement;
  var lang = rootEl.lang || 'en';

  /* Theme is held in tab memory (window.name) for this browser tab and is not written to disk. */
  var themeBtn = document.querySelector('[data-theme-toggle]');
  var savedTheme = /salvador-theme:(light|dark)/.exec(window.name || '');
  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  var theme = (savedTheme && savedTheme[1]) || rootEl.dataset.theme || (prefersDark ? 'dark' : 'light');
  function applyTheme() {
    rootEl.dataset.theme = theme;
    window.name = 'salvador-theme:' + theme;
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    }
  }
  applyTheme();
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      theme = theme === 'dark' ? 'light' : 'dark';
      applyTheme();
    });
  }

  /* Mobile navigation panel. */
  var burger = document.querySelector('[data-burger]');
  var panel = document.getElementById('mobile-panel');
  function setMenu(open) {
    if (!burger || !panel) return;
    panel.dataset.open = open ? 'true' : 'false';
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? (burger.dataset.labelClose || 'Close') : (burger.dataset.labelOpen || 'Menu'));
  }
  if (burger && panel) {
    burger.addEventListener('click', function () {
      setMenu(panel.dataset.open !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.dataset.open === 'true') {
        setMenu(false);
        burger.focus();
      }
    });
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    if (window.matchMedia) {
      var desktop = window.matchMedia('(min-width: 960px)');
      var onChange = function () { if (desktop.matches) setMenu(false); };
      if (desktop.addEventListener) desktop.addEventListener('change', onChange);
      else if (desktop.addListener) desktop.addListener(onChange);
    }
  }

  /* Search overlay. */
  var overlay = document.getElementById('search-overlay');
  var input = overlay ? overlay.querySelector('[data-search-input]') : null;
  var resultsEl = overlay ? overlay.querySelector('[data-search-results]') : null;
  var emptyEl = overlay ? overlay.querySelector('[data-search-empty]') : null;
  var closeBtn = overlay ? overlay.querySelector('[data-search-close]') : null;
  var lastFocus = null;
  var entriesPromise = null;
  var timer = null;

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function loadEntries() {
    if (!entriesPromise) {
      var root = rootEl.dataset.root || './';
      entriesPromise = fetch(root + 'search-index.json')
        .then(function (r) { if (!r.ok) throw new Error('search index ' + r.status); return r.json(); })
        .catch(function () { return []; });
    }
    return entriesPromise;
  }
  function openSearch() {
    if (!overlay || !input) return;
    var opener = document.activeElement;
    if (panel && panel.dataset.open === 'true') {
      setMenu(false);
      if (burger) opener = burger;
    }
    lastFocus = opener;
    overlay.hidden = false;
    input.focus();
    input.select();
    if (timer) clearTimeout(timer);
    timer = setTimeout(runSearch, 60);
  }
  function closeSearch() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }
  function runSearch() {
    if (!overlay || overlay.hidden) return;
    var q = norm(input.value.trim());
    var root = rootEl.dataset.root || './';
    loadEntries().then(function (entries) {
      if (!overlay || overlay.hidden) return;
      if (!q) {
        resultsEl.innerHTML = '';
        emptyEl.hidden = true;
        return;
      }
      var terms = q.split(/\s+/).filter(Boolean);
      var hits = entries.filter(function (e) {
        if (e.lang !== lang) return false;
        var hay = norm(e.section + ' ' + e.page + ' ' + e.text);
        return terms.every(function (t) { return hay.indexOf(t) !== -1; });
      }).map(function (e) {
        var section = norm(e.section);
        var page = norm(e.page);
        var text = norm(e.text);
        var score = 1;
        if (section.indexOf(q) !== -1) score += 12;
        if (text.indexOf(q) !== -1) score += 2;
        terms.forEach(function (t) {
          if (section.indexOf(t) !== -1) score += 10;
          else if (section.split(/\s+/).some(function (w) { return w.indexOf(t) === 0; })) score += 5;
          if (page.indexOf(t) !== -1) score += 2;
          if (text.indexOf(t) !== -1) score += 1;
        });
        return { entry: e, score: score };
      }).sort(function (a, b) { return b.score - a.score; }).slice(0, 10).map(function (x) { return x.entry; });
      if (!hits.length) {
        resultsEl.innerHTML = '';
        emptyEl.hidden = false;
        return;
      }
      emptyEl.hidden = true;
      resultsEl.innerHTML = hits.map(function (e) {
        var snippet = e.text.length > 150 ? e.text.slice(0, 147).replace(/\s+\S*$/, '') + '…' : e.text;
        return '<li><a class="search-result" href="' + escHtml(root + e.url) + '">' +
          '<span class="search-result-title">' + escHtml(e.section) + '</span>' +
          '<span class="search-result-meta">' + escHtml(e.page) + '</span>' +
          '<span class="search-result-snippet">' + escHtml(snippet) + '</span></a></li>';
      }).join('');
    });
  }

  if (overlay && input) {
    document.querySelectorAll('[data-search-open]').forEach(function (btn) {
      btn.addEventListener('click', openSearch);
    });
    if (closeBtn) closeBtn.addEventListener('click', closeSearch);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSearch(); });
    input.addEventListener('input', function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(runSearch, 90);
    });
    overlay.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeSearch(); return; }
      if (e.key !== 'Tab') return;
      var focusables = overlay.querySelectorAll('a[href], button:not([disabled]), input:not([disabled])');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* Contact form: opens a mailto draft; sends and stores nothing. */
  document.querySelectorAll('[data-contact-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('[data-form-status]');
      var data = new FormData(form);
      var name = String(data.get('name') || '');
      var email = String(data.get('email') || '');
      var message = String(data.get('message') || '');
      var subject = (form.dataset.subject || 'Project enquiry') + ' — ' + name;
      var body = message + '\n\n' + name + '\n' + email;
      if (status) status.textContent = form.dataset.status || '';
      window.location.href = 'mailto:' + form.dataset.email +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);
    });
  });
  /* Home hero carousel: five-second loop with manual controls and pause. */
  document.querySelectorAll('[data-hero-carousel]').forEach(function (carousel) {
    var slides = [].slice.call(carousel.querySelectorAll('[data-hero-slide]'));
    var dots = [].slice.call(carousel.querySelectorAll('[data-hero-dot]'));
    var prev = carousel.querySelector('[data-hero-prev]');
    var next = carousel.querySelector('[data-hero-next]');
    var toggle = carousel.querySelector('[data-hero-toggle]');
    if (!slides.length) return;
    var idx = 0, timer = null, userPaused = false, hovering = false, focused = false;
    var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    function update() {
      slides.forEach(function (s, i) {
        var on = i === idx;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      dots.forEach(function (d, i) {
        if (i === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
    }
    function label() {
      if (!toggle) return;
      var paused = userPaused || reduce;
      toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
      toggle.textContent = paused ? (toggle.dataset.labelPlay || 'Play') : (toggle.dataset.labelPause || 'Pause');
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function schedule() {
      stop();
      if (reduce || userPaused || hovering || focused) return;
      timer = setInterval(function () { idx = (idx + 1) % slides.length; update(); }, 4000);
    }
    function show(n) {
      idx = (n + slides.length) % slides.length;
      update();
      schedule();
    }
    if (prev) prev.addEventListener('click', function () { show(idx - 1); });
    if (next) next.addEventListener('click', function () { show(idx + 1); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { show(i); }); });
    if (toggle) toggle.addEventListener('click', function () {
      userPaused = !userPaused;
      label();
      schedule();
    });
    carousel.addEventListener('mouseenter', function () { hovering = true; schedule(); });
    carousel.addEventListener('mouseleave', function () { hovering = false; schedule(); });
    carousel.addEventListener('focusin', function () { focused = true; schedule(); });
    carousel.addEventListener('focusout', function () { focused = false; schedule(); });
    update();
    label();
    schedule();
  });

  /* GitHub starred repositories: five at a time, more on demand. */
  document.querySelectorAll('[data-stars-root]').forEach(function (root) {
    var list = root.querySelector('[data-star-list]');
    var btn = root.querySelector('[data-stars-more]');
    if (!list || !btn) return;
    var dataPromise = null;
    var shown = list.querySelectorAll('li').length;
    function load() {
      if (!dataPromise) {
        var url = btn.dataset.starsSrc || '';
        dataPromise = url ? fetch(url).then(function (r) { if (!r.ok) throw new Error('stars ' + r.status); return r.json(); }) : Promise.reject(new Error('missing stars data'));
      }
      return dataPromise;
    }
    btn.addEventListener('click', function () {
      load().then(function (data) {
        var items = data.items || [];
        var cats = data.categories || {};
        var langCode = document.documentElement.lang || 'en';
        var slice = items.slice(shown, shown + 5);
        slice.forEach(function (it) {
          var li = document.createElement('li');
          var a = document.createElement('a');
          a.className = 'star-item';
          a.href = it.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          var n = document.createElement('span');
          n.className = 'star-name';
          n.textContent = it.full_name || '';
          var c = document.createElement('span');
          c.className = 'star-count';
          c.textContent = it.language || '—';
          var d = document.createElement('span');
          d.className = 'star-desc';
          var cat = cats[it.category];
          d.textContent = (cat && (cat[langCode] || cat.en)) || it.category || '';
          a.appendChild(n); a.appendChild(c); a.appendChild(d);
          li.appendChild(a);
          list.appendChild(li);
        });
        shown += slice.length;
        if (shown >= items.length) btn.hidden = true;
      }).catch(function () {});
    });
  });

  /* Center the interests diagram and show recent weeks in the heatmap on narrow screens. */
  document.querySelectorAll('.ig-scroll').forEach(function (el) {
    if (el.scrollWidth > el.clientWidth + 1) el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
  });
  document.querySelectorAll('.hm-scroll').forEach(function (el) {
    if (el.scrollWidth > el.clientWidth + 1) el.scrollLeft = el.scrollWidth - el.clientWidth;
  });
})();
