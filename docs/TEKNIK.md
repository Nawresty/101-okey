# 101 Okey (Web)

Tarayıcıda oynanan 101 Okey oyunu. Saf HTML + CSS + JavaScript.
Framework yok, harici kütüphane yok, internet gerekmez.

**Mobil öncelikli ve yatay (landscape) hedefli.**

> **Yapı notu (v0.4.6):** Oyun artık `versions/v0.4.6/` altında; eski sürümler
> `arsiv/` altında. Bu dosya teknik referanstır, güncel yol için `README.md`.

---

## Nasıl oynanır

`versions/v0.4.6/index.html` dosyasını çift tıkla (veya tarayıcıya sürükle).
Sunucu gerekmez, kurulum gerekmez.

> Portre (dikey) mod henüz desteklenmiyor — telefonu yatay tut.

---

## Kontroller

| İşlem | Nasıl |
| --- | --- |
| Taş seçme | Istakadaki taşa dokun (seçilen taş yuvasından kalkar) |
| Desteden çekme | Ortadaki deste yığınına dokun |
| Yandan taş alma | Yanıp sönen köşe çöpüne dokun (yalnızca bir önceki oyuncununki) |
| Taş atma | Taşı seç → **Taş At** |
| Per açma (≥101) | **Aç** (yanıp sönüyorsa açılabilir) |
| Çift açma (≥5 çift) | **Çift Aç** |
| **Taş işleme** | **İşle** — elde masaya eklenebilecek tüm taşları tek dokunuşta yerlerine koyar |
| **Yeni per ekleme** | Açtıktan sonra **Aç** düğmesi **Per Ekle** olur (seri açan: seri+grup · çift açan: yalnızca çift) |
| **Hatalı işleme geri alma** | El 0'a inince **Taş At** düğmesi **Geri Al** olur → taşlar masadan döner, **+101 ceza** |
| **Menü / duraklat** | Üst bardaki **☰** → Devam / Yeniden Dağıt / Ana Menü / Kurallar |
| **Ayarlar** | Menü veya duraklat → **Ayarlar**: ad, animasyon hızı, hareket, taş boyutu, kontrast |
| **Sürükle-bırak** | Taşı ıstakada taşı, pere/çifte bırak, kendi çöpüne sürükleyerek at; Geri Bırak kopyasını çöpe sürükle |
| **Yandan alınanı geri bırakma** | Sol çöpün üstündeki **Geri Bırak** düğmesi (taşın kopyası görünür) → çöpe döner; **otomatik çekme yok**, istersen aynı taşı tekrar alır ya da desteden çekersin |
| Eli bitirme | **Bitir** |
| Okey takası | **İşle** kullanır (perdeki okeyi otomatik alır) |
| El dizme | **Seri Diz** / **Çift Diz** (tek tıkla dizer, bırakır) |
| Kurallar / Yeni el | Üst çubuktaki **?** ve **↻** |

> **Yandan taş alma (3c4hotfix):** yandan aldığın taşı **kullanmak zorundasın**.
> (a) **Kullan** — açma / çift açma / **Per Ekle** / **İşle** ile bir pere koy → normal devam.
> (b) Kullanamıyorsan **Geri Bırak** → taş çöpe döner, ceza yok, **otomatik çekme yok**;
> istersen aynı taşı tekrar alabilirsin (sınırsız).
> Kullanmadan **yana taş atamazsın / bitiremezsin** → ekranda
> “Yandan aldığın taşı kullanmak zorundasın” uyarısı çıkar. Eski **+101 ceza yolu kaldırıldı**.

> **Geri bildirim:** Hatalı hamlede ıstaka sarsılır; geçersiz pere dokununca kırmızı,
> başarılı işlemede altın parlama olur. Skor değişince sayaç "pop" yapar.

> **İşlek taş göstergesi:** Açık bir pere eklenebilecek taşların sağ üst köşesinde
> **kırmızı nokta** görünür (seçim gerekmez). Taşı seçince uyarı büyür: kırmızı çerçeve + **!** rozeti.

---

## Uygulanan kurallar

### Deste ve dağıtım
- **106 taş**: 4 renk × 13 sayı × 2 kopya (104) + **2 sahte okey**
- 4 oyuncu, eşler karşılıklı: **Sen + Kerem** / **Elif + Zeynep**
- Bir oyuncuya **22**, diğerlerine **21** taş; ortada **20 kapalı + 1 gösterge**
- 22 taşlı oyuncu **çekmeden** ilk taşı atarak başlar
- Sıra **saat yönünün tersi**: Sen → Zeynep → Kerem → Elif

### Gösterge ve okey
- Gösterge = aynı rengin **bir büyük** sayısı (13 ise 1)
- Gösterge oyundan çıkar, puanı/cezası yok
- **Okey** = göstergenin bir fazlası. Hem gerçek okey hem **sahte okey (★)** aynı değeri taşır ve joker olarak kullanılır
- Gerçek okey ıstakada/masada **beyaz (yazısız)** görünür

### Per çeşitleri
- **Per (set):** aynı sayı, farklı renkler, 3–4 taş
- **Seri (grup):** aynı renk, ardışık en az 3 taş (13'te biter, 12-13-1 geçersiz)
- Joker, boşluk doldurur ve yerine geçtiği taşın değerini alır

### Açma ve bitirme
- **Açma barajı: 101 puan.** Per toplamı 101'in altındaysa açılamaz
- **Çift açma:** aynı renk+sayıdan **en az 5 çift** (101 aranmaz)
- Çift açan oyuncu yeni per indiremez ve **yandan taş alamaz**
- Açmamış oyuncu masaya işleyemez ve normal bitiremez
- **Elden bitme:** kimse açmamışken tüm el tek seferde açılıp bitirilir
- Bitişte mutlaka 1 taş atılır; son taş bitiş taşıdır
- 4 oyuncu da çift açarsa el iptal olur, cezasız yeniden dağıtılır

### Puanlama

| Bitiş türü | Bitiren | Eşi | Açan rakip | Açmayan |
| --- | --- | --- | --- | --- |
| Normal | −101 | 0 | +kalan taş toplamı | +202 |
| Okey atarak | −202 | 0 | ×2 | +404 |
| Çiftten | −202 | 0 | ×2 | +404 |
| Elden | −202 | 0 | ×2 | +404 |
| Elden okey | −404 | 0 | ×4 | +808 |
| Deste bitti | — | 0 | +kalan | +202 |

- Çift açan oyuncunun cezaları **×2**
- Elde okey kalırsa: **sayı + 101** (katlanmaz)
- Masadaki bir pere eklenebilecek taşı atana **+101** (işlek taş)
- Yerdeki okeyi rakibe kaptırana **+101** (eşe kaptırmak cezasız)
- **Maç 5 el**, en düşük toplam puan kazanır


---

## Sürüm arşivi

Her adım kendi klasöründe **tam ve bağımsız** bir kopya olarak saklanır.
Eski klasörler değiştirilmez; her düzeltme yeni klasöre yazılır.

| Klasör | İçerik |
| --- | --- |
| `patch1/` | Adım 1 — temel masa, deste, dağıtım |
| `patch2/` | Adım 2 — gösterge/okey, per-grup, sıra, bitirme |
| `patch2a/` | Adım 2a — 101 açma, taş işleme, okey takası, çift/seri dizme |
| `patch2b/` | Adım 2b — çift açma, bitiş türleri/katlamalar, işlek taş, 5 elli maç |
| `patch3a/` | Adım 3a — ilk görsel yenileme denemesi (boşluk mantığı hatalı, tarihsel kayıt) |
| `patch3ahotfix/` | 3a düzeltmesi — fiziksel boşluk + bitişik küme modeli, beyaz okey, deste yığını |
| `patch3b/` | Adım 3b — masa slotları (2×13 seri, 3×13 çift), deste arada |
| `patch3bhotfix/` | 3b düzeltmesi — K3 sahte okey, G5/G6/G7 |
| `patch3bref1/` | Dosya bölünmesi — **yedekli** (eski 3 büyük dosya da içinde) |
| `patch3bref2/` | Dosya bölünmesi — temiz sürüm (eski büyük dosyalar yok) |
| `patch3c1/` | 3c-1 — FLIP animasyon motoru (dağıtım/çekme/atma) |
| `patch3c2a/` | 3c-2a — Açma/çift açma/dizme animasyonları + `scale` desteği |
| `patch3c2b/` | 3c-2b — İşle/Per Ekle düğmeleri, işleme-takas-bitiş animasyonları, YZ çekme animasyonu |
| `patch3c2bhotfix/` | 3c-2bhotfix — işlek taş göstergesi her zaman görünür |
| `patch3c3/` | 3c-3 — geri bildirim + mikro etkileşim (sarsıntı, red/onay parlaması, skor pop, sıra vurgusu) |
| `patch3c3hotfix/` | Seri Diz artık set/grup da diziyor (görünen = açılan) |
| `patch3c3hotfix2/` | 3c3hotfix2 — hatalı işleme geri alınabilir (+101), yandan alınan taş 3 yolla yönetilir |
| `patch3c4/` | 3c-4 görsel cila: takım renkleri, taş/slot gölgeleri, ahşap+çuha dokusu, modal kapanış animasyonu, yelpaze kalıntısı temizliği |
| `patch3c4hotfix/` | 3c4hotfix: yandan alınan taş kuralı (kullan veya geri bırak, otomatik çekme yok), tek seferlik dizilim, İşle anlık el, deste sonu |
| `patch3c4hotfix2/` | 3c4hotfix2: **ıstaka 17 sütun (34 yuva)**, taşma fallback'i geri alındı |
| `patch3c4hotfix3/` | 3c4hotfix3: çöp dizilimi yine **sol üstten** |
| `patch3c5/` | 3c-5: 60 FPS + CPU throttle + reduce-motion + tam regresyon (kod değişikliği yok) |
| `patch4a/` | 4a: kod incelemesi, ölü kod temizliği, kalıcı `tests/`, global hata yakalama |
| `patch4b/` | 4b: ana menü, duraklat, onaylar, maç özeti |
| `patch4c/` | 4c: ayarlar + kalıcı depolama (ad, hız, hareket, taş boyutu, kontrast, ses) |
| **`versions/v0.4.6/`** | **Güncel ana sürüm** — 4d: sürükle-bırak, menü, ayarlar, favicon |
| `docs/arsiv/KOD-INCELEME-4a.md` | 4a kod inceleme raporu (arşiv) |
| `docs/KURALLAR.txt` | Kaynak kural dokümanı |
| `ROADMAP.md` | Açık iş listesi |

---

## Dosya yapısı (`versions/v0.4.6`)

Tek parça 3 büyük dosya (style.css 4324, engine.js 825, game.js 1769 satır)
işlevsel parçalara bölündü, ardından animasyon, geri bildirim ve kurtarma katmanları eklendi (3c-1, 3c-2a, 3c-2b, 3c-3, 3c3hotfix2).
3c-4 ile görsel cila katmanı (`css/21-cila.css`) eklendi; 3c4hotfix kural/dizilim
değişiklikleri aynı klasör yapısında yalnızca JS katmanına dokundu.
Toplam **53 dosya / 9801 satır**.

> **Yükleme sırası kritiktir.** `index.html` içindeki `<link>`/`<script>`
sırası değiştirilmemeli — klasik script'ler bağımlılık sırasıyla yüklenir.

```
versions/v0.4.6/
├── index.html                  384 satır — iskelet + menü/ayar/modaller + favicon + yükleme sırası
│
├── css/                        24 dosya — kaskad sırası korunur
│   ├── 01-temel.css                    tasarım değişkenleri, reset, kök yerleşim
│   ├── 02-rakip-tas-yiginlari.css      rakip koltukları
│   ├── 03-taslar.css                   taş yüzleri, renkler, arka yüz
│   ├── 04-masaustu-ince-ayarlari.css   masaüstü rötuşları
│   ├── 05-kisa-yatay-ekranlar-telefon-yatay.css
│   ├── 06-deste-atilan-butonlari.css   deste, gösterge, atılan
│   ├── 07-pencereler.css               modal / sonuç / kurallar
│   ├── 08-masadaki-per-seridi.css      (eski per şeridi — 3b'de ızgaraya geçildi)
│   ├── 09-patch-2a-duyarli-ayarlar.css
│   ├── 10-patch-2-duyarli-ayarlar.css
│   ├── 11-duyarli.css                  responsive katmanı
│   ├── 12-rakip-el-yelpazesi-adedi-belli-etmez.css  köşe çöpleri + masa ortası (yelpaze görselleri 3c-4'te kaldırıldı)
│   ├── 13-cekme-seridi.css             deste + gösterge şeridi
│   ├── 14-istaka.css                   ıstaka gövdesi, 34 yuva (17×2)
│   ├── 15-butonlar.css                 aksiyon butonları
│   ├── 16-kirilim-yatay-telefon.css    yatay telefon kırılımı
│   ├── 17-uygulama-iskeleti-landscape-odakli.css  grid iskeleti
│   ├── 18-istaka-basligi-durum-metni-buraya-ta.css durum metni + son katman
│   ├── 19-flip-animasyon.css           ★ 3c-1: FLIP katmanı, hayalet, global reduce-motion
│   ├── 20-geri-bildirim.css            ★ 3c-3: sarsıntı, red/onay parlaması, skor pop, sıra vurgusu
│   ├── 21-cila.css                     ★ 3c-4: takım rengi, slot/ahşap/çuha dokusu, modal kapanışı
│   ├── 22-menu.css                     ★ 4b: ana menü, duraklat, onay, maç özeti
│   ├── 23-ayarlar.css                  ★ 4c: ayarlar, kontrast, büyük taş, azalt
│   └── 24-drag.css                     ★ 4d: sürükleme hayaleti, hedef vurgusu
│
└── js/
    ├── engine/                 9 dosya — saf mantık (window.OkeyEngine, 37 anahtar)
    │   ├── 00-constants.js      sabitler (renkler, sayılar, el boyu, takımlar)
    │   ├── 10-tiles.js          taş üretimi, deste, okey/sahte okey, değer, sıralama
    │   ├── 20-melds.js          per/seri doğrulama
    │   ├── 30-solver.js         el çözücü (en yüksek puanlı plan)
    │   ├── 40-plan.js           açılış planı, el dizme, ıstaka kümeleme
    │   ├── 50-meld-ops.js       pere taş işleme, okey takası
    │   ├── 60-ai.js             yapay zekâ seçimleri
    │   ├── 70-scoring.js        puanlama / el sonu
    │   └── 99-api.js            genel API sözleşmesi (37 anahtar)
    │
    └── game/                  16 dosya — arayüz (window.OkeyGame)
        ├── 00-core.js           DOM referansları, durum, zamanlayıcı, paylaşılan M
        ├── 05-menu.js           ★ 4b: ana menü, duraklat, onay, maç özeti
        ├── 06-storage.js        ★ 4c: localStorage + bellek yedeği, şema/sürüm
        ├── 10-rack.js           ıstaka yerleşimi (34 yuva)
        ├── 15-flip.js           ★ 3c-1: FLIP motoru (capture/play/ghost)
        ├── 16-settings.js       ★ 4c: ayar ekranı, uygulama, kalıcılık
        ├── 20-round.js          el akışı / açılış / çekme
        ├── 30-ai.js             YZ hamleleri
        ├── 40-human.js          oyuncu hamleleri (seçim, işleme, atma)
        ├── 45-drag.js           ★ 4d: pointer sürükle-bırak denetleyicisi
        ├── 50-finish.js         el bitişi ve puanlama
        ├── 60-tiles-ui.js       taş üretimi + genel render (FLIP ipuçları)
        ├── 70-melds-grid.js     masa per ızgarası (2×13 + 3×13)
        ├── 80-status-ui.js      durum çubuğu / gösterge / skorlar
        ├── 90-ui-misc.js        toast + pencereler (3c-4: 180 ms kapanış animasyonu)
        └── 99-bootstrap.js      olay bağlama + açılış (menü / debug)
```

---

## Testler (`tests/`)

Testler artık `/tmp` yerine projede yaşar:

```bash
VERSION=v0.4.6 ./tests/run.sh
```

- `core.test.py` — kurallar/akış + hata yakalama (19 kontrol)
- `layout.test.py` — 8 ekran, 416 masa + 34 ıstaka yuvası
- `perf.test.py` — 60 FPS, uzun zincir, CPU throttle, reduce-motion (13 kontrol)
- `menu.test.py` — ana menü, duraklat, onaylar, maç özeti, 8 ekran (26 kontrol)
- `settings.test.py` — depolama, ad, hız, hareket, kontrast, bozuk depo, büyük taş (24 kontrol)
- `drag.test.py` — sürükle-bırak: reorder, per, çift, çöp, geri bırak, iptal, tık, dokunma (13 kontrol)

Araçlar projede **`test-tools/`** altındadır (Playwright + Chromium + py-libs); `/tmp` gerekmez.
Test çıktıları `tests/artifacts/` altına yazılır.

---

## FLIP animasyon motoru (3c-1)

`js/game/15-flip.js` — render öncesi/sonrası taş konumlarını karşılaştırıp
hareketi oynatan tek yardımcı. Sadece `transform` ve `opacity` animasyonlanır (GPU).

**Nasıl çalışır:** Her taş `data-tile-id` ile etiketlenir. `render()` çağrısı
bir ipucu (`animHint`) alırsa:

1. `captureTiles()` — render **öncesi** konumları haritalar
2. render — DOM güncellenir
3. `playTiles()` — aynı kimlikli taşların **yeni** konumunu okur ve 3 durum uygular:

| Durum | Animasyon |
| --- | --- |
| Taş yer değiştirdi | Eski konumdan yenisine kayma (`translate`) + boyut değişimi (`scale`) |
| Yeni taş + kaynak var | Kaynaktan uçarak gelir, `stagger` ile sıralı |
| Kaybolan taş + hedef var | Hayalet kopya hedefe uçar, sonra silinir |

**Süreler:** dağıtım 340ms (taş arası 36ms), hareket 400ms, belirme 430ms, hayalet 260ms.

**Bağlı olaylar:**

| Olay | Nerede | Faz |
| --- | --- | --- |
| Dağıtım (desteden sıralı uçuş) | `20-round.js` (`startRound`) | 3c-1 |
| Desteden çekme | `40-human.js` (`humanDraw`) | 3c-1 |
| Yandan alma | `40-human.js` (`humanDraw`) | 3c-1 |
| Yandan geri bırakma | `40-human.js` (`humanReturnTaken`) | 3c3hotfix2 |
| Hatalı işleme geri alma | `40-human.js` (`humanUndo`) | 3c3hotfix2 |
| Taş atma (insan FLIP · YZ hayalet) | `40-human.js` (`discardTile`) | 3c-1 |
| Per açma (ıstaka → masa, ölçek küçülür) | `20-round.js` (`openWith`) | 3c-2a |
| Çift açma (ıstaka → çift alanı) | `20-round.js` (`openWith`) | 3c-2a |
| El dizme (Seri Diz / Çift Diz) | `99-bootstrap.js` | 3c-2a |
| **Taş işleme** (ıstaka → per, ölçek küçülür) | `40-human.js` (`onMeldClick`, `humanProcessAll`) | 3c-2b |
| **Çift alanına işleme** (2 taş birlikte) | `40-human.js` | 3c-2b |
| **Per Ekle** (seri+grup / yalnızca çift) | `40-human.js` (`humanAddMelds`) | 3c-2b |
| **YZ desteden çekme** (deste → koltuk hayaleti) | `30-ai.js` (`aiDraw` + `flyGhost`) | 3c-2b |
| **YZ taş atma** (koltuk → çöp, kademeli) | `40-human.js` (`discardTile`) | 3c-2b |
| **Eli bitirme** (masaya dağılır, modal 400ms sonra) | `50-finish.js` (`finishRound`) | 3c-2b |

**`flyGhost` (3c-2b):** YZ'nin eli DOM'da görünmediği için (`hand-fan` artık görünmez
ankraj olarak duruyor) taşın nereye gideceği bilinmiyor. `flyGhost(from, to)` tek bir
"uçan taş" kopyası oluşturur: desteden koltuğa (çekme) ya da koltuktan çöpe (atma).
Gerçek taş hiç görünmez, sadece hareketi görünür.

**Bitiş zamanlaması (3c-2b):** `finishRound` artık modalı hemen açmıyor; önce
~400ms'lik bitiş animasyonu oynuyor, modal sonra açılıyor. `reduce` modda anında açılır.

**`scale` desteği (3c-2a):** Istaka taşı (~40px) ile masa per taşı (~15px) farklı boyutta.
`playTiles(..., { scale: true })` verildiğinde ölçek farkı da animasyonlanır — taş
küçülerek yerine oturur (pop yok). Merkez tabanlı `translate` kullanıldığı için
`transform-origin: center` ile ölçek ve konum aynı karede doğru başlar.

**Erişilebilirlik:** `prefers-reduced-motion: reduce` → JS tarafı hiç animasyon
kurmaz, CSS tarafı da global olarak tüm geçişleri kapatır.

---

## Teknik notlar

### Neden klasik `<script>`, neden ES modülü değil?

Oyun `file://` protokolünde (çift tıklayarak) açılabilsin diye **ES modülü
kullanılmıyor.** Tarayıcılar `file://` sayfalarını "origin: null" sayar ve
`import` çağrılarını CORS nedeniyle engeller. Bu yüzden:

- Her dosya kendi **IIFE**'si içinde çalışır (`'use strict'`)
- Dosyalar birbirine **global namespace** ile bağlanır:
  - `window.OkeyEngine` — saf oyun mantığı (37 fonksiyon)
  - `window.OkeyGame` — arayüz katmanı
- `99-api.js` motorun dışa açılan yüzeyini **kilitler**; iç fonksiyonlar sızmaz

Bu yaklaşım `http://` üzerinde de sorunsuz çalışır — ileride sunucuya taşınırsa
değişiklik gerekmez.

### Bölünme doğrulaması

Bölünmüş sürüm, orijinal tek parça sürümle karşılaştırıldı:

| Test | Sonuç |
| --- | --- |
| CSS — 4 ekran boyutu, 5043 element × 80 özellik | **0 fark** |
| Motor — 40+ fonksiyon çıktısı | **0 fark** |
| Oyun akışı — çekme / atma / açma / işleme / bitirme | Geçti |
| Yükleme — 404 / konsol hatası | 0 |

Bölünme sırasında **81 ölü CSS kuralı** (434 satır) temizlendi — hiçbiri
HTML veya JS'te referans edilmiyordu.

---

## Test kancası

`index.html?debug=1` adresine `?debug=1` eklenirse `window.__okeyDebug` açılır:

- `setHand(i, tiles)` — oyuncunun elini kur
- `clearTimers()` — bekleyen YZ zamanlayıcılarını durdur
- `state` — doğrudan oyun durumu (players, melds, discards, okey…)
- `engine` — motor API'si
- `applyRackLayout()`, `debugLayout()` — ıstaka yerleşimi
- `setDelays(...)` — YZ gecikmelerini sıfırla (test hızlandırma)
- `flip` — FLIP animasyon süreleri (`deal`, `move`, `enter`, `exit`, `fade`)
- `prefersReduced()` — hareket azaltma tercihi açık mı

---

## Yol haritası

| Aşama | Durum |
| --- | --- |
| 1 — Temel masa ve rastgele dağıtım | ✅ |
| 2 — Oyun kuralları (2a + 2b) | ✅ |
| 3 — Görsel yenileme | ✅ |
| ├ 3a — Masa geometrisi, ıstaka, dört çöp | ✅ |
| ├ 3ahotfix — Boşluk/küme modeli, beyaz okey | ✅ |
| ├ 3b — Masa slotları | ✅ |
| ├ 3bhotfix — Sahte okey + görsel düzeltmeler | ✅ |
| ├ 3b-ref1 / 3b-ref2 — Dosya bölünmesi | ✅ |
| ├ **3c-1 — FLIP animasyon motoru** (dağıtım/çekme/atma) | ✅ |
| ├ **3c-2a — Açma/çift açma/dizme animasyonları + scale** | ✅ |
| ├ **3c-2b — İşle/Per Ekle düğmeleri + işleme/takas/bitiş animasyonları** | ✅ |
| ├ **3c-2bhotfix — İşlek taş göstergesi (her zaman görünür)** | ✅ |
| ├ **3c-3 — Geri bildirim + mikro etkileşim** | ✅ |
| ├ **3c3hotfix — Seri Diz = set + run (görünen = açılan)** | ✅ |
| ├ **3c3hotfix2 — Hatalı işleme geri alma (+101) + yandan taşın 3 yolu** | ✅ |
| ├ **3c-4 — Görsel cila (takım rengi, gölge, doku, modal kapanışı)** | ✅ |
| ├ **3c4hotfix — Yandan-alış kuralı + tek seferlik dizilim + İşle anlık el + deste sonu** | ✅ |
| ├ **3c4hotfix2 — Istaka 17 sütun (34 yuva)** | ✅ |
| ├ **3c4hotfix3 — Çöp dizilimi sol üstten** | ✅ |
| └ **3c-5 — 60 FPS + CPU throttle + reduce-motion + regresyon** | ✅ |
| 4 — Arayüz/menüler + sürükle-bırak | 🔄 |
| ├ **4a — Kod incelemesi + kalıcı testler + hata yakalama** | ✅ |
| ├ **4b — Menü + kabuk + onaylar + maç özeti** | ✅ |
| ├ **4c — Ayarlar + kalıcı depolama** | ✅ |
| ├ **4d — Sürükle-bırak** | ✅ |
| ├ 4e — S1/G9/bitiş + düğme emekliliği | ⏳ sıradaki |
| ├ 4f — Cila + erişilebilirlik | ⏳ |
| └ 4g — Oturum kaydı | ⏳ |
| 5 — Kalan detaylar (bkz. ROADMAP.md) | ⏳ |

---

## Sürüm geçmişi

Bu doküman tarihsel teknik notları tutar. Güncel sürüm geçmişi ve
ayrıntılı değişiklikler için [`CHANGELOG.md`](../CHANGELOG.md) dosyasına bak.
