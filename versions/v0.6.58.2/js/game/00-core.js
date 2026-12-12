/* ==========================================================
   game/00-core.js — Cekirdek: DOM referanslari, oyun durumu, zamanlayici
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  // Paylasilan mutable durum (tek kaynak)
  const M = (N.M = { timers: [], toastTimer: null, toastHideTimer: null, meldSeq: 0,
    aiDraw: 800, aiPlay: 600, turnDelay: 340, lastScore: null, lastTurn: null });

  const E = window.OkeyEngine;

  const HUMAN = 0;

  const RACK_COLS = 17;

  const RACK_ROWS = 2;

  const RACK_SIZE = RACK_COLS * RACK_ROWS;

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
    returnBtn: $('returnTaken'),
    retTile: $('retTile'),
    drawPile: $('drawPile'),
    deckBadge: $('deckBadge'),
    gostergeSlot: $('gostergeSlot'),
    okeyText: $('okeyText'),
    status: $('status'),
    handChip: $('handChip'),
    scoreChip: $('scoreChip'),
    undoBtn: $('undoBtn'),
    rackValue: $('rackValue'),
    processBtn: $('processBtn'),
    openBtn: $('openBtn'),
    pairOpenBtn: $('pairOpenBtn'),
    sortPairsBtn: $('sortPairsBtn'),
    sortRunsBtn: $('sortRunsBtn'),
    restartBtn: $('restartBtn'),
    rulesBtn: $('rulesBtn'),
    menuBtn: $('menuBtn'),
    startMenu: $('startMenu'),
    menuNewBtn: $('menuNewBtn'),
    menuContinueBtn: $('menuContinueBtn'),
    menuSettingsBtn: $('menuSettingsBtn'),
    menuRulesBtn: $('menuRulesBtn'),
    menuHowBtn: $('menuHowBtn'),
    pauseMenu: $('pauseMenu'),
    pauseSub: $('pauseSub'),
    pauseResumeBtn: $('pauseResumeBtn'),
    pauseRestartBtn: $('pauseRestartBtn'),
    pauseMenuBtn: $('pauseMenuBtn'),
    pauseSettingsBtn: $('pauseSettingsBtn'),
    pauseRulesBtn: $('pauseRulesBtn'),
    confirmModal: $('confirmModal'),
    confirmTitle: $('confirmTitle'),
    confirmMsg: $('confirmMsg'),
    confirmYes: $('confirmYes'),
    confirmNo: $('confirmNo'),
    matchModal: $('matchModal'),
    matchKicker: $('matchKicker'),
    matchTitle: $('matchTitle'),
    matchTable: $('matchTable'),
    matchNewBtn: $('matchNewBtn'),
    matchMenuBtn: $('matchMenuBtn'),
    howModal: $('howModal'),
    howCloseBtn: $('howCloseBtn'),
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
      { key: 'you', name: 'Sen', team: 0, ai: false, hand: [], score: 0, opened: false, openedType: null, openingTotal: 0 },
      { key: 'left', name: 'Elif', team: 1, ai: true, hand: [], score: 0, opened: false, openedType: null, openingTotal: 0 },
      { key: 'top', name: 'Kerem', team: 0, ai: true, hand: [], score: 0, opened: false, openedType: null, openingTotal: 0 },
      { key: 'right', name: 'Zeynep', team: 1, ai: true, hand: [], score: 0, opened: false, openedType: null, openingTotal: 0 },
    ],
    deck: [],
    deckDrawnEmpty: false,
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
    addMeldPlan: null,
    rackSlots: new Array(RACK_SIZE).fill(null),
    rackValue: 0,
    rackLayout: 'runs',
    isFirstMove: false,
    /* 3c3hotfix2: hatali isleme geri alma anlik goruntusu */
    undo: null,
    /* 3c3hotfix2: yandan alinan tas takibi { tile, pileIndex, used } */
    takenFromDiscard: null,
    pairAreaOwner: null,
    match: { length: 5, hand: 1 },
    matchComplete: false,
    matchHistory: [],
    paused: false,
    started: false,
    pendingFinish: null,
    round: 0,
    dealer: 1,
    over: true,
    result: null,
    animateDeal: false,
  };

  const SERIES_COLS = 2;

  const PAIR_COLS = 3;

  const MELD_ROWS = 13;

  const SERIES_SLOTS = 13;

  const PAIR_SLOTS = 2;

  const MELD_ROWS_FIT = 13;

  const MELD_TOTAL_SLOTS_W = 32;

  const MELD_RATIO = 1.41;

  const FINISH_LABELS = {
    normal: 'Normal bitiş',
    okey: 'Okey atarak bitiş',
    ciftten: 'Çiftten bitiş',
    cifttenOkey: 'Çiftten okey bitişi',
    elden: 'Elden bitiş',
    eldenOkey: 'Elden okey bitişi',
    dry: 'Deste bitti',
  };

  function schedule(fn, ms) {
    const id = window.setTimeout(() => {
      M.timers = M.timers.filter((timer) => timer !== id);
      fn();
    }, ms);
    M.timers.push(id);
    return id;
  }

  function clearTimers() {
    M.timers.forEach((id) => window.clearTimeout(id));
    M.timers = [];
  }

  /* v0.6.58.2 (M2): oyuncu sayısına göre (4 oyuncuya sabit değil).
     Saat yönünün tersi: sıra bir ÖNCEKİ oyuncuya geçer. */
  function prevIndex(index) {
    return (index + 1) % state.players.length;
  }

  function nextIndex(index) {
    const n = state.players.length;
    return (index + n - 1) % n;
  }


  function nobodyOpened() {
    return state.players.every((player) => !player.opened);
  }

  function myPlayer() {
    return state.players[HUMAN];
  }

  function canAct() {
    return !state.over && !state.paused && state.turn === HUMAN && state.phase === 'discard';
  }

  /* v0.6.58.2 (M1): MONKEY-PATCH YERİNE AÇIK KANCA LİSTESİ.
     Geç yüklenen katmanlar (95-a11y, 96-ux, 97-diag) çekirdek fonksiyonları
     sarmak yerine buraya kaydolur. Yükleme sırası değişse bile davranış
     bozulmaz; her kanca kendi hatasını yutar (biri patlarsa oyun durmaz). */
  const hooks = {
    render: [],        // render() sonrası
    startRound: [],    // startRound() sonrası
    openModal: [],     // modal açıldıktan sonra
    closeModal: [],    // modal kapandıktan sonra
  };

  function addHook(name, fn) {
    if (!hooks[name] || typeof fn !== 'function') return;
    if (hooks[name].includes(fn)) return;
    hooks[name].push(fn);
  }

  function runHooks(name, ...args) {
    const list = hooks[name];
    if (!list || !list.length) return;
    for (const fn of list) {
      try {
        fn(...args);
      } catch (err) {
        /* kanca hatası oyunu durdurmasın */
        if (window.console && console.error) console.error('[okey] kanca hatası:', name, err);
      }
    }
  }


  Object.assign(N, {
    M,
    E,
    HUMAN,
    RACK_COLS,
    RACK_ROWS,
    RACK_SIZE,
    $,
    dom,
    state,
    SERIES_COLS,
    PAIR_COLS,
    MELD_ROWS,
    SERIES_SLOTS,
    PAIR_SLOTS,
    MELD_ROWS_FIT,
    MELD_TOTAL_SLOTS_W,
    MELD_RATIO,
    FINISH_LABELS,
    schedule,
    clearTimers,
    nextIndex,
    prevIndex,
    nobodyOpened,
    myPlayer,
    canAct,
    addHook,
    runHooks,
  });
})();
