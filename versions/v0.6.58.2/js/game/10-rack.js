/* ==========================================================
   game/10-rack.js — Istaka
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, RACK_COLS, RACK_ROWS, RACK_SIZE, dom, state } = N;
  /* v0.5.0 (S1): Bir kümeyi masaya konacak per yapısına çevirir.
     `slots` sırası ıstakadaki sıradır; okey/sahte okey eksik sayıyı doldurur. */
  function clusterToMeld(cluster) {
    const tiles = cluster.tiles || [];
    const wilds = tiles.filter((tile) => E.isWild(tile, state.okey));
    const naturals = tiles.filter((tile) => !E.isWild(tile, state.okey));
    if (!naturals.length) return null;

    if (cluster.kind === 'set') {
      const num = naturals[0].num;
      const used = new Set(naturals.map((tile) => tile.color));
      const slots = naturals.map((tile) => ({ color: tile.color, num, tile, wild: false }));
      let wi = 0;
      for (const color of E.COLORS) {
        if (wi >= wilds.length) break;
        if (used.has(color)) continue;
        slots.push({ color, num, tile: wilds[wi], wild: true });
        wi += 1;
      }
      while (wi < wilds.length) {
        slots.push({ color: 'joker', num, tile: wilds[wi], wild: true });
        wi += 1;
      }
      return { kind: 'set', num, slots };
    }

    if (cluster.kind === 'run') {
      const color = naturals[0].color;
      const nums = naturals.map((tile) => tile.num).sort((a, b) => a - b);
      const len = tiles.length;
      let free = wilds.length;
      for (let i = 1; i < nums.length; i += 1) free -= nums[i] - nums[i - 1] - 1;
      if (free < 0) return null;
      let start = Math.max(1, nums[0] - free);
      if (start + len - 1 > 13) start = 13 - len + 1;
      if (start < 1 || start + len - 1 > 13) return null;
      const byNum = new Map(naturals.map((tile) => [tile.num, tile]));
      const slots = [];
      let wi = 0;
      for (let num = start; num < start + len; num += 1) {
        const tile = byNum.get(num);
        if (tile) {
          slots.push({ color, num, tile, wild: false });
          continue;
        }
        if (wi >= wilds.length) return null;
        slots.push({ color, num, tile: wilds[wi], wild: true });
        wi += 1;
      }
      if (wi !== wilds.length) return null;
      return { kind: 'run', color, start, end: start + len - 1, slots };
    }
    return null;
  }

  /* v0.5.0 (S1): Açma/çift açma planı ARTIK ıstaka diziliminden okunur. */
  function buildRackPlan() {
    const me = N.myPlayer();
    const clusters = E.readRackClusters(state.rackSlots, me.hand, state.okey, state.rackLayout);
    const melds = [];
    const pairs = [];
    const usedIds = new Set();
    for (const cluster of clusters) {
      if (!cluster.valid) continue;
      if (cluster.size === 2 && cluster.kind === 'pair') {
        const [a, b] = cluster.tiles;
        pairs.push({ color: a.color, num: a.num, tiles: [a, b] });
        usedIds.add(a.id);
        usedIds.add(b.id);
        continue;
      }
      if (cluster.size >= 3) {
        const meld = clusterToMeld(cluster);
        if (!meld) continue;
        melds.push(meld);
        for (const slot of meld.slots) if (slot.tile) usedIds.add(slot.tile.id);
      }
    }
    const value = melds.reduce((sum, meld) => sum + E.meldValue(meld), 0);
    const leftover = me.hand.filter((tile) => !usedIds.has(tile.id));
    return { melds, pairs, value, leftover };
  }

  /* v0.6.5: plan hesaplaması ıstaka/okey/açma durumu değişmedikçe tekrarlanmaz.
     Her render'da planHand + buildRackPlan çalışıyordu (~1,4 ms/çağrı). */
  let plansKey = '';

  function plansSignature() {
    const me = N.myPlayer();
    return [
      state.rackSlots.join(','),
      state.okey ? `${state.okey.color}${state.okey.num}` : '',
      me.opened ? 'o' : 'c',
      N.canAct() ? 'a' : 'w',
      /* v0.6.58.1 (B2): eksik parçalar eklendi.
         `melds.length` yeterli değildi: bir pere taş işlenince uzunluk aynı
         kalıyor, plan bayatlıyordu. `pairAreaOwner` değişimi de (çift alanı
         açıldı/kapandı) planı etkiliyor. */
      state.melds
        .map((m) => `${m.id}:${m.kind}:${m.slots.map((sl) => (sl.tile ? sl.tile.id : '_')).join(',')}`)
        .join('|'),
      state.pairAreaOwner === null ? '-' : String(state.pairAreaOwner),
      state.takenFromDiscard && state.takenFromDiscard.used ? 'u' : 'n',
    ].join('|');
  }

  function refreshPlans(force) {
    const key = plansSignature();
    if (!force && key === plansKey) return;
    plansKey = key;
    refreshPlansNow();
  }

  function refreshPlansNow() {
    const me = N.myPlayer();
    const active = N.canAct();
    /* v0.5.0: canlı puan sıraya bağlı değil — rakip sırasında ve çekmeden önce
       de ıstaka değeri gösterilir. Yalnızca AÇMA/ÇİFT planları sıraya bağlıdır. */
    const rackPlan = !me.opened ? buildRackPlan() : null;
    state.rackValue = rackPlan ? rackPlan.value : 0;

    const canOpen =
      active &&
      !!rackPlan &&
      rackPlan.melds.length > 0 &&
      rackPlan.value >= 101 &&
      rackPlan.leftover.length > 0 &&
      rackPlan.leftover.some((tile) => !E.isRealOkey(tile, state.okey));
    state.openingPlan = canOpen
      ? { melds: rackPlan.melds, value: rackPlan.value, leftover: rackPlan.leftover }
      : null;

    state.pairPlan =
      active && !me.opened && rackPlan && rackPlan.pairs.length >= 5
        ? { pairs: rackPlan.pairs, count: rackPlan.pairs.length }
        : null;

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
      /* v0.6.52: çift açan oyuncu da masadaki perlere taş işleyebilir.
         Eskiden bu dal yalnızca çift üretiyor, per planı hiç hesaplanmıyordu;
         bu yüzden "İşle" ve "Per Ekle" pasif kalıyordu.
         Önce çift planı (varsa), yoksa per planı döner. */
      /* v0.6.53: çift açan oyuncu YENİ SET/PER İNDİREMEZ.
         v0.6.52'de bu dal, çift planı yoksa per planına düşüyordu; bu yanlıştı
         (çift açan "Per Ekle" ile yeni per indirebiliyordu). Artık yalnız çift. */
      if (state.pairAreaOwner === null) return null;
      /* v0.6.58: ÇİFT AÇAN için de plan ISTAKA DİZİLİMİNDEN okunur.
         Eskiden el taranıp eşler bulunuyordu; taşlar dağınık olsa bile
         "Per Ekle" aktif olup çift indiriyordu (seri açandaki hatanın aynısı). */
      const rackPairs = buildRackPlan().pairs || [];
      const pairs = [];
      let room = me.hand.length - 1; // bitis tasi kalsin
      for (const pr of rackPairs) {
        if (room < 2) break;
        pairs.push({ kind: 'pair', a: pr.tiles[0], b: pr.tiles[1] });
        room -= 2;
      }
      return pairs.length ? pairs : null;
    }

    /* v0.6.56: "Per Ekle" de ıstaka DİZİLİMİNE bakar (v0.5.0 S1 kuralının
       devamı). Eskiden `planHand(me.hand)` kullanılıyordu; taşlar dağınık olsa
       bile uygun per varsa düğme aktif oluyordu. Artık yalnız ıstakada
       gerçekten per olarak dizilmiş kümeler indirilebilir. */
    const rackPlan = buildRackPlan();
    const out = [];
    let room = me.hand.length - 1;

    /* v0.6.56: SERİ AÇAN oyuncu da, çift alanı varsa elindeki ÇİFTLERİ
       indirebilir (dizilimde çift olarak duruyorsa). */
    if (state.pairAreaOwner !== null) {
      for (const pr of rackPlan.pairs || []) {
        if (room < 2) break;
        out.push({ kind: 'pair', a: pr.tiles[0], b: pr.tiles[1] });
        room -= 2;
      }
    }

    for (const meld of rackPlan.melds || []) {
      const size = (meld.slots || []).filter((sl) => sl.tile).length;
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
      /* v0.6.58: ÇİFT İNDİRME "İşle" değil "Per Ekle" işidir.
         Bu yüzden burada çift dalı YOK; İşle yalnız masadaki perlere
         taş işler (dizilimde çift olarak duranlar Per Ekle'ye gider). */
      for (const meld of state.melds) {
        if (meld.kind === 'pair' || meld.kind === 'pairArea') continue;
        /* v0.6.52: çift açan oyuncu da seri açanla aynı kurallarla işler
           (set/renk perleri ve kendi perleri dahil). */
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
    /* v0.5.0 (S1): planlar ıstaka diziliminden okunur; dizme sonrası yenilenmeli. */
    refreshPlans();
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

    // 3) 3c4hotfix3: çöpler perlerden SONRA sol üstten devam eder (eski davranış).
    if (row >= RACK_ROWS) return null;
    if (col > 0) col += 1;
    /* v0.5.0: satır sonunda YALNIZCA 1 yuva kalıyorsa çöp taş oraya konmaz
       (sağ kenarda tek başına sıkışmasın); alt satırdan devam edilir.
       Alt satır yoksa taş kaybı olmasın diye yerleştirmeye devam edilir. */
    if (rest.length && RACK_COLS - col < 2 && row + 1 < RACK_ROWS) {
      row += 1;
      col = 0;
    }
    for (const tile of rest) {
      if (col >= RACK_COLS) {
        row += 1;
        col = 0;
      }
      if (row >= RACK_ROWS) return null;
      slots[row * RACK_COLS + col] = tile.id;
      col += 1;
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
    // 3c4hotfix3: yeni çekilen taş, dolu bloğun BİTİŞİNDEN sonraki ilk boş
    // yuvaya girer (sol üstten devam); per aralarındaki boşluklara girmez.
    for (const tile of me.hand) {
      if (seen.has(tile.id)) continue;
      let empty = 0;
      for (let i = RACK_SIZE - 1; i >= 0; i -= 1) {
        if (state.rackSlots[i] != null) { empty = i + 1; break; }
      }
      while (empty < RACK_SIZE && state.rackSlots[empty] != null) empty += 1;
      if (empty >= RACK_SIZE) empty = state.rackSlots.indexOf(null);
      if (empty < 0) break;
      state.rackSlots[empty] = tile.id;
      seen.add(tile.id);
    }
    /* v0.5.0: yuvalar değişti → açma planı ve canlı puan tazelenir. */
    refreshPlans();
  }

  /* v0.6.56: "işlek" durumu TEK yerde hesaplanır; hem taş oluştururken hem
     her render'da (DOM'u yeniden kurmadan) güncellenir. */
  function computeIslek(tile) {
    return (
      !!tile &&
      !state.over &&
      state.melds.length > 0 &&
      !E.isRealOkey(tile, state.okey) &&
      E.isIslek(tile, state.melds, state.okey)
    );
  }

  function applyIslekMark(el, on) {
    el.classList.toggle('is-islek', on);
    if (on) el.title = 'İşlek taş: atarsan +101 ceza';
    else el.removeAttribute('title');
  }

  function makeRackTile(tile, index) {
    const el = N.createTileEl(tile, { interactive: true });
    el.style.setProperty('--i', String(index));

    /* 3c-2bhotfix — Islek tas gostergesi HER ZAMAN gorunur (secim gerekmez).
       Masadaki bir pere eklenebilen tas, atilirsa +101 ceza getirir.
       Gercek okey zaten atilamaz; ona gosterge konmaz. */
    if (computeIslek(tile)) applyIslekMark(el, true);

    if (tile.id === state.selectedId) el.classList.add('is-selected');

    el.addEventListener('click', () => N.onTileClick(tile));
    return el;
  }

  function renderRack() {
    const me = N.myPlayer();
    const byId = new Map(me.hand.map((tile) => [tile.id, tile]));
    N.syncRackSlots();

    /* v0.6.2: satır satır replaceChildren yerine tek seferde yaz. */
    const slots = dom.rack.children;
    for (let i = 0; i < RACK_SIZE; i += 1) {
      const slot = slots[i];
      if (!slot) continue;
      const tile = byId.get(state.rackSlots[i]) || null;
      const filled = !!tile;
      if (slot.classList.contains('is-filled') !== filled) {
        slot.classList.toggle('is-filled', filled);
      }
      if (!tile) {
        if (slot.firstChild) slot.replaceChildren();
        continue;
      }
      const want = String(tile.id);
      const cur = slot.firstElementChild;
      const sameTile = cur && cur.dataset && cur.dataset.tileId === want;
      const sameSelected = cur && cur.classList.contains('is-selected') === (tile.id === state.selectedId);
      if (sameTile && sameSelected) {
        /* v0.6.56: aynı taş olsa bile "işlek" durumu değişmiş olabilir
           (biri per açtı/işledi). Sınıfı yeniden kurmadan güncelle. */
        applyIslekMark(cur, computeIslek(tile));
        continue;
      }
      slot.replaceChildren(N.makeRackTile(tile, i));
    }

    dom.rack.classList.toggle('is-dealing', state.animateDeal);
    dom.counts.you.textContent = `${me.hand.length} taş`;
  }


  Object.assign(N, {
    refreshPlans,
    buildRackPlan,
    refreshPlansNow,
    clusterToMeld,
    computeAddMelds,
    canProcessAny,
    arrangeRack,
    buildRackLayout,
    syncRackSlots,
    makeRackTile,
    renderRack,
  });
})();
