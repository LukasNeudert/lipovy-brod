#!/usr/bin/env python3
"""Double-resolution region map. Joins the nine overlapping upscaled pieces art/raw/up/rg/r-<x>-<y>.jpg
(3072x2048 each, made from the 1536x1024 windows in art/src/rg) into art/region.jpg (6144x4096).
Each piece is colour-matched to its original first; pieces meet along narrow strips so nothing doubles."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
from hires_match import match
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = ROOT + '/art/raw/up/rg'
XS, YS, TW, TH, F = (0, 768, 1536), (0, 512, 1024), 3072, 2048, 96


def piece(x, y):
    w, h, rows = imgtool.load('%s/r-%d-%d.jpg' % (UP, x, y))
    assert (w, h) == (TW, TH), (x, y, w, h)
    return match(rows, imgtool.load('%s/art/src/rg/r-%d-%d.jpg' % (ROOT, x, y))[2])


def band(y):
    """One row of three pieces joined side by side -> list of 6144-wide rows."""
    tiles = [(x * 2, piece(x, y)) for x in XS]
    out = []
    for r in range(TH):
        row = bytearray(tiles[0][1][r]); end = TW
        for x0, rows in tiles[1:]:
            b = rows[r]; s = (x0 + end) // 2 - F // 2
            a = row[s * 3:(s + F) * 3]; bb = b[(s - x0) * 3:(s - x0 + F) * 3]
            mix = bytes((a[j] * (F - j // 3) + bb[j] * (j // 3)) // F for j in range(F * 3))
            row = row[:s * 3] + mix + b[(s - x0 + F) * 3:]; end = x0 + TW
        out.append(bytes(row))
    return out


out = band(YS[0]); end = TH
for y in YS[1:]:
    b = band(y); y0 = y * 2; s = (y0 + end) // 2 - F // 2
    keep = out[:s]
    for k in range(F):
        a, bb = out[s + k], b[s - y0 + k]
        keep.append(bytes((a[j] * (F - k) + bb[j] * k) // F for j in range(len(a))))
    out = keep + b[s - y0 + F:]; end = y0 + TH
assert len(out) == 4096 and len(out[0]) == 6144 * 3, (len(out), len(out[0]))
imgtool.save(ROOT + '/art/region.jpg', 6144, 4096, out, 84)
print('art/region.jpg 6144x4096')
