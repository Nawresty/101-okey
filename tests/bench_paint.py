"""Boyama (paint) maliyeti ölçümü.

Her karede bir bölgeyi geçersiz kılıp kare süresini ölçer.
Kare süresi ≈ o bölgenin yeniden boyanma maliyeti.

Kullanım: taskset -c 0 python3 tests/bench_paint.py v0.6.3 [throttle]
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
import common  # noqa: F401  (env)
from playwright.sync_api import sync_playwright

VER = sys.argv[1] if len(sys.argv) > 1 else 'v0.6.3'
RATE = int(sys.argv[2]) if len(sys.argv) > 2 else 4
ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'versions' / VER / 'index.html').as_uri() + '?debug=1'

PROBE = """(selector) => new Promise((resolve) => {
  const el = document.querySelector(selector);
  if (!el) return resolve(null);
  const frames = [];
  let i = 0;
  const t0 = performance.now();
  function step(now) {
    if (i > 0) frames.push(now - t0 - frames.reduce((a, b) => a + b, 0));
    el.classList.toggle('bench-invalidate');
    i += 1;
    if (i < 70) requestAnimationFrame(step);
    else {
      const arr = frames.slice(3).filter((x) => x > 0 && x < 2000);
      const sorted = [...arr].sort((a, b) => a - b);
      resolve({
        n: arr.length,
        median: Number((sorted[Math.floor(arr.length / 2)] || 0).toFixed(2)),
        p95: Number((sorted[Math.floor(arr.length * 0.95)] || 0).toFixed(2)),
      });
    }
  }
  requestAnimationFrame(step);
})"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1161, 'height': 485}, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(2200)
    pg.evaluate(
        "() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0);"
        " __okeyDebug.startRound(); }"
    )
    pg.wait_for_timeout(1200)
    cdp = ctx.new_cdp_session(pg)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': RATE})
    # geçersiz kılma sınıfı: yalnızca boyamayı zorlar (layout yok)
    css = (
        ".bench-invalidate .meld-slot { background-color: rgba(0,0,0,0.21) !important; }"
        ".bench-invalidate .rack-area::after { opacity: 0.4 !important; }"
        ".bench-invalidate #rack .tile { background-color: #f8f0dc !important; }"
    )
    pg.add_style_tag(content=css)
    out = {'version': VER, 'throttle': RATE}
    for label, sel in [('meld-grid', '#seriesGrid'), ('rack', '.rack-area'), ('fans', '#fanTop')]:
        out[label] = pg.evaluate(PROBE, sel)
    print(json.dumps(out, ensure_ascii=False))
    ctx.close(); b.close()
