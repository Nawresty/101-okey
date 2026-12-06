/* ==========================================================
   101 Okey — Patch 2a — Oyun akışı ve arayüz
   22 taşlı dağıtım, 101 açma, taş işleme, okey takası,
   çift/seri dizme ve ceza puanlaması.
   ========================================================== */
(() => {
  'use strict';

  const E = window.OkeyEngine;
  const HUMAN = 0;
  const RACK_COLS = 16;
  const RACK_ROWS = 2;
  const RACK_SIZE = RACK_COLS * RACK_ROWS;
  const FAN_TILES = 5; // rakip el yelpazesi (adedi belli etmez)
  let AI_DRAW_DELAY = 800;
  let AI_PLAY_DELAY = 600;
  let TURN_DELAY = 340;

  const $ = (id) => document.getElementById(id);
  const dom = {
    rack: $('rack'),
    fans: { top: $('fanTop'), left: $('fanLeft'), right: $('fanRight') },
    counts: { you: $('countYou') },
    discards: {
      top: $('discardTop'),
      right: $('discardRight'),
      left: $('discardLeft'),
      you: $('discardYou'),
    },
    openChips: { top: $('openTop'), left: $('openLeft'), right: $('openRight'), you: $('openYou') },
    seats: {
      you: document.querySelector('.rack-area'),
      top: document.querySelector('.seat-top'),
      left: document.querySelector('.seat-left'),
      right: document.querySelector('.seat-right'),
    },
    seriesGrid: $('seriesGrid'),
    pairsGrid: $('pairsGrid'),
    drawPile: $('drawPile'),
    deckBadge: $('deckBadge'),
    gostergeSlot: $('gostergeSlot'),
    okeyText: $('okeyText'),
    status: $('status'),
    handChip: $('handChip'),
    scoreChip: $('scoreChip'),
    discardBtn: $('discardBtn'),
    openBtn: $('openBtn'),
    pairOpenBtn: $('pairOpenBtn'),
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
    finishModal: $('finishModal'),
    finishHint: $('finishHint'),
    finishNormalBtn: $('finishNormalBtn'),
    finishOkeyBtn: $('finishOkeyBtn'),
    finishCancelBtn: $('finishCancelBtn'),
    rulesModal: $('rulesModal'),
    closeRulesBtn: $('closeRulesBtn'),
    closeRulesX: $('closeRulesX'),
    toast: $('toast'),
  };

  const state = {
    players: [
      { key: 'you', name: 'Sen', team: 0, ai: false, hand: [], score: 0, opened: false, openedType: null, openingTotal: 0 },
      { key: 'left', name: 'Elif', team: 1, ai: true, hand: [], score: 0, opened: false, openedType: null, openingTotal: 0 },
      { key: 'top', name: 'Kerem', team: 0, ai: true, hand: [], score: 0, opened: false, openedType: null, openingTotal: 0 },
      { key: 'right', name: 'Zeynep', team: 1, ai: true, hand: [], score: 0, opened: false, openedType: null, openingTotal: 0 },
    ],
    deck: [],
    discards: [[], [], [], []],
    melds: [],
    gosterge: null,
    okey: null,
    turn: 0,
    starter: 0,
    phase: 'idle',
    selectedId: null,
    meldTargets: [],
    openingPlan: null,
    pairPlan: null,
    finishPlan: null,
    rackSlots: new Array(RACK_SIZE).fill(null),
    rackLayout: 'runs',
    isFirstMove: false,
    mustOpen: false,
    pairAreaOwner: null,
    match: { length: 5, hand: 1 },
    matchComplete: false,
    pendingFinish: null,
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

  // Bir önceki oyuncu (çöpünden taş alınabilen)
  function prevIndex(index) {
    return (index + 1) % state.players.length;
  }

  function playerKey(index) {
    return state.players[index].key;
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
    state.pairPlan = active && !me.opened ? E.findPairOpening(me.hand, state.okey) : null;
    state.finishPlan = active
      ? E.findFinishPlan(me.hand, state.okey, {
          allowOkey: true,
          openedType: me.openedType || 'normal',
          melds: state.melds,
          playerIndex: HUMAN,
        })
      : null;
  }

  // ---------- Istaka yerleşimi (2 × 16 FİZİKSEL yuva) ----------
  // Kural: aralarında boş yuva olmayan ardışık taşlar = tek küme (per iddiası).
  // Perler arasına 1 fiziksel boş yuva konur. Per olmayan taşlar TEK bitişik blok
  // olarak yerleştirilir; blok geçersiz olsa da yerinde kalır, sadece puan dışı kalır.
  function applyRackLayout(mode) {
    const me = myPlayer();
    state.rackLayout = mode;
    const groups = E.arrangeHand(me.hand, state.okey, mode === 'pairs' ? 'pairs' : 'runs');
    const pers = groups.filter((g) => g.kind !== 'loose' && g.tiles.length >= 2);
    const looseGroup = groups.find((g) => g.kind === 'loose');
    const rest = looseGroup ? looseGroup.tiles.slice() : [];

    // Her per arası boşluk açık mı? (tam sınır durumunda sondan kapatılır)
    const gapMask = new Array(Math.max(0, pers.length - 1)).fill(true);
    let layout = buildRackLayout(pers, rest, gapMask);

    for (let i = gapMask.length - 1; i >= 0 && !layout; i -= 1) {
      if (!gapMask[i]) continue;
      gapMask[i] = false; // sondan bir boşluğu zorunlu olarak sil
      layout = buildRackLayout(pers, rest, gapMask);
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

    // 3) Kalanları imleçten devam ettir (perden 1 boşluk sonra)
    if (row >= RACK_ROWS) return null;
    if (col > 0) col += 1;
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

  // Elle/oyun içi değişikliklerden sonra slotları geçerli tutar.
  function syncRackSlots() {
    const me = myPlayer();
    const ids = new Set(me.hand.map((tile) => tile.id));
    const seen = new Set();
    for (let i = 0; i < RACK_SIZE; i += 1) {
      const id = state.rackSlots[i];
      if (id == null) continue;
      if (!ids.has(id) || seen.has(id)) state.rackSlots[i] = null;
      else seen.add(id);
    }
    // Slotta olmayan taşlar (yeni çekilen vb.) üst satırın ilk boş yuvasına
    for (const tile of me.hand) {
      if (seen.has(tile.id)) continue;
      const empty = state.rackSlots.indexOf(null);
      if (empty < 0) break;
      state.rackSlots[empty] = tile.id;
      seen.add(tile.id);
    }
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
    state.mustOpen = false;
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
    state.animateDeal = true;

    const me = myPlayer();
    me.hand = E.sortTiles(me.hand, state.okey);
    state.rackLayout = 'runs';
    applyRackLayout('runs');

    refreshPlans();
    render();
    schedule(() => {
      state.animateDeal = false;
      dom.rack.classList.remove('is-dealing');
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
  function pushMeld(owner, meld) {
    state.melds.push({
      id: (meldSeq += 1),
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

  function openWith(index, plan, type = 'normal') {
    const player = state.players[index];
    if (!player || !plan) return;

    if (type === 'pairs') {
      if (!plan.pairs || !plan.pairs.length) return;
      const used = new Set();
      for (const pair of plan.pairs) {
        for (const tile of pair.tiles) used.add(tile.id);
      }
      player.hand = player.hand.filter((tile) => !used.has(tile.id));
      for (const pair of plan.pairs) {
        pushMeld(index, {
          kind: 'pair',
          color: pair.color,
          num: pair.num,
          slots: pair.tiles.map((tile) => ({ color: tile.color, num: tile.num, tile, wild: false })),
        });
      }
      player.opened = true;
      player.openedType = 'pairs';
      player.openingTotal = 0;
      if (state.pairAreaOwner === null) state.pairAreaOwner = index;
      if (index === HUMAN) {
        state.pairPlan = null;
        state.openingPlan = null;
        state.mustOpen = false;
        state.selectedId = null;
        state.meldTargets = [];
        toast(`Çift açıldı · ${plan.count} çift`);
        refreshPlans();
      }
      render();
      cancelIfAllPairs();
      return;
    }

    if (!plan.melds || !plan.melds.length) return;
    const used = new Set();
    for (const meld of plan.melds) {
      for (const slot of meld.slots) if (slot.tile) used.add(slot.tile.id);
    }
    player.hand = player.hand.filter((tile) => !used.has(tile.id));
    for (const meld of plan.melds) pushMeld(index, meld);
    player.opened = true;
    player.openedType = 'normal';
    player.openingTotal = plan.value;
    if (index === HUMAN) {
      state.openingPlan = null;
      state.pairPlan = null;
      state.mustOpen = false;
      state.selectedId = null;
      state.meldTargets = [];
      toast(`101 açıldı · ${plan.value} puan`);
      refreshPlans();
    }
    render();
  }

  function cancelIfAllPairs() {
    if (!state.players.every((p) => p.opened && p.openedType === 'pairs')) return;
    clearTimers();
    toast('Dört oyuncu da çift açtı — el iptal edildi.');
    state.over = true;
    state.phase = 'over';
    state.match.hand = Math.max(1, state.match.hand);
    schedule(() => {
      state.dealer = nextIndex(state.dealer);
      startRound();
    }, 1100);
  }

  function humanOpen() {
    if (!canAct()) return;
    const me = myPlayer();
    if (me.opened || !state.openingPlan) return;
    openWith(HUMAN, state.openingPlan, 'normal');
  }

  function humanPairOpen() {
    if (!canAct()) return;
    const me = myPlayer();
    if (me.opened || !state.pairPlan) return;
    openWith(HUMAN, state.pairPlan, 'pairs');
  }

  // ---------- Yapay zekâ ----------
  function aiFinishPlanFor(player, index) {
    return E.findFinishPlan(player.hand, state.okey, {
      allowOkey: true,
      openedType: player.openedType || 'normal',
      melds: state.melds,
      playerIndex: index,
    });
  }

  function aiResolveFinish(player, index) {
    const plan = aiFinishPlanFor(player, index);
    if (!plan) return false;
    if (!player.opened && !nobodyOpened()) return false;
    const chosen = plan.okeyPlan || plan;
    let type = chosen.finishType;
    if (!player.opened && nobodyOpened()) {
      type = chosen.finishType === 'okey' ? 'eldenOkey' : 'elden';
    } else if (player.openedType === 'pairs') {
      type = plan.finishType;
    }
    finishRound(index, chosen, type);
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
        pushMeld(state.pairAreaOwner, {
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
    if (nobodyOpened() && aiResolveFinish(player, index)) return;
    discardTile(index, E.aiChooseDiscard(player.hand, state.okey, { melds: state.melds }));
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
    const index = state.turn;
    const player = state.players[index];

    // Elden bitme / elden okey: kimse açmamışken tüm el tek seferde.
    if (!player.opened && nobodyOpened() && aiResolveFinish(player, index)) return;

    if (!player.opened) {
      const opening = E.findOpening(player.hand, state.okey);
      if (opening) {
        openWith(index, opening, 'normal');
      } else {
        const pairOpening = E.findPairOpening(player.hand, state.okey);
        if (pairOpening) openWith(index, pairOpening, 'pairs');
      }
    }

    if (player.opened) {
      if (player.openedType === 'pairs') {
        aiTryMeldTiles(player, index, 1);
        aiTryMeldPairs(player, index);
      } else {
        aiTryMeldTiles(player, index, 2);
        aiTryMeldPairs(player, index);
      }
    }

    if (aiResolveFinish(player, index)) return;
    discardTile(index, E.aiChooseDiscard(player.hand, state.okey, { melds: state.melds }));
  }

  // ---------- Oyuncu hamleleri ----------
  function humanDraw(source) {
    if (state.over || state.turn !== HUMAN || state.phase !== 'draw') return;
    const me = myPlayer();
    if (source === 'discard' && me.openedType === 'pairs') {
      toast('Çift açan oyuncu yandan taş alamaz.');
      return;
    }

    let tile = null;
    if (source === 'deck') {
      tile = drawFromDeck();
      if (!tile) {
        endDryRound();
        return;
      }
    } else {
      const pile = state.discards[prevIndex(HUMAN)];
      if (!pile.length) {
        toast('Alınabilecek taş yok.');
        return;
      }
      tile = pile[pile.length - 1];
      if (!me.opened) {
        const probe = E.findOpening([...me.hand, tile], state.okey);
        if (!probe) {
          toast('Bu taşla 101 açamıyorsun; geri bırakıldı.');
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
    refreshPlans();
    if (state.rackLayout !== 'manual') applyRackLayout(state.rackLayout);
    else syncRackSlots();
    render();
  }

  function updateMeldTargets() {
    state.meldTargets = [];
    const me = myPlayer();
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
    if (!tile) return;

    // Çift alanına çift işleme
    if (index === -1) {
      if (state.pairAreaOwner === null) return;
      if (me.hand.length <= 3) {
        toast('Elinde en az 2 taş kalmalı.');
        return;
      }
      const twin = me.hand.find(
        (t) => t.id !== tile.id && t.color === tile.color && t.num === tile.num,
      );
      if (!twin) return;
      me.hand = me.hand.filter((t) => t.id !== tile.id && t.id !== twin.id);
      pushMeld(state.pairAreaOwner, {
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
      refreshPlans();
      render();
      toast('Çift alanına işlendi.');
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
        toast('Yerdeki okeyi aldın: sahibine +101 ceza.');
      } else {
        toast('Okey eline geçti.');
      }
    }
    state.selectedId = null;
    state.meldTargets = [];
    refreshPlans();
    render();
  }

  function humanDiscard() {
    if (!canAct() || !state.selectedId) return;
    if (state.mustOpen) {
      toast('Aldığın taşı kullanmak için önce açmalısın.');
      return;
    }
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
    if (state.mustOpen) {
      toast('Aldığın taşı kullanmak için önce açmalısın.');
      return;
    }
    const plan = state.finishPlan;
    if (plan.okeyPlan && plan.finishType === 'normal') {
      state.pendingFinish = plan;
      dom.finishHint.textContent =
        'Okey atarak bitirirsen kendi puanın −202 olur, rakiplerin cezası iki katına çıkar.';
      openModal(dom.finishModal);
      return;
    }
    doFinish(plan);
  }

  function doFinish(plan) {
    const me = myPlayer();
    let type = plan.finishType;
    if (!me.opened && nobodyOpened()) {
      type = plan.finishType === 'okey' ? 'eldenOkey' : 'elden';
    } else if (me.openedType === 'pairs') {
      type = plan.finishType;
    }
    state.pendingFinish = null;
    closeModal(dom.finishModal);
    finishRound(HUMAN, plan, type);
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
    if (index === HUMAN) syncRackSlots();
    if (islek) {
      player.score += 101;
      toast(`${player.name} işlek taş attı: +101 ceza.`);
    }
    render();
    schedule(() => {
      if (state.over) return;
      state.turn = nextIndex(state.turn);
      beginTurn();
    }, TURN_DELAY);
  }

  // ---------- El sonu ----------
  function finishRound(winnerIndex, plan, finishType = 'normal') {
    if (state.over) return;
    clearTimers();
    state.over = true;
    state.phase = 'over';
    state.selectedId = null;
    state.meldTargets = [];
    state.mustOpen = false;

    const winner = state.players[winnerIndex];

    // Çiftten bitiş: son taştan önce bir taşı seriye işle
    if (plan && plan.add) {
      const meld = state.melds[plan.add.meldIndex];
      if (meld) {
        const res = E.applyAddToMeld(meld, plan.add.tile, state.okey);
        if (res.ok) {
          winner.hand = winner.hand.filter((t) => t.id !== plan.add.tile.id);
          if (res.swapped) winner.hand.push(res.swapped);
        }
      }
    }

    if (plan && plan.discard) {
      const pos = winner.hand.findIndex((t) => t.id === plan.discard.id);
      if (pos >= 0) winner.hand.splice(pos, 1);
      state.discards[winnerIndex].push(plan.discard);
    }
    if (plan && plan.melds) {
      for (const meld of plan.melds) pushMeld(winnerIndex, meld);
    }
    winner.hand = [];

    const deltas = E.scoreHand({
      players: state.players,
      winnerIndex,
      okey: state.okey,
      finishType,
    });
    state.players.forEach((player, index) => {
      player.score += deltas[index].delta;
    });

    if (state.match.hand >= state.match.length) state.matchComplete = true;

    state.result = {
      winnerIndex,
      deltas,
      finishType,
      melds: plan ? plan.melds || [] : [],
      discard: plan ? plan.discard : null,
      matchComplete: state.matchComplete,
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
    state.mustOpen = false;
    const deltas = E.scoreHand({
      players: state.players,
      winnerIndex: -1,
      okey: state.okey,
      finishType: 'dry',
    });
    state.players.forEach((player, index) => {
      player.score += deltas[index].delta;
    });
    if (state.match.hand >= state.match.length) state.matchComplete = true;
    state.result = {
      winnerIndex: -1,
      deltas,
      finishType: 'dry',
      melds: [],
      discard: null,
      matchComplete: state.matchComplete,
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
      realOkey ? 'tile-okey' : '',
      small ? 'tile-sm' : '',
      interactive ? 'is-tappable' : '',
    ]
      .filter(Boolean)
      .join(' ');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', E.tileName(tile, state.okey));

    // Gerçek okey taşı arkası dönük gösterilir: üzerinde sayı/rozet yok.
    if (realOkey) return el;

    const num = document.createElement('span');
    num.className = 'tile-num';
    num.textContent = tile.fake ? '★' : String(tile.num);
    el.appendChild(num);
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
    el.className = 'tile tile-wild tile-okey tile-sm';
    return el;
  }

  // ---------- Çizim ----------
  function render() {
    renderRack();
    renderFans();
    renderDiscards();
    renderMelds();
    renderDeck();
    renderGosterge();
    renderScores();
    renderTurn();
    updateActions();
    renderStatus();
  }

  function makeRackTile(tile, index) {
    const el = createTileEl(tile, { interactive: true });
    el.style.setProperty('--i', String(index));
    if (tile.id === state.selectedId) {
      el.classList.add('is-selected');
      if (canAct() && E.isIslek(tile, state.melds, state.okey)) {
        el.classList.add('is-islek');
        el.title = 'İşlek taş: atarsan +101 ceza';
      }
    }
    el.addEventListener('click', () => onTileClick(tile));
    return el;
  }

  function renderRack() {
    const me = myPlayer();
    const byId = new Map(me.hand.map((tile) => [tile.id, tile]));
    syncRackSlots();

    for (let i = 0; i < RACK_SIZE; i += 1) {
      const slot = dom.rack.children[i];
      if (!slot) continue;
      const tile = byId.get(state.rackSlots[i]) || null;
      slot.classList.toggle('is-filled', !!tile);
      slot.replaceChildren();
      if (tile) slot.appendChild(makeRackTile(tile, i));
    }

    dom.rack.classList.toggle('is-dealing', state.animateDeal);
    dom.counts.you.textContent = `${me.hand.length} taş`;
  }

  // Rakip elleri: adet belli etmeyen sabit yelpaze
  function renderFans() {
    for (const key of ['top', 'left', 'right']) {
      const fan = dom.fans[key];
      if (!fan) continue;
      fan.replaceChildren();
      for (let i = 0; i < FAN_TILES; i += 1) {
        const el = document.createElement('span');
        el.className = 'fan-tile';
        fan.appendChild(el);
      }
    }
  }

  // Dört köşe çöp: yalnızca en üst taş açık
  function renderDiscards() {
    for (const key of ['top', 'right', 'left', 'you']) {
      const pileEl = dom.discards[key];
      if (!pileEl) continue;
      const index = state.players.findIndex((player) => player.key === key);
      const pile = state.discards[index] || [];
      const slot = pileEl.querySelector('.discard-slot');
      slot.replaceChildren();

      if (!pile.length) {
        const empty = document.createElement('span');
        empty.className = 'discard-empty';
        slot.appendChild(empty);
      } else {
        const top = pile[pile.length - 1];
        if (pile.length >= 2) {
          const b2 = document.createElement('span');
          b2.className = 'discard-stack-tile back-2 tile tile-back';
          slot.appendChild(b2);
        }
        if (pile.length >= 3) {
          const b1 = document.createElement('span');
          b1.className = 'discard-stack-tile back-1 tile tile-back';
          slot.appendChild(b1);
        }
        const topEl = createTileEl(top);
        topEl.classList.add('discard-stack-tile', 'top');
        slot.appendChild(topEl);
      }

      const owner = state.players[index];
      pileEl.setAttribute(
        'aria-label',
        pile.length
          ? `${owner.name} atıkları: ${E.tileName(pile[pile.length - 1], state.okey)}`
          : `${owner.name} atıkları: boş`,
      );

      const canTake =
        !state.over &&
        state.turn === HUMAN &&
        state.phase === 'draw' &&
        index === prevIndex(HUMAN) &&
        pile.length > 0 &&
        myPlayer().openedType !== 'pairs';
      pileEl.classList.toggle('is-target', canTake);
      pileEl.setAttribute('aria-disabled', String(!canTake));
      pileEl.disabled = !canTake;
    }
  }

  // Masadaki perler: her per ayrı bir küme, aralarında boşluk.
  // ---------- Masa ızgaraları (3b) ----------
  // Seri: 2 sütun × 13 satır × 13 yuva · Çift: 3 sütun × 13 satır × 2 yuva
  const SERIES_COLS = 2;
  const PAIR_COLS = 3;
  const MELD_ROWS = 13;
  const SERIES_SLOTS = 13;
  const PAIR_SLOTS = 2;

  // G6: Masa per taşının boyutunu kesin ölçümle belirler.
  // Oran ıstaka taşıyla aynı (1 : 1.41 dikey). 13 satır + 32 yuva yatay sığar.
  const MELD_ROWS_FIT = 13;
  const MELD_TOTAL_SLOTS_W = 32; // 2×13 seri + 3×2 çift
  const MELD_RATIO = 1.41;

  function fitMeldGrid() {
    const center = document.querySelector('.center');
    if (!center) return;
    const availH = center.clientHeight - 2;
    const availW = center.clientWidth - 2;
    if (availH <= 0 || availW <= 0) return;

    // Yüksekliğe göre aday boyut
    let tileH = (availH - (MELD_ROWS_FIT - 1) * 1) / MELD_ROWS_FIT;
    let tileW = tileH / MELD_RATIO;

    // Genişliğe sığmıyorsa genişlikten sınırla
    const maxW = availW / MELD_TOTAL_SLOTS_W;
    if (tileW > maxW) {
      tileW = maxW;
      tileH = tileW * MELD_RATIO;
    }

    tileH = Math.max(9, Math.floor(tileH * 100) / 100);
    tileW = Math.max(6, Math.floor(tileW * 100) / 100);

    const root = document.documentElement.style;
    root.setProperty('--meld-tile-h', `${tileH}px`);
    root.setProperty('--meld-tile-w', `${tileW}px`);
    root.setProperty('--meld-font', `${Math.max(6, Math.round(tileH * 0.55))}px`);
  }

  function buildMeldGrids() {
    const makeGrid = (gridEl, colCount, slotCount) => {
      if (!gridEl) return;
      const frag = document.createDocumentFragment();
      for (let c = 0; c < colCount; c += 1) {
        const col = document.createElement('div');
        col.className = 'meld-col';
        col.dataset.col = String(c);
        for (let r = 0; r < MELD_ROWS; r += 1) {
          const row = document.createElement('div');
          row.className = 'meld-row';
          row.dataset.col = String(c);
          row.dataset.row = String(r);
          for (let s = 0; s < slotCount; s += 1) {
            const slot = document.createElement('div');
            slot.className = 'meld-slot';
            slot.dataset.slot = String(s);
            row.appendChild(slot);
          }
          col.appendChild(row);
        }
        frag.appendChild(col);
      }
      gridEl.replaceChildren(frag);
    };

    makeGrid(dom.seriesGrid, SERIES_COLS, SERIES_SLOTS);
    makeGrid(dom.pairsGrid, PAIR_COLS, PAIR_SLOTS);
  }

  // Bir perin satır içi yuvalarını hesaplar.
  // Seri/grup: taşın sayısı → yuva (1→0, 13→12)
  // Per (aynı sayı, farklı renk): sayının etrafına ortalanır
  function meldRowCells(meld) {
    const cells = [];
    const slots = meld.slots || [];
    if (!slots.length) return cells;

    if (meld.kind === 'run') {
      for (const slot of slots) {
        const index = Math.max(0, Math.min(SERIES_SLOTS - 1, (slot.num || 1) - 1));
        cells.push({ index, slot });
      }
      return cells;
    }

    // set / per: sayı etrafında ortala
    const num = slots[0]?.num || 1;
    const center = num - 1;
    const len = Math.min(slots.length, SERIES_SLOTS);
    let start = center - Math.floor((len - 1) / 2);
    start = Math.max(0, Math.min(start, SERIES_SLOTS - len));
    slots.slice(0, len).forEach((slot, i) => {
      cells.push({ index: start + i, slot });
    });
    return cells;
  }

  // Satır konumundan (col,row) DOM satırını bulur
  function meldRowEl(gridEl, col, row) {
    if (!gridEl) return null;
    const colEl = gridEl.children[col];
    if (!colEl) return null;
    return colEl.children[row] || null;
  }

  function clearGrid(gridEl) {
    if (!gridEl) return;
    for (const col of gridEl.children) {
      for (const row of col.children) {
        row.classList.remove('is-meld', 'is-target');
        row.removeAttribute('data-meld');
        row.title = '';
        for (const slot of row.children) {
          slot.classList.remove('is-filled');
          slot.replaceChildren();
          slot.removeAttribute('title');
        }
      }
    }
  }

  function renderMelds() {
    clearGrid(dom.seriesGrid);
    clearGrid(dom.pairsGrid);

    // Seri perleri: sol sütun üstten alta, dolunca sağ sütun
    let seriesCount = 0;
    // Çiftler: sütun sütun, satır satır
    let pairCount = 0;

    state.melds.forEach((meld, index) => {
      const isPair = meld.kind === 'pair';
      const maxRows = isPair ? PAIR_COLS * MELD_ROWS : SERIES_COLS * MELD_ROWS;
      const used = isPair ? pairCount : seriesCount;
      if (used >= maxRows) return; // kapasite aşıldı (teorik)

      const colSize = isPair ? MELD_ROWS : MELD_ROWS;
      const col = isPair ? Math.floor(used / colSize) : Math.floor(used / colSize);
      const row = used % colSize;
      const gridEl = isPair ? dom.pairsGrid : dom.seriesGrid;
      const rowEl = meldRowEl(gridEl, col, row);
      if (!rowEl) return;

      const isTarget = state.meldTargets.includes(index);
      rowEl.dataset.meld = String(index);
      rowEl.classList.add('is-meld');
      if (isTarget) rowEl.classList.add('is-target');

      const ownerName = state.players[meld.owner]?.name || '';
      const kindLabel = meld.kind === 'pair' ? 'Çift' : meld.kind === 'set' ? 'Per' : 'Grup';
      rowEl.title = `${ownerName} · ${kindLabel}`;
      rowEl.setAttribute('aria-label', `${ownerName} ${kindLabel}`);

      const cells = isPair
        ? meld.slots.map((slot, i) => ({ index: i, slot }))
        : meldRowCells(meld);

      for (const cell of cells) {
        const slotEl = rowEl.children[cell.index];
        if (!slotEl) continue;
        slotEl.classList.add('is-filled');
        slotEl.appendChild(cell.slot?.tile ? createTileEl(cell.slot.tile) : createWildEl());
      }

      rowEl.addEventListener('click', () => onMeldClick(index));

      if (isPair) pairCount += 1;
      else seriesCount += 1;
    });

    // Çift alanı sahibi: hafif vurgu (adet rozeti kaldırıldı, kimlik takip ediliyor)
    if (state.pairAreaOwner !== null) {
      dom.pairsGrid?.classList.add('has-owner');
      dom.pairsGrid?.setAttribute('data-owner', state.players[state.pairAreaOwner]?.key || '');
    } else {
      dom.pairsGrid?.classList.remove('has-owner');
      dom.pairsGrid?.removeAttribute('data-owner');
    }

    // Çift işleme hedefi: sıradaki boş çift satırını vurgula
    if (state.meldTargets.includes(-1)) {
      const nextIdx = pairCount;
      if (nextIdx < PAIR_COLS * MELD_ROWS) {
        const col = Math.floor(nextIdx / MELD_ROWS);
        const row = nextIdx % MELD_ROWS;
        const rowEl = meldRowEl(dom.pairsGrid, col, row);
        if (rowEl) rowEl.classList.add('is-target');
      }
    }
  }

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
    } else {
      dom.okeyText.textContent = '—';
    }
  }

  function renderScores() {
    dom.scoreChip.textContent = `${state.players[HUMAN].score} puan`;
    dom.handChip.textContent = `El ${state.match.hand}/${state.match.length}`;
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
      if (chip) {
        chip.hidden = !state.players[index].opened;
        chip.textContent = state.players[index].openedType === 'pairs' ? 'Çift' : 'Açtı';
      }
    }
  }

  function updateActions() {
    const myDiscard = canAct();
    const me = myPlayer();
    const selected = me.hand.find((t) => t.id === state.selectedId) || null;
    const discardable = !!selected && !E.isRealOkey(selected, state.okey) && !state.mustOpen;
    const canOpen = myDiscard && !me.opened && !!state.openingPlan;
    const canPairOpen = myDiscard && !me.opened && !!state.pairPlan;
    const canFinish =
      myDiscard && !!state.finishPlan && (me.opened || nobodyOpened()) && !state.mustOpen;

    dom.discardBtn.disabled = !(myDiscard && discardable);
    dom.openBtn.disabled = !canOpen;
    dom.openBtn.textContent = me.opened ? 'Açık' : 'Aç';
    dom.openBtn.classList.toggle('is-ready', canOpen);
    dom.pairOpenBtn.disabled = !canPairOpen;
    dom.pairOpenBtn.textContent = me.openedType === 'pairs' ? 'Çift' : 'Çift Aç';
    dom.pairOpenBtn.classList.toggle('is-ready', canPairOpen);
    dom.finishBtn.disabled = !canFinish;
    dom.finishBtn.classList.toggle('is-ready', canFinish);
    dom.sortPairsBtn.disabled = state.over || me.hand.length < 2;
    dom.sortRunsBtn.disabled = state.over || me.hand.length < 2;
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

    const me = myPlayer();
    if (state.phase === 'draw') {
      dom.status.textContent =
        me.openedType === 'pairs'
          ? 'Sıra sende: desteden çek (çift açan yandan taş alamaz).'
          : 'Sıra sende: desteden çek ya da atılan en üst taşı al.';
      return;
    }
    if (state.isFirstMove) {
      dom.status.textContent = 'İlk atış sende: bir taş seç ve "Taş At".';
      return;
    }
    if (state.mustOpen) {
      dom.status.textContent = 'Aldığın taşı kullanmak için önce açmalısın: "Aç"a bas.';
      return;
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
    if (state.finishPlan && (me.opened || nobodyOpened())) {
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

  const FINISH_LABELS = {
    normal: 'Normal bitiş',
    okey: 'Okey atarak bitiş',
    ciftten: 'Çiftten bitiş',
    cifttenOkey: 'Çiftten okey bitişi',
    elden: 'Elden bitiş',
    eldenOkey: 'Elden okey bitişi',
    dry: 'Deste bitti',
  };

  function showResult() {
    const result = state.result;
    if (!result) return;
    const winner = result.winnerIndex >= 0 ? state.players[result.winnerIndex] : null;
    const matchOver = !!result.matchComplete;

    dom.resultKicker.textContent = matchOver
      ? `${state.match.length} el tamamlandı`
      : winner
        ? FINISH_LABELS[result.finishType] || 'El bitti'
        : 'El kapandı';

    if (matchOver) {
      const best = [...state.players].sort((a, b) => a.score - b.score);
      const top = best[0];
      const tied = best.filter((p) => p.score === top.score);
      dom.resultTitle.textContent =
        tied.length > 1
          ? `Berabere: ${tied.map((p) => p.name).join(', ')}`
          : `Maçı ${top.name} kazandı!`;
    } else if (!winner) {
      dom.resultTitle.textContent = 'Deste bitti';
    } else if (result.winnerIndex === HUMAN) {
      dom.resultTitle.textContent =
        result.finishType === 'elden' || result.finishType === 'eldenOkey'
          ? 'Elden bitirdin!'
          : 'Eli bitirdin!';
    } else {
      dom.resultTitle.textContent = `${winner.name} ${
        result.finishType === 'elden' || result.finishType === 'eldenOkey' ? 'elden bitirdi' : 'eli bitirdi'
      }`;
    }

    dom.resultMelds.replaceChildren();
    if (!matchOver && result.melds.length) {
      const label = document.createElement('p');
      label.className = 'result-label';
      label.textContent = 'Açılan perler';
      dom.resultMelds.appendChild(label);

      const rows = document.createElement('div');
      rows.className = 'meld-rows';
      for (const meld of result.melds) rows.appendChild(createMeldRow(meld));
      dom.resultMelds.appendChild(rows);
    }

    if (!matchOver && result.discard) {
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

    if (matchOver) {
      const ranked = state.players
        .map((player, index) => ({ player, index }))
        .sort((a, b) => a.player.score - b.player.score);
      ranked.forEach(({ player }, rank) => {
        const row = document.createElement('div');
        row.className = `score-row${rank === 0 ? ' is-winner' : ''}`;
        const name = document.createElement('span');
        name.className = 'score-name';
        name.textContent = `${rank + 1}. ${player.name}`;
        const medal = document.createElement('span');
        medal.className = 'score-delta is-neutral';
        medal.textContent = rank === 0 ? '🏆' : '';
        const total = document.createElement('span');
        total.className = 'score-total';
        total.textContent = `${player.score}`;
        row.append(name, medal, total);
        rows.appendChild(row);
      });
      dom.newRoundBtn.textContent = 'Yeni Maç';
    } else {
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
      dom.newRoundBtn.textContent = `Yeni El (${state.match.hand}/${state.match.length})`;
    }

    dom.scoreList.replaceChildren(rows);
    openModal(dom.resultModal);
    dom.newRoundBtn.focus({ preventScroll: true });
  }

  // ---------- Olaylar ----------
  dom.drawPile.addEventListener('click', () => humanDraw('deck'));
  for (const key of ['top', 'right', 'left', 'you']) {
    const el = dom.discards[key];
    if (el) el.addEventListener('click', () => humanDraw('discard'));
  }
  dom.discardBtn.addEventListener('click', humanDiscard);
  dom.openBtn.addEventListener('click', humanOpen);
  dom.pairOpenBtn.addEventListener('click', humanPairOpen);
  dom.finishBtn.addEventListener('click', humanFinish);

  dom.finishNormalBtn.addEventListener('click', () => {
    if (state.pendingFinish) doFinish(state.pendingFinish);
  });
  dom.finishOkeyBtn.addEventListener('click', () => {
    const plan = state.pendingFinish;
    if (!plan || !plan.okeyPlan) return;
    doFinish(plan.okeyPlan);
  });
  dom.finishCancelBtn.addEventListener('click', () => {
    state.pendingFinish = null;
    closeModal(dom.finishModal);
  });
  dom.finishModal.addEventListener('click', (event) => {
    if (event.target === dom.finishModal) {
      state.pendingFinish = null;
      closeModal(dom.finishModal);
    }
  });

  dom.sortPairsBtn.addEventListener('click', () => {
    applyRackLayout('pairs');
    render();
  });

  dom.sortRunsBtn.addEventListener('click', () => {
    applyRackLayout('runs');
    render();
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
    state.dealer = nextIndex(state.dealer);
    startRound();
  });

  dom.restartBtn.addEventListener('click', () => {
    if (!state.over && !window.confirm('El yeniden dağıtılsın mı? Puanlar korunur.')) return;
    state.dealer = nextIndex(state.dealer);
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
      humanPairOpen,
      doFinish,
      isIslek: E.isIslek,
      scoreHand: E.scoreHand,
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
        if (index === HUMAN) {
          state.players[HUMAN].hand = E.sortTiles(tiles.slice(), state.okey);
          applyRackLayout(state.rackLayout === 'manual' ? 'runs' : state.rackLayout);
        }
        state.selectedId = null;
        state.meldTargets = [];
        refreshPlans();
        render();
      },
      applyRackLayout,
      fitMeldGrid,
      debugLayout(persArr, restArr, gapMask) {
        const res = buildRackLayout(
          persArr.map((arr) => ({ tiles: arr })),
          restArr,
          gapMask,
        );
        return res ? res.slots : null;
      },
      setDiscards(piles) {
        state.discards = piles;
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
  buildMeldGrids();
  fitMeldGrid();
  window.addEventListener('resize', () => {
    fitMeldGrid();
  });
  window.addEventListener('orientationchange', () => {
    window.setTimeout(fitMeldGrid, 120);
  });

  // Çift alanına çift işleme: boş çift satırına dokununca
  dom.pairsGrid?.addEventListener('click', (ev) => {
    const row = ev.target.closest('.meld-row');
    if (row && row.dataset.meld !== undefined) return; // dolu satır kendi işleyicisini çalıştırır
    if (state.meldTargets.includes(-1)) onMeldClick(-1);
  });

  // İlk el
  startRound();
})();
