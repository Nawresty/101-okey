/* ==========================================================
   game/97-diag.js — v0.6.1 teşhis paneli
   ----------------------------------------------------------
   Yalnızca `?diag=1` ile çalışır. Sağ altta küçük panel:
   OS/uygulama hareket tercihi, FPS, animasyon sayısı, dokunma
   olayları, hata sayısı. "Kopyala" panoya JSON yazar.
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const params = new URLSearchParams(window.location.search);
  if (params.get('diag') !== '1') return;

  const events = [];
  const errors = [];
  let fps = [];
  let lastFrame = performance.now();

  window.addEventListener('error', (e) => {
    errors.push(String((e.error && e.error.message) || e.message).slice(0, 120));
    if (errors.length > 5) errors.shift();
  });

  function describe(el) {
    if (!el) return '?';
    const id = el.id ? `#${el.id}` : '';
    const cls = typeof el.className === 'string' && el.className
      ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
      : '';
    return (el.tagName || '?').toLowerCase() + id + cls;
  }

  for (const type of ['pointerdown', 'pointerup', 'click', 'pointercancel']) {
    document.addEventListener(type, (e) => {
      events.push(`${type} ${describe(e.target)}`);
      if (events.length > 10) events.shift();
    }, true);
  }

  function tick(t) {
    fps.push(t - lastFrame);
    lastFrame = t;
    if (fps.length > 90) fps.shift();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  const panel = document.createElement('div');
  panel.className = 'diag-panel';
  panel.setAttribute('role', 'status');
  panel.innerHTML = '<pre class="diag-body"></pre><button type="button" class="diag-copy">Kopyala</button>';
  document.body.appendChild(panel);
  const body = panel.querySelector('.diag-body');
  const copyBtn = panel.querySelector('.diag-copy');

  function snapshot() {
    const arr = fps.filter((x) => x > 0 && x < 400);
    const avg = arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    const cur = N.animStats ? N.animStats() : {};
    return {
      url: location.pathname + location.search,
      osReduceMotion: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      appMotion: N.motionSetting || '?',
      animSpeed: N.animSpeed || '?',
      animationsRunning: document.getAnimations().length,
      lastFlip: { count: cur.lastCount || 0, duration: cur.lastDuration || 0 },
      fps: { avg: Number(avg.toFixed(1)), frames: arr.length },
      dpr: window.devicePixelRatio || 1,
      viewport: [window.innerWidth, window.innerHeight],
      cores: navigator.hardwareConcurrency || null,
      memory: navigator.deviceMemory || null,
      touch: 'ontouchstart' in window,
      events: events.slice(),
      errors: errors.slice(),
      ua: navigator.userAgent.slice(0, 120),
    };
  }

  let latest = snapshot();
  function refresh() {
    latest = snapshot();
    body.textContent =
      `reduce(OS)=${latest.osReduceMotion}  motion=${latest.appMotion}  speed=${latest.animSpeed}\n` +
      `fps=${latest.fps.avg} (n=${latest.fps.frames})  anim=${latest.animationsRunning}  flip=${latest.lastFlip.count}/${latest.lastFlip.duration}ms\n` +
      `vp=${latest.viewport.join('x')} dpr=${latest.dpr} cores=${latest.cores} mem=${latest.memory}\n` +
      `events: ${latest.events.slice(-3).join(' | ') || '-'}` +
      (latest.errors.length ? `\nerr: ${latest.errors[latest.errors.length - 1]}` : '');
  }

  copyBtn.addEventListener('click', async () => {
    const text = JSON.stringify(latest, null, 1);
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = 'Kopyalandı';
    } catch (err) {
      console.log(text);
      copyBtn.textContent = 'Konsolda';
    }
    window.setTimeout(() => { copyBtn.textContent = 'Kopyala'; }, 1500);
  });

  refresh();
  window.setInterval(refresh, 500);
  console.log('[okey diag]', snapshot());
  N.diagSnapshot = () => latest;
})();
