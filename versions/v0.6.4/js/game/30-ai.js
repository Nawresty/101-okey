/* ==========================================================
   game/30-ai.js — Yapay zeka hamleleri
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, dom, state, M } = N;
  function aiFinishPlanFor(player, index) {
    return E.findFinishPlan(player.hand, state.okey, {
      allowOkey: true,
      openedType: player.openedType || 'normal',
      melds: state.melds,
      playerIndex: index,
    });
  }

  function aiResolveFinish(player, index) {
    const plan = N.aiFinishPlanFor(player, index);
    if (!plan) return false;
    if (!player.opened && !N.nobodyOpened()) return false;
    const chosen = plan.okeyPlan || plan;
    let type = chosen.finishType;
    if (!player.opened && N.nobodyOpened()) {
      type = chosen.finishType === 'okey' ? 'eldenOkey' : 'elden';
    } else if (player.openedType === 'pairs') {
      type = plan.finishType;
    }
    N.finishRound(index, chosen, type);
    return true;
  }

  function aiTryMeldTiles(player, index, max = 2) {
    let moved = 0;
    for (const tile of [...player.hand]) {
      if (moved >= max) break;
      if (E.isWild(tile, state.okey)) continue;
      for (let m = 0; m < state.melds.length; m += 1) {
        const meld = state.melds[m];
        if (meld.kind === 'pair' || meld.kind === 'pairArea') continue;
        if (player.openedType === 'pairs') {
          if (meld.kind !== 'run' || meld.owner === index) continue;
        }
        const res = E.applyAddToMeld(meld, tile, state.okey);
        if (res.ok) {
          player.hand = player.hand.filter((t) => t.id !== tile.id);
          if (res.swapped) {
            player.hand.push(res.swapped);
            if (E.TEAMS[meld.owner] !== E.TEAMS[index]) state.players[meld.owner].score += 101;
          }
          moved += 1;
          break;
        }
      }
    }
    return moved;
  }

  function aiTryMeldPairs(player, index) {
    if (state.pairAreaOwner === null || player.hand.length <= 3) return 0;
    const buckets = new Map();
    for (const tile of player.hand) {
      if (tile.fake || E.isRealOkey(tile, state.okey)) continue;
      const key = `${tile.color}:${tile.num}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(tile);
    }
    for (const tiles of buckets.values()) {
      if (tiles.length >= 2) {
        const [a, b] = tiles;
        player.hand = player.hand.filter((t) => t.id !== a.id && t.id !== b.id);
        N.pushMeld(state.pairAreaOwner, {
          kind: 'pair',
          color: a.color,
          num: a.num,
          slots: [
            { color: a.color, num: a.num, tile: a, wild: false },
            { color: b.color, num: b.num, tile: b, wild: false },
          ],
        });
        state.melds[state.melds.length - 1].addedBy = index;
        return 1;
      }
    }
    return 0;
  }

  function aiFirstDiscard() {
    if (state.over) return;
    const index = state.turn;
    const player = state.players[index];
    if (N.nobodyOpened() && N.aiResolveFinish(player, index)) return;
    N.discardTile(index, E.aiChooseDiscard(player.hand, state.okey, { melds: state.melds }));
  }

  function aiDraw() {
    if (state.over || state.paused) return;
    const player = state.players[state.turn];
    const tile = N.drawFromDeck();
    if (!tile) {
      N.endDryRound();
      return;
    }
    player.hand.push(tile);
    state.phase = 'discard';
    N.render();

    // 3c-2b: AI'nin cektigi tas desteden koltuguna ucar.
    // Tas DOM'da hic gorunmez -> hayalet kopya kullanilir (hand-fan ankraji).
    const FD = N.flipDurations || {};
    const seatEl = dom.fans[player.key] || dom.seats[player.key];
    N.flyGhost(dom.drawPile, seatEl, { duration: FD.enter });

    N.schedule(N.aiPlay, M.aiPlay);
  }

  function aiPlay() {
    if (state.over || state.paused) return;
    const index = state.turn;
    const player = state.players[index];

    // Elden bitme / elden okey: kimse açmamışken tüm el tek seferde.
    if (!player.opened && N.nobodyOpened() && N.aiResolveFinish(player, index)) return;

    if (!player.opened) {
      const opening = E.findOpening(player.hand, state.okey);
      if (opening) {
        N.openWith(index, opening, 'normal');
      } else {
        const pairOpening = E.findPairOpening(player.hand, state.okey);
        if (pairOpening) N.openWith(index, pairOpening, 'pairs');
      }
    }

    if (player.opened) {
      if (player.openedType === 'pairs') {
        N.aiTryMeldTiles(player, index, 1);
        N.aiTryMeldPairs(player, index);
      } else {
        N.aiTryMeldTiles(player, index, 2);
        N.aiTryMeldPairs(player, index);
      }
    }

    if (N.aiResolveFinish(player, index)) return;
    N.discardTile(index, E.aiChooseDiscard(player.hand, state.okey, { melds: state.melds }));
  }


  Object.assign(N, {
    aiFinishPlanFor,
    aiResolveFinish,
    aiTryMeldTiles,
    aiTryMeldPairs,
    aiFirstDiscard,
    aiDraw,
    aiPlay,
  });
})();
