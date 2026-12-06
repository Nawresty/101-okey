# versions/

Oynanabilir sürümler. Her sürüm kendi klasöründe **tam ve bağımsız** bir kopyadır.

```
versions/
├── CURRENT      # tek satır: yayındaki sürüm (örn. v0.4.6)
├── v0.4.5/
└── v0.4.6/
```

## Kurallar

- Yeni sürüm **yeni klasör** açar; eskisinin üzerine yazılmaz.
- `CURRENT` dosyası GitHub Pages’in hangi sürümü yayınlayacağını belirler.
- Sürüm numarası [SemVer](https://semver.org/lang/tr/): `MAJOR.MINOR.PATCH`.
- Değişiklik listesi: [`../CHANGELOG.md`](../CHANGELOG.md)
- Sürümleme ve yayın akışı: [`../docs/YAYINLAMA.md`](../docs/YAYINLAMA.md)

## Klasör içeriği

| Dosya | Açıklama |
|---|---|
| `index.html` | Oyunun giriş noktası (çift tıkla açılır) |
| `css/` | 24 stil dosyası (kaskad sırası korunur) |
| `js/engine/` | Saf oyun mantığı (`window.OkeyEngine`, 37 anahtar) |
| `js/game/` | Arayüz katmanı (`window.OkeyGame`) |
| `favicon.*`, `apple-touch-icon.png` | Simgeler |

> Eski `patch*` klasörleri burada değil, [`../arsiv/`](../arsiv/) altındadır.
