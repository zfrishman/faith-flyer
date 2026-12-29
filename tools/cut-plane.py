#!/usr/bin/env python3
"""Cut a painted plane out of its paper and save it as a master.

  python tools/cut-plane.py <picture> <name>     ->   art-src/masters/<name>.png

The paper is taken away from the outside in, so pale paint inside the plane (a highlight, a
white blossom) stays. Loose pieces (drifting leaves, sparkles) are kept; specks of paper
grain are not. Run tools/build-art.py afterwards to ship it as WebP.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

MASTERS = Path(__file__).resolve().parents[1] / "art-src" / "masters"
SPECK = 40  # loose pieces smaller than this many pixels are paper grain


def cut(src, name):
    im = Image.open(src).convert("RGB")
    a = np.asarray(im).astype(int)
    # The paper's colour is what the four corners are.
    c = 12
    paper = np.median(
        np.concatenate([a[:c, :c], a[:c, -c:], a[-c:, :c], a[-c:, -c:]]).reshape(-1, 3), axis=0
    )
    near = np.abs(a - paper).max(axis=2) < 22
    # Only paper joined to the picture's edge is background.
    lab, _ = ndimage.label(near)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    back = np.isin(lab, edge[edge > 0])
    ink = ~back
    pieces, n = ndimage.label(ink)
    sizes = ndimage.sum(ink, pieces, range(1, n + 1))
    ink = np.isin(pieces, [i + 1 for i, s in enumerate(sizes) if s >= SPECK])
    # One pixel off the rim takes the paper's halo with it; a slight blur softens the edge.
    ink = ndimage.binary_erosion(ink)
    alpha = Image.fromarray((ink * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.7))
    out = im.convert("RGBA")
    out.putalpha(alpha)
    out = out.crop(out.getbbox())
    dest = MASTERS / f"{name}.png"
    out.save(dest, "PNG", optimize=True)
    print(f"{dest.name}: {out.size}, {out.height / out.width:.0%} as tall as long")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    cut(sys.argv[1], sys.argv[2])
