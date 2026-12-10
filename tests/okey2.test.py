"""v0.6.57 — sahte okey (★) wild + seri perlerde sıralı diziliş şartı."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")

    print("\n[1] Sahte okey (★) ARTIK JOKER DEĞİL")
    w = pg.evaluate("""() => {
      const E = __okeyDebug.engine;
      const t = (c, n) => E.makeTile(c, n);
      const fake = Object.assign(E.makeTile('red', 3), { fake: true });
      const real = t('black', 13);
      const okey = { color: 'black', num: 13 };
      return { fake: E.isWild(fake, okey), real: E.isWild(real, okey),
               normal: E.isWild(t('red', 9), okey) };
    }""")
    chk("sahte okey joker değil", w['fake'] is False, w)
    chk("gerçek okey wild", w['real'] is True, w)
    chk("normal taş wild değil", w['normal'] is False, w)

    print("\n[2] İki sahte okey birlikte ÇİFT olabilir")
    pair = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, st = D.state;
      // Sahte okey, gösterge+1 KİMLİĞİNİ taşır (burada okey = black 13)
      const f1 = Object.assign(E.makeTile('black', 13), { fake: true });
      const f2 = Object.assign(E.makeTile('black', 13), { fake: true });
      st.okey = { color: 'black', num: 13 };
      st.players[0].hand = [f1, f2, E.makeTile('red', 9)];
      st.rackSlots = new Array(34).fill(null);
      // 3. taş ayrı kümede olsun (2 boşluk) — yoksa 3 taşlık set sanılır
      st.rackSlots[0] = f1.id; st.rackSlots[1] = f2.id; st.rackSlots[3] = st.players[0].hand[2].id;
      st.rackLayout = 'manual';
      const plan = window.OkeyGame.buildRackPlan();
      return { pairs: plan.pairs.length,
               inPair: plan.pairs.some((pr) => pr.tiles.some((t) => t.fake)) };
    }""")
    chk("iki sahte okey çift oldu", pair['inPair'] is True, pair)

    print("\n[3] Seri perler SIRALI olmalı (4-6-5 geçersiz)")
    order = pg.evaluate("""() => {
      const E = __okeyDebug.engine;
      const t = (c, n) => E.makeTile(c, n);
      const okey = { color: 'black', num: 13 };
      const mk = (a) => a.map((n) => t('red', n));
      const res = (arr) => E.validateMeld(arr, okey);
      return {
        sorted: res(mk([4, 5, 6])).ok,
        wrong: res(mk([4, 6, 5])).ok,
        wrong2: res(mk([6, 4, 5])).ok,
        fakeAsNatural: res([t('red', 4), Object.assign(t('red', 5), { fake: true }), t('red', 6)]).ok,
      };
    }""")
    chk("4-5-6 geçerli", order['sorted'] is True, order)
    chk("4-6-5 geçersiz", order['wrong'] is False, order)
    chk("6-4-5 geçersiz", order['wrong2'] is False, order)
    chk("4-★(5)-6 geçerli (kendi sayısıyla)", order['fakeAsNatural'] is True, order)

    print("\n[4] Setlerde sıra şartı YOK")
    sets = pg.evaluate("""() => {
      const E = __okeyDebug.engine;
      const t = (c, n) => E.makeTile(c, n);
      const okey = { color: 'black', num: 13 };
      return E.validateMeld([t('red', 5), t('blue', 5), t('yellow', 5)], okey).ok;
    }""")
    chk("set herhangi renk sırasında geçerli", sets is True, sets)

    print("\n[5] Sıralı diziliş ıstaka planına yansır")
    plan = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, st = D.state;
      const t = (c, n) => E.makeTile(c, n);
      st.okey = { color: 'black', num: 13 };
      st.players[0].hand = [t('red', 4), t('red', 5), t('red', 6)];
      st.rackSlots = new Array(34).fill(null);
      st.rackSlots[0] = st.players[0].hand[0].id;
      st.rackSlots[1] = st.players[0].hand[1].id;
      st.rackSlots[2] = st.players[0].hand[2].id;
      st.rackLayout = 'manual';
      const good = window.OkeyGame.buildRackPlan().value;
      // şimdi 4-6-5 diz
      st.rackSlots[1] = st.players[0].hand[2].id;
      st.rackSlots[2] = st.players[0].hand[1].id;
      const bad = window.OkeyGame.buildRackPlan().value;
      return { good, bad };
    }""")
    chk("sıralı dizilişte puan > 0", plan['good'] > 0, plan)
    chk("karışık dizilişte puan 0", plan['bad'] == 0, plan)
    chk("JS hatası yok", not errs, errs[:3])

    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
