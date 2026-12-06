# KOD İNCELEME — 4a (2026-12-06)

Kapsam: `patch3c5` → `patch4a`. Amaç **davranış değiştirmeden** ölü kodu temizlemek,
hata görünürlüğü ve kalıcı test altyapısını kurmak, erişilebilirlik tabanını kaydetmek.

## 1. Metod

- Tüm `js/**/*.js` tarandı; sembol tanımı ↔ kullanım sayımı yapıldı.
- Yalnızca **%100 kullanımsız** semboller kaldırıldı (proje kuralı: muhafazakâr temizlik).
- Kaldırma sonrası API sözleşmesi ve tüm testler yeniden koşuldu.
- CSS'te ölü kural temizliği **yapılmadı** (kaskad/medya riski; kanıt maliyeti yüksek).

## 2. Kaldırılan ölü kod

| Sembol | Yer | Kanıt | Etki |
|---|---|---|---|
| `state.mustOpen` | `00-core.js` + 7 yazım (20-round/40-human/50-finish) | Hiç okunmuyordu (3c4hotfix'te kural `takenFromDiscard.used`'a taşındı) | Alan ve 7 ölü atama silindi |
| `FAN_TILES` | `00-core.js` (sabit + `Object.assign`) | 3c-4'te yelpaze görselleri kalktı; tek referans tanım/export | Sabit ve export silindi |
| `playerKey(index)` | `00-core.js` (fonksiyon + export) | Tanım ve export dışında referans yok | Fonksiyon ve export silindi |

**API etkisi:** `window.OkeyGame` **101 → 99** anahtar. `window.OkeyEngine` **37** değişmedi.
Testler ve dokümanlar 99'a güncellendi.

## 3. Bilinçli olarak KORUNANLAR

| Sembol | Neden |
|---|---|
| `__okeyDebug.applyRackLayout` alias'ı | Debug/test uyumluluğu; `arrangeRack`'e yönlendirir |
| `state.rackLayout` (`'runs'`/`'manual'`) | Testler ve `readRackClusters` mod bilgisi |
| `readRackClusters` | G9 (4e) için hazır; motor API'sinde |
| `MELD_ROWS_FIT` | `70-melds-grid.js` içinde kullanılıyor |
| `fanTop/fanLeft/fanRight` | YZ animasyon ankrajı (36×46, görünmez) |
| `flipDurations` / `DUR` | İki ayrı sözleşme (debug ve iç kullanım) |

## 4. Eklenen altyapı

**Global hata yakalama** (`js/game/99-bootstrap.js`):
- `window.onerror` + `unhandledrejection` → `console.error` + kullanıcıya
  “Beklenmeyen bir hata oluştu.” toast'ı.
- 1,5 sn throttle (hata fırtınasında toast spam'i yok).
- Testi: `tests/core.test.py` §10.

**Kalıcı test altyapısı** (`tests/`, proje kökü):
```
tests/run.sh          PATCH=patch4a ./tests/run.sh
tests/lib/common.py   URL + chk + PATCH seçimi
tests/core.test.py    19 kontrol (kurallar/akış + hata yakalama)
tests/layout.test.py  8 ekran (416 yuva / 34 ıstaka / taşma 0)
tests/perf.test.py    13 kontrol (60 FPS, zincir, throttle, reduce)
```
- `/tmp` silinse bile testler **ve araçlar** projede kalır (`test-tools/` proje içine taşındı).
- Sonuç: **core 19/19 · layout 8/8 · perf 13/13**.

## 5. Erişilebilirlik taban envanteri (4f'ye girdi)

**Mevcut iyi durumda:**
- `#status` ve `#toast` → `aria-live`.
- Taşlar `aria-label` taşıyor (“Mavi 9” gibi).
- Tüm hamleler **native `<button>`**; `:active` geri bildirimi var.
- `prefers-reduced-motion` hem JS hem CSS'te (3c-1/3c-4).

**Boşluklar (4f'de kapatılacak):**
1. **Modal odak yönetimi yok:** Kurallar açıldığında odak açan düğmede kalıyor
   (`document.activeElement === rulesBtn`); odak tuzağı ve kapanışta geri dönüş yok.
   (Sonuç modalı `newRoundBtn.focus()` yapıyor — tek istisna.)
2. **Klavye ile ıstaka gezinmesi yok:** Taşlar yalnızca tıklama/dokunma ile seçiliyor.
3. **Kontrast ölçülmedi** (4f'de ölçülecek; yüksek kontrast ayarı 4c).
4. **Atlama bağlantısı yok** (skip-link) — tek ekran olduğu için düşük öncelik.
5. Sürükle-bırak geldiğinde (4d) klavye alternatifi şart; tıkla-seç korunacak.

## 6. DOM / dayanıklılık notları

- `99-bootstrap.js`'te opsiyonel elemanlar (`returnBtn`, `pairsGrid`) koşullu bağlanıyor.
- Menü (4b) eklendiğinde `dom` referanslarına `menu*` alanları eklenecek; bootstrap
  sırası **00-core → 05-menu → 10-rack** olacak.
- Hata yakalama, `render()` içinde oluşan hataları da görünür kılar (toast + konsol).

## 7. Doğrulama

- `tests/run.sh` → tüm paketler geçti (PATCH=patch4a).
- Statik: CSS 21 dosya **0 hata**; JS esprima **3 bilinen false-positive**
  (optional chaining; `99-bootstrap.js` satırı 211 → **224**'e kaydı).
- `patch3c5` ile fark: **5 dosya** (`00-core`, `20-round`, `40-human`, `50-finish`, `99-bootstrap`).

## 8. Sonraki faz notları

- 4b menü eklerken `?debug=1` otomatik başlatma korunmalı (testler buna bağlı).
- 4c `storage.js` `file://` için bellek içi yedekle gelmeli.
- 4d'de tıkla-seç alternatifi korunmalı; 4e'de düğmeler kaldırılmadan önce hazır olmalı.
