/* Civil-NVIDIA-Web — refined dark, vanilla, defer-safe */
(function () {
  'use strict';

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduce) document.documentElement.classList.add('reduced-motion');

  /* Reveal opt-in must run before paint of deferred script consumers */
  if (!reduce) document.documentElement.classList.add('js-reveal');

  /* Reduced motion: stop the hero loop */
  if (reduce) {
    document.querySelectorAll('.hero-video').forEach(function (video) {
      video.autoplay = false;
      video.removeAttribute('autoplay');
      try { video.pause(); } catch (e) {}
    });
  }

  /* Video bands: play only while visible */
  document.querySelectorAll('.video-band video').forEach(function (video) {
    if (reduce) {
      video.autoplay = false;
      video.removeAttribute('autoplay');
      try { video.pause(); } catch (e) {}
      return;
    }
    if ('IntersectionObserver' in window) {
      var videoIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var v = entry.target;
          if (entry.isIntersecting) {
            var play = v.play();
            if (play && play.catch) play.catch(function () {});
          } else {
            try { v.pause(); } catch (e) {}
          }
        });
      }, { threshold: 0.2 });
      videoIO.observe(video);
    }
  });

  /* IntersectionObserver reveals */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (revealEls.length) {
    if ('IntersectionObserver' in window && !reduce) {
      var revealIO = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.15 });
      revealEls.forEach(function (el) { revealIO.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  /* KPI counters */
  var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
  function setCounterFinal(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;
    el.textContent = String(target) + (el.getAttribute('data-suffix') || '');
  }
  function animateCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (isNaN(target)) return;
    var suffix = el.getAttribute('data-suffix') || '';
    var start = null;
    var duration = 900;
    function step(now) {
      if (start === null) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var value = Math.round(target * progress);
      el.textContent = String(value) + suffix;
      if (progress < 1) window.requestAnimationFrame(step);
      else el.textContent = String(target) + suffix;
    }
    window.requestAnimationFrame(step);
  }
  if (counters.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      counters.forEach(setCounterFinal);
    } else {
      var counterIO = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.15 });
      counters.forEach(function (el) { counterIO.observe(el); });
    }
  }

  /* Scroll progress + hero parallax (rAF throttled) */
  var progressBar = document.querySelector('.scroll-progress-bar');
  if (!progressBar) {
    var progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress-bar';
    progress.appendChild(progressBar);
    document.body.appendChild(progress);
  }

  var hero = document.querySelector('.hero');
  var ticking = false;

  function updateScroll() {
    ticking = false;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    progressBar.style.width = (ratio * 100).toFixed(2) + '%';

    if (hero && !reduce) {
      var rect = hero.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        var offset = Math.min(window.scrollY * 0.22, 120);
        hero.style.setProperty('--hero-py', offset.toFixed(1) + 'px');
      }
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateScroll);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateScroll();

  /* Pointer tilt */
  var tiltEls = Array.prototype.slice.call(document.querySelectorAll('[data-tilt]'));
  if (tiltEls.length && !reduce) {
    var clamp = function (value, min, max) { return Math.max(min, Math.min(max, value)); };
    tiltEls.forEach(function (el) {
      el.addEventListener('pointermove', function (event) {
        if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
        var rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var px = (event.clientX - rect.left) / rect.width;
        var py = (event.clientY - rect.top) / rect.height;
        var rotateY = clamp((px - 0.5) * 12, -6, 6);
        var rotateX = clamp((0.5 - py) * -12, -6, 6);
        el.style.transform = 'rotateX(' + rotateX.toFixed(2) + 'deg) rotateY(' + rotateY.toFixed(2) + 'deg)';
      }, { passive: true });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* Projects filter */
  var filterBar = document.querySelector('.filter-bar');
  if (filterBar) {
    filterBar.addEventListener('click', function (event) {
      var btn = event.target.closest('.filter-btn');
      if (!btn) return;
      var value = btn.getAttribute('data-filter') || 'all';
      filterBar.querySelectorAll('.filter-btn').forEach(function (b) {
        b.classList.remove('is-active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-pressed', 'true');
      document.querySelectorAll('.projects-grid [data-category]').forEach(function (card) {
        var show = value === 'all' || card.getAttribute('data-category') === value;
        if (show) card.removeAttribute('hidden');
        else card.setAttribute('hidden', '');
      });
    });
  }

  /* Contact form (Web3Forms) */
  document.querySelectorAll('form[data-web3form]').forEach(function (form) {
    var status = form.querySelector('.form-status');
    function setStatus(text, state) {
      if (!status) return;
      status.textContent = text;
      status.classList.remove('is-error', 'is-success');
      if (state) {
        status.setAttribute('data-state', state);
        status.classList.add(state === 'error' ? 'is-error' : 'is-success');
      } else {
        status.removeAttribute('data-state');
      }
    }
    form.addEventListener('input', function (event) {
      var target = event.target;
      if (target && target.getAttribute && target.getAttribute('aria-invalid') === 'true') {
        target.removeAttribute('aria-invalid');
      }
    });
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      form.classList.add('was-validated');
      var invalid = form.querySelector(':invalid');
      if (invalid) {
        invalid.setAttribute('aria-invalid', 'true');
        try { invalid.focus(); } catch (e) {}
        setStatus('Revisa los campos marcados.', 'error');
        return;
      }
      var keyInput = form.querySelector('input[name="access_key"]');
      var key = keyInput ? keyInput.value.trim() : '';
      if (!key || key.indexOf('{{WEB3FORMS_KEY}}') !== -1) {
        setStatus('Canal de correo en habilitación — el formulario se activará próximamente. Disculpe las molestias.', 'error');
        return;
      }
      setStatus('Enviando…', null);
      var endpoint = form.getAttribute('action') || 'https://api.web3forms.com/submit';
      fetch(endpoint, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          setStatus('Mensaje enviado. Gracias por contactarnos.', 'success');
          form.reset();
          form.classList.remove('was-validated');
        })
        .catch(function () {
          setStatus('No se pudo enviar. Inténtalo de nuevo o escríbenos por correo.', 'error');
        });
    });
  });

  /* Scramble decode — [data-scramble], skipped under reduced motion */
  var scrambleEls = Array.prototype.slice.call(document.querySelectorAll('[data-scramble]'));
  if (scrambleEls.length && !reduce) {
    var SCRAMBLE_CH = '█▚▞/\\<>+*=';
    scrambleEls.forEach(function (el) {
      var original = el.textContent;
      var total = 140 + original.length * 26 + 420;
      var t0 = performance.now();
      function decode(now) {
        var t = now - t0;
        var out = '';
        for (var i = 0; i < original.length; i++) {
          var start = 140 + i * 26;
          var end = start + 420;
          if (original.charAt(i) === ' ') out += ' ';
          else if (t < end) out += SCRAMBLE_CH.charAt(Math.floor(Math.random() * SCRAMBLE_CH.length));
          else out += original.charAt(i);
        }
        el.textContent = out;
        if (t < total) window.requestAnimationFrame(decode);
        else el.textContent = original;
      }
      window.requestAnimationFrame(decode);
    });
  }

  /* Chapter scroll-spy on .chapters-index */
  if (!reduce) {
    var chapterIndex = document.querySelector('.chapters-index');
    var chapterLinks = chapterIndex ? chapterIndex.querySelectorAll('a[href^="#"]') : null;
    if (chapterLinks && chapterLinks.length) {
      var chapterSections = [];
      chapterLinks.forEach(function (link) {
        var id = link.getAttribute('href').slice(1);
        var section = document.getElementById(id);
        if (section) chapterSections.push({ link: link, section: section });
      });
      if (chapterSections.length) {
        function updateChapterSpy() {
          var viewportHeight = window.innerHeight;
          var closestIdx = -1;
          var closestDist = Infinity;
          for (var i = 0; i < chapterSections.length; i++) {
            var s = chapterSections[i].section;
            var rect = s.getBoundingClientRect();
            var sectionTop = rect.top;
            var sectionBottom = rect.bottom;
            var dist = Math.abs((sectionTop + sectionBottom / 2) - viewportHeight / 2);
            if (sectionTop < viewportHeight * 0.75 && sectionBottom > viewportHeight * 0.25) {
              if (dist < closestDist) {
                closestDist = dist;
                closestIdx = i;
              }
            }
          }
          chapterLinks.forEach(function (link) {
            link.removeAttribute('aria-current');
            link.classList.remove('is-active');
          });
          if (closestIdx >= 0) {
            chapterLinks[closestIdx].setAttribute('aria-current', 'page');
            chapterLinks[closestIdx].classList.add('is-active');
          }
        }
        window.addEventListener('scroll', updateChapterSpy, { passive: true });
        window.addEventListener('resize', updateChapterSpy);
        updateChapterSpy();
      }
    }
  }

  /* Footer year */
  var year = new Date().getFullYear();
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = year; });
})();
