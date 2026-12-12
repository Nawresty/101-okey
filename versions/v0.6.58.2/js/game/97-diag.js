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
  let longTasks = 0;
  let loafCount = 0;
  let loafWorst = 0;
  let loafTop = null;

  /* v0.6.5: GPU / yazılım raster tespiti.
     "SwiftShader" → tarayıcı CPU ile raster ediyor (performans nedeni budur). */
  /* v0.6.58.2 (D5): GPU bilgisi BİR KEZ alınıp önbelleğe konur.
     Eskiden her 500 ms'de yeni canvas + WebGL context açılıyor, kapatılmıyordu;
     ~8 saniyede Chrome'un context limitine (16) ulaşıp context kaybı oluyordu. */
  let gpuCache = null;
  function gpuInfo() {
    if (gpuCache) return gpuCache;
    try {
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl') || cv.getContext('experimental-webgl');
      if (!gl) {
        gpuCache = { renderer: 'webgl yok', software: null };
        return gpuCache;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
      gpuCache = { renderer: renderer.slice(0, 80), software: /swiftshader|llvmpipe|software/i.test(renderer) };
      // context'i serbest bırak
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return gpuCache;
    } catch (err) {
      gpuCache = { renderer: 'okunamadı', software: null };
      return gpuCache;
    }
  }

  try {
    new PerformanceObserver((list) => { longTasks += list.getEntries().length; })
      .observe({ entryTypes: ['longtask'] });
  } catch (err) { /* desteklenmiyor */ }
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        loafCount += 1;
        const dur = e.duration || 0;
        if (dur > loafWorst) {
          loafWorst = dur;
          /* v0.6.5: en uzun karenin KAYNAĞI (hangi script / render fazı) */
          const src = (e.scripts || []).map((sc) => (sc.sourceURL || '').split('/').pop()).filter(Boolean);
          loafTop = {
            ms: Math.round(dur),
            render: Math.round(e.renderStart ? e.startTime + dur - e.renderStart : 0),
            styleLayout: Math.round(e.styleAndLayoutStart ? e.startTime + dur - e.styleAndLayoutStart : 0),
            blocking: Math.round(e.blockingDuration || 0),
            scripts: src.slice(0, 2),
          };
        }
      }
    }).observe({ type: 'long-animation-frame', buffered: false });
  } catch (err) { /* Firefox'ta yok */ }

  /* Sekme arka plana düşerse rAF kısılır; örnekler geçersiz olur. */
  function resetSamples() {
    fps = [];
    lastFrame = performance.now();
  }
  /* Oyun başında sayaçları sıfırla: sayfa yükleme/parse gürültüsü
     "oyun jank" gibi görünmesin. */
  function resetCounters() {
    longTasks = 0;
    loafCount = 0;
    loafWorst = 0;
    loafTop = null;
    resetSamples();
  }
  /* v0.6.58.2 (M1): monkey-patch yerine kanca. */
  N.addHook('startRound', resetCounters);

  document.addEventListener('visibilitychange', resetSamples);
  window.addEventListener('focus', resetSamples);
  window.addEventListener('blur', resetSamples);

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
    if (document.visibilityState === 'visible' && document.hasFocus()) {
      fps.push(t - lastFrame);
      if (fps.length > 120) fps.shift();
    }
    lastFrame = t;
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

  let willChangeCache = -1;
  let willChangeTick = 0;
  function sampleWillChange() {
    willChangeTick += 1;
    if (willChangeCache < 0 || willChangeTick % 10 === 1) {
      let n = 0;
      for (const el of document.querySelectorAll('*')) {
        const wc = getComputedStyle(el).willChange;
        if (wc && wc !== 'auto') n += 1;
      }
      willChangeCache = n;
    }
    return willChangeCache;
  }

  function snapshot() {
    const arr = fps.filter((x) => x > 0 && x < 2000);
    /* Son 30 kare: eski yavaş dönemin ortalamayı kilitlemesini önler. */
    const recent = arr.slice(-30);
    const sorted = [...recent].sort((a, b) => a - b);
    const med = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
    const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 0;
    const avg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
    const drop20 = recent.filter((x) => x > 20).length;
    const drop33 = recent.filter((x) => x > 33).length;
    const cur = N.animStats ? N.animStats() : {};
    return {
      url: location.pathname + location.search,
      osReduceMotion: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      appMotion: N.motionSetting || '?',
      animSpeed: N.animSpeed || '?',
      animationsRunning: document.getAnimations().length,
      gpu: gpuInfo(),
      loafTop,
      /* v0.6.58.2 (D1): her 500 ms tüm DOM'u taramak yerine ~5 saniyede bir
         (10 snapshot) hesaplanır. Ölçümün kendisi ölçümü bozmasın. */
      willChangeCount: sampleWillChange(),
      lastFlip: { count: cur.lastCount || 0, duration: cur.lastDuration || 0 },
      /* v0.6.4: "fps" alanı yanlış etiketlenmişti — değerler KARE SÜRESİ (ms).
         Artık hem ms hem gerçek fps veriliyor. */
      fps: {
        avg: Number(avg.toFixed(1)),
        median: Number(med.toFixed(1)),
        p95: Number(p95.toFixed(1)),
        fpsMedian: med > 0 ? Number((1000 / med).toFixed(0)) : 0,
        fpsP95: p95 > 0 ? Number((1000 / p95).toFixed(0)) : 0,
        samples: recent.length,
        dropOver20ms: drop20,
        dropOver33ms: drop33,
        longTasks,
        loaf: { count: loafCount, worst: Math.round(loafWorst) },
        visibility: document.visibilityState,
        focused: document.hasFocus(),
      },
      /* v0.6.4: tam ekran boyama maliyeti (tüm ekran repaint) */
      repaintMs: (() => {
        const t0 = performance.now();
        document.body.style.backgroundPosition =
          document.body.style.backgroundPosition === '0 1px' ? '0 0' : '0 1px';
        void document.body.offsetHeight;
        return Number((performance.now() - t0).toFixed(1));
      })(),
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
    const f = latest.fps;
    body.textContent =
      `reduce(OS)=${latest.osReduceMotion}  motion=${latest.appMotion}  speed=${latest.animSpeed}\n` +
      `kare med=${f.median}ms (${f.fpsMedian}fps) p95=${f.p95}ms (${f.fpsP95}fps) n=${f.samples}  drop>20ms=${f.dropOver20ms} >33ms=${f.dropOver33ms}\n` +
      `long=${f.longTasks} loaf=${f.loaf.count}/${f.loaf.worst}ms  vis=${f.visibility} focus=${f.focused}\n` +
      `gpu=${latest.gpu.renderer}${latest.gpu.software ? '  ⚠ YAZILIM RASTER (CPU)' : ''}  will-change=${latest.willChangeCount}\n` +
      (latest.loafTop ? `loafTop=${latest.loafTop.ms}ms render=${latest.loafTop.render} style/layout=${latest.loafTop.styleLayout} ${latest.loafTop.scripts.join(',')}\n` : '') +
      `anim=${latest.animationsRunning}  flip=${latest.lastFlip.count}/${latest.lastFlip.duration}ms  repaint≈${latest.repaintMs}ms\n` +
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
