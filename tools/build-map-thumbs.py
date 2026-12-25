#!/usr/bin/env python3
"""Make the small square pictures the Level Map shows at each story stop.

  public/art/<scene painting>.webp   ->   public/art/map/<level key>.webp

The scene paintings are 1280x720 and 100-200 KB each; the map needs ten at once, so it gets
its own small crops instead. Each row of STOPS names the painting that best says "this is
the story", and where in it to look: the centre of the crop (0..1 across, 0..1 down) and how
much of the painting's height the crop takes (1 = full height).

  python -I tools/build-map-thumbs.py

Then run `node tools/build-sw.mjs` so the offline file list picks up the change. When a
story is added, add its row here; the map shows a plain coloured stop until it has one.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public" / "art"
OUT = ART / "map"
SIZE = 320  # shown at up to about 180 CSS px across, so sharp on a 2x screen
QUALITY = 68

#  level key   painting       cx    cy    part of height
STOPS = [
    ("eden", "eden-3", 0.50, 0.50, 1.00),
    ("noah", "sc-noah-3", 0.47, 0.52, 1.00),
    ("abr", "sc-abr-3", 0.40, 0.55, 0.90),
    ("joseph", "sc-joseph-1", 0.37, 0.50, 0.95),
    ("redsea", "sc-sea-3", 0.50, 0.50, 1.00),
    ("jericho", "sc-jericho-1", 0.52, 0.45, 0.95),
    ("david", "sc-david-4", 0.30, 0.50, 0.95),
    ("daniel", "sc-daniel-3", 0.50, 0.55, 0.90),
    ("jonah", "sc-jonah-2", 0.55, 0.50, 0.90),
    ("beth", "sc-beth-3", 0.62, 0.50, 0.95),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for key, painting, cx, cy, part in STOPS:
        im = Image.open(ART / f"{painting}.webp").convert("RGB")
        w, h = im.size
        side = round(h * part)
        left = min(max(0, round(cx * w - side / 2)), w - side)
        top = min(max(0, round(cy * h - side / 2)), h - side)
        thumb = im.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS)
        dest = OUT / f"{key}.webp"
        thumb.save(dest, "WEBP", quality=QUALITY, method=6)
        total += dest.stat().st_size
        print(f"{dest.relative_to(ROOT).as_posix():28} {dest.stat().st_size / 1024:5.1f} KB")
    print(f"{len(STOPS)} thumbnails, {total / 1024:.0f} KB in all")


if __name__ == "__main__":
    main()
