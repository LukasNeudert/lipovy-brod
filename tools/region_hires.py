#!/usr/bin/env python3
"""Double-resolution region map, cut into squares.
The 4608x3072 map (art/raw/region-huge.jpg) was sharpened in 25 overlapping 1536x1024 windows (x 0..3072 step 768,
y 0..2048 step 512), each upscaled to 3072x2048:
  - the 16 windows touching the sea in the west / the mountains in the north: art/raw/up/rg2/r-<x>-<y>.jpg (source art/raw/src/rg2)
  - the 9 windows of the older, smaller map: art/raw/up/rg/r-<x-1536>-<y-1024>.jpg (source art/raw/src/rg)
Each window is colour-matched to its source, the windows are joined along narrow strips, and the result is written as
1024x1024 squares art/rg/t-<col>-<row>.jpg (the game loads only the ones in view) plus a soft overview art/region-lo.jpg."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
from hires_match import match
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XS, YS, TW, TH, F = range(0, 3073, 768), range(0, 2049, 512), 3072, 2048, 96
W2, H2, SQ = 9216, 6144, 1024


def piece(x, y):
    fix = 'art/raw/up/rgfix/n-%d-%d.jpg' % (x, y)   # windows repainted later (the horizon band in the north-west) win over the first set
    if os.path.exists(ROOT + '/' + fix):
        w, h, rows = imgtool.load(ROOT + '/' + fix); assert (w, h) == (TW, TH), (x, y, w, h)
        return match(rows, imgtool.load('%s/art/raw/src/rg2/n-%d-%d.jpg' % (ROOT, x, y))[2])
    if x >= 1536 and y >= 1024: up, src = 'art/raw/up/rg/r-%d-%d.jpg' % (x - 1536, y - 1024), 'art/raw/src/rg/r-%d-%d.jpg' % (x - 1536, y - 1024)
    else: up, src = 'art/raw/up/rg2/r-%d-%d.jpg' % (x, y), 'art/raw/src/rg2/r-%d-%d.jpg' % (x, y)
    w, h, rows = imgtool.load(ROOT + '/' + up)
    assert (w, h) == (TW, TH), (x, y, w, h)
    return match(rows, imgtool.load(ROOT + '/' + src)[2])


def band(y):
    """One row of windows joined side by side -> list of full-width rows."""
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
    print('band', y, flush=True)
assert len(out) == H2 and len(out[0]) == W2 * 3, (len(out), len(out[0]))
os.makedirs(ROOT + '/art/rg', exist_ok=True)
for r in range(H2 // SQ):
    for c in range(W2 // SQ):
        rows = [row[c * SQ * 3:(c + 1) * SQ * 3] for row in out[r * SQ:(r + 1) * SQ]]
        imgtool.save('%s/art/rg/t-%d-%d.jpg' % (ROOT, c, r), SQ, SQ, rows, 84)
subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-z', '1536', '2304', ROOT + '/art/raw/region-huge.jpg',
                '--out', ROOT + '/art/region-lo.jpg'], check=True, capture_output=True)
print('art/rg: %d squares, art/region-lo.jpg' % ((H2 // SQ) * (W2 // SQ)))
