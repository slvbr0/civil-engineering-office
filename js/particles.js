/* Hero particle field — SPH-ish flow, pointer repels, reduced-motion static. */
(function () {
  'use strict';

  var canvas = document.getElementById('particle-field');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var DPR = Math.min(window.devicePixelRatio || 1, 1.75);
  var W = 0, H = 0;
  var parts = [];
  var running = false;
  var userPaused = false;
  var pauseBtn = document.querySelector('[data-particle-action="pause"]');
  var resetBtn = document.querySelector('[data-particle-action="reset"]');
  var rafId = 0;
  var inView = true;
  var pointer = { x: -99999, y: -99999, active: false };
  var drainGrad = null;
  var posX = [], posY = [], posR = [];

  /* Slider config with defaults matching proposal */
  var config = {
    particleCount: 455,
    flowVelocity: 3,
    drainPos: 82
  };

  /* Get particle count: slider value or device default */
  function count() {
    var slider = document.getElementById('particle-count');
    return slider ? parseInt(slider.value, 10) || 280 : (window.innerWidth < 640 ? 280 : 650);
  }

  function fit() {
    var rect = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width * DPR));
    H = Math.max(1, Math.round(rect.height * DPR));
    canvas.width = W;
    canvas.height = H;
    var drainX = config.drainPos / 100;
    var cx = W * drainX, cy = H * 0.62;
    drainGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * 0.4);
    drainGrad.addColorStop(0, 'rgba(110,231,183,.18)');
    drainGrad.addColorStop(1, 'rgba(110,231,183,0)');
  }

  function seed() {
    parts = [];
    var n = count();
    for (var i = 0; i < n; i++) {
      parts.push({
        x: Math.random(),
        y: Math.random(),
        s: Math.random() * 1.8 + 0.6,
        v: 0.0006 + Math.random() * 0.0016,
        em: Math.random() < 0.28
      });
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    /* terrain contour glow near the drain (gradient cached in fit) */
    if (drainGrad) {
      ctx.fillStyle = drainGrad;
      ctx.fillRect(0, 0, W, H);
    }

    var radius = 150 * DPR;
    var r2 = radius * radius;
    var n = parts.length;
    for (var i = 0; i < n; i++) {
      var p = parts[i];
      var px = p.x * W;
      var py = p.y * H * (0.55 + 0.45 * p.x) + H * 0.28 * Math.sin(p.y * 9 + p.x * 4);
      var ox = 0, oy = 0;
      if (pointer.active) {
        var dx = px - pointer.x;
        var dy = py - pointer.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < r2) {
          var d = Math.sqrt(d2) + 1e-3;
          var f = (radius - d) / d;
          ox = dx * f;
          oy = dy * f;
        }
      }
      posX[i] = px + ox;
      posY[i] = py + oy;
      posR[i] = p.s * DPR;
    }

    /* emerald pass — one fillStyle for the group */
    ctx.fillStyle = 'rgba(110,231,183,.95)';
    for (var e = 0; e < n; e++) {
      if (!parts[e].em) continue;
      ctx.beginPath();
      ctx.arc(posX[e], posY[e], posR[e], 0, Math.PI * 2);
      ctx.fill();
    }

    /* pale pass — one fillStyle for the group */
    ctx.fillStyle = 'rgba(190,220,255,.8)';
    for (var g = 0; g < n; g++) {
      if (parts[g].em) continue;
      ctx.beginPath();
      ctx.arc(posX[g], posY[g], posR[g], 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function step() {
    var velFactor = config.flowVelocity / 3;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.x += p.v * velFactor;
      p.y += Math.sin(p.x * 7 + p.y * 3) * 0.00035;
      if (p.x > 0.55) p.y += (0.62 - p.y) * 0.004;
      if (p.x > 1) { p.x = Math.random() * 0.08; p.y = Math.random(); }
    }
  }

  function frame() {
    step();
    render();
    if (running && !reduce) rafId = window.requestAnimationFrame(frame);
  }

  function start() {
    if (reduce || rafId) return;
    running = true;
    rafId = window.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
  }

  /* single source of truth for play/pause */
  function sync() {
    if (reduce) { running = false; render(); return; }
    if (userPaused) { stop(); render(); return; }
    if (inView && !document.hidden) start();
    else stop();
  }

  /* Canvas is pointer-events:none; bind on the hero so overlays bubble events here. */
  var hero = canvas.closest('.hero') || canvas.parentElement || canvas;
  hero.addEventListener('pointermove', function (event) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) * DPR;
    pointer.y = (event.clientY - rect.top) * DPR;
    pointer.active = true;
    if (reduce) render();
  }, { passive: true });

  hero.addEventListener('pointerleave', function () {
    pointer.active = false;
    if (reduce) render();
  }, { passive: true });

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      DPR = Math.min(window.devicePixelRatio || 1, 1.75);
      fit();
      if (reduce || userPaused) render();
    }, 150);
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
      sync();
    }, { threshold: 0 });
    io.observe(canvas);
  }

  document.addEventListener('visibilitychange', sync);

  if (pauseBtn) {
    pauseBtn.addEventListener('click', function () {
      userPaused = !userPaused;
      pauseBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      pauseBtn.textContent = userPaused ? 'Reanudar partículas' : 'Pausar partículas';
      canvas.dataset.paused = userPaused ? 'true' : 'false';
      sync();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      seed();
      if (reduce || userPaused) render();
    });
  }

  /* Slider controls: particle count, flow velocity, drain position */
  var countSlider = document.getElementById('particle-count');
  var velSlider = document.getElementById('flow-velocity');
  var drainSlider = document.getElementById('drain-pos');
  var countVal = document.getElementById('particle-count-val');
  var velVal = document.getElementById('flow-velocity-val');
  var drainVal = document.getElementById('drain-pos-val');

  function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }

  if (countSlider) {
    countSlider.addEventListener('input', function () {
      config.particleCount = parseInt(this.value, 10);
      if (countVal) countVal.textContent = config.particleCount;
      seed();
      if (reduce || userPaused || !running) render();
    });
  }
  if (countVal) { countVal.textContent = config.particleCount; }

  if (velSlider) {
    velSlider.addEventListener('input', function () {
      config.flowVelocity = parseFloat(this.value) || 3;
      if (velVal) velVal.textContent = config.flowVelocity.toFixed(1) + '\u00d7';
    });
  }
  if (velVal) { velVal.textContent = config.flowVelocity.toFixed(1) + '\u00d7'; }

  if (drainSlider) {
    drainSlider.addEventListener('input', function () {
      config.drainPos = parseInt(this.value, 10);
      if (drainVal) drainVal.textContent = config.drainPos + '%';
      fit();
      render();
    });
  }
  if (drainVal) { drainVal.textContent = config.drainPos + '%'; }

  fit();
  seed();
  canvas.dataset.static = reduce ? 'true' : 'false';
  canvas.dataset.paused = 'false';
  if (reduce) render();
  else sync();
})();
