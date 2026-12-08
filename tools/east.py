#!/usr/bin/env python3
"""The eastern region of the world map (art/e1): a newly painted land that continues the home region to the east.
How it was made: the east third of the home map (1/3 scale) was extended to twice the width (art/src/e1/coarse.jpg,
1920x1024), that picture was sharpened to 3840x2048 (art/raw/e1/a.jpg) and its right part cut into 15 windows of 768x512
(art/src/e1/w/w-<x>-<y>.jpg), each sharpened three times to 2304x1536 (art/raw/e1/up/). This script
  - colour-matches the windows to their sources and joins them along soft strips,
  - writes the region as squares art/e1/t/t-<col>-<row>.jpg (1024 px, the last column narrower) and the overview art/e1/lo.jpg,
  - fades the last 288 map pixels of the home region into the new painting (art/rg/t-8-<row>.jpg and art/region-lo.jpg;
    the untouched originals are kept in art/raw/e1/home/), so no seam shows.
Usage: python3 tools/east.py"""
import os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
from hires_match import match
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XS, YS, SW, SH, K, X0 = (1728, 2400, 3072), (0, 384, 768, 1152, 1536), 768, 512, 3, 1728
TW, TH, MARG = SW * K, SH * K, (1920 - X0) * K          # one sharpened window; the strip shared with the home region
W2, H2, SQ, F = (3840 - X0) * K, 2048 * K, 1024, 192
RAW = ROOT + '/art/raw/e1'


def piece(x, y):
    w, h, rows = imgtool.load('%s/up/w-%d-%d.jpg' % (RAW, x, y)); assert (w, h) == (TW, TH), (x, y, w, h)
    return match(rows, imgtool.load('%s/art/src/e1/w/w-%d-%d.jpg' % (ROOT, x, y))[2])


def band(y):
    out, end = None, 0
    for x in XS:
        rows, x0 = piece(x, y), (x - X0) * K
        if out is None: out, end = [bytes(r) for r in rows], x0 + TW; continue
        s = x0 + (end - x0 - F) // 2                       # where the soft strip starts
        for r in range(TH):
            a, b = out[r], rows[r]
            pa, pb = a[s * 3:(s + F) * 3], b[(s - x0) * 3:(s - x0 + F) * 3]
            mix = bytes((pa[j] * (F - j // 3) + pb[j] * (j // 3)) // F for j in range(F * 3))
            out[r] = a[:s * 3] + mix + b[(s - x0 + F) * 3:]
        end = x0 + TW
    return out


out, end = band(YS[0]), TH
for y in YS[1:]:
    b, y0 = band(y), y * K
    s = y0 + (end - y0 - F) // 2
    keep = out[:s]
    for k in range(F):
        a, bb = out[s + k], b[s - y0 + k]
        keep.append(bytes((a[j] * (F - k) + bb[j] * k) // F for j in range(len(a))))
    out, end = keep + b[s - y0 + F:], y0 + TH
    print('band', y, flush=True)
assert len(out) == H2 and len(out[0]) == W2 * 3, (len(out), len(out[0]) // 3)

# the new region's squares and overview
NW = W2 - MARG
os.makedirs(ROOT + '/art/e1/t', exist_ok=True)
for r in range(H2 // SQ):
    for c in range((NW + SQ - 1) // SQ):
        tw = min(SQ, NW - c * SQ)
        imgtool.save('%s/art/e1/t/t-%d-%d.jpg' % (ROOT, c, r), tw, SQ, [row[(MARG + c * SQ) * 3:(MARG + c * SQ + tw) * 3] for row in out[r * SQ:(r + 1) * SQ]], 84)
imgtool.save(RAW + '/full-2x.jpg', NW, H2, [row[MARG * 3:] for row in out], 88)
subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-z', str(H2 // 4), str(NW // 4), RAW + '/full-2x.jpg', '--out', ROOT + '/art/e1/lo.jpg'], check=True, capture_output=True)

# the home region's east edge fades into the new painting
os.makedirs(RAW + '/home', exist_ok=True)
for r in range(H2 // SQ):
    name = 't-8-%d.jpg' % r
    if not os.path.exists(RAW + '/home/' + name): shutil.copy(ROOT + '/art/rg/' + name, RAW + '/home/' + name)
    w, h, real = imgtool.load(RAW + '/home/' + name); assert (w, h) == (SQ, SQ)
    rows = []
    for y in range(SQ):
        a, b = real[y][(SQ - MARG) * 3:], out[r * SQ + y][:MARG * 3]
        rows.append(real[y][:(SQ - MARG) * 3] + bytes((a[j] * (MARG - j // 3) + b[j] * (j // 3)) // MARG for j in range(MARG * 3)))
    imgtool.save(ROOT + '/art/rg/' + name, SQ, SQ, rows, 84)
if not os.path.exists(RAW + '/home/region-lo.jpg'): shutil.copy(ROOT + '/art/region-lo.jpg', RAW + '/home/region-lo.jpg')
imgtool.save(RAW + '/_marg.jpg', MARG, H2, [row[:MARG * 3] for row in out], 90)
subprocess.run(['sips', '-z', str(H2 // 4), str(MARG // 4), RAW + '/_marg.jpg', '--out', RAW + '/_marg-lo.jpg'], check=True, capture_output=True)
w, h, real = imgtool.load(RAW + '/home/region-lo.jpg'); mw, mh, marg = imgtool.load(RAW + '/_marg-lo.jpg'); assert mh == h, (mh, h)
rows = []
for y in range(h):
    a, b = real[y][(w - mw) * 3:], marg[y]
    rows.append(real[y][:(w - mw) * 3] + bytes((a[j] * (mw - j // 3) + b[j] * (j // 3)) // mw for j in range(mw * 3)))
imgtool.save(ROOT + '/art/region-lo.jpg', w, h, rows, 80)
print('art/e1: %d x %d, squares and overview written; home edge faded over %d px' % (NW, H2, MARG))
