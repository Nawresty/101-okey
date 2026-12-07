"""v0.5.0 (4e) — S1 dizilimden açma, G9 canlı puan, sürükleyerek bitiş, düğme emekliliği."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES
from playwright.sync_api import sync_playwright

SETUP = """(o) => { const D = __okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n);
  D.clearTimers(); const st = D.state;
  st.over = false; st.phase = o.phase || 'discard'; st.turn = o.turn || 0;
  st.started = true; st.paused = false;
  st.okey = { color: 'black', num: 13 }; st.gosterge = t('black', 12);
  st.discards = [[],[],[],[]]; st.pairAreaOwner = null; st.undo = null;
  st.players.forEach((p) => { p.opened = !!o.opened; p.openedType = o.opened ? 'normal' : null;
    p.hand = [t('yellow', 1)]; p.score = 0; });
  D.setHand(0, o.hand.map(([c, n]) => t(c, n)));
  st.melds = (o.melds || []).map((m, i) => ({ id: i + 1, owner: 0, addedBy: 0, kind: m.kind || 'run',
    color: m.color, start: 0, end: 0,
    slots: m.slots.map((s) => ({ color: s.c, num: s.n,
      tile: s.tile ? t(s.tile[0], s.tile[1]) : t(s.c, s.n), wild: !!s.wild })) }));
  st.deck = []; for (let i = 0; i < 24; i += 1) st.deck.push(t('red', 1 + (i % 13)));
  st.takenFromDiscard = null; st.selectedId = null; st.meldTargets = [];
  ['resultModal','finishModal','rulesModal','matchModal','confirmModal','howModal','settingsModal','startMenu','pauseMenu']
    .forEach((id) => { const el = document.getElementById(id); if (el) el.hidden = true; });
  st.rackLayout = 'runs'; st.rackSlots = new Array(34).fill(null);
  if (o.arrange === false) window.OkeyGame.syncRackSlots(); else D.arrangeRack('runs');
  D.refreshPlans(); D.render();
}"""

def box(pg, sel):
    return pg.evaluate("""(sel) => { const r = document.querySelector(sel).getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }""", sel)

def tile_box(pg, color, num):
    return pg.evaluate("""([c, n]) => { const me = window.OkeyGame.myPlayer();
      const t = me.hand.find((x) => x.color === c && x.num === n);
      const idx = __okeyDebug.state.rackSlots.indexOf(t.id);
      const el = document.querySelector('.rack-slot[data-index="' + idx + '"] .tile');
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }""", [color, num])

def drag(pg, a, b):
    pg.mouse.move(a['x'], a['y']); pg.mouse.down()
    pg.mouse.move(b['x'], b['y'], steps=10); pg.mouse.up()

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1366, 'height': 768})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1200)

    print("\n[1] Düğme emekliliği")
    chk("Taş At düğmesi yok", pg.evaluate("() => !document.getElementById('discardBtn')"))
    chk("Bitir düğmesi yok", pg.evaluate("() => !document.getElementById('finishBtn')"))
    chk("Aç/İşle/Çift Aç duruyor", pg.evaluate("""() => ['openBtn','processBtn','pairOpenBtn']
        .every((id) => !!document.getElementById(id))"""))
    chk("Geri Al başta gizli", pg.evaluate("() => document.getElementById('undoBtn').hidden"))

    print("\n[2] G9 canlı puan")
    pg.evaluate(SETUP, {"hand": [["red",1],["red",2],["red",3],["blue",5]]})
    pg.wait_for_timeout(300)
    g1 = pg.evaluate("""() => ({v: __okeyDebug.state.rackValue,
        text: document.getElementById('rackValue').textContent,
        hidden: document.getElementById('rackValue').hidden})""")
    chk("puan = per toplamı (6)", g1['v'] == 6 and '6 / 101' == g1['text'] and not g1['hidden'], g1)
    pg.evaluate(SETUP, {"hand": [["red",10],["red",11],["red",12],["blue",5]]})
    pg.wait_for_timeout(300)
    g2 = pg.evaluate("""() => ({v: __okeyDebug.state.rackValue,
        ready: document.getElementById('rackValue').classList.contains('is-ready'),
        plan: !!__okeyDebug.state.openingPlan})""")
    chk("33 puan hazır değil", g2['v'] == 33 and not g2['ready'] and not g2['plan'], g2)

    print("\n[3] S1 — açma ıstaka diziliminden")
    hand = [["red",10],["red",11],["red",12],["blue",7],["yellow",7],["black",7],
            ["black",5],["black",6],["black",7],["yellow",9],["yellow",10],["yellow",11],["yellow",2]]
    pg.evaluate(SETUP, {"hand": hand, "arrange": False}); pg.wait_for_timeout(200)
    chk("dizmeden plan yok (dağınık el)", pg.evaluate("() => !__okeyDebug.state.openingPlan"))
    pg.evaluate("() => document.getElementById('sortRunsBtn').click()"); pg.wait_for_timeout(400)
    s1 = pg.evaluate("""() => ({plan: !!__okeyDebug.state.openingPlan,
        value: __okeyDebug.state.openingPlan && __okeyDebug.state.openingPlan.value,
        clusters: __okeyDebug.engine.readRackClusters(__okeyDebug.state.rackSlots,
          window.OkeyGame.myPlayer().hand, __okeyDebug.state.okey, __okeyDebug.state.rackLayout)
          .filter((c) => c.valid).length})""")
    chk("dizince plan var", s1['plan'], s1)
    chk("puan ≥ 101", s1['value'] >= 101, s1['value'])
    pg.evaluate("() => window.OkeyGame.humanOpen()"); pg.wait_for_timeout(600)
    o1 = pg.evaluate("""() => ({opened: __okeyDebug.state.players[0].opened,
        melds: __okeyDebug.state.melds.length,
        badge: document.getElementById('rackValue').textContent})""")
    chk("açıldı, perler masada", o1['opened'] and o1['melds'] >= 3, o1)
    chk("açtıktan sonra 'kalan' gösterir", o1['badge'].startswith('kalan'), o1['badge'])

    print("\n[4] S1 — açılan perler dizilimle birebir")
    pg.evaluate(SETUP, {"hand": hand}); pg.wait_for_timeout(150)
    pg.evaluate("() => document.getElementById('sortRunsBtn').click()"); pg.wait_for_timeout(400)
    cmp = pg.evaluate("""() => { const D = __okeyDebug, E = D.engine, me = window.OkeyGame.myPlayer();
      const clusters = E.readRackClusters(D.state.rackSlots, me.hand, D.state.okey, D.state.rackLayout)
        .filter((c) => c.valid && c.size >= 3);
      const rackSig = clusters.map((c) => c.tiles.map((t) => t.color + t.num).sort().join(',')).sort();
      const plan = D.state.openingPlan;
      const planSig = plan.melds.map((m) => m.slots.filter((s) => s.tile)
        .map((s) => s.tile.color + s.tile.num).sort().join(',')).sort();
      return { rackSig, planSig, same: JSON.stringify(rackSig) === JSON.stringify(planSig) }; }""")
    chk("dizilim = açılan perler", cmp['same'], cmp['rackSig'])

    print("\n[5] S1 — geçersiz küme per sayılmaz")
    bad = [["red",1],["red",2],["red",4],["blue",9],["yellow",9]]
    pg.evaluate(SETUP, {"hand": bad}); pg.wait_for_timeout(150)
    pg.evaluate("() => document.getElementById('sortRunsBtn').click()"); pg.wait_for_timeout(350)
    chk("boşluklu seri plan üretmez", pg.evaluate("""() => { const D = __okeyDebug;
        const cl = D.engine.readRackClusters(D.state.rackSlots, window.OkeyGame.myPlayer().hand,
          D.state.okey, D.state.rackLayout);
        return !D.state.openingPlan && cl.every((c) => !c.valid || c.size < 3); }"""))

    print("\n[6] Sürükleyerek bitiş")
    pg.evaluate(SETUP, {"opened": True, "phase": "discard", "hand": [["red",7]],
        "melds": [{"kind":"run","color":"red","slots":[{"c":"red","n":9},{"c":"red","n":10},{"c":"red","n":11}]}]})
    pg.wait_for_timeout(300)
    chk("finishPlan var", pg.evaluate("() => !!__okeyDebug.state.finishPlan"))
    drag(pg, tile_box(pg, 'red', 7), box(pg, '#discardYou'))
    pg.wait_for_timeout(1200)
    f1 = pg.evaluate("""() => ({over: __okeyDebug.state.over,
        type: __okeyDebug.state.result && __okeyDebug.state.result.finishType,
        modal: !document.getElementById('resultModal').hidden})""")
    chk("son taş çöpe → el bitti", f1['over'] and f1['modal'], f1)
    chk("bitiş türü normal", f1['type'] == 'normal', f1['type'])

    print("\n[7] Son taş bitiremiyorsa: atılır, Geri Al görünür")
    pg.evaluate(SETUP, {"opened": True, "phase": "discard",
        "hand": [["red",7],["blue",3]],
        "melds": [{"kind":"run","color":"red","slots":[{"c":"red","n":9},{"c":"red","n":10},{"c":"red","n":11}]}]})
    pg.wait_for_timeout(250)
    pg.evaluate("() => { const D = __okeyDebug; D.state.finishPlan = null; }")
    drag(pg, tile_box(pg, 'blue', 3), box(pg, '#discardYou'))
    pg.wait_for_timeout(500)
    st2 = pg.evaluate("""() => ({hand: window.OkeyGame.myPlayer().hand.length,
        pile: __okeyDebug.state.discards[0].length, over: __okeyDebug.state.over})""")
    chk("taş atıldı, el bitmedi", st2['hand'] == 1 and st2['pile'] == 1 and not st2['over'], st2)

    print("\n[8] El 0 → bağlamsal Geri Al")
    pg.evaluate(SETUP, {"opened": True, "phase": "discard", "hand": [["red",8],["red",12]],
        "melds": [{"kind":"run","color":"red","slots":[{"c":"red","n":9},{"c":"red","n":10},{"c":"red","n":11}]}]})
    pg.wait_for_timeout(200)
    pg.evaluate("() => window.OkeyGame.humanProcessAll()"); pg.wait_for_timeout(500)
    u0 = pg.evaluate("""() => ({hand: window.OkeyGame.myPlayer().hand.length,
        undo: !!__okeyDebug.state.undo,
        hidden: document.getElementById('undoBtn').hidden})""")
    chk("el 0 + Geri Al görünür", u0['hand'] == 0 and u0['undo'] and u0['hidden'] is False, u0)
    pg.click('#undoBtn'); pg.wait_for_timeout(500)
    u1 = pg.evaluate("""() => ({hand: window.OkeyGame.myPlayer().hand.length,
        score: __okeyDebug.state.players[0].score,
        hidden: document.getElementById('undoBtn').hidden})""")
    chk("Geri Al çalıştı (+101)", u1['hand'] > 0 and u1['score'] == 101 and u1['hidden'] is True, u1)

    print("\n[9] Sürükleme sonrası canlı puan tazelenir")
    hand2 = [["red",10],["red",11],["red",12],["blue",7],["yellow",7],["black",7],
             ["black",5],["black",6],["black",7],["yellow",9],["yellow",10],["yellow",11],
             ["yellow",2]]
    pg.evaluate(SETUP, {"hand": hand2}); pg.wait_for_timeout(200)
    pg.evaluate("() => document.getElementById('sortRunsBtn').click()"); pg.wait_for_timeout(400)
    b0 = pg.evaluate("""() => ({v: __okeyDebug.state.rackValue,
        text: document.getElementById('rackValue').textContent,
        plan: !!__okeyDebug.state.openingPlan})""")
    chk("dizilmiş el 102 (bitiş taşı var)", b0['v'] == 102 and b0['plan'], b0)
    # bir perin taşını uzak boş yuvaya sürükle → per bozulur
    src = pg.evaluate("""() => { const me = window.OkeyGame.myPlayer();
      const t = me.hand.find((x) => x.color === 'red' && x.num === 12);
      const i = __okeyDebug.state.rackSlots.indexOf(t.id);
      const e = document.querySelector('.rack-slot[data-index="' + i + '"] .tile');
      const r = e.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }""")
    dst = pg.evaluate("""() => { const s = __okeyDebug.state.rackSlots;
      for (let i = s.length - 1; i >= 0; i -= 1) {
        if (s[i] == null) {
          const e = document.querySelector('.rack-slot[data-index="' + i + '"]');
          const r = e.getBoundingClientRect();
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
        }
      }
      return null; }""")
    drag(pg, src, dst); pg.wait_for_timeout(400)
    b1 = pg.evaluate("""() => ({v: __okeyDebug.state.rackValue,
        text: document.getElementById('rackValue').textContent,
        plan: !!__okeyDebug.state.openingPlan})""")
    chk("puan düştü (per bozuldu)", b1['v'] == 69 and b1['v'] < b0['v'], b1)
    chk("rozet güncellendi", b1['text'] == '69 / 101', b1['text'])
    chk("Aç planı kapandı", not b1['plan'])

    print("\n[10] Yandan alınan taş 'Per Ekle' ile kullanılınca atış serbest")
    pg.evaluate(SETUP, {"opened": True, "phase": "discard",
        "hand": [["blue",5],["blue",6],["blue",7],["red",2]],
        "melds": [{"kind":"run","color":"red","slots":[{"c":"red","n":9},{"c":"red","n":10},{"c":"red","n":11}]}]})
    pg.wait_for_timeout(250)
    # yandan alınmış gibi işaretle (blue 5 elde, kullanılmamış)
    pg.evaluate("""() => { const D = __okeyDebug, me = window.OkeyGame.myPlayer();
        const t = me.hand.find((x) => x.color === 'blue' && x.num === 5);
        D.state.takenFromDiscard = { tile: t, pileIndex: 1, used: false };
        D.state.addMeldPlan = D.state.addMeldPlan; D.refreshPlans(); D.render(); }""")
    pg.wait_for_timeout(200)
    pg.evaluate("() => document.getElementById('openBtn').click()")  # açılmış → Per Ekle
    pg.wait_for_timeout(600)
    t1 = pg.evaluate("""() => ({used: !!(__okeyDebug.state.takenFromDiscard && __okeyDebug.state.takenFromDiscard.used),
        hand: window.OkeyGame.myPlayer().hand.map((t) => t.color + t.num),
        melds: __okeyDebug.state.melds.length,
        toast: document.getElementById('toast').textContent})""")
    chk("per eklendi", t1['melds'] == 2 and 'blue5' not in t1['hand'], t1)
    chk("yandan-alış 'kullanıldı' işaretlendi", t1['used'], t1)
    # atış artık serbest olmalı: red 2'yi çöpe sürükle
    drag(pg, tile_box(pg, 'red', 2), box(pg, '#discardYou'))
    pg.wait_for_timeout(500)
    t2 = pg.evaluate("""() => ({pile: __okeyDebug.state.discards[0].length,
        toast: document.getElementById('toast').textContent,
        taken: !!__okeyDebug.state.takenFromDiscard})""")
    chk("atış engellenmedi", t2['pile'] == 1, t2)

    print("\n[11] Canlı puan sıraya bağlı değil (Aç planı bağlı)")
    hand3 = [["red",1],["red",2],["red",3],["blue",5]]
    for label, opts in [
        ("rakip sırası", {"hand": hand3, "turn": 1, "phase": "discard"}),
        ("benim sıram, çekme", {"hand": hand3, "turn": 0, "phase": "draw"}),
        ("benim sıram, atış", {"hand": hand3, "turn": 0, "phase": "discard"}),
    ]:
        pg.evaluate(SETUP, opts); pg.wait_for_timeout(220)
        d = pg.evaluate("""() => ({v: __okeyDebug.state.rackValue,
            text: document.getElementById('rackValue').textContent,
            hidden: document.getElementById('rackValue').hidden})""")
        chk(f"puan görünür — {label}", d['v'] == 6 and d['text'] == '6 / 101' and not d['hidden'], d)

    # 101'lik el: rakip sırasında rozet 102 ama Aç planı kapalı olmalı
    hand4 = [["red",10],["red",11],["red",12],["blue",7],["yellow",7],["black",7],
             ["black",5],["black",6],["black",7],["yellow",9],["yellow",10],["yellow",11],
             ["yellow",2]]
    pg.evaluate(SETUP, {"hand": hand4, "turn": 1, "phase": "discard"}); pg.wait_for_timeout(300)
    d4 = pg.evaluate("""() => ({v: __okeyDebug.state.rackValue,
        plan: !!__okeyDebug.state.openingPlan,
        text: document.getElementById('rackValue').textContent})""")
    chk("rakip sırasında rozet 102", d4['v'] == 102 and d4['text'] == '102 / 101', d4)
    chk("rakip sırasında Aç kapalı", not d4['plan'], d4)
    pg.evaluate(SETUP, {"hand": hand4, "turn": 0, "phase": "discard"}); pg.wait_for_timeout(300)
    chk("benim sıramda Aç açık", pg.evaluate("() => !!__okeyDebug.state.openingPlan"))

    print("\n[12] Satır sonunda tek yuva → çöp alt satıra")
    lay = pg.evaluate("""() => {
      const E = __okeyDebug.engine, t = (c, n) => E.makeTile(c, n); let k = 0;
      const mk = (size) => ({ kind: 'run', color: 'red',
        tiles: Array.from({ length: size }, () => t('red', (k++ % 13) + 1)) });
      const pers = [3, 3, 3, 3].map(mk);
      const rest = [t('blue', 1), t('blue', 2), t('blue', 3)];
      const l = window.OkeyGame.buildRackLayout(pers, rest, [true, true, true]);
      return { r0: l.slots.slice(0, 17).map((x) => (x ? 'X' : '.')).join(''),
               r1: l.slots.slice(17, 34).map((x) => (x ? 'X' : '.')).join('') }; }""")
    chk("sağ üstte tek başına taş yok", lay['r0'][16] == '.', lay['r0'])
    chk("çöpler alt satırdan başlıyor", lay['r1'][:3] == 'XXX', lay['r1'])

    lay2 = pg.evaluate("""() => {
      const E = __okeyDebug.engine, t = (c, n) => E.makeTile(c, n); let k = 0;
      const mk = (size) => ({ kind: 'run', color: 'red',
        tiles: Array.from({ length: size }, () => t('red', (k++ % 13) + 1)) });
      const pers = [4, 4, 4].map(mk);
      const rest = [t('blue', 1), t('blue', 2)];
      const l = window.OkeyGame.buildRackLayout(pers, rest, [true, true]);
      return l.slots.slice(0, 17).map((x) => (x ? 'X' : '.')).join(''); }""")
    chk("en az 2 yuva varsa sağ uç doldurulur", lay2[15:17] == 'XX', lay2)

    print("\n[13] Başlık ve sürüm")
    chk("jenerik başlık", pg.title() == '101 Okey · Oyna', pg.title())
    cur = (Path(__file__).resolve().parents[1] / 'versions' / 'CURRENT').read_text(encoding='utf-8').strip()
    chk("menüde sürüm güncel", pg.evaluate("() => document.querySelector('.okey-menu-version').textContent") == cur, cur)
    chk("JS hatası yok", not errs, errs[:3])

    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
