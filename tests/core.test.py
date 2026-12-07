"""Cekirdek kurallar / akis testleri."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES
from playwright.sync_api import sync_playwright

ERRS = []

SETUP = """(o) => {
  const D = window.__okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n);
  D.clearTimers(); const st = D.state;
  st.over = false; st.okey = o.okey || { color: 'black', num: 13 }; st.gosterge = t('black',12);
  st.discards = [[],[],[],[]]; st.turn = o.turn || 0; st.phase = o.phase || 'discard';
  st.isFirstMove = false; st.selectedId = null; st.meldTargets = [];
  st.undo = null; st.takenFromDiscard = null; st.pairAreaOwner = o.pairAreaOwner ?? null;
  st.players.forEach((p) => { p.opened = false; p.openedType = null; p.hand = [t('yellow',1)]; p.score = 0; });
  st.melds = (o.melds || []).map((m, i) => ({ id: i+1, owner: m.owner || 0, addedBy: m.owner || 0,
    kind: m.kind || 'run', color: m.color, start: 0, end: 0,
    slots: m.slots.map((s) => ({ color: s.c, num: s.n,
      tile: s.tile ? t(s.tile[0], s.tile[1]) : t(s.c, s.n), wild: !!s.wild })) }));
  D.setHand(0, o.hand.map(([c,n]) => t(c,n)));
  if (o.opened) { st.players[0].opened = true; st.players[0].openedType = o.openedType || 'normal'; }
  if (o.deck) st.deck = o.deck.map(([c,n]) => t(c,n));
  else { st.deck = []; for (let i=0;i<24;i++) st.deck.push(t('red',1+(i%13))); }
  st.deckDrawnEmpty = false;
  if (o.discard1) st.discards[1] = o.discard1.map(([c,n]) => t(c,n));
  ['resultModal','finishModal','rulesModal'].forEach((id) => { document.getElementById(id).hidden = true; });
  st.rackLayout = 'runs'; st.rackSlots = new Array(34).fill(null);
  if (o.arrange !== false) D.arrangeRack('runs'); else D.syncRackSlots();
  D.refreshPlans(); D.render();
}"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width':844,'height':390})
    pg.on('pageerror', lambda e: ERRS.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1300)
    pg.evaluate("() => window.__okeyDebug.setDelays(0,0,0)")

    print("\n[1] Yukleme / sozlesme")
    chk("JS hatasi yok", not ERRS, ERRS[:2])
    chk("motor API 37", pg.evaluate("() => Object.keys(window.OkeyEngine).length") == 37)
    chk("OkeyGame API hazır", pg.evaluate("""() => { const N = window.OkeyGame;
        return ['boot','renderMatchSummary','startRound','arrangeRack','humanFinish']
          .every((k) => typeof N[k] === 'function') && Object.keys(N).length >= 110; }"""))
    d0 = pg.evaluate("""() => ({slots: document.querySelectorAll('.meld-slot').length,
        rack: document.querySelectorAll('.rack-slot').length})""")
    chk("416 masa yuvasi / 34 istaka", d0['slots'] == 416 and d0['rack'] == 34, d0)
    chk("dagitim: starter 22 digerleri 21", pg.evaluate("""() => {
        const s = __okeyDebug.state; const c = s.players.map(p => p.hand.length);
        return c.filter(x => x === 22).length === 1 && c.filter(x => x === 21).length === 3;
    }"""))

    print("\n[2] Seri Diz = Ac (set + run)")
    handA = [["red",10],["red",11],["red",12],["blue",7],["yellow",7],["black",7],
             ["black",5],["black",6],["black",7],["yellow",9],["yellow",10],["yellow",11],["yellow",2]]
    pg.evaluate(SETUP, {"hand": handA, "phase": "discard"})
    pg.evaluate("() => document.getElementById('sortRunsBtn').click()"); pg.wait_for_timeout(400)
    cl = pg.evaluate("""() => { const D=__okeyDebug,E=D.engine,me=window.OkeyGame.myPlayer();
        return E.readRackClusters(D.state.rackSlots, me.hand, D.state.okey, D.state.rackLayout)
          .filter(c=>c.valid).map(c=>c.kind); }""")
    chk("4 gecerli per (1 set + 3 run)", len(cl) == 4 and cl.count('set') == 1 and cl.count('run') == 3, cl)
    pg.evaluate("() => window.OkeyGame.humanOpen()"); pg.wait_for_timeout(500)
    op = pg.evaluate("() => ({opened: __okeyDebug.state.players[0].opened, melds: __okeyDebug.state.melds.length, score: __okeyDebug.state.players[0].openingTotal})")
    chk("Acilis 4 per / >=101", op['opened'] and op['melds'] == 4 and op['score'] >= 101, op)

    print("\n[3] Cift acma")
    pairs = [["red",1],["red",1],["red",2],["red",2],["red",3],["red",3],["red",4],["red",4],["red",5],["red",5],["yellow",9]]
    pg.evaluate(SETUP, {"hand": pairs, "phase": "discard"})
    # v0.5.0 (S1): çift açma da ıstaka diziliminden okunur
    pg.evaluate("() => document.getElementById('sortPairsBtn').click()"); pg.wait_for_timeout(350)
    chk("çift planı dizilimden", pg.evaluate("() => !!__okeyDebug.state.pairPlan"))
    pg.evaluate("() => window.OkeyGame.humanPairOpen()"); pg.wait_for_timeout(500)
    po = pg.evaluate("() => ({type: __okeyDebug.state.players[0].openedType, owner: __okeyDebug.state.pairAreaOwner, melds: __okeyDebug.state.melds.length})")
    chk("cift acildi (5 cift)", po['type'] == 'pairs' and po['owner'] == 0 and po['melds'] == 5, po)

    print("\n[4] Isle -> 0 tas -> Geri Al")
    pg.evaluate(SETUP, {"opened": True, "phase": "discard",
        "melds": [{"kind":"run","color":"red","slots":[{"c":"red","n":9},{"c":"red","n":10},{"c":"red","n":11},{"c":"red","n":12}]}],
        "hand": [["red",8],["red",13]]})
    pg.evaluate("() => window.OkeyGame.humanProcessAll()"); pg.wait_for_timeout(500)
    u = pg.evaluate("() => ({hand: window.OkeyGame.myPlayer().hand.length, undo: !!__okeyDebug.state.undo, btnHidden: document.getElementById('undoBtn').hidden, btnText: document.getElementById('undoBtn').textContent})")
    chk("el 0 + Geri Al görünür", u['hand'] == 0 and u['undo'] and u['btnHidden'] is False and u['btnText'] == 'Geri Al', u)
    pg.evaluate("() => window.OkeyGame.humanUndo()"); pg.wait_for_timeout(400)
    u2 = pg.evaluate("() => ({hand: window.OkeyGame.myPlayer().hand.length, score: __okeyDebug.state.players[0].score, melds: __okeyDebug.state.melds.length})")
    chk("Geri Al: el 2, +101, per duruyor", u2['hand'] == 2 and u2['score'] == 101 and u2['melds'] == 1, u2)

    print("\n[5] Isle: takas okeyi elde kalir")
    pg.evaluate(SETUP, {"opened": True, "phase": "discard",
        "melds": [
          {"kind":"run","color":"red","slots":[{"c":"red","n":5},{"c":"red","n":6,"wild":True,"tile":["black",13]},{"c":"red","n":7}]},
          {"kind":"run","color":"blue","slots":[{"c":"blue","n":5},{"c":"blue","n":6},{"c":"blue","n":7}]}],
        "hand": [["red",6],["blue",8]]})
    pg.evaluate("() => window.OkeyGame.humanProcessAll()"); pg.wait_for_timeout(500)
    ps = pg.evaluate("""() => { const me = window.OkeyGame.myPlayer();
        return {hand: me.hand.map(t=>t.color+t.num), red: __okeyDebug.state.melds[0].slots.map(s=>s.tile?s.tile.color+s.tile.num:null)}; }""")
    chk("okey elde, red6 perde", ps['hand'] == ['black13'] and 'red6' in ps['red'], ps)

    print("\n[6] Yandan al / geri birak / kullanma zorunlulugu")
    pg.evaluate(SETUP, {"phase":"draw","hand":[["blue",4],["blue",5],["blue",6]],
                        "discard1":[["red",7]],"deck":[["green",1],["green",2],["green",3]]})
    pg.evaluate("() => window.OkeyGame.humanDraw('discard')"); pg.wait_for_timeout(120)
    pg.evaluate("() => window.OkeyGame.humanReturnTaken()"); pg.wait_for_timeout(120)
    r1 = pg.evaluate("() => ({deck: __okeyDebug.state.deck.length, phase: __okeyDebug.state.phase, hand: window.OkeyGame.myPlayer().hand.length})")
    chk("geri birak: deste sabit, faz draw", r1['deck'] == 3 and r1['phase'] == 'draw' and r1['hand'] == 3, r1)
    pg.evaluate("() => window.OkeyGame.humanDraw('discard')"); pg.wait_for_timeout(100)
    pg.evaluate("""() => { const me = window.OkeyGame.myPlayer(); __okeyDebug.state.selectedId = me.hand[0].id; }""")
    pg.evaluate("() => window.OkeyGame.humanDiscard()"); pg.wait_for_timeout(150)
    r2 = pg.evaluate("() => ({pile: __okeyDebug.state.discards[0].length, taken: !!__okeyDebug.state.takenFromDiscard, toast: document.getElementById('toast').textContent})")
    chk("kullanmadan atis engelli + mesaj", r2['pile'] == 0 and r2['taken'] and 'kullanmak zorundasın' in r2['toast'], r2)

    print("\n[7] Deste sonu")
    pg.evaluate(SETUP, {"opened":True,"phase":"draw","turn":0,"hand":[["red",5],["blue",9]],
        "deck":[["green",4]],
        "melds":[{"kind":"run","color":"red","slots":[{"c":"red","n":1},{"c":"red","n":2},{"c":"red","n":3}]}]})
    pg.evaluate("() => window.OkeyGame.humanDraw('deck')"); pg.wait_for_timeout(100)
    pg.evaluate("""() => { const me = window.OkeyGame.myPlayer(); __okeyDebug.state.selectedId = me.hand[0].id; }""")
    pg.evaluate("() => window.OkeyGame.humanDiscard()"); pg.wait_for_timeout(800)
    de = pg.evaluate("() => ({over: __okeyDebug.state.over, type: __okeyDebug.state.result && __okeyDebug.state.result.finishType, turn: __okeyDebug.state.turn})")
    chk("dry bitis, sira gecmedi", de['over'] and de['type'] == 'dry' and de['turn'] == 0, de)

    print("\n[8] Bitis + modal zamanlamasi")
    pg.evaluate(SETUP, {"opened":True,"phase":"discard","hand":[["red",7]],
        "melds":[{"kind":"run","color":"red","slots":[{"c":"red","n":9},{"c":"red","n":10},{"c":"red","n":11}]}]})
    chk("finishPlan var", pg.evaluate("() => !!__okeyDebug.state.finishPlan"))
    pg.evaluate("() => window.OkeyGame.humanFinish()")
    pg.wait_for_timeout(120)
    m1 = pg.evaluate("() => document.getElementById('resultModal').hidden")
    pg.wait_for_timeout(600)
    m2 = pg.evaluate("() => ({hidden: document.getElementById('resultModal').hidden, over: __okeyDebug.state.over})")
    chk("modal ~400ms sonra", m1 is True and m2['hidden'] is False and m2['over'], (m1, m2))

    print("\n[9] Modal kapanis animasyonu")
    pg.evaluate("() => window.OkeyGame.closeModal(document.getElementById('resultModal'), true)")
    pg.wait_for_timeout(80)
    pg.click('#rulesBtn'); pg.wait_for_timeout(100)
    pg.click('#closeRulesX'); pg.wait_for_timeout(60)
    c1 = pg.evaluate("() => ({h: document.getElementById('rulesModal').hidden, cls: document.getElementById('rulesModal').classList.contains('is-closing')})")
    pg.wait_for_timeout(260)
    c2 = pg.evaluate("() => document.getElementById('rulesModal').hidden")
    chk("60ms closing, 300ms kapali", c1['h'] is False and c1['cls'] and c2 is True, (c1, c2))
    chk("JS hatasi yok (final)", not ERRS, ERRS[:3])

    print("\n[10] Global hata yakalama (4a)")
    pg.evaluate("() => { setTimeout(() => { throw new Error('4a-test'); }, 0); }")
    pg.wait_for_timeout(400)
    th = pg.evaluate("() => (document.getElementById('toast').textContent || '')")
    chk("beklenmeyen hata toast'i", 'Beklenmeyen bir hata' in th, th)

    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
