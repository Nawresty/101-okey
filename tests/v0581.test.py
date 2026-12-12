"""v0.6.58.1 — P0 düzeltmeleri: sahte okey cezası, 1 okey kuralı,
bitiş türü, çöp eşlemesi, listener, plan tazeliği, toast."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

OKEY = "{color:'black',num:13}"

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __okeyDebug.clearTimers(); __okeyDebug.setDelays(0, 0, 0); }")

    print("\n[1] S1 — sahte okey elde kalınca +101 YOK")
    r1 = pg.evaluate("""() => {
      const E = __okeyDebug.engine, t = (c, n) => E.makeTile(c, n);
      const okey = { color: 'black', num: 13 };
      const fake = Object.assign(t('black', 13), { fake: true });
      const real = t('black', 13);
      return {
        fakeSum: E.handSum({ hand: [fake] }, okey),
        realSum: E.handSum({ hand: [real] }, okey),
        fakeValue: E.tileValue(fake, okey),
        realValue: E.tileValue(real, okey),
        plain: E.handSum({ hand: [t('red', 5)] }, okey),
      };
    }""")
    chk("sahte okey elde: yalnız sayı (13)", r1['fakeSum'] == 13, r1)
    chk("gerçek okey elde: 13+101", r1['realSum'] == 114, r1)
    chk("tileValue sahte: 13", r1['fakeValue'] == 13, r1)
    chk("tileValue gerçek: 114", r1['realValue'] == 114, r1)
    chk("düz taş: 5", r1['plain'] == 5, r1)

    print("\n[2] E26 — per/sette en fazla 1 okey")
    r2 = pg.evaluate("""() => {
      const E = __okeyDebug.engine, t = (c, n) => E.makeTile(c, n);
      const okey = { color: 'black', num: 13 };
      const o1 = t('black', 13), o2 = t('black', 13);
      return {
        set2: E.validateMeld([t('red', 5), o1, o2], okey).ok,
        run2: E.validateMeld([t('red', 4), o1, o2, t('red', 7)], okey).ok,
        set1: E.validateMeld([t('red', 5), o1, t('blue', 5)], okey).ok,
        plain: E.validateMeld([t('red', 4), t('red', 5), t('red', 6)], okey).ok,
      };
    }""")
    chk("2 okeyli set geçersiz", r2['set2'] is False, r2)
    chk("2 okeyli run geçersiz", r2['run2'] is False, r2)
    chk("1 okeyli set geçerli", r2['set1'] is True, r2)
    chk("okeysiz run geçerli", r2['plain'] is True, r2)

    print("\n[3] E26b — çiftte 2 okey istisnası korunuyor")
    r3 = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, st = D.state, t = (c, n) => E.makeTile(c, n);
      st.okey = { color: 'black', num: 13 };
      const o1 = Object.assign(t('black', 13), { fake: false });
      const o2 = Object.assign(t('black', 13), { fake: false });
      st.players[0].hand = [o1, o2, t('red', 9)];
      st.rackSlots = new Array(34).fill(null);
      st.rackSlots[0] = o1.id; st.rackSlots[1] = o2.id; st.rackSlots[3] = st.players[0].hand[2].id;
      st.rackLayout = 'manual';
      const plan = window.OkeyGame.buildRackPlan();
      return { pairs: plan.pairs.length };
    }""")
    chk("manuel 2 okey yan yana = çift", r3['pairs'] >= 1, r3)

    print("\n[4] B25 — bitiş türü otomatik (modal yok)")
    r4 = pg.evaluate("""() => {
      return {
        modalGone: !document.getElementById('finishModal'),
        hintGone: !document.getElementById('finishHint'),
        btnGone: !document.getElementById('finishNormalBtn'),
      };
    }""")
    chk("finishModal kaldırıldı", r4['modalGone'] is True, r4)
    chk("finishHint kaldırıldı", r4['hintGone'] is True, r4)
    chk("finishNormalBtn kaldırıldı", r4['btnGone'] is True, r4)

    r4b = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, st = D.state, t = (c, n) => E.makeTile(c, n);
      D.clearTimers(); st.over = false; st.started = true; st.paused = false;
      st.okey = { color: 'black', num: 13 };
      st.players.forEach((p) => { p.opened = true; p.openedType = 'normal'; p.hand = []; });
      const me = st.players[0];
      // el: 4-5-6 + okey  -> okeyi atarak bitebilir
      me.hand = [t('red', 4), t('red', 5), t('red', 6), t('black', 13)];
      st.melds = []; st.phase = 'discard'; st.turn = 0; st.meldTargets = [];
      st.rackSlots = new Array(34).fill(null);
      me.hand.forEach((tile, i) => { st.rackSlots[i] = tile.id; });
      st.rackLayout = 'manual';
      window.OkeyGame.refreshPlansNow(); D.render();
      const plan = st.finishPlan;
      return {
        hasPlan: !!plan,
        hasOkeyPlan: !!(plan && plan.okeyPlan),
        okeyPlanType: plan && plan.okeyPlan ? plan.okeyPlan.finishType : null,
      };
    }""")
    chk("okey atarak bitiş planı var", r4b['hasOkeyPlan'] is True, r4b)
    chk("okeyPlan türü 'okey'", r4b['okeyPlanType'] == 'okey', r4b)

    print("\n[5] B6 — yalnız sol çöp tıklanabilir")
    r5 = pg.evaluate("""() => {
      const st = __okeyDebug.state;
      const leftKey = st.players[window.OkeyGame.prevIndex(0)].key;
      return { leftKey };
    }""")
    chk("sol çöp prevIndex ile 'left'", r5['leftKey'] == 'left', r5)

    r5b = pg.evaluate("""() => {
      const D = __okeyDebug, E = D.engine, st = D.state, t = (c, n) => E.makeTile(c, n);
      D.clearTimers(); st.over = false; st.started = true; st.paused = false;
      st.okey = { color: 'black', num: 13 };
      st.players.forEach((p) => { p.opened = false; p.openedType = null; p.hand = []; });
      st.players[0].hand = [t('red', 3), t('blue', 5)];
      st.melds = []; st.meldTargets = []; st.selectedId = null; st.takenFromDiscard = null;
      st.discards = [[], [t('green', 9)], [], []];
      st.phase = 'draw'; st.turn = 0; st.isFirstMove = false;
      D.arrangeRack('runs'); window.OkeyGame.refreshPlansNow(); D.render();
      const before = st.players[0].hand.length;
      const left = document.querySelector('.discard-pile[data-seat="left"]');
      left.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return { before, after: st.players[0].hand.length,
               taken: !!st.takenFromDiscard };
    }""")
    chk("sol çöpe tıklayınca taş alındı", r5b['after'] == r5b['before'] + 1, r5b)
    chk("alınan taş işaretlendi", r5b['taken'] is True, r5b)

    print("\n[6] B1 — meld listener tek kez")
    r6 = pg.evaluate("""() => {
      const G = window.OkeyGame, D = __okeyDebug, E = D.engine, st = D.state, t = (c, n) => E.makeTile(c, n);
      const mk = (tile) => ({ tile, num: tile.num, color: tile.color, wild: false });
      st.players[0].opened = true; st.players[0].openedType = 'normal';
      st.players[0].hand = [t('red', 9)];
      for (let k = 0; k < 3; k += 1) {
        st.melds = [{ id: 100 + k, kind: 'run', owner: 1, color: 'red',
          slots: [mk(t('red', 4)), mk(t('red', 5)), mk(t('red', 6))] }];
        st.meldsSig = null;
        G.renderMelds();
      }
      window.__clicks = [];
      const orig = G.onMeldClick;
      G.onMeldClick = function (idx) { window.__clicks.push(idx); };
      const row = document.querySelector('#seriesGrid .meld-row[data-meld]');
      row.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      G.onMeldClick = orig;
      return { clicks: window.__clicks.length, indices: window.__clicks };
    }""")
    chk("tek tıklama = tek çağrı", r6['clicks'] == 1, r6)

    print("\n[7] B2 — plan tazeliği (pairAreaOwner)")
    r7 = pg.evaluate("""() => {
      const G = window.OkeyGame, D = __okeyDebug, E = D.engine, st = D.state, t = (c, n) => E.makeTile(c, n);
      D.clearTimers(); st.over = false; st.started = true; st.paused = false;
      st.okey = { color: 'black', num: 13 };
      st.players.forEach((p) => { p.opened = false; p.openedType = null; p.hand = []; });
      const me = st.players[0];
      me.opened = true; me.openedType = 'normal';
      me.hand = [t('red', 5), t('red', 5), t('blue', 9)];
      st.pairAreaOwner = null; st.melds = []; st.phase = 'discard'; st.turn = 0;
      st.rackSlots = new Array(34).fill(null);
      st.rackSlots[0] = me.hand[0].id; st.rackSlots[1] = me.hand[1].id; st.rackSlots[9] = me.hand[2].id;
      st.rackLayout = 'manual';
      G.refreshPlansNow(); D.render();
      const before = !!st.addMeldPlan;
      st.pairAreaOwner = 1;          // çift alanı açıldı
      G.refreshPlans();              // force YOK
      return { before, after: !!st.addMeldPlan };
    }""")
    chk("pairAreaOwner değişimi planı tazeledi", r7['after'] is True, r7)

    print("\n[8] B3 — oturma efekti sınıfı")
    r8 = pg.evaluate("""() => {
      const el = document.querySelector('.rack-slot .tile');
      if (!el) return { settling: false, settleAnim: false, name: '' };
      el.classList.add('is-settling');
      const cs = getComputedStyle(el);
      const name = cs.animationName || '';
      el.classList.remove('is-settling');
      return { settling: el.className.includes('is-settling') === false,
               settleAnim: name.includes('tile-settle'), name };
    }""")
    chk("is-settling animasyonu tanımlı", r8['settleAnim'] is True, r8)

    print("\n[9] B8 — Geri Al nabzı compositor")
    r9 = pg.evaluate("""() => {
      const btn = document.getElementById('undoBtn');
      if (!btn) return { afterAnim: '', btnAnim: '' };
      btn.classList.add('is-undo');
      const bs = getComputedStyle(btn);
      const as = getComputedStyle(btn, '::after');
      const out = { btnAnim: bs.animationName || '', afterAnim: as.animationName || '',
                    afterContent: as.content || '' };
      btn.classList.remove('is-undo');
      return out;
    }""")
    chk("butonun kendi animasyonu yok", r9['btnAnim'] in ('none', ''), r9)
    chk("::after opacity nabzı var", 'okey-pulse' in r9['afterAnim'], r9)

    print("\n[10] U1 — toast yarışı")
    r10 = pg.evaluate("""async () => {
      const G = window.OkeyGame;
      G.toast('A');
      await new Promise((r) => setTimeout(r, 1750));
      G.toast('B');
      await new Promise((r) => setTimeout(r, 300));
      const el = document.getElementById('toast');
      return { text: el.textContent, hidden: el.hidden, visible: el.classList.contains('is-visible') };
    }""")
    chk("yeni toast görünür kaldı", r10['hidden'] is False and r10['visible'] is True, r10)

    print("\n[11] Metinler güncel")
    r11 = pg.evaluate("""() => {
      const body = document.body.innerText;
      return {
        tasAt: body.includes('Taş At'),
        bitir: /"Bitir"/.test(body),
        ciftYandan: body.includes('çift açan yandan taş alamaz'),
      };
    }""")
    chk("'Taş At' metni yok", r11['tasAt'] is False, r11)
    chk("'Bitir' metni yok", r11['bitir'] is False, r11)
    chk("çift açan kısıt metni yok", r11['ciftYandan'] is False, r11)
    chk("JS hatası yok", not errs, errs[:3])

    pg.close()
    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
