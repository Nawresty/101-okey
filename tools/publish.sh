#!/usr/bin/env bash
# Kullanim:
#   tools/publish.sh "mesaj"                 -> commit + push (tag yok)
#   tools/publish.sh v0.5.0 "mesaj"          -> commit + tag + push (Release tetikler)
# KURAL: Sürüm hazırlığı ayrı, push ayrı mesajda yapılır.
set -euo pipefail
cd "$(dirname "$0")/.."

TAG=""
MSG="güncelleme"
if [[ "${1:-}" == v* ]]; then
  TAG="$1"
  MSG="${2:-$TAG}"
elif [ -n "${1:-}" ]; then
  MSG="$1"
fi

if [ -n "$TAG" ]; then
  test -d "versions/$TAG" || { echo "HATA: versions/$TAG yok"; exit 1; }
  CUR="$(tr -d '[:space:]' < versions/CURRENT)"
  [ "$CUR" = "$TAG" ] || { echo "HATA: versions/CURRENT=$CUR (beklenen $TAG)"; exit 1; }
  grep -q "^## \[$TAG\]" CHANGELOG.md || { echo "HATA: CHANGELOG'da $TAG bölümü yok"; exit 1; }
  if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null; then
    echo "HATA: $TAG etiketi zaten var"; exit 1
  fi
fi

git add -A
if git diff --cached --quiet; then
  echo "Değişiklik yok."; exit 0
fi
git commit -m "$MSG"
git push origin main
if [ -n "$TAG" ]; then
  git tag "$TAG"
  git push origin "$TAG"
  echo "Etiket: $TAG (Release + Pages workflow tetiklendi)"
fi
echo "Yayınlandı: $(git rev-parse --short HEAD)"
