#!/usr/bin/env python3
"""Scatter the small camps of the world map ("wild" camps: farmsteads, dens, hideouts) over all painted regions.

  python3 tools/gen_camps.py            -> prints the line `const WILD_AT = [...]` for data.js (existing camps kept,
                                           new ones only in regions that have none yet)

Positions are fixed by the seed, lie on dry land (the same blue test region.js uses on the overview pictures, checked
on a small ring around the spot too, so nothing stands on a beach), keep a distance from every named place and from
each other, and are denser around the home village, where a new player starts farming. A camp needs ships when the
nearest named place does (the named places were flagged by hand, region by region).
"""
import math, os, random, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import imgtool

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'data.js'), encoding='utf-8').read()
regions = [(m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4)), int(m.group(5)))
           for m in re.finditer(r"\{ lo: '([^']+)', dir: '[^']+', x: (-?\d+), y: (-?\d+), w: (\d+), h: (\d+) \}", src)]
places = [(int(m.group(3)), int(m.group(4)), bool(m.group(2)))
          for m in re.finditer(r"\{ id: '([cfs]\d+)', (sea: true, )?kind: '\w+', x: (-?\d+), y: (-?\d+)", src)]
bots = [(int(m.group(1)), int(m.group(2))) for m in re.finditer(r"\{ id: 'b\d+', who: [^}]*?x: (\d+), y: (\d+)", src)]
home = re.search(r"const HOME = \{ x: (\d+), y: (\d+) \}", src)
HX, HY = int(home.group(1)), int(home.group(2))
assert len(regions) >= 15 and len(places) > 100 and len(bots) == 24, (len(regions), len(places), len(bots))

imgs = {}
for lo, x, y, w, h in regions:
    iw, ih, rows = imgtool.load(os.path.join(ROOT, lo))
    imgs[lo] = (iw, ih, rows)


def water(px, py):
    for lo, x, y, w, h in regions:
        if x <= px < x + w and y <= py < y + h:
            iw, ih, rows = imgs[lo]
            ix, iy = min(iw - 1, int((px - x) * iw / w)), min(ih - 1, int((py - y) * ih / h))
            b, g, r = rows[iy][ix * 3], rows[iy][ix * 3 + 1], rows[iy][ix * 3 + 2]
            return b > r + 22 and b > 70
    return True   # outside the painted world


def dry(px, py):
    return not any(water(px + dx, py + dy) for dx, dy in ((0, 0), (40, 0), (-40, 0), (0, 40), (0, -40), (28, 28), (-28, 28), (28, -28), (-28, -28), (70, 0), (-70, 0), (0, 70), (0, -70)))


# Camps that exist keep their place and their number (saves remember them by id): only regions that have none yet get new
# ones, appended at the end of the list. (The first 404 came from one pass over the first fifteen regions, seed 20261208.)
old = [tuple(int(v) for v in m.group(1).split(',')) for m in re.finditer(r"\[(-?\d+,-?\d+(?:,1)?)\]", re.search(r"const WILD_AT = \[(.*?)\];", src, re.S).group(1))]
old = [(p[0], p[1], p[2] if len(p) > 2 else 0) for p in old]
empty = [r for r in regions if not any(r[1] <= x < r[1] + r[3] and r[2] <= y < r[2] + r[4] for x, y, _ in old)]
rnd = random.Random(20261209)
fixed = [(x, y) for x, y, _ in places] + bots + [(HX, HY)]
out = list(old)
for lo, rx, ry, rw, rh in empty:
    for _ in range(4000):
        x, y = rnd.randint(rx + 60, rx + rw - 60), rnd.randint(ry + 60, ry + rh - 60)
        if any(math.hypot(x - a, y - b) < 105 for a, b in fixed):
            continue
        if any(math.hypot(x - a, y - b) < 420 for a, b, _ in out):
            continue
        if not dry(x, y):
            continue
        near = min(places, key=lambda p: math.hypot(x - p[0], y - p[1]))
        out.append((x, y, 1 if near[2] else 0))
sys.stderr.write('%d camps (%d new in %d regions), %d by sea\n' % (len(out), len(out) - len(old), len(empty), sum(p[2] for p in out)))
print('  const WILD_AT = [' + ','.join('[%d,%d%s]' % (x, y, ',1' if s else '') for x, y, s in out) + '];')
