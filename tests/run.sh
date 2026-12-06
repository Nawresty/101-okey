#!/usr/bin/env bash
# Kullanim: PATCH=patch4a ./tests/run.sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
export PATCH="${PATCH:-patch4a}"
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$ROOT/test-tools/browsers}"
export PYTHONPATH="${PYTHONPATH:-$ROOT/test-tools/playwright:$ROOT/test-tools/py-libs}"

if [ ! -d "$ROOT/test-tools/browsers" ]; then
  echo "HATA: test-tools/ bulunamadi."
  echo "Kurulum GEREKIRSE once kullaniciya sorulmalidir (otomatik kurulum yok)."
  exit 2
fi
fail=0
for t in core layout menu settings drag perf; do
  echo "########## $t ##########"
  python3 "$HERE/$t.test.py" || fail=$((fail+1))
done
echo "----------------------------------------"
if [ "$fail" -eq 0 ]; then echo "TUM PAKETLER GECTI (PATCH=$PATCH)"; else echo "$fail PAKET BASARISIZ (PATCH=$PATCH)"; fi
exit "$fail"
