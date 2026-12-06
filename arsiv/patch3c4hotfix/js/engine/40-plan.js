/* ==========================================================
   engine/40-plan.js — El dizme / acilis plani
   ========================================================== */
(() => {
  'use strict';
  const NS = (window.OkeyEngine = window.OkeyEngine || {});
  const { isRealOkey, planHand: planHandInternal, sortTiles, validateMeld } = NS;

  function findOpening(hand, okey) {
    const plan = planHandInternal(hand, okey, { melds: ['set', 'run'], requireLeftover: true });
    if (!plan.melds.length || plan.value < 101) return null;
    if (!plan.leftover.length) return null;
    if (!plan.leftover.some((tile) => !isRealOkey(tile, okey))) return null;
    return plan;
  }

  /* 3c3hotfix: 'runs' modu artik SERI + SET/GROUP birlikte diziyor.
     Boylece istakada gorunen perler, Ac dugmesinin acacagi perlerle AYNI olur.
     'pairs' modu degismedi (yalnizca ciftler).
     NOT: requireLeftover bilincli olarak EKLENMEDI — tum taslar per olusturuyorsa
     dizme hepsini gosterir; bitis tasini oyuncu kendisi ayirir (ileride surukle-birak). */
  function arrangeHand(hand, okey, mode) {
    const wanted = mode === 'pairs' ? ['pair'] : ['set', 'run'];
    const plan = planHandInternal(hand, okey, { melds: wanted });
    const groups = plan.melds
      .map((meld) => ({ kind: meld.kind, tiles: meld.slots.map((slot) => slot.tile).filter(Boolean) }))
      .filter((group) => group.tiles.length >= 2);
    const loose = hand.filter((tile) => !plan.usedIds.has(tile.id));
    if (!loose.length) return groups;
    return [...groups, { kind: 'loose', tiles: sortTiles(loose, okey) }];
  }

  function readRackClusters(slots, hand, okey, mode = 'runs') {
    const byId = new Map(hand.map((tile) => [tile.id, tile]));
    const cols = 16;
    const clusters = [];
    let current = null;

    const flush = () => {
      if (!current || !current.tiles.length) {
        current = null;
        return;
      }
      const tiles = current.tiles.filter(Boolean);
      let valid = false;
      let kind = null;
      if (tiles.length === 2) {
        const [a, b] = tiles;
        valid = !!a && !!b && a.color === b.color && a.num === b.num && !a.fake && !b.fake;
        kind = valid ? 'pair' : null;
      } else if (tiles.length >= 3) {
        const res = validateMeld(tiles, okey);
        valid = !!res.ok;
        kind = res.kind || null;
      }
      clusters.push({ start: current.start, size: tiles.length, tiles, valid, kind, mode });
      current = null;
    };

    for (let i = 0; i < slots.length; i += 1) {
      if (i % cols === 0) flush(); // satır sonu kümeyi bitirir
      const id = slots[i];
      if (id == null) {
        flush(); // boş yuva kümeyi bitirir
        continue;
      }
      const tile = byId.get(id);
      if (!tile) continue;
      if (!current) current = { start: i, tiles: [] };
      current.tiles.push(tile);
    }
    flush();
    return clusters;
  }


  Object.assign(NS, {
    findOpening,
    arrangeHand,
    readRackClusters,
  });
})();
