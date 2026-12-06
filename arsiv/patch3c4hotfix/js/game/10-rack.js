/* ==========================================================
   game/10-rack.js — Istaka
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, RACK_COLS, RACK_ROWS, RACK_SIZE, dom, state } = N;
  function refreshPlans() {
    const me = N.myPlayer();
    const active = N.canAct();
    state.openingPlan = active && !me.opened ? E.findOpening(me.hand, state.okey) : null;
    state.pairPlan = active && !me.opened ? E.findPairOpening(me.hand, state.okey) : null;
    state.finishPlan = active
      ? E.findFinishPlan(me.hand, state.okey, {
          allowOkey: true,
          openedType: me.openedType || 'normal',
          melds: state.melds,
          playerIndex: HUMAN,
        })
      : null;
    state.addMeldPlan = active && me.opened ? computeAddMelds(me) : null;
  }

  /* "Per Ekle" icin eklenecek meld listesi (3c-2b).
     Seri acan: seri + grup. Cift acan: yalnizca cift.
     Her zaman elde en az 1 tas kalir. */
  function computeAddMelds(me) {
    if (!me || !me.opened) return null;

    if (me.openedType === 'pairs') {
      if (state.pairAreaOwner === null) return null;
      const buckets = new Map();
      for (const tile of me.hand) {
        if (tile.fake || E.isWild(tile, state.okey)) continue;
        const key = `${tile.color}:${tile.num}`;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(tile);
      }
      const out = [];
      let room = me.hand.length - 1; // bitis tasi kalsin
      for (const tiles of buckets.values()) {
        if (tiles.length < 2 || room < 2) continue;
        out.push({ kind: 'pair', a: tiles[0], b: tiles[1] });
        room -= 2;
      }
      return out.length ? out : null;
    }

    const plan = E.planHand(me.hand, state.okey);
    const out = [];
    let room = me.hand.length - 1;
    for (const meld of plan.melds || []) {
      const size = (meld.slots || []).filter((s) => s.tile).length;
      if (size < 3 || room < size) continue;
      out.push(meld);
      room -= size;
    }
    return out.length ? out : null;
  }

  /* Elde islenebilecek tas var mi? (dugme durumu icin hizli kontrol) */
  function canProcessAny(me) {
    if (!me || !me.opened) return false;
    for (const tile of me.hand) {
      if (
        state.pairAreaOwner !== null &&
        me.hand.length > 3 &&
        !E.isWild(tile, state.okey) &&
        !tile.fake
      ) {
        const twin = me.hand.find(
          (t) => t.id !== tile.id && t.color === tile.color && t.num === tile.num,
        );
        if (twin) return true;
      }
      for (const meld of state.melds) {
        if (meld.kind === 'pair' || meld.kind === 'pairArea') continue;
        if (me.openedType === 'pairs') {
          if (meld.kind !== 'run' || meld.owner === HUMAN) continue;
        }
        if (E.canAddToMeld(meld, tile, state.okey)) return true;
      }
    }
    return false;
  }

  function arrangeRack(mode) {
    const me = N.myPlayer();
    /* 3c4hotfix: dizilim TEK SEFERLİK. Diz düğmesi düzeni kurar, mod kalıcı olmaz;
       sonraki çekişler düzeni bozmaz (yalnızca yeni taş sağdan eklenir). */
    state.rackLayout = 'manual';
    state.rackSortMode = mode; // yuva taşması olursa aynı modla sığdırılır
    const groups = E.arrangeHand(me.hand, state.okey, mode === 'pairs' ? 'pairs' : 'runs');
    const pers = groups.filter((g) => g.kind !== 'loose' && g.tiles.length >= 2);
    const looseGroup = groups.find((g) => g.kind === 'loose');
    const rest = looseGroup ? looseGroup.tiles.slice() : [];

    // Her per arası boşluk açık mı? (tam sınır durumunda sondan kapatılır)
    const gapMask = new Array(Math.max(0, pers.length - 1)).fill(true);
    let layout = N.buildRackLayout(pers, rest, gapMask);

    for (let i = gapMask.length - 1; i >= 0 && !layout; i -= 1) {
      if (!gapMask[i]) continue;
      gapMask[i] = false; // sondan bir boşluğu zorunlu olarak sil
      layout = N.buildRackLayout(pers, rest, gapMask);
    }

    state.rackSlots = layout ? layout.slots : new Array(RACK_SIZE).fill(null);
  }

  function buildRackLayout(pers, restTiles, gapMask) {
    const slots = new Array(RACK_SIZE).fill(null);
    let row = 0;
    let col = 0;

    // 1) Perleri 1 boşlukla yerleştir; sığmayan per tamamen alt satıra iner (b kuralı)
    for (let i = 0; i < pers.length; i += 1) {
      const list = pers[i].tiles;
      const gap = i > 0 && gapMask[i - 1] ? 1 : 0;

      if (row >= RACK_ROWS) return null;

      if (col > 0 && col + gap + list.length > RACK_COLS) {
        row += 1; // (b) per bölünmez, tamamı alta iner
        col = 0;
      }
      if (row >= RACK_ROWS) return null;
      if (col > 0) col += gap;
      if (col + list.length > RACK_COLS) return null;

      for (const tile of list) {
        slots[row * RACK_COLS + col] = tile.id;
        col += 1;
      }
    }

    let rest = restTiles.slice();
    if (!rest.length) return { slots };

    const cursorRow = row;

    // 2) Geri dönük doldurma: imleçten ÖNCEKİ ilk uygun boşluğa sığan kadarını koy.
    //    Uygun = perden 1 yuva boşluk bırakıldığında en az 2 taş sığıyor.
    for (let r = 0; r < cursorRow && rest.length; r += 1) {
      let c = 0;
      let filled = false;
      while (c < RACK_COLS) {
        while (c < RACK_COLS && slots[r * RACK_COLS + c] != null) c += 1;
        if (c >= RACK_COLS) break;
        const start = c;
        while (c < RACK_COLS && slots[r * RACK_COLS + c] == null) c += 1;
        const length = c - start;
        const skip = start === 0 ? 0 : 1; // per ile 1 boşluk
        const capacity = length - skip;
        if (capacity >= 2) {
          const take = Math.min(capacity, rest.length);
          for (let k = 0; k < take; k += 1) {
            slots[r * RACK_COLS + start + skip + k] = rest[k].id;
          }
          rest = rest.slice(take);
          filled = true;
        }
        if (filled) break;
      }
    }

    if (!rest.length) return { slots };

    // 3) 3c4hotfix: kalan çöpler ALT SATIRIN EN SAĞINDAN sola doğru yerleşir.
    //    Üst satıra sığanlar yukarıdaki 2. adımda (değişmeden) yerleştirildi.
    let cursor = RACK_SIZE - 1;
    for (const tile of rest) {
      while (cursor >= 0 && slots[cursor] != null) cursor -= 1;
      if (cursor < 0) return null;
      slots[cursor] = tile.id;
      cursor -= 1;
    }

    return { slots };
  }

  function syncRackSlots() {
    const me = N.myPlayer();
    const ids = new Set(me.hand.map((tile) => tile.id));
    const seen = new Set();
    for (let i = 0; i < RACK_SIZE; i += 1) {
      const id = state.rackSlots[i];
      if (id == null) continue;
      if (!ids.has(id) || seen.has(id)) state.rackSlots[i] = null;
      else seen.add(id);
    }
    // 3c4hotfix: yeni çekilen taş, çöp bloğunun SAĞ ucundaki boş yuvaya girer
    // (alt satır öncelikli; dolarsa yukarı doğru).
    let overflow = false;
    for (const tile of me.hand) {
      if (seen.has(tile.id)) continue;
      let empty = RACK_SIZE - 1;
      while (empty >= 0 && state.rackSlots[empty] != null) empty -= 1;
      if (empty < 0) { overflow = true; break; }
      state.rackSlots[empty] = tile.id;
      seen.add(tile.id);
    }
    /* 3c4hotfix: 32 yuva tamamen doluysa (ör. 11 çift + boşluklar) yeni taş
       görünmez kalmasın: boşlukları kaldırarak bir kez sığdır. */
    if (overflow) N.arrangeRack(state.rackSortMode || 'runs');
  }

  function makeRackTile(tile, index) {
    const el = N.createTileEl(tile, { interactive: true });
    el.style.setProperty('--i', String(index));

    /* 3c-2bhotfix — Islek tas gostergesi HER ZAMAN gorunur (secim gerekmez).
       Masadaki bir pere eklenebilen tas, atilirsa +101 ceza getirir.
       Gercek okey zaten atilamaz; ona gosterge konmaz. */
    const islek =
      !state.over &&
      state.melds.length > 0 &&
      !E.isRealOkey(tile, state.okey) &&
      E.isIslek(tile, state.melds, state.okey);
    if (islek) {
      el.classList.add('is-islek');
      el.title = 'İşlek taş: atarsan +101 ceza';
    }

    if (tile.id === state.selectedId) el.classList.add('is-selected');

    el.addEventListener('click', () => N.onTileClick(tile));
    return el;
  }

  function renderRack() {
    const me = N.myPlayer();
    const byId = new Map(me.hand.map((tile) => [tile.id, tile]));
    N.syncRackSlots();

    for (let i = 0; i < RACK_SIZE; i += 1) {
      const slot = dom.rack.children[i];
      if (!slot) continue;
      const tile = byId.get(state.rackSlots[i]) || null;
      slot.classList.toggle('is-filled', !!tile);
      slot.replaceChildren();
      if (tile) slot.appendChild(N.makeRackTile(tile, i));
    }

    dom.rack.classList.toggle('is-dealing', state.animateDeal);
    dom.counts.you.textContent = `${me.hand.length} taş`;
  }


  Object.assign(N, {
    refreshPlans,
    computeAddMelds,
    canProcessAny,
    arrangeRack,
    buildRackLayout,
    syncRackSlots,
    makeRackTile,
    renderRack,
  });
})();
