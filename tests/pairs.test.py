"""v0.6.52 — Çift açan oyuncunun kural eşitliği.

Seri açan ile çift açan arasında fark olmamalı:
  A) yandan taş çekebilmeli
  B) masadaki RENK PERİNE (set) işleyebilmeli
  C) kendi perine de işleyebilmeli
  D) "İşle" düğmesi bu durumlarda aktif olmalı

Regresyon: v0.6.51'de
  • humanDraw: "Çift açan oyuncu yandan taş alamaz." (kaldırıldı)
  • canProcessAny / updateMeldTargets: yalnız `run` + yalnız başkasının peri
  • computeAddMelds: çift açan için per planı hiç üretilmiyordu
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

# Çift açmış oyuncu + masada 3 renkli 1 (set) + elde siyah 1
SETUP = """() => {
  const D = __okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n);
  const st = D.state;
  D.clearTimers(); D.setDelays(0, 0, 0);
  st.over = false; st.paused = false; st.started = true;
  st.okey = { color: 'black', num: 13 }; st.gosterge = t('black', 12);
  st.players.forEach((p) => { p.opened = false; p.openedType = null;
    p.hand = []; p.score = 0; });
  const me = st.players[0];
  me.opened = true; me.openedType = 'pairs';
  me.hand = [t('black', 1), t('blue', 7), t('yellow', 4)];
  const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
  st.melds = [{ id: 1, kind: 'set', owner: 1, num: 1, color: null,
                slots: [mk(t('red', 1)), mk(t('blue', 1)), mk(t('yellow', 1))] }];
  st.meldTargets = []; st.selectedId = null; st.takenFromDiscard = null;
  st.discards = [[], [t('green', 9)], [], []];   // solundaki oyuncunun çöpü (prevIndex 3)
  st.deck = []; for (let i = 0; i < 20; i += 1) st.deck.push(t('green', 1 + (i % 13)));
  st.phase = 'draw'; st.turn = 0; st.isFirstMove = false;
  D.arrangeRack('runs'); D.refreshPlans(true); D.render();
  return { hand: me.hand.length, melds: st.melds.length };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1161, 'height': 485}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")

    print("\n[1] Çift açan yandan taş çekebilir")
    pg.evaluate(SETUP); pg.wait_for_timeout(100)
    before = pg.evaluate("() => __okeyDebug.state.players[0].hand.length")
    ok = pg.evaluate("""() => {
      const st = __okeyDebug.state;
      st.phase = 'draw'; st.turn = 0;
      window.OkeyGame.humanDraw('discard');
      return { hand: st.players[0].hand.length,
               taken: !!st.takenFromDiscard,
               toast: (document.getElementById('toast') || {}).textContent || '' };
    }""")
    chk("yandan çekme engellenmedi", ok['hand'] == before + 1, ok)
    chk("alınan taş işaretlendi", ok['taken'] is True, ok)
    chk("'alamaz' uyarısı yok", 'alamaz' not in (ok['toast'] or '').lower(), ok['toast'])

    print("\n[2] Çift açan renk perine (set) işleyebilir")
    pg.evaluate(SETUP); pg.wait_for_timeout(100)
    state = pg.evaluate("""() => {
      const st = __okeyDebug.state, N = window.OkeyGame;
      st.phase = 'discard'; st.turn = 0;
      st.selectedId = st.players[0].hand.find((t) => t.num === 1).id;
      N.updateMeldTargets();
      __okeyDebug.render();
      return { targets: st.meldTargets.slice(),
               processDisabled: document.getElementById('processBtn').disabled };
    }""")
    chk("set hedef olarak bulundu", 0 in state['targets'], state)
    chk("İşle düğmesi aktif", state['processDisabled'] is False, state)

    print("\n[3] İşle gerçekten taşı yerleştirir")
    before = pg.evaluate("() => __okeyDebug.state.players[0].hand.length")
    res = pg.evaluate("""() => {
      const st = __okeyDebug.state;
      window.OkeyGame.humanProcessAll();
      const meld = st.melds[0];
      return { hand: st.players[0].hand.length,
               setSize: meld.slots.filter((s) => s.tile).length,
               colors: meld.slots.filter((s) => s.tile).map((s) => s.tile.color),
               anims: document.getAnimations().filter((a) => {
                 const el = a.effect && a.effect.target;
                 return el && ('' + (el.className || '')).includes('tile');
               }).length };
    }""")
    chk("taş elden çıktı", res['hand'] < before, (before, res))
    chk("set 4 renge tamamlandı", res['setSize'] == 4, res)
    chk("siyah eklendi", 'black' in res['colors'], res['colors'])
    chk("işleme animasyonu var", res['anims'] >= 1, res['anims'])

    print("\n[4] Çift açan kendi perine de işleyebilir")
    pg.evaluate(SETUP); pg.wait_for_timeout(100)
    own = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, st = D.state;
      const t = (c, n) => E.makeTile(c, n);
      const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
      // kendi actigi seri per: kirmizi 4-5-6
      st.melds = [{ id: 2, kind: 'run', owner: 0, color: 'red',
                    slots: [mk(t('red', 4)), mk(t('red', 5)), mk(t('red', 6))] }];
      st.players[0].hand = [t('red', 7), t('blue', 9)];
      window.OkeyGame.syncRackSlots(); window.OkeyGame.refreshPlansNow(); D.render();
      st.phase = 'discard'; st.turn = 0;
      st.selectedId = st.players[0].hand.find((x) => x.num === 7).id;
      window.OkeyGame.updateMeldTargets(); D.render();
      return { targets: st.meldTargets.slice(),
               processDisabled: document.getElementById('processBtn').disabled };
    }""")
    chk("kendi peri hedef", 0 in own['targets'], own)
    chk("kendi perinde İşle aktif", own['processDisabled'] is False, own)

    print("\n[5] Seri açan davranışı değişmedi")
    pg.evaluate("""() => {
      const st = __okeyDebug.state;
      st.players[0].openedType = 'normal';
      __okeyDebug.refreshPlans(true); __okeyDebug.render();
    }""")
    normal = pg.evaluate("""() => {
      const st = __okeyDebug.state;
      st.phase = 'draw'; st.turn = 0;
      const before = st.players[0].hand.length;
      window.OkeyGame.humanDraw('discard');
      return { hand: st.players[0].hand.length, before };
    }""")
    chk("seri açan yandan çekebiliyor", normal['hand'] == normal['before'] + 1, normal)
    chk("JS hatası yok", not errs, errs[:3])

    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
