/* ==========================================================
   engine/10-tiles.js — Tas temel islemleri
   ========================================================== */
(() => {
  'use strict';
  const NS = (window.OkeyEngine = window.OkeyEngine || {});
  const { COLORS, COLOR_NAMES, COLOR_ORDER, COPIES, FAKE_COUNT, NUMBERS } = NS;

  let seq = 0;

  function makeTile(color, num) {
    const fake = color === 'joker';
    return { id: (seq += 1), color, num: fake ? null : num, fake };
  }

  function createDeck() {
    const deck = [];
    for (const color of COLORS) {
      for (const num of NUMBERS) {
        for (let copy = 0; copy < COPIES; copy += 1) deck.push(makeTile(color, num));
      }
    }
    for (let i = 0; i < FAKE_COUNT; i += 1) deck.push(makeTile('joker', null));
    return deck;
  }

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function okeyFor(gosterge) {
    if (!gosterge || gosterge.fake) return null;
    return { color: gosterge.color, num: (gosterge.num % 13) + 1 };
  }

  function bindFakeOkeyValues(tiles, okey) {
    if (!okey) return tiles;
    for (const tile of tiles) {
      if (!tile || !tile.fake) continue;
      tile.color = okey.color;
      tile.num = okey.num;
    }
    return tiles;
  }

  function isRealOkey(tile, okey) {
    return !!okey && !!tile && !tile.fake && tile.color === okey.color && tile.num === okey.num;
  }

  function isWild(tile, okey) {
    /* Yalnız GERÇEK OKEY (gösterge+1) wild'dır.
       v0.6.57'de buraya `tile.fake` eklenmişti; bu, SAHTE OKEY'i (★) her taşın
       yerine geçen joker yapıyordu (kırmızı pere siyah sahte okey giriyordu).
       Geri alındı: sahte okey kendi rengi/sayısıyla normal taş gibi davranır.
       Çift olarak kullanılabilmesi ayrı kuralla sağlanır (aşağıda). */
    /* Sahte okey (★) gösterge+1 KİMLİĞİNİ taşır ama wild DEĞİLDİR:
       yalnızca o eksik taşın yerini doldurur, joker gibi her taşın yerine
       geçmez. */
    return !!tile && !tile.fake && isRealOkey(tile, okey);
  }

  /* Sahte okey (★): joker DEĞİL; yalnız çift eşleşmesinde "aynı taş" sayılır. */
  function isFakeOkey(tile) {
    return !!tile && tile.fake === true;
  }

  function tileValue(tile, okey) {
    if (!tile) return 0;
    /* v0.6.58.1: +101 yalnız GERÇEK okey için (sahte okey normal taş). */
    if (!tile.fake && isRealOkey(tile, okey)) return (tile.num || 0) + 101;
    return tile.num || 0;
  }

  function tileName(tile, okey) {
    if (!tile) return 'Okey';
    if (tile.fake) {
      const asValue = tile.color && tile.num ? ` (${COLOR_NAMES[tile.color]} ${tile.num})` : '';
      return `Sahte okey${asValue}`;
    }
    const suffix = isRealOkey(tile, okey) ? ' (okey)' : '';
    return `${COLOR_NAMES[tile.color]} ${tile.num}${suffix}`;
  }

  function sortTiles(tiles, okey) {
    return tiles.slice().sort((a, b) => {
      const aw = isWild(a, okey);
      const bw = isWild(b, okey);
      if (aw !== bw) return aw ? 1 : -1;
      if (a.color !== b.color) return (COLOR_ORDER[a.color] ?? 9) - (COLOR_ORDER[b.color] ?? 9);
      if ((a.num || 0) !== (b.num || 0)) return (a.num || 0) - (b.num || 0);
      // Aynı renk+sayı: gerçek taş sahte okeyden önce
      return (a.fake ? 1 : 0) - (b.fake ? 1 : 0);
    });
  }


  Object.assign(NS, {
    makeTile,
    createDeck,
    shuffle,
    okeyFor,
    bindFakeOkeyValues,
    isRealOkey,
    isWild,
    isFakeOkey,
    tileValue,
    tileName,
    sortTiles,
  });
})();
