"""v0.6.54 — QoL: toleranslı bırakma, dokunarak oynama, buton yerleşimi."""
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
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); __okeyDebug.startRound(); }")
    pg.wait_for_timeout(800)

    print("\n[1] Toleranslı bırakma — yuva merkezi")
    geo = pg.evaluate("""() => {
      const slot = document.querySelector('#rack .rack-slot');
      const r = slot.getBoundingClientRect();
      return { index: Number(slot.dataset.index),
               cx: r.x + r.width / 2, cy: r.y + r.height / 2,
               w: r.width, h: r.height,
               tol: window.OkeyGame.dragDrop.DROP_TOLERANCE };
    }""")
    chk("tolerans tanımlı", geo['tol'] >= 24, geo['tol'])

    def target_at(dx, dy):
        return pg.evaluate("([x, y]) => window.OkeyGame.dragDrop.dropTargetAt(x, y)",
                           [geo['cx'] + dx, geo['cy'] + dy])

    r = target_at(0, 0)
    chk("merkez → o yuva", r and r.get('type') == 'rack' and r.get('index') == geo['index'], r)

    print("\n[2] Toleranslı bırakma — yuva dışı (gap / komşu boşluk)")
    r2 = target_at(0, geo['h'] / 2 + 6)   # yuvanın 6 px altı
    chk("6 px dışta → en yakın yuva", r2 and r2.get('type') == 'rack', r2)
    r3 = target_at(geo['w'] / 2 + 10, 0)  # 10 px sağda
    chk("10 px dışta → en yakın yuva", r3 and r3.get('type') == 'rack', r3)

    print("\n[3] Çok uzakta bırakma reddedilir")
    far = target_at(0, -400)
    chk("400 px yukarıda hedef yok", far is None or far.get('type') != 'rack' or
        far.get('index') != geo['index'], far)

    print("\n[4] Dokunarak yandan taş alma")
    st = pg.evaluate("""() => {
      const st = __okeyDebug.state, N = window.OkeyGame;
      __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0);
      st.over = false; st.paused = false; st.started = true;
      st.players.forEach((p) => { p.opened = false; p.openedType = null; p.hand = []; p.score = 0; });
      const me = st.players[0];
      me.hand = [__okeyDebug.engine.makeTile('red', 3), __okeyDebug.engine.makeTile('blue', 5)];
      st.melds = []; st.meldTargets = []; st.selectedId = null;
      st.takenFromDiscard = null;
      st.discards = [[], [__okeyDebug.engine.makeTile('green', 9)], [], []];
      st.phase = 'draw'; st.turn = 0; st.isFirstMove = false;
      __okeyDebug.arrangeRack('runs'); N.refreshPlansNow(); __okeyDebug.render();
      return { hand: me.hand.length };
    }""")
    leftPile = pg.evaluate("() => !!document.querySelector('.discard-pile[data-seat=\"left\"]')")
    chk("sol çöp alanı var", leftPile is True)
    pg.evaluate("""() => {
      const el = document.querySelector('.discard-pile[data-seat="left"]');
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }""")
    pg.wait_for_timeout(200)
    after = pg.evaluate("() => ({ hand: __okeyDebug.state.players[0].hand.length, phase: __okeyDebug.state.phase })")
    chk("dokunarak yandan alındı", after['hand'] == st['hand'] + 1, after)

    print("\n[5] Dokunarak kendi çöpüne atma")
    att = pg.evaluate("""() => {
      const st = __okeyDebug.state;
      st.phase = 'discard'; st.turn = 0;
      st.takenFromDiscard = null; // [4]'te alınan taş atışı engellemesin
      st.selectedId = st.players[0].hand[0].id;
      __okeyDebug.render();
      const before = st.players[0].hand.length;
      const el = document.querySelector('.discard-pile[data-seat="you"]');
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return { before, after: st.players[0].hand.length };
    }""")
    chk("dokunarak çöpe atıldı", att['after'] == att['before'] - 1, att)

    print("\n[6] Seri/Çift Diz ıstakanın iki yanında")
    btn = pg.evaluate("""() => {
      const rk = document.getElementById('rack').getBoundingClientRect();
      const l = document.getElementById('sortPairsBtn').getBoundingClientRect();
      const r = document.getElementById('sortRunsBtn').getBoundingClientRect();
      return { gapL: Math.round(rk.left - l.right), gapR: Math.round(rr_left(r) - rk.right),
               leftVisible: getComputedStyle(document.getElementById('sortPairsBtn')).display !== 'none',
               rightVisible: getComputedStyle(document.getElementById('sortRunsBtn')).display !== 'none',
               overlap: l.right > rk.left || r.left < rk.right };
      function rr_left(x) { return x.left; }
    }""")
    chk("sol buton görünür", btn['leftVisible'] is True, btn)
    chk("sağ buton görünür", btn['rightVisible'] is True, btn)
    chk("istaka ile çakışmıyor", btn['overlap'] is False, btn)
    chk("sol boşluk ≤ 20 px", 0 <= btn['gapL'] <= 20, btn)
    chk("sağ boşluk ≤ 20 px", 0 <= btn['gapR'] <= 20, btn)

    print("\n[7] Dar ekranda butonlar erişilebilir")
    pg.set_viewport_size({'width': 820, 'height': 420}); pg.wait_for_timeout(300)
    small = pg.evaluate("""() => ({
        visible: getComputedStyle(document.getElementById('sortRunsBtn')).display !== 'none',
        disabled: document.getElementById('sortRunsBtn').disabled,
        overflowX: document.documentElement.scrollWidth > window.innerWidth })""")
    chk("dar ekranda buton görünür", small['visible'] is True, small)
    chk("yatay taşma yok", small['overflowX'] is False, small)
    chk("JS hatası yok", not errs, errs[:3])

    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
