/* ==========================================================
   101 Okey — Patch 2 — Oyun akışı ve arayüz
   Sıra sistemi, çekme/atma, yapay zekâ, el bitirme ve puanlar.
   ========================================================== */
(() => {
  'use strict';

  const E = window.OkeyEngine;
  const HUMAN = 0;
  const AI_DRAW_DELAY = 850;
  const AI_PLAY_DELAY = 650;
  const TURN_DELAY = 380;

  const $ = (id) => document.getElementById(id);
  const dom = {
    hand: $('hand'),
    stacks: { top: $('handTop'), left: $('handLeft'), right: $('handRight') },
    counts: { top: $('countTop'), left: $('countLeft'), right: $('countRight'), you: $('countYou') },
    seats: {
      you: document.querySelector('.you'),
      top: document.querySelector('.seat-top'),
      left: document.querySelector('.seat-left'),
      right: document.querySelector('.seat-right'),
    },
    drawPile: $('drawPile'),
    deckBadge: $('deckBadge'),
    discardPile: $('discardPile'),
    gostergeSlot: $('gostergeSlot'),
    okeyTile: $('okeyTile'),
    okeyText: $('okeyText'),
    status: $('status'),
    scoreChip: $('scoreChip'),
    discardBtn: $('discardBtn'),
    finishBtn: $('finishBtn'),
    restartBtn: $('restartBtn'),
    rulesBtn: $('rulesBtn'),
    resultModal: $('resultModal'),
    resultKicker: $('resultKicker'),
    resultTitle: $('resultTitle'),
    resultMelds: $('resultMelds'),
    scoreList: $('scoreList'),
    newRoundBtn: $('newRoundBtn'),
    rulesModal: $('rulesModal'),
    closeRulesBtn: $('closeRulesBtn'),
    closeRulesX: $('closeRulesX'),
    toast: $('toast'),
  };

  const state = {
    players: [
      { key: 'you', name: 'Sen', team: 0, ai: false, hand: [], score: 0 },
      { key: 'left', name: 'Elif', team: 1, ai: true, hand: [], score: 0 },
      { key: 'top', name: 'Kerem', team: 0, ai: true, hand: [], score: 0 },
      { key: 'right', name: 'Zeynep', team: 1, ai: true, hand: [], score: 0 },
    ],
    deck: [],
    discard: [],
    gosterge: null,
    okey: null,
    turn: 0,
    phase: 'idle',
    selectedId: null,
    finishPlan: null,
    round: 0,
    dealer: 3,
    over: true,
    result: null,
    animateDeal: false,
  };

  let timers = [];
  let toastTimer = null;

  function schedule(fn, ms) {
    const id = window.setTimeout(() => {
      timers = timers.filter((timer) => timer !== id);
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  }

  // ---------- El kurulumu ----------
  function startRound() {
    clearTimers();
    closeModal(dom.resultModal);
    closeModal(dom.rulesModal);

    const deck = E.shuffle(E.createDeck());
    for (const player of state.players) player.hand = [];
    for (let i = 0; i < E.HAND_SIZE; i += 1) {
      for (const player of state.players) player.hand.push(deck.pop());
    }

    let gosterge = null;
    for (let i = deck.length - 1; i >= 0; i -= 1) {
      if (!deck[i].fake) {
        gosterge = deck.splice(i, 1)[0];
        break;
      }
    }

    state.gosterge = gosterge;
    state.okey = E.okeyFor(gosterge);
    state.deck = deck;
    state.discard = [];
    state.round += 1;
    state.turn = (state.dealer + 1) % state.players.length;
    state.phase = 'draw';
    state.selectedId = null;
    state.finishPlan = null;
    state.over = false;
    state.result = null;
    state.animateDeal = true;

    const me = state.players[HUMAN];
    me.hand = E.sortTiles(me.hand, state.okey);

    render();
    schedule(() => {
      state.animateDeal = false;
      dom.hand.classList.remove('is-dealing');
    }, 720);
    beginTurn();
  }

  function beginTurn() {
    if (state.over) return;
    state.phase = 'draw';
    state.selectedId = null;
    state.finishPlan = null;
    render();
    if (state.players[state.turn].ai) schedule(aiDraw, AI_DRAW_DELAY);
  }

  function drawFromDeck() {
    if (!state.deck.length) {
      if (state.discard.length > 1) {
        const top = state.discard.pop();
        state.deck = E.shuffle(state.discard.splice(0));
        state.discard = [top];
        toast('Deste bitti; atılan taşlar yeniden karıştırıldı.');
      } else {
        return null;
      }
    }
    return state.deck.pop();
  }

  // ---------- Yapay zekâ ----------
  function aiDraw() {
    if (state.over) return;
    const player = state.players[state.turn];
    const tile = drawFromDeck();
    if (!tile) {
      endDryRound();
      return;
    }
    player.hand.push(tile);
    state.phase = 'discard';
    render();
    schedule(aiPlay, AI_PLAY_DELAY);
  }

  function aiPlay() {
    if (state.over) return;
    const player = state.players[state.turn];
    const plan = E.findFinishPlan(player.hand, state.okey);
    if (plan) {
      finishRound(state.turn, plan);
      return;
    }
    const tile = E.aiChooseDiscard(player.hand, state.okey);
    discardTile(state.turn, tile);
  }

  // ---------- Oyuncu hamleleri ----------
  function humanDraw(source) {
    if (state.over || state.turn !== HUMAN || state.phase !== 'draw') return;
    let tile = null;
    if (source === 'deck') {
      tile = drawFromDeck();
      if (!tile) {
        endDryRound();
        return;
      }
    } else {
      if (!state.discard.length) {
        toast('Atılan taş yok.');
        return;
      }
      tile = state.discard.pop();
    }

    const me = state.players[HUMAN];
    me.hand.push(tile);
    me.hand = E.sortTiles(me.hand, state.okey);
    state.phase = 'discard';
    state.finishPlan = E.findFinishPlan(me.hand, state.okey);
    render();
  }

  function onTileClick(tile) {
    if (state.over || state.turn !== HUMAN || state.phase !== 'discard') return;
    if (E.isRealOkey(tile, state.okey)) {
      toast('Okey yere atılamaz.');
      return;
    }
    state.selectedId = state.selectedId === tile.id ? null : tile.id;
    render();
  }

  function humanDiscard() {
    if (state.over || state.turn !== HUMAN || state.phase !== 'discard' || !state.selectedId) return;
    const me = state.players[HUMAN];
    const tile = me.hand.find((t) => t.id === state.selectedId);
    if (!tile) return;
    if (E.isRealOkey(tile, state.okey)) {
      toast('Okey yere atılamaz.');
      return;
    }
    discardTile(HUMAN, tile);
  }

  function humanFinish() {
    if (state.over || state.turn !== HUMAN || state.phase !== 'discard' || !state.finishPlan) return;
    finishRound(HUMAN, state.finishPlan);
  }

  function discardTile(index, tile) {
    if (state.over || !tile) return;
    const player = state.players[index];
    const pos = player.hand.findIndex((t) => t.id === tile.id);
    if (pos < 0) return;
    player.hand.splice(pos, 1);
    state.discard.push(tile);
    state.selectedId = null;
    state.finishPlan = null;
    state.phase = 'draw';
    render();
    schedule(() => {
      if (state.over) return;
      state.turn = (state.turn + 1) % state.players.length;
      beginTurn();
    }, TURN_DELAY);
  }

  // ---------- El sonu ----------
  function finishRound(winnerIndex, plan) {
    if (state.over) return;
    clearTimers();
    state.over = true;
    state.phase = 'over';
    state.selectedId = null;

    const winner = state.players[winnerIndex];
    if (plan && plan.discard) {
      const pos = winner.hand.findIndex((t) => t.id === plan.discard.id);
      if (pos >= 0) winner.hand.splice(pos, 1);
      state.discard.push(plan.discard);
    }
    winner.hand = [];

    const deltas = E.scoreRound({ players: state.players, winnerIndex, okey: state.okey });
    state.players.forEach((player, index) => {
      player.score += deltas[index].delta;
    });

    state.result = {
      winnerIndex,
      deltas,
      melds: plan ? plan.melds : [],
      discard: plan ? plan.discard : null,
    };
    render();
    showResult();
  }

  function endDryRound() {
    if (state.over) return;
    clearTimers();
    state.over = true;
    state.phase = 'over';
    state.result = {
      winnerIndex: -1,
      deltas: state.players.map(() => ({ delta: 0, reason: 'Deste bitti' })),
      melds: [],
      discard: null,
    };
    render();
    showResult();
  }

  // ---------- Taş görselleri ----------
  function createTileEl(tile, options = {}) {
    const { small = false, interactive = false } = options;
    const el = document.createElement('div');
    const wild = E.isWild(tile, state.okey);
    const realOkey = E.isRealOkey(tile, state.okey);
    el.className = [
      'tile',
      `tile-${tile.fake ? 'joker' : tile.color}`,
      wild ? 'is-wild' : '',
      small ? 'tile-sm' : '',
      interactive ? 'is-tappable' : '',
    ]
      .filter(Boolean)
      .join(' ');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', E.tileName(tile, state.okey));

    const num = document.createElement('span');
    num.className = 'tile-num';
    num.textContent = tile.fake ? '★' : String(tile.num);
    el.appendChild(num);

    if (realOkey) {
      const badge = document.createElement('span');
      badge.className = 'tile-badge';
      badge.textContent = 'O';
      el.appendChild(badge);
    }
    return el;
  }

  function createBackTile() {
    const el = document.createElement('span');
    el.className = 'tile tile-back';
    el.setAttribute('aria-hidden', 'true');
    return el;
  }

  function createWildEl() {
    const el = document.createElement('div');
    el.className = 'tile tile-wild tile-sm';
    const num = document.createElement('span');
    num.className = 'tile-num';
    num.textContent = 'O';
    el.appendChild(num);
    return el;
  }

  // ---------- Çizim ----------
  function render() {
    renderHand();
    renderOpponents();
    renderPiles();
    renderGosterge();
    renderScores();
    renderTurn();
    updateActions();
    renderStatus();
  }

  function renderHand() {
    const me = state.players[HUMAN];
    const fragment = document.createDocumentFragment();
    me.hand.forEach((tile, index) => {
      const el = createTileEl(tile, { interactive: true });
      el.style.setProperty('--i', String(index));
      if (tile.id === state.selectedId) el.classList.add('is-selected');
      el.addEventListener('click', () => onTileClick(tile));
      fragment.appendChild(el);
    });
    dom.hand.replaceChildren(fragment);
    dom.hand.classList.toggle('is-dealing', state.animateDeal);
    dom.hand.classList.toggle('is-active', !state.over && state.turn === HUMAN && state.phase === 'discard');
    dom.counts.you.textContent = `${me.hand.length} taş`;
  }

  function renderOpponents() {
    for (const key of ['top', 'left', 'right']) {
      const index = state.players.findIndex((player) => player.key === key);
      const player = state.players[index];
      const visible = key === 'top' ? player.hand.length : Math.min(player.hand.length, 8);
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < visible; i += 1) fragment.appendChild(createBackTile());
      dom.stacks[key].replaceChildren(fragment);
      dom.counts[key].textContent = String(player.hand.length);
    }
  }

  function renderPiles() {
    dom.deckBadge.textContent = String(state.deck.length);
    dom.drawPile.classList.toggle('is-empty', state.deck.length === 0);
    dom.drawPile.setAttribute('aria-label', `Desteden taş çek (${state.deck.length} taş)`);

    const top = state.discard[state.discard.length - 1];
    if (top) {
      dom.discardPile.replaceChildren(createTileEl(top));
      dom.discardPile.setAttribute('aria-label', `Atılan en üst taş: ${E.tileName(top, state.okey)}`);
    } else {
      const empty = document.createElement('span');
      empty.className = 'slot-empty';
      empty.textContent = 'boş';
      dom.discardPile.replaceChildren(empty);
      dom.discardPile.setAttribute('aria-label', 'Atılan taş yok');
    }

    const canDraw = !state.over && state.turn === HUMAN && state.phase === 'draw';
    dom.drawPile.classList.toggle('is-target', canDraw);
    dom.drawPile.setAttribute('aria-disabled', String(!canDraw));
    dom.discardPile.classList.toggle('is-target', canDraw && state.discard.length > 0);
    dom.discardPile.setAttribute('aria-disabled', String(!(canDraw && state.discard.length > 0)));
  }

  function renderGosterge() {
    if (state.gosterge) {
      dom.gostergeSlot.replaceChildren(createTileEl(state.gosterge));
      dom.gostergeSlot.setAttribute(
        'aria-label',
        `Gösterge: ${E.tileName(state.gosterge, state.okey)}`,
      );
    } else {
      dom.gostergeSlot.replaceChildren();
    }

    if (state.okey) {
      dom.okeyText.textContent = `${E.COLOR_NAMES[state.okey.color]} ${state.okey.num}`;
      dom.okeyTile.replaceChildren(createWildEl());
    } else {
      dom.okeyText.textContent = '—';
      dom.okeyTile.replaceChildren();
    }
  }

  function renderScores() {
    dom.scoreChip.textContent = `${state.players[HUMAN].score} puan`;
  }

  function renderTurn() {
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
    }
  }

  function updateActions() {
    const myDiscard = !state.over && state.turn === HUMAN && state.phase === 'discard';
    dom.discardBtn.disabled = !(myDiscard && state.selectedId);
    dom.finishBtn.disabled = !(myDiscard && state.finishPlan);
    dom.finishBtn.classList.toggle('is-ready', !!(myDiscard && state.finishPlan));
  }

  function renderStatus() {
    if (state.over) {
      const result = state.result;
      if (result && result.winnerIndex >= 0) {
        dom.status.textContent =
          result.winnerIndex === HUMAN
            ? 'Eli bitirdin! "Yeni El" ile devam et.'
            : `${state.players[result.winnerIndex].name} eli bitirdi. "Yeni El" ile devam et.`;
      } else {
        dom.status.textContent = 'El bitti. "Yeni El" ile devam et.';
      }
      return;
    }
    const player = state.players[state.turn];
    if (player.ai) {
      dom.status.textContent =
        state.phase === 'draw' ? `${player.name} taş çekiyor…` : `${player.name} düşünüyor…`;
      return;
    }
    if (state.phase === 'draw') {
      dom.status.textContent = 'Sıra sende: desteden çek ya da atılan en üst taşı al.';
    } else if (state.selectedId) {
      dom.status.textContent = 'Seçili taşı atmak için "Taş At"a bas.';
    } else if (state.finishPlan) {
      dom.status.textContent = 'Elini bitirebilirsin! "Bitir"e bas ya da bir taş seçip at.';
    } else {
      dom.status.textContent = 'Bir taş seç, sonra "Taş At"a bas.';
    }
  }

  // ---------- Bildirim ve pencereler ----------
  function toast(message) {
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    dom.toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove('is-visible');
      window.setTimeout(() => {
        dom.toast.hidden = true;
      }, 220);
    }, 1700);
  }

  function openModal(modal) {
    modal.hidden = false;
  }

  function closeModal(modal) {
    modal.hidden = true;
  }

  // ---------- Sonuç ekranı ----------
  function createMeldRow(meld) {
    const row = document.createElement('div');
    row.className = 'meld-row';

    const label = document.createElement('span');
    label.className = 'meld-label';
    label.textContent = meld.kind === 'set' ? 'Per' : 'Grup';
    row.appendChild(label);

    const tiles = document.createElement('div');
    tiles.className = 'meld-tiles';
    for (const slot of meld.slots) {
      tiles.appendChild(slot.tile ? createTileEl(slot.tile, { small: true }) : createWildEl());
    }
    row.appendChild(tiles);
    return row;
  }

  function showResult() {
    const result = state.result;
    if (!result) return;
    const winner = result.winnerIndex >= 0 ? state.players[result.winnerIndex] : null;

    dom.resultKicker.textContent = winner ? 'El bitti' : 'Berabere';
    if (!winner) {
      dom.resultTitle.textContent = 'Deste bitti';
    } else if (result.winnerIndex === HUMAN) {
      dom.resultTitle.textContent = 'Eli bitirdin!';
    } else {
      dom.resultTitle.textContent = `${winner.name} eli bitirdi`;
    }

    dom.resultMelds.replaceChildren();
    if (result.melds.length) {
      const label = document.createElement('p');
      label.className = 'result-label';
      label.textContent = 'Perler ve gruplar';
      dom.resultMelds.appendChild(label);

      const rows = document.createElement('div');
      rows.className = 'meld-rows';
      for (const meld of result.melds) rows.appendChild(createMeldRow(meld));
      dom.resultMelds.appendChild(rows);
    }

    if (result.discard) {
      const label = document.createElement('p');
      label.className = 'result-discard';
      label.textContent = 'Son atılan taş';
      dom.resultMelds.appendChild(label);
      const wrap = document.createElement('div');
      wrap.className = 'result-discard-tile';
      wrap.appendChild(createTileEl(result.discard));
      dom.resultMelds.appendChild(wrap);
    }

    const rows = document.createDocumentFragment();
    const winnerTeam = result.winnerIndex >= 0 ? E.TEAMS[result.winnerIndex] : null;
    state.players.forEach((player, index) => {
      const delta = result.deltas[index];
      const isWinnerTeam = winnerTeam !== null && E.TEAMS[index] === winnerTeam;
      const row = document.createElement('div');
      row.className = `score-row${isWinnerTeam ? ' is-winner' : ''}`;

      const name = document.createElement('span');
      name.className = 'score-name';
      name.textContent = player.name;

      const deltaEl = document.createElement('span');
      deltaEl.className = `score-delta ${delta.delta >= 0 ? 'is-plus' : 'is-minus'}`;
      deltaEl.textContent = `${delta.delta >= 0 ? '+' : ''}${delta.delta}`;

      const total = document.createElement('span');
      total.className = 'score-total';
      total.textContent = `${player.score}`;

      row.append(name, deltaEl, total);
      rows.appendChild(row);
    });
    dom.scoreList.replaceChildren(rows);
    openModal(dom.resultModal);
    dom.newRoundBtn.focus({ preventScroll: true });
  }

  // ---------- Olaylar ----------
  dom.drawPile.addEventListener('click', () => humanDraw('deck'));
  dom.discardPile.addEventListener('click', () => humanDraw('discard'));
  dom.discardBtn.addEventListener('click', humanDiscard);
  dom.finishBtn.addEventListener('click', humanFinish);

  dom.newRoundBtn.addEventListener('click', () => {
    state.dealer = (state.dealer + 1) % state.players.length;
    startRound();
  });

  dom.restartBtn.addEventListener('click', () => {
    if (!state.over && !window.confirm('El yeniden dağıtılsın mı? Puanlar korunur.')) return;
    state.dealer = (state.dealer + 1) % state.players.length;
    startRound();
  });

  dom.rulesBtn.addEventListener('click', () => openModal(dom.rulesModal));
  dom.closeRulesBtn.addEventListener('click', () => closeModal(dom.rulesModal));
  dom.closeRulesX.addEventListener('click', () => closeModal(dom.rulesModal));
  dom.rulesModal.addEventListener('click', (event) => {
    if (event.target === dom.rulesModal) closeModal(dom.rulesModal);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !dom.rulesModal.hidden) closeModal(dom.rulesModal);
  });

  // Test ve geliştirme kancası: yalnızca ?debug=1 ile açılır.
  if (new URLSearchParams(window.location.search).has('debug')) {
    window.__okeyDebug = {
      state,
      engine: E,
      render,
      startRound,
      beginTurn,
      clearTimers,
      computePlan(index) {
        return E.findFinishPlan(state.players[index].hand, state.okey);
      },
      setHand(index, tiles) {
        state.players[index].hand = tiles.slice();
        if (index === HUMAN) state.players[HUMAN].hand = E.sortTiles(tiles.slice(), state.okey);
        render();
      },
      setTurn(index, phase) {
        state.turn = index;
        state.phase = phase;
        state.finishPlan = phase === 'discard' ? E.findFinishPlan(state.players[index].hand, state.okey) : null;
        render();
      },
      refreshPlan() {
        state.finishPlan = E.findFinishPlan(state.players[HUMAN].hand, state.okey);
        render();
      },
    };
  }

  // İlk el
  startRound();
})();
