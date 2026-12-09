# Firefox (Playwright) — kurulum ve kullanım

Headless Firefox, Chromium'a ek olarak animasyon/kırpma davranışını doğrulamak
için `test-tools/` içine kuruldu (git dışı).

## Kurulum (tek sefer)

```bash
cd "/path/to/101 okey"
PLAYWRIGHT_BROWSERS_PATH=test-tools/browsers \
PYTHONPATH=test-tools/playwright \
python3 -m playwright install firefox
```

## Çalıştırma

Playwright Firefox, sandbox'ta `/tmp` profili oluşturamadığı için `TMPDIR`
workspace içine verilmelidir:

```python
import os
from playwright.sync_api import sync_playwright

tmp = os.path.abspath('tests/artifacts/fftmp')
os.makedirs(tmp, exist_ok=True)
env = {**os.environ, 'TMPDIR': tmp, 'HOME': tmp}

with sync_playwright() as p:
    b = p.firefox.launch(headless=True, env=env)
    pg = b.new_page(viewport={'width': 1161, 'height': 485})
    ...
```

## Not

- Playwright Firefox **159** (playwright firefox v1572), `test-tools/browsers/firefox-1572`
- Testlerde varsayılan olarak Chromium kullanılır; Firefox yalnız teşhis için
  elle çalıştırılır (her paket iki motorda çalıştırılmıyor — süre nedeniyle).
