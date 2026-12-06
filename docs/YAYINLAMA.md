# Sürümleme ve Yayınlama

## SemVer

`MAJOR.MINOR.PATCH` — `1.0.0` öncesi kararlı öncesi.

- **Yeni faz** → MINOR (`v0.5.0`)
- **Düzeltme** → PATCH (`v0.5.1`)
- **Geriye uyumsuz** → MAJOR / `v1.0.0`

| Sürüm | Faz |
|---|---|
| v0.3.0 | 3c-5 |
| v0.4.0 – v0.4.3 | 4a – 4d |
| v0.4.4 / v0.4.5 | 4dhotfix / 4dhotfix2 |
| **v0.4.6** | depo düzeni + release otomasyonu |
| v0.5.0 | 4e |
| v0.6.0 | 4f |
| v0.7.0 | 4g |
| v0.8.0+ | Aşama 5 |
| v1.0.0 | ilk kararlı |

## Klasör kuralı

```
versions/
├── CURRENT       # tek satır: v0.4.6
├── v0.4.5/
└── v0.4.6/
```

- Her sürüm **yeni klasör**; eski klasör değiştirilmez.
- `versions/CURRENT` yayındaki sürümü belirler; Pages onu köke kopyalar.
- Eski `patch*` klasörleri `arsiv/` altında salt arşivdir.

## Yayın akışı (kural)

1. `versions/vX.Y.Z/` hazırlanır, `versions/CURRENT` güncellenir.
2. `CHANGELOG.md` içine `## [vX.Y.Z]` bölümü yazılır.
3. `VERSION=vX.Y.Z ./tests/run.sh` → tüm paketler geçer.
4. **Dur.** Kullanıcı sürümü inceler.
5. Onay sonrası **ayrı mesajda**: commit + tag + push.
6. Tag push → `release.yml` otomatik Release + oynanabilir zip üretir;
   `pages.yml` siteyi günceller.

> **Kural:** Yeni sürüm ile `git push` asla aynı mesajda yapılmaz.

## GitHub Pages

- Kaynak: `versions/CURRENT`
- Kök URL doğrudan oyunu açar (yönlendirme yok).
- `versions/` ve `arsiv/` Pages’e kopyalanmaz.

## Release (Assets)

`v*` etiketinde:

```
Assets
├── okey-vX.Y.Z.zip        oynanabilir paket (index.html + css/ + js/ + favicon)
├── Source code (zip)      GitHub otomatik
└── Source code (tar.gz)   GitHub otomatik
```

- Release notu `CHANGELOG.md`’deki ilgili bölümden üretilir.
- Not yoksa workflow **fail** eder.
- `v0.4.5` yalnızca etiket olarak kaldı; eski sürümler için gerekirse elle Release açılır.

## Yerel yayın yardımcısı

```bash
tools/publish.sh v0.5.0 "4e: S1 + G9 + sürükleyerek bitiş"
```

Betik sürüm klasörünü, CURRENT ve CHANGELOG bölümünü doğrular; commit + tag + push yapar.

## Yetki

- Push: SSH deploy key (`agent-push`, write).
- Anahtar: `.deploy/id_ed25519` (git dışı, 600).
- Geri alma: etiketler, `git revert`, GitHub Releases geçmişi.
