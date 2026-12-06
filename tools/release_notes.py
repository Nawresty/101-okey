#!/usr/bin/env python3
"""CHANGELOG.md icinden surum bolumunu cikarir (Release notu)."""
import re
import sys
from pathlib import Path


def main() -> int:
    if len(sys.argv) != 2:
        print("Kullanim: tools/release_notes.py vX.Y.Z", file=sys.stderr)
        return 2
    tag = sys.argv[1].strip()
    if not tag.startswith("v"):
        tag = "v" + tag
    root = Path(__file__).resolve().parents[1]
    text = (root / "CHANGELOG.md").read_text(encoding="utf-8")
    pattern = re.compile(
        r"^## \[" + re.escape(tag) + r"\][^\n]*\n(.*?)(?=^## \[|\Z)",
        re.MULTILINE | re.DOTALL,
    )
    match = pattern.search(text)
    if not match:
        print(f"HATA: CHANGELOG.md icinde [{tag}] bolumu yok", file=sys.stderr)
        return 1
    body = match.group(1).strip()
    if not body:
        print(f"HATA: [{tag}] bolumu bos", file=sys.stderr)
        return 1
    print(f"## {tag}\n\n{body}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
