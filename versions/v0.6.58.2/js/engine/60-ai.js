/* ==========================================================
   engine/60-ai.js — Yapay zeka
   ========================================================== */
(() => {
  'use strict';
  const NS = (window.OkeyEngine = window.OkeyEngine || {});
  const { canAddToMeld, canMeldAll, isRealOkey, isWild, usefulness } = NS;

  function aiChooseDiscard(hand, okey, options = {}) {
    const { melds = [] } = options;
    const candidates = hand.filter((tile) => !isRealOkey(tile, okey));
    if (!candidates.length) return hand[0] || null;
    let best = candidates[0];
    let bestScore = Infinity;
    for (const tile of candidates) {
      let score = usefulness(tile, hand, okey);
      if (isIslek(tile, melds, okey)) score += 50; // işlek taştan kaçın
      if (score < bestScore || (score === bestScore && (tile.num || 0) > (best.num || 0))) {
        best = tile;
        bestScore = score;
      }
    }
    return best;
  }

  function findFinishPlan(hand, okey, options = {}) {
    const { allowOkey = true, openedType = 'normal', melds = [], playerIndex = -1 } = options;
    if (openedType === 'pairs') return findPairFinishPlan(hand, okey, melds, playerIndex);

    const list = hand.map((tile) => ({
      tile,
      score: usefulness(tile, hand, okey),
      isOkey: isRealOkey(tile, okey),
    }));
    // Önce okey olmayan atışlar; sadece okeyle bitilebiliyorsa okey atarak bitiş.
    list.sort(
      (a, b) =>
        (a.isOkey ? 1 : 0) - (b.isOkey ? 1 : 0) ||
        a.score - b.score ||
        (b.tile.num || 0) - (a.tile.num || 0),
    );

    let plan = null;
    for (const option of list) {
      if (option.isOkey && !allowOkey) continue;
      const rest = hand.filter((tile) => tile.id !== option.tile.id);
      const meldsAll = canMeldAll(rest, okey);
      if (meldsAll) {
        plan = {
          discard: option.tile,
          melds: meldsAll,
          finishType: option.isOkey ? 'okey' : 'normal',
        };
        break;
      }
    }
    if (!plan) return null;

    // Okey atarak bitiş bir seçenektir: daha çok ödül, rakiplere daha çok ceza.
    const okeyTile = hand.find((tile) => isRealOkey(tile, okey));
    if (okeyTile && plan.discard.id !== okeyTile.id) {
      const rest = hand.filter((tile) => tile.id !== okeyTile.id);
      const meldsAll = canMeldAll(rest, okey);
      if (meldsAll) {
        plan.okeyPlan = { discard: okeyTile, melds: meldsAll, finishType: 'okey' };
      }
    }
    return plan;
  }

  function findPairFinishPlan(hand, okey, melds, playerIndex) {
    if (!Array.isArray(hand) || hand.length !== 2) return null;
    for (let i = 0; i < hand.length; i += 1) {
      const addTile = hand[i];
      const discard = hand[1 - i];
      if (isWild(addTile, okey)) continue;
      for (let m = 0; m < melds.length; m += 1) {
        const meld = melds[m];
        /* v0.6.58.2 (E13): kendi perine de işleyebilir (insan kuralı v0.6.52). */
        if (meld.kind === 'pair' || meld.kind === 'pairArea') continue;
        if (canAddToMeld(meld, addTile, okey)) {
          return {
            add: { meldIndex: m, tile: addTile },
            discard,
            melds: [],
            finishType: isRealOkey(discard, okey) ? 'cifttenOkey' : 'ciftten',
          };
        }
      }
    }
    return null;
  }

  function findPairOpening(hand, okey) {
    /* v0.6.56: okey (wild) ÇİFT AÇMADA kullanılır.
       5 çift şartını sağlamak için okey, elindeki herhangi bir taşın yanına
       konup çift sayılabilir. Okey, çifti olmayan BOŞTA kalan EN YÜKSEK sayılı
       taşın yanına konur (en verimli kullanım). */
    const naturals = [];
    const wilds = [];
    for (const tile of hand) {
      if (!tile) continue;
      /* Sahte okey (★) gösterge+1 kimliğiyle NORMAL taştır → naturals'a girer.
         Yalnız gerçek okey (wild) ayrılır. */
      if (isWild(tile, okey)) wilds.push(tile);
      else naturals.push(tile);
    }

    const buckets = new Map();
    for (const tile of naturals) {
      const key = `${tile.color}:${tile.num}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(tile);
    }

    const pairs = [];
    const used = new Set();
    for (const tiles of buckets.values()) {
      if (tiles.length >= 2) {
        pairs.push({
          color: tiles[0].color, num: tiles[0].num,
          tiles: tiles.slice(0, 2), wild: false,
        });
        used.add(tiles[0].id);
        used.add(tiles[1].id);
      }
    }

    /* Gerçek okey: çifti olmayan en yüksek sayılı boşta taşın yanına. */
    const leftovers = naturals
      .filter((t) => !used.has(t.id))
      .sort((a, b) => (b.num || 0) - (a.num || 0));
    for (const wild of wilds) {
      if (pairs.length >= 5) break;
      const mate = leftovers.shift();
      if (!mate) break;
      pairs.push({ color: wild.color, num: mate.num, tiles: [mate, wild], wild: true });
    }

    if (pairs.length < 5) return null;
    pairs.sort((a, b) => (b.num || 0) - (a.num || 0));
    return { pairs, count: pairs.length };
  }

  function isIslek(tile, melds, okey) {
    if (!tile || !Array.isArray(melds)) return false;
    return melds.some((meld) => {
      if (meld.kind === 'pairArea') return false;
      return !!canAddToMeld(meld, tile, okey);
    });
  }


  Object.assign(NS, {
    aiChooseDiscard,
    findFinishPlan,
    findPairFinishPlan,
    findPairOpening,
    isIslek,
  });
})();
