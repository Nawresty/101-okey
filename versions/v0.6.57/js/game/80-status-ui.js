/* ==========================================================
   game/80-status-ui.js — Durum cubugu / gosterge
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, dom, state } = N;
  function renderDeck() {
    dom.deckBadge.textContent = String(state.deck.length);
    dom.drawPile.classList.toggle('is-empty', state.deck.length === 0);
    dom.drawPile.setAttribute('aria-label', `Desteden taş çek (${state.deck.length} taş)`);

    const canDraw = !state.over && state.turn === HUMAN && state.phase === 'draw';
    dom.drawPile.classList.toggle('is-target', canDraw && state.deck.length > 0);
    dom.drawPile.setAttribute('aria-disabled', String(!(canDraw && state.deck.length > 0)));
    dom.drawPile.disabled = !(canDraw && state.deck.length > 0);
  }

  function renderGosterge() {
    if (state.gosterge) {
      dom.gostergeSlot.replaceChildren(N.createTileEl(state.gosterge));
      dom.gostergeSlot.setAttribute(
        'aria-label',
        `Gösterge: ${E.tileName(state.gosterge, state.okey)}`,
      );
    } else {
      dom.gostergeSlot.replaceChildren();
    }

    if (state.okey) {
      dom.okeyText.textContent = `${E.COLOR_NAMES[state.okey.color]} ${state.okey.num}`;
    } else {
      dom.okeyText.textContent = '—';
    }
  }

  function renderTurn() {
    const M = N.M;
    const prevTurn = M.lastTurn;
    for (const key of ['you', 'top', 'left', 'right']) {
      const seat = dom.seats[key];
      if (!seat) continue;
      const index = state.players.findIndex((player) => player.key === key);
      const active = !state.over && state.turn === index;
      seat.classList.toggle('is-active', active);
      const dot = seat.querySelector('.turn-dot');
      if (dot) dot.classList.toggle('is-on', active);
      const plate = seat.querySelector('.nameplate');
      if (plate) plate.classList.toggle('is-active', active);
      const chip = dom.openChips[key];
      if (chip) {
        chip.hidden = !state.players[index].opened;
        chip.textContent = state.players[index].openedType === 'pairs' ? 'Çift' : 'Açtı';
      }
    }

    /* 3c-3: sira insana YENI gectiyse tek seferlik guclu vurgu */
    if (
      !state.over &&
      state.turn === HUMAN &&
      prevTurn !== HUMAN &&
      dom.seats.you &&
      typeof N.pulse === 'function'
    ) {
      N.pulse(dom.seats.you, 'is-turn-start', 760);
    }
    M.lastTurn = state.over ? null : state.turn;
  }

  function updateActions() {
    const myDiscard = N.canAct();
    const me = N.myPlayer();
    // 3c4hotfix: kullanılmamış yandan-alış varken atış engellenir.
    const canOpen = myDiscard && !me.opened && !!state.openingPlan;
    const canPairOpen = myDiscard && !me.opened && !!state.pairPlan;

    // 3c-2b: acildiktan sonra "Isle" ve "Per Ekle" devreye girer
    const canProcess = myDiscard && me.opened && N.canProcessAny(me);
    const canAddMeld = myDiscard && me.opened && !!state.addMeldPlan;

    /* v0.5.0: "Taş At" düğmesi kaldırıldı. Bağlamsal "Geri Al" yalnızca
       el 0'a düştüğünde ve geri alınacak hamle varsa görünür. */
    const stuck = myDiscard && me.hand.length === 0 && !!state.undo;
    if (dom.undoBtn) {
      dom.undoBtn.hidden = !stuck;
      dom.undoBtn.disabled = !stuck;
    }

    // Ac -> acildiktan sonra "Per Ekle"
    const openEnabled = me.opened ? canAddMeld : canOpen;
    dom.openBtn.disabled = !openEnabled;
    dom.openBtn.textContent = me.opened ? 'Per Ekle' : 'Aç';
    dom.openBtn.classList.toggle('is-ready', openEnabled);

    // Isle: elde islenebilir tas varsa
    dom.processBtn.disabled = !canProcess;
    dom.processBtn.classList.toggle('is-ready', canProcess);

    dom.pairOpenBtn.disabled = !canPairOpen;
    dom.pairOpenBtn.textContent = 'Çift Aç';
    dom.pairOpenBtn.classList.toggle('is-ready', canPairOpen);
    dom.sortPairsBtn.disabled = state.over || me.hand.length < 2;
    dom.sortRunsBtn.disabled = state.over || me.hand.length < 2;
  }

  /* v0.5.0 (G9) — Istaka basliginda canli puan: "87 / 101" ya da "kalan N". */
  function renderRackValue() {
    const el = dom.rackValue;
    if (!el) return;
    if (state.over || !state.started) {
      el.hidden = true;
      return;
    }
    const me = N.myPlayer();
    el.hidden = false;
    if (me.opened) {
      el.textContent = `kalan ${E.handSum(me, state.okey)}`;
      el.classList.add('is-opened');
      el.classList.remove('is-ready');
      return;
    }
    const value = state.rackValue || 0;
    el.textContent = `${value} / 101`;
    el.classList.toggle('is-ready', value >= 101);
    el.classList.remove('is-opened');
  }

  /* 3c3hotfix2 — Yandan alinan tas geri birakma butonu (sol cop yigininin ustunde) */
  function renderReturnTaken() {
    const btn = dom.returnBtn;
    const holder = dom.retTile;
    if (!btn || !holder) return;
    const t = state.takenFromDiscard;
    const show = !!t && !t.used && !state.over && state.turn === HUMAN && state.phase === 'discard';
    btn.hidden = !show;
    if (!show) {
      holder.replaceChildren();
      return;
    }
    /* v0.6.2: aynı taş için mini kopyayı yeniden kurma */
    const want = String(t.tile.id);
    const cur = holder.firstElementChild;
    if (cur && cur.dataset && cur.dataset.tileId === want) return;
    const el = N.createTileEl(t.tile);
    el.classList.add('tile-sm');
    holder.replaceChildren(el);
    btn.setAttribute('aria-label', `Yandan aldığın ${E.tileName(t.tile, state.okey)} taşını geri bırak`);
  }

  function renderStatus() {
    if (state.over) {
      const result = state.result;
      if (result && result.matchComplete) {
        dom.status.textContent = 'Maç bitti. "Yeni Maç" ile baştan başla.';
        return;
      }
      if (result && result.winnerIndex >= 0) {
        dom.status.textContent =
          result.winnerIndex === HUMAN
            ? 'Eli bitirdin! "Yeni El" ile devam et.'
            : `${state.players[result.winnerIndex].name} eli bitirdi. "Yeni El" ile devam et.`;
      } else {
        dom.status.textContent = 'Deste bitti. "Yeni El" ile devam et.';
      }
      return;
    }

    const player = state.players[state.turn];
    if (player.ai) {
      dom.status.textContent =
        state.phase === 'draw' ? `${player.name} taş çekiyor…` : `${player.name} düşünüyor…`;
      return;
    }

    const me = N.myPlayer();
    if (state.phase === 'draw') {
      dom.status.textContent =
        me.openedType === 'pairs'
          ? 'Sıra sende: desteden çek (çift açan yandan taş alamaz).'
          : 'Sıra sende: desteden çek ya da atılan en üst taşı al.';
      return;
    }
    if (state.isFirstMove) {
      dom.status.textContent = 'İlk atış sende: bir taşı kendi çöpüne sürükle.';
      return;
    }
    {
      const taken = state.takenFromDiscard;
      if (taken && !taken.used) {
        dom.status.textContent =
          'Yandan aldığın taşı kullanmak zorundasın: bir pere işle ya da "Geri Bırak".';
        return;
      }
    }
    if (state.selectedId) {
      const selected = me.hand.find((t) => t.id === state.selectedId);
      if (selected && E.isIslek(selected, state.melds, state.okey)) {
        dom.status.textContent = 'Dikkat: işlek taş! Atarsan +101 ceza yazılır.';
      } else if (state.meldTargets.length) {
        dom.status.textContent = 'İşlemek için yanan pere dokun ya da "Taş At".';
      } else {
        dom.status.textContent = 'Seçili taşı atmak için "Taş At"a bas.';
      }
      return;
    }
    if (!me.opened && state.pairPlan) {
      dom.status.textContent = `Çift açabilirsin (${state.pairPlan.count} çift): "Çift Aç"a bas.`;
      return;
    }
    if (!me.opened && state.openingPlan) {
      dom.status.textContent = `101 açabilirsin (${state.openingPlan.value} puan): "Aç"a bas.`;
      return;
    }
    if (state.finishPlan && (me.opened || N.nobodyOpened())) {
      dom.status.textContent = 'Elini bitirebilirsin! "Bitir"e bas ya da devam et.';
      return;
    }
    if (me.openedType === 'pairs') {
      dom.status.textContent =
        me.hand.length === 2
          ? 'Çiftten bitirmek için bir taşı seriye işleyip son taşı atmalısın.'
          : 'Çift açtın: yalnızca başkalarının serilerine işleyebilirsin.';
      return;
    }
    if (!me.opened) {
      dom.status.textContent = 'Bir taş seç ve at. Açmak için 101 puan topla.';
      return;
    }
    dom.status.textContent = 'Bir taş seç, sonra "Taş At"a bas.';
  }


  Object.assign(N, {
    renderDeck,
    renderGosterge,
    renderTurn,
    updateActions,
    renderReturnTaken,
    renderRackValue,
    renderStatus,
  });
})();
