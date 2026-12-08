#!/usr/bin/env python3
"""New regions of the world map, each a newly painted land that continues its neighbour to the east or west (2880 x 3072 map pixels).
How one is made (NAME = e2, w1, ...):
  ctx      cut the neighbour's nearest 2880 map pixels at 1/3 scale -> art/src/NAME/ctx.jpg (960x1024); an image model then extends it
           to twice the width (art/src/NAME/coarse.jpg, 1920x1024; the new land is the right half for an eastern region, the left half
           for a western one) and sharpens that to 3840x2048 (art/raw/NAME/a.jpg)
  windows  cut the new half of a.jpg plus a 192 px strip of the neighbour into 15 windows of 768x512 -> art/src/NAME/w/w-<x>-<y>.jpg;
           each is sharpened three times to 2304x1536 -> art/raw/NAME/up/w-<x>-<y>.jpg
  build    colour-match the windows to their sources, join them along soft strips, write the squares art/NAME/t/t-<col>-<row>.jpg
           (1024 px, the last column 640) and the overview art/NAME/lo.jpg, and fade the neighbour's last 288 map pixels into the new
           painting (its edge squares and overview; the untouched originals are kept in art/raw/NAME/home/)
Usage: python3 tools/strip.py NAME ctx|windows|build"""
import os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
from hires_match import match
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# side: where the new land lies; ctx: (picture, crop width, crop height, x offset) of the neighbour's nearest part;
# nb: the neighbour's squares folder, its edge column, that column's width, its overview picture
CFG = {
    'e1': dict(side='E', ctx=('art/raw/region-huge.jpg', 2880, 3072, 1728), nb=('art/rg', 8, 1024, 'art/region-lo.jpg')),
    'e2': dict(side='E', ctx=('art/raw/e1/full-2x.jpg', 5760, 6144, 0), nb=('art/e1/t', 5, 640, 'art/e1/lo.jpg')),
    'e3': dict(side='E', ctx=('art/raw/e2/full-2x.jpg', 5760, 6144, 0), nb=('art/e2/t', 5, 640, 'art/e2/lo.jpg')),
    'e4': dict(side='E', ctx=('art/raw/e3/full-2x.jpg', 5760, 6144, 0), nb=('art/e3/t', 5, 640, 'art/e3/lo.jpg')),
    'w1': dict(side='W', ctx=('art/raw/region-huge.jpg', 2880, 3072, 0), nb=('art/rg', 0, 1024, 'art/region-lo.jpg')),
    'w2': dict(side='W', ctx=('art/raw/w1/full-2x.jpg', 5760, 6144, 0), nb=('art/w1/t', 0, 1024, 'art/w1/lo.jpg')),
}
NAME, CMD = sys.argv[1], sys.argv[2]
C = CFG[NAME]; EAST = C['side'] == 'E'
RAW, SRC, OUT = '%s/art/raw/%s' % (ROOT, NAME), '%s/art/src/%s' % (ROOT, NAME), '%s/art/%s' % (ROOT, NAME)
SW, SH, K, F, SQ = 768, 512, 3, 192, 1024
XS, YS = ((1728, 2400, 3072) if EAST else (0, 672, 1344)), (0, 384, 768, 1152, 1536)
X0 = XS[0]; TW, TH = SW * K, SH * K
W2, H2, MARG, NW = 2112 * K, 2048 * K, 192 * K, 1920 * K   # the joined picture; the strip shared with the neighbour; the new land
for d in (RAW + '/up', SRC + '/w', OUT + '/t', RAW + '/home'): os.makedirs(d, exist_ok=True)
sips = lambda *a: subprocess.run(['sips'] + [str(x) for x in a], check=True, capture_output=True)

if CMD == 'ctx':
    pic, cw, ch, off = C['ctx']
    sips('-c', ch, cw, '--cropOffset', 0, off, ROOT + '/' + pic, '--out', RAW + '/_ctx.jpg')
    sips('-s', 'format', 'jpeg', '-s', 'formatOptions', 90, '-z', 1024, 960, RAW + '/_ctx.jpg', '--out', SRC + '/ctx.jpg'); os.remove(RAW + '/_ctx.jpg')
    print(SRC + '/ctx.jpg')
elif CMD == 'windows':
    for x in XS:
        for y in YS: sips('-s', 'format', 'jpeg', '-s', 'formatOptions', 92, '-c', SH, SW, '--cropOffset', y, x, RAW + '/a.jpg', '--out', '%s/w/w-%d-%d.jpg' % (SRC, x, y))
    print(len(XS) * len(YS), 'windows in', SRC + '/w')
elif CMD == 'build':
    def piece(x, y):
        w, h, rows = imgtool.load('%s/up/w-%d-%d.jpg' % (RAW, x, y)); assert (w, h) == (TW, TH), (x, y, w, h)
        return match(rows, imgtool.load('%s/w/w-%d-%d.jpg' % (SRC, x, y))[2])

    def band(y):
        out, end = None, 0
        for x in XS:
            rows, x0 = piece(x, y), (x - X0) * K
            if out is None: out, end = [bytes(r) for r in rows], x0 + TW; continue
            s = x0 + (end - x0 - F) // 2
            for r in range(TH):
                a, b = out[r], rows[r]
                pa, pb = a[s * 3:(s + F) * 3], b[(s - x0) * 3:(s - x0 + F) * 3]
                out[r] = a[:s * 3] + bytes((pa[j] * (F - j // 3) + pb[j] * (j // 3)) // F for j in range(F * 3)) + b[(s - x0 + F) * 3:]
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
    n0 = MARG if EAST else 0                                   # where the new land starts in the joined picture
    for r in range(H2 // SQ):
        for c in range((NW + SQ - 1) // SQ):
            tw = min(SQ, NW - c * SQ)
            imgtool.save('%s/t/t-%d-%d.jpg' % (OUT, c, r), tw, SQ, [row[(n0 + c * SQ) * 3:(n0 + c * SQ + tw) * 3] for row in out[r * SQ:(r + 1) * SQ]], 84)
    imgtool.save(RAW + '/full-2x.jpg', NW, H2, [row[n0 * 3:(n0 + NW) * 3] for row in out], 88)
    sips('-s', 'format', 'jpeg', '-s', 'formatOptions', 80, '-z', H2 // 4, NW // 4, RAW + '/full-2x.jpg', '--out', OUT + '/lo.jpg')
    # the neighbour's edge fades into the new painting: weight of the new picture runs 0 -> 1 towards the new land
    m0 = 0 if EAST else NW                                     # where the shared strip starts in the joined picture
    def fade(real, new, n):                                    # two rows of n pixels
        if EAST: return bytes((real[j] * (n - j // 3) + new[j] * (j // 3)) // n for j in range(n * 3))
        return bytes((new[j] * (n - j // 3) + real[j] * (j // 3)) // n for j in range(n * 3))
    nb_dir, nb_col, nb_tw, nb_lo = C['nb']
    for r in range(H2 // SQ):
        name = 't-%d-%d.jpg' % (nb_col, r)
        if not os.path.exists(RAW + '/home/' + name): shutil.copy('%s/%s/%s' % (ROOT, nb_dir, name), RAW + '/home/' + name)
        w, h, real = imgtool.load(RAW + '/home/' + name); assert (w, h) == (nb_tw, SQ), (w, h)
        rows = []
        for y in range(SQ):
            new = out[r * SQ + y][m0 * 3:(m0 + MARG) * 3]
            rows.append(real[y][:(w - MARG) * 3] + fade(real[y][(w - MARG) * 3:], new, MARG) if EAST else fade(real[y][:MARG * 3], new, MARG) + real[y][MARG * 3:])
        imgtool.save('%s/%s/%s' % (ROOT, nb_dir, name), w, SQ, rows, 84)
    if not os.path.exists(RAW + '/home/lo.jpg'): shutil.copy(ROOT + '/' + nb_lo, RAW + '/home/lo.jpg')
    imgtool.save(RAW + '/_marg.jpg', MARG, H2, [row[m0 * 3:(m0 + MARG) * 3] for row in out], 90)
    sips('-z', H2 // 4, MARG // 4, RAW + '/_marg.jpg', '--out', RAW + '/_marg-lo.jpg')
    w, h, real = imgtool.load(RAW + '/home/lo.jpg'); mw, mh, marg = imgtool.load(RAW + '/_marg-lo.jpg'); assert mh == h, (mh, h)
    rows = [real[y][:(w - mw) * 3] + fade(real[y][(w - mw) * 3:], marg[y], mw) if EAST else fade(real[y][:mw * 3], marg[y], mw) + real[y][mw * 3:] for y in range(h)]
    imgtool.save(ROOT + '/' + nb_lo, w, h, rows, 80)
    os.remove(RAW + '/_marg.jpg'); os.remove(RAW + '/_marg-lo.jpg')
    print('%s: %d x %d written; neighbour edge faded over %d px' % (OUT, NW, H2, MARG))
else: print(__doc__)
