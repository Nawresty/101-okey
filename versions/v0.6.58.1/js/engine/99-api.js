/* ==========================================================
   engine/99-api.js — Genel API sozlesmesi (37 anahtar)
   Ic fonksiyonlar disari sizmaz; game.js yalnizca bunlari gorur.
   ========================================================== */
(() => {
  'use strict';
  const NS = window.OkeyEngine;
  window.OkeyEngine = {
    COLORS: NS.COLORS,
    COLOR_NAMES: NS.COLOR_NAMES,
    COLOR_ORDER: NS.COLOR_ORDER,
    NUMBERS: NS.NUMBERS,
    HAND_SIZE: NS.HAND_SIZE,
    TOTAL_TILES: NS.TOTAL_TILES,
    TEAMS: NS.TEAMS,
    makeTile: NS.makeTile,
    createDeck: NS.createDeck,
    shuffle: NS.shuffle,
    okeyFor: NS.okeyFor,
    bindFakeOkeyValues: NS.bindFakeOkeyValues,
    isRealOkey: NS.isRealOkey,
    isWild: NS.isWild,
    isFakeOkey: NS.isFakeOkey,
    tileValue: NS.tileValue,
    tileName: NS.tileName,
    sortTiles: NS.sortTiles,
    validateMeld: NS.validateMeld,
    canMeldAll: NS.canMeldAll,
    findFinishPlan: NS.findFinishPlan,
    findPairFinishPlan: NS.findPairFinishPlan,
    findPairOpening: NS.findPairOpening,
    findOpening: NS.findOpening,
    isIslek: NS.isIslek,
    handSum: NS.handSum,
    arrangeHand: NS.arrangeHand,
    readRackClusters: NS.readRackClusters,
    planHand: NS.planHand,
    meldValue: NS.meldValue,
    canAddToMeld: NS.canAddToMeld,
    applyAddToMeld: NS.applyAddToMeld,
    countWilds: NS.countWilds,
    usefulness: NS.usefulness,
    aiChooseDiscard: NS.aiChooseDiscard,
    scoreRound: NS.scoreRound,
    scoreHand: NS.scoreHand,
    FINISH_TABLE: NS.FINISH_TABLE,
  };
})();
