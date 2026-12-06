# YAPILACAKLAR

Bu dosya projenin **tek açık iş listesidir**. Bir madde kapandığında buradan
"Kapalı Maddeler" bölümüne taşınır. Her aşama sonunda güncellenir.

**Son güncelleme:** 4dhotfix2 / **v0.4.5** yayınlandı (AdGuard `.menu-btn` çakışması + favicon)
**Güncel sürüm:** `patch4dhotfix2/index.html` — **v0.4.5** (SemVer; bkz. `docs/SURUMLEME.md`)

---

## 1. Nerede kaldık?

| Aşama | Durum |
| --- | --- |
| 1 — Temel masa, deste, dağıtım | ✅ Bitti |
| 2 — Oyun kuralları (2a + 2b) | ✅ Bitti |
| 3 — Görsel yenileme | ✅ Bitti (3c-5 dahil) |
| ├ 3a — Masa geometrisi, ıstaka, dört çöp | ✅ Bitti |
| ├ 3ahotfix — Boşluk/küme modeli, beyaz okey, deste yığını | ✅ Bitti |
| ├ 3b — Masa slotları (seri + çift alanı) | ✅ Bitti |
| ├ 3bhotfix — Sahte okey, okey taşı, en-boy oranı, sütun çizgileri | ✅ Bitti |
| ├ 3b-ref1 — Dosya bölünmesi (yedekli) | ✅ Bitti |
| ├ 3b-ref2 — Temiz bölünmüş sürüm | ✅ Bitti |
| ├ **3c-1 — FLIP animasyon motoru** | ✅ **Bitti** |
| ├ **3c-2a — Açma / çift açma / dizme animasyonları** | ✅ **Bitti** |
| ├ **3c-2b — İşle/Per Ekle düğmeleri + işleme/takas/bitiş animasyonları** | ✅ **Bitti** |
| ├ **3c-2bhotfix — İşlek taş göstergesi (her zaman görünür)** | ✅ **Bitti** |
| ├ **3c-3 — Geri bildirim + mikro etkileşim** | ✅ **Bitti** |
| ├ **3c3hotfix — Seri Diz = set + run (görünen = açılan)** | ✅ **Bitti** |
| ├ **3c3hotfix2 — Hatalı işleme geri alma + yandan taşın 3 yolu** | ✅ **Bitti** |
| ├ **3c-4 — Görsel cila** | ✅ **Bitti** |
| ├ **3c4hotfix — Yandan-alış kuralı + tek seferlik dizilim + İşle anlık el + deste sonu** | ✅ **Bitti** |
| ├ **3c4hotfix2 — Istaka 17 sütun, taşma fallback'i geri alındı** | ✅ **Bitti** |
| ├ **3c4hotfix3 — Çöp dizilimi yine sol üstten (perlerden sonra)** | ✅ **Bitti** |
| └ **3c-5 — Erişilebilirlik + performans + regresyon** | ✅ **Bitti** |
| 4 — Arayüz/menüler + sürükle-bırak | 🔄 Devam ediyor |
| ├ **4a — Kod incelemesi + kalıcı test altyapısı + hata yakalama** | ✅ **Bitti** |
| ├ **4b — Menü + uygulama kabuğu + onaylar + maç özeti** | ✅ **Bitti** |
| ├ **4c — Ayarlar + kalıcı depolama** | ✅ **Bitti** |
| ├ **4d — Sürükle-bırak çekirdeği** | ✅ **Bitti** |
| ├ **4dhotfix — `dvh` menü sıkışması** | ✅ **Bitti** |
| ├ **4dhotfix2 — AdGuard `.menu-btn` + favicon (v0.4.5)** | ✅ **Bitti** |
| ├ 4e — S1 + G9 + sürükleyerek bitiş + düğme emekliliği | ⏳ **Sıradaki** |
| ├ 4c — Ayarlar + depolama (`storage.js`) | ⏳ |
| ├ 4d — Sürükle-bırak çekirdeği | ⏳ |
| ├ 4e — S1 (dizilimden açma) + G9 + bitiş + düğme emekliliği | ⏳ |
| ├ 4f — Cila + erişilebilirlik (klavye/odak/onboarding/portre) | ⏳ |
| └ 4g — Oturum kaydı / "Devam Et" | ⏳ |
| 5 — Kalan detaylar (bu dosyadaki maddeler) | ⏳ Bekliyor |

---

## 2. Açık maddeler

### 2.1 Etkileşim / keşfedilebilirlik

| # | Madde | Ayrıntı | Aciliyet |
| --- | --- | --- | --- |
| **G4** | İşleme ipucu rozeti | Yanan perin yanında "işle" ipucu veya daha belirgin dokunma vurgusu. **(K1 çözüldüğü için aciliyeti düştü — İşle düğmesi var)** | Düşük |

> ~~**K1**~~ → **✅ 3c-2b'de çözüldü:** "İşle" düğmesi eklendi; elde işlenebilir taş varsa yanıp söner, tek dokunuşta hepsini yerleştirir. Ayrıca "Aç" düğmesi açıldıktan sonra "Per Ekle"ye dönüşür.
> G4 (ipucu rozeti) artık gereksiz — düğme keşfedilebilirliği sağlıyor, 5. adımda isteğe bağlı.

| **G9** | **Canlı puan göstergesi** | `status` yanında “87 / 101” rozeti (4e). Konum değişebilir. | 4e |

### 2.2 Görsel detaylar

| # | Madde | Ayrıntı | Durum |
| --- | --- | --- | --- |
| **G1** | ~~Rakip taş yelpazesi~~ → **yeniden kullanıldı** | ✅ **3c-2b'de çözüldü:** `display: none` yerine `position: absolute; visibility: hidden` (36×46px **görünmez ankraj**). Ekranda görünmüyor ama YZ animasyonlarının hedef noktası olarak kullanılıyor. Kod kalıntısı değil, işlevsel. | ✅ **Kapandı** |
| **G2** | Sahte okey görsel ayrımı | Sahte okey `tile-joker` sınıfı + **★** simgesi (mor) ile gösteriliyor. K3 sonrası gerçek okeyin renk/sayısını taşıyor. | 🟡 **Kısmen yapıldı** — ★ ayrımı var. Yeterli mi? |
| **G3** | Köşe çöplerinin masa kenarına mesafesi | 4 çöp köşelere yerleştirildi (`top/right/left/bottom`, `gap:2px`, `padding:2px`). | 🟢 **Yapıldı** — ince ayar istenirse açılır |

### 2.3 Platform

| # | Madde | Ayrıntı |
| --- | --- | --- |
| **P1** | Portre (dikey) mod desteğinin kaldırılması | Oyun **yalnızca yatay** hedefleniyor. Şu an portre modda masa yatayda kırpılıyor. Yapılacak: ya portre tamamen kaldırılacak ya da "telefonu yatay çevir" ekranı gösterilecek. |

### 2.4 Kural / mantık eksikleri

| # | Madde | Ayrıntı | Planlanan aşama |
| --- | --- | --- | --- |
| **S1** | Puanlama ıstaka düzeninden okunmuyor | `readRackClusters()` → açma/bitiş akışına bağlanacak. | 4e |
| **S2** | İşleme limitleri yok | "Tek uca en fazla 2 / iki uca en fazla 3 taş" kuralı uygulanmıyor. | 5 |
| **S3** | YZ yandan taş almıyor | Yapay zekâ yalnızca desteden çekiyor; atılan taşı almıyor. | 5 |
| **S4** | Varyantlar kapalı | Katlamalı 101, devam atma (çift okey), 12-13-1 geçerli, kafa atma. | 5 |
| **S5** | ~~Yandan alıp geri bırakma cezası~~ | **3c4hotfix ile kapsam dışı:** geri bırakma cezasız ve serbest; **kullanmama +101 cezası kaldırıldı**, yerine “kullanmadan atamazsın” engeli geldi. Ayar seçeneği gereksiz. | — |

### 2.5 Diğer

| # | Madde | Ayrıntı |
| --- | --- | --- |
| **D1** | Ses efektleri | Taş çekme/atma/açma/bitirme sesleri. Audio dosyası da o zaman eklenecek. |
| **D3** | Sürükle-bırak kontrolleri | Istakada taş taşıma + Geri Bırak kopyasını sürükleme. Mobilde taşı gerekli yere sürükle, PC'de sürükleme ağırlıklı; `Bitir`/`Taş At` düğmeleri kalkacak, son taş sürüklenip atılınca bitiş olacak. (Planlanan aşama: 4d/4e) |
| **D2** | Kullanıcının bildireceği kural eksikleri | Kullanıcı "oynarken birkaç kural eksikliğine denk geldim" dedi, **maddeler henüz yazılmadı**. Yazıldığında buraya eklenecek. |

---

## 3. Aşama 3c planı (animasyon + görsel cila)

3c **5 faza** bölündü. Fazlar sırayla yapılır, her faz kendi klasöründe.

### 3c-1 — FLIP animasyon motoru ✅ BİTTİ

| Bileşen | Durum |
| --- | --- |
| `js/game/15-flip.js` (213 satır) — `captureTiles` / `playTiles` / `animateGhost` | ✅ |
| `css/19-flip-animasyon.css` — hayalet katmanı, GPU ipuçları, **global** reduce-motion | ✅ |
| `data-tile-id` etiketleme (22/22 taş) | ✅ |
| **Dağıtım** — desteden ıstakaya sıralı uçuş (stagger 36ms) | ✅ |
| **Çekme** — desteden / yandan alınan çöp → ıstaka | ✅ |
| **Atma** — insan: FLIP kayma · YZ: koltuktan çöpe hayalet | ✅ |
| Eski CSS dağıtım animasyonu kapatıldı (çift animasyon önleme) | ✅ |
| `prefers-reduced-motion` — JS + global CSS (masaüstünde de etkili) | ✅ |

**Doğrulama:** 25/25 test geçti — reduce modda 0 animasyon, normal modda tüm
geçişler korunuyor, oyun bütünlüğü sağlam.

### 3c-2a — Açma / çift açma / dizme animasyonları ✅ BİTTİ

> Tek yönlü geçişler: taş kimliği korunur, iş mantığına dokunulmaz.

| Bileşen | Durum |
| --- | --- |
| `playTiles`'a **`scale` desteği** — boyut değişimi animasyonlanır (40px → 15px, pop yok) | ✅ |
| Merkez tabanlı `translate` (transform-origin: center ile tutarlı) | ✅ |
| **Per açma** — ıstaka → masa slotu, kademeli (26ms), ölçek küçülür | ✅ |
| **Çift açma** — ıstaka → çift alanı, aynı desen | ✅ |
| **El dizme** (Seri Diz / Çift Diz) — 300ms yumuşak yeniden yerleşme | ✅ |
| YZ açışı — koltuktan soluksuz uçuş | ✅ |

**Değişen dosyalar (3):** `15-flip.js`, `20-round.js`, `99-bootstrap.js`

**Doğrulama:**
- 3c-2a testleri: **30/30**
- 3c-1 regresyon (reduce-motion + geçişler): **25/25**
- Uçtan uca (dağıtım/çekme/atma/YZ turu): **17/17**
- Açma sonrası son kare `patch3c1` ile **0 piksel fark** (görsel artık yok)

### 3c-2b — İşle / Per Ekle düğmeleri + kalan animasyonlar ✅ BİTTİ

> Çift yönlü/toplu hareketler + **ilk gerçek davranış değişikliği** (bitiş modalı gecikmesi).

**Yeni düğmeler**

| Düğme | Davranış |
| --- | --- |
| **İşle** (`#processBtn`) | Elde masaya eklenebilecek **tüm** taşları tek dokunuşta yerleştirir. Yeni hedefler açılabildiği için tur sonuna kadar tekrarlar. Çift alanına eş taşı da işler, okey takasını otomatik yapar. Elde işlenebilir taş varsa yanıp söner. |
| **Per Ekle** (`#openBtn`, açıldıktan sonra) | **Seri açan** → yeni **seri** + **grup** indirebilir. **Çift açan** → **yalnızca çift** indirebilir (yeni seri **indiremez**). Her durumda elde **en az 1 bitiş taşı** kalır. |

**Kural doğrulaması** (`101 Okey Kuralları ve Varyasyonları.txt`):
> *"Bir oyuncu aynı elde hem çift hem de seri veya grup açamaz; **çift açan bir oyuncu sonrasında elinde seri oluşsa dahi yere yeni seri indiremez**"*
> *"Çift açan oyuncu **yalnızca diğer oyuncuların açtığı serilere taş işleyebilir**"*
> *"seri açmış oyuncular da dahil herkes kendi elindeki çiftleri o oyuncunun çift alanına işleyebilir; ancak **çift açan yoksa kimse çift işleyemez**"*

**Animasyonlar**

| Hamle | Nasıl |
| --- | --- |
| Taş işleme (insan) | ıstaka → per, `scale` küçülür, kademeli 22ms |
| Çift alanına işleme | 2 taş birlikte, 20ms stagger |
| Per Ekle | ıstaka → masa, 24ms stagger |
| **YZ desteden çekme** | Yeni `flyGhost()` API — deste → koltuk hayaleti |
| YZ taş atma | Yelpaze ankrajı → çöp, 24ms stagger |
| **Eli bitirme** | Masaya dağılır; **modal ~400ms sonra** açılır |

**`hand-fan` yeniden kullanıldı:** `display: none` → `position: absolute; visibility: hidden`
(36×46px görünmez ankraj). YZ animasyonlarının hedef noktası; yer kaplamıyor ama ölçülebiliyor.

**Değişen dosyalar (8):** `index.html`, `css/15-butonlar.css`, `css/17-...css`,
`00-core.js`, `10-rack.js`, `15-flip.js`, `30-ai.js`, `40-human.js`, `50-finish.js`,
`80-status-ui.js`, `99-bootstrap.js`

**Doğrulama: 75/75 test**
- 3c-2b özel: **28/28** — düğmeler, kural kısıtları, animasyonlar, bitiş zamanlaması
- 3c-2a regresyon: **30/30**
- Uçtan uca: **17/17**

### 3c-2bhotfix — İşlek taş göstergesi ✅ BİTTİ

> **Sorun:** İşlek taş uyarısı yalnızca taş **seçildiğinde** görünüyordu. Oyuncu hangi
> taşın atılırsa +101 ceza getireceğini **önceden göremiyordu**.

| Bileşen | Durum |
| --- | --- |
| `makeRackTile` — `is-islek` artık **seçimden bağımsız** ekleniyor | ✅ |
| Koşullar: oyun bitmemiş · masada per var · gerçek okey değil · `E.isIslek()` doğru | ✅ |
| **Her zaman:** sağ üst köşede küçük **kırmızı nokta** (`clamp(3px, 13%, 6px)`) | ✅ |
| **Seçilince:** kırmızı çerçeve + sol üstte **13px "!" rozeti** | ✅ |
| Gerçek okey'e gösterge konmaz (zaten atılamaz) | ✅ |
| Kurallar penceresinde açıklama | ✅ |

**Değişen dosyalar (3):** `js/game/10-rack.js`, `css/14-istaka.css`, `index.html`

**Doğrulama: 55/55 test**
- Hotfix özel: **27/27** — görünürlük, okey istisnası, seçim büyümesi, oyun akışı regresyonu
- Ölçek kontrolü: 3 ekran boyutunda nokta/tas oranı **%12–16**
- 3c-2b regresyon: **28/28**

### 3c3hotfix — Seri Diz = set + run ✅ BİTTİ

> **Sorun:** Aynı elde iki farklı "doğru". Seri Diz sadece serileri arıyordu, Aç seri+set
> birlikte değerlendiriyordu. Oyuncu 2 per görüp Aç'a basınca 4 başka per iniyordu.

| Bileşen | Durum |
| --- | --- |
| `arrangeHand()` — `['run']` → `['set', 'run']` (Aç ile birebir aynı) | ✅ |
| Çift Diz değişmedi (`['pair']` kalıyor) | ✅ |
| `readRackClusters()` artık doğru okuyor (zaten hazırdı, bağlı değildi) | ✅ |
| `requireLeftover` **bilinçli olarak eklenmedi** — tüm taşlar per ise dizme hepsini gösterir; bitiş taşını oyuncu sürükle-bırak ile ayıracak | ✅ |

**Önce / Sonra (kullanıcının eliyle):**

| | Önce | Sonra |
| --- | --- | --- |
| Seri Diz | 2 per (sadece run) | **4 per** (2 set + 2 run) |
| Aç | 4 per · 117 puan | 4 per · 117 puan |
| Tutarlılık | ❌ | ✅ |

**Değişen dosya (1):** `js/engine/40-plan.js`

**Doğrulama: 70/70 test**
- 3c3hotfix özel: **11/11**
- 3c-3 regresyon: **31/31**
- 3c-2b regresyon: **28/28**

### 3c3hotfix2 — Hatalı işleme geri alma + yandan taşın 3 yolu ✅ BİTTİ

> **Sorun 1 (softlock):** Elini açmış oyuncu `İşle` ile tüm taşları perlere işleyince el **0**'a
> iniyordu; atacak taş kalmadığı için oyun kilitleniyordu.
>
> **Sorun 2 (aşırı kısıtlama):** Yandan taş almak için "bu taşla 101 açabilir misin" ön kontrolü
> vardı; açamıyorsan taş hiç alınamıyordu. Gerçekte **kısıtlama yoktur, ceza vardır**.

| Bileşen | Dosya | Durum |
| --- | --- | --- |
| `takeSnapshot()` — işleme öncesi `hand` + `melds` + `pairAreaOwner` | `40-human.js` | ✅ |
| `humanUndo()` — el 0 ise taşlar döner, **+101 ceza**, sıra değişmez | `40-human.js` | ✅ |
| `syncTakenUsage()` — yandan alınan taş elden çıktıysa `used = true` | `40-human.js` | ✅ |
| `humanDiscard()` — `used` değilse **+101 ceza** | `40-human.js` | ✅ |
| `humanReturnTaken()` — çöpe döner, desteden 1 çekilir, sonra atış (**ceza yok**) | `40-human.js` | ✅ |
| `renderReturnTaken()` — buton sol çöpün üstünde, **taşın kopyası** içinde | `80-status-ui.js` | ✅ |
| `updateActions()` — el 0 ise `Taş At` → **Geri Al** (kırmızı, nabızlı) | `80-status-ui.js` | ✅ |
| `.return-taken` + `.btn.is-undo` stilleri | `20-geri-bildirim.css` | ✅ |

**Kaldırılan kısıtlar**
- `humanDraw`: yandan alma `findOpening` ön kontrolü **silindi**
- `onMeldClick` / `updateMeldTargets` / `humanProcessAll`: "elde en az 2–4 taş kalsın" kontrolleri **silindi**
- `discardable`: `!state.mustOpen` şartı **kaldırıldı** (atış engellenmiyor, cezalandırılıyor)

**Bilinçli olarak değiştirilmeyenler**
- İşlek taşla bitirmek **ceza değil** (bitiş istisnası — kullanıcı onayı)
- Son taşı **pere işlemek bitiş değildir** → o da Geri Al'a düşer
- `findFinishPlan`: bitiş yalnızca **yana atarak**; `Bitir` elde 1 taş varken etkin
- Geri bırakma cezası **şimdilik yok** → ayar seçeneği olarak 2.4'e eklendi (S5)

**Değişen dosyalar (8):** `index.html`, `00-core.js`, `20-round.js`, `40-human.js`,
`60-tiles-ui.js`, `80-status-ui.js`, `99-bootstrap.js`, `20-geri-bildirim.css`

**Doğrulama: 107/107 test**
- 3c3hotfix2 özel: **37/37** (Geri Al döngüsü, 3 yol, mini taş, bitiş, bütünlük)
- 3c3hotfix regresyon: **11/11** · 3c-3: **31/31** · 3c-2b: **28/28**
- Yerleşim **8/8 ekran** temiz (taşma 0, 416 yuva, 32 ıstaka yuvası)
- Geri Bırak butonu **65 per satırının hiçbiriyle çakışmıyor**, çöp yığınıyla çakışma yok

### 3c-3 — Geri bildirim + mikro etkileşim ✅ BİTTİ

| Bileşen | Durum |
| --- | --- |
| Hatalı hamlede sarsıntı — `N.shake()` / `N.fail()` (340ms, `fb-shake`) | ✅ |
| Geçersiz hedefte kırmızı parlama — `N.rejectFlash()` (420ms, `fb-reject`) | ✅ |
| Başarılı işlemede altın onay parlaması — `N.acceptFlash()` (460ms, `fb-accept`) | ✅ |
| Seçili taşta kalkma + büyüme — `translateY(-8px) scale(1.05)` | ✅ |
| Buton basma geri bildirimi — `:active { scale(0.95) }` | ✅ |
| Skor sayacı pop + yön rengi (yeşil artış / kırmızı azalış) | ✅ |
| "Sıra sende" nabzı + sıra yeni geçtiğinde tek seferlik halka | ✅ |
| `prefers-reduced-motion` — JS kontrolü + CSS `animation: none` | ✅ |
| 9 hata noktası `N.fail()`'e geçirildi (toast + sarsıntı) | ✅ |

**Değişen/eklenen dosyalar (7):** yeni `css/20-geri-bildirim.css`, `90-ui-misc.js` (5 yeni fonksiyon),
`40-human.js`, `50-finish.js`, `80-status-ui.js`, `00-core.js` (`M.lastScore`, `M.lastTurn`), `99-bootstrap.js` (debug kancası)

**Doğrulama: 59/59 test**
- 3c-3 özel: **31/31** — API'ler, sarsıntı döngüsü, red/onay, skor pop, sıra vurgusu, reduce mod, oyun akışı
- 3c-2b regresyon: **28/28**

### 3c-4 — Görsel cila ✅ BİTTİ (patch3c4)

> Yeni klasör: `patch3c4/` (`patch3c3hotfix2` kopyası) + yeni `css/21-cila.css`.
> Kural motoruna **dokunulmadı**; değişiklik görsel katman + modal kapanış zamanlaması.

| # | Madde | Nasıl | Durum |
| --- | --- | --- | --- |
| 1.1 | Koltuk takım rengi | `index.html` 4 koltuğa `data-team` (0=Sen+Kerem, 1=Elif+Zeynep); `21-cila.css` takım değişkenleri, plaka çerçevesi + avatar halkası | ✅ |
| 1.2 | Taş gölgeleri / sahne ışığı | `03-taslar.css` `.tile` → **6 katman** (üst ışık, temas, yakın, ortam, iç ışık, alt iç gölge) | ✅ |
| 1.3 | Per slotunda "oturmuş" gölge | `21-cila.css` `.meld-slot` → 3 katman iç gölge (boş yuva çukur okunur) | ✅ |
| 1.4 | Istaka ahşap dokusu | `21-cila.css` `.rack`/`.rack-head` → **5 gradient** (damar + üst ışık) | ✅ |
| 1.5 | Masa çuha dokusu | `21-cila.css` `.table-surface` → **5 gradient** (dokuma + vinyet) | ✅ |
| 1.6 | Modal kapanış animasyonu | `90-ui-misc.js` `closeModal(modal, immediate)` + 180 ms solma/kayma; reduce-motion ve yeni el başlangıcında **anında** | ✅ |
| 1.7 | `hand-fan` görsel kalıntısı | 12/15/16 CSS'ten `.fan-tile` görselleri **silindi**; `fanTop/fanLeft/fanRight` **36×46 görünmez ankraj olarak kaldı**; `renderFans` çocuk üretmiyor | ✅ |

**Değişen dosyalar (9):** yeni `css/21-cila.css` + `index.html`, `css/03-taslar.css`,
`css/12-rakip-el-yelpazesi-...css`, `css/15-butonlar.css`, `css/16-kirilim-yatay-telefon.css`,
`js/game/20-round.js`, `js/game/60-tiles-ui.js`, `js/game/90-ui-misc.js`.

**Doğrulama:** 3c-4 özel **8/8** (modal) + **8/8** (yerleşim/ankraj) ·
regresyon: **37/37, 31/31, 28/28, 11/11** · çakışma **0/65** · API **37**, `OkeyGame` **101**.

### 3c4hotfix — Yandan-alış kuralı + dizilim + İşle + deste sonu ✅ BİTTİ (patch3c4hotfix)

> Yeni klasör: `patch3c4hotfix/` (`patch3c4` kopyası). Yalnızca **6 JS dosyası** değişti;
> motor ve görsel katman korunur.

| # | Kural / davranış | Nasıl | Durum |
| --- | --- | --- | --- |
| H1 | Geri Bırak **otomatik çekmez** | Taş çöpe döner, faz `draw`; aynı taş **sınırsız** tekrar alınabilir | ✅ |
| H2 | Yandan alınan taş **kullanılmadan atılamaz** | Açma/çift açma/Per Ekle/İşle ile pere girmeli; aksi hâlde atış ve bitiş engelli + uyarı | ✅ |
| H3 | Kullanmama **+101 cezası kaldırıldı** | Yerine engel + “Geri Bırak” yönlendirmesi | ✅ |
| H4 | Dizilim **tek seferlik** | Diz düğmesi bir kez hizalar (`rackLayout='manual'`); çekimler düzeni bozmaz | ✅ |
| H5 | Yeni hizalama | Perler **üst satır sol**, çöpler **alt satır sağ**; üst-satıra sığdırma algoritması korunur | ✅ |
| H6 | Çekilen taş | Çöp bloğunun sağındaki boş yuvaya girer; 32 yuva dolarsa bir kez sığdırılır | ✅ |
| H7 | İşle **anlık el** | Yalnızca butona basıldığı anda elde olan taşlar işlenir; takasla gelen okey elde kalır | ✅ |
| H8 | Deste son taşı | Son taşı çeken oyuncu atınca el biter; sıra geçmez; `dry` puanlama | ✅ |

**Değişen dosyalar (6):** `00-core.js`, `10-rack.js`, `20-round.js`, `40-human.js`,
`80-status-ui.js`, `99-bootstrap.js`.

**Doğrulama:** 3c4hotfix özel **35/35** · `t2h` **43/43** (3 beklenti güncellendi) ·
`t3c3_r` **31/31** · `reg2_r` **28/28** · `th3c3_r` **11/11** · yerleşim **8/8** ·
API **37** / `OkeyGame` **101**.

### 3c4hotfix2 — Istaka 17 sütun ✅ BİTTİ (patch3c4hotfix2)

> `patch3c4hotfix2/` (`patch3c4hotfix` kopyası). **4 dosya** değişti.

| # | Değişiklik | Sonuç |
| --- | --- | --- |
| H9 | Istaka **17 sütun** (2×17 = **34 yuva**) | `RACK_COLS=17`, CSS grid `repeat(17)`, `readRackClusters` sütun eşiği 17 |
| H10 | 32-yuva taşma fallback'i **geri alındı** | Boş yuva yoksa yeniden dizmez; manuel düzen korunur |

**Değişen dosyalar (4):** `00-core.js`, `10-rack.js`, `engine/40-plan.js`, `css/14-istaka.css`.
**Doğrulama:** 3c4hotfix **35/35**; yerleşim **8/8** (istaka=**34**, taşma 0); `t2h` **43/43**;
regresyon **31/31 · 28/28 · 11/11**; API 37 / OkeyGame 101.

### 3c4hotfix3 — Çöp dizilimi sol üstten ✅ BİTTİ (patch3c4hotfix3)

> `patch3c4hotfix3/` (`patch3c4hotfix2` kopyası). **1 dosya** değişti.

| # | Değişiklik | Sonuç |
| --- | --- | --- |
| H11 | Çöpler yine **perlerden sonra sol üstten** devam eder | Sağ-alt hizalama geri alındı; 17 sütun/34 yuva korunur |

**Değişen dosya:** `js/game/10-rack.js`. **Doğrulama:** 3c4hotfix özel **35/35**, yerleşim **8/8** (34 yuva), `t2h` **43/43**, regresyon **31/31 · 28/28 · 11/11**.

### 3c-5 — Erişilebilirlik + performans + regresyon ✅ BİTTİ (patch3c5)

> `patch3c5/` = `patch3c4hotfix3` kopyası. **Kod değişikliği yok** — bu faz doğrulama fazı.

| # | Ölçüm | Yöntem | Sonuç |
| --- | --- | --- | --- |
| 2.1 | **60 FPS** | Dağıtım sırasında `requestAnimationFrame` kare süresi | Ortalama **16,67 ms**, p95 **16,70 ms** (< 16,7) |
| 2.2 | Uzun zincir | `startRound` + 3 YZ turu; sonlu `getAnimations()` | Bitişte çalışan sonlu animasyon **0** |
| 2.3 | CPU throttle 4× | `Emulation.setCPUThrottlingRate {rate:4}` | Kilitlenme yok, animasyonlar tamamlandı |
| 2.4 | Tam regresyon | Yeniden yazılan paket (aşağıda) | **19/19** + **13/13** |
| 2.5 | `prefers-reduced-motion` | `emulate_media(reduce)` | Sonlu animasyon **0**, modal **anında** kapandı |

**Test paketi (yeniden yazıldı — `/tmp` reboot'ta silinmişti):**
- `t3c5_perf.py` → **13/13**: FPS, uzun zincir, throttle, reduce-motion
- `t3c5_reg.py` → **19/19**: yükleme/API, 8 ekran, Seri Diz=Aç, çift açma, İşle→0→Geri Al,
  okey takası, yandan-alış 3 kural, deste sonu, bitiş modalı, modal kapanışı

**Statik:** CSS 21 dosya **0 hata**; JS esprima **3 bilinen false-positive** (optional chaining).
**Bütünlük:** 43 dosya / 8196 satır; `patch3c4hotfix3` ile **diff 0**.

**Kalan gerçek doğrulamalar:** gerçek mobil cihaz, portre ölçümü, 5 elli maç uçtan uca,
6 bitiş türünün tamamı (bkz. HANDOFF §8.6).

| Madde | Not |
| --- | --- |
| 60 FPS ölçümü (kare süresi) | Hiç yapılmadı |
| Uzun animasyon zinciri testi | Dağıtım + YZ turu üst üste |
| Düşük donanım simülasyonu | CPU throttle |
| Tüm akış testlerinin tamamı | — |

> `prefers-reduced-motion` global kapsamı **3c-1'de tamamlandı** (artık bu fazda değil).

---

## 3b. Aşama 4 planı ve ilerleme

| Faz | Kapsam | Durum |
| --- | --- | --- |
| 4a | Kod incelemesi + kalıcı testler + hata yakalama | ✅ |
| 4b | Menü + kabuk + maç özeti + onaylar | ✅ |
| 4c | Ayarlar + `storage.js` (oyuncu adı, hız, kontrast, ses) | ✅ |
| 4d | Sürükle-bırak çekirdeği (+ tıkla-seç alternatifi) | ✅ |
| 4dhotfix | `dvh` → `vh` (menü/modal yükseklik) | ✅ |
| 4dhotfix2 | AdGuard sınıf çakışması + favicon (v0.4.5) | ✅ |
| 4e | S1 dizilimden açma + G9 + sürükleyerek bitiş + düğme emekliliği | ⏳ sıradaki |
| 4f | Klavye/odak/aria + onboarding + portre uyarısı | ⏳ |
| 4g | Oturum kaydı / “Devam Et” | ⏳ |

### 4a — Kod incelemesi + test altyapısı ✅ BİTTİ (patch4a)

> `patch4a/` (`patch3c5` kopyası). Davranış değişmedi; 5 JS dosyası.

| İş | Sonuç |
| --- | --- |
| Ölü kod temizliği | `state.mustOpen` (+7 atama), `FAN_TILES`, `playerKey` kaldırıldı |
| API | `OkeyGame` **101 → 99**; `OkeyEngine` **37** sabit |
| Global hata yakalama | `window.error` + `unhandledrejection` → toast + konsol (1,5 sn throttle) |
| Kalıcı testler | `tests/` (run.sh, core, layout, perf) — `PATCH=` ile sürüm seçimi |
| A11y envanteri | `KOD-INCELEME.md`: modal odak boşluğu, klavye gezinme, kontrast |

**Doğrulama:** core **19/19**, layout **8/8**, perf **13/13**; CSS 0 hata;
JS 3 bilinen esprima false-positive. Ayrıntı: `KOD-INCELEME.md`.

### 4b — Menü + uygulama kabuğu ✅ BİTTİ (patch4b)

> `patch4b/` (`patch4a` kopyası). Yeni `js/game/05-menu.js` + `css/22-menu.css`.

| Bileşen | Davranış |
| --- | --- |
| **Ana menü** | Yeni Oyun · Devam Et (oturum içi) · Ayarlar (4c'ye kadar pasif) · Kurallar · Nasıl Oynanır |
| **Duraklat** | Üst bardaki ☰: Devam / Yeniden Dağıt (onaylı) / Ana Menü (onaylı) / Kurallar |
| **Onaylar** | `window.confirm` kaldırıldı → özel onay penceresi; Esc = vazgeç |
| **Maç özeti** | 5. el sonunda ayrı ekran: el el bitiş türü + puanlar + toplam; Yeni Maç / Ana Menü |
| **Debug** | `?debug=1` yine otomatik başlar (testler bozulmadı) |
| **Pause** | `state.paused` + `clearTimers`; devam ederken YZ turu güvenle sürer |

**Değişen/eklenen dosyalar (8):** `index.html`, `00-core.js`, `20-round.js`, `30-ai.js`,
`50-finish.js`, `99-bootstrap.js`, yeni `05-menu.js`, yeni `22-menu.css`.

**Doğrulama:** menü **26/26**; core **19/19**; layout **8/8**; perf **13/13**;
CSS 22 dosya 0 hata.

### 4c — Ayarlar + kalıcı depolama ✅ BİTTİ (patch4c)

> `patch4c/` (`patch4b` kopyası). Yeni `06-storage.js`, `16-settings.js`, `23-ayarlar.css`.

| Ayar | Seçenek / etki |
| --- | --- |
| **Oyuncu adı** | İsim plakası + skor listeleri; yenilemede korunur |
| **Animasyon hızı** | Normal / Hızlı (×0,6) / Kapalı (DUR=0) |
| **Hareket** | Sistem / Azalt (`prefers-reduced-motion` + CSS) |
| **Taş boyutu** | Normal / Büyük (8 ekranda taşma yok) |
| **Yüksek kontrast** | Taş/slot/plaka/buton kontrastı |
| **Ses** | Anahtar saklanır (5. aşamada bağlanacak) |
| **Sıfırla** | Varsayılanlara döner, depo temizlenir |

**Depolama:** `localStorage` anahtarı `okey.settings.v1`; sürüm + şema doğrulama;
`file://` engellenirse **bellek içi** yedek + ekranda “Depolama kapalı” notu.

**Değişen/eklenen (4):** `index.html`, `15-flip.js`, `90-ui-misc.js`,
yeni `06-storage.js`, `16-settings.js`, `23-ayarlar.css`.

**Doğrulama:** ayarlar **24/24**; core 19/19; layout 8/8; menu 26/26; perf 13/13;
CSS 23 dosya 0 hata.

### 4d — Sürükle-bırak çekirdeği ✅ BİTTİ (patch4d)

> `patch4d/` (`patch4c` kopyası). Yeni `45-drag.js` + `24-drag.css`.

| Hareket | Davranış |
| --- | --- |
| Istaka içi | Yuva takası (`rackSlots`), FLIP ile 200 ms |
| Istaka → per | Geçerliyse `onMeldClick` (okey takası/snapshot aynen) |
| Istaka → çift alanı | `onMeldClick(-1)` |
| Istaka → kendi çöpü | `humanDiscard` (kullanma zorunluluğu + işlek kuralları) |
| Geri Bırak kopyası → çöp | `humanReturnTaken` |
| İptal | Esc / boşluğa bırakma → hayalet geri uçar, durum değişmez |
| **Tıkla-seç alternatifi** | Korunur (taş seç → düğme/hedef) |

**Teknik:** Pointer Events, 6 px eşik, `elementFromPoint`, geçerli hedef vurgusu,
sürükleme sonrası tıklama bastırma. Dokunma sentetik pointer ile test edildi.

**Değişen/eklenen (4):** `index.html`, `40-human.js` (çift alanı seçici düzeltmesi),
yeni `45-drag.js`, `24-drag.css`.

**Doğrulama:** drag **13/13**; core 19/19; layout 8/8; menu 26/26; settings 24/24; perf 13/13.

### 4dhotfix — Menü `dvh` sıkışması ✅ BİTTİ (patch4dhotfix)

> `patch4dhotfix/` (`patch4d` kopyası). Yalnızca **3 CSS dosyası** değişti.

| Sorun | Çözüm |
| --- | --- |
| Zen/Firefox’ta pencere yeniden boyutlanınca menü kartı ~120 px’e sıkışıyor, düğmeler üst üste biniyordu | Menü/modal `max-height` değerleri **`dvh` → `vh`** (sabit viewport) |
| Tarayıcı açılışında düzeliyor, alt-tab/resize’da tekrar bozuluyordu | Dinamik viewport birimine bağımlılık kaldırıldı |

**Değişen:** `css/22-menu.css`, `css/07-pencereler.css`, `css/10-patch-2-duyarli-ayarlar.css`.
**Doğrulama:** tüm paketler geçti (core 19, layout 8, menu 26, settings 24, drag 13, perf 13);
2560×1440 + resize sonrası kart 460×324, 5 düğme görünür.

### 4dhotfix2 — AdGuard `.menu-btn` çakışması + favicon ✅ BİTTİ (v0.4.5)

> `patch4dhotfix2/` (`patch4dhotfix` kopyası). Yeni sürümleme: **v0.4.5**.

| Sorun | Çözüm |
| --- | --- |
| AdGuard “Web Annoyances Ultrallist”, `github.io` üzerinde `.menu-btn` sınıfına `position: absolute !important` uyguluyordu | Sınıf **`.okey-menu-btn`** olarak yeniden adlandırıldı (index 12, 22-menu 11, 23-ayarlar 1) |
| 5 düğme aynı noktaya yığılıyor, `.menu-actions` yüksekliği 0 oluyordu | AdGuard kuralı artık eşleşmiyor |
| `favicon.ico` 404 | `favicon.svg` + `favicon.ico` + `apple-touch-icon.png`, `<link rel="icon">` |

**Değişen/eklenen:** `index.html`, `22-menu.css`, `23-ayarlar.css` + 3 favicon dosyası.
**Test:** menu **33/33** (AdGuard kuralı birebir enjekte edilerek), diğer tüm paketler geçti.

## 4. Kapalı maddeler (arşiv)

| # | Madde | Nerede kapandı | Kanıt |
| --- | --- | --- | --- |
| **4dhotfix2** | **AdGuard `.menu-btn` çakışması + favicon (v0.4.5)** | **4dhotfix2** | menu 33/33 (kural enjeksiyonu), tüm paketler; canlı doğrulama |
| **4dhotfix** | **`dvh` menü sıkışması (Zen/Firefox)** | **4dhotfix** | 3 CSS dosyası; tüm testler + 2560×1440 resize kontrolü |
| **4d** | **Sürükle-bırak çekirdeği + tıkla-seç alternatifi** | **4d** | drag 13/13; reorder/per/çift/çöp/geri bırak/iptal/dokunma |
| **4c** | **Ayarlar + kalıcı depolama** | **4c** | ayarlar 24/24, core 19/19, layout 8/8, menu 26/26, perf 13/13 |
| **4b** | **Ana menü + duraklat + onaylar + maç özeti** | **4b** | menü 26/26, core 19/19, layout 8/8, perf 13/13 |
| **4a** | **Kod incelemesi + kalıcı testler + hata yakalama** | **4a** | core 19/19 · layout 8/8 · perf 13/13; API 99/37 |
| **3c-5** | **60 FPS + uzun zincir + CPU throttle + reduced-motion + regresyon** | **3c5** | perf **13/13**, reg **19/19**, CSS 0 hata |
| **3c4hotfix3** | **Çöp dizilimi yine sol üstten** | **3c4hotfix3** | 1 dosya; **35/35** özel, yerleşim 8/8 |
| **3c4hotfix2** | **Istaka 17 sütun (34 yuva) + taşma fallback'inin geri alınması** | **3c4hotfix2** | 4 dosya; **35/35** özel, yerleşim 8/8 (34 yuva), regresyon 43/31/28/11 |
| **3c4hotfix** | **Yandan-alış kuralı (kullan veya geri bırak) + tek seferlik dizilim + İşle anlık el + deste sonu** | **3c4hotfix** | 6 JS dosyası; **35/35** özel, regresyon 43/31/28/11, yerleşim 8/8 |
| **3c-4** | **Görsel cila: takım rengi, taş/slot gölgesi, ahşap+çuha dokusu, modal kapanışı, yelpaze temizliği** | **3c4** | `21-cila.css` + 8 dosya; **modal 8/8**, yerleşim+ankraj **8/8**, regresyon **37/37 · 31/31 · 28/28 · 11/11** |
| **3c3hotfix** | **Seri Diz = set + run** | **3c3hotfix** | `arrangeHand()` tek satır; görünen = açılan; **70/70 test** |
| **Softlock** | **İşle → 0 taş → kilitlenme** | **3c3hotfix2** | `takeSnapshot` + `humanUndo`; Geri Al +101; **37/37 test** |
| **Yandan alma kısıtı** | **"101 açamıyorsan taşı alamazsın"** | **3c3hotfix2** | Ön kontrol silindi; 3 yol: kullan (ceza yok) / kullanma (+101) / geri bırak (cezasız) |
| **K1 (ek)** | **İşle düğmesi keşfedilebilirliği** | 3c-2b | Düğme var + hedef parlama; G4 aciliyeti düşük |
| **3c-3** | **Geri bildirim + mikro etkileşim** | **3c3** | `pulse`/`shake`/`rejectFlash`/`acceptFlash`/`fail`, skor pop, sıra vurgusu; **59/59 test** |
| **3c-2bhotfix** | **İşlek taş göstergesi her zaman görünür** | **3c2bhotfix** | `is-islek` seçimden bağımsız; kırmızı nokta + seçilince "!" rozeti; **55/55 test** |
| **3c-2b** | **İşle/Per Ekle düğmeleri + kalan animasyonlar** | **3c2b** | `humanProcessAll`, `humanAddMelds`, `flyGhost`, bitiş gecikmesi, hand-fan ankrajı; **75/75 test** |
| **3c-2a** | **Açma/çift açma/dizme animasyonları + scale** | **3c2a** | `openingHint()`, `scale` desteği, 3 dosya; **72/72 test** + 0 piksel fark |
| **K1** | **Taş işleme düğmesi yok** | **3c2b** | `#processBtn` "İşle" — elde işlenebilir taş varsa yanıp söner, tek dokunuşta hepsini yerleştirir |
| **G1** | **Rakip yelpazesi kod kalıntısı** | **3c2b** | `display:none` → görünmez ankraj; YZ animasyonlarının hedef noktası oldu |
| **3c-1** | **FLIP animasyon motoru** | **3c1** | `15-flip.js` + `19-flip-animasyon.css`; dağıtım/çekme/atma bağlı; **25/25 test** |
| K3 | Sahte okey = göstergenin bir fazlası | 3bhotfix | `bindFakeOkeyValues()`, `isWild()` yalnızca gerçek okey → 13/13 test |
| G5 | Boş beyaz okey taşı kaldırıldı | 3bhotfix | `#okeyTile` DOM ve `renderGosterge()`'den çıkarıldı |
| G6 | Per taşı en-boy oranı | 3bhotfix | `fitMeldGrid()` → tüm ekranlarda 1:1.41 |
| G7 | Sütun ayırıcı çizgileri | 3bhotfix | Altın gradient dikey çizgi + boşluk artışı |
| G8 | 4'lü set ortalama | — | **Kapatıldı** — kullanıcı kararı: `floor` kalıyor |
| K2 | Rakip taş sayısı rozetleri | 3a | `count-chip` tamamen kaldırıldı (rozetler), yerine sabit yelpaze kondu |

---

## 5. Ortam notları

| # | Konu | Not |
| --- | --- | --- |
| E1 | Test araçları | Playwright + Chromium + doğrulayıcılar **proje içinde `test-tools/`** (kalıcı, ~458 MB). `/tmp` bağımlılığı yok; `./tests/run.sh` env istemez. |
| E2 | Proje konumu | `/home/berkayk/Desktop/101 okey/` — ext4 kalıcı disk, yeniden başlatmada korunur |
| E3 | Kurulum/silme kuralı | **Sormadan hiçbir program kurulmaz** (`/tmp` dahil) ve izinsiz dosya silinmez. Araçlar hazır; eksikse kullanıcıya sorulur. |
| **E4** | **Bağlantı kopması — çalışma protokolü** | Uzun süren komutlarda bağlantı kopuyor ve asistan mesajı yarıda kesiliyor → **dosya yazımları kayboluyor**. Kural: **(a)** komutlarda `sleep` en fazla 5 sn; **(b)** testler `nohup … &` ile arka planda başlatılır, sonuç ayrı ve kısa `cat` komutuyla okunur; **(c)** tek yanıtta dosya yazımı + test koşumu birlikte yapılmaz; **(d)** büyük dosyalar parça parça yazılır ve her parça ayrı yanıtta doğrulanır; **(e)** dosya düzenlemeleri öncelikle konsol komutuyla yapılır (`python3 - <<PY` heredoc veya `sed`); `editor` aracı yalnızca zorunlu olduğunda kullanılır — editör çağrıları kesilmeye daha açık. |
| **E5** | **Tek test dosyası kuralı** | Her faz için sıfırdan test yazmak yerine **tek bir ortak test dosyası** kullanılır (`--suite` argümanıyla faz seçimi). Böylece yardımcı fonksiyonlar (`SETUP`, `chk`, `FINITE` ölçümleri) bir kez yazılır, fazlar arası yeniden kullanılır. Bu kural 3 fazda toplam ~1.5 saat kaybı önler. |

---

## 6. Takip kuralları

1. Her aşama sonunda **hem bu dosya hem README.md** güncellenir.
2. Bir madde kapanınca **"Kapalı Maddeler"** tablosuna kanıtıyla taşınır.
3. Yeni bir eksik fark edilirse **hemen** ilgili bölüme numarayla eklenir.
4. Her değişiklik **yeni klasöre** yazılır; eski klasörlere dokunulmaz.
5. Kullanıcı "sonraki adıma geç" demeden sonraki adıma geçilmez.
6. Belgelerdeki "Durum" alanları **kodla doğrulanmadan** ✅ yapılmaz.
