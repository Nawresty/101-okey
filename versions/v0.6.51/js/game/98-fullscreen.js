/* ==========================================================
   game/98-fullscreen.js — v0.6.5 tam ekran + otomatik yatay
   ----------------------------------------------------------
   Mobil tarayıcılarda adres barı yüksekliği tarayıcıya göre
   değişiyor; bu da viewport'u ve UI ölçeğini tutarsız yapıyor.
   Tam ekranda adres barı olmadığı için ölçek sabitlenir.

   API'ler:
     • Element.requestFullscreen({navigationUI:'hide'})
     • screen.orientation.lock('landscape')  (yalnız tam ekranda)
   Kısıtlar:
     • Kullanıcı jesti zorunlu (tıklama içinde çağrılmalı)
     • iOS Safari orientation.lock desteklemez → sessizce ikincil yol
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const root = document.documentElement;

  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function supported() {
    return !!(root.requestFullscreen || root.webkitRequestFullscreen);
  }

  function orientationSupported() {
    return !!(screen.orientation && typeof screen.orientation.lock === 'function');
  }

  async function enter() {
    if (!supported()) return { ok: false, reason: 'unsupported' };
    try {
      if (!fsElement()) {
        const req = root.requestFullscreen || root.webkitRequestFullscreen;
        await req.call(root, { navigationUI: 'hide' });
      }
    } catch (err) {
      return { ok: false, reason: 'fullscreen-rejected' };
    }

    // Tam ekran sonrası yön kilidi (desteklenmiyorsa sorun değil)
    if (orientationSupported()) {
      try {
        await screen.orientation.lock('landscape');
      } catch (err) {
        return { ok: true, locked: false };
      }
    }
    root.classList.add('is-fullscreen');
    if (N.fitMeldGrid) N.fitMeldGrid();
    if (N.syncPortrait) N.syncPortrait();
    return { ok: true, locked: orientationSupported() };
  }

  async function exit() {
    try {
      if (orientationSupported() && screen.orientation.unlock) screen.orientation.unlock();
    } catch (err) { /* yok say */ }
    try {
      if (fsElement()) {
        const out = document.exitFullscreen || document.webkitExitFullscreen;
        await out.call(document);
      }
    } catch (err) { /* yok say */ }
    root.classList.remove('is-fullscreen');
    if (N.fitMeldGrid) N.fitMeldGrid();
    if (N.syncPortrait) N.syncPortrait();
  }

  async function toggle() {
    return fsElement() ? (await exit(), { ok: true, active: false }) : { ...(await enter()), active: true };
  }

  // Tam ekrandan çıkılırsa (Esc / sistem) durumu temizle
  for (const evt of ['fullscreenchange', 'webkitfullscreenchange']) {
    document.addEventListener(evt, () => {
      const active = !!fsElement();
      root.classList.toggle('is-fullscreen', active);
      if (!active && orientationSupported() && screen.orientation.unlock) {
        try { screen.orientation.unlock(); } catch (err) { /* yok say */ }
      }
      if (N.fitMeldGrid) N.fitMeldGrid();
      if (N.syncPortrait) N.syncPortrait();
    });
  }

  /* ---------- Portre kapısındaki düğme ---------- */
  const gateBtn = document.getElementById('gateFullscreen');
  if (gateBtn) {
    gateBtn.addEventListener('click', async () => {
      const res = await toggle();
      if (!res.ok && N.toast) {
        N.toast('Bu tarayıcı otomatik tam ekranı desteklemiyor; telefonu elle çevir.');
      } else if (res.ok && !res.locked && N.toast) {
        N.toast('Tam ekran açıldı. Otomatik çevirme desteklenmiyor.');
      }
    });
  }

  /* ---------- Ayarlardaki düğme ---------- */
  const setBtn = document.getElementById('setFullscreen');
  if (setBtn) {
    setBtn.addEventListener('click', async () => {
      const res = await toggle();
      setBtn.textContent = res.active ? 'Tam ekrandan çık' : 'Tam ekran';
    });
  }

  // Görünürlük: ayar düğmesinin etiketi
  function syncLabels() {
    const active = !!fsElement();
    if (setBtn) setBtn.textContent = active ? 'Tam ekrandan çık' : 'Tam ekran';
  }
  document.addEventListener('fullscreenchange', syncLabels);
  syncLabels();

  Object.assign(N, {
    enterFullscreen: enter,
    exitFullscreen: exit,
    toggleFullscreen: toggle,
    fullscreenActive: () => !!fsElement(),
    fullscreenSupported: supported,
  });
})();
