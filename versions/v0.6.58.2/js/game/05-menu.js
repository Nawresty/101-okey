/* ==========================================================
   game/05-menu.js — 4b: Ana menü, duraklat, onay, maç özeti
   ----------------------------------------------------------
   Yükleme sırası: 00-core → 05-menu → 10-rack.
   Bu dosya DOM olaylarını bağlar; oyun akışını başlatır.
   `?debug=1` otomatik başlar (testler buna bağlı).
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, dom, state } = N;

  let pendingConfirm = null;

  /* ---------- Görünüm ---------- */
  function setPlaying(on) {
    document.body.classList.toggle('is-playing', on);
    document.body.classList.toggle('is-start', !on);
  }

  function hidePause() {
    if (dom.pauseMenu) dom.pauseMenu.hidden = true;
    document.body.classList.remove('is-paused');
  }

  function showStartMenu() {
    hidePause();
    state.paused = true;
    dom.startMenu.hidden = false;
    setPlaying(false);
    const canContinue = !!state.started && !state.over;
    dom.menuContinueBtn.disabled = !canContinue;
    /* v0.6.58.2 (N1): innerHTML yerine metin + <small> düğümü. */
    dom.menuContinueBtn.textContent = 'Devam Et ';
    const small = document.createElement('small');
    small.textContent = canContinue
      ? `El ${state.match.hand}/${state.match.length}`
      : '—';
    dom.menuContinueBtn.appendChild(small);
    dom.menuNewBtn.focus({ preventScroll: true });
  }

  function hideStartMenu() {
    dom.startMenu.hidden = true;
    setPlaying(true);
  }

  /* ---------- Yeni oyun / devam ---------- */
  function newMatch() {
    N.clearTimers();
    state.players.forEach((player) => { player.score = 0; });
    state.match.hand = 1;
    state.matchComplete = false;
    state.matchHistory = [];
    state.dealer = 1;
    state.started = true;
    state.paused = false;
    state.over = false;
    hideStartMenu();
    hidePause();
    N.startRound();
  }

  function requestNewGame() {
    if (state.started && !state.over) {
      confirmThen(
        'Yeni oyun?',
        'Menüde bekleyen mevcut el silinecek. Devam etmek için "Vazgeç" de.',
        newMatch,
      );
      return;
    }
    newMatch();
  }

  function resumeTurn() {
    if (state.over || state.turn === HUMAN) {
      N.render();
      return;
    }
    if (state.phase === 'draw') N.aiDraw();
    else if (state.phase === 'discard') N.aiPlay();
  }

  function continueGame() {
    if (!state.started || state.over) return;
    hideStartMenu();
    hidePause();
    state.paused = false;
    resumeTurn();
  }

  /* ---------- Duraklat ---------- */
  function openPauseMenu() {
    if (!state.started || state.over) return;
    N.clearTimers();
    state.paused = true;
    dom.pauseSub.textContent = `El ${state.match.hand}/${state.match.length} · ${state.players[HUMAN].score} puan`;
    dom.pauseMenu.hidden = false;
    document.body.classList.add('is-paused');
    dom.pauseResumeBtn.focus({ preventScroll: true });
  }

  function closePauseMenu(resume) {
    hidePause();
    if (resume) {
      state.paused = false;
      resumeTurn();
    }
  }

  function requestRestart() {
    const doRestart = () => {
      state.dealer = N.nextIndex(state.dealer);
      hidePause();
      state.paused = false;
      state.started = true;
      N.startRound();
    };
    if (!state.over) {
      confirmThen(
        'Yeniden dağıt?',
        'Bu el yeniden dağıtılacak. Puanlar korunur.',
        doRestart,
      );
      return;
    }
    doRestart();
  }

  function requestExit() {
    confirmThen(
      'Ana menüye dön?',
      'El duraklatılır. "Devam Et" ile kaldığın yerden dönebilirsin.',
      () => {
        N.clearTimers();
        state.paused = true;
        closePauseMenu(false);
        setPlaying(false);
        showStartMenu();
      },
    );
  }

  /* ---------- Onay penceresi ---------- */
  function confirmThen(title, message, onYes) {
    pendingConfirm = typeof onYes === 'function' ? onYes : null;
    dom.confirmTitle.textContent = title;
    dom.confirmMsg.textContent = message;
    N.openModal(dom.confirmModal);
    dom.confirmYes.focus({ preventScroll: true });
  }

  function answerConfirm(ok) {
    const fn = pendingConfirm;
    pendingConfirm = null;
    N.closeModal(dom.confirmModal, true);
    if (ok && fn) fn();
  }

  /* ---------- Maç özeti ---------- */
  function renderMatchSummary() {
    const result = state.result;
    if (!result) return;
    const ranked = [...state.players].sort((a, b) => a.score - b.score);
    const top = ranked[0];
    const tied = ranked.filter((p) => p.score === top.score);
    dom.matchKicker.textContent = `${state.match.length} el tamamlandı`;
    dom.matchTitle.textContent =
      tied.length > 1
        ? `Berabere: ${tied.map((p) => p.name).join(', ')}`
        : `Maçı ${top.name} kazandı!`;

    const names = state.players.map((p) => p.name);
    const table = document.createElement('table');
    table.className = 'okey-match-table';
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    for (const label of ['El', 'Bitiş', ...names]) {
      const th = document.createElement('th');
      th.textContent = label;
      hr.appendChild(th);
    }
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for (const entry of state.matchHistory) {
      const tr = document.createElement('tr');
      const hand = document.createElement('td');
      hand.textContent = String(entry.hand);
      const type = document.createElement('td');
      type.textContent = N.FINISH_LABELS[entry.finishType] || entry.finishType;
      tr.append(hand, type);
      entry.deltas.forEach((delta) => {
        const td = document.createElement('td');
        td.textContent = `${delta > 0 ? '+' : ''}${delta}`;
        td.className = delta > 0 ? 'is-bad' : delta < 0 ? 'is-good' : '';
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }

    const totalRow = document.createElement('tr');
    totalRow.className = 'is-total';
    const totalLabel = document.createElement('td');
    totalLabel.colSpan = 2;
    totalLabel.textContent = 'Toplam';
    totalRow.appendChild(totalLabel);
    state.players.forEach((player) => {
      const td = document.createElement('td');
      td.textContent = String(player.score);
      td.className = player === top ? 'is-winner' : '';
      totalRow.appendChild(td);
    });
    tbody.appendChild(totalRow);
    table.appendChild(tbody);

    dom.matchTable.replaceChildren(table);
    N.openModal(dom.matchModal);
    dom.matchNewBtn.focus({ preventScroll: true });
  }

  function startNewMatch() {
    N.closeModal(dom.matchModal, true);
    newMatch();
  }

  function matchToMenu() {
    N.closeModal(dom.matchModal, true);
    state.paused = true;
    setPlaying(false);
    showStartMenu();
  }

  /* ---------- Bağlama ---------- */
  function bind() {
    if (!dom.startMenu) return;
    dom.menuBtn.addEventListener('click', openPauseMenu);
    dom.menuNewBtn.addEventListener('click', requestNewGame);
    dom.menuContinueBtn.addEventListener('click', continueGame);
    dom.menuRulesBtn.addEventListener('click', () => N.openModal(dom.rulesModal));
    dom.menuHowBtn.addEventListener('click', () => N.openModal(dom.howModal));
    dom.pauseResumeBtn.addEventListener('click', () => closePauseMenu(true));
    dom.pauseRestartBtn.addEventListener('click', requestRestart);
    dom.pauseMenuBtn.addEventListener('click', requestExit);
    dom.pauseRulesBtn.addEventListener('click', () => N.openModal(dom.rulesModal));
    dom.confirmYes.addEventListener('click', () => answerConfirm(true));
    dom.confirmNo.addEventListener('click', () => answerConfirm(false));
    dom.matchNewBtn.addEventListener('click', startNewMatch);
    dom.matchMenuBtn.addEventListener('click', matchToMenu);
    dom.howCloseBtn.addEventListener('click', () => N.closeModal(dom.howModal));

    dom.confirmModal.addEventListener('click', (event) => {
      if (event.target === dom.confirmModal) answerConfirm(false);
    });
    dom.howModal.addEventListener('click', (event) => {
      if (event.target === dom.howModal) N.closeModal(dom.howModal);
    });

    /* v0.6.58.2 (N2): Escape dinleyicisi 95-a11y'de de var. Buradaki yalnız
       MENÜYE özgü pencereleri kapatır; 95-a11y modal odak tuzağını yönetir.
       Çakışmayı önlemek için `defaultPrevented` kontrol edilir. */
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (!dom.confirmModal.hidden) { answerConfirm(false); return; }
      if (!dom.howModal.hidden) { N.closeModal(dom.howModal); return; }
      if (!dom.pauseMenu.hidden) { closePauseMenu(true); return; }
    });
  }

  /* ---------- Açılış ---------- */
  function boot() {
    const debug = /(?:\?|&)debug=1(?:&|$)/.test(window.location.search);
    if (debug) {
      state.started = true;
      state.paused = false;
      dom.startMenu.hidden = true;
      setPlaying(true);
      N.startRound();
      return;
    }
    showStartMenu();
  }

  Object.assign(N, {
    boot,
    showStartMenu,
    hideStartMenu,
    openPauseMenu,
    closePauseMenu,
    newMatch,
    requestNewGame,
    continueGame,
    requestRestart,
    requestExit,
    confirmThen,
    renderMatchSummary,
    startNewMatch,
  });

  bind();
})();
