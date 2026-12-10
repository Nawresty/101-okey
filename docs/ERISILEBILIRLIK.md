# Erişilebilirlik ve Etkileşim Korumaları (v0.6.0 / 4f)

## Klavye

| Tuş | İşlev |
|---|---|
| `←` / `→` | Istakada önceki / sonraki taş |
| `↑` / `↓` | Aynı sütunda üst / alt satır |
| `Enter` / `Space` | Taşı seç / seçimi kaldır |
| `D` | Desteden çek |
| `A` | Aç (açılmışsa: Per Ekle) |
| `I` | İşle |
| `S` | Seri Diz |
| `P` | Çift Aç |
| `Esc` | Seçimi / pencereyi kapat |

- Istakada **roving tabindex**: yalnızca seçili (yoksa ilk) taş `Tab` sırasındadır.
- Odak halkası `:focus-visible` ile her yerde görünür (3 px, `#ffe08a`).
- Taşlar `role="button"`, `aria-pressed` ve `aria-label` (“Kırmızı 7, seçili”) taşır.

## Ekran okuyucu

- `#okeyLive` — `role="status"`, `aria-live="polite"`, `aria-atomic="true"`.
- Durum metni (`#status`) ve toast değişimleri otomatik duyurulur.
- Duyurular **kuyruklu + 900 ms throttle**; aynı metin üst üste okunmaz.
- `OkeyGame.announce(metin, force)` ile elle duyuru; `OkeyGame.tableSummary()`
  masadaki seri/çift sayısını döner.
- Pencerelerde **odak tuzağı**: `Tab` pencere içinde döner, açılışta ilk öğe,
  kapanışta odak açan düğmeye döner.

## Kontrast (WCAG AA ≥ 4.5:1)

Ölçülen çiftler (CSS değişkenleri üzerinden, v0.6.0):

| Metin | Zemin | Oran |
|---|---|---|
| `--ivory` #f4ecd8 | wood-dark #3a2413 | **12.37:1** |
| `--ivory` | wood-mid #2b1a0d | **14.20:1** |
| `--ivory-dim` (0.62) | wood-dark | **5.68:1** |
| `--gold` #d9b45b | panel #0a3020 | **7.30:1** |
| koyu metin #231803 | altın buton #d9b45b | **8.83:1** |
| kırmızı sayı #c22a2a | taş #fffdf6 | **5.64:1** |
| mavi sayı #1553c7 | taş #fffdf6 | **6.67:1** |

Tümü AA eşiğinin üzerinde. Ek olarak 4c’deki **yüksek kontrast** ayarı
(`html.is-high-contrast`) isteğe bağlı daha güçlü kenar/gölge verir.

## Görsel / motor

- **Animasyon maliyeti (v0.6.3):** Tüm sürekli ("nabız") animasyonlar yalnızca
  `opacity`/`transform` kullanır; `box-shadow`, `border-color`, `filter: drop-shadow`
  veya `background` animasyonu **yoktur** (`css/27-compositor.css`). `motion.test.py`
  bunu zorunlu kılar.
- **Animasyon ayarları kaldırıldı (v0.6.55):** “Animasyon hızı” ve “Hareket”
  ayarları yok. Süreler sabit; OS `prefers-reduced-motion` bilinçli olarak
  yok sayılır. Ayarlar menüsü (ad, taş boyutu, kontrast, ses, rehber, tam ekran,
  sıfırla) korunur.
- **Tam ekran (v0.6.5):** Portre kapısında “Tam ekran + yan çevir” düğmesi ve
  Ayarlar → Tam ekran. `requestFullscreen({navigationUI:'hide'})` +
  `screen.orientation.lock('landscape')`. Adres barı gizlendiği için viewport
  sabitlenir; UI ölçeği tarayıcıya göre değişmez. `orientation.lock`
  desteklenmiyorsa (iOS Safari) yalnız tam ekran açılır, bilgi verilir.
- **Boyama bütçesi (v0.6.4):** Çuha dokusu `body::before` kompozit
  katmanındadır; `meld-slot` gradient/gölge kullanmaz; taşlarda blur'lu gölge
  yoktur. Tam ekran repaint maliyeti 2,5× düştü (166,7 → 66,7 ms).
- **Hareket politikası (v0.6.1):** Animasyonlar **işletim sistemi** tercihine bağlı
  değildir; OS "hareketi azalt" açık olsa bile oyun animasyonları çalışır.
  Kapatma yalnızca **Ayarlar → Hareket: Azalt** ile yapılır (varsayılan: Açık).
  CSS'teki eski `prefers-reduced-motion` blokları `html.motion-reduced` sınıfına
  çevrildi. OS azalt açıksa bir kez bilgi toast'ı gösterilir.
  > A11y notu: Bu, "azalt" tercihine saygıyı kullanıcı ayarına devretmek anlamına gelir;
  > duyarlı kullanıcılar ayardan tek dokunuşla kapatabilir.
- Yüksek kontrast ayarı (4c) + işlek taşta renk dışı işaret.
- Dokunma hedefleri: `.okey-btn` ve `.icon-btn` en az 44 px yükseklik.

## Seçim ve tıklama korumaları

| Koruma | Uygulama |
|---|---|
| Metin seçimi | `html, body, body *` → `user-select: none` (+ `-webkit-`) |
| İstisna | `input`, `textarea`, `select`, `[contenteditable]` → `text` |
| iOS uzun basma menüsü | `-webkit-touch-callout: none` |
| Metin imleci | Oyun alanında `caret-color: transparent` |
| Hayalet sürükleme | `dragstart` engeli + `-webkit-user-drag: none` |
| Çift dokunma zoom | Butonlarda `touch-action: manipulation` |
| Sürüklemede sayfa kayması | Taşlarda `touch-action: none` |
| Pull-to-refresh / lastik bant | `overscroll-behavior: none` |
| Bağlam menüsü | **Yalnızca oyun yüzeyinde** (`rack`, ızgaralar, kendi çöpü) engelli |
| Çift tetikleme | Alt bar ve ikon düğmelerinde 250 ms kilit |
| Sürükleme iptali | `pointercancel` / `Esc` → hayalet geri döner, durum değişmez |

> Kurallar ve “Nasıl Oynanır” metinleri de **seçilemez** (kullanıcı kararı).
> Tarayıcı zoom’u açıktır; yalnızca çift-dokunma zoom’u kapatılır.

## Portre

- Dikey tutulduğunda **“Telefonu yatay çevir”** katmanı açılır, oyun duraklar
  (`clearTimers` + `paused`), yataya dönünce otomatik devam eder.
- `prefers-reduced-motion` modunda katmanda animasyon yoktur.

## İlk kullanım rehberi (onboarding)

- 3 adım: **Taş çek → Diz ve aç → Taş at.**
- Yalnızca ilk oyunda açılır; “Atla”/bitirme `localStorage`’a yazılır
  (`okey.onboarding.v1`).
- Ayarlar → **İlk kullanım rehberi → Tekrar göster** ile yeniden açılır.
- `?debug=1` modunda otomatik açılmaz (testler için).

## UI namespace (`okey-`)

Jenerik sınıf adları reklam engelleyici filtreleriyle çakışabildiği için
(AdGuard `.menu-btn` olayı) arayüz sınıfları öneklendi:

| Önce | Sonra |
|---|---|
| `.modal`, `.modal-card` | `.okey-modal`, `.okey-modal-card` |
| `.btn`, `.btn-primary` | `.okey-btn`, `.okey-btn-primary` |
| `.toast` | `.okey-toast` |
| `.menu-*` | `.okey-menu-*` |
| `.settings-*`, `.setting-*` | `.okey-settings-*`, `.okey-setting-*` |
| `.confirm-*`, `.match-*`, `.how-*`, `.rack-value` | `.okey-*` |

> Oyun geometrisi sınıfları (`.tile`, `.rack`, `.meld-*`, `.seat` …) bilinçli olarak
> korundu: filtre listeleri bunları hedeflemiyor ve yeniden adlandırma 24 CSS
> dosyasında yüksek regresyon riski taşıyordu. İstenirse ayrı bir sürümde genişletilir.

## Testler

- `tests/a11y.test.py` — 35 kontrol: seçim, `touch-action`, bağlam menüsü,
  klavye, kısayol, odak tuzağı + dönüş, `aria-live`, namespace + AdGuard kuralı,
  portre, onboarding (ilk/ikinci açılış), debug modu.
- Tüm paketler: `VERSION=v0.6.0 ./tests/run.sh`
