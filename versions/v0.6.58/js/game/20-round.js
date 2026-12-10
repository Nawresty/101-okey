/* ==========================================================
   game/20-round.js — El akisi / acilis
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, dom, state, M } = N;
  function startRound() {
    N.clearTimers();
    state.started = true;
    state.paused = false;
    N.closeModal(dom.resultModal, true);
    N.closeModal(dom.rulesModal, true);

    const deck = E.shuffle(E.createDeck());
    const starter = N.nextIndex(state.dealer);
    state.starter = starter;

    for (const player of state.players) {
      player.hand = [];
      player.opened = false;
      player.openedType = null;
      player.openingTotal = 0;
    }

    // Herkese 21 taş, başlayacak oyuncuya 1 fazla (22)
    for (let i = 0; i < E.HAND_SIZE; i += 1) {
      for (const player of state.players) player.hand.push(deck.pop());
    }
    state.players[starter].hand.push(deck.pop());

    // Gösterge: sahte okey çıkarsa desteye geri konur, yenisi açılır.
    let gosterge = deck.pop() || null;
    let guard = 0;
    while (gosterge && gosterge.fake && guard < 20 && deck.length) {
      deck.unshift(gosterge);
      gosterge = deck.pop();
      guard += 1;
    }

    state.gosterge = gosterge;
    state.okey = E.okeyFor(gosterge);
    state.deck = deck;
    state.discards = [[], [], [], []];
    state.melds = [];
    state.pairAreaOwner = null;
    state.undo = null;
    state.takenFromDiscard = null;
    state.pendingFinish = null;

    // K3: Sahte okeyler göstergenin bir fazlasını (gerçek okeyi) temsil eder.
    // Okey belirlendikten sonra destedeki ve tüm ellerdeki ★ taşlara renk/sayı ata.
    E.bindFakeOkeyValues(deck, state.okey);
    for (const player of state.players) E.bindFakeOkeyValues(player.hand, state.okey);

    state.round += 1;
    state.turn = starter;
    state.phase = 'discard';
    state.isFirstMove = true;
    state.selectedId = null;
    state.meldTargets = [];
    state.openingPlan = null;
    state.finishPlan = null;
    state.over = false;
    state.result = null;
    state.animateDeal = false; // Dagitim animasyonu artik FLIP ile yapiliyor

    const me = N.myPlayer();
    me.hand = E.sortTiles(me.hand, state.okey);
    /* 3c4hotfix: dağıtımda BİR KEZ otomatik dizilim; sonrası manuel. */
    state.rackLayout = 'runs';
    N.arrangeRack('runs');

    N.refreshPlans();

    // Dagitim: taslar desteden istakadaki yuvalarina sirayla ucar (bkz. game/15-flip.js)
    const FD = N.flipDurations || { deal: 330, dealStagger: 34 };
    N.render({
      from: dom.drawPile,
      duration: FD.deal,
      stagger: FD.dealStagger,
      maxStagger: 620,
      noFade: true,
    });

    // Dagitim tamamlaninca ilk siraya gec
    N.schedule(() => {
      dom.rack.classList.remove('is-dealing');
      N.beginTurn();
    }, 980);
  }

  function beginTurn() {
    if (state.over) return;
    state.deckDrawnEmpty = false;
    const player = state.players[state.turn];
    state.selectedId = null;
    state.meldTargets = [];

    // 22 taşlı oyuncu ilk turunda çekmeden atar.
    if (state.isFirstMove && state.turn === state.starter) {
      state.phase = 'discard';
      N.refreshPlans();
      N.render();
      if (player.ai) N.schedule(N.aiFirstDiscard, M.aiDraw);
      return;
    }

    state.phase = 'draw';
    state.openingPlan = null;
    state.finishPlan = null;
    N.render();
    if (player.ai) N.schedule(N.aiDraw, M.aiDraw);
  }

  function drawFromDeck() {
    if (!state.deck.length) return null;
    const tile = state.deck.pop();
    /* 3c4hotfix: destedeki SON taş çekildi. Bu oyuncu attığı anda el biter. */
    state.deckDrawnEmpty = state.deck.length === 0;
    return tile;
  }

  function pushMeld(owner, meld) {
    state.melds.push({
      id: (M.meldSeq += 1),
      owner,
      addedBy: owner,
      kind: meld.kind,
      color: meld.color,
      num: meld.num,
      start: meld.start,
      end: meld.end,
      slots: meld.slots,
    });
  }

  /* Acma animasyonu ipucu (3c-2a).
     Insan: taslar istakadan masa slotlarina ucar, olcek kuculur (40px -> ~15px).
     YZ   : taslar gizli elden gelir -> koltuktan ucar, soluk belirme yok. */
  function openingHint(index) {
    const FD = N.flipDurations || {};
    /* v0.6.55: açma animasyonu daha okunur.
       Önce çok hızlıydı (430 ms / 26 ms stagger) ve taşlar havada kayboluyordu.
       Şimdi: 620 ms uçuş, 48 ms sıralı gecikme, toplam ~900 ms. */
    const dur = Math.max(FD.enter || 430, 620);
    const hint = { duration: dur, stagger: 48, maxStagger: 760, noFade: true };
    if (index === HUMAN) {
      return { ...hint, scale: true };
    }
    const seat = dom.seats[state.players[index].key];
    return { ...hint, from: seat };
  }

  /* v0.6.55: açmadan önce hedef yuvaları kısa süre parlat ki oyuncu
     "taşlar nereye gidiyor" sorusunun cevabını ÖNCEDEN görsün. */
  function previewOpenTargets(type) {
    const selector = type === 'pairs' ? '#pairsGrid .meld-row:not(.is-meld)' : '#seriesGrid .meld-row';
    const rows = [...document.querySelectorAll(selector)].slice(0, type === 'pairs' ? 5 : 5);
    for (const row of rows) row.classList.add('is-open-preview');
    window.setTimeout(() => {
      for (const row of rows) row.classList.remove('is-open-preview');
    }, 220);
  }

  function openWith(index, plan, type = 'normal') {
    const player = state.players[index];
    if (!player || !plan) return;
    if (index === HUMAN) previewOpenTargets(type);

    if (type === 'pairs') {
      if (!plan.pairs || !plan.pairs.length) return;
      const used = new Set();
      for (const pair of plan.pairs) {
        for (const tile of pair.tiles) used.add(tile.id);
      }
      player.hand = player.hand.filter((tile) => !used.has(tile.id));
      for (const pair of plan.pairs) {
        N.pushMeld(index, {
          kind: 'pair',
          color: pair.color,
          num: pair.num,
          /* v0.6.56: çiftte okey varsa slot `wild: true` olmalı (puanlama
             ve per doğrulaması buna bakar). */
          slots: pair.tiles.map((tile) => ({
            color: tile.color,
            num: tile.num,
            tile,
            wild: E.isWild(tile, state.okey),
          })),
        });
      }
      player.opened = true;
      player.openedType = 'pairs';
      player.openingTotal = 0;
      if (state.pairAreaOwner === null) state.pairAreaOwner = index;
      if (index === HUMAN) {
        state.pairPlan = null;
        state.openingPlan = null;
            if (N.syncTakenUsage) N.syncTakenUsage();
        state.selectedId = null;
        state.meldTargets = [];
        N.toast(`Çift açıldı · ${plan.count} çift`);
        N.refreshPlans();
      }
      N.animHint = openingHint(index);
      N.render();
      N.cancelIfAllPairs();
      return;
    }

    if (!plan.melds || !plan.melds.length) return;
    const used = new Set();
    for (const meld of plan.melds) {
      for (const slot of meld.slots) if (slot.tile) used.add(slot.tile.id);
    }
    player.hand = player.hand.filter((tile) => !used.has(tile.id));
    for (const meld of plan.melds) N.pushMeld(index, meld);
    player.opened = true;
    player.openedType = 'normal';
    player.openingTotal = plan.value;
    if (index === HUMAN) {
      state.openingPlan = null;
      state.pairPlan = null;
        if (N.syncTakenUsage) N.syncTakenUsage();
      state.selectedId = null;
      state.meldTargets = [];
      N.toast(`101 açıldı · ${plan.value} puan`);
      N.refreshPlans();
    }
    N.animHint = openingHint(index);
    N.render();
  }

  function cancelIfAllPairs() {
    if (!state.players.every((p) => p.opened && p.openedType === 'pairs')) return;
    N.clearTimers();
    N.toast('Dört oyuncu da çift açtı — el iptal edildi.');
    state.over = true;
    state.phase = 'over';
    state.match.hand = Math.max(1, state.match.hand);
    N.schedule(() => {
      state.dealer = N.nextIndex(state.dealer);
      N.startRound();
    }, 1100);
  }

  function humanOpen() {
    if (!N.canAct()) return;
    const me = N.myPlayer();
    if (me.opened || !state.openingPlan) return;
    N.openWith(HUMAN, state.openingPlan, 'normal');
  }

  function humanPairOpen() {
    if (!N.canAct()) return;
    const me = N.myPlayer();
    if (me.opened || !state.pairPlan) return;
    N.openWith(HUMAN, state.pairPlan, 'pairs');
  }


  Object.assign(N, {
    startRound,
    beginTurn,
    drawFromDeck,
    pushMeld,
    openWith,
    cancelIfAllPairs,
    humanOpen,
    humanPairOpen,
  });
})();
