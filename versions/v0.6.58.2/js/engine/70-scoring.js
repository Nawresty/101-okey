/* ==========================================================
   engine/70-scoring.js — Puanlama
   ========================================================== */
(() => {
  'use strict';
  const NS = (window.OkeyEngine = window.OkeyEngine || {});
  const { TEAMS, isRealOkey } = NS;

  const FINISH_TABLE = {
    normal: { own: -101, openedMul: 1, unopened: 202, pairMul: 2 },
    okey: { own: -202, openedMul: 2, unopened: 404, pairMul: 4 },
    ciftten: { own: -202, openedMul: 2, unopened: 404, pairMul: 4 },
    cifttenOkey: { own: -404, openedMul: 4, unopened: 808, pairMul: 8 },
    elden: { own: -202, openedMul: 2, unopened: 404, pairMul: 4 },
    eldenOkey: { own: -404, openedMul: 4, unopened: 808, pairMul: 8 },
    dry: { own: 0, openedMul: 1, unopened: 202, pairMul: 2 },
  };

  function handSum(player, okey) {
    let sum = 0;
    for (const tile of player.hand) {
      sum += tile.num || 0;
      /* v0.6.58.1: +101 yalnız GERÇEK okey için.
         Sahte okey (★) gösterge+1'in yerini dolduran normal taştır;
         elde kalınca yalnız sayısı yazılır (kullanıcı kuralı). */
      if (!tile.fake && isRealOkey(tile, okey)) sum += 101;
    }
    return sum;
  }

  function scoreHand({ players, winnerIndex, okey, finishType = 'normal' }) {
    const table = FINISH_TABLE[finishType] || FINISH_TABLE.normal;
    const winnerTeam = winnerIndex >= 0 ? TEAMS[winnerIndex] : null;
    return players.map((player, index) => {
      if (winnerIndex >= 0 && index === winnerIndex) {
        return { delta: table.own, reason: 'Eli bitirdi' };
      }
      if (winnerTeam !== null && TEAMS[index] === winnerTeam) {
        return { delta: 0, reason: 'Eşi bitirdi' };
      }
      if (!player.opened) {
        return { delta: table.unopened, reason: 'Elini açmadı' };
      }
      const pairOpened = player.openedType === 'pairs';
      const mul = pairOpened ? table.pairMul : table.openedMul;
      return {
        delta: handSum(player, okey) * mul,
        reason: pairOpened ? 'Çift açtı' : 'Elde kalan taşlar',
      };
    });
  }

  function scoreRound(args) {
    return scoreHand({ ...args, finishType: args.finishType || args.mode || 'normal' });
  }


  Object.assign(NS, {
    FINISH_TABLE,
    handSum,
    scoreHand,
    scoreRound,
  });
})();
