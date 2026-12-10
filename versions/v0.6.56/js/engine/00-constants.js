/* ==========================================================
   engine/00-constants.js — Sabitler
   ========================================================== */
(() => {
  'use strict';
  const NS = (window.OkeyEngine = window.OkeyEngine || {});

  const COLORS = ['red', 'black', 'blue', 'yellow'];

  const COLOR_NAMES = {
    red: 'Kırmızı',
    black: 'Siyah',
    blue: 'Mavi',
    yellow: 'Sarı',
    joker: 'Sahte okey',
  };

  const COLOR_ORDER = { red: 0, black: 1, blue: 2, yellow: 3 };

  const NUMBERS = Array.from({ length: 13 }, (_, i) => i + 1);

  const COPIES = 2;

  const HAND_SIZE = 21;

  const FAKE_COUNT = 2;

  const TOTAL_TILES = COLORS.length * NUMBERS.length * COPIES + FAKE_COUNT;

  const NODE_BUDGET = 30000;

  const TEAMS = [0, 1, 0, 1];


  Object.assign(NS, {
    COLORS,
    COLOR_NAMES,
    COLOR_ORDER,
    NUMBERS,
    COPIES,
    HAND_SIZE,
    FAKE_COUNT,
    TOTAL_TILES,
    NODE_BUDGET,
    TEAMS,
  });
})();
