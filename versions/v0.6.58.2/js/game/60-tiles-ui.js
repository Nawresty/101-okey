/* ==========================================================
   game/60-tiles-ui.js — Tas ve genel render
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, dom, state } = N;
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

    // FLIP animasyonu taslari kimlikle eslestirir (bkz. game/15-flip.js)
    if (tile.id !== undefined && tile.id !== null) {
      el.dataset.tileId = String(tile.id);
    }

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

  /* Genel render.
     opts: FLIP animasyon ipuclari (bkz. game/15-flip.js)
       from / to / duration / stagger / maxStagger / noFade
     Ipucu verilmezse N.animHint kullanilir (hamleler tarafindan kurulur). */
  /* v0.6.5: yeniden giriş koruması.
     render() çalışırken (ör. renderStatus içinden) tekrar render() çağrılırsa
     yutulur: aynı karede iki kez tüm DOM'u kurmayız. */
  let rendering = false;
  let pendingHint = null;

  function renderNow(opts) {
    const hint = opts || N.animHint || pendingHint || null;
    pendingHint = null;
    N.animHint = null;

    const first = hint ? N.captureTiles() : null;

    N.renderRack();
    N.renderFans();
    N.renderDiscards();
    N.renderReturnTaken();
    N.renderRackValue();
    N.renderMelds();
    N.renderDeck();
    N.renderGosterge();
    N.renderScores();
    N.renderTurn();
    N.updateActions();
    N.renderStatus();

    if (hint) N.playTiles(first, hint);
    N.runHooks('render');
  }

  function render(opts) {
    const hint = opts || N.animHint || null;
    if (hint) pendingHint = hint;
    if (rendering) return undefined; // yeniden giriş: yut
    rendering = true;
    try {
      return renderNow(hint);
    } finally {
      rendering = false;
    }
  }

  N.renderNow = renderNow;

  function renderFans() {
    for (const key of ['top', 'left', 'right']) {
      const fan = dom.fans[key];
      if (!fan) continue;
      /* 3c-4: yelpaze görselleri kaldırıldı; div yalnızca görünmez
         bir animasyon ANKRAJI (36×46). Çocuk üretilmez. */
      fan.replaceChildren();
    }
  }

  function renderDiscards() {
    for (const key of ['top', 'right', 'left', 'you']) {
      const pileEl = dom.discards[key];
      if (!pileEl) continue;
      const index = state.players.findIndex((player) => player.key === key);
      const pile = state.discards[index] || [];
      const slot = pileEl.querySelector('.discard-slot');

      /* v0.6.58.1: çift açan da yandan taş alabilir (kısıt v0.6.52'de
         kaldırıldı; UI'da unutulmuştu). */
      const canTake =
        !state.over &&
        state.turn === HUMAN &&
        state.phase === 'draw' &&
        index === N.prevIndex(HUMAN) &&
        pile.length > 0;
      pileEl.classList.toggle('is-target', canTake);
      pileEl.setAttribute('aria-disabled', String(!canTake));

      /* v0.6.58.2 (B11): çöp içeriği değişmediyse DOM'a dokunma.
         Durum sınıfları/aria her render'da güncellenir (yukarıda). */
      const sig = pile.map((tile) => tile.id).join(',');
      if (slot.dataset.sig === sig) continue;
      slot.dataset.sig = sig;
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
        const topEl = N.createTileEl(top);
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
    }
  }

  Object.assign(N, {
    createTileEl,
    createBackTile,
    createWildEl,
    render,
    renderFans,
    renderDiscards,
  });
})();
