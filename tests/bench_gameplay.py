"""Gerçek oyun akışında kare süresi dağılımı (v0.6.4).

YZ turları akarken 400 kare ölçer. Düşük kare sayısı (drop) cihazın
"akıcılık" göstergesidir. bench_repaint tek karelik en kötü durumu,
bu araç ise sürekli akışı ölçer.

Kullanım: taskset -c 0 python3 tests/bench_gameplay.py v0.6.4 [throttle]
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
import common  # noqa: F401
from playwright.sync_api import sync_playwright

VER = sys.argv[1] if len(sys.argv) > 1 else 'v0.6.4'
RATE = int(sys.argv[2]) if len(sys.argv) > 2 else 4
ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'versions' / VER / 'index.html').as_uri() + '?debug=1'

PROBE = """() => new Promise((res) => {
  const f = [];
  let i = 0;
  let prev = performance.now();
  function step(now) {
    if (i > 2) f.push(now - prev);
    prev = now;
    i += 1;
    if (i < 400) requestAnimationFrame(step);
    else {
      const a = f.filter((x) => x > 0 && x < 3000);
      const s = [...a].sort((x, y) => x - y);
      res({
        n: a.length,
        median: Number((s[Math.floor(a.length / 2)] || 0).toFixed(1)),
        p95: Number((s[Math.floor(a.length * 0.95)] || 0).toFixed(1)),
        drop33: a.filter((x) => x > 33).length,
        drop50: a.filter((x) => x > 50).length,
        total: Math.round(a.reduce((x, y) => x + y, 0)),
      });
    }
  }
  requestAnimationFrame(step);
})"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    out = {'version': VER, 'throttle': RATE}
    for label, w, h in [('s8', 1161, 485), ('desktop', 2544, 1394)]:
        ctx = b.new_context(viewport={'width': w, 'height': h},
                            has_touch=w < 2000, is_mobile=w < 2000)
        pg = ctx.new_page()
        pg.goto(URL, wait_until='load'); pg.wait_for_timeout(2000)
        cdp = ctx.new_cdp_session(pg)
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': RATE})
        pg.evaluate(
            "() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(60, 300, 300);"
            " __okeyDebug.startRound(); }"
        )
        pg.wait_for_timeout(600)
        out[label] = pg.evaluate(PROBE)
        ctx.close()
    print(json.dumps(out, ensure_ascii=False))
    b.close()
