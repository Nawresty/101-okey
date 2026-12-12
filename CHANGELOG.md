# Changelog

Tüm önemli değişiklikler bu dosyada tutulur.
Biçim: [Keep a Changelog](https://keepachangelog.com/tr/1.1.0/) · Sürümleme: [SemVer](docs/YAYINLAMA.md)

## [Unreleased]

## [v0.6.58.2] - 2026-12-12

> P1 (yapısal temizlik). Kaynak: `.agent/KOD-INCELEME-2026-12-12.md` (git dışı) + `BUGLAR.md`.

### Changed — monkey-patch → açık kanca (M1)
Geç yüklenen katmanlar çekirdek fonksiyonları sarmayı bıraktı:
`95-a11y` (`render`, `openModal`, `closeModal`), `96-ux` ve `97-diag`
(`startRound` ×2). Yeni altyapı (`00-core`):

```js
N.addHook('render', fn)   // render sonrası
N.addHook('startRound', fn)
N.addHook('openModal', fn)   // modal GÖRÜNÜR olduktan sonra
N.addHook('closeModal', fn)
```

- Kanca listesi sıraya duyarlı değil, **idempotent** (aynı fn iki kez kaydolmaz)
- Kanca hatası oyunu durdurmaz (izole `try/catch`)
- `openModal` kancası `hidden = false` **sonrasına** taşındı (odak tuzağı görünür
  öğe arıyor)

### Fixed — YZ insanla aynı kurallara tabi (A1/A2/A3/E13)
`30-ai.js` ve `engine/60-ai.js` insan kurallarından geri kalmıştı:

| Kural | Önce | Sonra |
|---|---|---|
| Çift açan YZ set'e/kendi perine işleme | ❌ engelli | ✅ serbest |
| Çift açan YZ işleme limiti | 1 taş | **2 taş** (insan gibi) |
| YZ çiftte sahte okey (★) | ❌ kullanmıyordu | ✅ normal taş olarak kullanır |
| YZ çiftte gerçek okey | ❌ kullanmıyordu | ✅ eşsiz taşın yanına wild |
| YZ kendi perine bitiş işlemesi | ❌ engelli | ✅ serbest |

### Fixed — `M2` oyuncu sayısı
```js
nextIndex = (i + n - 1) % n     // önce: (i + 3) % len
prevIndex = (i + 1) % n         // aynı kaldı
```
4 oyuncuya sabit `+3` kaldırıldı; varyant/3 kişilik oyun artık doğru.

### Removed — ölü kod/CSS
- **53 `html.motion-reduced` kuralı** (14 blok, 10 dosya) — sınıf hiç eklenmiyordu
- `.hand-tools` (4 dosyada), `.pile-deck`, `.is-drop-hint`
- `70-melds-grid.js` anlamsız ternary'ler (`isPair ? MELD_ROWS : MELD_ROWS`)
- `05-menu.js` `boot()` no-op
- `20-round.js` etkisiz `Math.max(1, hand)` + anlamsız ternary
- `15-flip.js` gereksiz `try/catch` + bozuk girinti
- `prefersReduced()` sadeleşti; `50-finish.js` ölü `reduced` dalı kaldırıldı

### Fixed — diğer
| ID | Düzeltme |
|---|---|
| **B4** | `.flip-ghost` `will-change` kaldırıldı (GPU katmanı) |
| **B9** | `syncRoving()` yalnız ıstaka değişince (render'ın %27'si) |
| **B10** | `renderStatus`/`renderTurn` metni yalnız değişince yazılır |
| **B11** | `renderDiscards` çöp imzası değişmediyse DOM'a dokunmaz |
| **B12/B13** | `playTiles` temizlendi; stagger sayacı yerinde duran taşları saymaz |
| **B26** | 29 `<script>` → `defer` |
| **B45** | `--rack-slot-w`: **taban 22 px belgelendi**; kırılım değerleri (20/38/19/18) KORUNDU — bunlar ekran sınıfına göre kasıtlı |
| **B46** | `--meld-tile-h` yalnız yedek (JS `fitMeldGrid` ezer — belgelendi) |
| **D1** | diag `willChangeCount` her 500 ms yerine ~5 sn'de bir |
| **D5** | diag `gpuInfo()` **önbellekli** + context serbest bırakma (sızıntı bitti) |
| **E1** | `NODE_BUDGET` tek kaynak (45000 → 30000 sabiti) |
| **E5** | “Tamamen okeyden per” dalı reddedilir (erişilemezdi) |
| **E7** | `applyAddToMeld` swap'ta **`slot.color`** güncellenir |
| **E18** | `16-settings` silinmiş `motion`/`animSpeed` okumaz |
| **E19** | Bozuk kayıt artık **yalnız o kaydı** etkiler (kalıcılık kapanmaz) |
| **N1** | `innerHTML` → `textContent` + `<small>` |
| **N2** | Escape çakışması (`defaultPrevented` kontrolü) |
| **U2** | `pulse()` `void offsetWidth` yerine `requestAnimationFrame` |
| **U3** | `closeModal` ölü `no-anim` kontrolü kaldırıldı |
| **X1** | `syncPortrait` resize **debounce** (120 ms) |
| **X2** | `maybeMotionHint` ölü koşul + yanıltıcı metin düzeltildi |

### Fixed — `06-deste-atilan-butonlari.css` bozuk seçici bloğu
`.pile-deck` (v0.5.0'da kaldırıldı) seçicileri ve hiç kullanılmayan
`@keyframes target-pulse` silinmediği için **`@keyframes` bir seçici listesinin
içine sıkışmıştı**. Tarayıcı o kuralı tamamen atıyor, `.gosterge-slot` ise
yanlışlıkla ardındaki seçiciyle birleşiyordu. Blok temizlendi;
`.gosterge-slot` görünümü **değişmedi** (ölçümle doğrulandı).

### Doğrulama
- **Sabit oyun durumuyla 4 ekran sınıfında geometri birebir aynı**
  (topbar, ıstaka, ıstaka alanı, alt bar, merkez, deste, gösterge, çöp,
  per ızgarası, düğmeler, tüm CSS değişkenleri, DOM düğüm sayısı).
- **Deterministik oyun izi:** 5 tohumun 3'ü bit-bit aynı; 2'sindeki tek
  ıraksama **`meldPair`** adımında — yani kasıtlı YZ değişikliği (A3).

### Added
- `tests/v0582.test.py` (28 kontrol)

## [v0.6.58.1] - 2026-12-12

> **Yeni sürümlendirme:** bundan sonra ara sürümler `v0.6.58.x` olarak
> numaralanır (`v0.6.60` → `v0.6.6` ile karışmasın diye).
> P0 (kullanıcı etkisi) düzeltmeleri. Kaynak: `.agent/KOD-INCELEME-2026-12-12.md` (git dışı).

### Fixed — sahte okey elde kalınca +101 ceza (S1)
İki yerde birden:
- `engine/70-scoring.js` `handSum`: `if (tile.fake || isRealOkey(...))` → yalnız gerçek okey
- `engine/10-tiles.js` `tileValue`: aynı düzeltme

| Durum | Önce | Sonra |
|---|---|---|
| Sahte okey elde | 13+101 = **114** | **13** |
| Gerçek okey elde | 114 | 114 |
| Düz taş | 5 | 5 |

### Fixed — per/sette en fazla 1 okey (E26)
`validateMeld` 2 okeyli set/run'a izin veriyordu; işleme tarafı (`canAddToMeld`)
zaten 1'den fazlasını reddediyordu → tutarsızlık.
Artık `wilds.length > 1` → *“Bir perde en fazla 1 okey kullanılabilir.”*
**İstisna korunuyor:** çift perlerinde 2 okey geçerli (manuel dizilirse);
otomatik çift dizme davranışı değişmedi.

### Changed — bitiş türü artık SEÇİM DEĞİL (B25)
`finishModal` (Normal −101 / Okey −202) **kaldırıldı**. Bitiş türü atılan taşa
ve düzene göre otomatik:

| Durum | Tür |
|---|---|
| Son taş gerçek okey | `okey` / `eldenOkey` / `cifttenOkey` |
| El hiç açılmamış | `elden` |
| Çift açmış | `ciftten` |
| Aksi | `normal` |

Ayrıca **okey atarak bitiş sürükleyerek de** çalışıyor (önceden yalnız modal
üzerinden mümkündü) ve **tıklayarak atışta** da bitiş kontrolü var.

### Fixed — çift açan oyuncu çöpü hedef göremiyordu (T1)
`60-tiles-ui.js` `renderDiscards` içindeki `openedType !== 'pairs'` şartı
kaldırıldı (kural v0.6.52'de kaldırılmıştı, UI'da unutulmuştu).

### Fixed — çöp tıklama eşlemesi (B6)
İki hata birden:
- “Sol çöp” handler'ı `(HUMAN+3)%4` ile **sağ çöpe** bağlanıyordu
- Dört çöpün hepsi `humanDraw('discard')` çağırıyordu → hangi çöpe dokunulsa
  **soldaki** oyuncunun taşı alınıyordu

Artık yalnız `prevIndex(HUMAN)` çöpü tıklanabilir.
Ayrıca handler'daki `canAct()` (faz `discard` ister) ile `phase === 'draw'`
çelişkisi giderildi — handler v0.6.54'ten beri **hiç çalışmıyordu**.

### Fixed — meld satırlarında listener sızıntısı (B1)
`renderMelds` her çalıştığında satıra yeni `click` listener ekliyordu
(3 render → tıklama 3 kez, eski `index` closure'ı ile yanlış pere işleme riski).
Artık **grid başına tek delege** listener + `dataset.meld`.

### Fixed — plan tazeliği (B2)
`plansSignature` yalnız `melds.length` içeriyordu; bir pere taş işlenince
uzunluk aynı kaldığı için plan bayatlıyordu. İmzaya eklendi:
- meld slotlarının taş kimlikleri
- `pairAreaOwner`
- `takenFromDiscard.used`

### Fixed — sürükleme sonrası oturma efekti (B3)
`settleTileAt()` geri geldi: bırakılan taşa 180 ms `is-settling`
(`scale(1.08→1)`, konum animasyonu yok). Bırakma hâlâ **anında** —
`commitDrop`'daki 200 ms'lik FLIP kaldırıldı (v0.6.55 kararı geri getirildi).

### Fixed — “Geri Al” nabzı paint'ten compositor'a (B8)
`fb-undo-pulse` (`box-shadow`) → `.okey-btn.is-undo::after` + `okey-pulse`
(yalnız `opacity`).

### Fixed — toast zamanlayıcı yarışı (U1)
İç içe `setTimeout` iptal edilemiyordu; hızlı ardışık mesajda yeni toast
`hidden=true` kalıyor, kullanıcı mesajı göremiyordu. `M.toastHideTimer` eklendi,
iki timer de temizleniyor.

### Fixed — eski özelliklere yönlendiren metinler
- `renderStatus`: “Taş At” (4 yer), “Bitir” (1), “çift açan yandan taş alamaz” (1)
- `index.html` “Nasıl oynanır”: “Taş At”

### Removed
- `#finishModal` ve bağlı 3 düğme/dinleyici
- `.is-drop-hint` CSS'i (JS hiç bağlanmamıştı — kullanıcı kararı: kaldır)

### Added
- `tests/v0581.test.py` (28 kontrol): S1, E26, çift istisnası, B25, B6,
  B1, B2, B3, B8, U1, metinler.
- Yeni sürümlendirme: `v0.6.58.1` → `v0.6.58.2` → `v0.6.58.3`

## [v0.6.58] - 2026-12-11

### Fixed — çift indirme “İşle”ye düşüyordu ve dizilime bakmıyordu
v0.6.56’da **Per Ekle** dizilimden okumaya başladı, ama **İşle** hâlâ elden
eşleştiriyordu:

```js
// canProcessAny + humanProcessAll (v0.6.57)
const twin = me.hand.find(t => t.color === tile.color && t.num === tile.num);
if (twin) return true;      // ❌ dizilime bakmıyor
```

Sonuç: taşlar dağınık olsa bile elde çift varsa **İşle** aktif oluyor ve çifti
indiriyordu (Per Ekle yerine İşle).

Düzeltme:
- `canProcessAny` içindeki çift dalı **kaldırıldı** — çift indirme “İşle” işi değil.
- `humanProcessAll` içindeki “çift alanına işleme” bloğu **kaldırıldı**.
- Çift indirme yalnız **Per Ekle**’den yapılır ve o da **ıstaka dizilimine** bakar.

### Fixed — çift açanda da aynı hata
`computeAddMelds` çift dalı eli tarayıp eşleri buluyordu (`buckets`). Artık
`buildRackPlan().pairs` — yani **dizilim** — kullanılıyor.

### Davranış tablosu (test edildi)

| Durum | İşle | Per Ekle |
|---|---|---|
| Seri açan, çift **dağınık** | pasif | **pasif** |
| Seri açan, çift **yan yana** | pasif | **aktif** |
| Çift açan, çift **dağınık** | pasif | **pasif** |
| Çift açan, çift **yan yana** | pasif | **aktif** |
| Masadaki pere taş işleme | **aktif** | (varsa) |

İşle yalnız masadaki perlere taş ekler; çifti **indirmez**.

### Added
- `tests/layoutrule.test.py` (13 kontrol): dağınık/yan yana × seri/çift açan,
  İşle–Per Ekle ayrımı, İşle’nin çift indirmemesi.

## [v0.6.57] - 2026-12-10

### Fixed — sahte okey (★) semantiği
**Kural:** gösterge kırmızı 5 ise okey = kırmızı 6'dır. Kırmızı 6 taşı okey olur
ve her taşın yerine geçer; oyun bu taşı "eksik" bıraktığı için **sahte okey (★)
kırmızı 6'nın yerini doldurur** — ama joker gibi her taşın yerine geçmez.

| Taş | Davranış |
|---|---|
| Gerçek okey (kırmızı 6) | **wild** — her taşın yerine geçer |
| Sahte okey (★) | **kırmızı 6 kimliğinde NORMAL taş** — joker değil |

- `isWild()`: `!tile.fake && isRealOkey(...)` → sahte okey wild **değil**
- Sahte okey kimliği `bindFakeOkeyValues` ile gösterge+1'e bağlanır (zaten vardı)
- `readRackClusters` çift doğrulamasındaki `!a.fake && !b.fake` kısıtı kaldırıldı:
  iki sahte okey aynı kimlikte olduğu için **çift olur**
- `findPairOpening` / `arrangeHand` içindeki özel `fake` dalları kaldırıldı
  (normal taş gibi davranır)

Sonuç: sahte okey kendi renginde/sayısında per ve çift oluşturur; **başka renge
joker olarak girmez** (kırmızı pere siyah sahte okey girmez).

### Fixed — seri perler sıralı dizilmeli
`validateMeld` run kontrolü yalnız **sayı kümesine** bakıyordu:
`4-6-5` dizilse bile `sorted = [4,5,6]`, `span 3 ≤ 3` → geçerli sayılıp puana
giriyordu.

Artık ıstakadaki **diziliş sırası** küçükten büyüğe olmalı; wild'lar boşluğu
doldurur:

| Diziliş | Sonuç |
|---|---|
| 4-5-6 | ✔ geçerli |
| 4-6-5 | ✘ “Seri taşları küçükten büyüğe sıralı olmalı.” |
| 6-4-5 | ✘ |
| 4-★-6 | ✔ (wild boşluk doldurur) |
| Setler (renk sırası serbest) | ✔ şart yok |

Istaka planı testi: sıralı diziliş puan **15**, karışık diziliş puan **0**.

### Added
- `tests/okey2.test.py` (12 kontrol): sahte okey wild, 2 sahte okey çifti,
  seri sıra kuralı (4 senaryo), set serbestliği, plan puanına yansıma.

## [v0.6.56] - 2026-12-10

### Fixed — okey çift olarak kullanılmıyordu
Üç ayrı yerde engelleniyordu:

| Yer | Sorun | Düzeltme |
|---|---|---|
| `readRackClusters` (`40-plan.js`) | Çift doğrulaması yalnız `color+num`, `isWild` yok | Okey yanına konan taşla **çift** sayılır (iki wild bir arada olmaz) |
| `findPairOpening` (`60-ai.js`) | Okey döngüden tamamen atılıyordu | Okey **wild** olarak kullanılır; çifti olmayan **en yüksek sayılı** boşta taşın yanına konur |
| `openWith(type='pairs')` (`20-round.js`) | Slot `wild: false` sabit | `wild: isWild(tile, okey)` |

Sonuç: elinde 4 çift + okey + serbest taş varsa **5. çift** kurulur ve
“Çift Aç” aktif olur (test: `count: 5`, `withWild: 1`).

### Fixed — çift dizerken okey kenarda kalıyordu
`arrangeHand(mode='pairs')`: okey artık **çifti olmayan en yüksek sayılı taşın
yanına** yerleşir ve birlikte çift per olarak dizilir. Örnek test:
`red5×2, blue7×2, yellow9×2, green2 + okey` → 4 çift (`5,7,9,2`), boşta taş yok.

### Fixed — seri açan oyuncu çift indiremiyordu
`computeAddMelds` (normal dal) yalnız ıstaka perlerine bakıyordu; çift alanı
varsa elindeki çiftler de plana ekleniyor.

### Fixed — “Per Ekle” ele bakıyordu, dizilime bakmıyordu
`computeAddMelds` normal dalı `planHand(me.hand)` kullanıyordu; taşlar dağınık
olsa bile uygun per varsa düğme aktif oluyordu. Artık **ıstaka diziliminden**
(`buildRackPlan()`) okunur — v0.5.0 “S1” kuralının devamı.
Test: dizili perde aktif, dağınık dizilimde **pasif**.

### Fixed — işlek (×) göstergesi anında güncellenmiyordu
`renderRack` yeniden kullanım koşulu yalnız **taş kimliği + seçim** bakıyordu;
`is-islek` sınıfı değişse bile DOM’a dokunulmuyordu. Bu yüzden işaret ancak
taşa tıklayınca veya dizme düğmesine basınca güncelleniyordu.
`computeIslek()` / `applyIslekMark()` tek yere toplandı ve **her render’da**
DOM yeniden kurulmadan sınıf güncelleniyor.

### Added
- `tests/okey.test.py` (14 kontrol): okeyli çift dizme, okeyle 5. çift,
  işlek göstergesinin anında güncellenmesi, Per Ekle’nin dizilime bakması,
  seri açanın çift indirmesi.

## [v0.6.55] - 2026-12-10

### Changed — sürükleme: taşın kendisi, anında yerleşme
- **Klon kaldırıldı.** Eskiden taş klonlanıp `.drag-ghost` olarak sürükleniyor,
  asıl taş yerinde soluk kalıyordu ("saydam kopya"). Artık **asıl element**
  `position: fixed` ile imleci takip eder.
- **Bırakınca anında oturur.** `commitDrop` artık `animHint` vermiyor; eski
  200 ms'lik FLIP taşı kaynak yuvadan uçurup gecikme yaratıyordu.
- Bırakma sonrası yalnız **140 ms `scale(1.08→1)`** "oturma" efekti (konum yok).
- Kritik CSS düzeltmesi: `.rack-slot .tile { inset: 0 }` kuralı `position: fixed`
  ile birleşince taşı viewport'un sağına/altına yapıştırıyordu → `inset: auto !important`.

### Changed — açma animasyonu daha okunur
| | Önce | Sonra |
|---|---|---|
| Uçuş süresi | 430 ms | **620+ ms** |
| Sıralı gecikme | 26 ms | **48 ms** (toplam ~900 ms) |
| Yol | düz çizgi | **hafif yay** (24–90 px) |
| Hedef | belirsiz | **açmadan önce hedef yuvalar 220 ms parlar** |
| Varış | ani | `scale` ile oturma |

### Removed — animasyon ayarları
Ayarlar menüsü **kaldı**; yalnız animasyonla ilgili iki satır çıktı:
- “Animasyon hızı” (Normal/Hızlı/Kapalı)
- “Hareket” (Açık/Azalt)

Süreler sabit ve iyi ayarlı. OS `prefers-reduced-motion` **bilinçli olarak yok
sayılır** (animasyonlar kısa ve oyunun anlaşılması için gerekli).

### Changed — dizme düğmeleri büyütüldü
| | v0.6.54 | v0.6.55 |
|---|---|---|
| Genişlik | 28 px | **54 px** (dar ekranda 44) |
| Yükseklik | 60 px | **110 px** (dar ekranda 96) — ıstaka 127 px |
| İçerik | yalnız dikey yazı | **SVG ikon + dikey yazı** |

İkonlar: Çift Diz = 2×2 kare, Seri Diz = artan uzunlukta 3 çubuk.
`25-erisilebilirlik.css`'teki `.tool-btn { min-height: 34px }` kuralı eziyordu →
özgüllük `.rack-body .rack-side-btn` yapıldı.

### Fixed — Release workflow ("Too many retries", Node 20)
`softprops/action-gh-release@v2` yerine **`gh` CLI** kullanılıyor:
- `actions/checkout@v5` (Node 24 uyumlu)
- `gh release create` / `edit` + `upload --clobber` → idempotent, asset retry yok
- Node 20 deprecation uyarısı ortadan kalkar

### Tests
- `settings` (22), `motion` (24), `perf` (12): animasyon ayarı testleri
  "ayar kaldırıldı" kontrollerine dönüştürüldü
- `drag` (19): hayalet = asıl taş, imleci tam takip eder
- `qol` (16): büyük düğme ölçüleri

## [v0.6.54] - 2026-12-10

### QoL — Toleranslı bırakma (milimetrik isabet bitti)
`dropTargetAt` yalnız `elementFromPoint` ile **tek noktaya** bakıyordu; yuvalar
22×31 px ve aralarında 2 px boşluk olduğu için bırakma "milimetrik isabet"
gerektiriyordu. Artık:
1. doğrudan isabet varsa o kullanılır (hızlı yol),
2. yoksa imlece **en yakın** hedef seçilir (`DROP_TOLERANCE = 34 px`).

"En yakın" seçildiği için komşu yuvalarla çakışmaz; grid boşlukları da kapsanır.
Ölçüm: yuvanın 6 px / 10 px dışına bırakma → doğru yuva; 400 px uzağa bırakma → red.

### QoL — Dokunarak oynama (yalnız kenar/deste)
- **Solundaki oyuncunun çöpüne dokun** → yandan taş al
- **Kendi çöpüne dokun** (taş seçiliyken) → taşı at
- Desteden çekme zaten dokunmayla çalışıyordu
- Istaka içi manuel düzenleme yalnız sürükleme ile kalır (istenen davranış)

### QoL — "Seri Diz" / "Çift Diz" ıstakanın iki yanında
Başlık satırından çıkarıldı; ıstakanın soluna ve sağına, dikey yazılı olarak
yerleştirildi (`rack-body` sarmalayıcı). Ölçüm: ıstakaya **10 px** mesafe,
çakışma yok, 820 px'e kadar görünür (dar ekranda küçülür, çok kısa ekranda gizlenir).

### QoL — Diğer
- **Geçersiz bırakmada titreşim** (`navigator.vibrate(25)`, destekleyen cihazlarda)
- **Dokunmada hayalet 34 px yukarı**: parmak taşı kapatmıyor (farede ofset yok)

### Added
- `tests/qol.test.py` (16 kontrol): tolerans (merkez/6 px/10 px/400 px),
  dokunarak yandan alma, dokunarak çöpe atma, buton yerleşimi (boşluk ≤ 20 px,
  çakışma yok), dar ekranda erişilebilirlik, yatay taşma yok.
- `OkeyGame.dragDrop.dropTargetAt` ve `DROP_TOLERANCE` test için dışa açıldı.

## [v0.6.53] - 2026-12-10

### Fixed — çift açan işleme sınırı (yön başına 2 taş)
Çift açan oyuncu, başkasının perine **yalnız uzatma** yapabilir:
perin **başından en fazla 2**, **sonundan en fazla 2** taş (yön başına ayrı;
set'te toplam 2). 2'den fazlası yeni bir per kurmakla aynı olurdu
(4‑5‑6'ya 7‑8‑9 eklemek = kendi perini indirmek).

Örnek (test): masada `kırmızı 4‑5‑6`
- elde 7‑8‑9‑10 → yalnız **7‑8** işlenir
- elde 3‑2‑1 → yalnız **3‑2** (sola 2) işlenir
- elde 3‑2 + 7‑8‑9 → **sol 2 + sağ 2** (toplam 4)

### Fixed — çift açan yeni set/per indiremez
v0.6.52'de `computeAddMelds` çift dalı, çift planı yoksa per planına düşüyordu;
bu yüzden çift açan "Per Ekle" ile yeni per indirebiliyordu. Artık **yalnız çift
planı** üretilir; "Per Ekle" çift açan için pasiftir. Seri açan davranışı aynı.

### Fixed — sürükleme hayaleti imleci takip etmiyordu
`45-drag.js`: ghost'un `left/top` değeri zaten taşın ekran konumuydu, ama
`translate(clientX, clientY)` konumu **ikinci kez** ekliyordu. Taş imlecin
`rect.left` kadar sağında, `rect.top` kadar altında kalıyordu; fare yukarı
çekilince taş ekranın altından çıkıyordu.

| | v0.6.52 | v0.6.53 |
|---|---|---|
| Hayalet – imleç farkı | **+408 px / +377 px** | **0 / 0** |

İptal animasyonundaki çift ofset de düzeltildi (`translate(0,0)`).

### Verified — okey cezası kuralı (değişiklik yok, test eklendi)
- İşleme ve perden okey almada **takım/rakip ayrımı yok**
- Perden okey alırken: **rakip** perinden → **+101, peri açana**;
  **takım arkadaşı** perinden → **ceza yok**

### Added — testler
- `tests/rules.test.py` (15 kontrol): yön başına 2 taş (sağ/sol/iki yön),
  seri açanda sınırsız, çift açanda per planı yok, seri açanda var,
  rakip/takım okey cezası.
- `tests/drag.test.py` §V: hayalet imleci tam takip ediyor mu (`|dx|,|dy| ≤ 2`).
  15 → **19 kontrol**.

## [v0.6.52] - 2026-12-10

### Fixed — çift açan oyuncunun kural eşitliği
Çift açan oyuncu, seri açanla aynı kurallara tabi olmalı. Üç yerde zorlanmış
kısıt vardı; üçü de kaldırıldı:

| Yer | Eski kısıt | Sonuç |
|---|---|---|
| `humanDraw` | “Çift açan oyuncu yandan taş alamaz.” | Yandan çekme **engelleniyordu** |
| `canProcessAny` / `updateMeldTargets` | Yalnız `run` + yalnız başkasının peri | **Renk perleri (set)** ve **kendi perleri** işlenemiyordu |
| `computeAddMelds` (pairs dalı) | Yalnız çift planı üretiyordu | Per planı hiç hesaplanmıyordu → “İşle”/“Per Ekle” **pasif** kalıyordu |
| `humanProcessAll` | Aynı `run`/`owner` kısıtı | Taş yerleştirilmiyordu |

Örnek (artık çalışıyor): çift açmışsın, elinde **siyah 1**; masada
**kırmızı 1 + mavi 1 + sarı 1** (renk peri/set) → “İşle” aktif, taş 4. renk
olarak ekleniyor.

### Fixed — `meld-slot` kırpması (animasyon yuvada beliriyordu)
`.meld-slot { contain: paint }` içeriği kırpıyordu; ıstakadan yuvaya uçan taş
yuvanın dışındayken görünmüyor, yalnız yuvaya girince beliriyordu
(“masanın altından kayarak geliyor”). `contain: layout` yapıldı.

### Added — `tests/pairs.test.py` (13 kontrol)
Çift açan kural eşitliği: yandan çekme, set'e işleme, kendi perine işleme,
“İşle” aktifliği, gerçek yerleştirme + animasyon, seri açanın davranışının
değişmediği.

### Fixed — `settings.test.py` flaky
`reload` sonrası sabit 500 ms yerine `wait_for_function` ile uygulamanın
hazır olması bekleniyor (3 ardışık çalıştırmada kararlı).

### Test altyapısı
- **Playwright Firefox 159** kuruldu (`test-tools/browsers/firefox-1572`).
  Kurulum/kullanım: `tests/README-FIREFOX.md` (sandbox `TMPDIR` notu ile).
  Doğrulama: Firefox’ta da açma animasyonu 16 taş ile çalışıyor.
- `tests/anim.test.py`: üst sınırın yanına **alt sınır** (`finite ≥ 1`),
  `contain: paint` taraması ve kırpma hit-test’i eklendi (26 → 37 kontrol).

## [v0.6.51] - 2026-12-09

### Fixed — "taş atınca ıstakadaki tüm taşlar çöpe uçuyor"
`js/game/15-flip.js` içinde v0.6.2'de eklenen "iki geçiş" optimizasyonu tek bir
`seen` seti kullanıyor ve ikinci geçişten **önce** `seen.clear()` çağırıyordu.
Bu yüzden "kaybolan taş" döngüsünde set boş görünüyor, ıstakadaki **22 taşın
tamamı "kayboldu"** sanılıp her biri için çöpe uçan `flip-ghost` üretiliyordu.

Ölçüm (22 taşlı ıstakada 1 taş atışı):

| | v0.6.5 | v0.6.51 |
|---|---|---|
| `flip-ghost` düğümü | **23** | **0** |
| Toplam animasyon | **27** | **4** |
| `discard` süresi (4× yavaş) | 2,9–3,8 ms | **2,3–2,4 ms** |

- `presentIds` (bu render'da DOM'da olan taşlar, **temizlenmez**) ve
  `animatedIds` (animasyon alanlar) ayrıldı.
- `GHOST_LIMIT = 6` savunma sınırı: bir karede en fazla 6 hayalet.

### Fixed — uçan taşın ızgarayı bozması
v0.6.5'te eklenen `.tile.is-flipping { position: relative }` kaldırıldı:
`.meld-slot .tile` zaten `position: absolute` olduğu için relative'e zorlamak
taşı yuvasından çıkarıp ızgarayı dağıtıyordu. Artık yalnız `z-index`.

### Fixed — isim plakası ve ıstaka geçişlerinde paint
- `.nameplate` → `border-color`/`background`/`box-shadow` geçişleri kaldırıldı;
  aktif vurgu `::after` halkası + **opacity** geçişi.
- `.rack-area` ve `.rack-slot .tile` → `box-shadow` geçişleri kaldırıldı,
  yalnız `transform` kaldı.
- Ölçüm: sıra değişiminde 20 paint animasyonu → **2 opacity**.

### Fixed — uçan taşın yuvada kırpılması ("masanın altından kayarak geliyor")
v0.6.5'te `.meld-slot { contain: paint }` eklenmişti. `paint` **kırpar**:
ıstakadan yuvaya uçan taş, yuvanın dışındayken görünmüyor, yalnız yuvaya
girince beliriyordu. Bu yüzden işleme/açma animasyonları "anında geliyor"
gibi görünüyordu. `.meld-slot` artık `contain: layout` (kırpma yok).

Kanıt: yuvanın 70 px soluna konan taş `clipped: true` → `clipped: false`.

### Added — `tests/anim.test.py` (37 kontrol)
"HİÇBİR FİLTRE UYGULAMAYAN" animasyon bütçesi testi. Eylem yolları: deste
çekme, yandan alma, insan/YZ atışı, seri/çift dizme, işle, aç. Her eylemden
sonra ölçer:

- `.flip-ghost` sayısı (≤ 1–2)
- **tek seferlik** animasyon sayısı (sonsuz CSS nabızları ayrı sayılır)
- animasyon hedeflerinin sınıfı (yanlış taş animasyona girmesin)
- DOM düğümü sızıntısı (eylem öncesi/sonrası)
- taş kimliği çakışması (model bütünlüğü)
- ardışık 5 atışta hayalet birikmemesi
- **animasyon VAR mı** (alt sınır) — v0.6.51'de açma/işleme `finite: 0`
  çıktığı hâlde test "geçiyordu"; artık her eylemde `≥ 1` şartı var
- **hiçbir kapsayıcıda `contain: paint` yok** + yuvadan dışarı taşan taşın
  gerçekten görünür olduğu (hit-test)

> Bu testin varlık nedeni: önceki paketler `target.classList.contains('tile')`
> filtresi kullandığı için `flip-ghost` sınıfındaki 23 hayaleti **görmüyordu**.

## [v0.6.5] - 2026-12-08

### Fixed — kırpma (en görünür hata)
v0.6.2'de boyama alanını daraltmak için `.rack-area`, `.rack`, `.meld-grid`,
`.center`, `.discard-pile`, `.seat`'e `contain: layout paint` eklenmişti.
**`paint` kırpar**: FLIP ile uçan taşlar kapsayıcı sınırını aştığında kesiliyordu
("animasyonlar yeşil alanın altından geliyor"). `contain: layout style`'a geçildi
(layout izolasyonu korunur, kırpma yok). `paint` yalnız `.meld-slot`'ta kaldı.

### Fixed — tüm taşların animasyona girmesi
`renderMelds` imzası `meldTargets`/`pairAreaOwner` içeriyordu; her taş
seçiminde/atışında imza değişip **tüm ızgara yeniden kuruluyordu** (ölçüm: 9 taşın
9'u yeniden oluşturuldu). FLIP hepsini "yeni taş" sanıp uçuruyordu.
- Hedef artık imzaya dahil değil; `syncMeldTargets()` yalnız `classList` günceller.
- Sonuç: hedef değişiminde yeniden kurulan taş **0**.

### Performance
| Metrik (4× yavaş, S8 profili) | v0.6.4 | v0.6.5 |
|---|---|---|
| `render()` | 1,24 ms | **0,31 ms** (−75%) |
| `refreshPlans()` | 0,665 ms | **0,005 ms** (değişmediyse hesaplanmaz) |
| Hedef değişiminde yeniden kurulan meld taşı | 9/9 | **0/9** |

- **`will-change: transform` kaldırıldı.** v0.6.3'te FLIP sırasında her uçan taşa
  ekleniyordu; el açmada 28 taş → 28 GPU katmanı. S8/Opera'da bellek baskısı
  yapıp kareyi 749 ms'ye çıkarıyordu (diag `loaf.worst`).
- **FLIP `animate()` batch:** 28 ayrı senkron çağrı yerine tek yığın.
- **`render()` yeniden giriş koruması:** render içinden render çağrılırsa yutulur.
- **`refreshPlans` debounce:** ıstaka/okey/açma durumu değişmedikçe hesaplanmaz.
- **`resize` debounce (150 ms):** adres barı gizlenince tetiklenen resize her
  seferinde ızgarayı yeniden ölçeklemiyor (yalnız yükseklik değiştiyse).
- Uçan taş `z-index: 40` + `position: relative` (her şeyin üstünde, kırpılmadan).

### Added — tam ekran + otomatik yatay
- `js/game/98-fullscreen.js`: `requestFullscreen({navigationUI:'hide'})` +
  `screen.orientation.lock('landscape')`.
- **Portre kapısında “Tam ekran + yan çevir” düğmesi** (adres barı yüksekliği
  tarayıcıya göre değiştiği için UI ölçeği tutarsız kalıyordu; tam ekranda sabit).
- **Ayarlar → Tam ekran** düğmesi.
- Desteklenmeyen tarayıcıda (ör. iOS Safari `orientation.lock`) sessizce ikincil
  yola düşer, kullanıcıya bilgi verir.
- `html.is-fullscreen` → `100vh` sabit, `dvh` oynaması biter; portre kapısı gizlenir.

### Added — teşhis (GPU / LoAF kaynağı)
`?diag=1` panelinde:
- `gpu=` → WebGL `UNMASKED_RENDERER_WEBGL`; **“SwiftShader” → ⚠ YAZILIM RASTER (CPU)**
- `will-change=` → sayfadaki toplam `will-change` öğe sayısı
- `loafTop=` → en uzun karenin süresi + render + style/layout + kaynak script

### Added — testler
- `tests/v065.test.py` (19 kontrol): kırpma yok, `contain:paint` yok, meld yeniden
  kurulmuyor, uçan taş z-index, `will-change` sıfır, tam ekran API + gerçek
  aç/kapa, diag alanları, resize debounce.

## [v0.6.4] - 2026-12-07

### Performance — tam ekran boyama maliyeti (asıl darboğaz)
Ölçüm: `body` çuha dokusu (tam ekran `radial-gradient` + 7 px nokta deseni)
**her repaint'te yeniden raster ediliyordu**. Sentetik tam ekran boyama:

| Ölçüm (4× yavaşlatma) | v0.6.2 | v0.6.4 |
|---|---|---|
| S8 1161×485 tam ekran repaint | 33,3 ms | **16,7 ms** |
| Masaüstü 2544×1394 tam ekran repaint | 166,7 ms | **66,7 ms** |
| **Gerçek oyun, 400 kare (masaüstü)** | 108 kare >33 ms | **0 kare >33 ms** |
| Gerçek oyun toplam süre (masaüstü) | 8.683 ms | **6.617 ms** (−24%) |

- Çuha dokusu `body::before`'a taşındı: `position: fixed`, kendi kompozit
  katmanı (`will-change: transform`) → bir kez raster edilir, içerik
  repaint'lerinde yeniden boyanmaz. **Görsel kimlik aynı.**
- **416 per yuvası:** `radial-gradient` + `inset box-shadow` → düz renk +
  1 px kenarlık. Önceki durumda her ızgara boyamasında 416 gradient + 416
  gölge yeniden raster ediliyordu.
- **Taş gölgesi:** 8 px blur'lu katman kaldırıldı (50 taş × blur).
  `text-shadow` kaldırıldı.
- Masaya konmuş per taşları: 3 px blur → yalnız temas çizgisi.
- `turn-dot`, isim plakası, per hedefi: blur'lu parlama → 1–2 px halka.
- `.rack-area` vurgusu: 14 px blur → 2 px halka.

### Fixed
- **`?diag=1` "fps" alanı yanlış etiketlenmişti**: değerler kare **süresi**
  (ms) idi. "6.1" aslında 164 fps demekti. Artık `fpsMedian`/`fpsP95` ayrı
  veriliyor ve panel `kare med=16.7ms (60fps)` yazıyor.
- LoAF/longtask sayaçları **oyun başında sıfırlanıyor**; sayfa yükleme
  gürültüsü "oyun jank" gibi görünmüyor (1198 ms'lik değer ilk yüklemeden
  geliyordu).

### Added
- `tests/bench_repaint.py` — tam ekran repaint maliyeti (S8 + masaüstü profili).
- `tests/bench_paint.py` — bölge bazlı boyama maliyeti.
- `tests/bench_gameplay.py` — gerçek oyun akışında 400 kare; drop sayısı.
- `?diag=1` paneline `repaint≈Nms` satırı (tam ekran boyama maliyeti).

## [v0.6.3] - 2026-12-07

### Performance — "nabız" animasyonları compositor'a taşındı
Sürekli çalışan (infinite) animasyonlar **boyama (paint)** tetikleyen özellikleri
hareket ettiriyordu: `box-shadow`, `border-color`, `filter: drop-shadow`, `background`.
Bu yüzden ana iş parçacığı boş görünse bile (Chrome'da `rAF` 60) kareler compositor'da
düşüyordu; Zen/Linux'ta 6 fps'e kadar iniyordu.

Yeni `css/27-compositor.css` katmanı hepsini **yalnız `opacity`** animasyonlu
`::after` halkalarına çevirdi:

| Öğe | Önce | Sonra |
|---|---|---|
| `.rack-area.is-active` | `border-color` + `box-shadow` | `::after` opacity |
| `.rack-area.is-turn-start` | `box-shadow` | `::after` opacity (tek atış) |
| `.discard-pile.is-target .discard-slot` | `filter: drop-shadow` | `::after` opacity |
| `.draw-deck.is-target` | `filter: drop-shadow` | `::after` opacity |
| `.okey-btn.is-ready` | `box-shadow` | `::after` opacity |
| `.rack-slot.is-drop-hint` | `background` | `::after` opacity |
| `.is-reject` / `.is-accept` | `box-shadow` | `::after` opacity |

Ek olarak `.rack-area`'ya `contain: layout paint`; FLIP animasyonu sırasında taşa
`will-change: transform` (bitince kaldırılır). Görsel kimlik korundu (halka/parlama aynı).

### Changed — dürüst ölçüm
- `?diag=1`: `fps` artık **son 30 karenin medyanı** + `p95` + **drop oranı**
  (`>20ms`, `>33ms`), `longTasks`, **LoAF** (`long-animation-frame`), `visibilityState`,
  `hasFocus`. Sekme odağı/ görünürlüğü değişince örnekler sıfırlanır.
  Eski sürüm yalnızca 90 örneğin ortalamasını gösteriyordu; arka plan kısıtlaması
  ve eski yavaş dönem sayıyı yanıltıyordu.

### Added
- `motion.test.py` §6: çalışan **hiçbir** animasyonun `opacity`/`transform` dışında
  özellik kullanmadığını doğrular (22 nabız aynı anda tetiklenir).

### Ölçüm (tek çekirdek + 6× yavaşlatma, 1161×485)

| Metrik | v0.6.2 | v0.6.3 |
|---|---|---|
| `TaskDuration` (8 s) | 228 ms | **84 ms** (−63%) |
| `RecalcStyleDuration` | 23 ms | **9 ms** |
| `LayoutDuration` | 20 ms | **6 ms** |
| `render()` | 1,94 ms | **1,84 ms** |

## [v0.6.2] - 2026-12-07

### Performance
- **Taş gölgesi 6 → 3 katman**, per yuvası 3 → 1 inset, ıstaka 5 → 3 gradient,
  masa çuhası 5 → 2 gradient. 416 yuva + ~50 taşın boyama maliyeti düştü.
- **`backdrop-filter` kaldırıldı** (3 yer) — mobil GPU'da en pahalı efekt.
- `.meld-grid`, `.rack`, `.seat`, `.center`, `.discard-pile` için
  `contain: layout paint` (boyama alanı daraldı).
- **`render()` diff:** per yapısı değişmediyse ızgara yeniden kurulmuyor;
  ıstaka yuvaları aynı taşta yeniden yazılmıyor; mini kopya aynı taşta yeniden üretilmiyor.
- **FLIP iki geçiş:** önce tüm ölçümler, sonra tüm yazımlar (layout thrash yok).

### Fixed
- **"Seri Diz"e her basışta tekrar eden uçuş:** `captureTiles()` da "Geri Bırak" mini
  kopyasını kaydediyordu; taşın önceki konumu çöpün yanı çıkıyordu (468 px sıçrama).
  Mini kopya artık `captureTiles`'tan da atlanıyor.
- Menüdeki sürüm etiketi `v0.6.0` kalmıştı → `v0.6.2`; `pages.yml` artık etiketi
  `versions/CURRENT`'dan otomatik yazıyor (bir daha elle güncelleme gerekmez).

### Added
- `tests/bench.py` — tek çekirdek + N× yavaşlatmada `render()` süresi ve
  CDP `LayoutDuration` / `RecalcStyleDuration` / `ScriptDuration` ölçümü.
- `motion.test.py`: dizme sonrası uzun sıçrama olmadığını doğrulayan regresyon (24 kontrol).

### Ölçüm (tek çekirdek, 6× yavaşlatma, 1161×485)

| Metrik | v0.6.1 | v0.6.2 |
|---|---|---|
| `render()` | 4,26 ms | **2,24 ms** |
| LayoutDuration (8 s) | 28 ms | **7–12 ms** |
| ScriptDuration (8 s) | 13 ms | **1–8 ms** |
| TaskDuration (8 s) | 604 ms | **524–646 ms** |

## [v0.6.1] - 2026-12-07

### Changed
- **Animasyonlar işletim sistemi tercihinden ayrıldı.** OS "hareketi azalt" açık olsa
  bile oyun animasyonları çalışır. Kapatma yalnızca uygulama içi
  **Ayarlar → Hareket: Açık / Azalt** ile yapılır (varsayılan: Açık).
- Eski `motion: 'system'` kaydı otomatik `'on'`a taşınır.
- CSS'teki `prefers-reduced-motion` blokları `html.motion-reduced` sınıfına çevrildi;
  yani tema geçişleri de OS tercihine değil uygulama ayarına bakar.
- OS azalt açıkken bir kez bilgi toast'ı: "Sistem hareketi azaltıyor; oyun animasyonları açık."

### Added
- `?diag=1` teşhis paneli: OS/uygulama hareket tercihi, FPS, çalışan animasyon sayısı,
  son dokunma olayları, hatalar; **Kopyala** düğmesi + `OkeyGame.diagSnapshot()`.
- `OkeyGame.animStats()` ve `noteAnimations()` — animasyon sayısı/süresi ölçümü.
- `tests/motion.test.py` (21 kontrol).

### Fixed
- **Yandan alınan taşın animasyonu çalışmıyordu.** FLIP, `data-tile-id` çakışması
  nedeniyle önce "Geri Bırak" mini kopyasını canlandırıyor, asıl ıstaka taşını
  atlıyordu (taş "aniden beliriyordu"). Mini kopya FLIP'ten çıkarıldı.
- Çekilen taşın uçuşu artık **en az 180 ms**; kaynak ölçülemezse ıstakaya düşer.

## [v0.6.0] - 2026-12-07

### Added
- **Klavye ile tam oyun:** ıstakada ok tuşları, `Enter`/`Space` seçim,
  `D`/`A`/`I`/`S`/`P` kısayolları, `Esc` iptal; roving tabindex + `aria-pressed`.
- **Modal odak tuzağı:** `Tab` pencere içinde döner, açılışta ilk öğe,
  kapanışta odak açan düğmeye döner.
- **`aria-live` duyuruları:** durum metni ve toast değişimleri kuyruklu + 900 ms
  throttle ile okunur; `OkeyGame.announce`, `tableSummary` API’leri.
- **İlk kullanım rehberi:** 3 adım (çek → diz/aç → at), bir kez gösterilir;
  Ayarlar → “Tekrar göster”.
- **Portre kapısı:** “Telefonu yatay çevir”; oyun duraklar, yatayda devam eder.
- `docs/ERISILEBILIRLIK.md`, `tests/a11y.test.py` (35 kontrol).

### Changed
- **UI namespace:** arayüz sınıfları `okey-` önekiyle yeniden adlandırıldı
  (`.okey-modal`, `.okey-btn`, `.okey-toast`, `.okey-menu-*`, `.okey-settings-*` …).
- Dokunma hedefleri: `.okey-btn` / `.icon-btn` en az 44 px.
- Odak halkası her yerde görünür (`:focus-visible`).

### Fixed / Hardened
- **Metin seçimi kapatıldı** (Kurallar ve “Nasıl Oynanır” dahil); yalnızca
  form alanları seçilebilir.
- iOS uzun basma menüsü (`-webkit-touch-callout`), metin imleci, hayalet
  sürükleme, çift dokunma zoom’u, pull-to-refresh ve lastik bant engellendi.
- Bağlam menüsü yalnızca oyun yüzeyinde engelli; sayfanın kalanında serbest.
- Alt bar/ikon düğmelerinde 250 ms çift tetikleme kilidi.

## [v0.5.0] - 2026-12-07

### Added
- **S1 — Açma/puanlama ıstaka diziliminden:** `Aç` ve `Çift Aç` artık solver yerine
  ıstakadaki kümelerden (`readRackClusters` + `validateMeld`) okunur. Görünen = açılan.
- **G9 — Canlı puan:** ıstaka başlığında `87 / 101` rozeti; 101'e ulaşınca yeşil,
  açtıktan sonra `kalan N`.
- **Sürükleyerek bitiş:** son taşı kendi çöpüne sürükleyince el biter (okey seçimi korunur).
- Bağlamsal **Geri Al** düğmesi (yalnızca el 0'a düşünce görünür).
- `tests/rack.test.py`: S1/G9/bitiş/düğme regresyonu (22 kontrol).

### Changed
- Jenerik başlık: `101 Okey · Oyna`, üst bar `4 oyunculu`, menüde sürüm `v0.5.0`.
- **Dizme:** satır sonunda yalnızca **1 yuva** kalıyorsa çöp taş oraya konmaz,
  alt satırdan devam eder (sağ kenarda tek başına sıkışmaz). 2+ yuva varsa doldurulur.
- "Seri Diz"/"Çift Diz" sonrası planlar anında yenilenir.

### Removed
- **`Taş At` ve `Bitir` düğmeleri** (atış ve bitiş sürükleyerek yapılır).

### Fixed
- Sürükleme sonrası **bir sonraki gerçek tıklama yutuluyordu** (4d'den kalma hata);
  bastırma artık 250 ms'lik pencereyle sınırlı ve yeni `pointerdown` ile sıfırlanıyor.
- **Canlı puan bayatlıyordu:** ıstakada taş sürükleyip per bozulduğunda `rackValue` ve
  `Aç` planı güncellenmiyordu. Yuva değişiminde (`drag` takası ve `syncRackSlots`)
  `refreshPlans()` çağrılıyor; rozet ve açma planı anında tazeleniyor.
- **Canlı puan sıraya bağlıydı:** rakip sırasında ve kendi turunda henüz taş
  çekmeden rozet `0 / 101` gösteriyordu. `rackValue` artık sıradan bağımsız
  hesaplanır; yalnızca `Aç`/`Çift Aç` planları sıraya bağlı kalır.
- **"Per Ekle" yandan alınan taşı kullanmış saymıyordu:** `humanAddMelds` içinde
  `syncTakenUsage()` çağrılmadığı için, taş masaya konduğu hâlde atış
  "yandan aldığın taşı kullanmalısın" diye engelleniyordu. Çağrı eklendi.
  ("Per Ekle"/dizme hâlâ **en yüksek puanlı** planı uygular; sıralama değiştirilmez.)

## [v0.4.6] - 2026-12-07

### Changed
- Depo ve çalışma klasörü tek düzene taşındı: `versions/`, `docs/`, `arsiv/`.
- Sürümleme SemVer’e geçti; `versions/CURRENT` güncel sürümü belirler.
- README vitrin olarak yenilendi; teknik dokümanlar `docs/` altına alındı.
- Tek `CHANGELOG.md` + sürüm başına otomatik Release notu.

### Added
- `release.yml`: `v*` etiketinde Release + **oynanabilir `okey-vX.Y.Z.zip`**.
- `pages.yml`: güncel sürümü sitenin köküne yayınlar (tek link).
- `tools/release_notes.py`: CHANGELOG bölümünü Release notuna çevirir.
- `arsiv/`: `patch1` … `patch4dhotfix` sürümlerinin online yedeği.

### Removed
- Kök `index.html` yönlendirmesi (Pages artık doğrudan oyunu servis eder).
- Dağınık sürüm/teknik doküman kopyaları (tek kaynak düzeni).

## [v0.4.5] - 2026-12-07

### Fixed
- AdGuard “Web Annoyances Ultrallist” kuralı `github.io` üzerinde `.menu-btn`
  sınıfına `position: absolute !important` uyguluyordu; menü düğmeleri üst üste
  biniyordu. Sınıf `.okey-menu-btn` olarak yeniden adlandırıldı.
- `favicon.ico` 404: `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` eklendi.

### Added
- AdGuard kuralı için Playwright regresyon testi.

## [v0.4.4] - 2026-12-06

### Fixed
- Menü/modal yüksekliklerinde `dvh` → `vh` (Zen/Firefox resize sıkışması).

## [v0.4.3] - 2026-12-06

### Added
- Sürükle-bırak: ıstaka içi taşıma, pere/çift alanına bırakma, çöpe atma,
  Geri Bırak kopyasını sürükleme, iptal animasyonu, tıkla-seç alternatifi.

## [v0.4.2] - 2026-12-06

### Added
- Ayarlar: oyuncu adı, animasyon hızı, hareket azaltma, taş boyutu, yüksek kontrast.
- `storage.js`: `localStorage` + bellek içi yedek, şema doğrulama.

## [v0.4.1] - 2026-12-06

### Added
- Ana menü, duraklat, özel onay pencereleri, maç özeti ekranı.

## [v0.4.0] - 2026-12-06

### Changed
- Kod incelemesi: `mustOpen`, `FAN_TILES`, `playerKey` kaldırıldı.
- Global hata yakalama; testler `tests/` altında kalıcı.

## [v0.3.0] - 2026-12-06

### Added
- 60 FPS ölçümü, CPU throttle, uzun animasyon zinciri, reduce-motion doğrulamaları.

> `v0.3.0` öncesi sürümler (`patch1` … `patch3c4hotfix3`) `arsiv/` altında,
> ayrıntılı liste: [`arsiv/README.md`](arsiv/README.md)
