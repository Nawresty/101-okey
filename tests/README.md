# tests/

Playwright tabanlı uçtan uca testler. Tarayıcıda gerçek oyunu açar, DOM/state ölçer.

## Çalıştırma

```bash
# versions/CURRENT neyse onu test eder
./tests/run.sh

# belirli sürüm
VERSION=v0.4.5 ./tests/run.sh
```

Araçlar (`playwright`, Chromium, `tinycss2`, `esprima`) **`../test-tools/`** içindedir ve
git’e girmez (458 MB). Yoksa **otomatik kurulum yapılmaz**; kullanıcıya sorulur.

## Paketler

| Dosya | Kapsam |
|---|---|
| `core.test.py` | Kurallar/akış: dağıtım, açma, çift, İşle/Geri Al, yandan-alış, deste sonu, hata yakalama |
| `layout.test.py` | 8 ekran boyutu: taşma yok, 416 masa yuvası, 34 ıstaka yuvası |
| `menu.test.py` | Ana menü, duraklat, onaylar, maç özeti, **AdGuard kuralı regresyonu** |
| `settings.test.py` | Depolama, oyuncu adı, hız, hareket, kontrast, bozuk depo, büyük taş |
| `drag.test.py` | Sürükle-bırak: reorder, per, çift, çöp, geri bırak, iptal, dokunma |
| `rack.test.py` | v0.5.0: dizilimden açma (S1), canlı puan (G9), sürükleyerek bitiş, düğme emekliliği |
| `a11y.test.py` | v0.6.0: seçim, touch-action, bağlam menüsü, klavye, odak tuzağı, aria-live, namespace, portre, rehber (35 kontrol) |
| `motion.test.py` | v0.6.1–3: OS reduce kapamaz, yandan alma, tekrar sıçrama yok, **paint tetikleyen animasyon yok**, `?diag=1` |
| `anim.test.py` | **v0.6.51:** filtresiz animasyon bütçesi — hayalet, finite/infinite, **alt sınır**, kırpma (hit-test), hedef, sızıntı, model bütünlüğü |
| `qol.test.py` | **v0.6.54:** toleranslı bırakma, dokunarak alma/atma, buton yerleşimi |
| `okey.test.py` | **v0.6.56:** okey çift olarak, işlek anında, Per Ekle dizilime bakar |
| `okey2.test.py` | **v0.6.57:** sahte okey wild, seri perlerde sıralı diziliş |
| `layoutrule.test.py` | **v0.6.58:** çift indirme dizilime bağlı, İşle ≠ Per Ekle |
| `rules.test.py` | **v0.6.53:** çift açan yön başına 2 taş, per indirme yasağı, okey cezası (rakip/takım) |
| `v0581.test.py` | **v0.6.58.1:** S1, E26, B25, B6, B1, B2, B3, B8, U1, metinler (28) |
| `v0582.test.py` | **v0.6.58.2:** kancalar, YZ eşitliği, ölü CSS/JS, sabitler, diag (22) |
| `v065.test.py` | v0.6.5: kırpma yok, meld yeniden kurulmuyor, uçan taş z-index, tam ekran, diag |
| `perf.test.py` | 60 FPS, uzun animasyon zinciri, CPU throttle 4×, uygulama 'azalt' modu |

Ortak yardımcılar: [`lib/common.py`](lib/common.py) (`VERSION`, `BASE_URL`, `chk`).

Performans ölçümü (test değil, araç):

```bash
taskset -c 0 python3 tests/bench.py v0.6.4 6          # render + layout/style/script
taskset -c 0 python3 tests/bench_repaint.py v0.6.4 4  # tam ekran repaint (en kötü durum)
taskset -c 0 python3 tests/bench_paint.py v0.6.4 4    # bölge bazlı boyama
taskset -c 0 python3 tests/bench_gameplay.py v0.6.4 4 # gerçek oyun akışı, 400 kare
```
Tek çekirdek + N× yavaşlatmada ölçer. `bench_repaint`, cihazın "tüm ekran
boyanırsa kaç ms" sorusunu yanıtlar — mobil jank'in asıl göstergesi.

## Çıktılar

Ekran görüntüleri `tests/artifacts/` altına yazılır (git dışı).
Vitrin görselleri kalıcı olarak [`../docs/screenshots/`](../docs/screenshots/) altındadır.
