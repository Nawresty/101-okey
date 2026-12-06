# Sürümleme (SemVer)

Bu proje **Semantic Versioning 2.0.0** kullanır: `MAJOR.MINOR.PATCH`

- **MAJOR** — geriye uyumsuz büyük değişim / 1.0 yayını
- **MINOR** — yeni faz / kullanıcıya görünür özellik
- **PATCH** — hata düzeltmesi, küçük iyileştirme

`1.0.0` öncesi (`0.x`) sürümler **kararlı öncesi** kabul edilir.

## Eşleme (mevcut ve planlanan)

| Sürüm | Faz | Kapsam |
|---|---|---|
| `v0.3.0` | 3c-5 | Performans, erişilebilirlik, regresyon |
| `v0.4.0` | 4a | Kod incelemesi, kalıcı testler, hata yakalama |
| `v0.4.1` | 4b | Menü, duraklat, onaylar, maç özeti |
| `v0.4.2` | 4c | Ayarlar + kalıcı depolama |
| `v0.4.3` | 4d | Sürükle-bırak çekirdeği |
| `v0.4.4` | 4dhotfix | `dvh` menü sıkışması |
| **`v0.4.5`** | **4dhotfix2** | **AdGuard `.menu-btn` çakışması + favicon** |
| `v0.5.0` | 4e | S1 + G9 + sürükleyerek bitiş + düğme emekliliği |
| `v0.6.0` | 4f | Klavye/odak/a11y, onboarding, portre, UI namespace |
| `v0.7.0` | 4g | Oturum kaydı / “Devam Et” |
| `v0.8.0` | 5 | S2/S3 (işleme limitleri, YZ yandan alma) |
| `v0.9.0` | 5 | S4/D1 (varyantlar, ses) |
| `v0.10.0` | 5 | P1/G2/G4/D2 |
| `v1.0.0` | — | İlk kararlı sürüm |

## Kurallar

1. Her yayın **yeni klasör** alır; eski klasör değiştirilmez.
2. **Yeni faz** → MINOR artar (`v0.5.0`), **düzeltme** → PATCH artar (`v0.5.1`).
3. Git etiketi sürüm numarasıdır: `git tag v0.5.0`.
4. Yayın sırası: **önce sürüm klasörü + test**, kullanıcı incelemesi, **sonra commit/tag/push**.
5. `v1.0.0`’a kadar klasör adı `v0.5.0/` biçiminde; eski `patch*` klasörleri tarihsel arşivdir.
6. GitHub Releases, etiketlerden oluşturulur; release notu `README` değişiklik günlüğünden alınır.
