#!/usr/bin/env python3
"""Paint the generated footpaths into the landscape itself (art/raw/map1x.jpg) and re-cut the tiles that get upscaled.
Each art/raw/gen2/roads-*.jpg is one part of the map with paths added; only pixels that really differ from the
original are copied over, with a soft edge. Usage: python3 tools/bake_roads.py"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import imgtool
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = ROOT + '/art/raw'
NORTH, BLOCK, THR = 512, 16, 40
# picture, the landscape it was painted on, x offset on the map, and the x range of the map it is trusted for
PARTS = [('roads-W', RAW + '/base.jpg', 0, 0, 1536), ('roads-A', RAW + '/eastA.jpg', 1280, 1536, 2700), ('roads-B', RAW + '/eastB.jpg', 1536, 2700, 3072)]
W, H, land = imgtool.load(RAW + '/map1x.jpg')
land = [bytearray(r) for r in land]
for name, base, off, lo, hi in PARTS:
    src = '%s/gen2/%s.jpg' % (RAW, name)
    w, h, rows = imgtool.load(src); _, _, brows = imgtool.load(base)
    used = 0
    for blob in imgtool.blobs(base, src):
        cx = sum(c[0] for c in blob) / len(blob) * BLOCK + off
        if len(blob) < 8 or not (lo <= cx < hi): continue
        cells = set()
        for (gx, gy) in blob:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1): cells.add((gx + dx, gy + dy))
        x0 = max(0, min(c[0] for c in cells) * BLOCK); x1 = min(w, (max(c[0] for c in cells) + 1) * BLOCK)
        y0 = max(0, min(c[1] for c in cells) * BLOCK); y1 = min(h, (max(c[1] for c in cells) + 1) * BLOCK)
        cw = x1 - x0; full = (1 << cw) - 1; bits = []
        for y in range(y0, y1):
            a, b, v, gy = rows[y], brows[y], 0, y // BLOCK
            for x in range(x0, x1):
                if (x // BLOCK, gy) in cells:
                    i = x * 3
                    if abs(a[i] - b[i]) + abs(a[i + 1] - b[i + 1]) + abs(a[i + 2] - b[i + 2]) > THR: v |= 1 << (x - x0)
            bits.append(v)
        core = imgtool._dilate(imgtool._erode(bits, 1, full), 1, full)
        solid = imgtool._erode(imgtool._dilate(core, 6, full), 4, full)
        if sum(bin(v).count('1') for v in solid) < 700: continue      # just noise, not a path
        s1 = imgtool._dilate(solid, 2, full); s2 = imgtool._dilate(s1, 2, full)
        for k, y in enumerate(range(y0, y1)):
            a, out = rows[y], land[y + NORTH]
            for x in range(cw):
                al = 255 if solid[k] >> x & 1 else 170 if s1[k] >> x & 1 else 80 if s2[k] >> x & 1 else 0
                if not al: continue
                i, j = (x0 + x) * 3, (x0 + x + off) * 3
                for ch in range(3): out[j + ch] = (a[i + ch] * al + out[j + ch] * (255 - al)) // 255
        used += 1
    print(name, 'paths painted in:', used)
land = [bytes(r) for r in land]
imgtool.save(RAW + '/map1x.jpg', W, H, land, 95)
for x in (0, 768, 1536, 2048):
    imgtool.save('%s/art/raw/src/ground-%d.jpg' % (ROOT, x), 1024, 1024, [r[x * 3:(x + 1024) * 3] for r in land[NORTH:]], 95)
imgtool.save(ROOT + '/art/raw/src/westN.jpg', 1536, 1024, [r[:1536 * 3] for r in land[256:1280]], 95)
print('rewrote map1x.jpg, ground tiles and westN.jpg')
