/* ==========================================================
   game/45-drag.js — 4d: sürükle-bırak çekirdeği
   ----------------------------------------------------------
   Pointer Events (fare + dokunma). 40-human'dan SONRA yüklenir.
   - Istaka içi taşıma (yuva takası)
   - Per satırına / çift alanına bırakma
   - Kendi çöpüne bırakma (atış)
   - Geri Bırak kopyasını çöpe sürükleme
   Tıkla-seç → hedefe tık akışı KORUNUR.
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, dom, state } = N;

  const THRESHOLD = 6; // px: altında tık sayılır
  let drag = null;

  function tileName(id) {
    const me = N.myPlayer();
    const tile = me.hand.find((t) => t.id === id);
    return tile ? E.tileName(tile, state.okey) : 'taş';
  }

  function sourceSlot(index) {
    const el = dom.rack.children[index];
    return el ? el.querySelector('.tile') : null;
  }

  function startDrag(event, kind, tileId, srcIndex) {
    const srcEl = kind === 'return'
      ? document.querySelector('#retTile .tile') || dom.returnBtn
      : sourceSlot(srcIndex);
    if (!srcEl) return;
    const rect = srcEl.getBoundingClientRect();
    /* v0.6.55: KLON YOK. Taşın KENDİSİ sürükleniyor.
       Eskiden klon (`drag-ghost`) oluşturulup asıl taş soluklaştırılıyordu;
       kullanıcı "yerinde saydam kopya kalıyor" görüyordu. Artık asıl element
       `position: fixed` ile imleci takip eder; bırakınca yeni yuvasına
       animasyonsuz oturur. */
    const ghost = srcEl;
    ghost.classList.add('drag-ghost', 'is-dragging-source');
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    ghost.style.left = `${rect.left}px`;
    ghost.style.top = `${rect.top}px`;
    document.body.classList.add('is-dragging');

    drag = {
      kind, tileId, srcIndex, ghost, srcEl,
      origin: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
      startX: event.clientX, startY: event.clientY,
      pointerId: event.pointerId,
      prevSelected: state.selectedId,
      startedAt: Date.now(),
      /* son imleç konumu: bırakınca animasyon gerekirse buradan başlar */
      lastX: event.clientX,
      lastY: event.clientY,
    };
    moveGhost(event.clientX, event.clientY, ghostOffsetY(event));
    highlightTargets();
  }

  /* v0.6.54: dokunmada parmak taşı kapatır → hayaleti ~34 px yukarı taşı.
     Fare için ofset yok (imleç zaten ince). */
  function ghostOffsetY(event) {
    return event && event.pointerType === 'touch' ? -34 : 0;
  }

  function moveGhost(x, y, offsetY) {
    if (!drag) return;
    drag.lastX = x;
    drag.lastY = y;
    const { x: ox, y: oy, w, h } = drag.origin;
    /* v0.6.53 DÜZELTME: ghost'un `left/top` değeri zaten taşın ekran konumu
       (origin.x/origin.y). Translate'e ham clientX/clientY vermek konumu
       İKİ KEZ ekliyordu: taş, imlecin origin.x kadar sağında ve origin.y kadar
       altında kalıyordu. Fare yukarı çekilince taş ekranın altından çıkıyordu.
       Doğrusu: imleç - kaynak konum (ghost merkezini imlece oturt). */
    const dx = x - ox - w / 2;
    const dy = y - oy - h / 2 + (offsetY || 0);
    drag.ghost.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`;
  }

  function clearHighlights() {
    for (const el of document.querySelectorAll('.is-drag-target')) {
      el.classList.remove('is-drag-target');
    }
  }

  function highlightTargets() {
    if (!drag) return;
    clearHighlights();
    if (drag.kind === 'return') {
      dom.discards.you.classList.add('is-drag-target');
      return;
    }
    const me = N.myPlayer();
    const tile = me.hand.find((t) => t.id === drag.tileId);
    if (!tile || !N.canAct()) return;
    state.selectedId = drag.tileId;
    N.updateMeldTargets();
    for (const index of state.meldTargets) {
      if (index === -1) {
        const row = document.querySelector('#pairsGrid .meld-row:not(.is-meld)');
        if (row) row.classList.add('is-drag-target');
      } else {
        const row = document.querySelector(`.meld-row[data-meld="${index}"]`);
        if (row) row.classList.add('is-drag-target');
      }
    }
    if (!E.isRealOkey(tile, state.okey)) dom.discards.you.classList.add('is-drag-target');
  }

  /* v0.6.55: sürüklenen element KLON DEĞİL, taşın kendisi.
     Bu yüzden temizlik `remove()` değil, sınıf/stil sıfırlamadır; elementi
     `render()` zaten yeni yuvasına taşımış olabilir. */
  function resetDraggedElement(el) {
    if (!el) return;
    el.classList.remove('drag-ghost', 'is-dragging-source');
    el.style.position = '';
    el.style.left = '';
    el.style.top = '';
    el.style.width = '';
    el.style.height = '';
    el.style.transform = '';
    el.style.opacity = '';
    el.style.transition = '';
  }

  function finishDrag(commit) {
    if (!drag) return;
    const d = drag;
    drag = null;
    clearHighlights();
    document.body.classList.remove('is-dragging');

    if (commit) {
      /* Bırakma başarılı: taş yeni yuvasında ve `render()` ile yeniden
         oluşturulmuş olabilir; sürükleme sınıflarını temizle. */
      resetDraggedElement(d.ghost);
      if (d.srcEl !== d.ghost) resetDraggedElement(d.srcEl);
      return;
    }

    // İptal: taşı kaynak konumuna yumuşakça geri gönder
    resetDraggedElement(d.ghost);
    if (d.ghost && d.ghost.isConnected) {
      d.ghost.style.transition = 'transform 160ms ease';
      d.ghost.style.transform = 'translate(0px, 0px) scale(1)';
      window.setTimeout(() => resetDraggedElement(d.ghost), 170);
    }
    if (d.kind === 'rack') state.selectedId = d.prevSelected;
    N.updateMeldTargets();
  }

  /* v0.6.54: TOLERANSLI BIRAKMA.
     Eski sürüm tek noktaya (`elementFromPoint`) bakıyordu. Yuvalar 22×31 px ve
     aralarında 2 px boşluk var; bu yüzden bırakmak "milimetrik isabet"
     gerektiriyordu. Artık:
       1) doğrudan isabet varsa onu kullan (hızlı yol),
       2) yoksa imlece EN YAKIN hedefi bul (eşik: DROP_TOLERANCE px).
     "En yakın" seçildiği için komşu yuvalarla çakışmaz. */
  const DROP_TOLERANCE = 34; // px — yuva genişliği 22, yüksekliği 31

  function directTarget(el) {
    if (!el) return null;
    if (el.closest('#discardYou')) return { type: 'discard' };
    const meldRow = el.closest('.meld-row');
    if (meldRow) {
      if (meldRow.dataset.meld !== undefined) {
        return { type: 'meld', index: Number(meldRow.dataset.meld) };
      }
      if (meldRow.closest('#pairsGrid')) return { type: 'meld', index: -1 };
    }
    const slot = el.closest('.rack-slot');
    if (slot && el.closest('#rack')) return { type: 'rack', index: Number(slot.dataset.index) };
    return null;
  }

  function nearestTarget(x, y, tolerance) {
    let best = null;
    let bestDist = Infinity;

    const consider = (rect, make) => {
      if (!rect || rect.width === 0 || rect.height === 0) return;
      /* kutuya olan mesafe (kutu içindeyse 0) — kenara yakınlık ödüllendirilir */
      const dx = Math.max(rect.left - x, 0, x - rect.right);
      const dy = Math.max(rect.top - y, 0, y - rect.bottom);
      const dist = Math.hypot(dx, dy);
      if (dist < bestDist) {
        bestDist = dist;
        best = make();
      }
    };

    // Öncelik sırası: çöp alanı (geniş) → meld satırı → rack yuvası
    const discard = document.getElementById('discardYou');
    if (discard) consider(discard.getBoundingClientRect(), () => ({ type: 'discard' }));

    for (const row of document.querySelectorAll('.meld-row')) {
      const index = row.dataset.meld;
      if (index === undefined) continue;
      consider(row.getBoundingClientRect(), () => ({ type: 'meld', index: Number(index) }));
    }
    const emptyPairRow = document.querySelector('#pairsGrid .meld-row:not(.is-meld)');
    if (emptyPairRow) {
      consider(emptyPairRow.getBoundingClientRect(), () => ({ type: 'meld', index: -1 }));
    }

    const rack = document.getElementById('rack');
    if (rack) {
      for (const slot of rack.querySelectorAll('.rack-slot')) {
        consider(slot.getBoundingClientRect(), () => ({
          type: 'rack',
          index: Number(slot.dataset.index),
        }));
      }
    }

    if (best && bestDist <= tolerance) return best;
    return null;
  }

  function dropTargetAt(x, y) {
    const direct = directTarget(document.elementFromPoint(x, y));
    if (direct) return direct;
    return nearestTarget(x, y, DROP_TOLERANCE);
  }

  /* v0.6.58.1 (B3): bırakılan taşa `is-settling` sınıfı (CSS'te hazır). */
  function settleTileAt(index) {
    const slot = dom.rack.children[index];
    const el = slot && slot.querySelector('.tile');
    if (!el) return;
    el.classList.add('is-settling');
    window.setTimeout(() => el.classList.remove('is-settling'), 180);
  }

  function commitDrop(target) {
    if (!drag || !target) return false;

    if (drag.kind === 'return') {
      if (target.type !== 'discard') return false;
      N.humanReturnTaken();
      return true;
    }

    if (target.type === 'rack') {
      if (drag.srcIndex === target.index) return false;
      const a = state.rackSlots[drag.srcIndex];
      const b = state.rackSlots[target.index];
      if (a == null) return false;
      state.rackSlots[target.index] = a;
      state.rackSlots[drag.srcIndex] = b;
      /* v0.5.0: dizilim değişti → açma planı ve canlı puan yeniden hesaplanmalı.
         v0.6.58.1 (B3): `animHint` YOK → taş bırakıldığı yuvaya ANINDA oturur
         (v0.6.55 kararı geri getirildi; arada kaybolmuştu). */
      N.refreshPlans();
      N.render();
      settleTileAt(target.index);
      return true;
    }

    if (target.type === 'meld') {
      state.selectedId = drag.tileId;
      N.updateMeldTargets();
      if (!state.meldTargets.includes(target.index)) {
        N.rejectFlash(
          document.querySelector(`.meld-row[data-meld="${target.index}"]`) || dom.seriesGrid,
        );
        return false;
      }
      N.onMeldClick(target.index);
      return true;
    }

    if (target.type === 'discard') {
      state.selectedId = drag.tileId;
      const me = N.myPlayer();
      const tile = me.hand.find((t) => t.id === drag.tileId);
      const taken = state.takenFromDiscard;
      const unusedTaken = !!taken && !taken.used;
      const plan = state.finishPlan;
      const canFinish = !!tile && (me.opened || N.nobodyOpened()) && !unusedTaken;
      /* v0.6.58.1: okey atarak bitiş de SÜRÜKLEYEREK yapılabilir.
         Hangi taş atılıyorsa bitiş türünü o belirler (B25). */
      if (canFinish && plan) {
        if (plan.discard && plan.discard.id === tile.id) {
          N.humanFinish(plan);
          return true;
        }
        if (plan.okeyPlan && plan.okeyPlan.discard.id === tile.id) {
          N.humanFinish(plan.okeyPlan);
          return true;
        }
      }
      N.humanDiscard();
      return true;
    }
    return false;
  }

  /* ---------- Olaylar ---------- */
  dom.rack.addEventListener('pointerdown', (event) => {
    suppressUntil = 0;
    if (event.button !== undefined && event.button !== 0) return;
    if (state.over || state.paused) return;
    const tileEl = event.target.closest('.tile');
    const slot = tileEl && tileEl.closest('.rack-slot');
    if (!tileEl || !slot) return;
    const index = Number(slot.dataset.index);
    const tileId = state.rackSlots[index];
    if (tileId == null) return;
    drag = {
      pending: true, kind: 'rack', tileId, srcIndex: index,
      startX: event.clientX, startY: event.clientY, pointerId: event.pointerId,
      srcEl: tileEl, prevSelected: state.selectedId, ghost: null, origin: null,
    };
  });

  /* v0.6.58.1 (B7): DESTEDEN ve ÇÖPTEN sürükleyerek çekme.
     Dokun/tıkla zaten çalışıyordu; sürükleme jesti eklendi.
     Eşik aşılınca doğrudan çekilir (taş zaten ıstakaya uçar). */
  function bindDrawSource(el, source) {
    if (!el) return;
    el.addEventListener('pointerdown', (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      if (state.over || state.paused) return;
      if (state.turn !== N.HUMAN || state.phase !== 'draw') return;
      drag = {
        pending: true, kind: 'draw', source,
        startX: event.clientX, startY: event.clientY,
        pointerId: event.pointerId, srcEl: el, prevSelected: state.selectedId,
        ghost: null, origin: null, tileId: null, srcIndex: -1,
      };
    });
  }
  bindDrawSource(dom.drawPile, 'deck');
  bindDrawSource(
    dom.discards[state.players[N.prevIndex(N.HUMAN)].key],
    'discard',
  );

  dom.returnBtn.addEventListener('pointerdown', (event) => {
    suppressUntil = 0;
    if (event.button !== undefined && event.button !== 0) return;
    const t = state.takenFromDiscard;
    if (!t || state.over || state.paused) return;
    drag = {
      pending: true, kind: 'return', tileId: t.tile.id, srcIndex: -1,
      startX: event.clientX, startY: event.clientY, pointerId: event.pointerId,
      srcEl: null, prevSelected: state.selectedId, ghost: null, origin: null,
    };
  });

  document.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (drag.pending) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.hypot(dx, dy) < THRESHOLD) return;
      if (drag.kind === 'draw') {
        /* Sürükleme jestiyle çek: kaynak deste veya sol çöp. */
        const source = drag.source;
        drag = null;
        suppressUntil = Date.now() + 250;
        N.humanDraw(source);
        return;
      }
      const kind = drag.kind;
      const tileId = drag.tileId;
      const index = drag.srcIndex;
      drag = null;
      startDrag(event, kind, tileId, index);
      return;
    }
    moveGhost(event.clientX, event.clientY, ghostOffsetY(event));
  });

  document.addEventListener('pointerup', (event) => {
    if (!drag) return;
    if (drag.pending) { drag = null; return; }
    const target = dropTargetAt(event.clientX, event.clientY);
    const ok = commitDrop(target);
    /* v0.6.54: geçersiz bırakmada kısa titreşim (yalnız destekleyen cihazlarda) */
    if (!ok && navigator.vibrate) {
      try { navigator.vibrate(25); } catch (err) { /* yok say */ }
    }
    suppressUntil = Date.now() + 250;
    finishDrag(ok);
  });

  document.addEventListener('pointercancel', () => {
    if (!drag) return;
    if (drag.pending) { drag = null; return; }
    suppressUntil = Date.now() + 250;
    finishDrag(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drag && !drag.pending) {
      suppressUntil = Date.now() + 250;
      finishDrag(false);
    }
  });

  /* Sürükleme sonrası gelen sentetik tıklama seçim yapmasın.
     v0.5.0 düzeltmesi: yalnızca sürüklemenin hemen ardından gelen tıklama
     yutulur. Yeni bir pointerdown bastırmayı sıfırlar; böylece sonraki
     gerçek tıklamalar (ör. "Geri Al") engellenmez. */
  let suppressUntil = 0;

  document.addEventListener('pointerdown', () => {
    suppressUntil = 0;
  }, true);

  document.addEventListener('click', (event) => {
    if (!suppressUntil || Date.now() > suppressUntil) return;
    suppressUntil = 0;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  N.dragDrop = {
    get active() { return !!(drag && !drag.pending); },
    THRESHOLD,
    /* v0.6.54: testler ve teşhis için toleranslı hedef bulucu */
    dropTargetAt,
    DROP_TOLERANCE,
  };
})();
