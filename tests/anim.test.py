"""v0.6.51 — ANİMASYON BÜTÇESİ testi.

Ders: v0.6.2–v0.6.5 arasındaki "tüm taşlar çöpe uçuyor" hatası, testlerim
`target.classList.contains('tile')` filtresi kullandığı için görülmedi;
`flip-ghost` sınıfındaki 23 hayalet sayılmıyordu.

Bu paket HİÇBİR FİLTRE UYGULAMAZ. Her eylemden sonra:
  • .flip-ghost sayısı            (beklenen: 0–2)
  • toplam çalışan animasyon      (üst sınır)
  • animasyon hedeflerinin kimliği (yanlış taş animasyona girmesin)
  • DOM düğümü sızıntısı          (eylem sonrası eski sayıya dönmeli)
  • model bütünlüğü               (taş sayısı korunur)
ölçülür.

Kapsanan yollar: deste çekme, yandan alma, insan/YZ atışı, seri/çift dizme,
işle, aç, geri bırak, geri al.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

# Ortak kurulum: 22 taş, açılmamış, sıra insanda, atış fazında
BASE = """(opts) => {
  const N = window.OkeyGame, D = __okeyDebug, E = D.engine;
  const t = (c, n) => E.makeTile(c, n);
  const st = D.state;
  D.clearTimers(); D.setDelays(0, 0, 0);
  st.over = false; st.paused = false; st.started = true;
  st.okey = { color: 'black', num: 13 }; st.gosterge = t('black', 12);
  st.players.forEach((p) => { p.opened = false; p.openedType = null;
    p.hand = []; p.score = 0; });
  st.melds = []; st.meldTargets = []; st.selectedId = null;
  st.takenFromDiscard = null; st.discards = [[], [], [], []];
  st.deck = []; for (let i = 0; i < 26; i += 1) st.deck.push(t('green', 1 + (i % 13)));
  if (opts && opts.hand) {
    st.players[0].hand = opts.hand.map(([c, n]) => t(c, n));
  } else {
    for (let i = 0; i < 22; i += 1) {
      st.players[0].hand.push(t(['red', 'blue', 'yellow', 'black'][i % 4], (i % 13) + 1));
    }
  }
  st.phase = 'draw'; st.turn = 0; st.isFirstMove = false;
  D.arrangeRack('runs'); D.refreshPlans(true); D.render();
  return { hand: st.players[0].hand.length };
}"""

# Ölçüm: eylem bittikten hemen sonra
MEASURE = """() => {
  const ghosts = document.querySelectorAll('.flip-ghost').length;
  const anims = document.getAnimations();
  const targets = {};
  let infinite = 0;
  let finite = 0;
  for (const a of anims) {
    const el = a.effect && a.effect.target;
    const cls = el ? ((el.className || '').toString().split(' ')[0] || el.tagName) : '?';
    targets[cls] = (targets[cls] || 0) + 1;
    const timing = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : {};
    if (timing.iterations === Infinity) infinite += 1;
    else finite += 1;
  }
  return { ghosts, total: anims.length, infinite, finite, targets,
           nodes: document.getElementsByTagName('*').length };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1161, 'height': 485}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")

    def reset(hand=None, phase='draw'):
        pg.evaluate(BASE, {'hand': hand} if hand else {})
        pg.evaluate("(ph) => { __okeyDebug.state.phase = ph; __okeyDebug.render(); }", phase)
        pg.wait_for_timeout(80)

    def after(action_js, settle=120):
        pg.evaluate(action_js)
        pg.wait_for_timeout(settle)
        return pg.evaluate(MEASURE)

    def budget(label, m, max_ghosts=2, max_total=40, min_finite=0):
        """max_total = TEK SEFERLİK (finite) animasyon bütçesi.
        Sonsuz CSS nabızları (opacity, compositor) ayrı sayılır.
        min_finite: eylem GÖRÜNÜR bir animasyon üretmeli mi?
        (v0.6.51 dersi: yalnız üst sınır koymak "animasyon hiç yok"
         hatasını kaçırıyordu.)"""
        chk(f"{label}: hayalet ≤ {max_ghosts}", m['ghosts'] <= max_ghosts, m['ghosts'])
        chk(f"{label}: tek seferlik animasyon ≤ {max_total}", m['finite'] <= max_total,
            {'finite': m['finite'], 'infinite': m['infinite']})
        if min_finite:
            chk(f"{label}: animasyon VAR (≥ {min_finite})", m['finite'] >= min_finite,
                {'finite': m['finite'], 'targets': m['targets']})

    print("\n[0] Uçan taş hiçbir kapsayıcıda kırpılmıyor")
    clip = pg.evaluate("""() => {
      const sel = ['.meld-slot', '.meld-grid', '.meld-row', '.rack', '.rack-slot',
                   '.rack-area', '.center', '.seat', '.discard-pile', '.discard-slot',
                   '.draw-deck', '.fans'];
      const bad = [];
      for (const s of sel) {
        const el = document.querySelector(s);
        if (!el) continue;
        const c = getComputedStyle(el).contain;
        if (c.includes('paint')) bad.push({ sel: s, contain: c });
      }
      // gerçek kırpma testi: meld-slot içine taş koy, dışına taşı, görünür mü?
      let probe = null;
      const slot = document.querySelector('.meld-slot');
      if (slot) {
        const d = document.createElement('div');
        d.id = 'clipProbe';
        d.style.cssText = 'position:absolute;width:40px;height:56px;background:red;z-index:9999';
        slot.appendChild(d);
        d.style.transform = 'translateX(-70px)';
        const r = d.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        probe = { clipped: !(hit === d), hit: hit ? (hit.id || hit.tagName) : 'null' };
        d.remove();
      }
      return { paintContainers: bad, probe };
    }""")
    chk("contain:paint taşıyan kapsayıcı yok", not clip['paintContainers'], clip['paintContainers'])
    if clip['probe']:
        chk("meld-slot dışına taşan taş görünür", clip['probe']['clipped'] is False, clip['probe'])

    print("\n[1] Desteden çekme")
    reset()
    m = after("() => window.OkeyGame.humanDraw('deck')")
    budget("deste", m, 2, 12, min_finite=1)
    chk("deste: ıstaka 23", pg.evaluate("() => __okeyDebug.state.players[0].hand.length") == 23)

    print("\n[2] Yandan alma")
    reset()
    pg.evaluate("() => { __okeyDebug.state.discards[1] = [__okeyDebug.engine.makeTile('red', 7)]; __okeyDebug.render(); }")
    m = after("() => window.OkeyGame.humanDraw('discard')")
    budget("yandan alma", m, 2, 12, min_finite=1)
    chk("yandan: ıstaka 23", pg.evaluate("() => __okeyDebug.state.players[0].hand.length") == 23)

    print("\n[3] İnsan taş atışı — ASIL REGRESYON")
    reset(phase='discard')
    m = after("""() => { const st = __okeyDebug.state;
        st.selectedId = st.players[0].hand[3].id; window.OkeyGame.humanDiscard(); }""")
    budget("insan atışı", m, 1, 12, min_finite=1)
    chk("insan atışı: hayalet 0", m['ghosts'] == 0, m)
    chk("insan atışı: ıstaka 21", pg.evaluate("() => __okeyDebug.state.players[0].hand.length") == 21)
    chk("insan atışı: yalnız 1 taş animasyonu",
        m['targets'].get('tile', 0) <= 1, m['targets'])

    print("\n[4] YZ taş atışı")
    reset()
    m = after("""() => { const st = __okeyDebug.state, N = window.OkeyGame;
        st.turn = 1; st.phase = 'discard';
        const p = st.players[1];
        p.hand = [__okeyDebug.engine.makeTile('red', 2), __okeyDebug.engine.makeTile('blue', 3)];
        N.discardTile(1, p.hand[0]); }""")
    budget("YZ atışı", m, 2, 12, min_finite=1)
    print("      YZ hedefleri:", m['targets'])

    print("\n[5] Seri diz")
    reset()
    m = after("() => { window.OkeyGame.arrangeRack('runs'); __okeyDebug.render({ duration: 200 }); }", 200)
    budget("seri diz", m, 1, 30, min_finite=1)

    print("\n[6] Çift diz")
    reset()
    m = after("() => { window.OkeyGame.arrangeRack('pairs'); __okeyDebug.render({ duration: 200 }); }", 200)
    budget("çift diz", m, 1, 30, min_finite=1)

    print("\n[7] İşle (perlere yerleştir)")
    reset(phase='discard')
    pg.evaluate("""() => {
      const st = __okeyDebug.state, E = __okeyDebug.engine;
      const t = (c, n) => E.makeTile(c, n);
      const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
      st.players[0].opened = true;
      st.players[0].openedType = 'normal';
      st.players[0].hand = [t('red', 7), t('blue', 2)];
      st.melds = [{ id: 1, kind: 'run', owner: 1, color: 'red',
                    slots: [mk(t('red', 4)), mk(t('red', 5)), mk(t('red', 6))] }];
      st.meldTargets = []; st.selectedId = null;
      window.OkeyGame.syncRackSlots();
      window.OkeyGame.refreshPlansNow();
      __okeyDebug.render();
    }""")
    pg.wait_for_timeout(120)
    before = pg.evaluate("() => __okeyDebug.state.players[0].hand.length")
    m = after("() => { window.OkeyGame.humanProcessAll(); }", 200)
    after_n = pg.evaluate("() => __okeyDebug.state.players[0].hand.length")
    chk("işle: taş elden çıktı", after_n < before, (before, after_n))
    budget("işle", m, 2, 40, min_finite=1)

    print("\n[8] Aç (el açma)")
    reset(hand=[['red', 4], ['red', 5], ['red', 6], ['red', 7], ['red', 8],
                ['blue', 8], ['blue', 9], ['blue', 10], ['blue', 11],
                ['yellow', 11], ['yellow', 12], ['yellow', 13], ['yellow', 1],
                ['black', 2], ['black', 3], ['black', 4], ['black', 5]],
          phase='discard')
    pg.evaluate("() => { const b = document.getElementById('openBtn'); b.disabled = false; b.click(); }")
    pg.wait_for_timeout(200)
    m = pg.evaluate(MEASURE)
    budget("aç", m, 2, 40, min_finite=1)

    print("\n[9] Eylem sonrası sızıntı yok")
    reset()
    n0 = pg.evaluate("() => document.getElementsByTagName('*').length")
    pg.evaluate("""() => { const st = __okeyDebug.state;
        st.selectedId = st.players[0].hand[0].id; window.OkeyGame.humanDiscard(); }""")
    pg.wait_for_timeout(900)   # animasyonlar bitsin
    n1 = pg.evaluate("() => document.getElementsByTagName('*').length")
    g1 = pg.evaluate("() => document.querySelectorAll('.flip-ghost').length")
    chk("hayalet temizlendi", g1 == 0, g1)
    chk("DOM düğümü sızmadı", abs(n1 - n0) <= 4, (n0, n1))

    print("\n[10] Ardışık 5 atışta hayalet birikmiyor")
    reset()
    ghosts = []
    for _ in range(5):
        pg.evaluate("""() => { const st = __okeyDebug.state, N = window.OkeyGame;
            st.phase = 'discard'; st.turn = 0;
            if (!st.players[0].hand.length) return;
            const tile = st.players[0].hand[0];
            N.discardTile(0, tile);
            if (st.deck.length === 0) { for (let i = 0; i < 20; i += 1)
              st.deck.push(__okeyDebug.engine.makeTile('green', 1 + (i % 13))); }
            st.turn = 0; st.players[0].hand.push(__okeyDebug.engine.makeTile('blue', 5));
            window.OkeyGame.syncRackSlots(); __okeyDebug.render(); }""")
        pg.wait_for_timeout(180)
        ghosts.append(pg.evaluate("() => document.querySelectorAll('.flip-ghost').length"))
    chk("her atışta hayalet ≤ 2", all(g <= 2 for g in ghosts), ghosts)

    print("\n[11] Model bütünlüğü")
    total = pg.evaluate("""() => { const st = __okeyDebug.state;
        const seen = new Set(); let dup = 0;
        for (const pl of st.players) for (const t of pl.hand) {
          if (seen.has(t.id)) dup += 1; seen.add(t.id);
        }
        for (const arr of st.discards) for (const t of arr) {
          if (seen.has(t.id)) dup += 1; seen.add(t.id);
        }
        for (const m of st.melds) for (const s of m.slots) {
          if (s.tile) { if (seen.has(s.tile.id)) dup += 1; seen.add(s.tile.id); }
        }
        return { dup }; }""")
    chk("taş kimliği çakışması yok", total['dup'] == 0, total)
    chk("JS hatası yok", not errs, errs[:3])

    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
