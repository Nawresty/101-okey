"""Ortak test yardimcilari. PATCH env ile surum secilir."""
import os
import sys
from pathlib import Path

PATCH = os.environ.get('PATCH', 'patch4a')
ROOT = Path(__file__).resolve().parents[2]

# 4b oncesi: araclar artik proje icinde (test-tools/). /tmp bagimliligi YOK.
TOOLS = ROOT / 'test-tools'
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', str(TOOLS / 'browsers'))
for _p in (TOOLS / 'playwright', TOOLS / 'py-libs'):
    if _p.exists() and str(_p) not in sys.path:
        sys.path.insert(0, str(_p))

BASE_URL = (ROOT / PATCH / 'index.html').as_uri()
URL = BASE_URL + '?debug=1'

RES = []

def chk(label, cond, extra=""):
    print(f"  {'OK ' if cond else 'XX '} {label}{(' -> ' + str(extra)) if extra else ''}")
    RES.append(bool(cond))
    return bool(cond)
