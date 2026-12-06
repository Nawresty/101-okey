# Changelog

Tüm önemli değişiklikler bu dosyada tutulur.
Biçim: [Keep a Changelog](https://keepachangelog.com/tr/1.1.0/) · Sürümleme: [SemVer](docs/YAYINLAMA.md)

## [Unreleased]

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
