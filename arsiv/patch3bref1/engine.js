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

  // Sahte okey (★) göstergenin bir fazlasını temsil eder: gerçek okeyin ta kendisi.
  // Gösterge kırmızı 7 ise okey kırmızı 8'dir; sahte okey de kırmızı 8 olur.
  // Bu fonksiyon okey belirlendikten sonra tüm sahte okeylere renk/sayı atar.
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

  // Joker yalnızca gerçek okey taşıdır. Sahte okey serbest joker değildir;
  // sabit olarak (okey rengi, okey sayısı) değerini taşır.
  function isWild(tile, okey) {
    return !!tile && isRealOkey(tile, okey);
  }

  function tileValue(tile, okey) {
    if (!tile) return 0;
    if (tile.fake || isRealOkey(tile, okey)) return (tile.num || 0) + 101;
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

  // Joker taşları gerçek nesneleriyle slotlara yerleştirir.
  function buildDisplayMelds(melds, wildPool) {
    return melds.map((meld) => ({ ...meld, slots: toTableSlots(meld, wildPool) }));
  }

  // Bir perin 101 hesabına katkısı: slotların sayı toplamı.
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

  // ---------- En yüksek puanlı düzen (açılış, çift diz, seri diz) ----------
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

  // Her adımda en yüksek değerli per kümesini arar; taşları dışarıda bırakabilir.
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
    const budget = { nodes: options.budget || 45000 };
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

  // 101 açılışı: en az 101 puan, elde atılacak en az bir taş kalmalı.
  function findOpening(hand, okey) {
    const plan = planHandInternal(hand, okey, { melds: ['set', 'run'], requireLeftover: true });
    if (!plan.melds.length || plan.value < 101) return null;
    if (!plan.leftover.length) return null;
    if (!plan.leftover.some((tile) => !isRealOkey(tile, okey))) return null;
    return plan;
  }

  // Çift diz: yalnızca çiftler per olur, kalan taşlar renk/sayı sıralanır.
  // Seri diz: yalnızca seriler per olur, kalan taşlar renk/sayı sıralanır.
  // El dizme: geçerli perler ayrı gruplar, per olmayan taşlar TEK bitişik blok.
  // Blok geçersiz olabilir; bu normaldir ve puanlamaya katılmaz.
  function arrangeHand(hand, okey, mode) {
    const wanted = mode === 'pairs' ? ['pair'] : ['run'];
    const plan = planHandInternal(hand, okey, { melds: wanted });
    const groups = plan.melds
      .map((meld) => ({ kind: meld.kind, tiles: meld.slots.map((slot) => slot.tile).filter(Boolean) }))
      .filter((group) => group.tiles.length >= 2);
    const loose = hand.filter((tile) => !plan.usedIds.has(tile.id));
    if (!loose.length) return groups;
    return [...groups, { kind: 'loose', tiles: sortTiles(loose, okey) }];
  }

  // Istakayı okur: boş yuva ve satır sonu kümeleri ayırır.
  // Geçerliliği DEĞİŞTİRMEZ; yalnızca raporlar (puanlama bu raporu kullanır).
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

  // ---------- Masadaki perlere taş işleme ve okey takası ----------
  // Dönen değer: { type:'add', where:'start'|'end' } | { type:'swap', index } | null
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

  // Uygular ve varsa eline dönen joker taşını döndürür.
  function applyAddToMeld(meld, tile, okey) {
    const action = canAddToMeld(meld, tile, okey);
    if (!action) return { ok: false };

    if (action.type === 'swap') {
      const slot = meld.slots[action.index];
      const swapped = slot.tile;
      slot.tile = tile;
      slot.wild = false;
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

  // 22 taştan 21'ini per/gruplara ayırıp son taşı atma planı.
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

  // Çift açan: elinde 2 taş varken birini başkasının serisine işleyip son taşı atarak bitirir.
  function findPairFinishPlan(hand, okey, melds, playerIndex) {
    if (!Array.isArray(hand) || hand.length !== 2) return null;
    for (let i = 0; i < hand.length; i += 1) {
      const addTile = hand[i];
      const discard = hand[1 - i];
      if (isWild(addTile, okey)) continue;
      for (let m = 0; m < melds.length; m += 1) {
        const meld = melds[m];
        if (meld.kind !== 'run' || meld.owner === playerIndex) continue;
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

  // En az 5 çift (aynı renk + aynı sayı) ile çift açma.
  function findPairOpening(hand, okey) {
    const buckets = new Map();
    for (const tile of hand) {
      if (!tile || tile.fake || isRealOkey(tile, okey)) continue;
      const key = `${tile.color}:${tile.num}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(tile);
    }
    const pairs = [];
    for (const tiles of buckets.values()) {
      if (tiles.length >= 2) {
        pairs.push({ color: tiles[0].color, num: tiles[0].num, tiles: tiles.slice(0, 2) });
      }
    }
    if (pairs.length < 5) return null;
    pairs.sort((a, b) => (b.num || 0) - (a.num || 0));
    return { pairs, count: pairs.length };
  }

  // Bir taş herhangi bir açık pere eklenebiliyor mu? (işlek taş kontrolü)
  function isIslek(tile, melds, okey) {
    if (!tile || !Array.isArray(melds)) return false;
    return melds.some((meld) => {
      if (meld.kind === 'pairArea') return false;
      return !!canAddToMeld(meld, tile, okey);
    });
  }

  // El sonu ceza hesabı: elde kalan okeyin sayısı + 101.
  function handSum(player, okey) {
    let sum = 0;
    for (const tile of player.hand) {
      // Sahte okey de gerçek okey gibi değerlenir: sayı + 101 ceza
      sum += tile.num || 0;
      if (tile.fake || isRealOkey(tile, okey)) sum += 101;
    }
    return sum;
  }

  // ---------- Puanlama (ceza sistemi, 2b) ----------
  const FINISH_TABLE = {
    normal: { own: -101, openedMul: 1, unopened: 202, pairMul: 2 },
    okey: { own: -202, openedMul: 2, unopened: 404, pairMul: 4 },
    ciftten: { own: -202, openedMul: 2, unopened: 404, pairMul: 4 },
    cifttenOkey: { own: -404, openedMul: 4, unopened: 808, pairMul: 8 },
    elden: { own: -202, openedMul: 2, unopened: 404, pairMul: 4 },
    eldenOkey: { own: -404, openedMul: 4, unopened: 808, pairMul: 8 },
    dry: { own: 0, openedMul: 1, unopened: 202, pairMul: 2 },
  };

  function scoreHand({ players, winnerIndex, okey, finishType = 'normal' }) {
    const table = FINISH_TABLE[finishType] || FINISH_TABLE.normal;
    const winnerTeam = winnerIndex >= 0 ? TEAMS[winnerIndex] : null;
    return players.map((player, index) => {
      if (winnerIndex >= 0 && index === winnerIndex) {
        return { delta: table.own, reason: 'Eli bitirdi' };
      }
      if (winnerTeam !== null && TEAMS[index] === winnerTeam) {
        return { delta: 0, reason: 'Eşi bitirdi' };
      }
      if (!player.opened) {
        return { delta: table.unopened, reason: 'Elini açmadı' };
      }
      const pairOpened = player.openedType === 'pairs';
      const mul = pairOpened ? table.pairMul : table.openedMul;
      return {
        delta: handSum(player, okey) * mul,
        reason: pairOpened ? 'Çift açtı' : 'Elde kalan taşlar',
      };
    });
  }

  function scoreRound(args) {
    return scoreHand({ ...args, finishType: args.finishType || args.mode || 'normal' });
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
    bindFakeOkeyValues,
    isRealOkey,
    isWild,
    tileValue,
    tileName,
    sortTiles,
    validateMeld,
    canMeldAll,
    findFinishPlan,
    findPairFinishPlan,
    findPairOpening,
    findOpening,
    isIslek,
    handSum,
    arrangeHand,
    readRackClusters,
    planHand: planHandInternal,
    meldValue,
    canAddToMeld,
    applyAddToMeld,
    countWilds,
    usefulness,
    aiChooseDiscard,
    scoreRound,
    scoreHand,
    FINISH_TABLE,
  };
})();
