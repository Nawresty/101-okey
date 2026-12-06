/* ==========================================================
   game/50-finish.js — El bitisi / puanlama
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { E, HUMAN, dom, state, FINISH_LABELS } = N;
  function finishRound(winnerIndex, plan, finishType = 'normal') {
    if (state.over) return;
    N.clearTimers();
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
      for (const meld of plan.melds) N.pushMeld(winnerIndex, meld);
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

    // 3c-2b: bitis animasyonu (son tas cope, kalan perlere) — modal SONRA acilir
    const FD = N.flipDurations || {};
    const moveDur = FD.move || 400;
    const winnerKey = state.players[winnerIndex] ? state.players[winnerIndex].key : 'you';
    N.animHint = {
      to: dom.discards[winnerKey],
      duration: moveDur,
      scale: true,
      stagger: 20,
      maxStagger: 300,
    };
    N.render();

    const reduced = typeof N.prefersReducedMotion === 'function' && N.prefersReducedMotion();
    if (reduced) N.showResult();
    else N.schedule(N.showResult, moveDur + 120);
  }

  function endDryRound() {
    if (state.over) return;
    N.clearTimers();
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
    N.render();
    N.showResult();
  }

  function renderScores() {
    const score = state.players[HUMAN].score;
    const prev = N.M.lastScore;
    dom.scoreChip.textContent = `${score} puan`;
    dom.handChip.textContent = `El ${state.match.hand}/${state.match.length}`;

    /* 3c-3: skor degistiyse pop + yon rengi */
    if (typeof prev === 'number' && prev !== score) {
      const cls = score < prev ? 'is-score-down' : 'is-score-up';
      dom.scoreChip.classList.remove('is-score-up', 'is-score-down', 'is-pop');
      void dom.scoreChip.offsetWidth;
      dom.scoreChip.classList.add(cls);
      window.setTimeout(() => dom.scoreChip.classList.remove(cls), 1000);
    }
    N.M.lastScore = score;
  }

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
      for (const meld of result.melds) rows.appendChild(N.createMeldRow(meld));
      dom.resultMelds.appendChild(rows);
    }

    if (!matchOver && result.discard) {
      const label = document.createElement('p');
      label.className = 'result-discard';
      label.textContent = 'Son atılan taş';
      dom.resultMelds.appendChild(label);
      const wrap = document.createElement('div');
      wrap.className = 'result-discard-tile';
      wrap.appendChild(N.createTileEl(result.discard));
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
    N.openModal(dom.resultModal);
    dom.newRoundBtn.focus({ preventScroll: true });
  }


  Object.assign(N, {
    finishRound,
    endDryRound,
    renderScores,
    showResult,
  });
})();
