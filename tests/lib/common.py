"""Ortak test yardimcilari. VERSION env ile surum secilir."""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

VERSION = os.environ.get('VERSION', '').strip()
if not VERSION:
    VERSION = (ROOT / 'versions' / 'CURRENT').read_text(encoding='utf-8').strip()
if not VERSION.startswith('v'):
    VERSION = 'v' + VERSION

BASE_URL = (ROOT / 'versions' / VERSION / 'index.html').as_uri()
URL = BASE_URL + '?debug=1'

# Test araclari proje icinde (test-tools/); /tmp bagimliligi yok.
TOOLS = ROOT / 'test-tools'
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', str(TOOLS / 'browsers'))
for _p in (TOOLS / 'playwright', TOOLS / 'py-libs'):
    if _p.exists() and str(_p) not in sys.path:
        sys.path.insert(0, str(_p))

RES = []


def chk(label, cond, extra=""):
    print(f"  {'OK ' if cond else 'XX '} {label}{(' -> ' + str(extra)) if extra else ''}")
    RES.append(bool(cond))
    return bool(cond)


# v0.6.0: ilk kullanım rehberi testleri bloke etmesin
ONB_DONE = "try { localStorage.setItem('okey.onboarding.v1', 'done'); } catch (e) {}"


def dismiss_onboarding(page):
    """Rehberi kalıcı olarak kapatılmış say (init script)."""
    page.add_init_script(ONB_DONE)
    return page
