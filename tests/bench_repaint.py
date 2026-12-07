"""Tam ekran repaint maliyeti (v0.6.4).

body arka planını 1 px kaydırıp tüm ekranı geçersiz kılar; kare süresi
≈ tam ekran boyama maliyeti. Yazılım raster'ında bu, cihazın "en kötü
durum" kare süresidir.

Kullanım: taskset -c 0 python3 tests/bench_repaint.py v0.6.4 [throttle]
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
  const frames = [];
  let i = 0;
  let prev = performance.now();
  function step(now) {
    if (i > 2) frames.push(now - prev);
    prev = now;
    document.body.style.backgroundPosition = (i % 2 ? '0 0' : '0 1px');
    const grid = document.getElementById('seriesGrid');
    if (grid) grid.style.opacity = (i % 2 ? '1' : '0.999');
    i += 1;
    if (i < 45) requestAnimationFrame(step);
    else {
      const arr = frames.filter((x) => x > 0 && x < 3000);
      const s = [...arr].sort((a, b) => a - b);
      res({
        n: arr.length,
        median: Number((s[Math.floor(arr.length / 2)] || 0).toFixed(1)),
        p95: Number((s[Math.floor(arr.length * 0.95)] || 0).toFixed(1)),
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
        pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1800)
        pg.evaluate(
            "() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0);"
            " __okeyDebug.startRound(); }"
        )
        pg.wait_for_timeout(900)
        cdp = ctx.new_cdp_session(pg)
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': RATE})
        out[label] = pg.evaluate(PROBE)
        ctx.close()
    print(json.dumps(out, ensure_ascii=False))
    b.close()
