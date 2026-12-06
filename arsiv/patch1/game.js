/* ==========================================================
   101 Okey — Patch 1
   Temel masa + rastgele dağıtım.
   Kurallar ve oyun akışı 2. adımda eklenecek.
   ========================================================== */
(() => {
  'use strict';

  // ---------- Sabitler ----------
  const COLORS = ['red', 'black', 'blue', 'yellow'];
  const COLOR_NAMES = {
    red: 'Kırmızı',
    black: 'Siyah',
    blue: 'Mavi',
    yellow: 'Sarı',
    joker: 'Sahte okey',
  };
  const COLOR_SORT = { red: 0, black: 1, blue: 2, yellow: 3, joker: 4 };
  const NUMBERS = Array.from({ length: 13 }, (_, i) => i + 1);
  const COPIES_PER_TILE = 2;
  const HAND_SIZE = 21;
  const JOKER_COUNT = 2;
  const TOTAL_TILES = COLORS.length * NUMBERS.length * COPIES_PER_TILE + JOKER_COUNT; // 106
  const PLAYER_KEYS = ['you', 'left', 'top', 'right'];
  const SIDE_VISIBLE_BACKS = 8; // yan oyuncuların eli masa alanını daraltmasın diye temsili gösterim

  // ---------- Durum ----------
  let tileSeq = 0;
  const state = {
    hands: { you: [], left: [], top: [], right: [] },
    deck: [],
    discard: [],
    round: 0,
  };

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const dom = {
    hand: $('hand'),
    stacks: {
      top: $('handTop'),
      left: $('handLeft'),
      right: $('handRight'),
    },
    counts: {
      top: $('countTop'),
      left: $('countLeft'),
      right: $('countRight'),
      you: $('countYou'),
    },
    drawPile: $('drawPile'),
    deckBadge: $('deckBadge'),
    discardPile: $('discardPile'),
    status: $('status'),
    dealBtn: $('dealBtn'),
  };

  // ---------- Taş destesi ----------
  function buildDeck() {
    const tiles = [];
    for (const color of COLORS) {
      for (const num of NUMBERS) {
        for (let copy = 0; copy < COPIES_PER_TILE; copy += 1) {
          tiles.push({ id: (tileSeq += 1), color, num, joker: false });
        }
      }
    }
    // İki sahte okey taşı
    for (let i = 0; i < JOKER_COUNT; i += 1) {
      tiles.push({ id: (tileSeq += 1), color: 'joker', num: null, joker: true });
    }
    return tiles;
  }

  function shuffle(tiles) {
    for (let i = tiles.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    return tiles;
  }

  function compareTiles(a, b) {
    if (a.joker !== b.joker) return a.joker ? 1 : -1;
    if (COLOR_SORT[a.color] !== COLOR_SORT[b.color]) {
      return COLOR_SORT[a.color] - COLOR_SORT[b.color];
    }
    return (a.num ?? 0) - (b.num ?? 0);
  }

  // ---------- DOM üretimi ----------
  function createTile(tile) {
    const el = document.createElement('div');
    el.className = `tile tile-${tile.color}`;
    el.setAttribute('role', 'img');
    el.setAttribute(
      'aria-label',
      tile.joker ? COLOR_NAMES.joker : `${COLOR_NAMES[tile.color]} ${tile.num}`,
    );
    const num = document.createElement('span');
    num.className = 'tile-num';
    num.textContent = tile.joker ? '★' : String(tile.num);
    el.appendChild(num);
    return el;
  }

  function createBackTile() {
    const el = document.createElement('div');
    el.className = 'tile tile-back';
    return el;
  }

  // ---------- Dağıtım ----------
  function newRound() {
    const deck = shuffle(buildDeck());
    for (const key of PLAYER_KEYS) state.hands[key] = [];

    // 101 Okey: her oyuncuya 21 taş
    for (let i = 0; i < HAND_SIZE; i += 1) {
      for (const key of PLAYER_KEYS) {
        state.hands[key].push(deck.pop());
      }
    }

    state.hands.you.sort(compareTiles);
    state.deck = deck;
    state.discard = [];
    state.round += 1;

    render();
  }

  // ---------- Render ----------
  function render() {
    renderHand();
    renderOpponents();
    renderPiles();
    renderStatus();
  }

  function renderHand() {
    const fragment = document.createDocumentFragment();
    state.hands.you.forEach((tile, index) => {
      const el = createTile(tile);
      el.style.setProperty('--i', String(index));
      fragment.appendChild(el);
    });
    dom.hand.replaceChildren(fragment);
    dom.counts.you.textContent = `${state.hands.you.length} taş`;
  }

  function renderOpponents() {
    for (const seat of ['top', 'left', 'right']) {
      const hand = state.hands[seat];
      const stack = dom.stacks[seat];
      const visible = seat === 'top' ? hand.length : Math.min(hand.length, SIDE_VISIBLE_BACKS);
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < visible; i += 1) fragment.appendChild(createBackTile());
      stack.replaceChildren(fragment);
      dom.counts[seat].textContent = String(hand.length);
      dom.counts[seat].title = `${hand.length} taş`;
    }
  }

  function renderPiles() {
    const deckCount = state.deck.length;
    dom.deckBadge.textContent = String(deckCount);
    dom.drawPile.classList.toggle('is-empty', deckCount === 0);
    dom.drawPile.title = `Deste — ${deckCount} taş`;
    dom.drawPile.setAttribute('aria-label', `Deste: ${deckCount} taş`);

    const topDiscard = state.discard[state.discard.length - 1];
    if (topDiscard) {
      dom.discardPile.replaceChildren(createTile(topDiscard));
      dom.discardPile.setAttribute(
        'aria-label',
        `Atılan taşlar: ${COLOR_NAMES[topDiscard.color]} ${topDiscard.num ?? '★'}`,
      );
    } else {
      const empty = document.createElement('span');
      empty.className = 'slot-empty';
      empty.textContent = 'boş';
      dom.discardPile.replaceChildren(empty);
      dom.discardPile.setAttribute('aria-label', 'Atılan taş yok');
    }
  }

  function renderStatus() {
    dom.status.textContent =
      `${HAND_SIZE}'er taş dağıtıldı · Destede ${state.deck.length} taş · Toplam ${TOTAL_TILES} taş`;
  }

  // ---------- Olaylar ----------
  dom.dealBtn.addEventListener('click', () => {
    dom.dealBtn.classList.add('is-spinning');
    window.setTimeout(() => dom.dealBtn.classList.remove('is-spinning'), 380);
    newRound();
  });

  // İlk dağıtım
  newRound();
})();
