# Yol Haritası

Sürüm geçmişi: [`CHANGELOG.md`](CHANGELOG.md) · Eski sürümler: [`arsiv/`](arsiv/)
Sürümleme ve yayın: [`docs/YAYINLAMA.md`](docs/YAYINLAMA.md)

## Durum

| Aşama | Durum |
|---|---|
| 1–2 — Masa + kurallar | ✅ |
| 3 — Görsel yenileme, animasyon, performans | ✅ |
| 4a — Kod incelemesi + kalıcı testler | ✅ |
| 4b — Menü, duraklat, maç özeti | ✅ |
| 4c — Ayarlar + depolama | ✅ |
| 4d — Sürükle-bırak | ✅ |
| 4dhotfix / 4dhotfix2 — dvh + AdGuard/favicon | ✅ |
| 4e — Dizilimden açma + canlı puan + bitiş | ✅ |
| 4f — Cila + erişilebilirlik | ⏳ sıradaki |
| 4g — Oturum kaydı | ⏳ |
| 5 — Kalan detaylar | ⏳ |

## 4e — v0.5.0 ✅

- [x] **S1:** Açma/puanlama ıstaka düzeninden (`readRackClusters` → `validateMeld`)
- [x] **G9:** `status` yanında canlı puan (“87 / 101”)
- [x] Son taşı çöpe sürükleyince bitiş
- [x] `Bitir` / `Taş At` düğmelerini kaldır (bağlamsal **Geri Al** kalır)

## 4f — v0.6.0

- [ ] Klavye ile ıstaka gezinme + kısayollar
- [ ] Modal odak tuzağı, `aria-live`, kontrast ölçümü
- [ ] İlk açılış rehberi (onboarding)
- [ ] Portre “telefonu yatay çevir” katmanı
- [ ] **UI namespace:** tüm sınıf/ID’leri `okey-` önekiyle yeniden adlandır
      (AdGuard/jenerik filtre çakışmalarına karşı; `HANDOFF` R26)
- [ ] AdGuard’a `.menu-btn` kuralı için yanlış pozitif bildirimi

## 4g — v0.7.0

- [ ] Oyun durumu serileştirme + otomatik kayıt (her hamle + çıkış)
- [ ] Menüde “Devam Et”; bozuk kayıt → gizle

## Aşama 5

- [ ] **S2** işleme limitleri (tek uç 2 / iki uç 3)
- [ ] **S3** YZ yandan taş alma
- [ ] **S4** varyantlar (katlamalı 101, devam atma, 12-13-1, kafa atma)
- [ ] **D1** ses efektleri (`audio.js`, WebAudio)
- [ ] **P1** portre uyarısı
- [ ] **G2** sahte okey görsel ayrımı (kullanıcıya sor)
- [ ] **G3** köşe çöp mesafesi ince ayarı (kullanıcıya sor)
- [ ] **G4** işleme ipucu rozeti (düşük öncelik)
- [ ] **D2** kullanıcının bildirdiği kural eksikleri (maddeler bekleniyor)

## Kullanıcıya sorulacaklar

1. D2 kural eksikleri neler?
2. G2 ★ ayrımı yeterli mi?
3. G3 çöp mesafesi ince ayarı isteniyor mu?

## Teknik borç / notlar

- `versions/CURRENT` her yayında güncellenir; Pages oradan beslenir.
- Release notu `CHANGELOG.md` bölümünden üretilir; bölüm yoksa yayın durur.
- `v0.4.5` etiketi Release’siz; gerekirse elle oluşturulur.
