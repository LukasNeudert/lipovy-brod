#!/usr/bin/env python3
"""Double-resolution art. Run after the upscaled pictures are in art/raw/up/:
  - joins the four overlapping landscape tiles (ground-0/768/1536/2048.jpg, 2048x2048 each) into art/base.jpg (6144x2048),
    cross-fading where they overlap so no seam shows
  - writes every upscaled building art/raw/up/<name>.jpg to art/b/<name>.jpg (its mask and position stay the same)
Every upscaled picture is first colour-matched to its original (art/raw/src tile or art/raw/b1x crop), because the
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


def join(prefix, height):
    """Join four overlapping upscaled tiles side by side along narrow seams."""
    tiles = []
    for s in (0, 768, 1536, 2048):
        w, h, rows = imgtool.load('%s/%s-%d.jpg' % (UP, prefix, s))
        assert (w, h) == (2048, height), (prefix, s, w, h)
        tiles.append((s * 2, match(rows, imgtool.load('%s/art/raw/src/%s-%d.jpg' % (ROOT, prefix, s))[2])))
    out = []
    FEATHER = 96   # a wide blend doubled the trees, so tiles meet along a narrow strip in the middle of their overlap
    for y in range(height):
        row = bytearray(tiles[0][1][y]); end = 2048
        for x0, rows in tiles[1:]:
            b = rows[y]; mid = (x0 + end) // 2; s = mid - FEATHER // 2
            a = row[s * 3:(s + FEATHER) * 3]; bb = b[(s - x0) * 3:(s - x0 + FEATHER) * 3]
            mix = bytes((a[j] * (FEATHER - j // 3) + bb[j] * (j // 3)) // FEATHER for j in range(FEATHER * 3))
            row = row[:s * 3] + mix + b[(s - x0 + FEATHER) * 3:]; end = x0 + 2048
        out.append(bytes(row))
    return out


if 'ground' in what:
    import subprocess, tempfile
    south = join('ground', 2048)                                # the original valley, map rows 512..1536
    if all(os.path.exists('%s/north-%d.jpg' % (UP, s)) for s in (0, 768, 1536, 2048)):
        north = join('north', 1280)                             # the strip added above it, map rows 0..640
    else:                                                       # not upscaled yet: plain enlargement for now
        tmp = tempfile.mktemp(suffix='.jpg'); tmp2 = tempfile.mktemp(suffix='.jpg')
        imgtool.crop(ROOT + '/art/raw/map1x.jpg', tmp, 0, 0, 3072, 640, 95)
        subprocess.run(['sips', '-z', '1280', '6144', tmp, '--out', tmp2], check=True, capture_output=True)
        north = imgtool.load(tmp2)[2]; os.remove(tmp); os.remove(tmp2); print('north strip: plain enlargement (no upscale yet)')
    F = 96; out = north[:1088]                                  # the two meet inside map rows 544..592
    for k in range(F):
        a, b = north[1088 + k], south[64 + k]
        out.append(bytes((a[j] * (F - k) + b[j] * k) // F for j in range(6144 * 3)))
    out += south[160:]
    imgtool.save(ROOT + '/art/base.jpg', 6144, len(out), out, 86)
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '85', '-z', '1536', '3072', ROOT + '/art/base.jpg', '--out', ROOT + '/art/base-1x.jpg'], check=True, capture_output=True)
    print('wrote art/base.jpg 6144x%d and art/base-1x.jpg' % len(out))

if 'buildings' in what:
    import json
    B1 = ROOT + '/art/raw/b1x'; hi = lo = 0
    OV = ROOT + '/art/raw/overrides.json'; keep = set(json.load(open(OV))) if os.path.exists(OV) else set()
    for f in sorted(os.listdir(B1)):
        if not f.endswith('.jpg') or f[:-4] in keep: continue   # re-cut by tools/remask.py, leave alone
        sw, sh, srows = imgtool.load(B1 + '/' + f)
        up = UP + '/' + f
        if os.path.exists(up):
            w, h, rows = imgtool.load(up)
            if (w, h) == (sw * 2, sh * 2):
                imgtool.save(ROOT + '/art/b/' + f, w, h, match(rows, srows), 88); hi += 1; continue
        imgtool.save(ROOT + '/art/b/' + f, sw, sh, srows, 90); lo += 1
    print('buildings: %d at double resolution, %d at normal resolution (no upscale yet)' % (hi, lo))
