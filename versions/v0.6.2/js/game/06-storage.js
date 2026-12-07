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
    animSpeed: 'normal', // normal | fast | off
    motion: 'on', // on | reduced (v0.6.1: OS tercihi animasyonları kapatmaz)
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
    if (['normal', 'fast', 'off'].includes(raw.animSpeed)) out.animSpeed = raw.animSpeed;
    if (raw.motion === 'system') out.motion = 'on'; // v0.6.1 göçü
    if (['on', 'reduced'].includes(raw.motion)) out.motion = raw.motion;
    if (['normal', 'large'].includes(raw.tileSize)) out.tileSize = raw.tileSize;
    out.contrast = !!raw.contrast;
    out.sound = raw.sound !== false;
    out.version = DEFAULTS.version;
    return out;
  }

  function load() {
    if (!usable) return sanitize(memory);
    try {
      const text = window.localStorage.getItem(KEY);
      if (!text) return { ...DEFAULTS };
      return sanitize(JSON.parse(text));
    } catch (err) {
      usable = false;
      console.warn('[okey] localStorage kullanılamıyor; bellek içi ayar:', err && err.name);
      return sanitize(memory);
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
