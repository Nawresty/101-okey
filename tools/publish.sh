#!/usr/bin/env bash
# Kullanim:
#   tools/publish.sh                 -> commit + push
#   tools/publish.sh patch4e "4e: S1 + G9 + bitis"  -> commit + tag + push
set -euo pipefail
cd "$(dirname "$0")/.."

TAG="${1:-}"
MSG="${2:-güncelleme}"

git add -A
if git diff --cached --quiet; then
  echo "Değişiklik yok."
  exit 0
fi

git commit -m "$MSG"
if [ -n "$TAG" ]; then
  git tag -f "$TAG"
fi

git push origin main
if [ -n "$TAG" ]; then
  git push origin "$TAG" --force
  echo "Etiket: $TAG"
fi
echo "Yayınlandı: $(git rev-parse --short HEAD)"
