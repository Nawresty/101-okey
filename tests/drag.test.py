"""4d — sürükle-bırak testleri (fare + sentetik dokunma)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import RES, URL, chk, dismiss_onboarding
from playwright.sync_api import sync_playwright

SETUP = """(o) => { const D = __okeyDebug, E = D.engine, t = (c, n) => E.makeTile(c, n);
  D.clearTimers(); const st = D.state;
  st.over = false; st.phase = o.phase || 'discard'; st.turn = 0;
  st.started = true; st.paused = false; st.over = false;
  st.okey = { color: 'black', num: 13 }; st.gosterge = t('black', 12);
  st.discards = [[],[],[],[]];
  st.players.forEach((p) => { p.opened = !!o.opened; p.openedType = o.opened ? 'normal' : null;
    p.hand = [t('yellow', 1)]; p.score = 0; });
  D.setHand(0, o.hand.map(([c, n]) => t(c, n)));
  st.melds = (o.melds || []).map((m, i) => ({ id: i + 1, owner: 0, addedBy: 0, kind: 'run',
    color: m.color, start: m.nums[0], end: m.nums[m.nums.length - 1],
    slots: m.nums.map((n) => ({ color: m.color, num: n, tile: t(m.color, n), wild: false })) }));
  st.deck = []; for (let i = 0; i < 24; i += 1) st.deck.push(t('red', 1 + (i % 13)));
  if (o.discard1) st.discards[1] = o.discard1.map(([c, n]) => t(c, n));
  st.takenFromDiscard = null; st.selectedId = null; st.meldTargets = [];
  st.pairAreaOwner = o.pairAreaOwner !== undefined ? o.pairAreaOwner : null;
  st.rackLayout = 'runs'; st.rackSlots = new Array(34).fill(null);
  D.arrangeRack('runs'); D.refreshPlans(); D.render();
}"""

def tile_box(pg, color, num):
    return pg.evaluate("""([c, n]) => { const me = window.OkeyGame.myPlayer();
      const t = me.hand.find((x) => x.color === c && x.num === n);
      const idx = __okeyDebug.state.rackSlots.indexOf(t.id);
      const el = document.querySelector('.rack-slot[data-index="' + idx + '"] .tile');
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: t.id }; }""", [color, num])

def center(pg, sel):
    return pg.evaluate("""(sel) => { const r = document.querySelector(sel).getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }""", sel)

def drag(pg, a, b):
    pg.mouse.move(a['x'], a['y']); pg.mouse.down()
    pg.mouse.move(b['x'], b['y'], steps=10); pg.mouse.up()

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1366, 'height': 768})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1000)

    print("\n[1] Istaka içi taşıma")
    pg.evaluate(SETUP, {"hand": [["blue",1],["blue",2],["blue",3],["red",5],["red",6]]})
    slots = pg.evaluate("() => __okeyDebug.state.rackSlots.slice()")
    filled = [i for i, v in enumerate(slots) if v is not None]
    a, bidx = filled[0], filled[1]
    drag(pg, center(pg, f'.rack-slot[data-index="{a}"] .tile'),
             center(pg, f'.rack-slot[data-index="{bidx}"] .tile'))
    pg.wait_for_timeout(300)
    after = pg.evaluate("() => __okeyDebug.state.rackSlots.slice()")
    chk("yuvalar takas edildi", after[a] == slots[bidx] and after[bidx] == slots[a], (slots[a], slots[bidx], after[a], after[bidx]))
    chk("el değişmedi", pg.evaluate("() => __okeyDebug.state.players[0].hand.length") == 5)

    print("\n[2] Per'e bırakma (geçerli)")
    pg.evaluate(SETUP, {"opened": True, "hand": [["red",8],["blue",5]],
                        "melds": [{"color":"red","nums":[9,10,11,12]}]})
    pg.wait_for_timeout(150)
    drag(pg, tile_box(pg, 'red', 8), center(pg, '.meld-row[data-meld="0"]'))
    pg.wait_for_timeout(500)
    md = pg.evaluate("() => ({hand: __okeyDebug.state.players[0].hand.length, nums: __okeyDebug.state.melds[0].slots.map((s)=>s.tile?s.tile.num:null)})")
    chk("taş pere girdi", md['hand'] == 1 and 8 in md['nums'], md)

    print("\n[3] Per'e bırakma (geçersiz)")
    pg.evaluate(SETUP, {"opened": True, "hand": [["red",5],["blue",5]],
                        "melds": [{"color":"red","nums":[9,10,11,12]}]})
    pg.wait_for_timeout(150)
    drag(pg, tile_box(pg, 'red', 5), center(pg, '.meld-row[data-meld="0"]'))
    pg.wait_for_timeout(400)
    chk("geçersiz: değişmedi", pg.evaluate("() => __okeyDebug.state.players[0].hand.length") == 2 and
        pg.evaluate("() => __okeyDebug.state.melds[0].slots.length") == 4)

    print("\n[4] Çift alanına bırakma")
    pg.evaluate(SETUP, {"opened": True, "pairAreaOwner": 0, "hand": [["red",5],["red",5],["blue",9]]})
    pg.wait_for_timeout(150)
    drag(pg, tile_box(pg, 'red', 5), center(pg, '#pairsGrid .meld-row'))
    pg.wait_for_timeout(400)
    pp = pg.evaluate("() => ({hand: __okeyDebug.state.players[0].hand.length, last: __okeyDebug.state.melds.length ? __okeyDebug.state.melds[__okeyDebug.state.melds.length-1].kind : null})")
    chk("çift alanına girdi", pp['hand'] == 1 and pp['last'] == 'pair', pp)

    print("\n[5] Çöpe bırakma")
    pg.evaluate(SETUP, {"hand": [["red",5],["blue",9],["yellow",3]]}); pg.wait_for_timeout(150)
    drag(pg, tile_box(pg, 'red', 5), center(pg, '#discardYou'))
    pg.wait_for_timeout(250)
    dd = pg.evaluate("() => ({hand: __okeyDebug.state.players[0].hand.length, pile: __okeyDebug.state.discards[0].length})")
    chk("taş atıldı", dd['hand'] == 2 and dd['pile'] == 1, dd)

    print("\n[6] Kullanma zorunluluğu sürüklemede de geçerli")
    pg.evaluate(SETUP, {"phase": "draw", "hand": [["blue",4],["blue",5],["blue",6]], "discard1": [["red",7]]})
    pg.evaluate("() => window.OkeyGame.humanDraw('discard')"); pg.wait_for_timeout(150)
    drag(pg, tile_box(pg, 'blue', 4), center(pg, '#discardYou'))
    pg.wait_for_timeout(250)
    du = pg.evaluate("() => ({pile: __okeyDebug.state.discards[0].length, taken: !!__okeyDebug.state.takenFromDiscard, toast: document.getElementById('toast').textContent})")
    chk("atış engellendi", du['pile'] == 0 and du['taken'] and 'kullanmak zorundasın' in du['toast'], du)

    print("\n[7] Geri Bırak kopyasını sürükleme")
    drag(pg, center(pg, '#returnTaken'), center(pg, '#discardYou'))
    pg.wait_for_timeout(300)
    rt = pg.evaluate("() => ({pile: __okeyDebug.state.discards[1].length, phase: __okeyDebug.state.phase, taken: !!__okeyDebug.state.takenFromDiscard})")
    chk("geri bırakıldı", rt['pile'] == 1 and rt['phase'] == 'draw' and not rt['taken'], rt)

    print("\n[8] İptal (boşluğa bırak)")
    pg.evaluate(SETUP, {"hand": [["red",5],["blue",9],["yellow",3]]}); pg.wait_for_timeout(150)
    before = pg.evaluate("() => __okeyDebug.state.rackSlots.slice()")
    drag(pg, tile_box(pg, 'red', 5), {'x': 700, 'y': 300})
    pg.wait_for_timeout(350)
    chk("düzen değişmedi", pg.evaluate("() => __okeyDebug.state.rackSlots.slice()") == before)

    print("\n[9] Tıkla-seç alternatifi")
    drag(pg, tile_box(pg, 'red', 5), {'x': 700, 'y': 300}); pg.wait_for_timeout(300)
    slots_before = pg.evaluate("() => __okeyDebug.state.rackSlots.slice()")
    tb = tile_box(pg, 'red', 5)
    pg.mouse.click(tb['x'], tb['y']); pg.wait_for_timeout(150)
    chk("tıkla seçildi", pg.evaluate("() => !!__okeyDebug.state.selectedId"))
    chk("düzen bozulmadı (tık seçim yapar)", pg.evaluate("() => __okeyDebug.state.rackSlots.slice()") == slots_before)
    chk("Taş At düğmesi yok", pg.evaluate("() => !document.getElementById('discardBtn')"))
    chk("Bitir düğmesi yok", pg.evaluate("() => !document.getElementById('finishBtn')"))

    print("\n[10] Dokunma (sentetik pointer)")
    pg.evaluate(SETUP, {"hand": [["yellow",6],["blue",9],["red",3]]}); pg.wait_for_timeout(150)
    tb = tile_box(pg, 'yellow', 6); db = center(pg, '#discardYou')
    pg.evaluate("""([id, tx, ty, dx, dy]) => {
      const el = document.querySelector('.rack-slot[data-index="' + __okeyDebug.state.rackSlots.indexOf(id) + '"] .tile');
      const ev = (type, x, y) => new PointerEvent(type, { bubbles: true, pointerId: 7,
        pointerType: 'touch', clientX: x, clientY: y, button: 0, buttons: 1 });
      el.dispatchEvent(ev('pointerdown', tx, ty));
      document.dispatchEvent(ev('pointermove', tx + 10, ty + 10));
      document.dispatchEvent(ev('pointermove', dx, dy));
      document.dispatchEvent(ev('pointerup', dx, dy));
    }""", [tb['id'], tb['x'], tb['y'], db['x'], db['y']])
    pg.wait_for_timeout(300)
    chk("dokunmayla atıldı", pg.evaluate("() => __okeyDebug.state.discards[0].length") == 1)
    chk("JS hatası yok", not errs, errs[:3])

    print("\n[V] Surukleme hayaleti imleci tam takip eder (v0.6.53)")
    pg2 = dismiss_onboarding(b.new_page(viewport={'width': 1161, 'height': 485}))
    e2 = []
    pg2.on('pageerror', lambda e: e2.append(str(e)))
    pg2.goto(URL, wait_until='load')
    pg2.wait_for_timeout(1500)
    pg2.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); __okeyDebug.startRound(); }")
    pg2.wait_for_timeout(700)
    box = pg2.evaluate("() => { const t = document.querySelector('.rack-slot .tile'); const r = t.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }")
    pg2.mouse.move(box['x'], box['y'])
    pg2.mouse.down()
    pg2.mouse.move(box['x'] + 8, box['y'] - 120, steps=4)
    pg2.wait_for_timeout(120)
    off = pg2.evaluate("(pt) => { const g = document.querySelector('.drag-ghost'); if (!g) return null; const r = g.getBoundingClientRect(); return { dx: Math.round(r.x + r.width / 2 - pt[0]), dy: Math.round(r.y + r.height / 2 - pt[1]) }; }", [box['x'] + 8, box['y'] - 120])
    pg2.mouse.up()
    chk("hayalet var", off is not None, off)
    if off:
        chk("hayalet yatay imlecte (|dx| <= 2)", abs(off['dx']) <= 2, off)
        chk("hayalet dikey imlecte (|dy| <= 2)", abs(off['dy']) <= 2, off)
    chk("JS hatasi yok [V]", not e2, e2[:2])
    pg2.close()

    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
