#!/usr/bin/env bash
# Kullanim: ./tests/run.sh            (versions/CURRENT)
#           VERSION=v0.4.5 ./tests/run.sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
export VERSION="${VERSION:-$(tr -d '[:space:]' < "$ROOT/versions/CURRENT")}"
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$ROOT/test-tools/browsers}"
export PYTHONPATH="${PYTHONPATH:-$ROOT/test-tools/playwright:$ROOT/test-tools/py-libs}"

if [ ! -d "$ROOT/test-tools/browsers" ]; then
  echo "HATA: test-tools/ bulunamadi."
  echo "Kurulum GEREKIRSE once kullaniciya sorulmalidir (otomatik kurulum yok)."
  exit 2
fi
if [ ! -d "$ROOT/versions/$VERSION" ]; then
  echo "HATA: versions/$VERSION yok"
  exit 2
fi

fail=0
for t in core rack layout menu settings drag qol a11y motion anim pairs rules okey okey2 layoutrule v0581 v0582 v065 perf; do
  echo "########## $t ##########"
  python3 "$HERE/$t.test.py" || fail=$((fail+1))
done
echo "----------------------------------------"
if [ "$fail" -eq 0 ]; then
  echo "TUM PAKETLER GECTI (VERSION=$VERSION)"
else
  echo "$fail PAKET BASARISIZ (VERSION=$VERSION)"
fi
exit "$fail"
