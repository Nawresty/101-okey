/* ==========================================================
   engine/20-melds.js — Per dogrulama
   ========================================================== */
(() => {
  'use strict';
  const NS = (window.OkeyEngine = window.OkeyEngine || {});
  const { isWild } = NS;

  function validateMeld(tiles, okey) {
    if (!Array.isArray(tiles) || tiles.length < 3) {
      return { ok: false, error: 'Bir per/grup en az 3 taş olmalı.' };
    }
    if (tiles.length > 13) {
      return { ok: false, error: 'Bir grup en fazla 13 taş olabilir.' };
    }
    const wilds = tiles.filter((t) => isWild(t, okey));
    const naturals = tiles.filter((t) => !isWild(t, okey));

    if (naturals.length === 0) {
      if (tiles.length > 4) return { ok: false, error: 'Okeyden per en fazla 4 taş olabilir.' };
      return { ok: true, kind: 'set', wilds: wilds.length };
    }

    const nums = new Set(naturals.map((t) => t.num));
    const colors = new Set(naturals.map((t) => t.color));

    if (nums.size === 1) {
      if (colors.size !== naturals.length) {
        return { ok: false, error: 'Perde aynı renkten iki taş bulunamaz.' };
      }
      if (tiles.length > 4) return { ok: false, error: 'Per en fazla 4 taş olabilir.' };
      return { ok: true, kind: 'set', wilds: wilds.length };
    }

    if (colors.size === 1) {
      if (nums.size !== naturals.length) {
        return { ok: false, error: 'Grupta aynı sayıdan iki taş bulunamaz.' };
      }
      const sorted = [...nums].sort((a, b) => a - b);
      const span = sorted[sorted.length - 1] - sorted[0] + 1;
      if (span > tiles.length) return { ok: false, error: 'Taşlar ardışık değil.' };
      return { ok: true, kind: 'run', wilds: wilds.length };
    }

    return { ok: false, error: 'Taşlar ne per ne de grup oluşturuyor.' };
  }


  Object.assign(NS, {
    validateMeld,
  });
})();
