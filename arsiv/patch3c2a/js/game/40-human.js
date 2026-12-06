/* ==========================================================
   game/40-human.js — Oyuncu hamleleri
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, dom, state, M } = N;
  function humanDraw(source) {
    if (state.over || state.turn !== HUMAN || state.phase !== 'draw') return;
    const me = N.myPlayer();
    if (source === 'discard' && me.openedType === 'pairs') {
      N.toast('Çift açan oyuncu yandan taş alamaz.');
      return;
    }

    let tile = null;
    if (source === 'deck') {
      tile = N.drawFromDeck();
      if (!tile) {
        N.endDryRound();
        return;
      }
    } else {
      const pile = state.discards[N.prevIndex(HUMAN)];
      if (!pile.length) {
        N.toast('Alınabilecek taş yok.');
        return;
      }
      tile = pile[pile.length - 1];
      if (!me.opened) {
        const probe = E.findOpening([...me.hand, tile], state.okey);
        if (!probe) {
          N.toast('Bu taşla 101 açamıyorsun; geri bırakıldı.');
          return;
        }
      }
      pile.pop();
    }

    me.hand.push(tile);
    me.hand = E.sortTiles(me.hand, state.okey);
    state.phase = 'discard';
    state.isFirstMove = false;
    state.mustOpen = !me.opened && source === 'discard';
    N.refreshPlans();
    if (state.rackLayout !== 'manual') N.applyRackLayout(state.rackLayout);
    else N.syncRackSlots();

    // Cekilen tas kaynagindan istakaya ucar (deste ya da yandan alinan cop)
    const FD = N.flipDurations || {};
    const sourceEl =
      source === 'deck'
        ? dom.drawPile
        : dom.discards[state.players[N.prevIndex(HUMAN)].key];
    N.animHint = { from: sourceEl, duration: FD.enter || 430 };
    N.render();
  }

  function updateMeldTargets() {
    state.meldTargets = [];
    const me = N.myPlayer();
    const tile = me.hand.find((t) => t.id === state.selectedId);
    if (!tile || !me.opened) return;

    // Çift alanı: çift açan biri varsa ve elimizde eşi varsa
    if (state.pairAreaOwner !== null && me.hand.length > 3 && !E.isWild(tile, state.okey)) {
      const twin = me.hand.find(
        (t) => t.id !== tile.id && t.color === tile.color && t.num === tile.num,
      );
      if (twin) state.meldTargets.push(-1);
    }

    state.melds.forEach((meld, index) => {
      if (meld.kind === 'pair' || meld.kind === 'pairArea') return;
      // Çift açan yalnızca başkalarının serilerine işleyebilir.
      if (me.openedType === 'pairs') {
        if (meld.kind !== 'run' || meld.owner === HUMAN) return;
      }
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
    if (!state.meldTargets.includes(index)) return;
    const me = N.myPlayer();
    const tile = me.hand.find((t) => t.id === state.selectedId);
    if (!tile) return;

    // Çift alanına çift işleme
    if (index === -1) {
      if (state.pairAreaOwner === null) return;
      if (me.hand.length <= 3) {
        N.toast('Elinde en az 2 taş kalmalı.');
        return;
      }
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
      state.selectedId = null;
      state.meldTargets = [];
      N.refreshPlans();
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
    state.selectedId = null;
    state.meldTargets = [];
    N.refreshPlans();
    N.render();
  }

  function humanDiscard() {
    if (!N.canAct() || !state.selectedId) return;
    if (state.mustOpen) {
      N.toast('Aldığın taşı kullanmak için önce açmalısın.');
      return;
    }
    const me = N.myPlayer();
    const tile = me.hand.find((t) => t.id === state.selectedId);
    if (!tile) return;
    if (E.isRealOkey(tile, state.okey)) {
      N.toast('Okey yere atılamaz.');
      return;
    }
    N.discardTile(HUMAN, tile);
  }

  function humanFinish() {
    if (!N.canAct() || !state.finishPlan) return;
    const me = N.myPlayer();
    if (!me.opened && !N.nobodyOpened()) {
      N.toast('Önce elini açmalısın.');
      return;
    }
    if (state.mustOpen) {
      N.toast('Aldığın taşı kullanmak için önce açmalısın.');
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
    state.mustOpen = false;
    state.isFirstMove = false;
    state.phase = 'draw';
    if (index === HUMAN) N.syncRackSlots();
    if (islek) {
      player.score += 101;
      N.toast(`${player.name} işlek taş attı: +101 ceza.`);
    }

    // Atma animasyonu:
    //  - Insan: tas ayni kimlikle istakadan cope gecer -> FLIP kendisi ucurur
    //  - YZ: tas gizli elden gelir -> koltuktan cope ucar
    const FD = N.flipDurations || {};
    const pileEl = dom.discards[player.key];
    N.animHint =
      index === HUMAN
        ? { to: pileEl, duration: FD.move || 400 }
        : { from: dom.seats[player.key] || pileEl, to: pileEl, duration: FD.move || 400, noFade: true };

    N.render();

    // Animasyon bitmeden sira degismesin (sinematik)
    const wait = Math.max(M.turnDelay, (FD.move || 400) + 70);
    N.schedule(() => {
      if (state.over) return;
      state.turn = N.nextIndex(state.turn);
      N.beginTurn();
    }, wait);
  }


  Object.assign(N, {
    humanDraw,
    updateMeldTargets,
    onTileClick,
    onMeldClick,
    humanDiscard,
    humanFinish,
    doFinish,
    discardTile,
  });
})();
