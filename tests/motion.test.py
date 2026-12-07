"""v0.6.1 — animasyon anahtarı, yandan alma animasyonu, teşhis paneli."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

SETUP = """(o) => { const D = __okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n);
  D.clearTimers(); const st = D.state;
  st.over = false; st.phase = 'draw'; st.turn = 0; st.paused = false; st.started = true;
  st.okey = { color: 'black', num: 13 }; st.gosterge = t('black', 12);
  st.players.forEach((p) => { p.opened = false; p.openedType = null;
    p.hand = [t('yellow', 1)]; p.score = 0; });
  st.players[0].hand = [t('blue', 4), t('blue', 5), t('blue', 6)];
  st.takenFromDiscard = null;
  st.discards = [[],[t('red', 7)],[],[]];
  st.deck = []; for (let i = 0; i < 24; i += 1) st.deck.push(t('green', 1 + (i % 13)));
  D.arrangeRack('runs'); D.refreshPlans(); D.render();
}"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])

    print("\n[1] OS 'hareketi azalt' animasyonları kapatmaz")
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    pg.emulate_media(reduced_motion='reduce')
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1400)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")
    o1 = pg.evaluate("""() => ({ os: matchMedia('(prefers-reduced-motion: reduce)').matches,
        app: window.OkeyGame.motionSetting,
        api: window.OkeyGame.prefersReducedMotion(),
        dur: window.OkeyGame.flipDurations.move })""")
    chk("OS reduce açık", o1['os'], o1)
    chk("uygulama 'on'", o1['app'] == 'on', o1)
    chk("API reduced değil", o1['api'] is False, o1)
    chk("DUR > 0 (animasyon açık)", o1['dur'] > 0, o1['dur'])

    print("\n[2] Yandan alma: kaynaktan uçuş animasyonu")
    pg.evaluate(SETUP, {}); pg.wait_for_timeout(200)
    pg.evaluate("() => window.OkeyGame.humanDraw('discard')")
    pg.wait_for_timeout(120)
    a1 = pg.evaluate("""() => ({ stats: window.OkeyGame.animStats(),
        running: document.getAnimations().length })""")
    chk("animasyon sayacı arttı", a1['stats']['lastCount'] >= 1, a1['stats'])
    chk("süre >= 180 ms", a1['stats']['lastDuration'] >= 180, a1['stats']['lastDuration'])
    chk("çalışan animasyon var", a1['running'] >= 1, a1['running'])
    # yeni taşın ilk karesi kaynağa yakın mı? (transform animasyonu)
    start = pg.evaluate("""() => { const el = [...document.querySelectorAll('.rack-slot .tile')]
        .find((n) => n.getAnimations().length); if (!el) return null;
        const anim = el.getAnimations()[0];
        return { has: !!anim, transform: getComputedStyle(el).transform }; }""")
    chk("taşta transform animasyonu", bool(start and start['has']), start)

    print("\n[3] Desteden çekme: animasyon garantisi")
    pg.evaluate(SETUP, {}); pg.wait_for_timeout(200)
    pg.evaluate("() => window.OkeyGame.humanDraw('deck')")
    pg.wait_for_timeout(120)
    d1 = pg.evaluate("() => window.OkeyGame.animStats()")
    chk("desteden çekme animasyonlu", d1['lastCount'] >= 1 and d1['lastDuration'] >= 180, d1)

    print("\n[4] Uygulama 'Azalt' gerçekten kapatır")
    pg.evaluate("""() => localStorage.setItem('okey.settings.v1', JSON.stringify(
        {version:1, name:'Sen', animSpeed:'normal', motion:'reduced',
         tileSize:'normal', contrast:false, sound:true}))""")
    pg.reload(wait_until='load'); pg.wait_for_timeout(1200)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")
    r1 = pg.evaluate("""() => ({ api: window.OkeyGame.prefersReducedMotion(),
        cls: document.documentElement.classList.contains('motion-reduced'),
        dur: window.OkeyGame.flipDurations.move })""")
    chk("azalt: API + sınıf", r1['api'] and r1['cls'], r1)
    chk("azalt: DUR 0", r1['dur'] == 0, r1['dur'])
    pg.evaluate(SETUP, {}); pg.wait_for_timeout(150)
    pg.evaluate("() => window.OkeyGame.humanDraw('discard')")
    pg.wait_for_timeout(150)
    chk("azalt: animasyon yok", pg.evaluate("() => window.OkeyGame.animStats().lastCount") == 0)
    pg.evaluate("""() => localStorage.setItem('okey.settings.v1', JSON.stringify(
        {version:1, name:'Sen', animSpeed:'normal', motion:'on',
         tileSize:'normal', contrast:false, sound:true}))""")
    chk("JS hatası yok [1-4]", not errs, errs[:2])
    pg.close()

    print("\n[5] Yandan alınan taş, dizme sonrası tekrar uçmaz")
    pg2 = dismiss_onboarding(b.new_page(viewport={'width': 1161, 'height': 485}))
    e2 = []; pg2.on('pageerror', lambda e: e2.append(str(e)))
    pg2.goto(URL, wait_until='load'); pg2.wait_for_timeout(1400)
    pg2.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")
    pg2.evaluate(SETUP, {}); pg2.wait_for_timeout(200)
    pg2.evaluate("() => window.OkeyGame.humanDraw('discard')"); pg2.wait_for_timeout(700)
    jumps = []
    for _ in range(2):
        pg2.click('#sortRunsBtn'); pg2.wait_for_timeout(120)
        jumps.append(pg2.evaluate("""() => document.getAnimations()
            .map((a) => { const k = a.effect.getKeyframes ? a.effect.getKeyframes() : [];
                          const t = (k[0] && k[0].transform) || '';
                          const m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(t);
                          return m ? Math.max(Math.abs(+m[1]), Math.abs(+m[2])) : 0; })
            .filter((v) => v > 0)"""))
        pg2.wait_for_timeout(400)
    chk("dizme sonrası uzun sıçrama yok", all(not j or max(j) < 120 for j in jumps), jumps)
    chk("JS hatası yok [5]", not e2, e2[:2])
    cur_v = (Path(__file__).resolve().parents[1] / 'versions' / 'CURRENT').read_text(encoding='utf-8').strip()
    chk("menüde sürüm güncel", pg2.evaluate("() => document.querySelector('.okey-menu-version').textContent") == cur_v, cur_v)
    pg2.close()

    print("\n[6] Çalışan hiçbir animasyon paint tetiklemez")
    pg3 = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    e3 = []; pg3.on('pageerror', lambda e: e3.append(str(e)))
    pg3.goto(URL, wait_until='load'); pg3.wait_for_timeout(1400)
    # tüm nabızları aynı anda tetikle
    pg3.evaluate("""() => {
        const open = document.getElementById('openBtn');
        open.classList.add('is-ready'); open.disabled = false;
        document.getElementById('rack').closest('.rack-area').classList.add('is-active', 'is-turn-start');
        document.querySelectorAll('.discard-pile').forEach((p) => p.classList.add('is-target'));
        document.getElementById('drawPile').classList.add('is-target');
        document.querySelectorAll('.rack-slot').forEach((sl) => { if (!sl.classList.contains('is-filled')) sl.classList.add('is-drop-hint'); });
        document.querySelectorAll('.okey-btn').forEach((b) => b.classList.add('is-ready'));
    }""")
    pg3.wait_for_timeout(500)
    anims = pg3.evaluate("""() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => {
        const k = a.effect.getKeyframes ? a.effect.getKeyframes() : [];
        const props = new Set();
        k.forEach((fr) => Object.keys(fr).forEach((p) => {
          if (!['offset', 'computedOffset', 'easing', 'composite'].includes(p)) props.add(p);
        }));
        const t = a.effect && a.effect.target;
        return { el: ((t && t.className) || '?').toString().slice(0, 40), props: [...props].sort().join(',') };
    })""")
    offending = [a for a in anims if a['props'] and any(
        p not in ('opacity', 'transform') for p in a['props'].split(','))]
    chk("paint tetikleyen animasyon yok", not offending, offending or anims)
    chk("en az 3 nabız çalışıyor", len(anims) >= 3, len(anims))
    # will-change yalnız FLIP sırasında
    wc = pg3.evaluate("""() => {
        const t = document.querySelector('.rack-slot .tile');
        return { cls: t.className, hasFlipping: t.classList.contains('is-flipping') };
    }""")
    chk("will-change sınıfı boşta yok", not wc['hasFlipping'], wc)
    # reduce modunda nabızlar susar
    pg3.evaluate("""() => localStorage.setItem('okey.settings.v1', JSON.stringify(
        {version:1, name:'Sen', animSpeed:'normal', motion:'reduced',
         tileSize:'normal', contrast:false, sound:true}))""")
    pg3.reload(wait_until='load'); pg3.wait_for_timeout(1200)
    chk("JS hatası yok [6]", not e3, e3[:2])
    pg3.close()

    print("\n[7] Teşhis paneli yalnızca ?diag=1")
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(800)
    chk("diag yokken panel yok", pg.evaluate("() => !document.querySelector('.diag-panel')"))
    pg.goto(URL + '&diag=1', wait_until='load'); pg.wait_for_timeout(900)
    d = pg.evaluate("""() => { const el = document.querySelector('.diag-panel');
        const snap = window.OkeyGame.diagSnapshot ? window.OkeyGame.diagSnapshot() : null;
        return { panel: !!el, copy: !!document.querySelector('.diag-copy'),
                 fields: snap ? Object.keys(snap) : [] }; }""")
    chk("panel görünür", d['panel'], d)
    chk("Kopyala düğmesi var", d['copy'])
    for key in ['osReduceMotion', 'appMotion', 'animationsRunning', 'events', 'errors']:
        chk(f"diag alanı: {key}", key in d['fields'], d['fields'])
    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
