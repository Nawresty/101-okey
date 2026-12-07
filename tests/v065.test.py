"""v0.6.5 — kırpma, meld yeniden kurma, uçan taş sırası, tam ekran, diag."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

SETUP_MELDS = """() => {
  const D = __okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n), st = D.state;
  D.clearTimers(); D.setDelays(0, 0, 0);
  st.over = false; st.phase = 'discard'; st.turn = 0; st.paused = false; st.started = true;
  st.okey = { color: 'black', num: 13 }; st.gosterge = t('black', 12);
  st.players.forEach((p) => { p.opened = false; p.openedType = null; p.hand = []; p.score = 0; });
  st.players[0].hand = [t('red', 4), t('red', 5), t('red', 6),
                        t('blue', 8), t('blue', 9), t('blue', 10)];
  st.melds = [
    { id: 1, kind: 'run', owner: 0, slots: [{ tile: t('red', 4) }, { tile: t('red', 5) }, { tile: t('red', 6) }] },
    { id: 2, kind: 'run', owner: 0, slots: [{ tile: t('blue', 8) }, { tile: t('blue', 9) }, { tile: t('blue', 10) }] },
  ];
  st.meldTargets = [];
  st.takenFromDiscard = null; st.discards = [[], [], [], []];
  D.arrangeRack('runs'); D.refreshPlans(true); D.render();
}"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1161, 'height': 485}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")

    print("\n[1] Uçan taş kırpılmıyor (contain: paint kaldırıldı)")
    clip = pg.evaluate("""() => {
      const ra = document.querySelector('.rack-area');
      const probe = document.createElement('div');
      probe.id = 'clipProbe';
      probe.style.cssText = 'position:absolute;left:40px;top:-120px;width:120px;height:120px;background:red;z-index:9999';
      ra.appendChild(probe);
      const r = probe.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + 60, r.y + 60);
      const clipped = !(hit === probe);
      probe.remove();
      return { clipped, hit: hit ? (hit.id || hit.tagName) : 'null' };
    }""")
    chk("rack-area dışına taşan öğe kırpılmıyor", clip['clipped'] is False, clip)
    cont = pg.evaluate("""() => {
      const out = {};
      for (const sel of ['.rack-area', '.rack', '.meld-grid', '.center', '.discard-pile', '.seat']) {
        const el = document.querySelector(sel);
        if (el) out[sel] = getComputedStyle(el).contain;
      }
      return out;
    }""")
    no_paint = [k for k, v in cont.items() if 'paint' in v]
    chk("hiçbir kapsayıcıda contain:paint yok", not no_paint, no_paint or cont)

    print("\n[2] Hedef değişimi meld taşlarını yeniden kurmuyor")
    pg.evaluate(SETUP_MELDS)
    pg.wait_for_timeout(150)
    r2 = pg.evaluate("""() => {
      const before = [...document.querySelectorAll('.meld-slot .tile')];
      __okeyDebug.state.meldTargets = [0];
      window.OkeyGame.renderMelds();
      const after = [...document.querySelectorAll('.meld-slot .tile')];
      let reused = 0;
      for (let i = 0; i < before.length; i += 1) if (before[i] === after[i]) reused += 1;
      return { total: before.length, reused, rebuilt: before.length - reused,
               targetApplied: document.querySelectorAll('.meld-row.is-target').length };
    }""")
    chk("tüm meld taşları korundu", r2['rebuilt'] == 0, r2)
    chk("hedef vurgusu uygulandı", r2['targetApplied'] >= 1, r2)
    pg.wait_for_timeout(100)
    anims = pg.evaluate("""() => document.getAnimations().filter((a) => {
        const k = a.effect.getKeyframes ? a.effect.getKeyframes() : [];
        return k.some((f) => f.transform) && a.effect.target && a.effect.target.classList.contains('tile');
      }).length""")
    chk("hedef değişiminde taş animasyonu yok", anims == 0, anims)

    print("\n[3] Uçan taş en üstte (z-index)")
    z = pg.evaluate("""() => {
      const t = document.querySelector('.rack-slot .tile');
      t.classList.add('is-flipping');
      const s = getComputedStyle(t);
      const res = { z: s.zIndex, pos: s.position, willChange: s.willChange };
      t.classList.remove('is-flipping');
      return res;
    }""")
    chk("uçan taşta z-index var", z['z'] and z['z'] != 'auto', z)
    chk("will-change kapalı (katman patlaması yok)", z['willChange'] in ('auto', ''), z)
    wc = pg.evaluate("""() => {
      let n = 0;
      for (const el of document.querySelectorAll('*')) {
        const w = getComputedStyle(el).willChange;
        if (w && w !== 'auto') n += 1;
      }
      return n;
    }""")
    chk("sayfada will-change katmanı yok", wc == 0, wc)

    print("\n[4] Tam ekran API'si ve düğmeleri")
    fs = pg.evaluate("""() => ({
      api: ['enterFullscreen', 'exitFullscreen', 'toggleFullscreen', 'fullscreenActive'].every(
        (k) => typeof window.OkeyGame[k] === 'function'),
      supported: typeof window.OkeyGame.fullscreenSupported === 'function',
      gateBtn: !!document.getElementById('gateFullscreen'),
      setBtn: !!document.getElementById('setFullscreen'),
    })""")
    chk("API tam", fs['api'], fs)
    chk("portre kapısı düğmesi", fs['gateBtn'], fs)
    chk("ayarlar düğmesi", fs['setBtn'], fs)
    # gerçek fullscreen (headless destekler)
    real = pg.evaluate("""async () => {
      try {
        const r = await window.OkeyGame.enterFullscreen();
        const active = window.OkeyGame.fullscreenActive();
        await window.OkeyGame.exitFullscreen();
        return { ok: r.ok, active, after: window.OkeyGame.fullscreenActive() };
      } catch (err) { return { ok: false, err: String(err).slice(0, 60) }; }
    }""")
    chk("tam ekran açılıp kapanıyor", real.get('ok') is True and real.get('after') is False, real)

    print("\n[5] Diag: GPU / loafTop / will-change alanları")
    pg.goto(URL + '&diag=1', wait_until='load'); pg.wait_for_timeout(1200)
    d = pg.evaluate("() => window.OkeyGame.diagSnapshot()")
    for key in ('gpu', 'loafTop', 'willChangeCount'):
        chk(f"diag alanı: {key}", key in d, list(d.keys())[:12])
    chk("gpu.renderer dolu", bool(d['gpu']['renderer']), d['gpu'])
    chk("gpu.software bool", isinstance(d['gpu']['software'], bool), d['gpu'])

    print("\n[6] Resize debounce (adres barı senaryosu)")
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1200)
    pg.evaluate("() => { window.__fits = 0; const orig = window.OkeyGame.fitMeldGrid;"
                " window.OkeyGame.fitMeldGrid = (...a) => { window.__fits += 1; return orig(...a); }; }")
    for h in (540, 485, 540, 485):
        pg.set_viewport_size({'width': 1161, 'height': h}); pg.wait_for_timeout(80)
    pg.wait_for_timeout(600)
    fits = pg.evaluate("() => window.__fits")
    chk("hızlı resize'da fit sayısı sınırlı", fits <= 3, fits)
    chk("JS hatası yok", not errs, errs[:2])
    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
