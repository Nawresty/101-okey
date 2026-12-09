"""4c — depolama + ayarlar testleri."""
import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import BASE_URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

VPS = [(844,390),(568,320),(932,430),(740,360),(1024,768),(1366,768),(1920,1080),(896,414)]

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])

    print("\n[1] Menüden ayarlar")
    ctx = b.new_context(viewport={'width': 1366, 'height': 768})
    pg = dismiss_onboarding(ctx.new_page()); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE_URL, wait_until='load'); pg.wait_for_timeout(500)
    chk("depolama kullanılabilir", pg.evaluate("() => window.OkeyStorage.isPersistent()"))
    chk("Ayarlar düğmesi etkin", pg.evaluate("() => !document.getElementById('menuSettingsBtn').disabled"))
    pg.click('#menuSettingsBtn'); pg.wait_for_timeout(200)
    chk("ayar penceresi açıldı", pg.evaluate("() => !document.getElementById('settingsModal').hidden"))
    chk("varsayılan ad 'Sen'", pg.evaluate("() => document.getElementById('setName').value") == 'Sen')

    print("\n[2] Ad + kalıcılık")
    pg.fill('#setName', 'Berkay'); pg.wait_for_timeout(200)
    chk("isim plakası", pg.evaluate("() => document.getElementById('youName').textContent") == 'Berkay')
    stored = json.loads(pg.evaluate("() => localStorage.getItem('okey.settings.v1')"))
    chk("depoya yazıldı", stored.get('name') == 'Berkay', stored)
    pg.reload(wait_until='load')
    # v0.6.52: sabit süre yerine uygulamanın hazır olmasını bekle (flaky idi)
    pg.wait_for_function(
        "() => window.OkeyGame && document.getElementById('setName')"
        " && document.getElementById('setName').value === 'Berkay'",
        timeout=8000,
    )
    chk("yenilemede korundu", pg.evaluate("() => document.getElementById('youName').textContent") == 'Berkay')
    chk("form yeniden dolu", pg.evaluate("() => document.getElementById('setName') && document.getElementById('setName').value") == 'Berkay')

    print("\n[3] Animasyon hızı")
    base = pg.evaluate("() => window.OkeyGame.flipDurations.move")
    pg.click('#menuSettingsBtn'); pg.wait_for_timeout(150)
    pg.select_option('#setSpeed', 'fast'); pg.wait_for_timeout(150)
    fast = pg.evaluate("() => window.OkeyGame.flipDurations.move")
    chk("hızlı: süre düştü", fast < base, (base, fast))
    pg.select_option('#setSpeed', 'off'); pg.wait_for_timeout(150)
    off = pg.evaluate("() => window.OkeyGame.flipDurations.move")
    chk("kapalı: süre 0", off == 0, off)
    pg.select_option('#setSpeed', 'normal'); pg.wait_for_timeout(150)
    chk("normal: süre geri", pg.evaluate("() => window.OkeyGame.flipDurations.move") == base)

    print("\n[4] Hareketi azalt")
    pg.select_option('#setMotion', 'reduced'); pg.wait_for_timeout(150)
    red = pg.evaluate("""() => ({attr: document.documentElement.dataset.motion,
        cls: document.documentElement.classList.contains('no-anim'),
        api: window.OkeyGame.prefersReducedMotion(), dur: window.OkeyGame.flipDurations.move})""")
    chk("reduced: attr+class+API", red['attr'] == 'reduced' and red['cls'] and red['api'], red)
    chk("reduced: DUR 0", red['dur'] == 0, red['dur'])
    pg.select_option('#setMotion', 'on'); pg.wait_for_timeout(150)
    chk("açık: geri alındı", pg.evaluate("() => !document.documentElement.classList.contains('no-anim')"))

    print("\n[5] Görsel tercihler + sıfırla")
    pg.select_option('#setTileSize', 'large'); pg.check('#setContrast'); pg.wait_for_timeout(150)
    chk("büyük taş + kontrast", pg.evaluate("() => document.documentElement.classList.contains('is-large-tiles') && document.documentElement.classList.contains('is-high-contrast')"))
    pg.click('#setReset'); pg.wait_for_timeout(200)
    chk("sıfırla: varsayılan", pg.evaluate("""() => ({
        name: document.getElementById('youName').textContent,
        large: document.documentElement.classList.contains('is-large-tiles'),
        hc: document.documentElement.classList.contains('is-high-contrast'),
        store: localStorage.getItem('okey.settings.v1')})""") == {'name':'Sen','large':False,'hc':False,'store':None})
    chk("JS hatası yok [1-5]", not errs, errs[:2])
    ctx.close()

    print("\n[6] Bozuk depo → varsayılan")
    ctx = b.new_context(viewport={'width': 844, 'height': 390})
    pg = dismiss_onboarding(ctx.new_page()); e2 = []
    pg.on('pageerror', lambda e: e2.append(str(e)))
    pg.goto(BASE_URL, wait_until='load'); pg.wait_for_timeout(300)
    pg.evaluate("() => localStorage.setItem('okey.settings.v1', '{bozuk')")
    pg.reload(wait_until='load'); pg.wait_for_timeout(500)
    chk("varsayılana döndü", pg.evaluate("() => document.getElementById('youName').textContent") == 'Sen')
    chk("hata yok", not e2, e2[:2])
    ctx.close()

    print("\n[7] Depolama engelli → bellek içi")
    ctx = b.new_context(viewport={'width': 844, 'height': 390})
    ctx.add_init_script("Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });")
    pg = dismiss_onboarding(ctx.new_page()); e3 = []
    pg.on('pageerror', lambda e: e3.append(str(e)))
    pg.goto(BASE_URL, wait_until='load'); pg.wait_for_timeout(500)
    chk("kalıcı değil", pg.evaluate("() => !window.OkeyStorage.isPersistent()"))
    pg.click('#menuSettingsBtn'); pg.wait_for_timeout(150)
    pg.fill('#setName', 'Misafir'); pg.wait_for_timeout(200)
    chk("bellek içi uygulandı", pg.evaluate("() => document.getElementById('youName').textContent") == 'Misafir')
    chk("not: depolama kapalı", 'Depolama kapalı' in pg.evaluate("() => document.getElementById('settingsNote').textContent"))
    chk("hata yok", not e3, e3[:2])
    ctx.close()

    print("\n[8] Büyük taş + kontrast: 8 ekran taşma")
    ctx = b.new_context()
    pg = dismiss_onboarding(ctx.new_page())
    pg.goto(BASE_URL, wait_until='load'); pg.wait_for_timeout(300)
    pg.evaluate("""() => localStorage.setItem('okey.settings.v1',
        JSON.stringify({version:1, name:'Sen', animSpeed:'normal', motion:'on',
                        tileSize:'large', contrast:true, sound:true}))""")
    ok = 0
    for w, h in VPS:
        q = dismiss_onboarding(ctx.new_page()); q.set_viewport_size({'width': w, 'height': h})
        e = []; q.on('pageerror', lambda x: e.append(str(x)))
        q.goto(BASE_URL, wait_until='load'); q.wait_for_timeout(450)
        d = q.evaluate("""() => { const de = document.documentElement;
          return {ox: de.scrollWidth - de.clientWidth, oy: de.scrollHeight - de.clientHeight,
                  rack: document.querySelectorAll('.rack-slot').length,
                  large: de.classList.contains('is-large-tiles')}; }""")
        good = d['ox'] <= 1 and d['oy'] <= 1 and d['rack'] == 34 and d['large'] and not e
        ok += good
        if not good: print(f"    XX {w}x{h}: {d} {e}")
        q.close()
    chk("8/8 ekran taşmasız", ok == 8, ok)
    ctx.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
