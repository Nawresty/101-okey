/* ==========================================================
   101 Okey — Patch 2 — Oyun motoru
   Saf mantık: deste, gösterge/okey, per-grup doğrulama,
   el çözücüsü, yapay zekâ seçimleri ve puanlama.
   Arayüzden bağımsızdır; window.OkeyEngine olarak erişilir.
   ========================================================== */
(() => {
  'use strict';

  const COLORS = ['red', 'black', 'blue', 'yellow'];
  const COLOR_NAMES = {
    red: 'Kırmızı',
    black: 'Siyah',
    blue: 'Mavi',
    yellow: 'Sarı',
    joker: 'Sahte okey',
  };
  const COLOR_ORDER = { red: 0, black: 1, blue: 2, yellow: 3 };
  const NUMBERS = Array.from({ length: 13 }, (_, i) => i + 1);
  const COPIES = 2;
  const HAND_SIZE = 21;
  const FAKE_COUNT = 2;
  const TOTAL_TILES = COLORS.length * NUMBERS.length * COPIES + FAKE_COUNT; // 106
  const NODE_BUDGET = 30000;
  const TEAMS = [0, 1, 0, 1]; // sen + Kerem / Elif + Zeynep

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

  // Gösterge aynı renkte bir büyük sayıyı işaret eder; 13 ise 1 olur.
  function okeyFor(gosterge) {
    if (!gosterge || gosterge.fake) return null;
    return { color: gosterge.color, num: (gosterge.num % 13) + 1 };
  }

  function isRealOkey(tile, okey) {
    return !!okey && !!tile && !tile.fake && tile.color === okey.color && tile.num === okey.num;
  }

  function isWild(tile, okey) {
    return !!tile && (tile.fake || isRealOkey(tile, okey));
  }

  function tileValue(tile, okey) {
    if (!tile) return 0;
    if (tile.fake || isRealOkey(tile, okey)) return 101;
    return tile.num || 0;
  }

  function tileName(tile, okey) {
    if (!tile) return 'Okey';
    if (tile.fake) return 'Sahte okey';
    const suffix = isRealOkey(tile, okey) ? ' (okey)' : '';
    return `${COLOR_NAMES[tile.color]} ${tile.num}${suffix}`;
  }

  function sortTiles(tiles, okey) {
    return tiles.slice().sort((a, b) => {
      const aw = isWild(a, okey);
      const bw = isWild(b, okey);
      if (aw !== bw) return aw ? 1 : -1;
      if (a.fake !== b.fake) return a.fake ? 1 : -1;
      if (a.color !== b.color) return COLOR_ORDER[a.color] - COLOR_ORDER[b.color];
      return (a.num || 0) - (b.num || 0);
    });
  }

  // ---------- Tek per/grup doğrulaması ----------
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

  // ---------- El çözücüsü ----------
  // Bir taş kümesini tamamen per/gruplara ayırır. Jokerler boşlukları doldurur.
  // Bulursa meld dizisi, bulamazsa null döner.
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
      const key = `${cand.kind}:${ids}:${cand.wilds}`;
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

  function toDisplayMeld(meld) {
    const slots = [];
    if (meld.kind === 'set') {
      const used = new Set(meld.tiles.map((t) => t.color));
      const missing = COLORS.filter((color) => !used.has(color)).slice(0, meld.wilds);
      const num = meld.tiles.length ? meld.tiles[0].num : null;
      const colors = [...meld.tiles.map((t) => t.color), ...missing].sort(
        (a, b) => COLOR_ORDER[a] - COLOR_ORDER[b],
      );
      for (const color of colors) {
        const tile = meld.tiles.find((t) => t.color === color) || null;
        slots.push({ color, num, tile });
      }
    } else {
      for (let num = meld.start; num <= meld.end; num += 1) {
        const tile = meld.tiles.find((t) => t.num === num) || null;
        slots.push({ color: meld.color, num, tile });
      }
    }
    return { ...meld, slots };
  }

  function canMeldAll(tiles, okey) {
    const naturals = [];
    let wildCount = 0;
    for (const tile of tiles) {
      if (isWild(tile, okey)) wildCount += 1;
      else naturals.push(tile);
    }
    const memo = new Set();
    const budget = { nodes: NODE_BUDGET };
    const melds = solve(naturals, wildCount, memo, budget);
    return melds ? melds.map((meld) => toDisplayMeld(meld)) : null;
  }

  // ---------- Yapay zekâ ----------
  // Bir taşın elde ne kadar işe yaradığını kabaca puanlar.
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

  function aiChooseDiscard(hand, okey) {
    const candidates = hand.filter((tile) => !isRealOkey(tile, okey));
    if (!candidates.length) return hand[0] || null;
    let best = candidates[0];
    let bestScore = Infinity;
    for (const tile of candidates) {
      const score = usefulness(tile, hand, okey);
      if (score < bestScore || (score === bestScore && (tile.num || 0) > (best.num || 0))) {
        best = tile;
        bestScore = score;
      }
    }
    return best;
  }

  // 22 taştan 21'ini tamamen meld edilebilir yapan son atışı arar.
  function findFinishPlan(hand, okey) {
    const options = hand
      .filter((tile) => !isRealOkey(tile, okey))
      .map((tile) => ({ tile, score: usefulness(tile, hand, okey) }))
      .sort((a, b) => a.score - b.score || (b.tile.num || 0) - (a.tile.num || 0));

    for (const option of options) {
      const rest = hand.filter((tile) => tile.id !== option.tile.id);
      const melds = canMeldAll(rest, okey);
      if (melds) return { discard: option.tile, melds };
    }
    return null;
  }

  // ---------- Puanlama ----------
  function scoreRound({ players, winnerIndex, okey }) {
    const winnerTeam = TEAMS[winnerIndex];
    return players.map((player, index) => {
      if (TEAMS[index] === winnerTeam) {
        return {
          delta: 101,
          reason: index === winnerIndex ? 'Eli bitirdi' : 'Eşi bitirdi',
        };
      }
      const sum = player.hand.reduce((acc, tile) => acc + tileValue(tile, okey), 0);
      return { delta: -sum, reason: 'Elde kalan taşlar' };
    });
  }

  window.OkeyEngine = {
    COLORS,
    COLOR_NAMES,
    COLOR_ORDER,
    NUMBERS,
    HAND_SIZE,
    TOTAL_TILES,
    TEAMS,
    makeTile,
    createDeck,
    shuffle,
    okeyFor,
    isRealOkey,
    isWild,
    tileValue,
    tileName,
    sortTiles,
    validateMeld,
    canMeldAll,
    findFinishPlan,
    usefulness,
    aiChooseDiscard,
    scoreRound,
  };
})();
