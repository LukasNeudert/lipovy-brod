#!/usr/bin/env python3
"""New regions of the world map to the south or north of a neighbour: 4608 x 1536 map pixels each (two of them make a land as tall as
the home region). The steps mirror tools/strip.py, turned by a quarter:
  ctx      the neighbour's nearest 1536 map rows at 1/3 scale -> art/src/NAME/ctx.jpg (1536x512); an image model extends it to twice the
           height (art/src/NAME/coarse.jpg, 1536x1024; the new land is the lower half for a southern region, the upper half for a
           northern one) and sharpens that to 3072x2048 (art/raw/NAME/a.jpg)
  windows  the new half of a.jpg plus a 192 px strip of the neighbour, as 15 windows of 768x512 -> art/src/NAME/w/w-<x>-<y>.jpg; each is
           sharpened three times to 2304x1536 -> art/raw/NAME/up/
  build    joins the windows, writes the squares art/NAME/t/t-<col>-<row>.jpg (9 x 3 of 1024 px) and the overview art/NAME/lo.jpg
           (2304x768), and fades the neighbour's nearest 288 map rows into the new painting (originals kept in art/raw/NAME/home/)
Usage: python3 tools/vstrip.py NAME ctx|windows|build"""
import os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
from hires_match import match
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# ctx: (picture, crop width, crop height, y offset); nb: the neighbour's squares folder, its edge row, its overview picture
CFG = {
    's1': dict(side='S', ctx=('art/raw/region-huge.jpg', 4608, 1536, 1536), nb=('art/rg', 5, 'art/region-lo.jpg')),
    's2': dict(side='S', ctx=('art/raw/s1/full-2x.jpg', 9216, 3072, 0), nb=('art/s1/t', 2, 'art/s1/lo.jpg')),
    'n1': dict(side='N', ctx=('art/raw/region-huge.jpg', 4608, 1536, 0), nb=('art/rg', 0, 'art/region-lo.jpg')),
    'n2': dict(side='N', ctx=('art/raw/n1/full-2x.jpg', 9216, 3072, 0), nb=('art/n1/t', 0, 'art/n1/lo.jpg')),
}
NAME, CMD = sys.argv[1], sys.argv[2]
C = CFG[NAME]; SOUTH = C['side'] == 'S'
RAW, SRC, OUT = '%s/art/raw/%s' % (ROOT, NAME), '%s/art/src/%s' % (ROOT, NAME), '%s/art/%s' % (ROOT, NAME)
SW, SH, K, F, SQ = 768, 512, 3, 192, 1024
XS, YS = (0, 576, 1152, 1728, 2304), ((832, 1184, 1536) if SOUTH else (0, 352, 704))
Y0 = YS[0]; TW, TH = SW * K, SH * K
W2, H2, MARG, NH = 3072 * K, 1216 * K, 192 * K, 1024 * K     # the joined picture; the strip shared with the neighbour; the new land's height
for d in (RAW + '/up', SRC + '/w', OUT + '/t', RAW + '/home'): os.makedirs(d, exist_ok=True)
sips = lambda *a: subprocess.run(['sips'] + [str(x) for x in a], check=True, capture_output=True)

if CMD == 'ctx':
    pic, cw, ch, off = C['ctx']
    sips('-c', ch, cw, '--cropOffset', off, 0, ROOT + '/' + pic, '--out', RAW + '/_ctx.jpg')
    sips('-s', 'format', 'jpeg', '-s', 'formatOptions', 90, '-z', 512, 1536, RAW + '/_ctx.jpg', '--out', SRC + '/ctx.jpg'); os.remove(RAW + '/_ctx.jpg')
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
            rows, x0 = piece(x, y), x * K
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
        b, y0 = band(y), (y - Y0) * K
        s = y0 + (end - y0 - F) // 2
        keep = out[:s]
        for k in range(F):
            a, bb = out[s + k], b[s - y0 + k]
            keep.append(bytes((a[j] * (F - k) + bb[j] * k) // F for j in range(len(a))))
        out, end = keep + b[s - y0 + F:], y0 + TH
        print('band', y, flush=True)
    assert len(out) == H2 and len(out[0]) == W2 * 3, (len(out), len(out[0]) // 3)
    n0 = MARG if SOUTH else 0                                  # the row where the new land starts in the joined picture
    for r in range(NH // SQ):
        for c in range(W2 // SQ):
            imgtool.save('%s/t/t-%d-%d.jpg' % (OUT, c, r), SQ, SQ, [row[c * SQ * 3:(c + 1) * SQ * 3] for row in out[n0 + r * SQ:n0 + (r + 1) * SQ]], 84)
    imgtool.save(RAW + '/full-2x.jpg', W2, NH, out[n0:n0 + NH], 88)
    sips('-s', 'format', 'jpeg', '-s', 'formatOptions', 80, '-z', NH // 4, W2 // 4, RAW + '/full-2x.jpg', '--out', OUT + '/lo.jpg')
    # the neighbour's nearest rows fade into the new painting
    m0 = 0 if SOUTH else NH                                    # the row where the shared strip starts
    def mixrow(real, new, k, n):                               # k-th of n shared rows, counted from the top
        wn = k if SOUTH else n - k                             # weight of the new painting grows towards the new land
        return bytes((real[j] * (n - wn) + new[j] * wn) // n for j in range(len(real)))
    nb_dir, nb_row, nb_lo = C['nb']
    for c in range(W2 // SQ):
        name = 't-%d-%d.jpg' % (c, nb_row)
        if not os.path.exists(RAW + '/home/' + name): shutil.copy('%s/%s/%s' % (ROOT, nb_dir, name), RAW + '/home/' + name)
        w, h, real = imgtool.load(RAW + '/home/' + name); assert (w, h) == (SQ, SQ), (w, h)
        rows = list(real)
        for k in range(MARG):
            y = SQ - MARG + k if SOUTH else k
            rows[y] = mixrow(real[y], out[m0 + k][c * SQ * 3:(c + 1) * SQ * 3], k, MARG)
        imgtool.save('%s/%s/%s' % (ROOT, nb_dir, name), SQ, SQ, rows, 84)
    if not os.path.exists(RAW + '/home/lo.jpg'): shutil.copy(ROOT + '/' + nb_lo, RAW + '/home/lo.jpg')
    imgtool.save(RAW + '/_marg.jpg', W2, MARG, out[m0:m0 + MARG], 90)
    sips('-z', MARG // 4, W2 // 4, RAW + '/_marg.jpg', '--out', RAW + '/_marg-lo.jpg')
    w, h, real = imgtool.load(RAW + '/home/lo.jpg'); mw, mh, marg = imgtool.load(RAW + '/_marg-lo.jpg'); assert mw == w, (mw, w)
    rows = list(real)
    for k in range(mh):
        y = h - mh + k if SOUTH else k
        rows[y] = mixrow(real[y], marg[k], k, mh)
    imgtool.save(ROOT + '/' + nb_lo, w, h, rows, 80)
    os.remove(RAW + '/_marg.jpg'); os.remove(RAW + '/_marg-lo.jpg')
    print('%s: %d x %d written; neighbour edge faded over %d rows' % (OUT, W2, NH, MARG))
else: print(__doc__)
