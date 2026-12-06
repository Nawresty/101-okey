# 101 Okey (Web)

Tarayıcıda oynanan 101 Okey oyunu. Saf HTML + CSS + JavaScript.
Framework yok, harici kütüphane yok, internet gerekmez.

**Mobil öncelikli ve yatay (landscape) hedefli.**

---

## Nasıl oynanır

`patch4d/index.html` dosyasını çift tıkla (veya tarayıcıya sürükle).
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
| **`patch4d/`** | **Güncel ana sürüm** — 4d: **sürükle-bırak** (ıstaka/per/çöp/geri bırak) + tıkla-seç |
| `KOD-INCELEME.md` | 4a kod inceleme raporu (ölü kod, a11y envanteri, test altyapısı) |
| `101 Okey Kuralları ve Varyasyonları.txt` | Kaynak kural dokümanı |
| `YAPILACAKLAR.md` | Açık iş listesi |

---

## Dosya yapısı (`patch4d`)

Tek parça 3 büyük dosya (style.css 4324, engine.js 825, game.js 1769 satır)
işlevsel parçalara bölündü, ardından animasyon, geri bildirim ve kurtarma katmanları eklendi (3c-1, 3c-2a, 3c-2b, 3c-3, 3c3hotfix2).
3c-4 ile görsel cila katmanı (`css/21-cila.css`) eklendi; 3c4hotfix kural/dizilim
değişiklikleri aynı klasör yapısında yalnızca JS katmanına dokundu.
Toplam **50 dosya / 9662 satır**.

> **Yükleme sırası kritiktir.** `index.html` içindeki `<link>`/`<script>`
sırası değiştirilmemeli — klasik script'ler bağımlılık sırasıyla yüklenir.

```
patch4d/
├── index.html                  381 satır — iskelet + menü/ayar/modaller + yükleme sırası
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
PATCH=patch4a ./tests/run.sh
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
| 5 — Kalan detaylar (bkz. YAPILACAKLAR.md) | ⏳ |

---

## Değişiklik günlüğü

### 4d — Sürükle-bırak çekirdeği (güncel)

`45-drag.js` + `24-drag.css`: Pointer Events (fare + dokunma), 6 px eşik, hayalet taş,
geçerli hedef vurgusu. Istaka içi takas, pere/çift alanına bırakma, kendi çöpüne atma,
Geri Bırak kopyasını çöpe sürükleme, Esc/boşlukla iptal. **Tıkla-seç alternatifi korunur.**
`Bitir`/`Taş At` düğmeleri **4e'de** kaldırılacak.

**Doğrulama:** drag **13/13** (fare + sentetik dokunma); core 19/19; layout 8/8;
menu 26/26; settings 24/24; perf 13/13; CSS 24 dosya 0 hata.

### 4c — Ayarlar + kalıcı depolama

`06-storage.js` (`okey.settings.v1`, sürüm + şema, `file://` için bellek yedeği) ve
`16-settings.js` + `23-ayarlar.css` eklendi. Menü/duraklat → **Ayarlar**.

| Ayar | Etki |
| --- | --- |
| Oyuncu adı | İsim plakası + skorlar; kalıcı |
| Animasyon hızı | Normal / Hızlı (×0,6) / Kapalı (0 ms) |
| Hareket | Sistem / Azalt (JS + CSS) |
| Taş boyutu | Normal / Büyük |
| Yüksek kontrast | Taş, slot, plaka, buton |
| Ses | Anahtar (5. aşamada) |

**Doğrulama:** ayarlar **24/24**; core 19/19; layout 8/8; menu 26/26; perf 13/13;
CSS 23 dosya 0 hata; büyük taş + kontrastta 8/8 ekran taşmasız.

### 4b — Ana menü + duraklat + maç özeti

- Normal açılış **ana menü**; `?debug=1` otomatik başlar.
- Menü: Yeni Oyun · Devam Et (oturum içi) · Ayarlar (4c'ye kadar pasif) · Kurallar · Nasıl Oynanır.
- Üst barda ☰ → **Duraklat**: Devam / Yeniden Dağıt (onaylı) / Ana Menü (onaylı).
- `window.confirm` kaldırıldı; özel onay penceresi + Esc.
- **Maç özeti ekranı**: 5. elde el el bitiş/puan tablosu + toplam; Yeni Maç / Ana Menü.
- Yeni: `js/game/05-menu.js`, `css/22-menu.css`.

**Doğrulama:** menü **26/26**, core **19/19**, layout **8/8**, perf **13/13**; CSS 0 hata.

### 4a — Kod incelemesi + kalıcı test altyapısı

**Davranış değişmedi.** Ölü kod temizlendi (`state.mustOpen`, `FAN_TILES`, `playerKey`),
`OkeyGame` API **101 → 99** (motor 37 sabit). Global `error`/`unhandledrejection` yakalama
(toast + konsol) eklendi. Testler artık projede: `tests/run.sh` (`PATCH=` ile sürüm seçimi).

**Doğrulama:** core **19/19**, layout **8/8**, perf **13/13**; CSS 0 hata.
Ayrıntılı rapor: `KOD-INCELEME.md`.

### 3c-5 — Performans + erişilebilirlik + regresyon

**Kod değişikliği yok**; `patch3c4hotfix3` kopyası üzerinde doğrulama fazı.

| Ölçüm | Sonuç |
| --- | --- |
| 60 FPS (dağıtım, rAF) | Ortalama **16,67 ms**, p95 **16,70 ms** |
| Uzun zincir (dağıtım + 3 YZ turu) | Bitişte sonlu çalışan animasyon **0** |
| CPU throttle 4× | Kilitlenme yok, animasyonlar tamamlandı |
| `prefers-reduced-motion` | Sonlu animasyon **0**, modal anında |
| Regresyon | perf **13/13**, reg **19/19** |

**Statik:** CSS 21 dosya 0 hata; JS'te 3 bilinen esprima false-positive (optional chaining).
**Bütünlük:** 43 dosya / 8196 satır; `patch3c4hotfix3` ile diff **0**.

### 3c4hotfix3 — Çöp dizilimi sol üstten

**Değişiklik:** Çöpler yine **perlerden sonra sol üstten** devam eder; sağ-alt hizalama geri alındı.
17 sütun / 34 yuva ve tek seferlik dizilim korunur. **1 dosya:** `js/game/10-rack.js`.

**Doğrulama:** 3c4hotfix **35/35**, yerleşim **8/8** (34 yuva), `t2h` **43/43**,
regresyon **31/31 · 28/28 · 11/11**.

### 3c4hotfix2 — Istaka 17 sütun

**Değişiklik:** Istaka satırı **16 → 17 sütun** (2×17 = **34 yuva**). `RACK_COLS`,
CSS grid (`repeat(17)`), `max-width` hesabı ve `readRackClusters` sütun eşiği güncellendi.
32-yuva taşma fallback'i **geri alındı**: manuel düzen, yuva yetmediğinde yeniden dizilmez.

**Değişen dosyalar (4):** `00-core.js`, `10-rack.js`, `engine/40-plan.js`, `css/14-istaka.css`.

**Doğrulama:** 3c4hotfix **35/35**; yerleşim **8/8** (istaka=34, taşma 0); `t2h` **43/43**;
regresyon **31/31 · 28/28 · 11/11**; API **37**, `OkeyGame` **101**.

### 3c4hotfix — Yandan-alış kuralı + dizilim + İşle + deste sonu

**Amaç:** Oyuncuya özgürlük; yandan alınan taşın “otomatik” yönetimini kaldırmak.

| Bileşen | Davranış |
| --- | --- |
| **Geri Bırak** | Taş çöpe döner; **desteden otomatik çekme yok**. Faz yeniden `draw`; aynı taş **sınırsız** tekrar alınabilir. |
| **Kullanma zorunluluğu** | Yandan alınan taş açma / çift açma / **Per Ekle** / **İşle** ile bir pere girmeden atış ve bitiş **engelli**. Uyarı: “Yandan aldığın taşı kullanmak zorundasın…” |
| **+101 kaldırıldı** | Kullanmadan atma cezası yerine **engel** geldi; geri bırakma cezasız. |
| **Dizilim** | `Seri Diz` / `Çift Diz` artık **tek seferlik**. Çekilen taş otomatik yeniden dizmez; çöp bloğunun sağına eklenir. Perler **üst satır sol**, çöpler **alt satır sağ** hizalı; üst-satıra sığdırma algoritması korunur. |
| **İşle** | Yalnızca **butona basıldığı anda elde olan** taşları işler. Okey takasıyla gelen okey **elde kalır** (sonradan oyuncu karar verir). |
| **Deste sonu** | Destedeki **son taşı çeken** oyuncu attığı anda el biter; sıra bir sonraki oyuncuya geçmez. `dry` puanlaması korunur. |

**Değişen dosyalar (6):** `00-core.js`, `10-rack.js`, `20-round.js`, `40-human.js`,
`80-status-ui.js`, `99-bootstrap.js`.

**Doğrulama:** 3c4hotfix özel **35/35**; `t2h` **43/43** (3 beklenti yeni kurala göre
güncellendi); regresyon **31/31 · 28/28 · 11/11**; yerleşim **8/8**; API **37**,
`OkeyGame` **101**; JS hatası/404 yok.

### 3c-4 — Görsel cila

**Hedef:** Oyunu "çalışıyor"dan "toparlanmış"a taşımak; kural motoruna dokunmadan.

| Bileşen | Davranış |
| --- | --- |
| **Takım renkleri** | 4 koltuğa `data-team`; `0 = Sen + Kerem` **altın**, `1 = Elif + Zeynep` **turkuaz**. Plaka çerçevesi + avatar halkası takım renginde. Sıra vurgusu (altın) korunur. |
| **Taş gölgesi** | `.tile` **6 katman**: üst ışık, temas çizgisi, yakın gölge, geniş ortam gölgesi, iç ışık, alt iç gölge. |
| **Per slotu** | Boş yuva 3 katmanlı iç gölgeyle "masaya gömülü" okunur. |
| **Istaka** | `.rack` + `.rack-head` **5 gradient**: ince damar, dikey doku, üst ışık, radyal parlaklık, ahşap taban. |
| **Masa** | `.table-surface` **5 gradient**: çapraz dokuma, üst ışık, alt vinyet. |
| **Modal kapanışı** | `closeModal(modal, immediate)` → 180 ms solma + 10 px kayma. `startRound` ve reduce-motion'da **anında**. |
| **Yelpaze temizliği** | `.fan-tile` görselleri CSS'ten ve `renderFans`'tan kaldırıldı. `fanTop/fanLeft/fanRight` **36×46 görünmez ankraj** olarak duruyor (YZ animasyon hedefi). |

**Değişen dosyalar (9):** yeni `css/21-cila.css`; `index.html`; `css/03-taslar.css`,
`css/12-rakip-el-yelpazesi-adedi-belli-etmez.css`, `css/15-butonlar.css`,
`css/16-kirilim-yatay-telefon.css`; `js/game/20-round.js`, `js/game/60-tiles-ui.js`,
`js/game/90-ui-misc.js`.

**Doğrulama:** 3c-4 modal testleri **8/8**, yerleşim + ankraj **8/8**;
regresyon **37/37 · 31/31 · 28/28 · 11/11**; çakışma **0/65**;
`OkeyEngine` **37**, `OkeyGame` **101** anahtar; JS hatası/404 yok.

### 3c3hotfix2 — Hatalı işleme geri alma + yandan taşın 3 yolu

**Sorun 1 — softlock:** Elini açmış oyuncu `İşle` ile tüm taşlarını perlere işleyince el **0**'a
iniyordu; atacak taş kalmadığı için oyun kilitleniyordu.

**Sorun 2 — aşırı kısıtlama:** Yandan taş almak için "bu taşla 101 açabilir misin" ön kontrolü
vardı; açamıyorsan taş hiç alınamıyordu. Gerçekte kısıtlama yoktur, **ceza** vardır.

| Bileşen | Davranış |
| --- | --- |
| `takeSnapshot()` | `İşle` / pere işleme / `Per Ekle` öncesi `hand` + `melds` + `pairAreaOwner` anlık görüntüsü |
| `humanUndo()` | El 0'a indiyse **Geri Al**: taşlar masadan döner, **+101 ceza**, sıra değişmez |
| `syncTakenUsage()` | Yandan alınan taş elden çıktıysa `used = true` (açmada / işlemede / Per Ekle'de / okey takasında) |
| `humanDiscard()` | `used` değilse atışta **+101 ceza** (kurallara uymak zorunlu değil, cezası var) |
| `humanReturnTaken()` | **Geri Bırak**: taş çöpe döner, desteden 1 taş çekilir, sonra normal atış — **ceza yok** |
| `renderReturnTaken()` | Buton **sol çöp yığınının üstünde**, içinde **alınan taşın kopyası** (`tile-sm`) |
| `updateActions()` | El 0 ise `Taş At` → **Geri Al** (kırmızı, nabızlı `.is-undo`) |

**Kaldırılan kısıtlar**
- `humanDraw`: yandan alma ön kontrolü (`findOpening`) silindi
- `onMeldClick` / `updateMeldTargets` / `humanProcessAll`: "elde en az 2–4 taş kalsın" kontrolleri silindi
- `discardable`: `!state.mustOpen` şartı kaldırıldı (atış artık engellenmiyor, cezalandırılıyor)

**Değişmeyenler (bilinçli)**
- `finishRound`: işlek taşla bitirmek **ceza değil** (bitiş istisnası)
- Son taşı **pere işlemek bitiş değildir** → o da Geri Al'a düşer
- `findFinishPlan`: bitiş yalnızca **yana atarak** olur; `Bitir` elde 1 taş varken etkin

**Doğrulama: 107/107 test** — 37 (yeni) + 11 (3c3hotfix) + 31 (3c-3) + 28 (3c-2b).
Yerleşim 8/8 ekran temiz; Geri Bırak butonu 65 per satırının **hiçbiriyle çakışmıyor**.

### 3c3hotfix — Seri Diz = set + run

**Sorun:** Aynı elde iki farklı "doğru" vardı. Seri Diz sadece **serileri** arıyordu,
Aç ise **seri + set** birlikte değerlendiriyordu. Oyuncu 2 per görüyor, Aç'a basınca
4 başka per iniyordu → görsel kafa karışıklığı ve tutarsız puan algısı.

**Kök neden — tek satır (`js/engine/40-plan.js`):**
```js
// ÖNCE
const wanted = mode === 'pairs' ? ['pair'] : ['run'];        // set'ler hiç aranmıyor
// SONRA
const wanted = mode === 'pairs' ? ['pair'] : ['set', 'run'];  // Aç ile birebir aynı
```

**Sonuç:** Istakada görünen perler = Aç'ın açacağı perler.
`readRackClusters()` (zaten doğru çalışıyordu, bağlı değildi) artık ıstakayı doğru okuyor.

**`requireLeftover` EKLENMEDİ (kullanıcı kararı):**
Tüm taşlar per oluşturuyorsa dizme hepsini gösterir ve çöp bırakmaz.
Oyuncu ileride sürükle-bırak ile 1 taşı ayırıp Aç'a basacak.

**Önce / Sonra (kullanıcının eliyle):**

| | Önce (3c3) | Sonra (3c3hotfix) |
| --- | --- | --- |
| Seri Diz | 2 per (sadece run) | **4 per** (2 set + 2 run) |
| Aç | 4 per · 117 puan | 4 per · 117 puan (değişmedi) |
| Tutarlılık | ❌ farklı | ✅ aynı |

**Değişen dosya (1):** `js/engine/40-plan.js` — `arrangeHand()`

**Doğrulama: 70/70 test**
- 3c3hotfix özel: **11/11** — kullanıcının eli birebir, Çift Diz korunuyor, karışık per, tam per durumu
- 3c-3 regresyon: **31/31**
- 3c-2b regresyon: **28/28**

### 3c-3 — Geri bildirim + mikro etkileşim

Yeni katman: **`css/20-geri-bildirim.css`** + **`90-ui-misc.js`** yardımcıları.

| Bileşen | Ne yapar | Nerede |
| --- | --- | --- |
| `N.shake(el)` | Hatalı hamlede hedefi **sarsar** (340ms) | `90-ui-misc.js` |
| `N.rejectFlash(el)` | Geçersiz hedefe dokununca **kırmızı parlama** (420ms) | `40-human.js` (`onMeldClick`) |
| `N.acceptFlash(el)` | Başarılı işlemede **altın parlama** (460ms) | `onMeldClick`, `humanProcessAll`, `humanAddMelds` |
| `N.fail(msg, el)` | **Toast + sarsıntı** tek çağrıda | 9 hata noktası |
| `N.pulse(el, cls, ms)` | Sınıfı ekle → animasyon → kaldır (yeniden tetiklenebilir) | altyapı |
| Seçili taş | `translateY(-8px) scale(1.05)` — daha belirgin kalkma | `20-geri-bildirim.css` |
| Buton basma | `:active` → `scale(0.95)` + parlaklık düşüşü | aynı |
| Skor sayacı | Değişimde **pop** + yön rengi (yeşil artış / kırmızı azalış) | `50-finish.js` (`renderScores`) |
| "Sıra sende" | Sürekli nabız (`fb-turn-pulse`) + sıra **yeni geçtiğinde** tek seferlik güçlü halka | `80-status-ui.js` (`renderTurn`) |

**Tasarım notları**
- `pulse()` animasyonu yeniden başlatmak için `void el.offsetWidth` (reflow) kullanır — aynı sınıf art arda tetiklenebilir.
- Tüm yardımcılar `prefersReducedMotion()` kontrolü yapar; CSS katmanı da `animation: none` ile ikinci güvenceyi sağlar.
- Skor yönü `M.lastScore` ile takip edilir; ilk render'da animasyon yok.

**Doğrulama: 59/59 test**
- 3c-3 özel: **31/31** (API'ler, sarsıntı döngüsü, red/onay, skor pop, sıra vurgusu, reduce mod, regresyon)
- 3c-2b regresyon: **28/28**

### 3c-2bhotfix — İşlek taş göstergesi
- **Sorun:** İşlek taş uyarısı yalnızca taş **seçildiğinde** görünüyordu. Oyuncu hangi taşın atılırsa +101 ceza getireceğini önceden göremiyordu.
- **Çözüm (`10-rack.js`):** `makeRackTile` artık `is-islek` sınıfını **seçimden bağımsız** ekliyor. Koşullar: oyun bitmemiş, masada per var, taş gerçek okey değil, `E.isIslek()` doğru.
- **CSS (`14-istaka.css`):**
  - Her zaman: sağ üst köşede **küçük kırmızı nokta** (`clamp(3px, 13%, 6px)`, radial gradient + beyaz halka + kırmızı parıltı)
  - Seçilince: kırmızı çerçeve + sol üstte **13px "!" rozeti**
  - Gerçek okey'e gösterge konmaz (zaten atılamaz)
- **Kurallar penceresine** açıklama eklendi.
- **Doğrulama: 55/55 test**
  - Hotfix özel: **27/27** (her zaman görünür, okey'e konmaz, seçilince büyür, regresyon)
  - Ölçek: 3 ekran boyutunda oran %12–16 (kabul edilebilir)
  - 3c-2b regresyon: **28/28**

### 3c-2b — İşle / Per Ekle düğmeleri + kalan animasyonlar

**Yeni düğmeler ve kurallar**
- **İşle** düğmesi (`#processBtn`): elde masaya eklenebilecek **tüm** taşları tek dokunuşta
  yerlerine koyar. Yeni hedefler açılabildiği için tur sonuna kadar tekrarlar.
  Çift alanına eş taşı da işler; okey takasını da otomatik yapar.
- **Per Ekle**: açtıktan sonra **Aç** düğmesi **Per Ekle**'ye dönüşür.
  - **Seri açan** → yeni **seri** ve **grup(per)** indirebilir
  - **Çift açan** → **yalnızca çift** indirebilir (yeni seri **indiremez**)
  - Her durumda elde **en az 1 bitiş taşı** kalır
  - Kurallar `101 Okey Kuralları ve Varyasyonları.txt` ile doğrulandı:
    *"çift açan bir oyuncu sonrasında elinde seri oluşsa dahi yere yeni seri indiremez"*,
    *"çift açan oyuncu yalnızca diğer oyuncuların açtığı serilere taş işleyebilir"*
- **Aç → Per Ekle** dönüşümü `updateActions()` içinde: `me.opened ? 'Per Ekle' : 'Aç'`

**Animasyonlar**
- Taş işleme (ıstaka → per): FLIP + `scale` (40px → 15px), kademeli 22ms
- Çift alanına işleme: 2 taş birlikte
- Per Ekle: yeni perler ıstakadan masaya uçar
- **YZ desteden çekme**: yeni `flyGhost()` API'si — deste → koltuk hayaleti
  (YZ'nin eli DOM'da yok, gerçek taş görünmez)
- YZ taş atma: yelpaze ankrajından çöpe, kademeli
- **Eli bitirme**: son taş çöpe + kalan taşlar masaya, **modal ~400ms sonra** açılır

**`hand-fan` yeniden kullanıldı (G1)**
- `display: none` → `position: absolute; visibility: hidden` (36×46px görünmez ankraj)
- Artık YZ animasyonlarının hedef noktası; yer kaplamaz ama ölçülebilir

**Doğrulama:** 75/75 test geçti
- 3c-2b özel: 28/28 (düğmeler, kurallar, animasyonlar, bitiş zamanlaması)
- 3c-2a regresyon: 30/30
- Uçtan uca: 17/17

### 3c-2a — Açma / çift açma / dizme animasyonları
- **`15-flip.js`** — `playTiles`'a **`scale` desteği**: taş boyutu değişimi de animasyonlanır (ıstaka 40px → masa 15px, pop yok). Merkez tabanlı `translate` (`transform-origin: center` ile tutarlı).
- **`20-round.js`** — `openingHint()` yardımcısı: insan açışında ölçek küçülmeli uçuş, YZ açışında koltuktan soluksuz uçuş. Per açma ve çift açma aynı yolu kullanır.
- **`99-bootstrap.js`** — Seri Diz / Çift Diz butonları 300ms yumuşak yeniden yerleşim.
- **Doğrulama:** 72/72 test geçti (3c-2a 30 + 3c-1 regresyon 25 + uçtan uca 17). Açma sonrası son kare `patch3c1` ile **0 piksel fark**.

### 3c-1 — FLIP animasyon motoru
- **`js/game/15-flip.js`** (213 satır) — FLIP motoru: `captureTiles`, `playTiles`, `animateGhost`, `prefersReducedMotion`
- **`css/19-flip-animasyon.css`** — hayalet katmanı, GPU ipuçları, **global** reduce-motion
- Her taşa `data-tile-id` etiketi (kimlikle eşleştirme)
- **Bağlanan olaylar:** dağıtım (desteden sıralı uçuş), desteden çekme, yandan alma, taş atma (insan = FLIP kayma, YZ = koltuktan hayalet)
- Eski CSS dağıtım animasyonu kapatıldı (çift animasyon önleme)
- **Doğrulama:** 25/25 test geçti — reduce modda 0 animasyon (masaüstü dahil), normal modda tüm geçişler korunuyor, oyun bütünlüğü sağlam

### 3b-ref2 — Dosya bölünmesi, temiz sürüm
- 3 büyük dosya → `css/` (18) + `js/engine/` (9) + `js/game/` (11)
- Eski dosyalar yok; `patch3bref1` yedek olarak korundu
- 81 ölü CSS kuralı temizlendi

### 3b-ref1 — Dosya bölünmesi, yedekli
- Aynı bölünme + eski `style.css`/`engine.js`/`game.js` yedek olarak içinde

### 3bhotfix
- **K3:** Sahte okey artık göstergenin bir fazlası (serbest joker değil)
- **G5:** Boş beyaz okey gösterge taşı kaldırıldı
- **G6:** Per taşı en-boy oranı 1:1.41 (kare görünüm düzeltildi)
- **G7:** Sütun ayırıcı altın çizgiler

### 3b — Masa slotları
- Seri alanı: 2 sütun × 13 satır × 13 yuva (sayı hizası)
- Çift alanı: 3 sütun × 13 satır × 2 yuva
- Deste/gösterge alanlar arasında, ıstakaya yakın
- Küçültme / sıkıştırma / kaydırma yok

### 3ahotfix
- Bitişik küme = per iddiası modeli (geçersiz küme dağıtılmaz, puan dışı kalır)
- Fiziksel 1 slotluk boşluk (taş daraltma yok)
- Okey taşı tamamen beyaz (yazısız)
- Deste üst üste yığın görünümü (7 katman)

### 3a — Masa geometrisi
- Dört ayrı atılan destesi (oyuncunun sağı = köşe çöpü)
- Gerçek ıstaka: 2 × 16 yuva
- Yalnızca bir önceki oyuncunun çöpünden taş alınabilir
- Rakip taş **sayıları** kaldırıldı

### 2b — Çift ve bitişler
- Çift açma (≥5 çift), çift alanı, kısıtlar
- Bitiş türleri ve katlamalı puan tablosu
- İşlek taş cezası, okey kaptırma cezası
- 5 elli maç + yazboz

### 2a — 101 ve işleme
- 101 açma barajı, masa perleri, taş işleme, okey takası
- Çift/Seri dizme algoritması (en yüksek puan hedefli)

### 2 — Temel kurallar
- Gösterge/okey, per-grup doğrulama, sıra, çekme-atma, bitirme, puanlama

### 1 — Temel
- 106 taşlık deste, karıştırma, dağıtım, masa yerleşimi
