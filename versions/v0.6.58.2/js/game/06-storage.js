/* ==========================================================
   game/06-storage.js — 4c: kalıcı depolama (ayarlar)
   ----------------------------------------------------------
   `localStorage` + güvenli geri dönüş. `file://` altında
   erişim engellenirse bellek içi kopya kullanılır.
   Anahtar sürümlüdür: okey.settings.v1
   ========================================================== */
(() => {
  'use strict';
  const KEY = 'okey.settings.v1';

  const DEFAULTS = Object.freeze({
    version: 1,
    name: 'Sen',
    tileSize: 'normal', // normal | large
    contrast: false,
    sound: true,
  });

  let memory = null; // localStorage yoksa/başarısızsa
  let usable = true;

  function sanitize(raw) {
    const out = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return out;
    if (typeof raw.name === 'string') {
      const name = raw.name.trim().slice(0, 12);
      if (name) out.name = name;
    }
    if (['normal', 'large'].includes(raw.tileSize)) out.tileSize = raw.tileSize;
    out.contrast = !!raw.contrast;
    out.sound = raw.sound !== false;
    out.version = DEFAULTS.version;
    return out;
  }

  function load() {
    if (!usable) return sanitize(memory);

    /* v0.6.58.2 (E19): ERİŞİM hatası ile BOZUK KAYIT ayrıldı.
       Erişim hatası → kalıcılık kapanır.
       JSON.parse hatası → yalnız bu kayıt yok sayılır, kalıcılık korunur. */
    let text = null;
    try {
      text = window.localStorage.getItem(KEY);
    } catch (err) {
      usable = false;
      console.warn('[okey] localStorage kullanılamıyor; bellek içi ayar:', err && err.name);
      return sanitize(memory);
    }
    if (!text) return { ...DEFAULTS };
    try {
      return sanitize(JSON.parse(text));
    } catch (err) {
      console.warn('[okey] ayar kaydı bozuk; varsayılan kullanılacak:', err && err.name);
      return { ...DEFAULTS };
    }
  }

  function save(settings) {
    const clean = sanitize(settings);
    memory = clean;
    if (!usable) return clean;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(clean));
    } catch (err) {
      usable = false;
      console.warn('[okey] ayarlar kaydedilemedi; bellek içi kullanılacak:', err && err.name);
    }
    return clean;
  }

  function reset() {
    memory = null;
    if (usable) {
      try { window.localStorage.removeItem(KEY); } catch (err) { usable = false; }
    }
    return { ...DEFAULTS };
  }

  function isPersistent() {
    return usable;
  }

  window.OkeyStorage = { KEY, DEFAULTS, load, save, reset, sanitize, isPersistent };
})();
