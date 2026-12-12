<div align="center">

# 101 Okey

**Tarayıcıda çift tıkla oynanan, 4 oyunculu (1 insan + 3 YZ) 101 Okey.**
Saf HTML + CSS + JavaScript · bağımlılıksız · mobil yatay odaklı

[![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-f7df1e?logo=javascript&logoColor=000)](versions/v0.6.58.1/js)
[![Bağımlılık](https://img.shields.io/badge/dependencies-0-brightgreen)](versions/v0.6.58.1/index.html)
[![Lisans](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Sürüm](https://img.shields.io/badge/s%C3%BCr%C3%BCm-v0.6.58.1-2ea043)](CHANGELOG.md)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-2ea043)](https://nawresty.github.io/101-okey/)

[**Oyna**](https://nawresty.github.io/101-okey/) · [Sürüm notları](CHANGELOG.md) · [Kurallar](docs/KURALLAR.txt) · [Teknik doküman](docs/TEKNIK.md)

<img src="docs/screenshots/oyun.png" alt="101 Okey oyun masası" width="860">

</div>

## Özellikler

- **4 oyunculu masa:** Sen + Kerem (takım 0), Elif + Zeynep (takım 1)
- **Tam kural seti:** 101 açma, çift açma, işleme, okey takası, işlek taş cezası,
  yandan alma kuralları, bitiş türleri, 5 elli maç
- **Sürükle-bırak:** ıstakada taşıma, pere/çifte bırakma, çöpe sürükleyerek atma
  (tıkla-seç alternatifi de var)
- **Animasyon:** FLIP tabanlı dağıtım/çekme/atma, `prefers-reduced-motion` desteği
- **Menü + ayarlar:** ana menü, duraklat, maç özeti; oyuncu adı, animasyon hızı,
  hareket azaltma, büyük taş, yüksek kontrast
- **Dizilimden açma + canlı puan:** ıstakada 101'e ulaşınca `Aç`; başlıkta `87 / 101`
- **Tamamen offline:** sunucu, CDN, harici kütüphane yok
- **Kalıcı ayarlar:** `localStorage` + bellek içi yedek

## Hızlı başlangıç

1. Repoyu indir (Code → Download ZIP) veya klonla:
   ```bash
   git clone https://github.com/Nawresty/101-okey.git
   ```
2. `versions/v0.6.58.1/index.html` dosyasını çift tıkla.

Sunucu gerekmez; `file://` üzerinden çalışır. Tek tıkla denemek için üstteki **Oyna** bağlantısı.

## Kontroller

| İşlem | Nasıl |
| --- | --- |
| Taş seçme | Taşa dokun (seçilen taş yuvasından kalkar) |
| Desteden çekme | Ortadaki deste yığınına dokun |
| Yandan taş alma | Yanıp sönen köşe çöpüne dokun |
| Taş atma | Taşı kendi çöpüne sürükle (son taş = bitiş) |
| Per açma (≥101) | **Aç** |
| Çift açma (≥5 çift) | **Çift Aç** |
| Taş işleme | **İşle** (o an elde olan taşlar) |
| Per ekleme | Açtıktan sonra **Per Ekle** |
| Geri bırakma | Sol çöpün üstündeki **Geri Bırak** |
| Menü / duraklat | Üst bardaki **☰** |

> Yandan aldığın taşı kullanmadan atamazsın; kullanamıyorsan geri bırak.
> Ayrıntılı kurallar: [docs/TEKNIK.md](docs/TEKNIK.md)

## Sürüm arşivi

Eski sürümler **hem yerelde hem GitHub’da** `arsiv/` altında saklanır.
Tam liste ve açıklamalar: [`arsiv/README.md`](arsiv/README.md)

| Dönem | Klasörler |
|---|---|
| 1–2 | `patch1`, `patch2`, `patch2a`, `patch2b` |
| 3a–3b | `patch3a` … `patch3bhotfix`, `patch3bref1/2` |
| 3c | `patch3c1`, `patch3c2a/b`, `patch3c3`, `patch3c4`, `patch3c5` |
| 4a–4d | `patch4a` … `patch4dhotfix` |
| Güncel | [`versions/v0.6.58.1`](versions/v0.6.58.1) + [etiketler](https://github.com/Nawresty/101-okey/tags) |

> Arşiv klasörleri tarihseldir; güncel kuralları/iyileştirmeleri içermez.
> Canlı demo yalnızca güncel sürümdür.

## Proje yapısı

```text
versions/          Sürüm klasörleri (CURRENT + vX.Y.Z)
docs/              Teknik doküman, kurallar, yayın kılavuzu, arşiv notları
arsiv/             patch1 … patch4dhotfix (online yedek)
tests/             Playwright test paketi
tools/             publish.sh, release_notes.py
.github/workflows/ Pages + Release
```

## Geliştirme / test

Testler Playwright + Chromium ister (repo boyutunu şişirmemek için `test-tools/` git dışında):

```bash
VERSION=v0.6.58.1 ./tests/run.sh
```

## Dokümanlar

- [Teknik doküman](docs/TEKNIK.md)
- [Kaynak kural dokümanı](docs/KURALLAR.txt)
- [Sürümleme ve yayınlama](docs/YAYINLAMA.md)
- [Yol haritası](ROADMAP.md)
- [Değişiklik günlüğü](CHANGELOG.md)
- [Devralan ajan notları](docs/HANDOFF.md)

## Lisans

[MIT](LICENSE)
