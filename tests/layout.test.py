"""8 ekran yerlesim testi."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES
from playwright.sync_api import sync_playwright

VPS = [(844,390),(932,430),(740,360),(568,320),(1024,768),(1366,768),(1920,1080),(896,414)]

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    ok = 0
    for w, h in VPS:
        pg = b.new_page(viewport={'width': w, 'height': h})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL, wait_until='load'); pg.wait_for_timeout(800)
        d = pg.evaluate("""() => { const de = document.documentElement;
          return {ox: de.scrollWidth-de.clientWidth, oy: de.scrollHeight-de.clientHeight,
                  slots: document.querySelectorAll('.meld-slot').length,
                  rack: document.querySelectorAll('.rack-slot').length}; }""")
        good = d['ox'] <= 1 and d['oy'] <= 1 and d['slots'] == 416 and d['rack'] == 34 and not errs
        ok += good
        print(f"  {'OK ' if good else 'XX '} {w}x{h} tasma=({d['ox']},{d['oy']}) yuva={d['slots']} istaka={d['rack']} hata={len(errs)}")
        pg.close()
    b.close()
chk("8/8 ekran", ok == 8, ok)
print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
