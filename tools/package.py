#!/usr/bin/env python3
"""versions/<tag> klasorunu oynanabilir zip'e paketler."""
import sys
import zipfile
from pathlib import Path


def main() -> int:
    if len(sys.argv) != 2:
        print("Kullanim: tools/package.py vX.Y.Z", file=sys.stderr)
        return 2
    tag = sys.argv[1].strip()
    if not tag.startswith("v"):
        tag = "v" + tag
    root = Path(__file__).resolve().parents[1]
    src = root / "versions" / tag
    if not src.is_dir():
        print(f"HATA: {src} yok", file=sys.stderr)
        return 1
    out_dir = root / "dist"
    out_dir.mkdir(exist_ok=True)
    out = out_dir / f"okey-{tag}.zip"
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
        for path in sorted(src.rglob("*")):
            if path.is_file():
                zf.write(path, path.relative_to(src).as_posix())
    print(f"{out} ({out.stat().st_size} bayt)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
