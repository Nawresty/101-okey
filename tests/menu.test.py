"""4b — ana menü, duraklat, onay, maç özeti testleri."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'lib'))
from common import BASE_URL, URL, chk, RES, dismiss_onboarding
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--no-sandbox'])
    pg = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    errs = []
    dialogs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))

    print("\n[1] Normal açılış → ana menü")
    pg.goto(BASE_URL, wait_until='load'); pg.wait_for_timeout(600)
    chk("menü görünür", pg.evaluate("() => !document.getElementById('startMenu').hidden"))
    chk("oyun gizli", pg.evaluate("() => getComputedStyle(document.querySelector('.app')).visibility") == 'hidden')
    chk("Devam Et pasif", pg.evaluate("() => document.getElementById('menuContinueBtn').disabled"))
    chk("Ayarlar etkin", pg.evaluate("() => !document.getElementById('menuSettingsBtn').disabled"))

    print("\n[2] Yeni Oyun")
    pg.click('#menuNewBtn'); pg.wait_for_timeout(1500)
    chk("menü kapandı", pg.evaluate("() => document.getElementById('startMenu').hidden"))
    chk("21/22 taş dağıtıldı", pg.evaluate("() => document.querySelectorAll('.rack-slot .tile').length") in (21, 22))
    chk("El 1/5", pg.evaluate("() => document.getElementById('handChip').textContent") == 'El 1/5')

    print("\n[3] Duraklat / devam")
    pg.click('#menuBtn'); pg.wait_for_timeout(200)
    chk("duraklat açıldı", pg.evaluate("() => !document.getElementById('pauseMenu').hidden"))
    chk("alt bilgi", 'El 1/5' in pg.evaluate("() => document.getElementById('pauseSub').textContent"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    chk("Esc ile kapandı", pg.evaluate("() => document.getElementById('pauseMenu').hidden"))

    print("\n[4] Yeniden dağıt onayı (window.confirm DEĞİL)")
    pg.click('#menuBtn'); pg.wait_for_timeout(150)
    pg.click('#pauseRestartBtn'); pg.wait_for_timeout(200)
    chk("onay penceresi", pg.evaluate("() => !document.getElementById('confirmModal').hidden"))
    pg.click('#confirmNo'); pg.wait_for_timeout(200)
    chk("Vazgeç: duraklat açık", pg.evaluate("() => !document.getElementById('pauseMenu').hidden"))
    pg.click('#pauseRestartBtn'); pg.wait_for_timeout(150)
    pg.click('#confirmYes'); pg.wait_for_timeout(1200)
    chk("Evet: yeniden dağıtıldı", pg.evaluate("() => document.getElementById('pauseMenu').hidden && [21,22].includes(document.querySelectorAll('.rack-slot .tile').length) && document.getElementById('handChip').textContent === 'El 1/5'"))
    chk("native confirm kullanılmadı", not dialogs, dialogs)

    print("\n[5] Ana Menü'ye dön / Devam Et")
    pg.click('#menuBtn'); pg.wait_for_timeout(150)
    pg.click('#pauseMenuBtn'); pg.wait_for_timeout(150)
    pg.click('#confirmYes'); pg.wait_for_timeout(300)
    chk("menüye dönüldü", pg.evaluate("() => !document.getElementById('startMenu').hidden"))
    chk("Devam Et etkin", pg.evaluate("() => !document.getElementById('menuContinueBtn').disabled"))
    pg.click('#menuContinueBtn'); pg.wait_for_timeout(400)
    chk("oyuna dönüldü", pg.evaluate("() => document.getElementById('startMenu').hidden"))

    print("\n[6] Menüden Kurallar / Nasıl Oynanır")
    pg.click('#menuBtn'); pg.wait_for_timeout(120); pg.click('#pauseMenuBtn')
    pg.wait_for_timeout(120); pg.click('#confirmYes'); pg.wait_for_timeout(250)
    pg.click('#menuRulesBtn'); pg.wait_for_timeout(200)
    chk("kurallar üstte", pg.evaluate("() => !document.getElementById('rulesModal').hidden"))
    pg.click('#closeRulesBtn'); pg.wait_for_timeout(250)
    pg.click('#menuHowBtn'); pg.wait_for_timeout(200)
    chk("nasıl oynanır", pg.evaluate("() => !document.getElementById('howModal').hidden"))
    pg.click('#howCloseBtn'); pg.wait_for_timeout(250)

    print("\n[7] Menü 8 ekran yerleşimi")
    vps = [(844,390),(568,320),(932,430),(740,360),(1024,768),(1366,768),(1920,1080),(896,414)]
    ok = 0
    for w, h in vps:
        q = dismiss_onboarding(b.new_page(viewport={'width': w, 'height': h}))
        e = []; q.on('pageerror', lambda x: e.append(str(x)))
        q.goto(BASE_URL, wait_until='load'); q.wait_for_timeout(350)
        d = q.evaluate("""() => { const de = document.documentElement;
          const card = document.querySelector('#startMenu .okey-menu-card').getBoundingClientRect();
          const btn = document.getElementById('menuNewBtn').getBoundingClientRect();
          return {ox: de.scrollWidth - de.clientWidth, oy: de.scrollHeight - de.clientHeight,
                  fits: card.bottom <= innerHeight + 1 && btn.width > 0 && btn.bottom <= innerHeight + 1}; }""")
        ok += (d['ox'] <= 1 and d['oy'] <= 1 and d['fits'] and not e)
        q.close()
    chk("menü 8/8 ekran", ok == 8, ok)

    print("\n[8] Maç özeti (debug)")
    pg2 = b.new_page(viewport={'width': 1366, 'height': 768})
    e2 = []; pg2.on('pageerror', lambda e: e2.append(str(e)))
    pg2.goto(URL, wait_until='load'); pg2.wait_for_timeout(900)
    pg2.evaluate("""() => { const D=__okeyDebug, E=D.engine, t=(c,n)=>E.makeTile(c,n);
      D.clearTimers(); const st=D.state;
      st.over=false; st.phase='discard'; st.turn=0; st.started=true; st.paused=false;
      st.match.hand=5; st.matchComplete=false;
      st.matchHistory=[1,2,3,4].map(h=>({hand:h,finishType:h%2?'normal':'dry',
        deltas:[-101,50,20,31], totals:[-101,50,20,31]}));
      st.players.forEach((p,i)=>{p.score=[10,80,-30,40][i];p.opened=true;p.openedType='normal';p.hand=[];});
      st.players[0].hand=[t('red',7)];
      st.okey={color:'black',num:13}; st.gosterge=t('black',12);
      st.melds=[{id:1,owner:0,addedBy:0,kind:'run',color:'red',start:9,end:11,
        slots:[9,10,11].map(n=>({color:'red',num:n,tile:t('red',n),wild:false}))}];
      st.pairAreaOwner=null; st.discards=[[],[],[],[]]; st.deck=[]; st.takenFromDiscard=null;
      st.selectedId=null; st.meldTargets=[]; D.refreshPlans(); D.render(); }""")
    pg2.evaluate("() => window.OkeyGame.humanFinish()")
    pg2.wait_for_timeout(900)
    chk("maç özeti açıldı", pg2.evaluate("() => !document.getElementById('matchModal').hidden"))
    chk("sonuç modalı açılmadı", pg2.evaluate("() => document.getElementById('resultModal').hidden"))
    chk("el el tablo", pg2.evaluate("() => document.querySelectorAll('#matchTable tbody tr').length") >= 5)
    chk("toplam satırı", pg2.evaluate("() => !!document.querySelector('.okey-match-table tr.is-total')"))
    pg2.click('#matchNewBtn'); pg2.wait_for_timeout(1200)
    chk("Yeni Maç sıfırlar", pg2.evaluate("() => [document.getElementById('matchModal').hidden, __okeyDebug.state.match.hand, __okeyDebug.state.matchHistory.length, __okeyDebug.state.players.every((p)=>p.score===0)]").__eq__([True, 1, 0, True]))
    chk("JS hatası yok", not errs and not e2, (errs[:2], e2[:2]))

    print("\n[9] AdGuard kural regresyonu (.menu-btn)")
    pg3 = dismiss_onboarding(b.new_page(viewport={'width': 1366, 'height': 768}))
    e3 = []; pg3.on('pageerror', lambda e: e3.append(str(e)))
    pg3.goto(BASE_URL, wait_until='load'); pg3.wait_for_timeout(500)
    # Gerçek AdGuard kuralını birebir enjekte et (Web Annoyances Ultrallist):
    pg3.add_style_tag(content='.menu-btn { position: absolute !important; }')
    d3 = pg3.evaluate("""() => {
      const bs = [...document.querySelectorAll('#startMenu .okey-menu-btn')];
      return {
        old: document.querySelectorAll('#startMenu .menu-btn').length,
        count: bs.length,
        positions: bs.map((b) => getComputedStyle(b).position),
        ys: new Set(bs.map((b) => Math.round(b.getBoundingClientRect().y))).size,
        actsH: Math.round(document.querySelector('#startMenu .okey-menu-actions').getBoundingClientRect().height),
        icons: [...document.querySelectorAll('link[rel="icon"]')].map((l) => l.getAttribute('href'))
      };
    }""")
    chk("eski .menu-btn sınıfı yok", d3['old'] == 0, d3['old'])
    chk("5 düğme yeni sınıfta", d3['count'] == 5, d3['count'])
    chk("AdGuard kuralı etkisiz (static)", all(p == 'static' for p in d3['positions']), d3['positions'])
    chk("düğmeler ayrı satırlarda", d3["ys"] == 4 and d3["actsH"] > 150, (d3['ys'], d3['actsH']))
    chk("favicon linkleri var", any('favicon.ico' in (h or '') for h in d3['icons']) and any('favicon.svg' in (h or '') for h in d3['icons']), d3['icons'])
    pg3.click('#menuNewBtn'); pg3.wait_for_timeout(1200)
    chk("AdGuard kuralına rağmen tıklanabilir", pg3.evaluate("() => document.getElementById('startMenu').hidden"))
    chk("JS hatası yok [9]", not e3, e3[:2])
    pg3.close()

    b.close()

print(f"\nSONUC: {sum(RES)}/{len(RES)}")
raise SystemExit(0 if all(RES) else 1)
