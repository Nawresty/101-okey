"""Performans + erisilebilirlik testleri."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES
from playwright.sync_api import sync_playwright

FINITE = """() => document.getAnimations().filter((a) => {
  if (a.playState !== 'running') return false;
  const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
  return !t || t.iterations !== Infinity;
}).length"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 844, 'height': 390})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load')
    pg.wait_for_timeout(1200)
    pg.evaluate("() => window.__okeyDebug.setDelays(0, 0, 0)")

    print("\n[1] 60 FPS — dagitim animasyonu")
    pg.evaluate("""() => {
      window.__fr = []; let last = performance.now();
      const tick = (t) => { window.__fr.push(t - last); last = t;
        if (window.__fr.length < 400) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }""")
    pg.click('#restartBtn')
    pg.wait_for_timeout(2500)
    fr = pg.evaluate("() => window.__fr.slice(2)")
    fr = [x for x in fr if x < 250]
    fr_sorted = sorted(fr)
    avg = sum(fr) / len(fr) if fr else 999
    p95 = fr_sorted[int(len(fr_sorted) * 0.95)] if fr else 999
    chk("kare sayisi >= 120", len(fr) >= 120, len(fr))
    chk("ortalama kare < 17.0 ms (60Hz tolerans)", avg < 17.0, f"{avg:.2f} ms")
    chk("p95 < 25 ms", p95 < 25, f"{p95:.2f} ms")

    print("\n[2] Uzun animasyon zinciri (startRound + 3 YZ turu)")
    pg.evaluate("() => { __okeyDebug.state.dealer = 3; __okeyDebug.setDelays(0,0,0); }")
    pg.evaluate("() => window.__okeyDebug.startRound()")
    pg.wait_for_timeout(6000)
    st = pg.evaluate("""() => ({turn: __okeyDebug.state.turn, phase: __okeyDebug.state.phase,
        over: __okeyDebug.state.over, hand: window.OkeyGame.myPlayer().hand.length})""")
    finite = pg.evaluate(FINITE)
    chk("sira insana geldi", st['turn'] == 0 and not st['over'], st)
    chk("biten zincirde sonlu animasyon 0", finite == 0, finite)
    chk("el 22 (starter insan degil)", st['hand'] in (21, 22), st['hand'])

    print("\n[3] CPU throttle 4x")
    cdp = pg.context.new_cdp_session(pg)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    pg.evaluate("() => { __okeyDebug.state.dealer = 3; __okeyDebug.setDelays(0,0,0); }")
    pg.evaluate("() => window.__okeyDebug.startRound()")
    pg.wait_for_timeout(10000)
    tstate = pg.evaluate("""() => ({turn: __okeyDebug.state.turn, over: __okeyDebug.state.over,
        slots: document.querySelectorAll('.rack-slot .tile').length})""")
    tfin = pg.evaluate(FINITE)
    chk("kilitlenme yok (sira ilerledi)", tstate['turn'] == 0, tstate)
    chk("istakada tas var", tstate['slots'] >= 21, tstate['slots'])
    chk("throttle altinda animasyon tamamlandi", tfin == 0, tfin)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})

    print("\n[4] Hareketi azalt (uygulama ayarı)")
    # v0.6.1: OS tercihi animasyonları kapatmaz; kapatma uygulama ayarındadır.
    pg.evaluate("""() => localStorage.setItem('okey.settings.v1', JSON.stringify(
        {version:1, name:'Sen', animSpeed:'normal', motion:'reduced',
         tileSize:'normal', contrast:false, sound:true}))""")
    pg.reload(wait_until='load')
    pg.wait_for_timeout(1200)
    red = pg.evaluate("""() => ({api: window.OkeyGame.prefersReducedMotion(),
        cls: document.documentElement.classList.contains('motion-reduced'),
        dur: window.OkeyGame.flipDurations.move})""")
    chk("uygulama ayarı: azalt", red['api'] and red['cls'], red)
    chk("azalt: DUR 0", red['dur'] == 0, red['dur'])
    pg.evaluate("() => window.__okeyDebug.startRound()")
    pg.wait_for_timeout(700)
    rfin = pg.evaluate(FINITE)
    chk("azalt modda sonlu animasyon yok", rfin == 0, rfin)
    pg.click('#rulesBtn'); pg.wait_for_timeout(120)
    pg.click('#closeRulesX')
    hidden = pg.evaluate("() => document.getElementById('rulesModal').hidden")
    chk("modal aninda kapandi", hidden is True)
    chk("JS hatasi yok", not errs, errs[:3])

    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
