/* ==========================================================
   game/40-human.js — Oyuncu hamleleri
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, dom, state, M } = N;

  /* ==========================================================
     3c3hotfix2 — Hatali isleme geri alma + yandan alinan tas takibi
     ========================================================== */

  // Isleme oncesi anlik goruntu: hatali isleme geri alinabilsin (ceza +101)
  function takeSnapshot() {
    const me = N.myPlayer();
    state.undo = {
      hand: me.hand.slice(),
      melds: state.melds.map((m) => ({ ...m, slots: m.slots.map((sl) => ({ ...sl })) })),
      pairAreaOwner: state.pairAreaOwner,
    };
  }

  // Yandan alinan tas elden ciktiysa "kullanildi" sayilir (atista ceza yok)
  function syncTakenUsage() {
    const t = state.takenFromDiscard;
    if (!t || t.used) return;
    const me = N.myPlayer();
    if (!me.hand.some((x) => x.id === t.tile.id)) t.used = true;
  }

  function humanDraw(source) {
    if (state.over || state.turn !== HUMAN || state.phase !== 'draw') return;
    const me = N.myPlayer();
    /* v0.6.52: "Çift açan yandan taş alamaz" kısıtı KALDIRILDI.
       Seri açanla çift açan arasında çekme kuralı farkı yoktur. */

    let tile = null;
    state.takenFromDiscard = null;
    if (source === 'deck') {
      tile = N.drawFromDeck();
      if (!tile) {
        N.endDryRound();
        return;
      }
    } else {
      const pile = state.discards[N.prevIndex(HUMAN)];
      if (!pile.length) {
        N.fail('Alınabilecek taş yok.');
        return;
      }
      tile = pile[pile.length - 1];
      /* 3c3hotfix2: on kontrol kaldirildi — oyuncu serbest birakilir.
         Tas kullanilmazsa atista +101 ceza yazilir; "Geri Bırak" ile cezasiz doner. */
      pile.pop();
      state.takenFromDiscard = { tile, pileIndex: N.prevIndex(HUMAN), used: false };
    }

    me.hand.push(tile);
    me.hand = E.sortTiles(me.hand, state.okey);
    state.phase = 'discard';
    state.isFirstMove = false;
    N.refreshPlans();
    /* 3c4hotfix: dizilim tek seferlik. Çekilen taş otomatik yeniden dizilmez;
       çöp bloğunun sağ ucundaki boş yuvaya girer. */
    N.syncRackSlots();

    /* v0.6.1: Çekilen taş HER ZAMAN kaynaktan uçarak gelir.
       - Kaynak ölçülemezse (gizli/boş) ıstakaya düşer.
       - Süre en az 180 ms (animasyon "aniden belirme" gibi görünmesin). */
    const FD = N.flipDurations || {};
    let sourceEl =
      source === 'deck'
        ? dom.drawPile
        : dom.discards[state.players[N.prevIndex(HUMAN)].key];
    if (!sourceEl || !sourceEl.getBoundingClientRect().width) sourceEl = dom.rack;
    const enterMs = FD.enter === 0 ? 0 : Math.max(180, FD.enter || 430);
    N.animHint = { from: sourceEl, duration: enterMs };
    N.render();
  }

  function updateMeldTargets() {
    state.meldTargets = [];
    const me = N.myPlayer();
    const tile = me.hand.find((t) => t.id === state.selectedId);
    if (!tile || !me.opened) return;

    // Çift alanı: çift açan biri varsa ve elimizde eşi varsa
    if (state.pairAreaOwner !== null && !E.isWild(tile, state.okey)) {
      const twin = me.hand.find(
        (t) => t.id !== tile.id && t.color === tile.color && t.num === tile.num,
      );
      if (twin) state.meldTargets.push(-1);
    }

    state.melds.forEach((meld, index) => {
      if (meld.kind === 'pair' || meld.kind === 'pairArea') return;
      /* v0.6.52: çift açan oyuncu da seri açanla AYNI işleme kurallarına tabi.
         Önceki kod yalnız `run` ve yalnız başkasının perine izin veriyordu;
         bu yüzden renk perleri (set) ve kendi perleri işlenemiyordu. */
      if (E.canAddToMeld(meld, tile, state.okey)) state.meldTargets.push(index);
    });
  }

  function onTileClick(tile) {
    if (!N.canAct()) return;
    state.selectedId = state.selectedId === tile.id ? null : tile.id;
    N.updateMeldTargets();
    N.render();
  }

  function onMeldClick(index) {
    if (!N.canAct()) return;
    if (!state.meldTargets.includes(index)) {
      /* 3c-3: gecersiz hedefe dokunuldu -> kirmizi red parlamasi */
      const row =
        index === -1
          ? document.querySelector('#pairsGrid .meld-row')
          : document.querySelector(`.meld-row[data-meld="${index}"]`);
      if (row) N.rejectFlash(row);
      return;
    }
    const me = N.myPlayer();
    const tile = me.hand.find((t) => t.id === state.selectedId);
    if (!tile) return;
    takeSnapshot();

    // Çift alanına çift işleme
    if (index === -1) {
      if (state.pairAreaOwner === null) return;
      const twin = me.hand.find(
        (t) => t.id !== tile.id && t.color === tile.color && t.num === tile.num,
      );
      if (!twin) return;
      me.hand = me.hand.filter((t) => t.id !== tile.id && t.id !== twin.id);
      N.pushMeld(state.pairAreaOwner, {
        kind: 'pair',
        color: tile.color,
        num: tile.num,
        slots: [
          { color: tile.color, num: tile.num, tile, wild: false },
          { color: twin.color, num: twin.num, tile: twin, wild: false },
        ],
      });
      state.melds[state.melds.length - 1].addedBy = HUMAN;
      syncTakenUsage();
      state.selectedId = null;
      state.meldTargets = [];
      N.refreshPlans();
      // Isleme animasyonu: 2 tas istakadan cift alanina ucar (olcek kuculur)
      const FD0 = N.flipDurations || {};
      N.animHint = { duration: FD0.move || 400, scale: true, stagger: 20 };
      N.render();
      N.toast('Çift alanına işlendi.');
      return;
    }

    const meld = state.melds[index];
    const result = E.applyAddToMeld(meld, tile, state.okey);
    if (!result.ok) return;
    me.hand = me.hand.filter((t) => t.id !== tile.id);
    if (result.swapped) {
      me.hand.push(result.swapped);
      me.hand = E.sortTiles(me.hand, state.okey);
      if (meld.owner !== HUMAN && E.TEAMS[meld.owner] !== E.TEAMS[HUMAN]) {
        state.players[meld.owner].score += 101;
        N.toast('Yerdeki okeyi aldın: sahibine +101 ceza.');
      } else {
        N.toast('Okey eline geçti.');
      }
    }
    syncTakenUsage();
    state.selectedId = null;
    state.meldTargets = [];
    N.refreshPlans();
    N.syncRackSlots();
    // Isleme animasyonu: giden tas pere ucar, takas varsa okey istakaya doner
    const FD1 = N.flipDurations || {};
    N.animHint = { duration: FD1.move || 400, scale: true };
    N.render();

    /* 3c-3: basarili isleme -> per satirinda altin onay parlamasi */
    const rowAfter = document.querySelector(`.meld-row[data-meld="${index}"]`);
    if (rowAfter) N.acceptFlash(rowAfter);
  }
  /* Elde islenebilir TUM taslari tek seferde yerlerine isler (3c-2b "Isle" dugmesi).
     Kurallar (101 Okey Kurallari ve Varyasyonlari.txt):
       - Cift acan yalnizca BASKALARININ serilerine isleyebilir.
       - Seri acan herkese (kendi dahil) isleyebilir.
       - Cift alanina isleme: yalnizca cift acan biri varsa (pairAreaOwner != null).
       - Isleme yeni hedefler acabilecegi icin tur sonuna kadar tekrarlanir. */
  function humanProcessAll() {
    if (!N.canAct()) return;
    const me = N.myPlayer();
    if (!me.opened) {
      N.fail('İşlemek için önce elini açmalısın.');
      return;
    }

    /* 3c4hotfix: yalnızca bu anda elde olan taşlar işlenir. Okey takasıyla
       sonradan ele gelen taşlar oyuncunun kararına bırakılır. */
    const initialIds = new Set(me.hand.map((t) => t.id));

    takeSnapshot();

    const FD = N.flipDurations || {};
    let moved = 0;
    let swapped = 0;
    let penalty = 0;
    /* v0.6.53: ÇİFT AÇAN işleme sınırı.
       Çift açan oyuncu başkasının perine yalnız "uzatma" yapabilir:
       perin BAŞINDAN en fazla 2, SONUNDAN en fazla 2 taş (yön başına ayrı).
       Set'te yön olmadığı için toplam 2.
       Amaç: 2'den fazlası yeni bir per kurmakla aynı olurdu (ör. 4-5-6'ya
       7-8-9 eklemek = kendi perini indirmek). */
    const PAIR_OPEN_LIMIT = 2;
    const addCounts = new Map(); // "meldIndex:where" -> eklenen taş sayısı
    let changed = true;
    let guard = 0;

    while (changed && guard < 60) {
      changed = false;
      guard += 1;

      for (const tile of [...me.hand]) {
        if (!initialIds.has(tile.id)) continue; // 3c4hotfix: sonradan gelen okey
        if (!me.hand.some((t) => t.id === tile.id)) continue; // bu turda islendi

        // --- 1) Cift alanina isleme (es varsa) ---
        if (
          state.pairAreaOwner !== null &&
          !E.isWild(tile, state.okey) &&
          !tile.fake
        ) {
          const twin = me.hand.find(
            (t) => t.id !== tile.id && t.color === tile.color && t.num === tile.num,
          );
          if (twin) {
            me.hand = me.hand.filter((t) => t.id !== tile.id && t.id !== twin.id);
            N.pushMeld(state.pairAreaOwner, {
              kind: 'pair',
              color: tile.color,
              num: tile.num,
              slots: [
                { color: tile.color, num: tile.num, tile, wild: false },
                { color: twin.color, num: twin.num, tile: twin, wild: false },
              ],
            });
            state.melds[state.melds.length - 1].addedBy = HUMAN;
            moved += 2;
            changed = true;
            continue;
          }
        }

        // --- 2) Masadaki perlere isleme ---
        for (let m = 0; m < state.melds.length; m += 1) {
          const meld = state.melds[m];
          if (meld.kind === 'pair' || meld.kind === 'pairArea') continue;
          /* v0.6.52: çift açan oyuncu da seri açanla AYNI kurallarla işler.
             Önceki kısıt yalnız `run` + yalnız başkasının perine izin veriyordu;
             renk perleri (set) ve kendi perleri işlenemiyordu. */
          /* v0.6.53: çift açan için yön başına 2 taş sınırı.
             Ekleme ÖNCESİ yön bilgisini sakla (sonra per değişir). */
          let addWhere = null;
          if (me.openedType === 'pairs') {
            const act = E.canAddToMeld(meld, tile, state.okey);
            if (!act) continue;
            addWhere = act.type === 'swap' ? 'swap' : (act.where || 'end');
            if (addWhere !== 'swap') {
              const key = `${m}:${addWhere}`;
              if ((addCounts.get(key) || 0) >= PAIR_OPEN_LIMIT) continue;
            }
          }
          const res = E.applyAddToMeld(meld, tile, state.okey);
          if (!res.ok) continue;

          me.hand = me.hand.filter((t) => t.id !== tile.id);
          if (res.swapped) {
            me.hand.push(res.swapped);
            me.hand = E.sortTiles(me.hand, state.okey);
            swapped += 1;
            if (meld.owner !== HUMAN && E.TEAMS[meld.owner] !== E.TEAMS[HUMAN]) {
              state.players[meld.owner].score += 101;
              penalty += 101;
            }
          }
          if (addWhere && addWhere !== 'swap') {
            const key = `${m}:${addWhere}`;
            addCounts.set(key, (addCounts.get(key) || 0) + 1);
          }
          moved += 1;
          changed = true;
          break;
        }
      }
    }

    if (!moved) {
      N.fail('İşlenecek taş yok.');
      return;
    }

    syncTakenUsage();
    state.selectedId = null;
    state.meldTargets = [];
    N.refreshPlans();
    N.syncRackSlots();

    // Tum hareketler ayni karede: istakadan masaya, olcek kuculur
    N.animHint = { duration: FD.move || 400, scale: true, stagger: 22, maxStagger: 320 };
    N.render();

    let msg = `${moved} taş işlendi`;
    if (swapped) msg += ` · ${swapped} okey alındı (elde bırakıldı)`;
    if (penalty) msg += ` · rakip +${penalty} ceza`;
    N.toast(msg);
    if (dom.seats.you) N.acceptFlash(dom.seats.you);
  }
  /* "Per Ekle" dugmesi (3c-2b).
     Kurallar:
       - Seri acan: yeni SERI ve GRUP(per) indirebilir.
       - Cift acan: yalnizca CIFT indirebilir (yeni seri indiremez).
     Her zaman elde en az 1 tas kalir (bitis tasi zorunlulugu). */
  function humanAddMelds() {
    if (!N.canAct()) return;
    const me = N.myPlayer();
    if (!me.opened) return;

    const plan = state.addMeldPlan;
    if (!plan || !plan.length) {
      N.fail('Eklenecek per yok.');
      return;
    }

    takeSnapshot();

    const FD = N.flipDurations || {};
    let added = 0;
    let tilesUsed = 0;

    for (const item of plan) {
      if (item.kind === 'pair') {
        const { a, b } = item;
        me.hand = me.hand.filter((t) => t.id !== a.id && t.id !== b.id);
        N.pushMeld(state.pairAreaOwner, {
          kind: 'pair',
          color: a.color,
          num: a.num,
          slots: [
            { color: a.color, num: a.num, tile: a, wild: false },
            { color: b.color, num: b.num, tile: b, wild: false },
          ],
        });
        state.melds[state.melds.length - 1].addedBy = HUMAN;
        added += 1;
        tilesUsed += 2;
        continue;
      }

      const used = new Set(
        (item.slots || []).map((s) => (s.tile ? s.tile.id : null)).filter((x) => x !== null),
      );
      if (!used.size) continue;
      me.hand = me.hand.filter((t) => !used.has(t.id));
      N.pushMeld(HUMAN, item);
      added += 1;
      tilesUsed += used.size;
    }

    if (!added) {
      N.fail('Eklenecek per yok.');
      return;
    }

    state.selectedId = null;
    state.meldTargets = [];
    /* v0.5.0 düzeltmesi: "Per Ekle" ile kullanılan yandan-alış da "kullanıldı"
       sayılmalı; aksi hâlde atış "taşı kullanmalısın" diye engelleniyordu. */
    syncTakenUsage();
    N.refreshPlans();
    N.syncRackSlots();

    N.animHint = { duration: FD.move || 400, scale: true, stagger: 24, maxStagger: 360 };
    N.render();
    N.toast(`${added} per eklendi · ${tilesUsed} taş`);
    if (dom.seats.you) N.acceptFlash(dom.seats.you);
  }





  function humanDiscard() {
    if (!N.canAct() || !state.selectedId) return;
    const me = N.myPlayer();
    const tile = me.hand.find((t) => t.id === state.selectedId);
    if (!tile) return;
    if (E.isRealOkey(tile, state.okey)) {
      N.fail('Okey yere atılamaz.');
      return;
    }
    /* 3c4hotfix: yandan alınan taş kullanılmadan atılamaz.
       (+101 cezası kaldırıldı; tek çıkış: kullan veya "Geri Bırak".) */
    const taken = state.takenFromDiscard;
    if (taken && !taken.used) {
      N.fail(
        'Yandan aldığın taşı kullanmak zorundasın: bir pere işle ya da "Geri Bırak".',
        dom.seats.you,
      );
      return;
    }
    N.discardTile(HUMAN, tile);
  }

  /* ----------------------------------------------------------
     3c3hotfix2 — Hatali isleme geri alma (el 0'a indi, bitis tasi yok)
     ---------------------------------------------------------- */
  function humanUndo() {
    if (!N.canAct() || !state.undo) return;
    const me = N.myPlayer();
    state.melds = state.undo.melds;
    me.hand = state.undo.hand;
    state.pairAreaOwner = state.undo.pairAreaOwner;
    me.score += 101; // hatali isleme cezasi
    state.undo = null;
    state.selectedId = null;
    state.meldTargets = [];
    state.takenFromDiscard = null;
    N.refreshPlans();
    /* 3c4hotfix: kurtarma eylemi açık bir işlem → istakayı bir kez yeniden diz. */
    N.arrangeRack('runs');
    const FD = N.flipDurations || {};
    N.animHint = { duration: FD.move || 400, scale: true, stagger: 20 };
    N.render();
    N.toast('Bitiş taşı kalmadı: +101 ceza, taşlar geri alındı.');
    if (dom.seats.you) N.shake(dom.seats.you);
  }

  /* ----------------------------------------------------------
     3c3hotfix2 — Yandan alinan tasi geri birak
     Tas kaynagindaki cope doner, desteden yeni tas cekilir, sonra atis yapilir.
     ---------------------------------------------------------- */
  function humanReturnTaken() {
    if (!N.canAct()) return;
    const t = state.takenFromDiscard;
    if (!t) return;
    const me = N.myPlayer();
    const pos = me.hand.findIndex((x) => x.id === t.tile.id);
    if (pos < 0) {
      state.takenFromDiscard = null;
      N.render();
      return;
    }
    me.hand.splice(pos, 1);
    state.discards[t.pileIndex].push(t.tile); // kaynaga geri
    state.takenFromDiscard = null;
    state.undo = null;
    state.selectedId = null;
    state.meldTargets = [];

    /* 3c4hotfix: otomatik çekme YOK. Taş çöpe döner, faz yeniden "draw" olur;
       oyuncu isterse aynı taşı tekrar alabilir, isterse desteden çeker. */
    state.phase = 'draw';
    N.refreshPlans();
    N.syncRackSlots();
    const FD = N.flipDurations || {};
    N.animHint = { to: dom.discards[state.players[t.pileIndex].key], duration: FD.move || 400 };
    N.render();
    N.toast('Taş geri bırakıldı. Desteden çek ya da atılan taşı al.');
  }

  /* v0.5.0: "Taş At" düğmesi kaldırıldı (atış sürükleyerek yapılır).
     onPrimaryAction yalnızca el 0'a düştüğünde kurtarma (Geri Al) yapar. */
  function onPrimaryAction() {
    if (state.undo && N.myPlayer().hand.length === 0) humanUndo();
  }

  function humanFinish() {
    if (!N.canAct() || !state.finishPlan) return;
    const me = N.myPlayer();
    if (!me.opened && !N.nobodyOpened()) {
      N.fail('Önce elini açmalısın, sonra bitirebilirsin.');
      return;
    }
    const taken = state.takenFromDiscard;
    if (taken && !taken.used) {
      N.fail(
        'Yandan aldığın taşı kullanmak zorundasın: önce bir pere işle ya da geri bırak.',
        dom.seats.you,
      );
      return;
    }
    const plan = state.finishPlan;
    if (plan.okeyPlan && plan.finishType === 'normal') {
      state.pendingFinish = plan;
      dom.finishHint.textContent =
        'Okey atarak bitirirsen kendi puanın −202 olur, rakiplerin cezası iki katına çıkar.';
      N.openModal(dom.finishModal);
      return;
    }
    N.doFinish(plan);
  }

  function doFinish(plan) {
    const me = N.myPlayer();
    let type = plan.finishType;
    if (!me.opened && N.nobodyOpened()) {
      type = plan.finishType === 'okey' ? 'eldenOkey' : 'elden';
    } else if (me.openedType === 'pairs') {
      type = plan.finishType;
    }
    state.pendingFinish = null;
    N.closeModal(dom.finishModal);
    N.finishRound(HUMAN, plan, type);
  }

  function discardTile(index, tile) {
    if (state.over || !tile) return;
    const player = state.players[index];
    const pos = player.hand.findIndex((t) => t.id === tile.id);
    if (pos < 0) return;
    const islek = E.isIslek(tile, state.melds, state.okey);
    player.hand.splice(pos, 1);
    state.discards[index].push(tile);
    state.selectedId = null;
    state.meldTargets = [];
    state.openingPlan = null;
    state.pairPlan = null;
    state.finishPlan = null;
    state.undo = null;
    state.takenFromDiscard = null;
    state.isFirstMove = false;
    state.phase = 'draw';
    if (index === HUMAN) N.syncRackSlots();
    if (islek) {
      player.score += 101;
      N.toast(`${player.name} işlek taş attı: +101 ceza.`);
    }

    /* 3c4hotfix: destedeki son taş bu turda çekildiyse, atışla el biter;
       sıra bir sonraki oyuncuya geçmez. */
    const deckFinished = state.deckDrawnEmpty && state.deck.length === 0;

    // Atma animasyonu:
    //  - Insan: tas ayni kimlikle istakadan cope gecer -> FLIP kendisi ucurur
    //  - YZ: tas gizli elden gelir -> yelpaze ankrajindan cope ucar
    const FD = N.flipDurations || {};
    const pileEl = dom.discards[player.key];
    const seatEl = dom.fans[player.key] || dom.seats[player.key] || pileEl;
    N.animHint =
      index === HUMAN
        ? { to: pileEl, duration: FD.move || 400 }
        : { from: seatEl, to: pileEl, duration: FD.move || 400, stagger: 24, maxStagger: 320 };

    N.render();

    // Animasyon bitmeden sira degismesin (sinematik)
    const wait = Math.max(M.turnDelay, (FD.move || 400) + 70);
    N.schedule(() => {
      if (state.over) return;
      if (deckFinished) {
        N.endDryRound();
        return;
      }
      state.turn = N.nextIndex(state.turn);
      N.beginTurn();
    }, wait);
  }


  Object.assign(N, {
    humanDraw,
    updateMeldTargets,
    onTileClick,
    onMeldClick,
    humanProcessAll,
    humanAddMelds,
    humanDiscard,
    humanUndo,
    humanReturnTaken,
    syncTakenUsage,
    onPrimaryAction,
    humanFinish,
    doFinish,
    discardTile,
  });
})();
