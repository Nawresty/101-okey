# Yol Haritası

Sürüm geçmişi: [`CHANGELOG.md`](CHANGELOG.md) · Eski sürümler: [`arsiv/`](arsiv/)
Sürümleme ve yayın: [`docs/YAYINLAMA.md`](docs/YAYINLAMA.md)

## Modernizasyon

Kod tabanını senkron düzenlenebilir hâle getirme planı:
`.agent/PLAN-MODERNIZASYON.md` (git dışı) — 6 faz, `v0.6.58.3` → `v0.6.58.8`.

## Durum

- **Güncel sürüm:** `versions/v0.6.58.2` (inceleme bekliyor)
- **Yayında:** `v0.6.58.2`
- **Testler:** 19 paket, hepsi geçiyor
- **Kod incelemesi + plan:** `.agent/` altında (git dışı):
  `KOD-INCELEME-2026-12-12.md` (99 kayıt) · `BUGLAR.md` · `PLAN-MODERNIZASYON.md`
- **Sürümlendirme:** ara sürümler `v0.6.58.x` (`v0.6.60` → `v0.6.6` karışmasın)

> **Not:** `v0.6.59`, `v0.6.60`, `v0.6.61` numaraları **iptal**;
> yerine `v0.6.58.1`, `v0.6.58.2`, `v0.6.58.3` kullanılır.

## 4e — v0.5.0 ✅

- [x] **S1:** Açma/puanlama ıstaka düzeninden (`readRackClusters` → `validateMeld`)
- [x] **G9:** `status` yanında canlı puan (“87 / 101”)
- [x] Son taşı çöpe sürükleyince bitiş
- [x] `Bitir` / `Taş At` düğmelerini kaldır (bağlamsal **Geri Al** kalır)

## 4f — v0.6.0 ✅

> Sıra: klavye → odak tuzağı → `aria-live` → **etkileşim korumaları** →
> portre → onboarding → **namespace** → test/doküman.
> Namespace en sonda, çünkü bu fazdaki tüm seçicileri de kapsayacak.

### Erişilebilirlik

- [x] **Klavye ile tam oyun:** ıstakada `←/→/↑/↓` gezinme, `Enter`/`Space` seç-bırak,
      `D` deste, `A` aç, `I` işle, `S` seri diz, `Esc` iptal
- [x] Görünür odak halkası (`:focus-visible`); taşın adı + seçim durumu sesli okunur
- [x] **Modal odak tuzağı:** `Tab` yalnız pencere içinde; açılışta ilk öğe,
      kapanışta odağı açan düğmeye dönüş; `Esc` her zaman kapatır
- [x] **`aria-live` duyuruları:** sıra, çekilen taş, açma, ceza, işlek taş, el sonu
      (kuyruk + 1–2 sn throttle, spam yok)
- [x] Kontrast **WCAG AA** (≥ 4.5:1) ölçümü + düzeltme; renk körlüğü için
      renk dışı işaret (işlek taşta nokta + `!`)
- [x] Dokunma hedefleri **≥ 44×44 px**
- [x] Ekran okuyucu için masa özeti (“3 seri, 1 çift alanı var”)

### Etkileşim / seçim korumaları

- [x] **Metin seçimi kapalı:** gövde, taşlar, panolar, menü ve modallarda
      `user-select: none` + `-webkit-user-select: none`
- [x] **Kurallar ve “Nasıl Oynanır” dahil** tüm arayüz metinleri seçilemez
      (kullanıcı kararı: istisna yok)
- [x] Yalnızca `input` / `textarea` / `select` (oyuncu adı) seçilebilir kalır
- [x] `-webkit-touch-callout: none` (iOS uzun basma “Kopyala/Paylaş” balonu)
- [x] Oyun alanında `caret-color: transparent`
- [x] **Hayalet sürükleme engeli:** `draggable="false"`, `dragstart` engeli,
      `-webkit-user-drag: none`
- [x] `touch-action: manipulation` (çift dokunma zoom’u kapalı, sayfa zoom’u açık)
- [x] Yalnız taş/Geri Bırak için `touch-action: none`; sürüklemede sayfa kaymaz
- [x] `overscroll-behavior: contain` (pull-to-refresh + lastik bant)
- [x] `contextmenu` yalnız **oyun yüzeyinde** engelli (tarayıcı menüsü sayfada serbest)
- [x] Butonlarda 250 ms çift tetikleme kilidi
- [x] Sürükleme sırasında seçim/kopyalama oluşmaz; `pointercancel` → iptal
- [x] Kritik bilgi yalnız `:hover` ile verilmez (dokunmada yok)

### Platform / ilk kullanım

- [x] **Portre uyarısı:** “Telefonu yatay çevir” katmanı; state korunur,
      yataya dönünce otomatik devam (U1 portre ölçümü de kapanır)
- [x] **Onboarding:** 3 adımlı ilk kullanım rehberi (Çek → Diz/Aç → At),
      “Atla” / “Bir daha gösterme” (`localStorage`), ayarlardan tekrar göster

### Teknik

- [x] **UI namespace:** tüm sınıf/ID’leri `okey-` önekiyle yeniden adlandır
      (`.modal` → `.okey-modal`, `#startMenu` → `#okeyStartMenu`, `.btn` → `.okey-btn` …)
      — AdGuard/jenerik filtre çakışmalarına karşı; `HANDOFF` R26
- [x] AdGuard’a `.menu-btn` kuralı için yanlış pozitif bildirimi
- [x] `tests/a11y.test.py`: seçim kapalı/açık, `touch-action`, `contextmenu`,
      odak tuzağı, klavye akışı, çift tetikleme, kontrast
- [x] `docs/ERISILEBILIRLIK.md`: kısayollar, ekran okuyucu notları, koruma listesi

### Doğrulama

- [x] `VERSION=v0.6.0 ./tests/run.sh` → tüm paketler (core, rack, layout, menu,
      settings, drag, perf) + yeni `a11y`
- [x] 8 ekran yerleşimi değişmedi; mobil dokunma ve masaüstü fare ile elle test
- [x] Ekran okuyucu ile tek el provası; klavye ile baştan sona bir el

## 4f.1 — v0.6.1 ✅ (animasyon anahtarı + teşhis)

- [x] Animasyonlar OS `prefers-reduced-motion` tercihinden ayrıldı (uygulama ayarı belirleyici)
- [x] `motion: system` → `on` göçü; CSS reduce blokları `html.motion-reduced`
- [x] Yandan alma/desteden çekme animasyonu garantisi (mini kopya FLIP çakışması düzeltildi)
- [x] `?diag=1` paneli + `animStats()` + `tests/motion.test.py`

## 4f.2 — v0.6.2 ✅ (genel performans)

- [x] CSS ağırlığı: `backdrop-filter`, 6 katman gölge, 5 gradient sadeleştirme
- [x] `contain: layout paint` ile boyama alanı daraltma
- [x] `render()` diff (meldis satırları) ve taş yeniden kullanımı
- [x] FLIP okuma/yazma ayrımı, stagger bütçesi
- [x] Mobil profil ölçümü: 740×360 CPU 4× p95 < 33 ms

## 4f.3 — v0.6.3 ✅ (boyama animasyonları → compositor)

- [x] `rack-area`, çöp/deste hedefi, düğme nabzı, drop-hint, reject/accept → yalnız `opacity`
- [x] `filter: drop-shadow` nabızları kaldırıldı
- [x] `.rack-area` için `contain: layout paint`; FLIP'te `will-change` (bitince kalkar)
- [x] `?diag=1` dürüstleşti: medyan/p95/drop oranı/longtask/LoAF/visibility/focus
- [x] `motion.test.py` §6: paint tetikleyen animasyon yok

## 4f.4 — v0.6.4 ✅ (tam ekran boyama + dürüst ölçüm)

- [x] Çuha dokusu `body::before` kompozit katmanına alındı (166,7 → 66,7 ms)
- [x] 416 per yuvası: gradient + gölge → düz renk
- [x] Taş/masa/plaka blur gölgeleri kaldırıldı
- [x] `?diag=1` "fps" etiketi düzeltildi (ms → fps), LoAF oyun başında sıfırlanır
- [x] `bench_repaint.py`, `bench_paint.py`
- [x] Gerçek oyun: masaüstünde 108 >33 ms kare → **0**

## 4f.5 — v0.6.5 ✅ (kırpma + meld diff + tam ekran)

- [x] `contain: paint` → `layout style` (uçan taşlar kırpılmıyor)
- [x] `meldsSig` düzeltmesi: hedef değişimi ızgarayı yeniden kurmuyor
- [x] `will-change` kaldırıldı, FLIP `animate()` batch
- [x] `render()` yeniden giriş koruması, `refreshPlans` debounce, `resize` debounce
- [x] Tam ekran + `orientation.lock('landscape')` (portre kapısı + ayarlar)
- [x] `?diag=1`: `gpu=`, `will-change=`, `loafTop=`
- [x] `tests/v065.test.py` (19 kontrol)

## 4f.5.1 — v0.6.51 ✅ (hayalet uçuşu + paint geçişleri)

- [x] `presentIds`/`animatedIds` ayrımı (tüm elin çöpe uçması bitti: 23 → 0 hayalet)
- [x] `.tile.is-flipping` position kaldırıldı
- [x] `GHOST_LIMIT` savunma sınırı
- [x] nameplate / rack-area / tile box-shadow geçişleri kaldırıldı
- [x] `tests/anim.test.py` (26 kontrol, filtresiz animasyon bütçesi)

## 4f.5.2 — v0.6.52 ✅ (çift açan kural eşitliği)

- [x] Çift açan yandan taş çekebilir
- [x] Çift açan renk perlerine (set) işleyebilir
- [x] Çift açan kendi perine işleyebilir
- [x] `computeAddMelds` çift dalında per planı
- [x] `.meld-slot` kırpması (contain: paint → layout)
- [x] `tests/pairs.test.py` (13), `anim` alt sınır (37), Firefox kurulumu

## 4f.5.3 — v0.6.53 ✅ (işleme kuralları + sürükleme ofseti)

- [x] Çift açan: yön başına en fazla 2 taş (baş 2 / son 2; set'te 2)
- [x] Çift açan yeni set/per indiremez ("Per Ekle" pasif)
- [x] Sürükleme hayaleti imleci tam takip eder (408/377 px kayma → 0)
- [x] Okey cezası doğrulandı: rakip +101 (peri açana), takım arkadaşı 0
- [x] `tests/rules.test.py` (15), `drag` 15 → 19 kontrol

## 4f.5.4 — v0.6.54 ✅ (QoL)

- [x] Toleranslı bırakma (`DROP_TOLERANCE = 34 px`, en yakın hedef)
- [x] Dokunarak yandan alma + kendi çöpüne atma
- [x] Seri/Çift Diz butonları ıstakanın iki yanında (dikey)
- [x] Geçersiz bırakmada titreşim; dokunmada hayalet ofseti
- [x] `tests/qol.test.py` (16 kontrol)

## 4f.5.5 — v0.6.55 ✅ (sürükleme + açma animasyonu + ayar temizliği)

- [x] Taşın kendisi sürükleniyor (klon/saydam kopya yok), bırakınca anında oturur
- [x] Açma animasyonu: 620+ ms, 48 ms stagger, yay yolu, hedef ön vurgusu, oturma
- [x] Animasyon hızı/hareket ayarları kaldırıldı (ayarlar menüsü korundu)
- [x] Dizme düğmeleri 54×110 px + SVG ikonlar
- [x] Release workflow `gh` CLI'a taşındı (Too many retries / Node 20)

## 4f.5.6 — v0.6.56 ✅ (okey çift kullanımı + işlek göstergesi)

- [x] Okey çift olarak kullanılır (readRackClusters, findPairOpening, openWith `wild`)
- [x] Çift dizerken okey, çifti olmayan **en yüksek** sayılı taşın yanına
- [x] Seri açan oyuncu da çift indirebilir (çift alanı varsa)
- [x] “Per Ekle” elden değil **ıstaka diziliminden** okur
- [x] İşlek (×) göstergesi **anında** güncellenir (renderRack reuse sınıfı da tazeler)

## 4f.5.7 — v0.6.57 ✅ (sahte okey semantiği + seri sıra)

- [x] Sahte okey (★) = gösterge+1 **kimliğinde normal taş**; joker değil
      (`isWild` artık `!tile.fake` şartı arıyor)
- [x] İki sahte okey birlikte çift olabilir
- [x] Seri perler **sıralı** dizilmeli (4-5-6 ✔, 4-6-5 ✘); setlerde sıra serbest
- [x] `tests/okey2.test.py` (12)

## 4f.5.8 — v0.6.58 ✅ (çift indirme yalnız Per Ekle)

- [x] “İşle” çift **indirmez** (çift bloğu kaldırıldı)
- [x] Çift indirme yalnız **Per Ekle** + **dizilim** şartı
- [x] Çift açan için de plan dizilimden okunur
- [x] `tests/layoutrule.test.py` (13)

## 4f.7 — v0.6.58.1 ✅ (P0: inceleme bulguları — kullanıcı etkisi)

> Kaynak: `.agent/KOD-INCELEME-2026-12-12.md` §3, §10, §11.
> Her madde kanıtlı (ölçüm/tekrar üretim rapora yazıldı).

- [x] **S1 — sahte okey cezası:** `handSum` içinden `tile.fake → +101`
      kaldırılacak (kural: sahte okey yalnız o taşın **değerini** temsil eder)
- [x] **B6 — çöp tıklama eşlemesi:** yalnız **sol** çöp (`prevIndex(HUMAN)`)
      tıklanabilir; dört çöpü bağlayan `for` döngüsü kaldırılacak
- [x] **B7 — desteden/çöpten sürükleyerek çekme** (S3): `#drawPile` ve
      `.discard-pile` için `pointerdown` → ıstakaya bırakınca çek
- [x] **B8 — `.okey-btn.is-undo` nabzı** `box-shadow` → `::after` + opacity
      (S3 akıcılık; `27-compositor.css` kapsamına alınacak)
- [x] **B1 — listener sızıntısı:** meld satırlarına her render'da yeni `click`
      listener ekleniyor (3 render → tıklama 3 kez). Grid seviyesinde **delege**
- [x] **B2 — plan tazeliği:** `plansSignature`'a `pairAreaOwner`, meld içeriği
      ve `takenFromDiscard.used` eklenecek **veya** debounce kaldırılacak
- [x] **B3 — oturma efekti:** `markSettled()` geri gelecek (`.is-settling` CSS'i
      zaten var, JS yok)
- [x] **B25 — bitiş türü seçimi kaldırıldı:** atılan taşa/düzene göre otomatik;
      okey sürükleyerek bitiş çalışır; `finishModal` silindi
- [x] **E26 — per/sette en fazla 1 okey** (çift istisnası korunur)
- [x] **T1 — çift açanın yandan alma kısıtı UI'da kaldı:** `60-tiles-ui.js`
      `renderDiscards` içindeki `openedType !== 'pairs'` şartı kaldırılacak
- [x] **U1 — toast zamanlayıcı yarışı:** iç içe `setTimeout` iptal edilecek;
      hızlı ardışık mesajda yeni toast `hidden=true` kalıyor (kanıtlı)
- [x] **S2/S4/S5 — `renderStatus` eski metinler:** “Taş At”, “Bitir” (kaldırılmış
      düğmeler) ve “çift açan yandan taş alamaz” (kaldırılmış kural) metinleri
      güncellenecek
- [x] **S4 — `.is-drop-hint`** CSS'i silinecek (kullanıcı kararı: kaldır)
- [x] Testler: `s1` (sahte okey cezası), `b6` (çöp eşlemesi), `b7` (sürükleyerek
      çekme), `listener` (tek tıklama = tek çağrı), `plan-freshness`, `settle`

## 4f.8 — v0.6.58.2 ✅ (P1: yapısal temizlik)

- [x] **B4:** `.flip-ghost` üzerindeki `will-change` kaldırılacak
- [x] **B5:** 53 ölü `html.motion-reduced` kuralı silinecek (10 dosya);
      `prefersReduced()` sadeleştirilecek, `50-finish.js` ölü dalı temizlenecek
- [x] Ölü kod: `createMeldRow()`, `.hand-tools`, `.pile-deck`,
      `.is-drop-hint` (ya bağlanacak ya silinecek — **S4 cevabına bağlı**)
- [x] **M1 — monkey-patch:** `95-a11y` (`render`, `openModal`, `closeModal`),
      `96-ux` ve `97-diag` (`startRound` ×2) → açık kanca (`N.hooks.*`) veya
      doğrudan çağrı; sarma kaldırılacak
- [x] **M2:** `nextIndex`/`prevIndex` oyuncu sayısına göre (`(i+n-1)%n`)
- [x] `70-melds-grid.js` anlamsız ternary'ler (`isPair ? MELD_ROWS : MELD_ROWS`)
- [x] `<script>` etiketlerine `defer` (29 senkron script)
- [x] **A1/A3 — YZ insandan farklı kural uyguluyor:** `aiTryMeldTiles` çift açan
      için set/kendi peri engelliyor; `aiTryMeldPairs` sahte+gerçek okeyi
      kullanmıyor → insanla eşitlenecek
- [x] **A2 — YZ çift açan 1 taş işliyor**, insan 2 → eşitlenecek
- [x] **D1 — diag `willChangeCount`** her 500 ms tüm DOM'u tarıyor → ölçümü
      bozuyor; örnekleme/önbellek
- [x] **X1/X2 — `96-ux`:** resize debounce; `maybeMotionHint` ölü koşulu
- [x] **N2 — çift Escape dinleyicisi** (05-menu + 95-a11y)
- [x] **B9:** `syncRoving()` yalnız ıstaka değişince (render'ın **%27'si**)
- [x] **B10:** `renderStatus`/`renderTurn` koşulsuz `textContent` yazımı

## 4f.9 — v0.6.58.3 ⏳ (P2: performans + bakım)

- [ ] `syncMeldTargets()` yalnız hedef satırları güncellesin (416 tarama yerine)
- [ ] `computeAddMelds()` içindeki gereksiz `buildRackPlan()` tekrarı
- [ ] `95-a11y` `syncRoving()` her render'da değil, ıstaka değişince
- [ ] **M3:** oyun geometrisi sınıflarına `okey-` öneki (AdGuard; HANDOFF R26)
- [ ] `settings` paketinin flaky davranışı sağlamlaştırılacak
- [ ] Firefox'u `run.sh`'a opsiyonel ikinci motor olarak ekle
- [ ] `meld-row`'lara `role="button"` + `aria-pressed` (tıklanabilirlik)

## 4f.6 — v0.6.6 ⏳ (mobil sürükleme)

- [ ] Dokunmada sürükleme başlatma (8 px eşik) + pointer capture
- [ ] `lostpointercapture` / `pointercancel` iptali
- [ ] Sürükleme sırasında `touch-action: none` (oyun yüzeyi), jest çakışmaları
- [ ] `tests/touch.test.py`

## 4g — v0.7.0

- [ ] Oyun durumu serileştirme + otomatik kayıt (her hamle + çıkış)
- [ ] Menüde “Devam Et”; bozuk kayıt → gizle

## Aşama 5

- [ ] **S2** işleme limitleri (tek uç 2 / iki uç 3)
- [ ] **S3** YZ yandan taş alma
- [ ] **S4** varyantlar (katlamalı 101, devam atma, 12-13-1, kafa atma)
- [ ] **D1** ses efektleri (`audio.js`, WebAudio)
- [ ] **P1** portre uyarısı
- [ ] **G2** sahte okey görsel ayrımı (kullanıcıya sor)
- [ ] **G3** köşe çöp mesafesi ince ayarı (kullanıcıya sor)
- [ ] **G4** işleme ipucu rozeti (düşük öncelik)
- [ ] **D2** kullanıcının bildirdiği kural eksikleri (maddeler bekleniyor)

## Kullanıcıya sorulacaklar (kod incelemesi 2026-12-12)

1. **S1:** Sahte okey **elde kalınca +101 ceza** almalı mı?
   `70-scoring.js` şu an `tile.fake → +101` veriyor; “sahte okey = gösterge+1'in
   yerini dolduran normal taş” kuralınla çelişebilir.
2. **S2:** “Deste bitti” (`dry`) puanlaması doğru mu?
   (bitiren 0 · açmayan +202 · açan `handSum × 1`)
3. **S3:** Görsel pürüzler hangileri? (ekran görüntüsü / madde listesi)
4. **S4:** `.is-drop-hint` (boş yuvaya bırakma ipucu) geri gelsin mi,
   yoksa CSS silinsin mi?
5. **D2:** Kural eksikleri (hâlâ bekleniyor)
6. **G2:** ★ (sahte okey) görsel ayrımı yeterli mi?
7. **G3:** Çöp mesafesi ince ayarı isteniyor mu?

## Teknik borç / notlar

- `versions/CURRENT` her yayında güncellenir; Pages oradan beslenir.
- Release notu `CHANGELOG.md` bölümünden üretilir; bölüm yoksa yayın durur.
- `v0.4.5` etiketi Release’siz; gerekirse elle oluşturulur.
