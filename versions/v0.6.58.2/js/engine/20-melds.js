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

    /* v0.6.58.1: PER ve SETTE EN FAZLA 1 OKEY.
       Aynı perde iki okey kullanılamaz (kullanıcı kuralı).
       İstisna: ÇİFT perleri — onlar bu fonksiyondan geçmez
       (bkz. engine/40-plan.js readRackClusters çift dalı). */
    if (wilds.length > 1) {
      return { ok: false, error: 'Bir perde en fazla 1 okey kullanılabilir.' };
    }

    if (naturals.length === 0) {
      /* v0.6.58.2 (E5): erişilemez dal — oyunda 2 gerçek okey var, "tamamen
         okeyden per" için 3+ gerekir ve `wilds.length > 1` kontrolü de buna
         izin vermez. Savunma amaçlı reddedilir. */
      return { ok: false, error: 'Per en az bir gerçek taş içermeli.' };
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

      /* v0.6.57: SERİ PERLER DİZİLİŞ SIRASINA GÖRE GEÇERLİ.
         Eskiden yalnız sayı kümesine bakılıyordu; 4-6-5 dizilse bile
         "4-5-6" sayılıp puana giriyordu. Artık ıstakadaki sıra küçükten
         büyüğe olmalı (wild'lar boşluğu doldurur).
         SETLER için böyle bir şart yok (renk sırası serbest). */
      let expected = null;
      for (const t of tiles) {
        if (isWild(t, okey)) {
          if (expected !== null) expected += 1;
          continue;
        }
        if (expected === null) {
          expected = t.num + 1;
        } else if (t.num !== expected) {
          return { ok: false, error: 'Seri taşları küçükten büyüğe sıralı olmalı.' };
        } else {
          expected += 1;
        }
      }
      return { ok: true, kind: 'run', wilds: wilds.length };
    }

    return { ok: false, error: 'Taşlar ne per ne de grup oluşturuyor.' };
  }


  Object.assign(NS, {
    validateMeld,
  });
})();
