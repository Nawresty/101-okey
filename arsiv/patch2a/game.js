/* ==========================================================
   101 Okey — Patch 2a — Oyun akışı ve arayüz
   22 taşlı dağıtım, 101 açma, taş işleme, okey takası,
   çift/seri dizme ve ceza puanlaması.
   ========================================================== */
(() => {
  'use strict';

  const E = window.OkeyEngine;
  const HUMAN = 0;
  let AI_DRAW_DELAY = 800;
  let AI_PLAY_DELAY = 600;
  let TURN_DELAY = 340;

  const $ = (id) => document.getElementById(id);
  const dom = {
    hand: $('hand'),
    stacks: { top: $('handTop'), left: $('handLeft'), right: $('handRight') },
    counts: { top: $('countTop'), left: $('countLeft'), right: $('countRight'), you: $('countYou') },
    openChips: { top: $('openTop'), left: $('openLeft'), right: $('openRight'), you: $('openYou') },
    seats: {
      you: document.querySelector('.you'),
      top: document.querySelector('.seat-top'),
      left: document.querySelector('.seat-left'),
      right: document.querySelector('.seat-right'),
    },
    meldsScroll: $('meldsScroll'),
    meldsEmpty: $('meldsEmpty'),
    drawPile: $('drawPile'),
    deckBadge: $('deckBadge'),
    discardPile: $('discardPile'),
    gostergeSlot: $('gostergeSlot'),
    okeyTile: $('okeyTile'),
    okeyText: $('okeyText'),
    status: $('status'),
    scoreChip: $('scoreChip'),
    discardBtn: $('discardBtn'),
    openBtn: $('openBtn'),
    finishBtn: $('finishBtn'),
    sortPairsBtn: $('sortPairsBtn'),
    sortRunsBtn: $('sortRunsBtn'),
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
      { key: 'you', name: 'Sen', team: 0, ai: false, hand: [], score: 0, opened: false, openingTotal: 0 },
      { key: 'left', name: 'Elif', team: 1, ai: true, hand: [], score: 0, opened: false, openingTotal: 0 },
      { key: 'top', name: 'Kerem', team: 0, ai: true, hand: [], score: 0, opened: false, openingTotal: 0 },
      { key: 'right', name: 'Zeynep', team: 1, ai: true, hand: [], score: 0, opened: false, openingTotal: 0 },
    ],
    deck: [],
    discard: [],
    melds: [],
    gosterge: null,
    okey: null,
    turn: 0,
    starter: 0,
    phase: 'idle',
    selectedId: null,
    meldTargets: [],
    openingPlan: null,
    finishPlan: null,
    layoutMode: null,
    isFirstMove: false,
    round: 0,
    dealer: 1,
    over: true,
    result: null,
    animateDeal: false,
  };

  let timers = [];
  let toastTimer = null;
  let meldSeq = 0;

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

  // Sıra saat yönünün tersine: Sen → Zeynep → Kerem → Elif
  function nextIndex(index) {
    return (index + 3) % state.players.length;
  }

  function nobodyOpened() {
    return state.players.every((player) => !player.opened);
  }

  function myPlayer() {
    return state.players[HUMAN];
  }

  function canAct() {
    return !state.over && state.turn === HUMAN && state.phase === 'discard';
  }

  function refreshPlans() {
    const me = myPlayer();
    const active = canAct();
    state.openingPlan = active && !me.opened ? E.findOpening(me.hand, state.okey) : null;
    state.finishPlan = active ? E.findFinishPlan(me.hand, state.okey) : null;
  }

  // ---------- El kurulumu ----------
  function startRound() {
    clearTimers();
    closeModal(dom.resultModal);
    closeModal(dom.rulesModal);

    const deck = E.shuffle(E.createDeck());
    const starter = nextIndex(state.dealer);
    state.starter = starter;

    for (const player of state.players) {
      player.hand = [];
      player.opened = false;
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
    state.discard = [];
    state.melds = [];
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
    state.animateDeal = true;

    const me = myPlayer();
    me.hand = E.sortTiles(me.hand, state.okey);

    refreshPlans();
    render();
    schedule(() => {
      state.animateDeal = false;
      dom.hand.classList.remove('is-dealing');
    }, 720);
    beginTurn();
  }

  function beginTurn() {
    if (state.over) return;
    const player = state.players[state.turn];
    state.selectedId = null;
    state.meldTargets = [];

    // 22 taşlı oyuncu ilk turunda çekmeden atar.
    if (state.isFirstMove && state.turn === state.starter) {
      state.phase = 'discard';
      refreshPlans();
      render();
      if (player.ai) schedule(aiFirstDiscard, AI_DRAW_DELAY);
      return;
    }

    state.phase = 'draw';
    state.openingPlan = null;
    state.finishPlan = null;
    render();
    if (player.ai) schedule(aiDraw, AI_DRAW_DELAY);
  }

  function drawFromDeck() {
    if (!state.deck.length) return null;
    return state.deck.pop();
  }

  // ---------- Açma ----------
  function openWith(index, plan) {
    const player = state.players[index];
    if (!player || !plan || !plan.melds.length) return;
    const used = new Set();
    for (const meld of plan.melds) {
      for (const slot of meld.slots) if (slot.tile) used.add(slot.tile.id);
    }
    player.hand = player.hand.filter((tile) => !used.has(tile.id));
    for (const meld of plan.melds) {
      state.melds.push({
        id: (meldSeq += 1),
        owner: index,
        kind: meld.kind,
        color: meld.color,
        num: meld.num,
        start: meld.start,
        end: meld.end,
        slots: meld.slots,
      });
    }
    player.opened = true;
    player.openingTotal = plan.value;
    if (index === HUMAN) {
      state.openingPlan = null;
      state.selectedId = null;
      state.meldTargets = [];
      toast(`101 açıldı · ${plan.value} puan`);
      refreshPlans();
    }
    render();
  }

  function humanOpen() {
    if (!canAct()) return;
    const me = myPlayer();
    if (me.opened || !state.openingPlan) return;
    openWith(HUMAN, state.openingPlan);
  }

  // ---------- Yapay zekâ ----------
  function aiFirstDiscard() {
    if (state.over) return;
    const player = state.players[state.turn];
    const plan = E.findFinishPlan(player.hand, state.okey);
    if (plan && nobodyOpened()) {
      finishRound(state.turn, plan);
      return;
    }
    discardTile(state.turn, E.aiChooseDiscard(player.hand, state.okey));
  }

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

    // Elden bitme: kimse açmadıysa tüm eli tek seferde indirebilir.
    let plan = E.findFinishPlan(player.hand, state.okey);
    if (plan && nobodyOpened()) {
      finishRound(state.turn, plan);
      return;
    }

    if (!player.opened) {
      const opening = E.findOpening(player.hand, state.okey);
      if (opening) openWith(state.turn, opening);
    }

    plan = E.findFinishPlan(player.hand, state.okey);
    if (plan && player.opened) {
      finishRound(state.turn, plan);
      return;
    }

    discardTile(state.turn, E.aiChooseDiscard(player.hand, state.okey));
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

    const me = myPlayer();
    me.hand.push(tile);
    me.hand = E.sortTiles(me.hand, state.okey);
    state.phase = 'discard';
    state.isFirstMove = false;
    refreshPlans();
    render();
  }

  function updateMeldTargets() {
    state.meldTargets = [];
    const me = myPlayer();
    const tile = me.hand.find((t) => t.id === state.selectedId);
    if (!tile || !me.opened) return;
    state.melds.forEach((meld, index) => {
      if (E.canAddToMeld(meld, tile, state.okey)) state.meldTargets.push(index);
    });
  }

  function onTileClick(tile) {
    if (!canAct()) return;
    state.selectedId = state.selectedId === tile.id ? null : tile.id;
    updateMeldTargets();
    render();
  }

  function onMeldClick(index) {
    if (!canAct()) return;
    if (!state.meldTargets.includes(index)) return;
    const me = myPlayer();
    const tile = me.hand.find((t) => t.id === state.selectedId);
    const meld = state.melds[index];
    if (!tile || !meld) return;

    const result = E.applyAddToMeld(meld, tile, state.okey);
    if (!result.ok) return;
    me.hand = me.hand.filter((t) => t.id !== tile.id);
    if (result.swapped) {
      me.hand.push(result.swapped);
      me.hand = E.sortTiles(me.hand, state.okey);
      toast('Okey eline geçti.');
    }
    state.selectedId = null;
    state.meldTargets = [];
    refreshPlans();
    render();
  }

  function humanDiscard() {
    if (!canAct() || !state.selectedId) return;
    const me = myPlayer();
    const tile = me.hand.find((t) => t.id === state.selectedId);
    if (!tile) return;
    if (E.isRealOkey(tile, state.okey)) {
      toast('Okey yere atılamaz.');
      return;
    }
    discardTile(HUMAN, tile);
  }

  function humanFinish() {
    if (!canAct() || !state.finishPlan) return;
    const me = myPlayer();
    if (!me.opened && !nobodyOpened()) {
      toast('Önce elini açmalısın.');
      return;
    }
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
    state.meldTargets = [];
    state.openingPlan = null;
    state.finishPlan = null;
    state.isFirstMove = false;
    state.phase = 'draw';
    render();
    schedule(() => {
      if (state.over) return;
      state.turn = nextIndex(state.turn);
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
    const mode = winner.opened ? 'normal' : 'elden';

    if (plan && plan.discard) {
      const pos = winner.hand.findIndex((t) => t.id === plan.discard.id);
      if (pos >= 0) winner.hand.splice(pos, 1);
      state.discard.push(plan.discard);
    }
    if (plan && plan.melds) {
      for (const meld of plan.melds) {
        state.melds.push({
          id: (meldSeq += 1),
          owner: winnerIndex,
          kind: meld.kind,
          color: meld.color,
          num: meld.num,
          start: meld.start,
          end: meld.end,
          slots: meld.slots,
        });
      }
    }
    winner.hand = [];

    const deltas = E.scoreRound({ players: state.players, winnerIndex, okey: state.okey, mode });
    state.players.forEach((player, index) => {
      player.score += deltas[index].delta;
    });

    state.result = {
      winnerIndex,
      deltas,
      mode,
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
    state.selectedId = null;
    state.meldTargets = [];
    const deltas = E.scoreRound({
      players: state.players,
      winnerIndex: -1,
      okey: state.okey,
      mode: 'dry',
    });
    state.players.forEach((player, index) => {
      player.score += deltas[index].delta;
    });
    state.result = {
      winnerIndex: -1,
      deltas,
      mode: 'dry',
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
    renderMelds();
    renderPiles();
    renderGosterge();
    renderScores();
    renderTurn();
    updateActions();
    renderStatus();
  }

  function makeHandTile(tile, index) {
    const el = createTileEl(tile, { interactive: true });
    el.style.setProperty('--i', String(index));
    if (tile.id === state.selectedId) el.classList.add('is-selected');
    el.addEventListener('click', () => onTileClick(tile));
    return el;
  }

  function renderHand() {
    const me = myPlayer();
    const fragment = document.createDocumentFragment();
    let index = 0;

    if (state.layoutMode && me.hand.length > 2) {
      const groups = E.arrangeHand(me.hand, state.okey, state.layoutMode);
      for (const group of groups) {
        if (group.kind === 'loose') {
          for (const tile of group.tiles) fragment.appendChild(makeHandTile(tile, index++));
        } else {
          const wrap = document.createElement('div');
          wrap.className = `hand-group hand-group-${group.kind}`;
          wrap.dataset.kind = group.kind;
          for (const tile of group.tiles) wrap.appendChild(makeHandTile(tile, index++));
          fragment.appendChild(wrap);
        }
      }
    } else {
      for (const tile of me.hand) fragment.appendChild(makeHandTile(tile, index++));
    }

    dom.hand.replaceChildren(fragment);
    dom.hand.classList.toggle('is-dealing', state.animateDeal);
    dom.hand.classList.toggle('is-grouped', !!state.layoutMode);
    dom.hand.classList.toggle('is-active', canAct());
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

  // Masadaki perler: her per ayrı bir küme, aralarında boşluk.
  function renderMelds() {
    const scroll = dom.meldsScroll;
    scroll.replaceChildren();
    if (!state.melds.length) {
      const empty = document.createElement('span');
      empty.className = 'melds-empty';
      empty.textContent = 'Masa boş — henüz per açılmadı';
      scroll.appendChild(empty);
      return;
    }

    state.melds.forEach((meld, index) => {
      const cluster = document.createElement('button');
      cluster.type = 'button';
      cluster.className = 'meld-cluster';
      cluster.dataset.owner = state.players[meld.owner].key;
      if (state.meldTargets.includes(index)) cluster.classList.add('is-target');

      const owner = document.createElement('span');
      owner.className = 'meld-owner';
      owner.textContent = state.players[meld.owner].name.charAt(0);
      owner.title = `${state.players[meld.owner].name} · ${
        meld.kind === 'set' ? 'Per' : meld.kind === 'run' ? 'Grup' : 'Çift'
      }`;
      cluster.appendChild(owner);

      const tiles = document.createElement('span');
      tiles.className = 'meld-tiles';
      for (const slot of meld.slots) {
        tiles.appendChild(slot.tile ? createTileEl(slot.tile, { small: true }) : createWildEl());
      }
      cluster.appendChild(tiles);
      cluster.addEventListener('click', () => onMeldClick(index));
      scroll.appendChild(cluster);
    });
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
      const chip = dom.openChips[key];
      if (chip) chip.hidden = !state.players[index].opened;
    }
  }

  function updateActions() {
    const myDiscard = canAct();
    const me = myPlayer();
    const selected = me.hand.find((t) => t.id === state.selectedId) || null;
    const discardable = !!selected && !E.isRealOkey(selected, state.okey);
    const canOpen = myDiscard && !me.opened && !!state.openingPlan;
    const canFinish = myDiscard && !!state.finishPlan && (me.opened || nobodyOpened());

    dom.discardBtn.disabled = !(myDiscard && discardable);
    dom.openBtn.disabled = !canOpen;
    dom.openBtn.textContent = me.opened ? 'Açık' : 'Aç';
    dom.openBtn.classList.toggle('is-ready', canOpen);
    dom.finishBtn.disabled = !canFinish;
    dom.finishBtn.classList.toggle('is-ready', canFinish);
    dom.sortPairsBtn.disabled = state.over;
    dom.sortRunsBtn.disabled = state.over;
    dom.sortPairsBtn.classList.toggle('is-active', state.layoutMode === 'pairs');
    dom.sortRunsBtn.classList.toggle('is-active', state.layoutMode === 'runs');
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

    const me = myPlayer();
    if (state.phase === 'draw') {
      dom.status.textContent = 'Sıra sende: desteden çek ya da atılan en üst taşı al.';
      return;
    }
    if (state.isFirstMove) {
      dom.status.textContent = 'İlk atış sende: bir taş seç ve "Taş At".';
      return;
    }
    if (state.selectedId) {
      if (state.meldTargets.length) {
        dom.status.textContent = 'İşlemek için yanan pere dokun ya da "Taş At".';
      } else {
        dom.status.textContent = 'Seçili taşı atmak için "Taş At"a bas.';
      }
      return;
    }
    if (!me.opened && state.openingPlan) {
      dom.status.textContent = `101 açabilirsin (${state.openingPlan.value} puan): "Aç"a bas.`;
      return;
    }
    if (state.finishPlan && (me.opened || nobodyOpened())) {
      dom.status.textContent = 'Elini bitirebilirsin! "Bitir"e bas ya da devam et.';
      return;
    }
    if (!me.opened) {
      dom.status.textContent = 'Bir taş seç ve at. Açmak için 101 puan topla.';
      return;
    }
    dom.status.textContent = 'Bir taş seç, sonra "Taş At"a bas.';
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

    dom.resultKicker.textContent = winner ? 'El bitti' : 'El kapandı';
    if (!winner) {
      dom.resultTitle.textContent = 'Deste bitti';
    } else if (result.winnerIndex === HUMAN) {
      dom.resultTitle.textContent = result.mode === 'elden' ? 'Elden bitirdin!' : 'Eli bitirdin!';
    } else {
      dom.resultTitle.textContent =
        result.mode === 'elden' ? `${winner.name} elden bitirdi` : `${winner.name} eli bitirdi`;
    }

    dom.resultMelds.replaceChildren();
    if (result.melds.length) {
      const label = document.createElement('p');
      label.className = 'result-label';
      label.textContent = 'Açılan perler';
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
      const good = delta.delta < 0;
      const neutral = delta.delta === 0;
      deltaEl.className = `score-delta ${neutral ? 'is-neutral' : good ? 'is-good' : 'is-bad'}`;
      deltaEl.textContent = `${delta.delta > 0 ? '+' : ''}${delta.delta}`;
      deltaEl.title = delta.reason || '';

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
  dom.openBtn.addEventListener('click', humanOpen);
  dom.finishBtn.addEventListener('click', humanFinish);

  dom.sortPairsBtn.addEventListener('click', () => {
    state.layoutMode = state.layoutMode === 'pairs' ? null : 'pairs';
    render();
  });

  dom.sortRunsBtn.addEventListener('click', () => {
    state.layoutMode = state.layoutMode === 'runs' ? null : 'runs';
    render();
  });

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
      refreshPlans,
      openWith,
      humanOpen,
      setDelays(draw, play, turn) {
        AI_DRAW_DELAY = draw;
        AI_PLAY_DELAY = play;
        TURN_DELAY = turn;
      },
      computePlan(index) {
        return E.findFinishPlan(state.players[index].hand, state.okey);
      },
      computeOpening(index) {
        return E.findOpening(state.players[index].hand, state.okey);
      },
      setHand(index, tiles) {
        state.players[index].hand = tiles.slice();
        if (index === HUMAN) state.players[HUMAN].hand = E.sortTiles(tiles.slice(), state.okey);
        state.selectedId = null;
        state.meldTargets = [];
        refreshPlans();
        render();
      },
      setMelds(melds) {
        state.melds = melds;
        render();
      },
      setTurn(index, phase) {
        state.turn = index;
        state.phase = phase;
        state.over = false;
        state.isFirstMove = false;
        refreshPlans();
        render();
      },
      forceOpen(index) {
        const plan = E.findOpening(state.players[index].hand, state.okey);
        if (plan) openWith(index, plan);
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
        render();
        return res;
      },
    };
  }

  // İlk el
  startRound();
})();
