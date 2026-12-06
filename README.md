<div align="center">

# 101 Okey

**Tarayıcıda çift tıkla oynanan, 4 oyunculu (1 insan + 3 YZ) 101 Okey.**
Saf HTML + CSS + JavaScript · bağımlılıksız · mobil yatay odaklı

[![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-f7df1e?logo=javascript&logoColor=000)](patch4dhotfix2/js)
[![Bağımlılık](https://img.shields.io/badge/dependencies-0-brightgreen)](patch4dhotfix2/index.html)
[![Lisans](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-v0.4.5-2ea043)](docs/SURUMLEME.md)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-2ea043)](https://Nawresty.github.io/101-okey/)

[**Oyna**](https://Nawresty.github.io/101-okey/) · [Kurallar](docs/kaynak-kurallar.txt) · [Teknik README](docs/README-teknik.md)

<img src="docs/screenshots/oyun.png" alt="101 Okey oyun masası" width="860">

</div>

## Özellikler

- **4 oyunculu masa:** Sen + Kerem (takım 0), Elif + Zeynep (takım 1)
- **Tam kural seti:** 101 açma, çift açma, işleme, okey takası, işlek taş cezası,
  yandan alma kuralları, 6 bitiş türü, 5 elli maç
- **Sürükle-bırak:** ıstakada taşıma, pere/çifte bırakma, çöpe sürükleyerek atma
  (tıkla-seç alternatifi de var)
- **Animasyon:** FLIP tabanlı dağıtım/çekme/atma, `prefers-reduced-motion` desteği
- **Menü + ayarlar:** ana menü, duraklat, maç özeti; oyuncu adı, animasyon hızı,
  hareket azaltma, büyük taş, yüksek kontrast
- **Tamamen offline:** sunucu, CDN, harici kütüphane yok
- **Kalıcı ayarlar:** `localStorage` + bellek içi yedek

## Hızlı başlangıç

1. Repoyu indir (Code → Download ZIP) veya klonla:
   ```bash
   git clone https://github.com/Nawresty/101-okey.git
   ```
2. `patch4dhotfix2/index.html` dosyasını çift tıkla.

Sunucu gerekmez; `file://` üzerinden çalışır. GitHub Pages demosu için üstteki **Oyna** bağlantısını kullan.

## Kontroller

| İşlem | Nasıl |
| --- | --- |
| Taş seçme | Taşa dokun (seçilen taş yuvasından kalkar) |
| Desteden çekme | Ortadaki deste yığınına dokun |
| Yandan taş alma | Yanıp sönen köşe çöpüne dokun |
| Taş atma | Taşı kendi çöpüne sürükle |
| Per açma (≥101) | **Aç** |
| Çift açma (≥5 çift) | **Çift Aç** |
| Taş işleme | **İşle** (o an elde olan taşlar) |
| Per ekleme | Açtıktan sonra **Per Ekle** |
| Geri bırakma | Sol çöpün üstündeki **Geri Bırak** |
| Menü / duraklat | Üst bardaki **☰** |

> Yandan aldığın taşı kullanmadan atamazsın; kullanamıyorsan geri bırak.
> Detaylar: [Kontroller ve kurallar](docs/README-teknik.md)

## Yol haritası

- [x] Temel masa, deste, dağıtım
- [x] Oyun kuralları (101, çift, bitişler, maç)
- [x] Görsel yenileme + FLIP animasyonları
- [x] Geri bildirim, geri alma, yandan-alma kuralları
- [x] Kalıcı test altyapısı + performans ölçümleri
- [x] Ana menü, ayarlar, sürükle-bırak
- [x] 4dhotfix: `dvh` kaynaklı menü sıkışması (Zen/Firefox) düzeltildi
- [x] 4dhotfix2: AdGuard `.menu-btn` çakışması + favicon (v0.4.5)
- [ ] Dizilimden açma + canlı puan (4e)
- [ ] Klavye/odak erişilebilirliği, onboarding (4f)
- [ ] Oturum kaydı / “Devam Et” (4g)

## Proje yapısı

```text
patch4dhotfix2/            Güncel oynanabilir sürüm (index.html, css/, js/)
docs/               Teknik README, kaynak kurallar, ekran görüntüleri
tests/              Playwright test paketi (araçlar repo dışında)
```

Sürüm geçmişi klasör kopyaları yerine **Git etiketleri** ile tutulur (`patch4a`, `patch4b`, …).

## Sürümleme

SemVer (`v0.4.5`, `v0.5.0`, …). Ayrıntı: [docs/SURUMLEME.md](docs/SURUMLEME.md)

## Yayınlama

GitHub Pages kurulumu ve güncelleme komutları: [docs/YAYINLAMA.md](docs/YAYINLAMA.md)

## Geliştirme / test

Testler Playwright + Chromium ister (repo boyutunu şişirmemek için `test-tools/` git dışında):

```bash
PATCH=patch4dhotfix2 ./tests/run.sh
```

## Dokümanlar

- [Teknik README (eski ana README)](docs/README-teknik.md)
- [Kaynak kural dokümanı](docs/kaynak-kurallar.txt)
- `HANDOFF.md`, `YAPILACAKLAR.md`, `KOD-INCELEME.md` — geliştirici notları

## Lisans

[MIT](LICENSE)
