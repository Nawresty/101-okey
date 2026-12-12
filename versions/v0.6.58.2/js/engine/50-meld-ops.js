/* ==========================================================
   engine/50-meld-ops.js — Per islemleri
   ========================================================== */
(() => {
  'use strict';
  const NS = (window.OkeyEngine = window.OkeyEngine || {});
  const { COLORS, isWild } = NS;

  function canAddToMeld(meld, tile, okey) {
    if (!meld || !tile || !meld.slots || !meld.slots.length) return null;
    const wild = isWild(tile, okey);

    if (meld.kind === 'set') {
      if (meld.slots.length >= 4) return null;
      const wildIndex = meld.slots.findIndex((slot) => slot.wild);
      if (!wild) {
        if (tile.num !== meld.num) return null;
        const hasColor = meld.slots.some((slot) => !slot.wild && slot.color === tile.color);
        if (wildIndex >= 0) {
          // Okeyin yerine gerçek taş: okeyin rengi zaten eksik renklerden seçilmişti.
          if (!hasColor) return { type: 'swap', index: wildIndex };
          return null;
        }
        return hasColor ? null : { type: 'add', where: 'end' };
      }
      if (wildIndex >= 0) return null; // perde zaten joker var, ikinci joker eklenmez
      return { type: 'add', where: 'end' };
    }

    if (meld.kind === 'run') {
      const start = meld.slots[0].num;
      const end = meld.slots[meld.slots.length - 1].num;
      if (!wild) {
        if (tile.color !== meld.color) return null;
        const wildIndex = meld.slots.findIndex((slot) => slot.wild && slot.num === tile.num);
        if (wildIndex >= 0) return { type: 'swap', index: wildIndex };
        if (tile.num === end + 1 && end < 13) return { type: 'add', where: 'end' };
        if (tile.num === start - 1 && start > 1) return { type: 'add', where: 'start' };
        return null;
      }
      if (meld.slots.some((slot) => slot.wild)) return null;
      if (end < 13) return { type: 'add', where: 'end' };
      if (start > 1) return { type: 'add', where: 'start' };
      return null;
    }

    return null;
  }

  function applyAddToMeld(meld, tile, okey) {
    const action = canAddToMeld(meld, tile, okey);
    if (!action) return { ok: false };

    if (action.type === 'swap') {
      const slot = meld.slots[action.index];
      const swapped = slot.tile;
      slot.tile = tile;
      slot.wild = false;
      /* v0.6.58.2 (E7): slot rengi de güncellenmeli — eskiden okeyin rengi
         kalıyordu (`{color:'sarı', tile: siyah 9}` gibi tutarsız slot). */
      slot.color = tile.color;
      if (meld.kind === 'set') slot.num = meld.num;
      return { ok: true, swapped: swapped || null };
    }

    const wild = isWild(tile, okey);
    if (meld.kind === 'set') {
      const used = new Set(meld.slots.filter((slot) => !slot.wild).map((slot) => slot.color));
      const color = wild ? COLORS.find((c) => !used.has(c)) || 'joker' : tile.color;
      meld.slots.push({ color, num: meld.num, tile, wild });
      return { ok: true };
    }

    if (action.where === 'start') {
      const num = meld.slots[0].num - 1;
      meld.slots.unshift({ color: meld.color, num, tile, wild });
      meld.start = num;
    } else {
      const num = meld.slots[meld.slots.length - 1].num + 1;
      meld.slots.push({ color: meld.color, num, tile, wild });
      meld.end = num;
    }
    return { ok: true };
  }

  function countWilds(tiles, okey) {
    return tiles.filter((tile) => isWild(tile, okey)).length;
  }

  function usefulness(tile, hand, okey) {
    if (!tile) return 0;
    if (isWild(tile, okey)) return 1000;
    let score = 0;
    for (const other of hand) {
      if (other.id === tile.id) continue;
      if (isWild(other, okey)) continue;
      if (other.num === tile.num && other.color !== tile.color) score += 3;
      if (other.color === tile.color && Math.abs(other.num - tile.num) === 1) score += 2;
      if (other.color === tile.color && Math.abs(other.num - tile.num) === 2) score += 1;
      if (other.color === tile.color && other.num === tile.num) score += 1;
    }
    return score;
  }


  Object.assign(NS, {
    canAddToMeld,
    applyAddToMeld,
    countWilds,
    usefulness,
  });
})();
