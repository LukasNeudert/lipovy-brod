#!/usr/bin/env python3
"""Double-resolution art. Run after the upscaled pictures are in art/raw/up/:
  - joins the four overlapping landscape tiles (ground-0/768/1536/2048.jpg, 2048x2048 each) into art/base.jpg (6144x2048),
    cross-fading where they overlap so no seam shows
  - writes every upscaled building art/raw/up/<name>.jpg to art/b/<name>.jpg (its mask and position stay the same)
Every upscaled picture is first colour-matched to its original (art/src tile or art/raw/b1x crop), because the
upscaler tends to brighten things and a brighter patch would show against its surroundings.
Usage: python3 tools/hires.py [ground] [buildings]"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = ROOT + '/art/raw/up'
what = sys.argv[1:] or ['ground', 'buildings']


def stats(rows, step):
    out = []
    for ch in range(3):
        n = s = s2 = 0
        for row in rows[::step]:
            part = row[ch::3 * step]
            n += len(part); s += sum(part); s2 += sum(v * v for v in part)
        mean = s / n
        out.append((mean, max(1.0, (s2 / n - mean * mean) ** .5)))
    return out


def match(rows, src_rows):
    """Shift each colour channel of `rows` so its average and contrast equal those of the original picture."""
    a, b = stats(rows, 4), stats(src_rows, 2)
    tables = []
    for ch in range(3):
        (mu, sd), (mu0, sd0) = a[ch], b[ch]
        k = min(1.25, max(.8, sd0 / sd))
        tables.append(bytes(max(0, min(255, int((v - mu) * k + mu0 + .5))) for v in range(256)))
    out = []
    for row in rows:
        buf = bytearray(row)
        for ch in range(3): buf[ch::3] = row[ch::3].translate(tables[ch])
        out.append(bytes(buf))
    return out


if 'ground' in what:
    tiles = []
    for s in (0, 768, 1536, 2048):
        w, h, rows = imgtool.load('%s/ground-%d.jpg' % (UP, s))
        assert (w, h) == (2048, 2048), (s, w, h)
        tiles.append((s * 2, match(rows, imgtool.load('%s/art/src/ground-%d.jpg' % (ROOT, s))[2])))
    out = []
    for y in range(2048):
        row = bytearray(tiles[0][1][y]); end = 2048
        for x0, rows in tiles[1:]:
            b = rows[y]; ov = end - x0; a = row[x0 * 3:end * 3]
            row[x0 * 3:end * 3] = bytes((a[j] * (ov - j // 3) + b[j] * (j // 3)) // ov for j in range(ov * 3))
            row += b[ov * 3:]; end = x0 + 2048
        out.append(bytes(row))
    imgtool.save(ROOT + '/art/base.jpg', 6144, 2048, out, 88)
    print('wrote art/base.jpg 6144x2048')

if 'buildings' in what:
    n = 0
    for f in sorted(os.listdir(UP)):
        if f.startswith(('ground-', '_')) or not f.endswith('.jpg'): continue
        src = ROOT + '/art/raw/b1x/' + f
        if not os.path.exists(src): print('no original for', f); continue
        w, h, rows = imgtool.load(UP + '/' + f)
        sw, sh, srows = imgtool.load(src)
        if (w, h) != (sw * 2, sh * 2): print('size mismatch', f, (w, h), (sw, sh)); continue
        imgtool.save(ROOT + '/art/b/' + f, w, h, match(rows, srows), 88); n += 1
    print('wrote', n, 'building pictures at double resolution')
