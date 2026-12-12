/* ==========================================================
   engine/30-solver.js — El cozucu (solver)
   ========================================================== */
(() => {
  'use strict';
  const NS = (window.OkeyEngine = window.OkeyEngine || {});
  const { COLORS, COLOR_ORDER, NODE_BUDGET, isWild, sortTiles } = NS;

  function signatureOf(naturals, wildCount) {
    const counts = new Map();
    for (const t of naturals) {
      const key = `${t.color}:${t.num}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const parts = [...counts.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([key, count]) => `${key}x${count}`);
    return `${parts.join('|')}#${wildCount}`;
  }

  function pivotScore(tile, naturals) {
    const colors = new Set();
    let neighbors = 0;
    for (const t of naturals) {
      if (t.num === tile.num) colors.add(t.color);
      if (t.color === tile.color && t.num !== tile.num && Math.abs(t.num - tile.num) <= 2) {
        neighbors += 1;
      }
    }
    return colors.size + neighbors;
  }

  function choosePivot(naturals) {
    let best = naturals[0];
    let bestScore = Infinity;
    for (const tile of naturals) {
      const score = pivotScore(tile, naturals);
      if (score < bestScore || (score === bestScore && (tile.num || 0) < (best.num || 0))) {
        best = tile;
        bestScore = score;
      }
    }
    return best;
  }

  function setCandidates(pivot, naturals, wildCount) {
    const out = [];
    const byColor = new Map();
    for (const t of naturals) {
      if (t.num !== pivot.num) continue;
      if (t.color === pivot.color) byColor.set(t.color, pivot);
      else if (!byColor.has(t.color)) byColor.set(t.color, t);
    }
    const others = [...byColor.keys()].filter((color) => color !== pivot.color);
    for (let mask = 0; mask < 1 << others.length; mask += 1) {
      const colors = [pivot.color];
      for (let i = 0; i < others.length; i += 1) {
        if (mask & (1 << i)) colors.push(others[i]);
      }
      for (let size = Math.max(3, colors.length); size <= 4; size += 1) {
        const wilds = size - colors.length;
        if (wilds > wildCount) continue;
        out.push({ kind: 'set', num: pivot.num, tiles: colors.map((c) => byColor.get(c)), wilds, size });
      }
    }
    return out;
  }

  function runCandidates(pivot, naturals, wildCount) {
    const out = [];
    const byNum = new Map();
    for (const t of naturals) {
      if (t.color !== pivot.color) continue;
      if (t.num === pivot.num) byNum.set(t.num, pivot);
      else if (!byNum.has(t.num)) byNum.set(t.num, t);
    }
    for (let len = 3; len <= 13; len += 1) {
      for (let start = 1; start + len - 1 <= 13; start += 1) {
        const end = start + len - 1;
        if (pivot.num < start || pivot.num > end) continue;
        const tiles = [];
        let missing = 0;
        for (let num = start; num <= end; num += 1) {
          const tile = byNum.get(num);
          if (tile) tiles.push(tile);
          else missing += 1;
        }
        if (missing > wildCount) continue;
        out.push({ kind: 'run', color: pivot.color, start, end, tiles, wilds: missing, size: len });
      }
    }
    return out;
  }

  function candidatesFor(pivot, naturals, wildCount) {
    const raw = [...setCandidates(pivot, naturals, wildCount), ...runCandidates(pivot, naturals, wildCount)];
    const seen = new Set();
    const out = [];
    for (const cand of raw) {
      const ids = cand.tiles.map((t) => t.id).sort((a, b) => a - b).join(',');
      const key = `${cand.kind}:${cand.start || cand.num || 0}:${ids}:${cand.wilds}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(cand);
    }
    // Önce jokersiz, sonra büyük meldler denenir.
    out.sort((a, b) => a.wilds - b.wilds || b.size - a.size);
    return out;
  }

  function solve(naturals, wildCount, memo, budget) {
    if (budget.nodes <= 0) return null;
    budget.nodes -= 1;

    if (naturals.length === 0) {
      if (wildCount === 0) return [];
      if (wildCount >= 3 && wildCount <= 4) {
        return [{ kind: 'set', wildOnly: true, tiles: [], wilds: wildCount, size: wildCount }];
      }
      return null;
    }

    const key = signatureOf(naturals, wildCount);
    if (memo.has(key)) return null;

    const pivot = choosePivot(naturals);
    const candidates = candidatesFor(pivot, naturals, wildCount);
    for (const cand of candidates) {
      const usedIds = new Set(cand.tiles.map((t) => t.id));
      const rest = naturals.filter((t) => !usedIds.has(t.id));
      const sub = solve(rest, wildCount - cand.wilds, memo, budget);
      if (sub) return [cand, ...sub];
    }
    memo.add(key);
    return null;
  }

  function toTableSlots(meld, wildPool) {
    const slots = [];
    if (meld.kind === 'set') {
      const used = new Set(meld.tiles.map((t) => t.color));
      const missing = COLORS.filter((color) => !used.has(color));
      const colors = [...meld.tiles.map((t) => t.color), ...missing.slice(0, meld.wilds || 0)];
      colors.sort((a, b) => COLOR_ORDER[a] - COLOR_ORDER[b]);
      for (const color of colors) {
        const tile = meld.tiles.find((t) => t.color === color) || null;
        const slot = { color, num: meld.num, tile, wild: !tile };
        if (slot.wild) slot.tile = wildPool.shift() || null;
        slots.push(slot);
      }
    } else if (meld.kind === 'run') {
      for (let num = meld.start; num <= meld.end; num += 1) {
        const tile = meld.tiles.find((t) => t.num === num) || null;
        const slot = { color: meld.color, num, tile, wild: !tile };
        if (slot.wild) slot.tile = wildPool.shift() || null;
        slots.push(slot);
      }
    } else {
      for (const tile of meld.tiles) {
        slots.push({ color: tile.color, num: tile.num, tile, wild: false });
      }
    }
    return slots;
  }

  function buildDisplayMelds(melds, wildPool) {
    return melds.map((meld) => ({ ...meld, slots: toTableSlots(meld, wildPool) }));
  }

  function meldValue(meld) {
    if (!meld || !meld.slots) return 0;
    let sum = 0;
    for (const slot of meld.slots) sum += slot.num || 0;
    return sum;
  }

  function canMeldAll(tiles, okey) {
    const naturals = [];
    const wilds = [];
    for (const tile of tiles) {
      if (isWild(tile, okey)) wilds.push(tile);
      else naturals.push(tile);
    }
    const memo = new Set();
    const budget = { nodes: NODE_BUDGET };
    const melds = solve(naturals, wilds.length, memo, budget);
    return melds ? buildDisplayMelds(melds, wilds.slice()) : null;
  }

  function candidateValue(cand) {
    if (cand.kind === 'pair') return (cand.num || 0) * 2;
    if (cand.kind === 'set') return (cand.num || 0) * cand.size;
    let sum = 0;
    for (let n = cand.start; n <= cand.end; n += 1) sum += n;
    return sum;
  }

  function pairCandidates(pivot, naturals) {
    if (isWild(pivot, null) || pivot.fake) return [];
    const mate = naturals.find(
      (t) => t.id !== pivot.id && t.color === pivot.color && t.num === pivot.num,
    );
    if (!mate) return [];
    return [{ kind: 'pair', color: pivot.color, num: pivot.num, tiles: [pivot, mate], wilds: 0, size: 2 }];
  }

  function candidatesForKinds(pivot, naturals, wildCount, kinds) {
    const raw = [];
    if (kinds.set) raw.push(...setCandidates(pivot, naturals, wildCount));
    if (kinds.run) raw.push(...runCandidates(pivot, naturals, wildCount));
    if (kinds.pair) raw.push(...pairCandidates(pivot, naturals));

    const seen = new Set();
    const out = [];
    for (const cand of raw) {
      const ids = cand.tiles.map((t) => t.id).sort((a, b) => a - b).join(',');
      const key = `${cand.kind}:${cand.start || cand.num || 0}:${ids}:${cand.wilds}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(cand);
    }
    out.sort((a, b) => candidateValue(b) - candidateValue(a) || a.wilds - b.wilds);
    return out;
  }

  function bestPlan(naturals, wildCount, kinds, memo, budget) {
    if (budget.nodes <= 0 || !naturals.length) return { value: 0, melds: [] };
    budget.nodes -= 1;

    const key = `${signatureOf(naturals, wildCount)}|${kinds.key}`;
    const cached = memo.get(key);
    if (cached) return cached;

    const pivot = choosePivot(naturals);
    const skipped = bestPlan(
      naturals.filter((t) => t.id !== pivot.id),
      wildCount,
      kinds,
      memo,
      budget,
    );
    let best = skipped;

    for (const cand of candidatesForKinds(pivot, naturals, wildCount, kinds)) {
      if (cand.wilds > wildCount) continue;
      const used = new Set(cand.tiles.map((t) => t.id));
      const rest = naturals.filter((t) => !used.has(t.id));
      const sub = bestPlan(rest, wildCount - cand.wilds, kinds, memo, budget);
      const value = candidateValue(cand) + sub.value;
      if (value > best.value) best = { value, melds: [cand, ...sub.melds] };
    }

    memo.set(key, best);
    return best;
  }

  function planHandInternal(tiles, okey, options = {}) {
    const wanted = options.melds || ['set', 'run'];
    const kinds = {
      set: wanted.includes('set'),
      run: wanted.includes('run'),
      pair: wanted.includes('pair'),
    };
    kinds.key = `${kinds.set ? 'S' : ''}${kinds.run ? 'R' : ''}${kinds.pair ? 'P' : ''}`;

    const naturals = [];
    const wilds = [];
    for (const tile of tiles) {
      if (isWild(tile, okey)) wilds.push(tile);
      else naturals.push(tile);
    }

    const memo = new Map();
    /* v0.6.58.2 (E1): NODE_BUDGET sabiti tek kaynak (canMeldAll ile aynı). */
    const budget = { nodes: options.budget || NODE_BUDGET };
    let best = bestPlan(naturals, wilds.length, kinds, memo, budget);
    const usedCount = (melds) => melds.reduce((n, m) => n + m.size, 0);

    // Açılışta elde en az bir taş kalmalı: tüm taşlar kullanıldıysa biri dışarıda bırakılır.
    if (options.requireLeftover && usedCount(best.melds) >= tiles.length) {
      best = { value: 0, melds: [] };
      const tried = new Set();
      for (const tile of naturals) {
        const sig = `${tile.color}:${tile.num}`;
        if (tried.has(sig)) continue;
        tried.add(sig);
        const res = bestPlan(
          naturals.filter((t) => t.id !== tile.id),
          wilds.length,
          kinds,
          memo,
          budget,
        );
        if (res.value > best.value) best = res;
      }
    }

    const melds = buildDisplayMelds(best.melds, wilds.slice());
    const usedIds = new Set();
    for (const meld of melds) {
      for (const slot of meld.slots) if (slot.tile) usedIds.add(slot.tile.id);
    }
    const leftover = sortTiles(
      tiles.filter((t) => !usedIds.has(t.id)),
      okey,
    );
    return { melds, value: best.value, usedIds, leftover };
  }


  Object.assign(NS, {
    signatureOf,
    pivotScore,
    choosePivot,
    setCandidates,
    runCandidates,
    candidatesFor,
    solve,
    toTableSlots,
    buildDisplayMelds,
    meldValue,
    canMeldAll,
    candidateValue,
    pairCandidates,
    candidatesForKinds,
    bestPlan,
    planHand: planHandInternal,
  });
})();
