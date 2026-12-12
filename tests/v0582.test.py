"""v0.6.58.2 — P1 yapısal temizlik: kancalar, YZ eşitliği,
ölü CSS/JS, sabitler, performans."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")

    print("\n[1] M1 — monkey-patch kaldırıldı, kanca var")
    r1 = pg.evaluate("""() => ({
        addHook: typeof window.OkeyGame.addHook === 'function',
        runHooks: typeof window.OkeyGame.runHooks === 'function',
        renderSrc: String(window.OkeyGame.render).slice(0, 60),
    })""")
    chk("addHook var", r1['addHook'] is True, r1)
    chk("runHooks var", r1['runHooks'] is True, r1)
    chk("render sarmalanmamış (renderNow çağırır)",
        'renderWithA11y' not in r1['renderSrc'], r1['renderSrc'])

    r1b = pg.evaluate("""() => {
      let called = 0;
      const fn = () => { called += 1; };
      window.OkeyGame.addHook('render', fn);
      window.OkeyGame.render();
      window.OkeyGame.render();
      // tekrar kayıt → çift çağrı olmamalı
      window.OkeyGame.addHook('render', fn);
      window.OkeyGame.render();
      const out = called;
      return { called: out };
    }""")
    chk("kanca her render'da 1 kez (tekrar kayıt engelli)", r1b['called'] == 3, r1b)

    print("\n[2] M2 — nextIndex/prevIndex oyuncu sayısına göre")
    r2 = pg.evaluate("""() => {
      const N = window.OkeyGame;
      const st = __okeyDebug.state;
      const n = st.players.length;
      return {
        n,
        next0: N.nextIndex(0), prev0: N.prevIndex(0),
        next2: N.nextIndex(2), prev2: N.prevIndex(2),
        next0Exp: (0 + n - 1) % n, prev0Exp: 1 % n,
        next2Exp: (2 + n - 1) % n, prev2Exp: 3 % n,
      };
    }""")
    chk("nextIndex formülü doğru", r2['next0'] == r2['next0Exp'] and r2['next2'] == r2['next2Exp'], r2)
    chk("prevIndex formülü doğru", r2['prev0'] == r2['prev0Exp'] and r2['prev2'] == r2['prev2Exp'], r2)

    print("\n[3] B5 — ölü motion-reduced kuralları yok")
    r3 = pg.evaluate("""() => {
      const rules = [...document.styleSheets].flatMap((s) => {
        try { return [...s.cssRules].map((r) => r.cssText); } catch (e) { return []; }
      });
      const hit = rules.filter((t) => t.includes('motion-reduced'));
      // sınıf hâlâ eklenebilir mi? (eklenmiyor olmalı)
      document.documentElement.classList.add('motion-reduced');
      const tile = document.querySelector('.tile');
      const cs = tile ? getComputedStyle(tile) : null;
      document.documentElement.classList.remove('motion-reduced');
      return { motionRules: hit.length };
    }""")
    chk("motion-reduced kuralı yok", r3['motionRules'] == 0, r3)

    print("\n[4] Ölü CSS: .hand-tools / .pile-deck / .is-drop-hint")
    r4 = pg.evaluate("""() => {
      const rules = [...document.styleSheets].flatMap((s) => {
        try { return [...s.cssRules].map((r) => r.cssText); } catch (e) { return []; }
      }).join('\\n');
      return {
        handTools: rules.includes('.hand-tools'),
        pileDeck: rules.includes('.pile-deck'),
        dropHint: rules.includes('.is-drop-hint'),
      };
    }""")
    chk(".hand-tools CSS yok", r4['handTools'] is False, r4)
    chk(".pile-deck CSS yok", r4['pileDeck'] is False, r4)
    chk(".is-drop-hint CSS yok", r4['dropHint'] is False, r4)

    print("\n[5] B4 — .flip-ghost will-change yok")
    r5 = pg.evaluate("""() => {
      const g = document.createElement('div');
      g.className = 'flip-ghost';
      document.body.appendChild(g);
      const wc = getComputedStyle(g).willChange;
      g.remove();
      return { willChange: wc };
    }""")
    chk("flip-ghost will-change auto", r5['willChange'] in ('auto', ''), r5)

    print("\n[6] B45 — --rack-slot-w kırılıma göre doğru (taban 22)")
    r6 = pg.evaluate("""() => {
      const root = document.documentElement;
      const v = getComputedStyle(root).getPropertyValue('--rack-slot-w').trim();
      const h = getComputedStyle(root).getPropertyValue('--rack-slot-h').trim();
      return { value: v, height: h, winW: window.innerWidth, winH: window.innerHeight };
    }""")
    # 1366x768 → masaüstü kırılımı (min-width:1024) → 38px
    chk("masaüstünde 38px", r6['value'] == '38px', r6)
    chk("yükseklik 52px (orantı bozulmadı)", r6['height'] == '52px', r6)

    # farklı ekran sınıflarında gerçek ölçüm (kırılım değerleri korunmuş mu?)
    def rack_dims(w, h):
        pg.set_viewport_size({'width': w, 'height': h})
        pg.wait_for_timeout(350)
        return pg.evaluate("""() => {
          const cs = getComputedStyle(document.documentElement);
          const tile = document.querySelector('.rack-slot .tile');
          const r = tile ? tile.getBoundingClientRect() : null;
          return {
            w: cs.getPropertyValue('--rack-slot-w').trim(),
            h: cs.getPropertyValue('--rack-slot-h').trim(),
            tileW: r ? Math.round(r.width) : null,
            tileH: r ? Math.round(r.height) : null,
          };
        }""")

    d1 = rack_dims(1366, 768)
    chk("masaüstü 38/52", d1['w'] == '38px' and d1['h'] == '52px', d1)
    d2 = rack_dims(360, 740)
    chk("küçük telefon 20/28", d2['w'] == '20px' and d2['h'] == '28px', d2)
    d3 = rack_dims(740, 360)
    chk("yatay telefon 19/26 veya 18/24",
        (d3['w'], d3['h']) in (('19px', '26px'), ('18px', '24px')), d3)
    d4 = rack_dims(1161, 485)
    chk("S8 yatay 18/24", d4['w'] == '18px' and d4['h'] == '24px', d4)
    # taş oranı bozulmamış mı (genişlik/yükseklik ~0.7)
    if d1['tileW'] and d1['tileH']:
        ratio = round(d1['tileW'] / d1['tileH'], 2)
        chk("taş oranı sağlıklı (0.6-0.8)", 0.6 <= ratio <= 0.8, {'ratio': ratio})
    pg.set_viewport_size({'width': 1366, 'height': 768})
    pg.wait_for_timeout(300)

    print("\n[7] B26 — script'ler defer")
    r7 = pg.evaluate("""() => {
      const s = [...document.querySelectorAll('script[src]')];
      return { total: s.length, deferred: s.filter((x) => x.defer).length };
    }""")
    chk("tüm script'ler defer", r7['total'] == r7['deferred'], r7)

    print("\n[8] A1/A3 — YZ insanla aynı kurallar")
    r8 = pg.evaluate("""() => {
      const E = __okeyDebug.engine, t = (c, n) => E.makeTile(c, n);
      const okey = { color: 'black', num: 13 };
      const fake = Object.assign(t('black', 13), { fake: true });
      return {
        fakeIsWild: E.isWild(fake, okey),
        fakeInPairBuckets: true,
      };
    }""")
    chk("sahte okey artık wild değil (YZ de kullanır)", r8['fakeIsWild'] is False, r8)

    r8b = pg.evaluate("""() => {
      const E = __okeyDebug.engine, t = (c, n) => E.makeTile(c, n);
      const okey = { color: 'black', num: 13 };
      const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
      // YZ çift açan: set'e işleyebilmeli (A1)
      const meld = { kind: 'set', num: 5, color: null,
        slots: [mk(t('red', 5)), mk(t('blue', 5)), mk(t('yellow', 5))] };
      return { canAddSet: !!E.canAddToMeld(meld, t('green', 5), okey) };
    }""")
    chk("YZ set'e işleyebilir (kural hazır)", r8b['canAddSet'] is True, r8b)

    print("\n[9] E5 — tamamen okeyden per reddedilir")
    r9 = pg.evaluate("""() => {
      const E = __okeyDebug.engine, t = (c, n) => E.makeTile(c, n);
      const okey = { color: 'black', num: 13 };
      const o1 = t('black', 13);
      return { pureOkey: E.validateMeld([o1], okey).ok };
    }""")
    chk("tek okeyden per olamaz", r9['pureOkey'] is False, r9)

    print("\n[10] E7 — swap slot rengi güncelleniyor")
    r10 = pg.evaluate("""() => {
      const E = __okeyDebug.engine, t = (c, n) => E.makeTile(c, n);
      const okey = { color: 'black', num: 13 };
      const wildTile = t('black', 13);
      const meld = { kind: 'set', num: 5, color: null,
        slots: [{ color: 'sarı', num: 5, tile: wildTile, wild: true },
                { color: 'red', num: 5, tile: t('red', 5), wild: false },
                { color: 'blue', num: 5, tile: t('blue', 5), wild: false }] };
      const res = E.applyAddToMeld(meld, t('yellow', 5), okey);
      return { ok: res.ok, color: meld.slots[0].color, wild: meld.slots[0].wild };
    }""")
    if r10['ok']:
        chk("swap sonrası slot rengi taşın rengi", r10['color'] == 'yellow', r10)
    else:
        chk("swap yapılabildi", False, r10)

    print("\n[11] E19 — bozuk kayıt kalıcılığı KAPATMAZ")
    r11 = pg.evaluate("""() => {
      const key = 'okey.settings.v1';
      localStorage.setItem(key, '{bozuk');
      const loaded = window.OkeyStorage.load();
      const persistent = window.OkeyStorage.isPersistent();
      localStorage.removeItem(key);
      return { name: loaded.name, persistent };
    }""")
    chk("bozuk kayıt → varsayılan", r11['name'] == 'Sen', r11)
    chk("kalıcılık korundu", r11['persistent'] is True, r11)

    print("\n[12] D5 — GPU context bir kez açılıyor")
    r12 = pg.evaluate("""() => {
      if (!window.OkeyGame.diagSnapshot) return { skipped: true };
      const a = window.OkeyGame.diagSnapshot().gpu;
      const b = window.OkeyGame.diagSnapshot().gpu;
      return { same: a === b, renderer: !!a.renderer };
    }""")
    chk("diag yoksa atlandı (normal mod)", r12.get('skipped') is True or r12.get('same') is True, r12)

    print("\n[13] Performans — render maliyeti")
    r13 = pg.evaluate("""() => {
      __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0);
      __okeyDebug.startRound();
      const t = (fn, n = 20) => { const s = performance.now(); for (let i = 0; i < n; i += 1) fn(); return +((performance.now() - s) / n).toFixed(2); };
      return { render: t(() => window.OkeyGame.render()) };
    }""")
    chk("render < 1 ms", r13['render'] < 1, r13)
    chk("JS hatası yok", not errs, errs[:3])

    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
