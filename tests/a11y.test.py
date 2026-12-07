"""v0.6.0 (4f) — erişilebilirlik, seçim/tıklama korumaları, portre, rehber."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import BASE_URL, URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])

    print("\n[1] Metin seçimi kapalı / girişler açık")
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")
    sel = pg.evaluate("""() => ({
        body: getComputedStyle(document.body).userSelect,
        tile: getComputedStyle(document.querySelector('.tile')).userSelect,
        menu: getComputedStyle(document.querySelector('.okey-menu-card')).userSelect,
        input: (() => { const el = document.getElementById('setName');
            return el ? getComputedStyle(el).userSelect : 'yok'; })(),
        callout: getComputedStyle(document.body).webkitTouchCallout })""")
    chk("gövde seçilemez", sel['body'] == 'none', sel['body'])
    chk("taş seçilemez", sel['tile'] == 'none', sel['tile'])
    chk("menü kartı seçilemez", sel['menu'] == 'none', sel['menu'])
    chk("oyuncu adı seçilebilir", sel['input'] == 'text', sel['input'])
    chk("iOS callout kapalı", sel['callout'] in ('none', '', None), sel['callout'])

    print("\n[2] Dokunma / sürükleme korumaları")
    touch = pg.evaluate("""() => ({
        tile: getComputedStyle(document.querySelector('.tile')).touchAction,
        btn: getComputedStyle(document.querySelector('.okey-btn')).touchAction,
        overscroll: getComputedStyle(document.body).overscrollBehaviorY })""")
    chk("taşta touch-action none", touch['tile'] == 'none', touch['tile'])
    chk("butonda touch-action manipulation", touch['btn'] == 'manipulation', touch['btn'])
    chk("overscroll contain/none", touch['overscroll'] in ('contain', 'none'), touch['overscroll'])
    ctx = pg.evaluate("""() => { const rack = document.getElementById('rack');
        const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        rack.dispatchEvent(e);
        const body = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        document.body.dispatchEvent(body);
        return { rack: e.defaultPrevented, body: body.defaultPrevented }; }""")
    chk("oyun yüzeyinde sağ tık engelli", ctx['rack'], ctx)
    chk("gövdede sağ tık serbest", not ctx['body'], ctx)

    print("\n[3] Klavye ile ıstaka")
    pg.evaluate("() => document.querySelector('.rack-slot .tile').focus()")
    pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    k1 = pg.evaluate("""() => ({sel: !!__okeyDebug.state.selectedId,
        focused: document.activeElement.classList.contains('tile'),
        role: document.activeElement.getAttribute('role'),
        pressed: document.activeElement.getAttribute('aria-pressed'),
        label: document.activeElement.getAttribute('aria-label')})""")
    chk("Enter taşı seçer", k1['sel'] and k1['focused'], k1)
    chk("role=button + aria-pressed", k1['role'] == 'button' and k1['pressed'] == 'true', k1)
    chk("aria-label seçimi bildirir", 'seçili' in (k1['label'] or ''), k1['label'])
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(120)
    chk("ok tuşu odak taşır", pg.evaluate("() => document.activeElement.classList.contains('tile')"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    chk("Esc seçimi iptal eder", pg.evaluate("() => __okeyDebug.state.selectedId") is None)

    print("\n[4] Kısayollar")
    pg.evaluate("""() => { const st = __okeyDebug.state;
        st.phase = 'draw'; st.turn = 0; st.isFirstMove = false;
        __okeyDebug.refreshPlans(); __okeyDebug.render(); }""")
    pg.wait_for_timeout(150)
    before = pg.evaluate("() => __okeyDebug.state.players[0].hand.length")
    pg.keyboard.press('d'); pg.wait_for_timeout(400)
    after = pg.evaluate("() => __okeyDebug.state.players[0].hand.length")
    chk("D desteden çeker", after == before + 1, (before, after))

    print("\n[5] Modal odak tuzağı")
    pg.click('#rulesBtn'); pg.wait_for_timeout(300)
    t1 = pg.evaluate("""() => ({open: !document.getElementById('rulesModal').hidden,
        inside: document.getElementById('rulesModal').contains(document.activeElement)})""")
    chk("kurallar açıldı, odak içeride", t1['open'] and t1['inside'], t1)
    for _ in range(12):
        pg.keyboard.press('Tab')
    t2 = pg.evaluate("() => document.getElementById('rulesModal').contains(document.activeElement)")
    chk("Tab pencereden kaçmıyor", t2)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    t3 = pg.evaluate("""() => ({closed: document.getElementById('rulesModal').hidden,
        focus: document.activeElement.id})""")
    chk("Esc kapatır, odak geri döner", t3['closed'] and t3['focus'] == 'rulesBtn', t3)

    print("\n[6] aria-live duyuruları")
    pg.evaluate("() => window.OkeyGame.announce('Test duyurusu', true)")
    # kuyruk + throttle (900 ms) + konuşma süresi (700 ms)
    for _ in range(20):
        pg.wait_for_timeout(200)
        if 'Test duyurusu' in pg.evaluate("() => document.getElementById('okeyLive').textContent"):
            break
    chk("canlı bölge güncellendi", 'Test duyurusu' in pg.evaluate("() => document.getElementById('okeyLive').textContent"))
    chk("aria-live=polite", pg.evaluate("""() => { const el = document.getElementById('okeyLive');
        return el.getAttribute('aria-live') === 'polite' && el.getAttribute('role') === 'status'; }"""))

    print("\n[7] Namespace + AdGuard kuralı")
    ns = pg.evaluate("""() => ({
        modal: document.querySelectorAll('.modal').length,
        btn: document.querySelectorAll('.btn').length,
        okeyModal: document.querySelectorAll('.okey-modal').length,
        okeyBtn: document.querySelectorAll('.okey-btn').length })""")
    chk("jenerik .modal kalmadı", ns['modal'] == 0, ns)
    chk("jenerik .btn kalmadı", ns['btn'] == 0, ns)
    chk("okey- sınıfları var", ns['okeyModal'] > 0 and ns['okeyBtn'] > 0, ns)
    pg.add_style_tag(content='.btn, .modal, .menu-btn { position: absolute !important; }')
    ns2 = pg.evaluate("""() => { const btn = document.querySelector('#openBtn');
        const r = btn.getBoundingClientRect(); return { pos: getComputedStyle(btn).position,
        w: Math.round(r.width), h: Math.round(r.height) }; }""")
    chk("eski jenerik kurallar etkisiz", ns2['pos'] != 'absolute' and ns2['h'] > 20, ns2)
    chk("JS hatası yok [1-7]", not errs, errs[:2])
    pg.close()

    print("\n[8] Portre kapısı")
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    e2 = []; pg.on('pageerror', lambda e: e2.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(900)
    pg.set_viewport_size({'width': 520, 'height': 900}); pg.wait_for_timeout(500)
    p1 = pg.evaluate("""() => ({hidden: document.getElementById('portraitGate').hidden,
        paused: __okeyDebug.state.paused})""")
    chk("portrede kapı görünür + duraklatıldı", (not p1['hidden']) and p1['paused'], p1)
    pg.set_viewport_size({'width': 900, 'height': 520}); pg.wait_for_timeout(700)
    p2 = pg.evaluate("""() => ({hidden: document.getElementById('portraitGate').hidden,
        paused: __okeyDebug.state.paused})""")
    chk("yatayda kapı kapanır + devam", p2['hidden'] and not p2['paused'], p2)
    chk("JS hatası yok [8]", not e2, e2[:2])
    pg.close()

    print("\n[9] İlk kullanım rehberi (normal açılış)")
    pg = b.new_page(viewport={'width': 1366, 'height': 768})
    e3 = []; pg.on('pageerror', lambda e: e3.append(str(e)))
    pg.goto(BASE_URL, wait_until='load'); pg.wait_for_timeout(500)
    pg.click('#menuNewBtn'); pg.wait_for_timeout(1500)
    o1 = pg.evaluate("() => !document.getElementById('onboarding').hidden")
    chk("ilk oyunda rehber açılır", o1)
    steps = []
    for _ in range(2):
        pg.click('#onbNext'); pg.wait_for_timeout(200)
        steps.append(pg.evaluate("() => document.getElementById('onbStep').textContent"))
    chk("3 adım ilerliyor", steps == ['2 / 3', '3 / 3'], steps)
    pg.click('#onbNext'); pg.wait_for_timeout(300)
    o2 = pg.evaluate("""() => ({hidden: document.getElementById('onboarding').hidden,
        done: localStorage.getItem('okey.onboarding.v1')})""")
    chk("rehber kapandı + kaydedildi", o2['hidden'] and o2['done'] == 'done', o2)
    pg.reload(wait_until='load'); pg.wait_for_timeout(500)
    pg.click('#menuNewBtn'); pg.wait_for_timeout(1500)
    chk("ikinci oyunda gösterilmez", pg.evaluate("() => document.getElementById('onboarding').hidden"))
    chk("JS hatası yok [9]", not e3, e3[:2])
    pg.close()

    print("\n[10] debug modunda rehber açılmaz")
    pg = b.new_page(viewport={'width': 1366, 'height': 768})
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1200)
    chk("debug: rehber kapalı", pg.evaluate("() => document.getElementById('onboarding').hidden"))
    pg.close()

    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
