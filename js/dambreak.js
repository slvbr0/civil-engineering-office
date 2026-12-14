/* Dam-break simulation — SPH-lite particles with gravity + floor/walls + dam gate */
(function () {
  'use strict';

  var canvas = document.getElementById('dam-break');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduce) {
    canvas.style.display = 'none';
    return;
  }

  var W = canvas.width;
  var H = canvas.height;
  var DPR = Math.min(window.devicePixelRatio || 1, 1.75);

  /* Mobile caps: 280 particles on mobile, 650 on desktop */
  var MAX_PARTICLES = window.innerWidth < 390 ? 280 : 650;
  var parts = [];
  var running = true;
  var rafId = 0;

  /* Dam gate position */
  var gateOpen = false;
  var gateWidth = 40;
  var gateX = W * 0.75;

  /* Physics */
  var gravity = 0.0018;
  var damping = 0.995;

  /* Control buttons */
  var releaseBtn = document.getElementById('dam-release');
  var resetBtn = document.getElementById('dam-reset');

  function initParticles() {
    parts = [];
    var n = MAX_PARTICLES;
    for (var i = 0; i < n; i++) {
      parts.push({
        x: W * 0.3 + Math.random() * 0.2,
        y: Math.random() * 0.4,
        vx: 0,
        vy: 0,
        r: 3,
        color: 'rgba(110,231,183,0.9)'
      });
    }
  }

  function update() {
    if (!running) return;

    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];

      /* Apply gravity */
      p.vy += gravity;

      /* Dam gate effect: particles flow past gate */
      if (!gateOpen && p.x > gateX - gateWidth && p.x < gateX + gateWidth && p.y < 0.3) {
        p.vx = 0;
        p.x = gateX - gateWidth - p.r;
      }

      /* Update position */
      p.x += p.vx;
      p.y += p.vy;

      /* Apply damping */
      p.vx *= damping;
      p.vy *= damping;

      /* Floor collision */
      if (p.y + p.r > H) {
        p.y = H - p.r;
        p.vy *= -0.3;
      }

      /* Wall collisions */
      if (p.x - p.r < 0) { p.x = p.r; p.vx *= -0.5; }
      if (p.x + p.r > W) { p.x = W - p.r; p.vx *= -0.5; }
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    /* Draw floor */
    ctx.fillStyle = 'rgba(110,231,183,0.15)';
    ctx.fillRect(0, H * 0.9, W, H * 0.1);

    /* Draw dam gate */
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(gateX - gateWidth, 0, gateX * 2 - gateX + gateWidth, H * 0.3);

    /* Draw particles */
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
  }

  function frame() {
    update();
    render();
    rafId = window.requestAnimationFrame(frame);
  }

  function start() {
    if (rafId) return;
    running = true;
    frame();
  }

  function stop() {
    running = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function resetAll() {
    gateOpen = false;
    if (releaseBtn) {
      releaseBtn.setAttribute('aria-pressed', 'false');
      releaseBtn.textContent = 'Liberar dique';
    }
    initParticles();
    render();
  }

  /* Control handlers */
  if (releaseBtn) {
    releaseBtn.addEventListener('click', function () {
      gateOpen = !gateOpen;
      releaseBtn.setAttribute('aria-pressed', gateOpen ? 'true' : 'false');
      if (gateOpen) {
        releaseBtn.textContent = 'Cerrar dique';
      } else {
        releaseBtn.textContent = 'Liberar dique';
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      resetAll();
    });
  }

  /* Initialize */
  initParticles();
  render();
  start();
})();