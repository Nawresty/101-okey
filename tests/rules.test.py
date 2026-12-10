"""v0.6.53 — İşleme kuralları (çift açan sınırları) + okey cezası.

Kural (kullanıcı tanımı):
  • Seri açan: perlerine/setlerine işler, yeni set/per indirir, çift indirir.
  • Çift açan: yeni set/per İNDİREMEZ; çift indirir; başkalarının perine/setine
    işler — ama perin BAŞINDAN en fazla 2, SONUNDAN en fazla 2 taş (yön başına).
  • İşleme ve perden okey almada takım/rakip ayrımı YOK.
  • Perden okey alırken ceza: rakip perinden +101 (peri açana), takım arkadaşından 0.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

SETUP = """(cfg) => {
  const D = __okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n);
  const st = D.state;
  const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
  D.clearTimers(); D.setDelays(0, 0, 0);
  st.over = false; st.paused = false; st.started = true;
  st.okey = { color: 'black', num: 13 }; st.gosterge = t('black', 12);
  st.players.forEach((p) => { p.opened = false; p.openedType = null;
    p.hand = []; p.score = 0; });
  const me = st.players[0];
  me.opened = true; me.openedType = cfg.type;
  me.hand = cfg.hand.map(([c, n]) => t(c, n));
  st.melds = [{
    id: 1, kind: 'run', owner: cfg.owner, color: 'red',
    slots: [mk(t('red', 4)), mk(t('red', 5)), mk(t('red', 6))],
  }];
  st.meldTargets = []; st.selectedId = null; st.takenFromDiscard = null;
  st.discards = [[], [], [], []]; st.deck = [];
  st.phase = 'discard'; st.turn = 0; st.isFirstMove = false;
  D.arrangeRack('runs'); D.refreshPlans(true); D.render();
  return { hand: me.hand.length, pairArea: st.pairAreaOwner };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1161, 'height': 485}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")

    def process():
        return pg.evaluate("""() => {
          const st = __okeyDebug.state;
          const before = st.players[0].hand.length;
          window.OkeyGame.humanProcessAll();
          const meld = st.melds[0];
          return { hand: st.players[0].hand.length, before,
                   start: meld.slots[0].num,
                   end: meld.slots[meld.slots.length - 1].num,
                   size: meld.slots.length };
        }""")

    print("\n[1] Çift açan: yön başına en fazla 2 (sağa 4 taş verilse 2 işlenir)")
    pg.evaluate(SETUP, {'type': 'pairs', 'owner': 1,
                        'hand': [['red', 7], ['red', 8], ['red', 9], ['red', 10]]})
    r = process()
    chk("sağa yalnız 2 taş işlendi", r['end'] == 8, r)
    chk("el 4 → 2", r['hand'] == 2, r)

    print("\n[2] Çift açan: sola en fazla 2 (2 ve 1 verilse yalnız 2)")
    pg.evaluate(SETUP, {'type': 'pairs', 'owner': 1,
                        'hand': [['red', 3], ['red', 2], ['red', 1]]})
    r = process()
    chk("sola yalnız 2 taş işlendi", r['start'] == 2, r)
    chk("el 3 → 1", r['hand'] == 1, r)

    print("\n[3] Çift açan: iki yön birlikte (sol 2 + sağ 2)")
    pg.evaluate(SETUP, {'type': 'pairs', 'owner': 1,
                        'hand': [['red', 3], ['red', 2], ['red', 7], ['red', 8], ['red', 9]]})
    r = process()
    chk("sol 2'ye, sağ 8'e ulaştı", r['start'] == 2 and r['end'] == 8, r)
    chk("el 5 → 1 (4 taş işlendi)", r['hand'] == 1, r)

    print("\n[4] Seri açan: sınır yok (sağa 3 taş)")
    pg.evaluate(SETUP, {'type': 'normal', 'owner': 1,
                        'hand': [['red', 7], ['red', 8], ['red', 9]]})
    r = process()
    chk("seri açan 3 taş işledi", r['end'] == 9, r)
    chk("el 3 → 0", r['hand'] == 0, r)

    print("\n[5] Çift açan yeni per indiremez")
    pg.evaluate(SETUP, {'type': 'pairs', 'owner': 1,
                        'hand': [['blue', 1], ['blue', 2], ['blue', 3], ['blue', 4]]})
    st = pg.evaluate("""() => {
      const st = __okeyDebug.state;
      window.OkeyGame.refreshPlansNow();
      __okeyDebug.render();
      return { opened: st.players[0].openedType,
               addPlan: !!st.addMeldPlan,
               openBtnText: document.getElementById('openBtn').textContent,
               openBtnDisabled: document.getElementById('openBtn').disabled };
    }""")
    chk("çift açanda per planı yok", st['addPlan'] is False, st)
    chk("Per Ekle pasif", st['openBtnDisabled'] is True, st)

    print("\n[6] Seri açan yeni per indirebilir")
    # el 5 taş: room = 4, 4 taşlık per sığar
    pg.evaluate(SETUP, {'type': 'normal', 'owner': 1,
                        'hand': [['blue', 1], ['blue', 2], ['blue', 3], ['blue', 4], ['yellow', 9]]})
    st2 = pg.evaluate("""() => {
      const st = __okeyDebug.state;
      window.OkeyGame.refreshPlansNow(); __okeyDebug.render();
      return { addPlan: !!st.addMeldPlan,
               openBtnDisabled: document.getElementById('openBtn').disabled };
    }""")
    chk("seri açanda per planı var", st2['addPlan'] is True, st2)
    chk("Per Ekle aktif", st2['openBtnDisabled'] is False, st2)

    print("\n[7] Perden okey alma cezası — rakip (+101, peri açana)")
    pen = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n);
      const st = D.state;
      const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
      st.players.forEach((p) => { p.score = 0; p.opened = true; p.openedType = 'normal'; p.hand = []; });
      // rakip (owner 1), seride joker yerine gerçek taş: kirmizi 4 (okey degil), wild slot
      st.melds = [{ id: 9, kind: 'run', owner: 1, color: 'red',
                    slots: [{ color: 'red', num: 4, tile: t('black', 13), wild: true },
                            mk(t('red', 5)), mk(t('red', 6))] }];
      st.okey = { color: 'black', num: 13 };
      st.players[0].hand = [t('red', 4)];
      st.phase = 'discard'; st.turn = 0; st.meldTargets = [];
      window.OkeyGame.refreshPlansNow(); D.render();
      const before = st.players[1].score;
      window.OkeyGame.humanProcessAll();
      return { ownerScore: st.players[1].score, before, melds: st.melds.length };
    }""")
    chk("rakip perinden okey → peri açana +101", pen['ownerScore'] == pen['before'] + 101, pen)

    print("\n[8] Perden okey alma cezası — takım arkadaşı (ceza yok)")
    pen2 = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n);
      const st = D.state;
      const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
      st.players.forEach((p) => { p.score = 0; p.opened = true; p.openedType = 'normal'; p.hand = []; });
      const mate = E.TEAMS ? [1, 2, 3].find((i) => E.TEAMS[i] === E.TEAMS[0]) : 2;
      st.melds = [{ id: 9, kind: 'run', owner: mate, color: 'red',
                    slots: [{ color: 'red', num: 4, tile: t('black', 13), wild: true },
                            mk(t('red', 5)), mk(t('red', 6))] }];
      st.okey = { color: 'black', num: 13 };
      st.players[0].hand = [t('red', 4)];
      st.phase = 'discard'; st.turn = 0; st.meldTargets = [];
      window.OkeyGame.refreshPlansNow(); D.render();
      const before = st.players[mate].score;
      window.OkeyGame.humanProcessAll();
      return { mate, mateScore: st.players[mate].score, before };
    }""")
    chk("takım arkadaşı perinden okey → ceza yok", pen2['mateScore'] == pen2['before'], pen2)
    chk("JS hatası yok", not errs, errs[:3])

    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
