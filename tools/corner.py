#!/usr/bin/env python3
"""Corner regions of the world map: 2880 x 1536 map pixels each, painted to continue TWO neighbours at once (one beside, one above
or below). The method is the one of tools/strip.py, with the known land on three quarters of the draft:
  ctx      a 1920x1024 sheet at 1/3 scale: three quarters are cut from the neighbours, the fourth (where the new land goes) is plain
           grey -> art/raw/src/NAME/ctx.jpg, plus art/raw/src/NAME/mask.png (transparent over the grey quarter). An image model paints the grey
           quarter (art/raw/src/NAME/coarse.jpg) and sharpens the sheet to 3840x2048 (art/raw/NAME/a.jpg)
  windows  the new quarter of a.jpg plus 192 px of each neighbour as 9 windows of 768x512 -> art/raw/src/NAME/w/; each is sharpened three
           times to 2304x1536 -> art/raw/NAME/up/
  build    joins the windows, writes art/NAME/t/t-<col>-<row>.jpg (6 x 3 squares, the last column 640 wide) and art/NAME/lo.jpg
           (1440x768), and fades both neighbours' nearest 288 map pixels into the new painting (originals kept in art/raw/NAME/home/)
Usage: python3 tools/corner.py NAME ctx|windows|build"""
import os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
from hires_match import match
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOME, FULL = 'art/raw/region-huge.jpg', lambda n: 'art/raw/%s/full-2x.jpg' % n
# at: which quarter is new ('TL','TR','BL','BR'). quarters: for each known quarter (picture, its scale, x, y of a 2880x1536 piece, in map pixels of that picture).
# side: the neighbour beside (squares folder, edge column, that column's width, overview); vert: the neighbour above/below (folder, edge row, overview)
CFG = {
    'nw': dict(at='TL', quarters=dict(TR=(FULL('na'), 2, 0, 0), BL=(FULL('wa'), 2, 0, 0), BR=(HOME, 1, 0, 0)),
               side=('art/na/t', 0, 1024, 'art/na/lo.jpg'), vert=('art/wa/t', 0, 'art/wa/lo.jpg')),
    'sw': dict(at='BL', quarters=dict(TL=(FULL('wa'), 2, 0, 1536), TR=(HOME, 1, 0, 1536), BR=(FULL('sa'), 2, 0, 0)),
               side=('art/sa/t', 0, 1024, 'art/sa/lo.jpg'), vert=('art/wa/t', 5, 'art/wa/lo.jpg')),
    'ne': dict(at='TR', quarters=dict(TL=(FULL('na'), 2, 1728, 0), BL=(HOME, 1, 1728, 0), BR=(FULL('e1'), 2, 0, 0)),
               side=('art/na/t', 8, 1024, 'art/na/lo.jpg'), vert=('art/e1/t', 0, 'art/e1/lo.jpg')),
    'se': dict(at='BR', quarters=dict(TL=(HOME, 1, 1728, 1536), TR=(FULL('e1'), 2, 0, 1536), BL=(FULL('sa'), 2, 1728, 0)),
               side=('art/sa/t', 8, 1024, 'art/sa/lo.jpg'), vert=('art/e1/t', 5, 'art/e1/lo.jpg')),
    # the next ones along the top and bottom of the eastern lands
    'ne2': dict(at='TR', quarters=dict(TL=(FULL('ne'), 2, 0, 0), BL=(FULL('e1'), 2, 0, 0), BR=(FULL('e2'), 2, 0, 0)),
                side=('art/ne/t', 5, 640, 'art/ne/lo.jpg'), vert=('art/e2/t', 0, 'art/e2/lo.jpg')),
    'se2': dict(at='BR', quarters=dict(TL=(FULL('e1'), 2, 0, 1536), TR=(FULL('e2'), 2, 0, 1536), BL=(FULL('se'), 2, 0, 0)),
                side=('art/se/t', 5, 640, 'art/se/lo.jpg'), vert=('art/e2/t', 5, 'art/e2/lo.jpg')),
    'ne3': dict(at='TR', quarters=dict(TL=(FULL('ne2'), 2, 0, 0), BL=(FULL('e2'), 2, 0, 0), BR=(FULL('e3'), 2, 0, 0)),
                side=('art/ne2/t', 5, 640, 'art/ne2/lo.jpg'), vert=('art/e3/t', 0, 'art/e3/lo.jpg')),
    'se3': dict(at='BR', quarters=dict(TL=(FULL('e2'), 2, 0, 1536), TR=(FULL('e3'), 2, 0, 1536), BL=(FULL('se2'), 2, 0, 0)),
                side=('art/se2/t', 5, 640, 'art/se2/lo.jpg'), vert=('art/e3/t', 5, 'art/e3/lo.jpg')),
    # above and below the fourth eastern land
    'ne4': dict(at='TR', quarters=dict(TL=(FULL('ne3'), 2, 0, 0), BL=(FULL('e3'), 2, 0, 0), BR=(FULL('e4'), 2, 0, 0)),
                side=('art/ne3/t', 5, 640, 'art/ne3/lo.jpg'), vert=('art/e4/t', 0, 'art/e4/lo.jpg')),
    'se4': dict(at='BR', quarters=dict(TL=(FULL('e3'), 2, 0, 1536), TR=(FULL('e4'), 2, 0, 1536), BL=(FULL('se3'), 2, 0, 0)),
                side=('art/se3/t', 5, 640, 'art/se3/lo.jpg'), vert=('art/e4/t', 5, 'art/e4/lo.jpg')),
}
NAME, CMD = sys.argv[1], sys.argv[2]
C = CFG[NAME]; LEFT, TOP = C['at'][1] == 'L', C['at'][0] == 'T'        # the new land is on the left / at the top of the sheet
RAW, SRC, OUT = '%s/art/raw/%s' % (ROOT, NAME), '%s/art/raw/src/%s' % (ROOT, NAME), '%s/art/%s' % (ROOT, NAME)
SW, SH, K, F, SQ, M = 768, 512, 3, 192, 1024, 192
XS = tuple((0 if LEFT else 1728) + d for d in (0, 672, 1344)); YS = tuple((0 if TOP else 832) + d for d in (0, 352, 704))
X0, Y0, TW, TH = XS[0], YS[0], SW * K, SH * K
W2, H2, MARG, NW, NH = 2112 * K, 1216 * K, M * K, 1920 * K, 1024 * K
for d in (RAW + '/up', SRC + '/w', OUT + '/t', RAW + '/home'): os.makedirs(d, exist_ok=True)
sips = lambda *a: subprocess.run(['sips'] + [str(x) for x in a], check=True, capture_output=True)
QPOS = dict(TL=(0, 0), TR=(960, 0), BL=(0, 512), BR=(960, 512))

if CMD == 'ctx':
    sheet = [bytearray(bytes([128, 128, 128]) * 1920) for _ in range(1024)]
    for q, (pic, sc, x, y) in C['quarters'].items():
        imgtool.crop(ROOT + '/' + pic, RAW + '/_q.jpg', x * sc, y * sc, 2880 * sc, 1536 * sc, 93)
        sips('-z', 512, 960, RAW + '/_q.jpg', '--out', RAW + '/_q2.jpg')
        w, h, rows = imgtool.load(RAW + '/_q2.jpg'); assert (w, h) == (960, 512), (q, w, h)
        qx, qy = QPOS[q]
        for r in range(512): sheet[qy + r][qx * 3:(qx + 960) * 3] = rows[r]
    imgtool.save(SRC + '/ctx.jpg', 1920, 1024, [bytes(r) for r in sheet], 92)
    nx, ny = QPOS[C['at']]
    imgtool.save_png(SRC + '/mask.png', 1920, 1024, [b''.join(bytes([0, 0, 0, 0]) if (nx <= x < nx + 960 and ny <= y < ny + 512) else bytes([255, 255, 255, 255]) for x in range(1920)) for y in range(1024)])
    for f in ('_q.jpg', '_q2.jpg'): os.remove(RAW + '/' + f)
    print(SRC + '/ctx.jpg', SRC + '/mask.png')
elif CMD == 'windows':
    for x in XS:
        for y in YS: imgtool.crop(RAW + '/a.jpg', '%s/w/w-%d-%d.jpg' % (SRC, x, y), x, y, SW, SH, 92)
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
        b, y0 = band(y), (y - Y0) * K
        s = y0 + (end - y0 - F) // 2
        keep = out[:s]
        for k in range(F):
            a, bb = out[s + k], b[s - y0 + k]
            keep.append(bytes((a[j] * (F - k) + bb[j] * k) // F for j in range(len(a))))
        out, end = keep + b[s - y0 + F:], y0 + TH
        print('band', y, flush=True)
    assert len(out) == H2 and len(out[0]) == W2 * 3, (len(out), len(out[0]) // 3)
    nx, ny = (0 if LEFT else MARG), (0 if TOP else MARG)                 # where the new land starts in the joined picture
    for r in range(NH // SQ):
        for c in range((NW + SQ - 1) // SQ):
            tw = min(SQ, NW - c * SQ)
            imgtool.save('%s/t/t-%d-%d.jpg' % (OUT, c, r), tw, SQ, [row[(nx + c * SQ) * 3:(nx + c * SQ + tw) * 3] for row in out[ny + r * SQ:ny + (r + 1) * SQ]], 84)
    imgtool.save(RAW + '/full-2x.jpg', NW, NH, [row[nx * 3:(nx + NW) * 3] for row in out[ny:ny + NH]], 88)
    sips('-s', 'format', 'jpeg', '-s', 'formatOptions', 80, '-z', NH // 4, NW // 4, RAW + '/full-2x.jpg', '--out', OUT + '/lo.jpg')

    def keep(path, name):                                               # the untouched original of a neighbour's file
        if not os.path.exists(RAW + '/home/' + name): shutil.copy(ROOT + '/' + path, RAW + '/home/' + name)
        return RAW + '/home/' + name
    mixh = lambda real, new, n, newleft: bytes(((new[j] * (n - j // 3) + real[j] * (j // 3)) if newleft else (real[j] * (n - j // 3) + new[j] * (j // 3))) // n for j in range(n * 3))
    mixv = lambda real, new, k, n, newtop: bytes((real[j] * ((k if newtop else n - k)) + new[j] * ((n - k) if newtop else k)) // n for j in range(len(real)))
    # the neighbour beside: its edge column, over the new land's three rows of squares
    sdir, scol, stw, slo = C['side']; mx = NW if LEFT else 0            # the shared strip's x in the joined picture
    for r in range(NH // SQ):
        name = 't-%d-%d.jpg' % (scol, r)
        w, h, real = imgtool.load(keep(sdir + '/' + name, 's-' + name)); assert (w, h) == (stw, SQ), (w, h)
        rows = []
        for y in range(SQ):
            new = out[ny + r * SQ + y][mx * 3:(mx + MARG) * 3]
            rows.append(mixh(real[y][:MARG * 3], new, MARG, True) + real[y][MARG * 3:] if LEFT else real[y][:(w - MARG) * 3] + mixh(real[y][(w - MARG) * 3:], new, MARG, False))
        imgtool.save('%s/%s/%s' % (ROOT, sdir, name), w, SQ, rows, 84)
    imgtool.save(RAW + '/_m.jpg', MARG, NH, [row[mx * 3:(mx + MARG) * 3] for row in out[ny:ny + NH]], 90); sips('-z', NH // 4, MARG // 4, RAW + '/_m.jpg', '--out', RAW + '/_m2.jpg')
    w, h, real = imgtool.load(keep(slo, 's-lo.jpg')); mw, mh, marg = imgtool.load(RAW + '/_m2.jpg'); assert mh == h, (mh, h)
    imgtool.save(ROOT + '/' + slo, w, h, [mixh(real[y][:mw * 3], marg[y], mw, True) + real[y][mw * 3:] if LEFT else real[y][:(w - mw) * 3] + mixh(real[y][(w - mw) * 3:], marg[y], mw, False) for y in range(h)], 80)
    # the neighbour above or below: its edge row, over the new land's six columns of squares
    vdir, vrow, vlo = C['vert']; my = NH if TOP else 0                   # the shared strip's y in the joined picture
    for c in range((NW + SQ - 1) // SQ):
        name = 't-%d-%d.jpg' % (c, vrow)
        w, h, real = imgtool.load(keep(vdir + '/' + name, 'v-' + name)); assert h == SQ and w == min(SQ, NW - c * SQ), (w, h)
        rows = list(real)
        for k in range(MARG):
            y = k if TOP else SQ - MARG + k
            rows[y] = mixv(real[y], out[my + k][(nx + c * SQ) * 3:(nx + c * SQ + w) * 3], k, MARG, TOP)
        imgtool.save('%s/%s/%s' % (ROOT, vdir, name), w, SQ, rows, 84)
    imgtool.save(RAW + '/_m.jpg', NW, MARG, [row[nx * 3:(nx + NW) * 3] for row in out[my:my + MARG]], 90); sips('-z', MARG // 4, NW // 4, RAW + '/_m.jpg', '--out', RAW + '/_m2.jpg')
    w, h, real = imgtool.load(keep(vlo, 'v-lo.jpg')); mw, mh, marg = imgtool.load(RAW + '/_m2.jpg'); assert mw == w, (mw, w)
    rows = list(real)
    for k in range(mh):
        y = k if TOP else h - mh + k
        rows[y] = mixv(real[y], marg[k], k, mh, TOP)
    imgtool.save(ROOT + '/' + vlo, w, h, rows, 80)
    for f in ('_m.jpg', '_m2.jpg'): os.remove(RAW + '/' + f)
    print('%s: %d x %d written; both neighbours faded over %d px' % (OUT, NW, NH, MARG))
else: print(__doc__)
