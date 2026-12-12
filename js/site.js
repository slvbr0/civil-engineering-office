/* Civil-NVIDIA-Web — vanilla, defer-safe */
(function () {
  'use strict';

  /* Reduced motion */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    document.documentElement.classList.add('reduced-motion');
    document.querySelectorAll('.hero-video').forEach(function (video) {
      video.autoplay = false;
      video.removeAttribute('autoplay');
      try { video.pause(); } catch (e) {}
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
      if (state) status.setAttribute('data-state', state);
      else status.removeAttribute('data-state');
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var keyInput = form.querySelector('input[name="access_key"]');
      var key = keyInput ? keyInput.value.trim() : '';
      if (!key || key.indexOf('{{WEB3FORMS_KEY}}') !== -1) {
        setStatus('Formulario en configuración (Trial 2)', 'error');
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
        })
        .catch(function () {
          setStatus('No se pudo enviar. Inténtalo de nuevo o escríbenos por correo.', 'error');
        });
    });
  });

  /* Footer year */
  var year = new Date().getFullYear();
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = year; });
})();
