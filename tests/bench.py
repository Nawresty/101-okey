"""Performans ölçüm aracı (v0.6.2).

Kullanım:
    taskset -c 0 python3 tests/bench.py v0.6.2 [throttle]
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
import common  # noqa: E402  (env: PLAYWRIGHT_BROWSERS_PATH)
from playwright.sync_api import sync_playwright

VERSION = sys.argv[1] if len(sys.argv) > 1 else 'v0.6.2'
RATE = int(sys.argv[2]) if len(sys.argv) > 2 else 6
ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / 'versions' / VERSION / 'index.html').as_uri() + '?debug=1'

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1161, 'height': 485}, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    cdp = ctx.new_cdp_session(pg)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': RATE})
    cdp.send('Performance.enable')

    render_ms = pg.evaluate("""() => { const t = performance.now();
        for (let i = 0; i < 20; i += 1) window.OkeyGame.render();
        return (performance.now() - t) / 20; }""")

    def metrics():
        m = cdp.send('Performance.getMetrics')['metrics']
        return {x['name']: x['value'] for x in m}

    before = metrics()
    pg.evaluate("""() => {
        window.__long = 0;
        try { new PerformanceObserver((l) => { window.__long += l.getEntries().length; })
            .observe({ entryTypes: ['longtask'] }); } catch (e) {}
        __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0);
        __okeyDebug.startRound();
    }""")
    pg.wait_for_timeout(8000)
    after = metrics()
    long_tasks = pg.evaluate("() => window.__long || 0")

    delta = {k: round(after.get(k, 0) - before.get(k, 0), 4)
             for k in ('LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration')}
    print(json.dumps({
        'version': VERSION,
        'throttle': RATE,
        'render_ms_per_call': round(render_ms, 2),
        'long_tasks': long_tasks,
        **{k: f'{v * 1000:.0f}ms' for k, v in delta.items()},
    }, ensure_ascii=False))
    ctx.close(); b.close()
