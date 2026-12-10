/* ==========================================================
   game/16-settings.js — 4c: ayarlar ekranı
   ----------------------------------------------------------
   15-flip'ten SONRA yüklenir (DUR tabanını okur).
   Depolama: game/06-storage.js (localStorage + bellek yedeği).
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { $, state } = N;
  const S = window.OkeyStorage;
  if (!S) return;

  const BASE_DUR = { ...(N.flipDurations || {}) };
  let current = S.load();

  function els() {
    return {
      modal: $('settingsModal'),
      name: $('setName'),
      speed: $('setSpeed'),
      motion: $('setMotion'),
      tileSize: $('setTileSize'),
      contrast: $('setContrast'),
      sound: $('setSound'),
      note: $('settingsNote'),
      reset: $('setReset'),
      close: $('setClose'),
    };
  }

  /* ---------- Uygulama ---------- */
  function apply(settings) {
    current = settings;
    const root = document.documentElement;

    // Oyuncu adı
    const name = (settings.name || 'Sen').trim() || 'Sen';
    if (state.players && state.players[0]) state.players[0].name = name;
    const nameEl = $('youName');
    if (nameEl) nameEl.textContent = name;

    // Hareket / animasyon
    N.motionSetting = settings.motion;
    N.animSpeed = settings.animSpeed;
    N.soundEnabled = !!settings.sound;
    /* v0.6.1: 'reduced' yalnızca uygulama içi tercih; OS tercihi dikkate alınmaz. */
    const noAnim = settings.motion === 'reduced' || settings.animSpeed === 'off';
    const factor = settings.animSpeed === 'fast' ? 0.6 : 1;
    if (N.flipDurations) {
      for (const key of Object.keys(BASE_DUR)) {
        N.flipDurations[key] = noAnim ? 0 : Math.round(BASE_DUR[key] * factor);
      }
    }
    root.dataset.motion = settings.motion;
    root.classList.toggle('no-anim', noAnim);
    root.classList.toggle('motion-reduced', settings.motion === 'reduced');

    // Görsel tercihler
    root.classList.toggle('is-large-tiles', settings.tileSize === 'large');
    root.classList.toggle('is-high-contrast', !!settings.contrast);
  }

  function syncForm() {
    const e = els();
    if (!e.modal) return;
    e.name.value = current.name;
    e.speed.value = current.animSpeed;
    e.motion.value = current.motion;
    e.tileSize.value = current.tileSize;
    e.contrast.checked = !!current.contrast;
    e.sound.checked = !!current.sound;
    e.note.textContent = S.isPersistent()
      ? 'Ayarlar bu cihazda saklanır.'
      : 'Depolama kapalı: ayarlar yalnızca bu oturum için geçerli.';
  }

  function commit(patch) {
    current = S.save({ ...current, ...patch });
    apply(current);
    syncForm();
  }

  /* ---------- Aç / kapat ---------- */
  function openSettings() {
    const e = els();
    if (!e.modal) return;
    syncForm();
    N.openModal(e.modal);
    e.name.focus({ preventScroll: true });
  }

  function closeSettings() {
    const e = els();
    if (!e.modal) return;
    N.closeModal(e.modal);
  }

  /* ---------- Bağlama ---------- */
  function bind() {
    const e = els();
    if (!e.modal) return;

    const menuBtn = $('menuSettingsBtn');
    const pauseBtn = $('pauseSettingsBtn');
    for (const btn of [menuBtn, pauseBtn]) {
      if (!btn) continue;
      btn.disabled = false;
      btn.textContent = 'Ayarlar';
      btn.addEventListener('click', openSettings);
    }

    e.name.addEventListener('input', () => {
      const name = e.name.value.trim().slice(0, 12) || 'Sen';
      commit({ name });
    });
    e.speed.addEventListener('change', () => commit({ animSpeed: e.speed.value }));
    e.motion.addEventListener('change', () => commit({ motion: e.motion.value }));
    e.tileSize.addEventListener('change', () => commit({ tileSize: e.tileSize.value }));
    e.contrast.addEventListener('change', () => commit({ contrast: e.contrast.checked }));
    e.sound.addEventListener('change', () => commit({ sound: e.sound.checked }));
    e.reset.addEventListener('click', () => {
      current = S.reset();
      apply(current);
      syncForm();
      N.toast('Ayarlar sıfırlandı.');
    });
    e.close.addEventListener('click', closeSettings);
    e.modal.addEventListener('click', (event) => {
      if (event.target === e.modal) closeSettings();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !e.modal.hidden) closeSettings();
    });
  }

  apply(current);
  syncForm();
  bind();

  Object.assign(N, {
    openSettings,
    closeSettings,
    applySettings: apply,
    getSettings: () => ({ ...current }),
    resetSettings: () => {
      current = S.reset();
      apply(current);
      syncForm();
    },
  });
})();
