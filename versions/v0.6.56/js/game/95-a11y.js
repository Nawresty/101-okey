/* ==========================================================
   game/95-a11y.js — v0.6.0 (4f) erişilebilirlik
   ----------------------------------------------------------
   • aria-live duyuruları (kuyruk + throttle)
   • modal odak tuzağı + odak dönüşü
   • ıstakada klavye gezinme + kısayollar
   • seçim / sürükleme / bağlam menüsü korumaları
   • çift tetikleme kilidi
   90-ui-misc ve 60-tiles-ui'den SONRA yüklenir.
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, dom, state } = N;

  /* ---------------- 1) Duyurular ---------------- */
  const live = document.getElementById('okeyLive');
  let queue = [];
  let lastSpokenAt = 0;
  let lastMsg = '';
  let speaking = null;

  function announce(text, force) {
    const msg = String(text || '').trim();
    if (!msg || !live) return;
    if (!force && msg === lastMsg) return;
    queue.push(msg);
    if (queue.length > 6) queue = queue.slice(-6);
    flush();
  }

  function flush() {
    if (speaking || !queue.length) return;
    const now = Date.now();
    const wait = Math.max(0, 900 - (now - lastSpokenAt));
    if (wait) {
      window.setTimeout(flush, wait);
      return;
    }
    const msg = queue.shift();
    lastSpokenAt = now;
    lastMsg = msg;
    speaking = msg;
    live.textContent = msg;
    window.setTimeout(() => {
      speaking = null;
      flush();
    }, 700);
  }

  // Sıra/durum metni ve toast değişimlerini otomatik duyur
  function observeText(el) {
    if (!el) return;
    let prev = el.textContent;
    const obs = new MutationObserver(() => {
      const now = el.textContent;
      if (now !== prev) {
        prev = now;
        announce(now);
      }
    });
    obs.observe(el, { childList: true, characterData: true, subtree: true });
  }
  observeText(dom.status);
  observeText(dom.okey-toast);

  /* ---------------- 2) Odak tuzağı ---------------- */
  const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]),' +
    ' textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  let trap = null;
  let lastFocus = null;

  const origOpen = N.openModal;
  const origClose = N.closeModal;

  function focusables(root) {
    return [...root.querySelectorAll(FOCUSABLE)].filter(
      (el) => el.offsetParent !== null || el === document.activeElement,
    );
  }

  N.openModal = function openModalTrapped(modal) {
    if (typeof origOpen === 'function') origOpen(modal);
    if (!modal) return;
    lastFocus = document.activeElement;
    trap = modal;
    const list = focusables(modal);
    const target = list[0] || modal;
    if (target && target.focus) {
      window.setTimeout(() => target.focus({ preventScroll: true }), 30);
    }
  };

  N.closeModal = function closeModalTrapped(modal, immediate) {
    if (typeof origClose === 'function') origClose(modal, immediate);
    if (trap === modal) {
      trap = null;
      if (lastFocus && lastFocus.isConnected && lastFocus.focus) {
        lastFocus.focus({ preventScroll: true });
      }
      lastFocus = null;
    }
  };

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || !trap || trap.hidden) return;
    const list = focusables(trap);
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ---------------- 3) Klavye gezinme ---------------- */
  function rackTiles() {
    return [...dom.rack.querySelectorAll('.rack-slot .tile')];
  }

  function tileInfo(el) {
    return el ? el.getAttribute('aria-label') || 'taş' : 'taş';
  }

  let keepRackFocus = false;

  function syncRoving() {
    const tiles = rackTiles();
    if (!tiles.length) return;
    const selected = tiles.find((el) => el.classList.contains('is-selected'));
    const target = selected || tiles[0];
    /* Odak, render sonrası yok olan taşta kalmasın: seçim yaptıysak
       yeni seçili taşa odağı taşı. */
    const lostFocus = document.activeElement === document.body || document.activeElement === null;
    if ((keepRackFocus || lostFocus) && selected && !trap) {
      selected.focus({ preventScroll: true });
    }
    for (const el of tiles) {
      el.tabIndex = el === target ? 0 : -1;
      el.setAttribute('role', 'button');
      const base = tileInfo(el).replace(/, seçili$/, '');
      el.setAttribute('aria-label', el === target && selected ? `${base}, seçili` : base);
      el.setAttribute('aria-pressed', el.classList.contains('is-selected') ? 'true' : 'false');
    }
  }

  // render sonrası roving'i güncelle
  const origRender = N.render;
  N.render = function renderWithA11y(opts) {
    const out = typeof origRender === 'function' ? origRender(opts) : undefined;
    syncRoving();
    return out;
  };

  dom.rack.addEventListener('keydown', (event) => {
    const tile = event.target.closest && event.target.closest('.tile');
    if (!tile) return;
    const tiles = rackTiles();
    const i = tiles.indexOf(tile);
    if (i < 0) return;

    const move = (next) => {
      event.preventDefault();
      const target = tiles[(next + tiles.length) % tiles.length];
      if (target) target.focus();
    };

    if (event.key === 'ArrowRight') move(i + 1);
    else if (event.key === 'ArrowLeft') move(i - 1);
    else if (event.key === 'ArrowDown') move(i + 17);
    else if (event.key === 'ArrowUp') move(i - 17);
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      keepRackFocus = true;
      tile.click();
      announce(`${tileInfo(tile)} seçildi`);
      syncRoving();
      const sel = dom.rack.querySelector('.tile.is-selected');
      if (sel) sel.focus({ preventScroll: true });
      keepRackFocus = false;
    } else if (event.key === 'Escape') {
      N.humanEscape && N.humanEscape();
    }
  });

  /* ---------------- 4) Kısayollar ---------------- */
  function typing(event) {
    const el = event.target;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || typing(event)) return;
    if (trap) return; // modal açıkken kısayol yok
    const key = event.key.toLowerCase();
    if (key === 'd') { event.preventDefault(); N.humanDraw('deck'); }
    else if (key === 'a') { event.preventDefault(); if (N.myPlayer().opened) N.humanAddMelds(); else N.humanOpen(); }
    else if (key === 'i') { event.preventDefault(); N.humanProcessAll(); }
    else if (key === 's') { event.preventDefault(); N.arrangeRack('runs'); N.render(); }
    else if (key === 'p') { event.preventDefault(); N.humanPairOpen(); }
    else if (key === 'escape') { event.preventDefault(); N.humanEscape && N.humanEscape(); }
  });

  // Seçimi temizle (Esc)
  function humanEscape() {
    if (state.selectedId === null && !state.meldTargets.length) return;
    state.selectedId = null;
    state.meldTargets = [];
    N.render();
    announce('Seçim iptal edildi');
  }
  N.humanEscape = humanEscape;

  /* ---------------- 5) Etkileşim korumaları ---------------- */
  // Hayalet resim/taş sürükleme
  document.addEventListener('dragstart', (event) => {
    const el = event.target;
    if (el && (el.closest('.tile') || el.tagName === 'IMG')) event.preventDefault();
  });

  // Uzun basma / sağ tık: yalnızca oyun yüzeyinde engelle
  for (const el of [dom.rack, dom.seriesGrid, dom.pairsGrid, dom.discards.you]) {
    if (!el) continue;
    el.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  // Çift tetikleme kilidi (alt bar düğmeleri)
  const guardLast = new WeakMap();
  document.addEventListener('click', (event) => {
    const btn = event.target.closest && event.target.closest('.bottombar .okey-btn, .icon-btn');
    if (!btn) return;
    const now = Date.now();
    const prev = guardLast.get(btn) || 0;
    if (now - prev < 250) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    guardLast.set(btn, now);
  }, true);

  /* ---------------- 6) Masa özeti (ekran okuyucu) ---------------- */
  function tableSummary() {
    const series = state.melds.filter((m) => m.kind === 'run' || m.kind === 'set').length;
    const pairs = state.melds.filter((m) => m.kind === 'pair').length;
    return `Masada ${series} seri, ${pairs} çift var.`;
  }
  N.tableSummary = tableSummary;

  Object.assign(N, { announce, syncRoving });
})();
