#!/usr/bin/env python3
"""Turn the master art into the small WebP files the game ships.

  art-src/masters/**/*.png|jpg   ->   public/art/**/*.webp   (same name, same folders)

Masters are the full-quality originals and are never deployed. Run this after
adding or changing a master:

  python tools/build-art.py          # only files that are new or changed
  python tools/build-art.py --force  # rebuild everything

Then run `node tools/build-sw.mjs` so the offline file list picks up the change.
"""
from pathlib import Path
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MASTERS = ROOT / "art-src" / "masters"
OUT = ROOT / "public" / "art"

# Sprites with see-through edges need a little more quality than full-frame paintings.
QUALITY_SPRITE = 86
QUALITY_PAINTING = 74


def has_alpha(im):
    if im.mode in ("RGBA", "LA"):
        return im.getchannel("A").getextrema()[0] < 255
    return im.mode == "P" and "transparency" in im.info


def build(src, dest):
    im = Image.open(src)
    dest.parent.mkdir(parents=True, exist_ok=True)
    if has_alpha(im):
        im.convert("RGBA").save(dest, "WEBP", quality=QUALITY_SPRITE, alpha_quality=92, method=6)
    else:
        im.convert("RGB").save(dest, "WEBP", quality=QUALITY_PAINTING, method=6)


def main():
    force = "--force" in sys.argv
    before = after = built = 0
    for src in sorted(MASTERS.rglob("*")):
        if src.suffix.lower() not in (".png", ".jpg", ".jpeg"):
            continue
        dest = (OUT / src.relative_to(MASTERS)).with_suffix(".webp")
        if force or not dest.exists() or dest.stat().st_mtime < src.stat().st_mtime:
            build(src, dest)
            built += 1
        before += src.stat().st_size
        after += dest.stat().st_size
    print(f"built {built} file(s); masters {before/1e6:.1f} MB -> shipped {after/1e6:.1f} MB")


if __name__ == "__main__":
    main()
