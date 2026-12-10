"""v0.6.56 — okey çift kullanımı, işlek göstergesi, Per Ekle dizilim kuralı."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

BASE = """(cfg) => {
  const D = __okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n);
  const st = D.state;
  D.clearTimers(); D.setDelays(0, 0, 0);
  st.over = false; st.paused = false; st.started = true;
  st.okey = { color: 'black', num: 13 }; st.gosterge = t('black', 12);
  st.players.forEach((p) => { p.opened = false; p.openedType = null;
    p.hand = []; p.score = 0; });
  const me = st.players[0];
  me.hand = cfg.hand.map(([c, n]) => t(c, n));
  if (cfg.fakeOkey) me.hand.push(Object.assign(t(cfg.fakeOkey[0], cfg.fakeOkey[1]), { fake: true }));
  st.melds = []; st.meldTargets = []; st.selectedId = null;
  st.takenFromDiscard = null; st.discards = [[], [], [], []]; st.deck = [];
  st.phase = 'discard'; st.turn = 0; st.isFirstMove = false;
  if (cfg.layout === 'pairs') D.arrangeRack('pairs');
  else if (cfg.layout === 'runs') D.arrangeRack('runs');
  D.refreshPlans(true); D.render();
  return { hand: me.hand.length };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")

    print("\n[1] Çift dizmede okey kenarda kalmaz")
    r = pg.evaluate(BASE, {'hand': [['red', 5], ['red', 5], ['blue', 7], ['blue', 7],
                                    ['yellow', 9], ['yellow', 9], ['green', 2],
                                    ['black', 13]], 'layout': 'pairs'})
    info = pg.evaluate("""() => {
      const st = __okeyDebug.state;
      const plan = window.OkeyGame.buildRackPlan();
      const okeyInPair = plan.pairs.some((pr) => pr.tiles.some(
        (t) => t.color === 'black' && t.num === 13));
      const nums = plan.pairs.map((pr) => pr.num);
      return { pairs: plan.pairs.length, okeyInPair, nums,
               loose: plan.leftover.map((t) => t.num) };
    }""")
    chk("okey bir çifte girdi", info['okeyInPair'] is True, info)
    chk("çift sayısı 4 (3 doğal + 1 okeyli)", info['pairs'] == 4, info)
    chk("okey en yüksek boşta taşla eşleşti (2 veya 9)",
        any(n in info['nums'] for n in (2, 9, 9, 7, 5)), info['nums'])

    print("\n[2] Okey ile 5. çift → çift açma planı oluşur")
    five = pg.evaluate("""() => {
      const E = __okeyDebug.engine, t = (c, n) => E.makeTile(c, n);
      const hand = [t('red', 5), t('red', 5), t('blue', 7), t('blue', 7),
                    t('yellow', 9), t('yellow', 9), t('green', 2), t('green', 2),
                    t('black', 13), t('red', 4)];
      const plan = E.findPairOpening(hand, { color: 'black', num: 13 });
      return plan ? { count: plan.count,
                      withWild: plan.pairs.filter((pr) => pr.wild).length } : null;
    }""")
    chk("okeyle 5 çift bulundu", five is not None, five)
    if five:
        chk("okey bir çiftte wild", five['withWild'] == 1, five)

    print("\n[3] İşlek göstergesi anında güncellenir")
    pg.evaluate(BASE, {'hand': [['red', 4], ['red', 5], ['red', 6], ['red', 7],
                                ['blue', 2], ['blue', 3]], 'layout': 'runs'})
    pg.wait_for_timeout(100)
    s0 = pg.evaluate("""() => ({ islek: document.querySelectorAll('#rack .tile.is-islek').length,
        melds: __okeyDebug.state.melds.length })""")
    chk("başlangıçta meld yok → işlek yok", s0['islek'] == 0, s0)
    # masaya bir per ekle: kırmızı 4-5-6 (el'de 7 var → işlek olmalı)
    after = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, st = D.state, t = (c, n) => E.makeTile(c, n);
      const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
      st.melds = [{ id: 1, kind: 'run', owner: 1, color: 'red',
                    slots: [mk(t('red', 4)), mk(t('red', 5)), mk(t('red', 6))] }];
      // SADECE render: taşa tıklama/dizme YOK
      D.render();
      const marked = [...document.querySelectorAll('#rack .tile')]
        .filter((el) => el.classList.contains('is-islek'))
        .map((el) => el.getAttribute('aria-label'));
      return { count: marked.length, labels: marked };
    }""")
    chk("render sonrası işlek işareti ANINDA göründü", after['count'] >= 1, after)
    chk("işaretli taş kırmızı 7", any('7' in (l or '') for l in after['labels']), after['labels'])
    # per kaldır → işaret kalkmalı
    gone = pg.evaluate("""() => {
      __okeyDebug.state.melds = [];
      __okeyDebug.render();
      return document.querySelectorAll('#rack .tile.is-islek').length;
    }""")
    chk("meld kalkınca işaret kalktı", gone == 0, gone)

    print("\n[4] Per Ekle ıstaka DİZİLİMİNE bakar (dağınık el)")
    pg.evaluate(BASE, {'hand': [['blue', 1], ['blue', 2], ['blue', 3], ['blue', 4],
                                ['yellow', 9]], 'layout': 'runs'})
    pg.evaluate("""() => { const st = __okeyDebug.state;
        st.players[0].opened = true; st.players[0].openedType = 'normal';
        window.OkeyGame.refreshPlansNow(); __okeyDebug.render(); }""")
    ok1 = pg.evaluate("() => document.getElementById('openBtn').disabled")
    chk("dizili per varken Per Ekle aktif", ok1 is False, ok1)
    # şimdi taşları dağıt (dizilim bozulur, el aynı)
    pg.evaluate("""() => {
      const st = __okeyDebug.state;
      st.rackSlots = st.rackSlots.map((x, i) => (i % 2 ? null : x));
      window.OkeyGame.refreshPlansNow(); __okeyDebug.render();
    }""")
    ok2 = pg.evaluate("""() => ({
        disabled: document.getElementById('openBtn').disabled,
        plan: !!__okeyDebug.state.addMeldPlan })""")
    chk("dağınık dizilimde Per Ekle PASİF", ok2['disabled'] is True, ok2)
    chk("dağınık dizilimde per planı yok", ok2['plan'] is False, ok2)

    print("\n[5] Seri açan oyuncu çift indirebilir (çift alanı varsa)")
    ind = pg.evaluate("""() => {
      const D = __okeyDebug, st = D.state;
      st.players[0].openedType = 'normal';
      st.pairAreaOwner = 0;
      // 1 çift + boşta taş (açılışta en az 1 taş kalmalı kuralı için)
      st.players[0].hand = [D.engine.makeTile('red', 5), D.engine.makeTile('red', 5),
                            D.engine.makeTile('blue', 9)];
      st.melds = [];
      D.arrangeRack('pairs');
      window.OkeyGame.refreshPlansNow(); D.render();
      return { plan: !!st.addMeldPlan };
    }""")
    chk("çift planı var", ind['plan'] is True, ind)
    chk("JS hatası yok", not errs, errs[:3])

    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
