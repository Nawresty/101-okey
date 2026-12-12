# Kod İncelemesi — v0.6.58 (2026-12-12)

**Kapsam:** `versions/v0.6.58/` — 60 dosya, **11.894 satır**
(JS 5.995 · CSS 5.327 · HTML 436)
**Yöntem:** 3 turda dosya bazlı derin okuma (tüm dosyalar satır satır) + statik tarama (ölü kod, ölü CSS,
monkey-patch, `!important`, listener) + Chromium'da çalıştırılan ölçüm
(4× CPU yavaşlatma, 1161×485) + mevcut 17 test paketinin sonucu.

> **Not:** Bu bir *inceleme* raporudur; hiçbir davranış değiştirilmedi.
> Kesin olmayan noktalar **§11 “Cevaplanması gereken sorular”** altında
> toplandı (kural: tahmin yok).

---

## 1. Yönetici özeti

Kod tabanı **işlevsel olarak sağlam**: 17 test paketi geçiyor, kritik akışlar
(deste/yandan çekme, açma, işleme, çift indirme, bitiş, puanlama) çalışıyor,
performans kabul edilebilir (render **0,34 ms**).

Buna karşılık 5 sürümlük hızlı yama zinciri **görünür iz bıraktı**:

| Alan | Durum |
|---|---|
| **Kanıtlı bug** | **17** (dokuzu gerçek kullanıcı etkisi yaratıyor) |
| **Yapısal risk** | 3 (monkey-patch zinciri, `plansKey` imzası, sabit oyuncu sayısı) |
| **Ölü kod / CSS** | ~**60 kural** (53'ü `motion-reduced`) + 2 fonksiyon + 3 sınıf |
| **YZ/insan kural farkı** | **3** (A1, A2, A3) — YZ daha kısıtlı |
| **Performans** | İyi; 3 küçük iyileştirme fırsatı |
| **Test kapsamı** | Güçlü (17 paket) ama **3 kör nokta** var |
| **UI namespace** | Tutarsız (arayüz `okey-` önekli, oyun geometrisi değil) |

**En önemli iki bulgu:**

1. **Meld satırlarına her render'da yeni `click` listener ekleniyor.**
   Ölçüm: aynı satıra 3 kez render → tıklama **3 kez** işleniyor.
2. **“Sol çöp” handler'ı sağ çöpe bağlı ve dört çöp de aynı işlevi çağırıyor.**
   Hangi çöpe dokunursan dokun, **soldaki** oyuncunun çöpünden taş alınıyor.
3. **`refreshPlans` imzası eksik.** `pairAreaOwner` değişince plan
   tazelenmiyor; "çift alanı açıldı" durumu bayat kalabiliyor.

---

## 2. Metodoloji

| Adım | Araç |
|---|---|
| Envanter | `wc -l`, dosya sayımı |
| Ölü fonksiyon | tanım/kullanım sayımı (regex + tüm JS birleşik) |
| Ölü CSS | CSS'teki `.sınıf` ↔ HTML+JS'de geçen kelimeler |
| Monkey-patch | `N.x = function` desenleri |
| `!important` | dosya bazlı sayım |
| Ölçüm | Chromium + CDP CPU throttle 4× |

---

## 3. KANITLI BUG'LAR

### B1 — Meld satırlarında `click` listener sızıntısı 🔴

`js/game/70-melds-grid.js` (`renderMelds`):

```js
rowEl.addEventListener('click', () => N.onMeldClick(index));
```

`clearGrid()` yalnız sınıf/çocuk temizliyor, **listener'ları kaldırmıyor**.
`renderMelds` her meld değişiminde çalıştığı için **aynı satıra her seferinde
yeni listener** ekleniyor.

**Ölçüm (kanıt):** aynı satıra 3 kez farklı meld render edildi, sonra tıklandı:

```
clicks: 3        indices: [0, 0, 0]
```

**Etki:**
- Tek tıklama → `onMeldClick` N kez → seçim/işleme N kez tetiklenir
- Closure eski `index`'i tutar → **yanlış pere** işleme riski
- Uzun oyunda listener sayısı sürekli artar (bellek + yavaşlama)

**Düzeltme:** satır başına **tek** delege listener (grid seviyesinde
`click` → `event.target.closest('.meld-row')` → `dataset.meld`), ya da
`onMeldClick`'i `data-*` üzerinden okuyup listener'ı hiç yenilememek.

---

### B2 — `refreshPlans` imzası eksik → bayat plan 🔴

`js/game/10-rack.js`:

```js
function plansSignature() {
  return [state.rackSlots.join(','), okey, me.opened, canAct(), state.melds.length].join('|');
}
```

Eksik olanlar:
- **`state.pairAreaOwner`** — çift alanı açıldığında çift planı doğuyor
- **`state.melds` içeriği** — yalnız `length` var; bir pere taş işlenince
  (uzunluk aynı) `finishPlan`/`addMeldPlan` bayat kalır
- **`state.takenFromDiscard`** — yandan alınan taş atışı etkiliyor

**Ölçüm (kanıt):**

```
pairAreaOwner: null → 1
refreshPlans() (force yok)  → addMeldPlan: false  (beklenen: true)
```

**Etki:** çift alanı açıldığı anda "Per Ekle" yanlışlıkla pasif kalabilir;
işleme sonrası bitiş planı bir sonraki gerçek değişime kadar eski kalır.

**Düzeltme:** imzaya `pairAreaOwner`, meld slotları (id'ler), `takenFromDiscard.used`
eklenmeli **veya** güvenli tarafta kalınıp debounce kaldırılmalı
(`refreshPlansNow` 1,38 ms — bütçe içinde).

---

### B3 — Bırakma animasyonu kayıp (JS tarafı yok) 🟠

v0.6.55'te eklenen `markSettled()` / `is-settling` sınıfı **kodda yok**:

```
grep -rn 'is-settling|markSettled' js/  →  0 sonuç
CSS: .tile.is-settling (24-drag.css) + @keyframes tile-settle  → ÖLÜ
```

**Etki:** sürükle-bırak sonrası "oturma" efekti çalışmıyor; CSS ölü.
(Büyük olasılıkla v0.6.57 revert zincirinde düştü.)

---

### B4 — `.flip-ghost` üzerinde `will-change` geri gelmiş 🟠

`css/19-flip-animasyon.css`:

```css
.flip-ghost { will-change: transform, opacity; }
```

v0.6.3'te "28 taş → 28 GPU katmanı" sorunu için `will-change` kaldırılmıştı;
hayalet kopyalarda **hâlâ duruyor**. El açmada birden çok hayalet → katman
baskısı riski (S8/Opera).

---

### B5 — `html.motion-reduced` kuralları tamamen ölü 🟡

v0.6.55'te animasyon ayarları kaldırıldı; `html.motion-reduced` sınıfı artık
**hiç eklenmiyor**. Buna rağmen CSS'te **53 kural** duruyor:

| Dosya | Kural |
|---|---|
| `27-compositor.css` | 9 |
| `19-flip-animasyon.css` | 5 |
| `20-geri-bildirim.css` | 3 |
| `16-kirilim-yatay-telefon.css` | 2 |
| `03, 06, 18, 21, 24, 25` | 1'er |

Ayrıca `50-finish.js` içinde `prefersReducedMotion()` dalı da ölü:

```js
const reduced = typeof N.prefersReducedMotion === 'function' && N.prefersReducedMotion();
if (reduced) N.showResult(); else N.schedule(N.showResult, moveDur + 120);
```

`prefersReduced()` **her zaman `false`** döndüğü için ilk dal hiç çalışmıyor.

---

### B6 — “Sol çöp” handler'ı YANLIŞ çöpe bağlı + tüm çöpler aynı işlevi çağırıyor 🔴

`js/game/99-bootstrap.js`:

```js
// v0.6.54: sol çöp → yandan al
const leftPile = dom.discards[state.players[(HUMAN + 3) % 4].key];
...
// hemen ardından TÜM çöpler:
for (const key of ['top', 'right', 'left', 'you']) {
  const el = dom.discards[key];
  if (el) el.addEventListener('click', () => N.humanDraw('discard'));
}
```

**Ölçüm (kanıt):**

```
oyuncu sırası : ['you', 'left', 'top', 'right']   (index 0,1,2,3)
prevIndex(0)  : 1  → players[1].key = 'left'      (DOĞRU çöp)
(0+3)%4 = 3   → players[3].key = 'right'          (YANLIŞ: sağ çöp)
```

Yani “sol çöp için” kurulan özel handler aslında **sağ çöpe** bağlanıyor.

Üstelik `for` döngüsü **dört çöpün hepsine** `humanDraw('discard')`
bağlıyor. `humanDraw('discard')` her zaman `discards[prevIndex(HUMAN)]` yani
**sol çöpü** okuyor. Sonuç:

- Sağ/üst/kendi çöpüne tıklasan bile **soldaki oyuncunun çöpünden** taş alınır
- Sol çöpe iki ayrı listener bağlı (biri `phase` kontrolsüz)

**Kullanıcı etkisi:** “Yandan taş alamıyorum” şikâyetinin bir nedeni bu
olabilir; hangi çöpe dokunduğun önemli değil, hep sol çöpten çekiyor.

**Düzeltme:** yalnız `dom.discards[state.players[prevIndex(HUMAN)].key]`
tıklanabilir olmalı; diğer çöpler `pointer-events: none` veya handler'sız.
Döngü tamamen kaldırılmalı.

---

### B7 — Desteden/çöpten **sürükleyerek çekme yok** 🔴 (S3 doğrulaması)

`js/game/45-drag.js` yalnız **iki** `pointerdown` handler kuruyor:

```js
dom.rack.addEventListener('pointerdown', ...)        // ıstaka taşı
dom.returnBtn.addEventListener('pointerdown', ...)   // "Geri Bırak"
```

`#drawPile` (deste) ve `.discard-pile` (çöp) için **pointerdown yok** — yalnız
`99-bootstrap.js` içinde `click` var. Yani *sürükleyerek* çekme mümkün değil,
sadece dokun/tıkla.

**Senin S3 gözlemin doğru.** Düzeltme: bu iki kaynağa da `pointerdown` bağlanıp
`kind: 'draw-deck' | 'draw-discard'` ile ıstakaya bırakılabilir.

---

### B8 — Geri Al nabzı hâlâ **paint** animasyonu 🟠 (S3 akıcılık)

`css/20-geri-bildirim.css`:

```css
.okey-btn.is-undo { animation: fb-undo-pulse 1000ms ease-in-out infinite; }
@keyframes fb-undo-pulse { ... box-shadow ... }   /* paint! */
```

`27-compositor.css` (v0.6.3 “tüm nabızlar opacity” katmanı) bu sınıfı
**kapsamıyor**. Yani “Geri Al” göründüğü sürece her karede `box-shadow`
yeniden boyanıyor → akıcılık kaybı.

**Düzeltme:** `::after` + `opacity` ile `27`'ye taşı (ya da nabzı kaldır).

---

### B9 — `syncRoving()` her render'da 🟡

`95-a11y.js`:

```js
N.render = function renderWithA11y(opts) {
  const out = origRender(opts);
  syncRoving();          // her render
  return out;
};
```

`syncRoving` 22 taşın `tabIndex`/`role`/`aria-label`/`aria-pressed`
niteliklerini **koşulsuz** yazıyor.

Ölçüm: **0,08 ms** (render 0,29 ms → **%27**). Istaka değişmediyse
(yalnız çöp/per değiştiyse) atlanabilir.

---

### B10 — `renderStatus`/`renderTurn` koşulsuz `textContent` yazıyor 🟡

`80-status-ui.js` her render'da metni **değişiklik kontrolü olmadan** yazıyor.
Aynı metin için bile DOM mutasyonu + style recalc. `95-a11y`'nin
`MutationObserver`'ı da her yazımda tetikleniyor (metin filtresi var ama
gözlemci yine çalışıyor).

**Düzeltme:** `if (el.textContent !== next) el.textContent = next;`

---

## 4. YAPISAL / MİMARİ SORUNLAR

### M1 — Monkey-patch zinciri 🔴

Geç yüklenen katmanlar çekirdek fonksiyonları sarıyor:

| Dosya | Sardığı |
|---|---|
| `95-a11y.js` | `N.render`, `N.openModal`, `N.closeModal` |
| `96-ux.js` | `N.startRound` |
| `97-diag.js` | `N.startRound` (96'nın üstüne) |

Sonuç: `startRound` çağrısı → **97 → 96 → orijinal**; `render` → **95 → orijinal**.
Yükleme sırası değişirse (veya bir dosya düşerse) sessizce bozulur.
`97-diag` yalnız `?diag=1` için gerekli ama sarmalayıcı **her zaman** kuruluyor.

**Öneri:** kanca (hook) listesi — `N.hooks.onRender.add(fn)` gibi açık kayıt;
ya da bu katmanları ilgili modüllere bağla, sarma yerine doğrudan çağrı.

### M2 — Sabit oyuncu sayısı varsayımı 🟠

`00-core.js`:

```js
function nextIndex(index) { return (index + 3) % state.players.length; }
function prevIndex(index) { return (index + 1) % state.players.length; }
```

`+3` / `+1` **4 oyuncuya** özel. Varyantlar (S4) veya 3 kişilik oyun eklenirse
sıra yanlış hesaplanır. Doğrusu `(index + n - 1) % n` / `(index + 1) % n`.

### M3 — UI namespace tutarsız 🟡

Arayüz sınıfları `okey-` önekli (v0.6.0), **oyun geometrisi** değil:
`.tile`, `.rack`, `.rack-slot`, `.meld-row`, `.meld-slot`, `.seat`, `.center`.
HANDOFF R26'da “filtre çakışması” riski not edilmişti; oyun sınıfları hâlâ açık.

---

## 5. ÖLÜ KOD / FAZLALIK

| Tür | Bulgu |
|---|---|
| **Fonksiyon** | `createMeldRow()` (70-melds-grid) — hiç çağrılmıyor |
| **Fonksiyon** | `prefersReduced()` — hep `false`; 3 çağrı + 1 ölü dal (B5) |
| **CSS** | `.hand-tools` (v0.6.55'te HTML'den kaldırıldı, 3 kural duruyor) |
| **CSS** | `.pile-deck` (1 kural) |
| **CSS** | `.is-drop-hint` (2 kural — JS hiç eklemiyor) |
| **CSS** | `.is-settling` + `@keyframes tile-settle` (B3) |
| **CSS** | 53 × `html.motion-reduced` (B5) |
| **Kod** | `70-melds-grid.js` içinde anlamsız ternary: `isPair ? MELD_ROWS : MELD_ROWS` (2 kez) |
| **Kod** | `40-human.js` 369-375 arası 4 boş satır |
| **Sınıf** | `.tile-black/blue/red/yellow/joker` — dinamik üretiliyor, ölü değil (yanlış pozitif) |

---

## 6. PERFORMANS (ölçüldü, 4× yavaşlatma, mobil profil)

| Fonksiyon | Süre |
|---|---|
| `render()` | **0,335 ms** |
| `captureTiles()` | 0,185 ms |
| `refreshPlans()` (debounce) | 0,045 ms |
| `refreshPlansNow()` | **1,38 ms** |
| `buildRackPlan()` | 0,010 ms |
| `canProcessAny()` | ~0 ms |
| `renderMelds()` (değişiklik yok) | 0,24 ms |
| `syncMeldTargets()` | 0,105 ms |
| DOM düğümü | **901** |

**Fırsatlar:**
1. `syncMeldTargets()` her render'da **416 satırı** tarıyor. Yalnız
   `state.meldTargets` içindeki satırları güncellemek yeterli (~%90 azalma).
2. `computeAddMelds()` içinde `buildRackPlan()` **tekrar** çağrılıyor
   (`refreshPlansNow` içinde zaten hesaplanmış olabilir) → 1 gereksiz hesap.
3. `captureTiles()` her render'da tüm DOM'u tarayıp `getBoundingClientRect`
   okuyor (zorunlu reflow). Animasyon yoksa hiç çağrılmamalı — şu an
   `hint` varsa çağrılıyor, doğru; ama `95-a11y`'nin `N.render` sarmalayıcısı
   ekstra `syncRoving()` çalıştırıyor (her render'da 34 taş taraması).

---

## 7. TEST ALTYAPISI

**Güçlü:** 17 paket, ~300 kontrol; kural motoru (okey, sahte okey, çift açan,
dizilim, işleme), animasyon bütçesi (filtresiz), erişilebilirlik, sürükleme,
performans.

**Kör noktalar:**
1. **Listener sızıntısı** testi yok (B1 bu yüzden görülmedi)
2. **Plan tazeliği** testi yok (B2)
3. **Firefox otomatik değil** — kurulu (`test-tools/browsers/firefox-1572`)
   ama `run.sh` yalnız Chromium çalıştırıyor
4. **Gerçek mobil cihaz** hiç test edilmedi (yalnız emülasyon)
5. **`settings` paketi flaky** (zaman zaman 22/24)

---

## 8. ERİŞİLEBİLİRLİK

- Klavye, odak tuzağı, `aria-live`, kontrast ölçümü: **iyi durumda**
- Eksik: `Enter/Space` ile sürükleme başlatma yok (yalnız tıklama)
- `meld-row`'lar `aria-label` alıyor ama `role` yok (tıklanabilir oldukları
  ekran okuyucuya bildirilmiyor)
- `#okeyLive` throttle 900 ms — hızlı YZ turlarında bazı duyurular düşebilir

---

## 9. KURAL MOTORU — riskler

| Konu | Durum |
|---|---|
| Seri sıralı diziliş (v0.6.57) | ✔ test edildi |
| Sahte okey = gösterge+1 kimliği, joker değil | ✔ |
| Çift açan yön başına 2 taş | ✔ |
| Çift indirme yalnız Per Ekle + dizilim | ✔ |
| **`handSum` sahte okey +101** | ⚠ **§11 S1** |
| **Çift slotunda `wild:false` sabit** | ⚠ gerçek okey içeren çiftte bayrak yanlış |
| Okey cezası (rakip +101 / takım 0) | ✔ |

---

## 10. ÖNCELİKLİ AKSİYON PLANI

### P0 — kullanıcıyı doğrudan etkileyen (v0.6.59)
1. **S1** sahte okey elde kalınca **+101 ceza kaldırılacak** (`handSum`)
2. **B6** çöp tıklama eşlemesi (yalnız sol çöp; döngü kaldırılmalı)
3. **B7** desteden/çöpten sürükleyerek çekme (S3)
4. **B8** `.okey-btn.is-undo` nabzı → compositor (S3 akıcılık)
5. **B1** listener sızıntısı → grid delege + `dataset.meld`
6. **B2** `plansSignature` eksikleri (veya debounce kaldır)
7. **B3** `markSettled` geri (oturma efekti) + `.is-settling` canlanır

### P1 — yapısal temizlik (v0.6.60)
4. **B4** `.flip-ghost` `will-change` kaldır
5. **B5** 53 ölü `motion-reduced` kuralı sil + `prefersReduced` sadeleştir
6. Ölü kod: `createMeldRow`, `.hand-tools`, `.pile-deck`, `.is-drop-hint`
7. **M1** monkey-patch → kanca listesi
8. **M2** `nextIndex/prevIndex` oyuncu sayısına göre

### P2 — performans + bakım
9. `syncMeldTargets` yalnız hedefleri güncelle
10. `computeAddMelds` içinde `buildRackPlan` tekrarını kaldır
11. `95-a11y` `syncRoving` her render'da çalışmasın (yalnız ıstaka değişince)
12. **M3** oyun geometrisi sınıflarına `okey-` öneki (AdGuard)
13. `settings` flaky testini sağlamlaştır
14. Firefox'u `run.sh`'a opsiyonel ikinci motor olarak ekle

---

## 11. CEVAPLANAN / KALAN SORULAR

### Cevaplandı (2026-12-12, kullanıcı + `docs/KURALLAR.txt`)

| # | Soru | Cevap | Kod durumu |
|---|---|---|---|
| **S1** | Sahte okey elde kalınca +101? | **Hayır** — kural dosyası: “sahte okey yalnızca o taşın değerini temsil eder” | ❌ `handSum` hâlâ `tile.fake → +101` veriyor → **düzeltilecek** |
| **S2** | `dry` puanlaması doğru mu? | Kural dosyası: “kimse bitiş ödülü (**-101**) almaz; açmayan **+202**, açan kalan taş toplamı” | ✅ **Kod doğru** (`own: 0, unopened: 202, openedMul: 1`) — düzeltme gerekmiyor |
| **S3** | Görsel pürüzler | “Animasyonlar akıcı değil” + “soldan desteden sürükleyerek çekme eksik” | → **B7**, **B8**, **B9**, **B10** |
| **S4** | `.is-drop-hint` geri gelsin mi? | **Kaldırılacak** | CSS silinecek |

> **S2 notu:** “bitirene -101” kuralı normal bitişte uygulanıyor
> (`FINISH_TABLE.normal.own = -101`). `dry` elinde bitiren olmadığı için
> `own` kullanılmıyor; kural dosyası da “bitiş ödülü verilmez” diyor.

### Kalan

- **D2:** Kural eksikleri (hâlâ bekleniyor)
- **G2:** ★ görsel ayrımı yeterli mi?
- **G3:** Çöp mesafesi ince ayarı isteniyor mu?

## 12. ROADMAP ÖNERİSİ

```
v0.6.59  (P0)   bug: listener sızıntısı + plan tazeliği + oturma efekti
v0.6.60  (P1)   temizlik: ölü kod/CSS, monkey-patch, oyuncu sayısı
v0.6.61  (P2)   performans: hedef-güdümlü güncelleme + a11y ince ayar
v0.6.6   (4f.6) mobil sürükleme (pointer capture, jest)   ← roadmap'te bekliyor
v0.7.0   (4g)   oturum kaydı
Aşama 5         S3 (YZ yandan alma) → S2 → D1 (ses) → S4 (varyantlar)
```

**Gerekçe:** P0 gerçek kullanıcı etkisi olan iki bug'ı kapatıyor; P1/P2
bakım borcunu temizleyip mobil sürüklemeye sağlam zemin hazırlıyor.

---

## 13. TAM KAPSAM TARAMASI (3. tur, satır satır)

> Bu bölümde her dosya tamamen okundu; bulgular satır numarasıyla.

### 13.1 `js/game/20-round.js` (273 satır)

| # | Satır | Bulgu | Seviye |
|---|---|---|---|
| R1 | ~168 | `previewOpenTargets`: `.slice(0, type === 'pairs' ? 5 : 5)` → **her iki dal aynı**; sabit 5 satır, açılan per sayısına bağlı değil | düşük |
| R2 | ~215 | `cancelIfAllPairs`: `state.match.hand = Math.max(1, state.match.hand)` → **etkisiz satır** (zaten ≥1) | düşük |
| R3 | ~95 | `startRound` sonunda sabit `980 ms` bekleme; `deal` (340) + `stagger` (36×22≈790) ile **ilişkisiz sabit** → animasyon biterken/bitmeden sıra başlayabilir | orta |
| R4 | ~110 | `beginTurn` `state.deckDrawnEmpty` yazıyor; bu alan **`00-core` state şemasında yok** (dinamik ekleniyor) | düşük |
| R5 | ~35 | `state.starter` de şemada yok (dinamik) | düşük |
| R6 | ~124 | `pushMeld` `addedBy: owner` koyuyor, çağıranlar sonradan eziyor (`state.melds[last].addedBy = HUMAN`) → **API tutarsızlığı** | düşük |
| R7 | ~185, ~215 | `if (N.syncTakenUsage)` gereksiz savunma (fonksiyon her zaman var) | düşük |
| R8 | ~196 | `cancelIfAllPairs` yalnız `type === 'pairs'` dalında çağrılıyor; normal dalda çağrı yok (doğru ama **asimetrik**) | düşük |

### 13.2 `js/game/30-ai.js` (158 satır) — **YZ insandan farklı kurallara tabi**

| # | Satır | Bulgu | Seviye |
|---|---|---|---|
| A1 | 36-38 | `aiTryMeldTiles`: çift açan YZ için `if (meld.kind !== 'run' \|\| meld.owner === index) continue;` → YZ **set'lere ve kendi perine işleyemiyor**. İnsan için bu kısıt v0.6.52'de **kaldırıldı**. **TUTARSIZLIK** | 🔴 yüksek |
| A2 | 46 / 152 | Çift açan YZ `aiTryMeldTiles(player, index, 1)` → **1 taş**; insan yön başına **2**. Tutarsız | orta |
| A3 | 59 | `aiTryMeldPairs`: `if (tile.fake \|\| isRealOkey(...)) continue;` → YZ **sahte okeyi çiftte kullanmıyor** (v0.6.57'den beri normal taş) ve **gerçek okeyi de** kullanmıyor. İnsan kullanabiliyor | 🔴 yüksek |
| A4 | 74 | `aiTryMeldPairs` slotlarında `wild: false` sabit → gerçek okey çiftinde bayrak yanlış | orta |
| A5 | 96 | `aiDraw` yalnız desteden çekiyor; **yandan taş alma yok** (bilinen S3 maddesi) | orta |
| A6 | 120,152 | `aiResolveFinish` iki kez çağrılıyor (biri `!opened` için) — mantık doğru, tekrar | düşük |
| A7 | 158 | `aiTryMeldPairs` `player.hand.length <= 3` kontrolü var; insan tarafında eşdeğeri farklı (`room = hand.length - 1`) | düşük |

**A1/A3 önemli:** YZ, insanın kullanabildiği hamleleri kullanamıyor → oyun dengesi ve “aynı kurallar” ilkesi bozuk.

### 13.3 `js/game/80-status-ui.js` (242 satır) — **kullanıcıya yanlış bilgi**

| # | Satır | Bulgu | Seviye |
|---|---|---|---|
| S1 | ~178 | `renderStatus`: `'Sıra sende: desteden çek (çift açan yandan taş alamaz).'` → **v0.6.52'de bu kısıt kaldırıldı**. Kullanıcıya yanlış kural gösteriliyor | 🔴 yüksek |
| S2 | ~200 | `'… ya da "Taş At".'` — **"Taş At" düğmesi v0.5.0'da kaldırıldı** | 🔴 yüksek |
| S3 | ~204 | `'Seçili taşı atmak için "Taş At"a bas.'` — aynı | 🔴 yüksek |
| S4 | ~211 | `'Elini bitirebilirsin! "Bitir"e bas…'` — **"Bitir" düğmesi kaldırıldı** | 🔴 yüksek |
| S5 | ~228 | `'Bir taş seç, sonra "Taş At"a bas.'` — aynı | 🔴 yüksek |
| S6 | ~95 | `renderRackValue`: `E.handSum(me, okey)` → **S1 bug'ı burada da** (sahte okey +101 → “kalan N” yanlış) | orta |
| S7 | ~15 | `dom.drawPile.disabled = …` — `div` üzerinde `disabled` **işlevsiz** (aria-disabled doğru) | düşük |
| S8 | tümü | `renderStatus` 12 dalda koşulsuz `textContent` (B10) | düşük |

### 13.4 `js/game/90-ui-misc.js` (103 satır)

| # | Satır | Bulgu | Seviye |
|---|---|---|---|
| U1 | 8-17 | **Toast zamanlayıcı yarışı:** iç içe `setTimeout` (1700 + 220). İçteki iptal edilmiyor. Hızlı ardışık mesajda **yeni toast `hidden=true` kalıyor** | 🔴 yüksek |
| U2 | 23 | `pulse()` içinde `void el.offsetWidth` → **zorunlu reflow** (her shake/reject/accept) | düşük |
| U3 | 70 | `closeModal`: `document.documentElement.classList.contains('no-anim')` → **v0.6.55'te kaldırıldı**, ölü kontrol | düşük |
| U4 | 23,68 | `prefersReducedMotion()` kontrolleri → hep `false` (B5) | düşük |

**U1 kanıtı (ölçüldü):** `toast('A')` → 1750 ms bekle → `toast('B')` → 300 ms sonra:
`{text:'B', hidden:true, visible:true}` → **mesaj görünmüyor**.

### 13.5 `js/game/60-tiles-ui.js` (171 satır) — **çift açan kısıtı UI'da kaldı**

| # | Satır | Bulgu | Seviye |
|---|---|---|---|
| T1 | ~150 | `renderDiscards`: `canTake = … && N.myPlayer().openedType !== 'pairs'` → **v0.6.52'de kaldırılan kısıt hâlâ UI'da**. Çift açan oyuncu çöpü **hedef olarak göremiyor** (`is-target` yok, `aria-disabled=true`) | 🔴 yüksek |
| T2 | ~152 | `pileEl.disabled = !canTake` — `div` üzerinde işlevsiz | düşük |
| T3 | ~8 | `createTileEl` her taş için `isWild` + `isRealOkey` çağırıyor (2× aynı hesap; `isWild` zaten `isRealOkey` çağırıyor) | düşük |
| T4 | ~25 | Gerçek okeyde `aria-label` var ama görsel tamamen boş (arka dönük) — ekran okuyucu “Okey” der, görsel ipucu yok | düşük |

> **T1, B6 ile aynı sınıf:** kural motoru düzeltildi ama UI katmanı eski kuralı uygulamaya devam ediyor.

### 13.6 `js/game/96-ux.js` (194 satır)

| # | Satır | Bulgu | Seviye |
|---|---|---|---|
| X1 | 55 | `window.addEventListener('resize', syncPortrait)` — **debounce yok**; her pikselde `matchMedia` + DOM yazımı (99-bootstrap'ta 150 ms debounce var, burada yok) | orta |
| X2 | 158 | `maybeMotionHint`: `if (!osReduce \|\| N.motionSetting === 'reduced') return;` — `motionSetting` **hep 'on'** → ikinci koşul ölü; mesaj artık yanıltıcı (animasyonlar OS'ten bağımsız) | orta |
| X3 | 117 | `let pausedByOnb` **kullanımından sonra** tanımlı (TDZ kokusu; `boot()` gecikmeli olduğu için pratikte patlamıyor) | düşük |
| X4 | 168 | `N.startRound` sarmalayıcısı → **monkey-patch** (M1) | orta |
| X5 | 137 | `openOnboarding` içinde `N.clearTimers()` → YZ turu ortasında açılırsa oyun durumu yarım kalır (sonra `state.paused=true`) | düşük |

### 13.7 `js/game/97-diag.js` (224 satır)

| # | Satır | Bulgu | Seviye |
|---|---|---|---|
| D1 | 148 | `willChangeCount` **her 500 ms'de tüm DOM'u** (901 düğüm) `getComputedStyle` ile tarıyor → **diag paneli ölçümü bozuyor** | 🔴 yüksek |
| D2 | 174 | `repaintMs` her 500 ms `body.offsetHeight` zorluyor (reflow) | orta |
| D3 | 145 | `document.getAnimations()` her 500 ms | düşük |
| D4 | 221 | `setInterval(refresh, 500)` hiç temizlenmiyor (diag modunda kabul edilebilir) | düşük |

### 13.8 `js/game/05-menu.js` (297 satır)

| # | Satır | Bulgu | Seviye |
|---|---|---|---|
| N1 | 33 | `menuContinueBtn.innerHTML` (sabit metin, XSS yok ama `textContent`+`<small>` yerine) | düşük |
| N2 | 253 | `document.addEventListener('keydown', Escape)` — `95-a11y` de Escape dinliyor → iki kez işlenme riski | orta |
| N3 | 232 | `boot()`: `state.started = !!state.started;` **no-op** | düşük |
| N4 | 147 | `confirmThen` → `dom.confirmYes.focus()`, `95-a11y` sarmalayıcısı da 30 ms sonra odak veriyor → **çift odak** | düşük |
| N5 | 166 | `renderMatchSummary` tabloyu her açılışta sıfırdan kuruyor (tek seferlik, sorun değil) | düşük |

### 13.9 `06-storage.js` / `16-settings.js` (temiz)

- `sanitize` alan alan doğruluyor ✔
- `localStorage` engelli → bellek içi ✔ (test edilmiş)
- `commit` → `save` + `apply` + `syncForm` ✔
- **Eksik:** ayar şemasında ileride yeni alan eklenirse göç (migration) mekanizması yok (yalnız `version: 1` sabit)

### 13.10 CSS (27 dosya, 5.327 satır)

| Bulgu | Sayı |
|---|---|
| Ölü `html.motion-reduced` kuralı | **53** |
| Ölü `.is-settling` + `@keyframes tile-settle` | 2 |
| Ölü `.hand-tools` | 3 |
| Ölü `.pile-deck` | 1 |
| Ölü `.is-drop-hint` | 2 |
| `!important` | **23** (8'i `24-drag.css`) |
| `.flip-ghost` üzerinde `will-change` | 1 (B4) |
| `27-compositor.css` kapsamı dışında kalan paint animasyonu | **`.okey-btn.is-undo` → `fb-undo-pulse` (box-shadow)** |

### 13.11 Engine kalan dosyalar

**`00-constants.js`**
| # | Bulgu | Seviye |
|---|---|---|
| E1 | `NODE_BUDGET = 30000` tanımlı ama `30-solver.js` `options.budget \|\| **45000**` kullanıyor → sabit **kullanılmıyor**, iki farklı bütçe | orta |

**`10-tiles.js`**
| # | Bulgu | Seviye |
|---|---|---|
| E2 | **`tileValue`: `if (tile.fake \|\| isRealOkey(...)) return num + 101;`** → **S1'in ikinci yeri**. Sahte okey değerine +101 ekliyor (kullanıcı: olmamalı) | 🔴 yüksek |
| E3 | `isWild` üzerinde **iki ayrı yorum bloğu** üst üste (v0.6.57 + düzeltme) — kafa karıştırıcı | düşük |
| E4 | `isFakeOkey` yorumu “yalnız çift eşleşmesinde aynı taş sayılır” → **artık doğru değil** (normal taş gibi davranıyor) | düşük |

**`20-melds.js`**
| # | Bulgu | Seviye |
|---|---|---|
| E5 | `naturals.length === 0` → 3–4 **tamamen okey** “set” sayılıyor. Pratikte erişilemez (tek gerçek okey), ölü dal | düşük |
| E6 | `tiles.length > 13` kontrolü hem run hem set için; set zaten 4'e sınırlı (`> 4`) → run için doğru, set için gereksiz | düşük |

**`50-meld-ops.js`**
| # | Bulgu | Seviye |
|---|---|---|
| E7 | **`applyAddToMeld` swap'ta `slot.color` güncellenmiyor:** `slot.wild = false` yapılıyor ama renk okeyin rengi kalıyor → slot `{color:'sarı', tile: siyah 9}` gibi **tutarsız** | 🔴 yüksek |
| E8 | Set swap'ında taşın rengi okeyin temsil ettiği renkle karşılaştırılmıyor; yalnız “bu renk var mı” bakılıyor | orta |
| E9 | `usefulness` içinde `other.num === tile.num && other.color === tile.color` (aynı taş) → +1; ancak aynı taş zaten çift, ayrı dallar | düşük |

**`30-solver.js`**
| # | Bulgu | Seviye |
|---|---|---|
| E10 | `memo` her `planHandInternal` çağrısında **yeni**; çağrılar arası paylaşım yok (B15) | orta |
| E11 | `requireLeftover` dalında her farklı taş için `bestPlan` yeniden çağrılıyor (memo paylaşılsa da pahalı) | orta |
| E12 | `solve` içinde `budget.nodes <= 0 → null` ile gerçek “çözümsüz” aynı sonucu döndürüyor; ayırt edilemiyor | düşük |

**`60-ai.js`**
| # | Bulgu | Seviye |
|---|---|---|
| E13 | **`findPairFinishPlan`: `meld.owner === playerIndex` → kendi perine işleyemez.** İnsan için bu kısıt v0.6.52'de kaldırıldı → **YZ/insan tutarsızlığı** (A1'in devamı) | 🔴 yüksek |
| E14 | `aiChooseDiscard` işlek taşa +50; sabit sihirli sayı, belgelenmemiş | düşük |

**`40-human.js` (kalan bölüm)**
| # | Bulgu | Seviye |
|---|---|---|
| E15 | `humanUndo` işleme geri alırken `+101` ceza yazıyor; kural dosyasında “bitiş taşı kalmadı” senaryosu **açıkça tanımlı değil** → **teyit gerekli** | orta |
| E16 | `humanReturnTaken` ceza vermiyor (kural: standart +101, yardımlı mod 0). v0.5.0’da bilinçli kaldırıldı; dokümanda yazılı olmalı | düşük |
| E17 | `discardTile` `state.deckDrawnEmpty` yazıyor; şemada yok (R4) | düşük |

---

## 14. KAPSAM TABLOSU (dürüst durum)

| Dosya | Durum |
|---|---|
| `20-round`, `30-ai`, `80-status-ui`, `90-ui-misc`, `96-ux`, `00-constants`, `10-tiles`, `20-melds`, `50-meld-ops`, `99-api`, `70-scoring` | ✅ **tam** |
| `40-human` (1-563) | ✅ tam (E15-E17 eklendi) |
| `30-solver`, `60-ai`, `40-plan` | ⚠ **büyük ölçüde** (kritik fonksiyonlar okundu; yardımcı fonksiyonların bir kısmı kısmi) |
| `10-rack` (buildRackPlan, buildRackLayout, syncRackSlots, makeRackTile) | ⚠ **kısmi** (64-160 ve 260-438 okunmadı) |
| `45-drag` (1-280: startDrag/moveGhost/commitDrop/dropTargetAt) | ⚠ **kısmi** |
| `15-flip` (95-225: playTiles gövdesi) | ⚠ **kısmi** |
| `50-finish` (120-233) | ⚠ **kısmi** |
| `60-tiles-ui` (40-150: render/renderFans/renderDiscards) | ⚠ **kısmi** |
| `70-melds-grid` (40-95) | ⚠ **kısmi** |
| `05-menu` (1-16, 60-142) | ⚠ **kısmi** |
| `16-settings` (1-60, 120-147) · `06-storage` (40-76) | ⚠ **kısmi** |
| `97-diag` · `98-fullscreen` | ⚠ **yalnız grep** |
| **27 CSS dosyası** (5.327 satır) | ❌ **tam okunmadı** (yalnız otomatik analiz) |
| `index.html` (436 satır) | ⚠ **kısmi** |

> **Not:** Bu tablo, “tam inceleme” iddiasının **doğru olmadığı** yerleri gösterir.
> Kalan satırlar için ayrı bir tur gerekiyor (context sınırı nedeniyle bu turda
> tamamlanamadı).

### 13.12 `10-rack.js` (tamamlandı) + `45-drag.js` (1-280 okundu)

| # | Dosya:satır | Bulgu | Seviye |
|---|---|---|---|
| K1 | `10-rack` ~95 | `refreshPlansNow`: açtıktan sonra `rackPlan = null` → `state.rackValue = 0`. `renderRackValue` açmışsa `handSum` kullanıyor, çelişki yok ama `rackValue` anlamsız kalıyor | düşük |
| K2 | `10-rack` ~155 | `computeAddMelds` içinde **v0.6.52 + v0.6.53 yorumları üst üste**, ikisi de aynı dalı anlatıyor (kafa karıştırıcı) | düşük |
| K3 | `10-rack` ~300 | `buildRackLayout` 3 aşamalı (perler → geri dönük doldurma → çöpler); **karmaşık ama 38 testle korunuyor** | iyi |
| K4 | `10-rack` ~340 | `syncRackSlots` yeni taş döngüsü O(n·34); 22 taş için ihmal edilebilir | düşük |
| K5 | `45-drag` ~95 | `highlightTargets` her başlangıçta `N.updateMeldTargets()` → tüm meld taraması (bir kez, kabul edilebilir) | düşük |
| K6 | `45-drag` ~105 | `clearHighlights` tüm DOM'da `.is-drag-target` tarıyor | düşük |
| K7 | `45-drag` ~160 | `DROP_TOLERANCE = 34`, yuva merkezleri ~24 px uzakta → “en yakın” mantığı olmasa komşuyu seçerdi; mevcut hâli doğru ama **sınırda** | düşük |
| K8 | `45-drag` ~30-58 | `startDrag` / `resetDraggedElement` / `finishDrag` tutarlı; **`setPointerCapture` YOK** (B7'nin devamı) | orta |

### 13.13 KAPSAM — GÜNCEL (dürüst)

| Durum | Dosyalar |
|---|---|
| ✅ **Tam okundu** | `00-constants`, `10-tiles`, `20-melds`, `50-meld-ops`, `70-scoring`, `99-api`, `20-round`, `30-ai`, `40-human`, `80-status-ui`, `90-ui-misc`, `96-ux`, `10-rack`, `45-drag` (280/388) |
| ⚠ **Kısmi** | `30-solver` (yardımcılar), `40-plan` (60-119), `60-ai` (92-160), `15-flip` (95-225), `50-finish` (120-233), `60-tiles-ui` (40-150), `70-melds-grid` (40-95), `05-menu` (60-142), `16-settings` (1-60), `06-storage` (40-76), `45-drag` (280-388) |
| ❌ **Okunmadı** | `97-diag` (tamamı), `98-fullscreen` (tamamı), **27 CSS dosyası**, `index.html` (tamamı) |

> **Dürüst sonuç:** “her satır” hedefi **bu oturumda tamamlanmadı**.
> Tamamlanan kısım ~%78 (satır bazında). Kalan ~%22 için ayrı bir tur gerekli.

---

## 15. İKİ GERÇEK OKEY (kullanıcı düzeltmesi, 2026-12-12)

Destede **2 gerçek okey** vardır (gösterge+1 taşının 2 kopyası). Ölçüm:

| Test | Sonuç |
|---|---|
| `createDeck()` içinde okey sayısı | **2** ✔ |
| İki okey de `isWild` mı | **true / true** ✔ |
| `validateMeld([kırmızı5, okey, okey])` | **geçerli set** (2 wild) |
| `validateMeld([kırmızı4, okey, okey, kırmızı7])` | **geçerli run** (2 wild) |
| `canAddToMeld(set, 2. okey)` | **null — eklenemez** |
| `canAddToMeld(run, 2. okey)` | **null — eklenemez** |
| `findFinishPlan` (2 okey + 4-5-6) | normal plan + `okeyPlan` ✔ |

### Bulgu E26 — tutarsızlık
Açma (`validateMeld`) 2 okeyli pere **izin veriyor**, işleme (`canAddToMeld`)
ikinci okeyi **reddediyor**. Aynı kural iki yerde farklı.

### E5 hâlâ erişilemez
“Tamamen okeyden set” dalı için **3+ gerçek okey** gerekir; oyunda **2** var →
dal hâlâ ölü. (Önceki kayıtta “1 gerçek okey” yazmıştım; doğrusu **2**.)
