/* ==========================================================
   game/70-melds-grid.js — Masa per izgarasi
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { dom, state, SERIES_COLS, PAIR_COLS, MELD_ROWS, SERIES_SLOTS, PAIR_SLOTS, MELD_ROWS_FIT, MELD_TOTAL_SLOTS_W, MELD_RATIO } = N;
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

    /* v0.6.58.1 (B1): TEK delege listener.
       Eskiden `renderMelds` her çalıştığında satıra yeni `click` listener
       ekleniyordu (3 render → tıklama 3 kez işleniyordu). */
    for (const gridEl of [dom.seriesGrid, dom.pairsGrid]) {
      if (!gridEl || gridEl.dataset.delegated === '1') continue;
      gridEl.dataset.delegated = '1';
      gridEl.addEventListener('click', (event) => {
        const rowEl = event.target.closest('.meld-row');
        if (!rowEl || !gridEl.contains(rowEl)) return;
        const raw = rowEl.dataset.meld;
        if (raw === undefined) return;
        N.onMeldClick(Number(raw));
      });
    }
  }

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

  /* v0.6.5: hedef vurgusunu DOM'u yeniden kurmadan güncelle. */
  function syncMeldTargets() {
    for (const gridEl of [dom.seriesGrid, dom.pairsGrid]) {
      if (!gridEl) continue;
      for (const rowEl of gridEl.querySelectorAll('.meld-row')) {
        const index = Number(rowEl.dataset.meld);
        const isTarget = Number.isFinite(index) && state.meldTargets.includes(index);
        rowEl.classList.toggle('is-target', isTarget);
      }
    }
  }

  function renderMelds() {
    /* v0.6.2: per yapısı değişmediyse DOM'u yeniden kurma (her render'da
       416 yuvanın yeniden çizilmesini önler). */
    /* v0.6.5 DÜZELTME: `meldTargets` ve `pairAreaOwner` imzaya DAHİL EDİLMEMELİ.
       Edilince her taş seçiminde/atışında imza değişiyor, tüm ızgara yeniden
       kuruluyor, bütün per taşları yeni DOM düğümü oluyor ve FLIP hepsini
       "yeni taş" sanıp uçuruyordu ("tüm taşlar hedefe doğru animasyona giriyor").
       Hedef vurgusu artık yalnızca class ile güncellenir. */
    const sig = state.melds
      .map((m) => `${m.id}:${m.kind}:${m.slots.map((sl) => (sl.tile ? sl.tile.id : '_')).join(',')}`)
      .join('|') + `#${state.melds.length}`;
    if (sig === state.meldsSig) {
      syncMeldTargets();
      return;
    }
    state.meldsSig = sig;

    N.clearGrid(dom.seriesGrid);
    N.clearGrid(dom.pairsGrid);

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
      const rowEl = N.meldRowEl(gridEl, col, row);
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
        : N.meldRowCells(meld);

      for (const cell of cells) {
        const slotEl = rowEl.children[cell.index];
        if (!slotEl) continue;
        slotEl.classList.add('is-filled');
        slotEl.appendChild(cell.slot?.tile ? N.createTileEl(cell.slot.tile) : N.createWildEl());
      }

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
        const rowEl = N.meldRowEl(dom.pairsGrid, col, row);
        if (rowEl) rowEl.classList.add('is-target');
      }
    }
  }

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
      tiles.appendChild(slot.tile ? N.createTileEl(slot.tile, { small: true }) : N.createWildEl());
    }
    row.appendChild(tiles);
    return row;
  }


  Object.assign(N, {
    buildMeldGrids,
    fitMeldGrid,
    syncMeldTargets,
    meldRowCells,
    meldRowEl,
    clearGrid,
    renderMelds,
    createMeldRow,
  });
})();
