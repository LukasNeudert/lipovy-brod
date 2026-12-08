#!/usr/bin/env python3
"""Double-resolution art. Run after the upscaled pictures are in art/raw/up/:
  - joins the four overlapping landscape tiles (ground-0/768/1536/2048.jpg, 2048x2048 each) into art/base.jpg (6144x2048),
    cross-fading where they overlap so no seam shows
  - copies every upscaled building art/raw/up/<name>.jpg over art/b/<name>.jpg (its mask and position stay the same)
Usage: python3 tools/hires.py [ground] [buildings]"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = ROOT + '/art/raw/up'
what = sys.argv[1:] or ['ground', 'buildings']

if 'ground' in what:
    starts = [0, 768, 1536, 2048]
    tiles = []
    for s in starts:
        w, h, rows = imgtool.load('%s/ground-%d.jpg' % (UP, s))
        assert (w, h) == (2048, 2048), (s, w, h)
        tiles.append((s * 2, rows))
    out = []
    for y in range(2048):
        row = bytearray(tiles[0][1][y]); end = 2048
        for x0, rows in tiles[1:]:
            b = rows[y]; ov = end - x0; a = row[x0 * 3:end * 3]
            mix = bytes((a[j] * (ov - j // 3) + b[j] * (j // 3)) // ov for j in range(ov * 3))
            row[x0 * 3:end * 3] = mix
            row += b[ov * 3:]; end = x0 + 2048
        out.append(bytes(row))
    imgtool.save(ROOT + '/art/base.jpg', 6144, 2048, out, 88)
    print('wrote art/base.jpg 6144x2048')

if 'buildings' in what:
    n = 0
    for f in sorted(os.listdir(UP)):
        if f.startswith(('ground-', '_')) or not f.endswith('.jpg'): continue
        w, h, rows = imgtool.load(UP + '/' + f)
        imgtool.save(ROOT + '/art/b/' + f, w, h, rows, 88); n += 1
    print('wrote', n, 'building pictures at double resolution')
