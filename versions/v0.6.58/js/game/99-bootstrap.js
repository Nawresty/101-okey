/* ==========================================================
   game/99-bootstrap.js — Olay baglama, izgara kurulumu, ilk el
   (Dosya sirasinda EN SON yuklenir.)
   ========================================================== */
(() => {
  'use strict';
  const N = window.OkeyGame;
  const { E, HUMAN, RACK_SIZE, dom, state, M } = N;

  /* 4a: beklenmeyen hatalar sessiz kalmasin (toast + konsol).
     Ayni hatanin art arda toast spam'ini 1.5 sn ile sinirla. */
  let lastErrorAt = 0;
  function reportUnexpected(err) {
    console.error('[okey] beklenmeyen hata:', err);
    const now = Date.now();
    if (now - lastErrorAt < 1500) return;
    lastErrorAt = now;
    if (typeof N.toast === 'function') N.toast('Beklenmeyen bir hata oluştu.');
  }
  window.addEventListener('error', (event) => reportUnexpected(event.error || event.message));
  window.addEventListener('unhandledrejection', (event) => reportUnexpected(event.reason));

  // ---------- Olaylar ----------
  dom.drawPile.addEventListener('click', () => N.humanDraw('deck'));

  /* v0.6.54 (QoL): dokunarak/tıklayarak da oynanabilsin.
     • Solundaki oyuncunun çöpüne dokun → yandan taş al
     • Kendi çöpüne dokun (taş seçiliyken) → taşı at
     Sürükleme yolu değişmedi; bu yalnızca ek bir kolaylık. */
  const leftPile = dom.discards[state.players[(HUMAN + 3) % 4].key];
  if (leftPile) {
    leftPile.addEventListener('click', () => {
      if (!N.canAct() || state.phase !== 'draw') return;
      N.humanDraw('discard');
    });
  }
  if (dom.discards.you) {
    dom.discards.you.addEventListener('click', () => {
      if (!N.canAct() || state.phase !== 'discard') return;
      if (!state.selectedId) return;
      N.humanDiscard();
    });
  }
  for (const key of ['top', 'right', 'left', 'you']) {
    const el = dom.discards[key];
    if (el) el.addEventListener('click', () => N.humanDraw('discard'));
  }
  // v0.5.0: baglamsal "Geri Al" (yalnizca el 0'a dusunce gorunur)
  if (dom.undoBtn) dom.undoBtn.addEventListener('click', N.onPrimaryAction);
  if (dom.returnBtn) dom.returnBtn.addEventListener('click', N.humanReturnTaken);
  dom.processBtn.addEventListener('click', N.humanProcessAll);
  // Aç: açılmamışsa el açar, açılmışsa yeni per ekler (3c-2b)
  dom.openBtn.addEventListener('click', () => {
    const me = N.myPlayer();
    if (me.opened) N.humanAddMelds();
    else N.humanOpen();
  });
  dom.pairOpenBtn.addEventListener('click', N.humanPairOpen);

  dom.finishNormalBtn.addEventListener('click', () => {
    if (state.pendingFinish) N.doFinish(state.pendingFinish);
  });
  dom.finishOkeyBtn.addEventListener('click', () => {
    const plan = state.pendingFinish;
    if (!plan || !plan.okeyPlan) return;
    N.doFinish(plan.okeyPlan);
  });
  dom.finishCancelBtn.addEventListener('click', () => {
    state.pendingFinish = null;
    N.closeModal(dom.finishModal);
  });
  dom.finishModal.addEventListener('click', (event) => {
    if (event.target === dom.finishModal) {
      state.pendingFinish = null;
      N.closeModal(dom.finishModal);
    }
  });

  dom.sortPairsBtn.addEventListener('click', () => {
    N.arrangeRack('pairs');
    // Dizme animasyonu: taslar istakada kalir, sadece yuva degisir
    N.animHint = { duration: 300 };
    N.render();
  });

  dom.sortRunsBtn.addEventListener('click', () => {
    N.arrangeRack('runs');
    N.animHint = { duration: 300 };
    N.render();
  });

  dom.newRoundBtn.addEventListener('click', () => {
    if (state.matchComplete) {
      state.players.forEach((player) => {
        player.score = 0;
      });
      state.match.hand = 1;
      state.matchComplete = false;
    } else {
      state.match.hand = Math.min(state.match.length, state.match.hand + 1);
    }
    state.dealer = N.nextIndex(state.dealer);
    N.startRound();
  });

  dom.restartBtn.addEventListener('click', () => N.requestRestart());

  dom.rulesBtn.addEventListener('click', () => N.openModal(dom.rulesModal));
  dom.closeRulesBtn.addEventListener('click', () => N.closeModal(dom.rulesModal));
  dom.closeRulesX.addEventListener('click', () => N.closeModal(dom.rulesModal));
  dom.rulesModal.addEventListener('click', (event) => {
    if (event.target === dom.rulesModal) N.closeModal(dom.rulesModal);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !dom.rulesModal.hidden) N.closeModal(dom.rulesModal);
  });

  // Test ve geliştirme kancası: yalnızca ?debug=1 ile açılır.
  if (new URLSearchParams(window.location.search).has('debug')) {
    window.__okeyDebug = {
      state,
      engine: E,
      render: N.render,
      startRound: N.startRound,
      beginTurn: N.beginTurn,
      clearTimers: N.clearTimers,
      refreshPlans: N.refreshPlans,
      openWith: N.openWith,
      humanOpen: N.humanOpen,
      humanPairOpen: N.humanPairOpen,
      humanProcessAll: N.humanProcessAll,
      humanAddMelds: N.humanAddMelds,
      canProcessAny: N.canProcessAny,
      updateMeldTargets: N.updateMeldTargets,
      onMeldClick: N.onMeldClick,
      onTileClick: N.onTileClick,
      humanUndo: N.humanUndo,
      humanReturnTaken: N.humanReturnTaken,
      humanDiscard: N.humanDiscard,
      onPrimaryAction: N.onPrimaryAction,
      finishRound: N.finishRound,
      doFinish: N.doFinish,
      isIslek: E.isIslek,
      scoreHand: E.scoreHand,
      flip: N.flipDurations,
      prefersReduced: N.prefersReducedMotion,
      setDelays(draw, play, turn) {
        M.aiDraw = draw;
        M.aiPlay = play;
        M.turnDelay = turn;
      },
      computePlan(index) {
        return E.findFinishPlan(state.players[index].hand, state.okey);
      },
      computeOpening(index) {
        return E.findOpening(state.players[index].hand, state.okey);
      },
      setHand(index, tiles) {
        state.players[index].hand = tiles.slice();
        if (index === HUMAN) {
          state.players[HUMAN].hand = E.sortTiles(tiles.slice(), state.okey);
          N.arrangeRack('runs');
        }
        state.selectedId = null;
        state.meldTargets = [];
        N.refreshPlans();
        N.render();
      },
      applyRackLayout: N.arrangeRack,
      arrangeRack: N.arrangeRack,
      fitMeldGrid: N.fitMeldGrid,
      debugLayout(persArr, restArr, gapMask) {
        const res = N.buildRackLayout(
          persArr.map((arr) => ({ tiles: arr })),
          restArr,
          gapMask,
        );
        return res ? res.slots : null;
      },
      setDiscards(piles) {
        state.discards = piles;
        N.render();
      },
      setMelds(melds) {
        state.melds = melds;
        N.render();
      },
      setTurn(index, phase) {
        state.turn = index;
        state.phase = phase;
        state.over = false;
        state.isFirstMove = false;
        N.refreshPlans();
        N.render();
      },
      forceOpen(index) {
        const plan = E.findOpening(state.players[index].hand, state.okey);
        if (plan) N.openWith(index, plan);
        return plan;
      },
      addToMeld(index, tileId) {
        const tile = state.players[HUMAN].hand.find((t) => t.id === tileId);
        const meld = state.melds[index];
        if (!tile || !meld) return null;
        const res = E.applyAddToMeld(meld, tile, state.okey);
        if (res.ok) {
          state.players[HUMAN].hand = state.players[HUMAN].hand.filter((t) => t.id !== tileId);
        }
        N.render();
        return res;
      },
    };
  }

  // Istaka slotlarını bir kez oluştur
  (function buildRack() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < RACK_SIZE; i += 1) {
      const slot = document.createElement('div');
      slot.className = 'rack-slot';
      slot.dataset.index = String(i);
      frag.appendChild(slot);
    }
    dom.rack.replaceChildren(frag);
  })();

  // Masa ızgaralarını bir kez oluştur (3b)
  N.buildMeldGrids();
  N.fitMeldGrid();
  /* v0.6.5: adres barı gizlenince mobil tarayıcı resize fırlatır.
     Her resize'da ızgara yeniden ölçekleniyordu (1,2 ms reflow + tüm
     yuvaların yeniden layout'u). 150 ms debounce + yalnız yükseklik
     değiştiyse çalış. */
  let fitTimer = 0;
  let lastFitW = 0;
  let lastFitH = 0;
  function scheduleFit() {
    window.clearTimeout(fitTimer);
    fitTimer = window.setTimeout(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === lastFitW && h === lastFitH) return;
      lastFitW = w;
      lastFitH = h;
      N.fitMeldGrid();
    }, 150);
  }
  lastFitW = window.innerWidth;
  lastFitH = window.innerHeight;
  window.addEventListener('resize', scheduleFit);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(() => { lastFitW = 0; lastFitH = 0; scheduleFit(); }, 120);
  });

  // Çift alanına çift işleme: boş çift satırına dokununca
  dom.pairsGrid?.addEventListener('click', (ev) => {
    const row = ev.target.closest('.meld-row');
    if (row && row.dataset.meld !== undefined) return; // dolu satır kendi işleyicisini çalıştırır
    if (state.meldTargets.includes(-1)) N.onMeldClick(-1);
  });

  // 4b: normal açılışta ana menü; ?debug=1'de otomatik el
  N.boot();
})();
