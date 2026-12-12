/* ==========================================================
   game/96-ux.js — v0.6.0 (4f) portre kapısı + ilk kullanım rehberi
   ----------------------------------------------------------
   • Portre: oyun duraklar, "telefonu yatay çevir" katmanı
   • Rehber: 3 adım, bir kez gösterilir (localStorage)
   95-a11y'den sonra yüklenir.
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { HUMAN, state } = N;

  const ONB_KEY = 'okey.onboarding.v1';
  /* Testler ve geliştirme (?debug=1) rehberi otomatik açmaz. */
  const DEBUG = /(?:\?|&)debug=1(?:&|$)/.test(window.location.search);

  /* ---------------- Portre kapısı ---------------- */
  const gate = document.getElementById('portraitGate');
  let pausedByGate = false;

  function isPortrait() {
    return window.matchMedia('(orientation: portrait)').matches;
  }

  function resumeAfterGate() {
    if (!pausedByGate) return;
    pausedByGate = false;
    state.paused = false;
    if (state.over) {
      N.render();
      return;
    }
    if (state.turn === HUMAN) {
      N.render();
      return;
    }
    if (state.phase === 'draw') N.aiDraw();
    else if (state.phase === 'discard') N.aiPlay();
  }

  function syncPortrait() {
    if (!gate) return;
    const portrait = isPortrait();
    const active = state.started && !state.over;
    if (portrait && active) {
      if (!pausedByGate) {
        pausedByGate = true;
        N.clearTimers();
        state.paused = true;
      }
      gate.hidden = false;
      if (N.announce) N.announce('Telefonu yatay çevir. Oyun duraklatıldı.');
    } else {
      gate.hidden = true;
      if (gate.hidden && pausedByGate) resumeAfterGate();
    }
  }

  window.addEventListener('orientationchange', () => window.setTimeout(syncPortrait, 120));
  /* v0.6.58.2 (X1): resize'da debounce — her pikselde matchMedia + DOM yazımı
     yapılmasın. */
  let portraitTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(portraitTimer);
    portraitTimer = window.setTimeout(syncPortrait, 120);
  });

  /* ---------------- İlk kullanım rehberi ---------------- */
  const onb = document.getElementById('onboarding');
  const onbStep = document.getElementById('onbStep');
  const onbTitle = document.getElementById('onbTitle');
  const onbText = document.getElementById('onbText');
  const onbDots = document.getElementById('onbDots');
  const onbNext = document.getElementById('onbNext');
  const onbSkip = document.getElementById('onbSkip');

  const STEPS = [
    { title: 'Taş çek', text: 'Sıran geldiğinde desteye dokun ya da solundaki oyuncunun son attığı taşı al.' },
    { title: 'Diz ve aç', text: 'Taşları perlere ayır. Istaka başlığındaki puan 101’e ulaşınca “Aç”a bas.' },
    { title: 'Taş at', text: 'Bir taşı kendi çöpüne sürükle. Son taşını attığında el biter.' },
  ];
  let step = 0;

  function readDone() {
    try { return window.localStorage.getItem(ONB_KEY) === 'done'; } catch (e) { return true; }
  }

  function writeDone() {
    try { window.localStorage.setItem(ONB_KEY, 'done'); } catch (e) { /* yok say */ }
  }

  function renderStep() {
    if (!onb) return;
    const s = STEPS[step];
    onbStep.textContent = `${step + 1} / ${STEPS.length}`;
    onbTitle.textContent = s.title;
    onbText.textContent = s.text;
    onbDots.replaceChildren(
      ...STEPS.map((_, i) => {
        const d = document.createElement('span');
        d.className = `onb-dot${i === step ? ' is-on' : ''}`;
        return d;
      }),
    );
    onbNext.textContent = step === STEPS.length - 1 ? 'Başla' : 'İleri';
  }

  function openOnboarding() {
    if (!onb) return;
    step = 0;
    renderStep();
    onb.hidden = false;
    N.clearTimers();
    pausedByOnb = true;
    state.paused = true;
    if (onbNext) onbNext.focus({ preventScroll: true });
    if (N.announce) N.announce('İlk kullanım rehberi açıldı');
  }

  let pausedByOnb = false;

  function closeOnboarding() {
    if (!onb || onb.hidden) return;
    onb.hidden = true;
    writeDone();
    const wasPaused = pausedByOnb;
    pausedByOnb = false;
    state.paused = false;
    if (wasPaused) {
      if (state.turn === HUMAN || state.over) N.render();
      else if (state.phase === 'draw') N.aiDraw();
      else if (state.phase === 'discard') N.aiPlay();
    }
    if (N.announce) N.announce('Rehber kapatıldı');
  }

  if (onbNext) {
    onbNext.addEventListener('click', () => {
      if (step < STEPS.length - 1) {
        step += 1;
        renderStep();
        return;
      }
      closeOnboarding();
    });
  }
  if (onbSkip) onbSkip.addEventListener('click', closeOnboarding);

  const resetBtn = document.getElementById('setOnboarding');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      try { window.localStorage.removeItem(ONB_KEY); } catch (e) { /* yok say */ }
      N.closeModal(document.getElementById('settingsModal'), true);
      openOnboarding();
    });
  }

  /* v0.6.1: OS "hareketi azalt" açık olsa bile animasyonlar çalışır.
     Kullanıcıya bir kez bilgi ver (uygulama ayarı belirleyici). */
  /* v0.6.58.2 (X2): `motionSetting` artık her zaman 'on'; ölü koşul kaldırıldı.
     Mesaj da güncel: animasyonlar OS tercihinden bağımsız. */
  function maybeMotionHint() {
    if (DEBUG) return;
    let osReduce = false;
    try { osReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return; }
    if (!osReduce) return;
    try { if (window.sessionStorage.getItem('okey.motionHint') === '1') return; } catch (e) { /* yok say */ }
    try { window.sessionStorage.setItem('okey.motionHint', '1'); } catch (e) { /* yok say */ }
    if (N.toast) N.toast('Sistem hareketi azaltıyor olabilir; oyun animasyonları her zaman açık.');
  }

  /* ---------------- Açılış ---------------- */
  function boot() {
    syncPortrait();
    maybeMotionHint();
    if (!DEBUG && !readDone() && state.started && !state.over) openOnboarding();
  }

  /* v0.6.58.2 (M1): monkey-patch yerine kanca. */
  N.addHook('startRound', () => {
    syncPortrait();
    if (!DEBUG && !readDone()) {
      window.setTimeout(() => {
        if (!onb || onb.hidden) openOnboarding();
      }, 700);
    }
  });

  Object.assign(N, {
    openOnboarding,
    closeOnboarding,
    syncPortrait,
    isPortrait,
  });

  window.setTimeout(boot, 0);
})();
