#!/usr/bin/env python3
"""Scatter the small camps of the world map ("wild" camps: farmsteads, dens, hideouts) over all painted regions.

  python3 tools/gen_camps.py            -> prints the line `const WILD_AT = [...]` for data.js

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
assert len(regions) == 15 and len(places) > 100 and len(bots) == 24, (len(regions), len(places), len(bots))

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


rnd = random.Random(20261208)
fixed = [(x, y) for x, y, _ in places] + bots + [(HX, HY)]
out = []
X0, X1 = min(r[1] for r in regions), max(r[1] + r[3] for r in regions)
Y0, Y1 = min(r[2] for r in regions), max(r[2] + r[4] for r in regions)
for _ in range(60000):
    x, y = rnd.randint(X0 + 60, X1 - 60), rnd.randint(Y0 + 60, Y1 - 60)
    d = math.hypot(x - HX, y - HY)
    gap = 150 if d < 900 else 210 if d < 2200 else 330 if d < 5000 else 420   # dense near home, sparse far away
    if any(math.hypot(x - a, y - b) < 105 for a, b in fixed):
        continue
    if any(math.hypot(x - a, y - b) < gap for a, b, _ in out):
        continue
    if not dry(x, y):
        continue
    near = min(places, key=lambda p: math.hypot(x - p[0], y - p[1]))
    out.append((x, y, 1 if near[2] else 0))
out.sort(key=lambda p: math.hypot(p[0] - HX, p[1] - HY))
sys.stderr.write('%d camps, %d by sea; within 1000: %d, within 2500: %d\n' % (len(out), sum(p[2] for p in out),
                 sum(1 for p in out if math.hypot(p[0] - HX, p[1] - HY) < 1000), sum(1 for p in out if math.hypot(p[0] - HX, p[1] - HY) < 2500)))
print('  const WILD_AT = [' + ','.join('[%d,%d%s]' % (x, y, ',1' if s else '') for x, y, s in out) + '];')
