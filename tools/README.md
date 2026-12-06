# tools/

Yayın ve paketleme yardımcıları. Hepsi Python 3 / Bash; harici bağımlılık yok.

| Betik | Görev | Kullanım |
|---|---|---|
| [`publish.sh`](publish.sh) | Sürüm doğrula → commit → tag → push | `tools/publish.sh v0.5.0 "4e: ..."` |
| [`release_notes.py`](release_notes.py) | `CHANGELOG.md`’den sürüm bölümünü çıkarır | `python3 tools/release_notes.py v0.5.0` |
| [`package.py`](package.py) | Sürüm klasörünü oynanabilir zip’e paketler | `python3 tools/package.py v0.5.0` |

## `publish.sh` ön kontrolleri

1. `versions/<tag>` var mı
2. `versions/CURRENT` bu sürümü gösteriyor mu
3. `CHANGELOG.md` içinde `## [<tag>]` bölümü var mı
4. Etiket daha önce atılmış mı

Herhangi biri başarısızsa **hiçbir şey yapmaz**.

> **Kural:** Sürüm hazırlığı ile `git push` ayrı adımlardır.
> Önce sürüm hazırlanır, kullanıcı inceler, sonra yayınlanır.

Bu betikler GitHub Actions içinde de kullanılır:
[`../.github/workflows/release.yml`](../.github/workflows/release.yml)
