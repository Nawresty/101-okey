"""v0.6.58 — Çift indirme de ıstaka DİZİLİMİNE bağlı (İşle ≠ Per Ekle)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

SETUP = """(cfg) => {
  const D = __okeyDebug, E = D.engine, st = D.state, t = (c, n) => E.makeTile(c, n);
  D.clearTimers(); D.setDelays(0, 0, 0);
  st.over = false; st.started = true; st.paused = false;
  st.okey = { color: 'black', num: 13 }; st.gosterge = t('black', 12);
  st.players.forEach((p) => { p.opened = false; p.openedType = null; p.hand = []; p.score = 0; });
  const me = st.players[0];
  me.opened = true; me.openedType = cfg.type;
  st.pairAreaOwner = cfg.pairArea ? 0 : null;
  me.hand = cfg.hand.map(([c, n]) => t(c, n));
  st.melds = []; st.meldTargets = []; st.selectedId = null;
  st.takenFromDiscard = null; st.discards = [[], [], [], []]; st.deck = [];
  st.phase = 'discard'; st.turn = 0; st.isFirstMove = false;
  st.rackSlots = new Array(34).fill(null);
  cfg.slots.forEach((i, k) => { st.rackSlots[i] = me.hand[k].id; });
  st.rackLayout = 'manual';
  window.OkeyGame.refreshPlansNow();
  __okeyDebug.render();
  return { processDisabled: document.getElementById('processBtn').disabled,
           openDisabled: document.getElementById('openBtn').disabled,
           addPlan: !!st.addMeldPlan };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")

    print("\n[1] Seri açan + DAĞINIK çift → İşle ve Per Ekle PASİF")
    spread = pg.evaluate(SETUP, {
        'type': 'normal', 'pairArea': True,
        'hand': [['red', 5], ['red', 5], ['blue', 9], ['yellow', 2]],
        'slots': [0, 5, 9, 12],
    })
    chk("dağınık: İşle pasif", spread['processDisabled'] is True, spread)
    chk("dağınık: Per Ekle pasif", spread['openDisabled'] is True, spread)
    chk("dağınık: çift planı yok", spread['addPlan'] is False, spread)

    print("\n[2] Seri açan + YAN YANA çift → Per Ekle AKTİF, İşle PASİF")
    adj = pg.evaluate(SETUP, {
        'type': 'normal', 'pairArea': True,
        'hand': [['red', 5], ['red', 5], ['blue', 9], ['yellow', 2]],
        'slots': [0, 1, 9, 12],
    })
    chk("yan yana: Per Ekle aktif", adj['openDisabled'] is False, adj)
    chk("yan yana: çift planı var", adj['addPlan'] is True, adj)
    chk("yan yana: İşle pasif (çift İşle'ye düşmez)", adj['processDisabled'] is True, adj)

    print("\n[3] Çift açan + DAĞINIK çift → Per Ekle PASİF")
    cspread = pg.evaluate(SETUP, {
        'type': 'pairs', 'pairArea': True,
        'hand': [['red', 5], ['red', 5], ['blue', 9], ['blue', 9], ['yellow', 2]],
        'slots': [0, 4, 8, 12, 16],
    })
    chk("çift açan dağınık: Per Ekle pasif", cspread['openDisabled'] is True, cspread)
    chk("çift açan dağınık: plan yok", cspread['addPlan'] is False, cspread)

    print("\n[4] Çift açan + YAN YANA çiftler → Per Ekle AKTİF")
    cadj = pg.evaluate(SETUP, {
        'type': 'pairs', 'pairArea': True,
        'hand': [['red', 5], ['red', 5], ['blue', 9], ['blue', 9], ['yellow', 2]],
        'slots': [0, 1, 3, 4, 8],
    })
    chk("çift açan yan yana: Per Ekle aktif", cadj['openDisabled'] is False, cadj)
    chk("çift açan yan yana: plan var", cadj['addPlan'] is True, cadj)

    print("\n[5] İşle yalnız masadaki perlere işler (çifti indirmez)")
    res = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, st = D.state, t = (c, n) => E.makeTile(c, n);
      const me = st.players[0];
      me.opened = true; me.openedType = 'normal';
      st.pairAreaOwner = 0;
      me.hand = [t('red', 5), t('red', 5), t('red', 7), t('blue', 2)];
      const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
      st.melds = [{ id: 1, kind: 'run', owner: 1, color: 'red',
                    slots: [mk(t('red', 4)), mk(t('red', 5)), mk(t('red', 6))] }];
      st.phase = 'discard'; st.turn = 0; st.meldTargets = [];
      st.rackSlots = new Array(34).fill(null);
      // çift yan yana + kırmızı 7 masadaki pere işlenebilir
      st.rackSlots[0] = me.hand[0].id;
      st.rackSlots[1] = me.hand[1].id;
      st.rackSlots[9] = me.hand[2].id;
      st.rackSlots[12] = me.hand[3].id;
      st.rackLayout = 'manual';
      window.OkeyGame.refreshPlansNow(); D.render();
      const before = st.players[0].hand.length;
      const meldsBefore = st.melds.length;
      window.OkeyGame.humanProcessAll();
      return { before, after: st.players[0].hand.length,
               meldsBefore, meldsAfter: st.melds.length,
               newPairs: st.melds.filter((m) => m.kind === 'pair').length };
    }""")
    chk("İşle çift indirmedi", res['newPairs'] == 0, res)
    chk("İşle kırmızı 7'yi pere işledi", res['after'] == res['before'] - 1, res)
    chk("JS hatası yok", not errs, errs[:3])

    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
